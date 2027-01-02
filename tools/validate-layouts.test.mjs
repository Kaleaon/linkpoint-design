import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  alphaBlend,
  contrastRatio,
  hexToHsl,
  hueDistance,
  isAchromatic,
  isValidHex6,
  normalizeHex,
  parseHex,
  relativeLuminance,
} from "./layout-validator/color-math.mjs";
import {
  DESKTOP_ADAPTATION_COHERENCE_ALLOWLIST,
  REQUIRED_COLOR_SCHEME_ROLES,
  hasHardcodedColor,
  validateAccessibilityInvariants,
  validateArchetypeInvariants,
  validateColorSchemeCoverage,
  validateDesktopAdaptationCoherence,
  validateLayoutTupleUniqueness,
  validateLcarsInvariants,
  validateMetroInvariants,
  validatePipboyInvariants,
  validateRetroOsInvariants,
  validateStatusHueHygiene,
  validateStructurePaletteDecoupling,
  validateSurfaceHierarchy,
  validateWcagContrast,
} from "./layout-validator/rules.mjs";
import {
  LAYOUT_PAIRED_THEMES,
  auditRepository,
  discoverCatalogThemes,
  formatHumanReport,
  formatJsonReport,
} from "./layout-validator/index.mjs";
import { parseArgs } from "./validate-layouts.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

function makeValidColorScheme(overrides = {}) {
  return {
    primary: "#00AEEF",
    onPrimary: "#00151F",
    primaryContainer: "#005A8D",
    onPrimaryContainer: "#FFFFFF",
    secondary: "#CCCCCC",
    onSecondary: "#000000",
    secondaryContainer: "#444444",
    onSecondaryContainer: "#FFFFFF",
    tertiary: "#999999",
    onTertiary: "#000000",
    tertiaryContainer: "#555555",
    onTertiaryContainer: "#FFFFFF",
    error: "#FF5F5F",
    onError: "#000000",
    errorContainer: "#7A0000",
    onErrorContainer: "#FFFFFF",
    background: "#000000",
    onBackground: "#FFFFFF",
    surface: "#0F0F0F",
    onSurface: "#FFFFFF",
    surfaceVariant: "#1F1F1F",
    onSurfaceVariant: "#D0D0D0",
    outline: "#8B8B8B",
    outlineVariant: "#4B4B4B",
    scrim: "#000000",
    inverseSurface: "#FFFFFF",
    inverseOnSurface: "#000000",
    inversePrimary: "#005A8D",
    ...overrides,
  };
}

function makePassingImpl() {
  return {
    indexCss: `
      button:focus-visible { outline: 2px solid var(--k-focus-ring); }
      @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
    `,
    reducedMotionHook: `window.matchMedia("(prefers-reduced-motion: reduce)")`,
    computeThemeJs: `
      const spatialTokens = {
        touchTargetMinMobile: "var(--ktheme-touch-target-min-mobile, 44px)",
        touchTargetMinDesktop: "var(--ktheme-touch-target-min-desktop, 24px)",
      };
      let focusRing = V.pri;
      if (getContrastRatio(focusRing, V.bg) < 3.0) { focusRing = V.ink; }
    `,
    lookJs: `
      export function actionButtonStyle() { return { height: "44px" }; }
      export function segLooks() { return { pivot: { textTransform: "lowercase" } }; }
    `,
    consoleFrameJsx: `
      const cfBar = {};
      const cfBarGap = {};
      const cfBarEnd = {};
      const cfPlate = {};
      const cfTitle = { textTransform: "uppercase" };
    `,
    deviceFrameJsx: `
      {LK?.card === "crt" ? <div style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,.16) 0 1px, transparent 1px 3px)" }} /> : null}
    `,
    bottomTabsJsx: `
      const isCrt = LK?.card === "crt";
      const tabStyle = { minHeight: "64px" };
    `,
  };
}

describe("color-math utilities", () => {
  it("parses and normalizes hex values", () => {
    assert.equal(isValidHex6("#00AEEF"), true);
    assert.equal(isValidHex6("#fff"), false);
    assert.deepEqual(parseHex("#0f8"), { r: 0, g: 255, b: 136, a: 1 });
    assert.equal(normalizeHex("#0f8"), "#00FF88");
    assert.equal(parseHex("not-hex"), null);
  });

  it("computes WCAG 2.2 luminance and contrast ratio accurately", () => {
    assert.equal(relativeLuminance("#000000"), 0);
    assert.equal(relativeLuminance("#FFFFFF"), 1);
    assert.equal(Math.round(contrastRatio("#FFFFFF", "#000000")), 21);
    assert.equal(contrastRatio("#777777", "#777777"), 1);
  });

  it("alpha-blends translucent scanlines over backgrounds", () => {
    assert.equal(alphaBlend("#000000", 0.5, "#FFFFFF"), "#808080");
    assert.equal(alphaBlend("#000000", 0, "#2BFF6A"), "#2BFF6A");
  });

  it("computes HSL, hue distance, and achromatic classification", () => {
    const red = hexToHsl("#FF0000");
    const cyan = hexToHsl("#00FFFF");
    assert.equal(red.h, 0);
    assert.equal(cyan.h, 180);
    assert.equal(hueDistance(355, 5), 10);
    assert.equal(isAchromatic("#CCCCCC"), true);
    assert.equal(isAchromatic("#00AEEF"), false);
  });
});

describe("28-role colorScheme coverage", () => {
  it("passes when all 28 required roles are present and valid", () => {
    const checks = validateColorSchemeCoverage(
      makeValidColorScheme(),
      "test.json"
    );
    assert.equal(REQUIRED_COLOR_SCHEME_ROLES.length, 28);
    assert.ok(checks.every((c) => c.status === "PASS"));
  });

  it("fails when roles are missing or malformed", () => {
    const scheme = makeValidColorScheme({ primary: "#FFF" });
    delete scheme.inversePrimary;
    const checks = validateColorSchemeCoverage(scheme, "test.json");
    const coverage = checks.find(
      (c) => c.id === "color-scheme.28-role-coverage"
    );
    const hexCheck = checks.find((c) => c.id === "color-scheme.valid-hex");
    assert.equal(coverage.status, "FAIL");
    assert.match(coverage.message, /inversePrimary/);
    assert.equal(hexCheck.status, "FAIL");
    assert.match(hexCheck.message, /primary/);
  });
});

describe("structure-vs-palette decoupling and parity", () => {
  it("passes for a decoupled layout in parity across registries", () => {
    const layoutDef = {
      id: "metro",
      name: "Metro",
      navModel: "TILES",
      cornerProfile: "SHARP",
      densityProfile: "COMFORTABLE",
      motionProfile: "STANDARD",
      font: '"Segoe UI", sans-serif',
      displayFont: '"Segoe UI", sans-serif',
      cardLook: "flat",
      headLook: "pivot",
      segLook: "pivot",
      description: "Flat tiles layout.",
    };
    const reactLayout = {
      id: "metro",
      nav: "TILES",
      font: '"Segoe UI",sans-serif',
      dfont: '"Segoe UI",sans-serif',
      look: { card: "flat", head: "pivot", seg: "pivot" },
    };
    const checks = validateStructurePaletteDecoupling({
      layoutDef,
      reactLayout,
      legacyLayout: reactLayout,
      source: "docs/layout-variations.json",
    });
    assert.ok(checks.every((c) => c.status === "PASS"));
  });

  it("fails when layout definitions embed hardcoded colors in structural keys or drift from React", () => {
    const layoutDef = {
      id: "metro",
      navModel: "TILES",
      cardLook: "flat",
      headLook: "pivot",
      segLook: "pivot",
      font: '"Segoe UI", sans-serif',
      displayFont: '"Segoe UI", sans-serif',
      accentColor: "#00AEEF",
    };
    const reactLayout = {
      id: "metro",
      nav: "TABS",
      font: '"Segoe UI", sans-serif',
      dfont: '"Segoe UI", sans-serif',
      look: { card: "box", head: "pivot", seg: "pivot" },
      s: { bg: "rgba(0, 174, 239, 0.2)" },
    };
    const checks = validateStructurePaletteDecoupling({
      layoutDef,
      reactLayout,
      source: "docs/layout-variations.json",
    });
    assert.equal(
      checks.find((c) => c.id === "decoupling.layout-json-no-colors").status,
      "FAIL"
    );
    assert.equal(
      checks.find((c) => c.id === "decoupling.react-layout-no-colors").status,
      "FAIL"
    );
    assert.equal(
      checks.find((c) => c.id === "decoupling.react-parity").status,
      "FAIL"
    );
  });

  it("checks normalized monoFont against mfont in decoupling.react-parity", () => {
    const baseLayoutDef = {
      id: "pipboy",
      navModel: "TABS",
      cardLook: "crt",
      headLook: "stack",
      segLook: "fill",
      font: '"Share Tech Mono", "JetBrains Mono", "IBM Plex Mono", monospace',
      displayFont: '"Share Tech Mono", "JetBrains Mono", monospace',
      monoFont:
        '"Share Tech Mono", "JetBrains Mono", "IBM Plex Mono", monospace',
    };
    const matchingReact = {
      id: "pipboy",
      nav: "TABS",
      font: '"Share Tech Mono","JetBrains Mono","IBM Plex Mono",monospace',
      dfont: '"Share Tech Mono","JetBrains Mono",monospace',
      mfont: '"Share Tech Mono","JetBrains Mono","IBM Plex Mono",monospace',
      look: { card: "crt", head: "stack", seg: "fill" },
    };
    const passChecks = validateStructurePaletteDecoupling({
      layoutDef: baseLayoutDef,
      reactLayout: matchingReact,
      source: "docs/layout-variations.json",
    });
    assert.equal(
      passChecks.find((c) => c.id === "decoupling.react-parity").status,
      "PASS"
    );

    const mismatchedReact = {
      ...matchingReact,
      mfont: '"Courier New",monospace',
    };
    const failChecks = validateStructurePaletteDecoupling({
      layoutDef: baseLayoutDef,
      reactLayout: mismatchedReact,
      source: "docs/layout-variations.json",
    });
    const parityCheck = failChecks.find(
      (c) => c.id === "decoupling.react-parity"
    );
    assert.equal(parityCheck.status, "FAIL");
    assert.match(parityCheck.message, /monoFont/);

    const missingMfontChecks = validateStructurePaletteDecoupling({
      layoutDef: baseLayoutDef,
      reactLayout: { ...matchingReact, mfont: undefined },
      source: "docs/layout-variations.json",
    });
    assert.equal(
      missingMfontChecks.find((c) => c.id === "decoupling.react-parity").status,
      "FAIL"
    );
  });

  it("ignores prose metadata keys (description, note) while strictly scanning structural and style keys", () => {
    const proseOnly = {
      id: "lcars",
      navModel: "SWEEP",
      cardLook: "flat",
      headLook: "sweep",
      segLook: "pill",
      font: '"Antonio", sans-serif',
      displayFont: '"Antonio", sans-serif',
      description: "Pure-black #000000 void with rgba(255, 153, 0, 0.5) prose.",
      note: "Mentions #FF9900 and hsl(30, 100%, 50%) in documentation text.",
    };
    assert.deepEqual(hasHardcodedColor(proseOnly, "lcars"), []);

    const reactProseOnly = {
      id: "lcars",
      nav: "SWEEP",
      font: '"Antonio", sans-serif',
      dfont: '"Antonio", sans-serif',
      look: { card: "flat", head: "sweep", seg: "pill" },
      note: "Authentic LCARS on #000000 void.",
      s: { rs: "0px", rl: "24px" },
    };
    const checks = validateStructurePaletteDecoupling({
      layoutDef: proseOnly,
      reactLayout: reactProseOnly,
      source: "docs/layout-variations.json",
    });
    assert.ok(checks.every((c) => c.status === "PASS"));

    const structuralColor = {
      ...reactProseOnly,
      s: { ...reactProseOnly.s, borderColor: "#000000" },
    };
    const findings = hasHardcodedColor(structuralColor, "LAYOUTS.lcars");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].path, "LAYOUTS.lcars.s.borderColor");
  });
});

describe("WCAG 2.2 contrast and status hue hygiene", () => {
  it("passes accessible text (>= 4.5:1) and UI chrome (>= 3.0:1) pairs", () => {
    const checks = validateWcagContrast(makeValidColorScheme(), "test.json");
    assert.ok(checks.every((c) => c.status === "PASS"));
  });

  it("fails text below 4.5:1 and outline chrome below 3.0:1", () => {
    const scheme = makeValidColorScheme({
      onSurfaceVariant: "#444444",
      outline: "#222222",
    });
    const checks = validateWcagContrast(scheme, "test.json");
    assert.equal(
      checks.find(
        (c) => c.id === "wcag.text-contrast.onSurfaceVariant-on-surface"
      ).status,
      "FAIL"
    );
    assert.equal(
      checks.find((c) => c.id === "wcag.ui-contrast.outline-on-surface").status,
      "FAIL"
    );
  });

  it("exempts decorative outlineVariant hairlines below 3.0:1 per D211 while keeping interactive outline >= 3.0:1", () => {
    const scheme = makeValidColorScheme({
      outlineVariant: "#1A1A1A",
    });
    const checks = validateWcagContrast(scheme, "test.json");
    assert.ok(checks.every((c) => c.status === "PASS"));
    assert.equal(
      checks.find((c) => c.id === "wcag.ui-contrast.outlineVariant-on-surface"),
      undefined
    );
  });

  it("detects status hue collisions between ok, warn, and err", () => {
    const collidingPalette = {
      c: {
        surf: "#000000",
        ok: "#F09609",
        warn: "#F0A30A",
        err: "#F25360",
      },
    };
    const checks = validateStatusHueHygiene(
      makeValidColorScheme(),
      collidingPalette,
      "test.json"
    );
    assert.equal(
      checks.find((c) => c.id === "status-hue.semantic-triad-distinct").status,
      "FAIL"
    );
  });

  it("enforces >= 4.5:1 status contrast against background, surface, and on* fills", () => {
    const lowContrastPalette = {
      c: {
        bg: "#5FA8A0",
        surf: "#C3C7CB",
        ok: "#006400",
        onok: "#555555",
        warn: "#7A4D00",
        onwarn: "#FFFFFF",
        err: "#A80000",
        onerr: "#FFFFFF",
      },
    };
    const checks = validateStatusHueHygiene(
      makeValidColorScheme({
        background: "#5FA8A0",
        surface: "#C3C7CB",
        error: "#A80000",
        onError: "#FFFFFF",
      }),
      lowContrastPalette,
      "retro-os.json"
    );
    assert.equal(
      checks.find((c) => c.id === "status-hue.ok-contrast").status,
      "FAIL"
    );
    assert.equal(
      checks.find((c) => c.id === "status-hue.ok-background-contrast").status,
      "FAIL"
    );
    assert.equal(
      checks.find((c) => c.id === "status-hue.warn-contrast").status,
      "FAIL"
    );
    assert.equal(
      checks.find((c) => c.id === "status-hue.warn-background-contrast").status,
      "FAIL"
    );
    assert.equal(
      checks.find((c) => c.id === "status-hue.err-background-contrast").status,
      "FAIL"
    );
    assert.equal(
      checks.find((c) => c.id === "status-hue.onok-contrast").status,
      "FAIL"
    );
  });
});

describe("accessibility invariants", () => {
  it("passes when reduced motion, focus-visible, and target floors exist", () => {
    const checks = validateAccessibilityInvariants(makePassingImpl());
    assert.ok(checks.every((c) => c.status === "PASS"));
  });

  it("fails when reduced motion, focus-visible, or target floors are missing", () => {
    const checks = validateAccessibilityInvariants({
      indexCss: "body { color: white; }",
      reducedMotionHook: "",
      computeThemeJs: "",
      lookJs: "",
      bottomTabsJsx: "",
    });
    assert.ok(checks.every((c) => c.status === "FAIL"));
  });
});

describe("layout-family structural invariants", () => {
  it("validates Metro invariants (passing and failing fixtures)", () => {
    const metroLayout = {
      id: "metro",
      navModel: "TILES",
      cornerProfile: "SHARP",
      cardLook: "flat",
      headLook: "pivot",
      segLook: "pivot",
    };
    const metroReact = {
      s: { rs: "0px", rl: "0px", rp: "0px", navr: "0px" },
    };
    const goodTheme = {
      id: "metro-zune",
      source: "docs/metro-zune.json",
      data: {
        colorScheme: makeValidColorScheme({
          background: "#000000",
          primary: "#F09609",
          secondary: "#CCCCCC",
          tertiary: "#999999",
        }),
        effects: { shadows: { enabled: false } },
        adaptation: {
          desktopAdaptation: {
            windowChrome: {
              cornerStyle: "sharp",
              panelRadius: 0,
              controlRadius: 0,
              shadow: "none",
            },
            menuBar: { dropdownRadius: 0 },
            taskbar: { buttonRadius: 0, quickChatBorderRadius: 0 },
            cameraHud: { panelRadius: 0, buttonRadius: 0 },
          },
        },
      },
    };
    const passChecks = validateMetroInvariants({
      layoutDef: metroLayout,
      reactLayout: metroReact,
      pairedThemes: [goodTheme],
      impl: makePassingImpl(),
    });
    assert.ok(passChecks.every((c) => c.status === "PASS"));

    const badTheme = {
      id: "metro-cyan",
      source: "docs/metro-cyan.json",
      data: {
        colorScheme: makeValidColorScheme({
          background: "#111111",
          primary: "#00AEEF",
          secondary: "#FF00AA",
          tertiary: "#00CC6A",
        }),
        effects: { shadows: { enabled: true } },
        adaptation: {
          desktopAdaptation: {
            windowChrome: {
              cornerStyle: "rounded",
              panelRadius: 8,
              controlRadius: 8,
              shadow: "0 4px 12px rgba(0,0,0,0.5)",
            },
            menuBar: { dropdownRadius: 8 },
            taskbar: { buttonRadius: 8, quickChatBorderRadius: 8 },
            cameraHud: { panelRadius: 8, buttonRadius: 8 },
          },
        },
      },
    };
    const failChecks = validateMetroInvariants({
      layoutDef: metroLayout,
      reactLayout: metroReact,
      pairedThemes: [badTheme],
      impl: makePassingImpl(),
    });
    assert.equal(
      failChecks.find((c) => c.id === "metro.metro-cyan.void-background")
        .status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "metro.metro-cyan.flat-surfaces").status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "metro.metro-cyan.zero-corners").status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "metro.metro-cyan.single-accent").status,
      "FAIL"
    );
  });

  it("validates LCARS invariants (passing and failing fixtures)", () => {
    const lcarsLayout = {
      id: "lcars",
      navModel: "SWEEP",
      cornerProfile: "PILLED",
      cardLook: "cap",
      headLook: "sweep",
      displayFont: '"Antonio", sans-serif',
    };
    const lcarsReact = {
      s: { rs: "999px", rl: "28px", rp: "22px", navr: "0 999px 999px 0" },
    };
    const goodTheme = {
      id: "lcars-tng",
      source: "docs/lcars-tng.json",
      data: {
        colorScheme: makeValidColorScheme({ background: "#000000" }),
        effects: { shadows: { enabled: false } },
        adaptation: {
          desktopAdaptation: {
            windowChrome: {
              headerStyle: "lcars-elbow",
              cornerStyle: "pill",
              controlRadius: 999,
            },
            sweep: { showElbowBar: true, titleCapRadius: "999px" },
          },
        },
      },
    };
    const passChecks = validateLcarsInvariants({
      layoutDef: lcarsLayout,
      reactLayout: lcarsReact,
      legacyAliases: { sweep: "lcars" },
      pairedThemes: [goodTheme],
      impl: makePassingImpl(),
    });
    assert.ok(passChecks.every((c) => c.status === "PASS"));

    const failChecks = validateLcarsInvariants({
      layoutDef: { ...lcarsLayout, displayFont: '"Roboto", sans-serif' },
      reactLayout: { s: { rs: "999px", rl: "999px", navr: "999px" } },
      legacyAliases: {},
      pairedThemes: [
        {
          id: "lcars-tng",
          source: "docs/lcars-tng.json",
          data: {
            colorScheme: makeValidColorScheme({ background: "#120C1C" }),
            effects: { shadows: { enabled: true } },
            adaptation: { desktopAdaptation: {} },
          },
        },
      ],
      impl: makePassingImpl(),
    });
    assert.equal(
      failChecks.find((c) => c.id === "lcars.pill-outer-caps-only").status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "lcars.condensed-uppercase-antonio")
        .status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "lcars.lcars-tng.void-background").status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "lcars.lcars-tng.flat-opaque-bars")
        .status,
      "FAIL"
    );
  });

  it("validates Pip-Boy invariants including scanline contrast preservation", () => {
    const pipLayout = {
      id: "pipboy",
      cornerProfile: "SHARP",
      font: '"Share Tech Mono", monospace',
      displayFont: '"Share Tech Mono", monospace',
    };
    const pipReact = { s: { rs: "2px", navr: "2px" } };
    const goodTheme = {
      id: "pipboy",
      source: "docs/pipboy.json",
      data: {
        colorScheme: makeValidColorScheme({
          background: "#021207",
          onBackground: "#A8FFBE",
          surface: "#062613",
          onSurface: "#A8FFBE",
          surfaceVariant: "#0A381C",
          onSurfaceVariant: "#6FE38C",
        }),
        typography: { fontFamily: '"Share Tech Mono", monospace' },
        adaptation: {
          desktopAdaptation: {
            windowChrome: { panelRadius: 2, controlRadius: 2 },
            taskbar: { buttonRadius: 2 },
          },
        },
      },
    };
    const passChecks = validatePipboyInvariants({
      layoutDef: pipLayout,
      reactLayout: pipReact,
      pairedThemes: [goodTheme],
      impl: makePassingImpl(),
    });
    assert.ok(passChecks.every((c) => c.status === "PASS"));

    const lowContrastTheme = {
      id: "pipboy-amber",
      source: "docs/pipboy-amber.json",
      data: {
        colorScheme: makeValidColorScheme({
          background: "#140B02",
          onBackground: "#554422",
          surface: "#140B02",
          onSurface: "#554422",
          surfaceVariant: "#140B02",
          onSurfaceVariant: "#554422",
        }),
        adaptation: {
          desktopAdaptation: {
            windowChrome: { panelRadius: 4, controlRadius: 4 },
            taskbar: { buttonRadius: 4 },
          },
        },
      },
    };
    const failChecks = validatePipboyInvariants({
      layoutDef: pipLayout,
      reactLayout: pipReact,
      pairedThemes: [lowContrastTheme],
      impl: makePassingImpl(),
    });
    assert.equal(
      failChecks.find((c) => c.id === "pipboy.pipboy-amber.2px-corners").status,
      "FAIL"
    );
    assert.equal(
      failChecks.find(
        (c) =>
          c.id ===
          "pipboy.pipboy-amber.scanline-contrast.onBackground-on-background"
      ).status,
      "FAIL"
    );
  });

  it("validates Retro OS / Win98 invariants (bevels, navy title bar, zero-blur shadows, typography, contrast)", () => {
    const validTypography = {
      fontFamily: '"Tahoma", "Segoe UI", sans-serif',
      fontSize: { small: 12, medium: 16, large: 20, xlarge: 28 },
      fontWeight: { light: 300, regular: 400, medium: 500, bold: 700 },
      lineHeight: 1.55,
      letterSpacing: 0,
    };
    const goodTheme = {
      id: "retro-os",
      source: "docs/retro-os.json",
      data: {
        colorScheme: makeValidColorScheme({
          primary: "#000080",
          onPrimary: "#FFFFFF",
          background: "#5FA8A0",
          onBackground: "#101010",
          surface: "#C3C7CB",
          onSurface: "#101010",
          surfaceVariant: "#D6D3CE",
          onSurfaceVariant: "#3D3D3D",
        }),
        effects: {
          shadows: {
            enabled: true,
            elevation: 2,
            blur: 0,
            color: "#00000073",
          },
        },
        typography: validTypography,
        adaptation: {
          componentOverrides: [
            {
              selector: ".retro-panel",
              styles: {
                "border-top": "2px solid #FFFFFF",
                "border-left": "2px solid #FFFFFF",
                "border-bottom": "2px solid #404040",
                "border-right": "2px solid #404040",
              },
            },
          ],
          desktopAdaptation: {
            windowChrome: {
              headerStyle: "win98-classic",
              cornerStyle: "sharp",
              panelRadius: 0,
              controlRadius: 0,
              shadow: "2px 2px 0 rgba(0, 0, 0, 0.45)",
            },
            menuBar: {
              dropdownShadow: "2px 2px 0 rgba(0, 0, 0, 0.45)",
            },
            cameraHud: {
              shadow: "2px 2px 0 rgba(0, 0, 0, 0.45)",
            },
          },
        },
      },
    };
    const win95Theme = {
      ...goodTheme,
      id: "win95-classic",
      source: "docs/win95-classic.json",
      data: {
        ...goodTheme.data,
        colorScheme: makeValidColorScheme({
          primary: "#0B2C8A",
          onPrimary: "#FFFFFF",
          background: "#DCE0E4",
          onBackground: "#0B0E12",
          surface: "#EAECEF",
          onSurface: "#0B0E12",
          surfaceVariant: "#C9CFD6",
          onSurfaceVariant: "#333942",
        }),
      },
    };
    const passChecks = validateRetroOsInvariants({
      pairedThemes: [goodTheme, win95Theme],
      impl: makePassingImpl(),
    });
    assert.ok(
      passChecks.every((c) => c.status === "PASS"),
      passChecks
        .filter((c) => c.status !== "PASS")
        .map((c) => `${c.id}: ${c.message}`)
        .join("; ")
    );
    assert.deepEqual(LAYOUT_PAIRED_THEMES["retro-os"].themeIds, [
      "retro-os",
      "win95-classic",
    ]);
    assert.deepEqual(LAYOUT_PAIRED_THEMES["retro-os"].paletteKeys, [
      "retro_os",
      "win95_classic",
    ]);

    const badTheme = {
      id: "retro-os",
      source: "docs/retro-os.json",
      data: {
        colorScheme: makeValidColorScheme({
          primary: "#123456",
          onPrimary: "#FFFFFF",
          surface: "#C3C7CB",
          onSurfaceVariant: "#999999",
        }),
        effects: {
          shadows: {
            enabled: true,
            elevation: 3,
            blur: 6,
            color: "#00000055",
          },
        },
        adaptation: {
          desktopAdaptation: {
            windowChrome: {
              headerStyle: "terminal-bar",
              cornerStyle: "sharp",
              panelRadius: 4,
              controlRadius: 4,
              shadow: "0 14px 34px rgba(0, 0, 0, 0.55)",
            },
            menuBar: {
              dropdownShadow: "2px 2px 6px rgba(0, 0, 0, 0.45)",
            },
            cameraHud: {
              shadow: "2px 2px 0 rgba(0, 0, 0, 0.45)",
            },
          },
        },
      },
    };
    const failChecks = validateRetroOsInvariants({
      pairedThemes: [badTheme],
      impl: makePassingImpl(),
    });
    assert.equal(
      failChecks.find((c) => c.id === "retro-os.classic-navy-titlebar").status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "retro-os.zero-blur-effects-shadow")
        .status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "retro-os.zero-blur-desktop-shadows")
        .status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "retro-os.typography-tokens").status,
      "FAIL"
    );
    assert.equal(
      failChecks.find((c) => c.id === "retro-os.directional-3d-bevels").status,
      "FAIL"
    );
    assert.equal(
      failChecks.find(
        (c) =>
          c.id === "retro-os.secondary-contrast.onSurfaceVariant-on-surface"
      ).status,
      "FAIL"
    );
  });

  it("validates all 10 remaining layout archetypes", () => {
    const cases = [
      {
        layoutDef: {
          id: "frutiger_aero",
          navModel: "TABS",
          cornerProfile: "ROUNDED",
          densityProfile: "COMFORTABLE",
          cardLook: "gloss",
          segLook: "fill",
        },
        reactLayout: { s: { rs: "12px", rl: "18px" } },
      },
      {
        layoutDef: {
          id: "art_deco",
          navModel: "RAIL",
          cornerProfile: "SHARP",
          cardLook: "rule",
          headLook: "rule",
          segLook: "text",
          font: '"Jost", sans-serif',
        },
        reactLayout: {
          s: { rs: "0px", rl: "0px", rp: "0px", navr: "0px", tls: ".35em" },
        },
      },
      {
        layoutDef: {
          id: "terminal",
          navModel: "TABS",
          cornerProfile: "SHARP",
          densityProfile: "STANDARD",
          cardLook: "box",
          font: '"JetBrains Mono", monospace',
          displayFont: '"JetBrains Mono", monospace',
        },
        reactLayout: { s: { rs: "4px", tls: ".26em" } },
      },
      {
        layoutDef: {
          id: "modern_glass",
          navModel: "TABS",
          cornerProfile: "ROUNDED",
          motionProfile: "EXPRESSIVE",
          cardLook: "frosted",
          segLook: "fill",
        },
        reactLayout: { s: { rs: "14px", rl: "22px" } },
      },
      {
        layoutDef: {
          id: "material3",
          navModel: "TABS",
          cornerProfile: "ROUNDED",
          cardLook: "tonal",
          segLook: "fill",
          font: '"Roboto", sans-serif',
        },
        reactLayout: { s: { rs: "12px", rl: "24px", navr: "999px" } },
      },
      {
        layoutDef: {
          id: "cyberpunk",
          navModel: "RAIL",
          cornerProfile: "SHARP",
          motionProfile: "EXPRESSIVE",
          cardLook: "chamfer",
          headLook: "sweep",
          font: '"JetBrains Mono", monospace',
          displayFont: '"JetBrains Mono", monospace',
        },
        reactLayout: {
          s: { rs: "0px", rl: "0px", rp: "0px", navr: "0px" },
        },
      },
      {
        layoutDef: {
          id: "press",
          navModel: "TABS",
          cornerProfile: "SHARP",
          densityProfile: "COMPACT",
          cardLook: "quiet",
          headLook: "editorial",
          segLook: "text",
          font: '"Source Serif 4", Georgia, serif',
        },
        reactLayout: {
          s: { rs: "2px", navr: "2px" },
          look: { measure: "58ch" },
        },
      },
      {
        layoutDef: {
          id: "swiss",
          navModel: "RAIL",
          cornerProfile: "SHARP",
          cardLook: "rule",
          segLook: "text",
          font: '"Helvetica Neue", Helvetica, sans-serif',
        },
        reactLayout: {
          s: { rs: "0px", rl: "0px", rp: "0px", navr: "0px" },
          look: { chips: false },
        },
      },
      {
        layoutDef: {
          id: "brutalist",
          navModel: "TABS",
          cornerProfile: "SHARP",
          densityProfile: "COMPACT",
          cardLook: "box",
          segLook: "text",
          displayFont: '"Courier New", monospace',
        },
        reactLayout: {
          s: { rs: "0px", rl: "0px", rp: "0px", navr: "0px" },
          look: { chips: false },
        },
      },
      {
        layoutDef: {
          id: "skeuomorph",
          navModel: "TABS",
          cornerProfile: "ROUNDED",
          densityProfile: "STANDARD",
          cardLook: "bevel",
          segLook: "fill",
        },
        reactLayout: {
          s: { rs: "10px", rl: "18px" },
          look: { chips: true },
        },
      },
      {
        layoutDef: {
          id: "winamp",
          navModel: "TABS",
          cornerProfile: "SHARP",
          densityProfile: "COMPACT",
          cardLook: "bevel",
          headLook: "stack",
          segLook: "fill",
          sliderTrackStyle: "SHARP",
          loginHeaderStyle: "WINAMP_DECK",
          previewCardChrome: "BEVEL_3D",
          font: '"JetBrains Mono", "IBM Plex Mono", monospace',
          displayFont: '"JetBrains Mono", monospace',
        },
        reactLayout: {
          s: { rs: "0px", rl: "2px", rp: "1px", navr: "0px" },
          look: { card: "bevel", head: "stack", seg: "fill", chips: true },
        },
      },
    ];

    for (const c of cases) {
      const checks = validateArchetypeInvariants(c);
      assert.equal(checks.length, 1, `Expected 1 check for ${c.layoutDef.id}`);
      assert.equal(
        checks[0].status,
        "PASS",
        `Expected ${c.layoutDef.id} to pass: ${checks[0].message}`
      );

      // Mutate cornerProfile to verify failure detection
      const broken = validateArchetypeInvariants({
        layoutDef: { ...c.layoutDef, cornerProfile: "INVALID" },
        reactLayout: c.reactLayout,
      });
      assert.equal(
        broken[0].status,
        "FAIL",
        `Expected mutated ${c.layoutDef.id} to fail`
      );
    }

    // Verify Winamp-specific contract check ID, category, and structural mutations
    const winampCase = cases.find((c) => c.layoutDef.id === "winamp");
    const winampPass = validateArchetypeInvariants(winampCase);
    assert.equal(winampPass[0].id, "winamp.beveled-deck-contract");
    assert.equal(winampPass[0].category, "layout-invariant");

    const winampBadRadius = validateArchetypeInvariants({
      layoutDef: winampCase.layoutDef,
      reactLayout: {
        ...winampCase.reactLayout,
        s: { ...winampCase.reactLayout.s, rl: "8px" },
      },
    });
    assert.equal(winampBadRadius[0].status, "FAIL");

    const winampBadChrome = validateArchetypeInvariants({
      layoutDef: { ...winampCase.layoutDef, previewCardChrome: "FLAT_CARD" },
      reactLayout: winampCase.reactLayout,
    });
    assert.equal(winampBadChrome[0].status, "FAIL");

    const winampBadFont = validateArchetypeInvariants({
      layoutDef: { ...winampCase.layoutDef, font: '"Inter", sans-serif' },
      reactLayout: winampCase.reactLayout,
    });
    assert.equal(winampBadFont[0].status, "FAIL");
  });
});

describe("CLI, report formatters, and repository integration", () => {
  it("parses CLI flags accurately", () => {
    const parsed = parseArgs([
      "--json",
      "--json-out",
      "out.json",
      "--layout",
      "metro,lcars",
      "--layout",
      "retro-os",
      "--report-only",
      "--strict",
      "--no-color",
    ]);
    assert.equal(parsed.json, true);
    assert.equal(parsed.jsonOut, "out.json");
    assert.deepEqual(parsed.layouts, ["metro", "lcars", "retro-os"]);
    assert.equal(parsed.reportOnly, true);
    assert.equal(parsed.strict, true);
    assert.equal(parsed.noColor, true);
  });

  it("audits all 21 layout targets and all 64 catalog themes in the repository and formats human & JSON reports", async () => {
    const report = await auditRepository(REPO_ROOT);
    assert.equal(report.schemaVersion, 1);
    assert.equal(report.layouts.length, 21);
    assert.equal(report.themes.length, 64);
    assert.equal(report.summary.totalThemes, 64);
    assert.equal(report.summary.passedThemes, 64);
    assert.equal(report.summary.failedThemes, 0);
    assert.equal(report.summary.errorCount, 0);
    assert.equal(report.summary.pass, true);
    assert.ok(report.summary.totalChecks > 1000);

    const ids = report.layouts.map((l) => l.id);
    for (const expectedId of [
      "metro",
      "lcars",
      "pipboy",
      "retro-os",
      "frutiger_aero",
      "art_deco",
      "terminal",
      "modern_glass",
      "material3",
      "cyberpunk",
      "press",
      "swiss",
      "brutalist",
      "skeuomorph",
      "polished",
      "orbital",
      "compact",
      "stargate",
      "winamp",
      "psp_xmb",
      "mac_aqua",
    ]) {
      assert.ok(ids.includes(expectedId), `Missing target ${expectedId}`);
    }

    const themeIds = report.themes.map((t) => t.id);
    for (const expectedThemeId of [
      "emerald-silver",
      "obsidian-crimson",
      "rose-gold",
      "royal-silver",
      "retro-os",
      "bauhaus",
      "art-deco",
      "stargate-atlantis",
      "stargate-sg1",
    ]) {
      assert.ok(
        themeIds.includes(expectedThemeId),
        `Missing catalog theme ${expectedThemeId}`
      );
    }

    const human = formatHumanReport(report, { color: false });
    assert.match(
      human,
      /LINKPOINT LAYOUT INVARIANT & ACCESSIBILITY VALIDATION REPORT/
    );
    assert.match(human, /Metro \(metro\)/);
    assert.match(human, /Retro OS \(Win98\) \(retro-os\)/);
    assert.match(human, /Theme Catalog Coverage \(64\/64 themes passed\)/);

    const json = JSON.parse(formatJsonReport(report));
    assert.equal(json.schemaVersion, 1);
    assert.equal(json.layouts.length, 21);
    assert.equal(json.themes.length, 64);

    // All 64 catalog palettes must be audited for status hue hygiene with zero failures
    const catalogStatusChecks = report.global.checks.filter(
      (c) =>
        c.category === "status-hue" &&
        c.source !== "docs/layout-variations.json"
    );
    const auditedPaletteSources = new Set(
      catalogStatusChecks.map((c) => c.source)
    );
    assert.equal(auditedPaletteSources.size, 64);
    assert.deepEqual(
      catalogStatusChecks.filter((c) => c.status === "FAIL"),
      []
    );

    // Winamp layout report must run both winamp.beveled-deck-contract and surface-hierarchy.* checks
    const winampReport = report.layouts.find((l) => l.id === "winamp");
    assert.ok(winampReport, "Expected winamp layout report");
    const winampDeckCheck = winampReport.checks.find(
      (c) => c.id === "winamp.beveled-deck-contract"
    );
    assert.ok(
      winampDeckCheck,
      "Expected winamp.beveled-deck-contract check in winamp report"
    );
    assert.equal(winampDeckCheck.category, "layout-invariant");
    assert.equal(winampDeckCheck.status, "PASS");

    const winampSurfaceChecks = winampReport.checks.filter((c) =>
      c.id.startsWith("surface-hierarchy.")
    );
    assert.ok(
      winampSurfaceChecks.length >= 4,
      `Expected surface-hierarchy.* checks in winamp report, got ${winampSurfaceChecks.length}`
    );
    assert.deepEqual(
      winampSurfaceChecks.filter((c) => c.status === "FAIL"),
      []
    );
  });

  it("automatically discovers and audits newly added Ktheme JSON files in docs/ without editing LAYOUT_PAIRED_THEMES", async () => {
    const tmpRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-catalog-test-")
    );
    try {
      const tmpDocs = path.join(tmpRoot, "docs");
      fs.mkdirSync(tmpDocs, { recursive: true });
      fs.copyFileSync(
        path.join(REPO_ROOT, "docs/layout-variations.json"),
        path.join(tmpDocs, "layout-variations.json")
      );
      fs.cpSync(
        path.join(REPO_ROOT, "docs/shared"),
        path.join(tmpDocs, "shared"),
        { recursive: true }
      );

      // Add a brand-new Ktheme JSON file not present in LAYOUT_PAIRED_THEMES or themeRegistry.js
      const customTheme = {
        metadata: { id: "custom-new-theme", name: "Custom New Theme" },
        darkMode: true,
        colorScheme: makeValidColorScheme({
          onSurface: "#141414", // Intentional contrast failure on #121212 surface
        }),
      };
      fs.writeFileSync(
        path.join(tmpDocs, "custom-new-theme.json"),
        JSON.stringify(customTheme, null, 2),
        "utf8"
      );

      const discovered = discoverCatalogThemes(tmpRoot, {}, null);
      assert.ok(discovered.some((t) => t.id === "custom-new-theme"));

      const report = await auditRepository(tmpRoot);
      const customReport = report.themes.find(
        (t) => t.id === "custom-new-theme"
      );
      assert.ok(customReport, "Expected custom-new-theme to be audited");
      assert.equal(customReport.status, "FAIL");
      assert.ok(
        customReport.violations.some(
          (v) => v.id === "wcag.text-contrast.onSurface-on-surface"
        )
      );
      assert.equal(report.summary.pass, false);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("gates generate-theme-catalog.mjs --check on clean and mutated catalogs", () => {
    const cleanRes = spawnSync(
      process.execPath,
      [path.join(REPO_ROOT, "scripts/generate-theme-catalog.mjs"), "--check"],
      { encoding: "utf8" }
    );
    assert.equal(cleanRes.status, 0, cleanRes.stderr);

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "catalog-gate-"));
    try {
      fs.cpSync(path.join(REPO_ROOT, "docs"), path.join(tmpRoot, "docs"), {
        recursive: true,
        filter: (src) =>
          !src.includes("node_modules") && !src.includes("screenshots"),
      });
      fs.cpSync(
        path.join(REPO_ROOT, "scripts"),
        path.join(tmpRoot, "scripts"),
        { recursive: true }
      );
      fs.cpSync(
        path.join(REPO_ROOT, "tools/layout-validator"),
        path.join(tmpRoot, "tools/layout-validator"),
        { recursive: true }
      );

      const overlayPath = path.join(
        tmpRoot,
        "scripts/theme-catalog-overlay.json"
      );
      const originalOverlay = fs.readFileSync(overlayPath, "utf8");

      // Case 1: Inject identical ok/warn hex
      const collidingOverlay = JSON.parse(originalOverlay);
      collidingOverlay.palettes[0].extra.warn =
        collidingOverlay.palettes[0].extra.ok;
      fs.writeFileSync(
        overlayPath,
        JSON.stringify(collidingOverlay, null, 2) + "\n",
        "utf8"
      );
      const collisionRes = spawnSync(
        process.execPath,
        [path.join(tmpRoot, "scripts/generate-theme-catalog.mjs"), "--check"],
        { encoding: "utf8" }
      );
      assert.equal(collisionRes.status, 1);
      assert.match(collisionRes.stderr, /status-hue\.semantic-triad-distinct/);

      // Case 2: Inject low-contrast status token
      const lowContrastOverlay = JSON.parse(originalOverlay);
      lowContrastOverlay.palettes[0].extra.ok = "#777777";
      fs.writeFileSync(
        overlayPath,
        JSON.stringify(lowContrastOverlay, null, 2) + "\n",
        "utf8"
      );
      const lowContrastRes = spawnSync(
        process.execPath,
        [path.join(tmpRoot, "scripts/generate-theme-catalog.mjs"), "--check"],
        { encoding: "utf8" }
      );
      assert.equal(lowContrastRes.status, 1);
      assert.match(
        lowContrastRes.stderr,
        /status-hue\.ok-(background-)?contrast/
      );

      // Case 3: Inject duplicate surfaceContainer steps (collapsed ladder)
      const collapsedOverlay = JSON.parse(originalOverlay);
      const cobaltEntry = collapsedOverlay.palettes.find(
        (p) => p.id === "linkpoint-cobalt"
      );
      cobaltEntry.surfaceContainers.surfaceContainerLow =
        cobaltEntry.surfaceContainers.surfaceContainer;
      fs.writeFileSync(
        overlayPath,
        JSON.stringify(collapsedOverlay, null, 2) + "\n",
        "utf8"
      );
      const collapsedRes = spawnSync(
        process.execPath,
        [path.join(tmpRoot, "scripts/generate-theme-catalog.mjs"), "--check"],
        { encoding: "utf8" }
      );
      assert.equal(collapsedRes.status, 1);
      assert.match(
        collapsedRes.stderr,
        /surface-hierarchy\.five-distinct-steps/
      );

      // Case 4: Inject background-matched surfaceContainer
      const bgMatchOverlay = JSON.parse(originalOverlay);
      const paperEntry = bgMatchOverlay.palettes.find(
        (p) => p.id === "paper-ink"
      );
      paperEntry.surfaceContainers.surfaceContainer = "#F0F0EB";
      fs.writeFileSync(
        overlayPath,
        JSON.stringify(bgMatchOverlay, null, 2) + "\n",
        "utf8"
      );
      const bgMatchRes = spawnSync(
        process.execPath,
        [path.join(tmpRoot, "scripts/generate-theme-catalog.mjs"), "--check"],
        { encoding: "utf8" }
      );
      assert.equal(bgMatchRes.status, 1);
      assert.match(
        bgMatchRes.stderr,
        /surface-hierarchy\.background-separation/
      );

      // Case 5: Inject neutral grey / off-hue containers on chromatic metro-cyan
      const offHueOverlay = JSON.parse(originalOverlay);
      const metroCyanEntry = offHueOverlay.palettes.find(
        (p) => p.id === "metro-cyan"
      );
      metroCyanEntry.surfaceContainers = {
        surfaceDim: "#000000",
        surfaceContainerLowest: "#000000",
        surfaceContainerLow: "#0F0F0F",
        surfaceContainer: "#171717",
        surfaceContainerHigh: "#1F1F1F",
        surfaceContainerHighest: "#2A2A2A",
        surfaceBright: "#333333",
      };
      fs.writeFileSync(
        overlayPath,
        JSON.stringify(offHueOverlay, null, 2) + "\n",
        "utf8"
      );
      const offHueRes = spawnSync(
        process.execPath,
        [path.join(tmpRoot, "scripts/generate-theme-catalog.mjs"), "--check"],
        { encoding: "utf8" }
      );
      assert.equal(offHueRes.status, 1);
      assert.match(offHueRes.stderr, /surface-hierarchy\.hue-alignment/);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("validates surface hierarchy rules directly via validateSurfaceHierarchy", () => {
    const cyanScheme = makeValidColorScheme({
      background: "#000000",
      surface: "#061E24",
      surfaceVariant: "#0E333C",
    });

    const validDark = validateSurfaceHierarchy(
      cyanScheme,
      {
        surfaceContainerLowest: "#000000",
        surfaceContainerLow: "#061E24",
        surfaceContainer: "#0A2930",
        surfaceContainerHigh: "#0E333C",
        surfaceContainerHighest: "#14404A",
      },
      true,
      "docs/metro-cyan.json"
    );
    assert.ok(
      validDark.every((c) => c.status === "PASS"),
      `Expected valid dark ladder to pass: ${JSON.stringify(validDark)}`
    );

    const validLight = validateSurfaceHierarchy(
      makeValidColorScheme({
        background: "#F0F0EB",
        surface: "#FAF9F6",
        surfaceVariant: "#EBEAE4",
      }),
      {
        surfaceContainerLowest: "#FFFFFF",
        surfaceContainerLow: "#FAF9F6",
        surfaceContainer: "#F5F4F0",
        surfaceContainerHigh: "#EBEAE4",
        surfaceContainerHighest: "#E5E4DE",
      },
      false,
      "docs/paper-ink.json"
    );
    assert.ok(
      validLight.every((c) => c.status === "PASS"),
      `Expected valid light ladder to pass: ${JSON.stringify(validLight)}`
    );

    const reversedDark = validateSurfaceHierarchy(
      cyanScheme,
      {
        surfaceContainerLowest: "#14404A",
        surfaceContainerLow: "#0E333C",
        surfaceContainer: "#0A2930",
        surfaceContainerHigh: "#061E24",
        surfaceContainerHighest: "#000000",
      },
      true,
      "docs/metro-cyan.json"
    );
    assert.ok(
      reversedDark.some(
        (c) =>
          c.id === "surface-hierarchy.monotonic-luminance" &&
          c.status === "FAIL"
      )
    );

    const offHueChromatic = validateSurfaceHierarchy(
      cyanScheme,
      {
        surfaceContainerLowest: "#000000",
        surfaceContainerLow: "#240606",
        surfaceContainer: "#300A0A",
        surfaceContainerHigh: "#3C0E0E",
        surfaceContainerHighest: "#4A1414",
      },
      true,
      "docs/metro-cyan.json"
    );
    assert.ok(
      offHueChromatic.some(
        (c) => c.id === "surface-hierarchy.hue-alignment" && c.status === "FAIL"
      )
    );
  });

  it("rejects duplicate structural 7-tuples via validateLayoutTupleUniqueness", () => {
    const unique = [
      {
        id: "terminal",
        navModel: "TABS",
        cornerProfile: "SHARP",
        densityProfile: "STANDARD",
        motionProfile: "STANDARD",
        cardLook: "box",
        headLook: "stack",
        segLook: "fill",
      },
      {
        id: "pipboy",
        navModel: "TABS",
        cornerProfile: "SHARP",
        densityProfile: "STANDARD",
        motionProfile: "STANDARD",
        cardLook: "crt",
        headLook: "stack",
        segLook: "fill",
      },
    ];
    assert.equal(validateLayoutTupleUniqueness(unique)[0].status, "PASS");

    const duplicate = [unique[0], { ...unique[1], cardLook: "box" }];
    const failCheck = validateLayoutTupleUniqueness(duplicate)[0];
    assert.equal(failCheck.status, "FAIL");
    assert.match(failCheck.message, /pipboy == terminal/);
  });

  it("supports --report-only, --json-out, and --layout via CLI subprocess", () => {
    const tmpOut = path.join(os.tmpdir(), `layout-audit-${Date.now()}.json`);
    const res = spawnSync(
      process.execPath,
      [
        path.join(REPO_ROOT, "tools/validate-layouts.mjs"),
        "--report-only",
        "--quiet",
        "--layout",
        "terminal,press",
        "--json-out",
        tmpOut,
      ],
      { encoding: "utf8" }
    );
    assert.equal(res.status, 0, res.stderr);
    const written = JSON.parse(fs.readFileSync(tmpOut, "utf8"));
    assert.deepEqual(
      written.layouts.map((l) => l.id),
      ["terminal", "press"]
    );
    assert.ok(written.layouts.every((l) => l.status === "PASS"));
    fs.unlinkSync(tmpOut);
  });
});

describe("desktopAdaptation cornerProfile coherence and paired theme coverage", () => {
  const genericRoundedDesktop = {
    windowChrome: {
      titleBarHeight: 28,
      headerStyle: "standard",
      cornerStyle: "rounded",
      panelRadius: 10,
      controlRadius: 8,
      borderWidth: 1,
      shadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
    },
    menuBar: {
      height: 28,
      fontSize: 11,
      letterSpacing: "0.06em",
      textTransform: "uppercase",
      dropdownRadius: 10,
      dropdownShadow: "0 10px 24px rgba(0, 0, 0, 0.3)",
    },
    taskbar: {
      height: 40,
      buttonRadius: 8,
      dockAlignment: "left",
      quickChatBorderRadius: 8,
    },
    cameraHud: {
      panelRadius: 10,
      buttonRadius: 8,
      shadow: "0 8px 20px rgba(0, 0, 0, 0.25)",
    },
    sweep: {
      elbowWidth: 30,
      titleCapRadius: "10px",
      accentBand: "primary",
      showElbowBar: false,
    },
  };

  it("includes expanded sibling themes in LAYOUT_PAIRED_THEMES", () => {
    for (const id of ["pipboy-blue", "pipboy-white", "pipboy-manual"]) {
      assert.ok(
        LAYOUT_PAIRED_THEMES.pipboy.themeIds.includes(id),
        `LAYOUT_PAIRED_THEMES.pipboy missing ${id}`
      );
    }
    assert.ok(
      LAYOUT_PAIRED_THEMES.terminal.themeIds.includes("phosphor-matrix"),
      "LAYOUT_PAIRED_THEMES.terminal missing phosphor-matrix"
    );
    assert.ok(
      LAYOUT_PAIRED_THEMES.press.themeIds.includes("parchment-warm"),
      "LAYOUT_PAIRED_THEMES.press missing parchment-warm"
    );
    assert.ok(
      LAYOUT_PAIRED_THEMES.stargate.themeIds.includes("stargate-destiny"),
      "LAYOUT_PAIRED_THEMES.stargate missing stargate-destiny"
    );
    assert.ok(
      LAYOUT_PAIRED_THEMES.stargate.themeIds.includes("stargate-atlantis"),
      "LAYOUT_PAIRED_THEMES.stargate missing stargate-atlantis"
    );
    assert.ok(
      LAYOUT_PAIRED_THEMES.stargate.themeIds.includes("stargate-sg1"),
      "LAYOUT_PAIRED_THEMES.stargate missing stargate-sg1"
    );
    assert.ok(
      LAYOUT_PAIRED_THEMES["retro-os"].themeIds.includes("win95-classic"),
      'LAYOUT_PAIRED_THEMES["retro-os"] missing win95-classic'
    );
    assert.ok(
      LAYOUT_PAIRED_THEMES["retro-os"].paletteKeys.includes("win95_classic"),
      'LAYOUT_PAIRED_THEMES["retro-os"] missing win95_classic'
    );
  });

  it("fails coherence validation if any of the aligned variants reverts to generic rounded 10/8 chrome", () => {
    const layoutVariations = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs/layout-variations.json"),
        "utf8"
      )
    );
    const layoutById = new Map(
      layoutVariations.layouts.map((entry) => [entry.id, entry])
    );

    const alignedVariants = [
      { themeId: "pipboy-blue", layoutId: "pipboy" },
      { themeId: "pipboy-white", layoutId: "pipboy" },
      { themeId: "pipboy-manual", layoutId: "pipboy" },
      { themeId: "phosphor-matrix", layoutId: "terminal" },
      { themeId: "parchment-warm", layoutId: "press" },
      { themeId: "neo-noir-neon", layoutId: "cyberpunk" },
      { themeId: "stargate-destiny", layoutId: "stargate" },
      { themeId: "stargate-atlantis", layoutId: "stargate" },
      { themeId: "stargate-sg1", layoutId: "stargate" },
      { themeId: "cyber-ice", layoutId: "orbital" },
    ];

    for (const { themeId, layoutId } of alignedVariants) {
      const layoutDef = layoutById.get(layoutId);
      assert.ok(layoutDef, `Missing layoutDef for ${layoutId}`);
      const doc = JSON.parse(
        fs.readFileSync(path.join(REPO_ROOT, `docs/${themeId}.json`), "utf8")
      );

      // Live canonical manifest must pass coherence check
      const liveChecks = validateDesktopAdaptationCoherence({
        layoutDef,
        pairedThemes: [
          { id: themeId, source: `docs/${themeId}.json`, data: doc },
        ],
      });
      assert.equal(liveChecks.length, 1);
      assert.equal(
        liveChecks[0].status,
        "PASS",
        `Expected ${themeId} (${layoutId}) to pass coherence check: ${liveChecks[0].message}`
      );

      // Reverting to generic rounded 10dp/8dp chrome must fail coherence check
      const revertedDoc = structuredClone(doc);
      revertedDoc.adaptation.desktopAdaptation = structuredClone(
        genericRoundedDesktop
      );
      const revertedChecks = validateDesktopAdaptationCoherence({
        layoutDef,
        pairedThemes: [
          { id: themeId, source: `docs/${themeId}.json`, data: revertedDoc },
        ],
      });
      assert.equal(revertedChecks.length, 1);
      assert.equal(
        revertedChecks[0].status,
        "FAIL",
        `Expected reverted generic rounded 10/8 ${themeId} (${layoutId}) to fail coherence check`
      );
    }
  });

  it("honors explicit glass allowlist for aero-aurora and rejects unallowlisted headerStyle drift", () => {
    assert.ok(DESKTOP_ADAPTATION_COHERENCE_ALLOWLIST["aero-aurora"]);
    assert.equal(
      DESKTOP_ADAPTATION_COHERENCE_ALLOWLIST["stargate-atlantis"],
      undefined
    );
    const orbitalDef = { id: "orbital", cornerProfile: "PILLED" };
    const auroraDoc = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "docs/aero-aurora.json"), "utf8")
    );

    const passChecks = validateDesktopAdaptationCoherence({
      layoutDef: orbitalDef,
      pairedThemes: [
        {
          id: "aero-aurora",
          source: "docs/aero-aurora.json",
          data: auroraDoc,
        },
      ],
    });
    assert.equal(passChecks[0].status, "PASS");

    const drifted = structuredClone(auroraDoc);
    drifted.adaptation.desktopAdaptation.windowChrome.headerStyle = "standard";
    const failChecks = validateDesktopAdaptationCoherence({
      layoutDef: orbitalDef,
      pairedThemes: [
        {
          id: "aero-aurora",
          source: "docs/aero-aurora.json",
          data: drifted,
        },
      ],
    });
    assert.equal(failChecks[0].status, "FAIL");
  });

  it("enforces exact desktopAdaptation parity between docs/winamp-classic.json and docs/layout-variations.json", () => {
    const variations = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs/layout-variations.json"),
        "utf8"
      )
    );
    const winampDef = variations.layouts.find((l) => l.id === "winamp");
    assert.ok(winampDef, "Missing winamp in docs/layout-variations.json");

    const winampDoc = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "docs/winamp-classic.json"), "utf8")
    );

    const liveChecks = validateDesktopAdaptationCoherence({
      layoutDef: winampDef,
      pairedThemes: [
        {
          id: "winamp-classic",
          source: "docs/winamp-classic.json",
          data: winampDoc,
        },
      ],
    });
    const parityCheck = liveChecks.find(
      (c) => c.id === "desktop-adaptation.winamp.winamp-classic.parity"
    );
    assert.ok(
      parityCheck,
      "Missing winamp-classic desktopAdaptation parity check"
    );
    assert.equal(
      parityCheck.status,
      "PASS",
      `Expected winamp-classic parity PASS, got: ${parityCheck.message}`
    );

    const driftMutations = [
      (d) => {
        d.windowChrome.panelRadius = 0;
      },
      (d) => {
        d.windowChrome.controlRadius = 0;
      },
      (d) => {
        d.windowChrome.borderWidth = 2;
      },
      (d) => {
        d.windowChrome.shadow = "3px 3px 0px rgba(0, 0, 0, 0.45)";
      },
      (d) => {
        d.menuBar.dropdownShadow = "2px 2px 0px rgba(0, 0, 0, 0.4)";
      },
      (d) => {
        d.cameraHud.shadow = "2px 2px 0px rgba(0, 0, 0, 0.4)";
      },
    ];

    for (const mutate of driftMutations) {
      const drifted = structuredClone(winampDoc);
      mutate(drifted.adaptation.desktopAdaptation);
      const driftedChecks = validateDesktopAdaptationCoherence({
        layoutDef: winampDef,
        pairedThemes: [
          {
            id: "winamp-classic",
            source: "docs/winamp-classic.json",
            data: drifted,
          },
        ],
      });
      const failedParity = driftedChecks.find(
        (c) => c.id === "desktop-adaptation.winamp.winamp-classic.parity"
      );
      assert.ok(failedParity);
      assert.equal(
        failedParity.status,
        "FAIL",
        `Expected drifted winamp-classic desktopAdaptation to fail parity check`
      );
    }
  });

  it("enforces exact 38-field stargateTelemetry parity between layout-variations.json and docs/shared/layouts.js", async () => {
    const layoutVariations = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs/layout-variations.json"),
        "utf8"
      )
    );
    const stargateDef = layoutVariations.layouts.find(
      (l) => l.id === "stargate"
    );
    assert.ok(stargateDef?.stargateTelemetry, "Missing stargateTelemetry");
    assert.equal(Object.keys(stargateDef.stargateTelemetry).length, 38);

    const { LAYOUTS } = await import("../docs/shared/layouts.js");
    const liveChecks = validateStructurePaletteDecoupling({
      layoutDef: stargateDef,
      reactLayout: LAYOUTS.stargate,
      source: "docs/layout-variations.json",
    });
    const parityCheck = liveChecks.find(
      (c) => c.id === "decoupling.stargate-telemetry-parity"
    );
    assert.ok(
      parityCheck,
      "Missing decoupling.stargate-telemetry-parity check"
    );
    assert.equal(parityCheck.status, "PASS");

    const driftedReactLayout = structuredClone(LAYOUTS.stargate);
    driftedReactLayout.stargateTelemetry.headerFullStripMaxWidthDp = 999;
    const driftedChecks = validateStructurePaletteDecoupling({
      layoutDef: stargateDef,
      reactLayout: driftedReactLayout,
      source: "docs/layout-variations.json",
    });
    const failedDrift = driftedChecks.find(
      (c) => c.id === "decoupling.stargate-telemetry-parity"
    );
    assert.ok(failedDrift);
    assert.equal(failedDrift.status, "FAIL");

    const missingTelemetryLayout = structuredClone(LAYOUTS.stargate);
    delete missingTelemetryLayout.stargateTelemetry;
    const missingChecks = validateStructurePaletteDecoupling({
      layoutDef: stargateDef,
      reactLayout: missingTelemetryLayout,
      source: "docs/layout-variations.json",
    });
    const failedMissing = missingChecks.find(
      (c) => c.id === "decoupling.stargate-telemetry-parity"
    );
    assert.ok(failedMissing);
    assert.equal(failedMissing.status, "FAIL");
  });
});
