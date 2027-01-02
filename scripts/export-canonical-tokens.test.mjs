import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PALETTES } from "../docs/shared/palettes.js";
import { PRIMARY_LAYOUT_KEYS } from "../docs/react/src/theme/layouts.js";
import {
  CANONICAL_SCHEMA_ID,
  COLOR_SCHEME_OVERRIDE_KEYS,
  PALETTE_COLOR_KEYS,
  PALETTE_CONTRAST_BG_KEYS,
  PALETTE_CONTRAST_FG_KEYS,
  PALETTE_CONTRAST_MIN_RATIO,
  SCHEMA_VERSION,
  SOURCE_URL,
  STARGATE_TELEMETRY_KEYS,
  SURFACE_TOKEN_KEYS,
  contrastRatioWcag21,
  convertWearableAdaptation,
  exportCanonicalTokens,
  serializeCanonicalTokenBundle,
  validateCanonicalTokenBundle,
  validateLayoutDesktopAdaptation,
  validatePaletteContrast,
  validatePaletteDesktopAdaptation,
} from "./export-canonical-tokens.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

describe("Platform-neutral schema v7 canonical token exporter", () => {
  it("exports a deterministic platform-neutral schema v7 bundle that passes JSON Schema validation", async () => {
    const fixedCommit = "0123456789abcdef0123456789abcdef01234567";
    const otherCommit = "fedcba9876543210fedcba9876543210fedcba98";

    const first = await exportCanonicalTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
    });
    const second = await exportCanonicalTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
    });
    const withDifferentCommit = await exportCanonicalTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: otherCommit,
    });

    assert.equal(
      serializeCanonicalTokenBundle(first),
      serializeCanonicalTokenBundle(second),
      "Repeated runs with the same commit must be byte-for-byte identical"
    );
    assert.equal(
      first.contentHash,
      withDifferentCommit.contentHash,
      "contentHash must depend solely on canonical token payload, not sourceCommit"
    );

    assert.equal(first.$schema, CANONICAL_SCHEMA_ID);
    assert.equal(first.source, SOURCE_URL);
    assert.equal(first.schemaVersion, SCHEMA_VERSION);
    assert.equal(first.sourceCommit, fixedCommit);
    assert.match(first.contentHash, /^sha256:[0-9a-f]{64}$/);

    const validation = validateCanonicalTokenBundle(first);
    assert.equal(
      validation.valid,
      true,
      `Neutral schema v7 validation errors:\n${validation.errors.join("\n")}`
    );
    assert.equal(first.densityTokens.minTouchTarget, 48);
    assert.equal(first.tactileBevel.disabledAlphaScale, 0.38);
    assert.equal(first.tactileBevel.highContrastAlphaScale, 0);
    assert.equal(first.tactileBevel.highContrastRimWidthFloor, 2);
    assert.equal(first.motionContracts.id, "linkpoint-motion-contracts-v1");
  });

  it("exports all 64 palettes with 27 color keys, 7 surfaceTokens, effects, and desktopAdaptation", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.palettes.length, 64);

    const exportedByCanonicalId = new Map(
      bundle.palettes.map((entry) => [entry.canonicalId, entry])
    );

    for (const [paletteKey, canonicalPalette] of Object.entries(PALETTES)) {
      const exported = exportedByCanonicalId.get(paletteKey);
      assert.ok(exported, `Missing exported palette "${paletteKey}"`);
      assert.equal("androidKey" in exported, false);
      assert.equal(typeof exported.key, "string");
      assert.equal(Object.keys(exported.colors).length, 27);
      assert.equal(Object.keys(exported.surfaceTokens).length, 7);
      for (const colorKey of PALETTE_COLOR_KEYS) {
        assert.equal(exported.colors[colorKey], canonicalPalette.c[colorKey]);
      }
      for (const surfaceKey of SURFACE_TOKEN_KEYS) {
        assert.equal(
          exported.surfaceTokens[surfaceKey],
          canonicalPalette.c[surfaceKey]
        );
      }
      assert.equal(typeof exported.effects, "object");
      assert.equal(COLOR_SCHEME_OVERRIDE_KEYS.length, 12);
      assert.deepEqual(
        Object.keys(exported.colorScheme),
        COLOR_SCHEME_OVERRIDE_KEYS,
        `Palette "${paletteKey}" must export all 12 canonical colorScheme override keys`
      );
      for (const roleKey of COLOR_SCHEME_OVERRIDE_KEYS) {
        assert.match(
          exported.colorScheme[roleKey],
          /^#[0-9A-Fa-f]{6}$/,
          `Palette "${paletteKey}" invalid colorScheme.${roleKey}`
        );
      }
      assert.ok(exported.desktopAdaptation?.windowChrome);
      assert.equal(exported.wearableAdaptation?.oledCanvas, "#000000");
      assert.ok(exported.wearableAdaptation?.surfaceElevationBounds);
      assert.ok(exported.wearableAdaptation?.ambientAod);
    }
  });

  it("exports Art Deco wearableAdaptation bounds, derivedDarkTokens, and Ambient AOD guardrails", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    const deco = bundle.palettes.find((entry) => entry.canonicalId === "deco");
    assert.ok(deco, 'Missing exported "deco" palette');

    assert.deepEqual(deco.wearableAdaptation, {
      oledCanvas: "#000000",
      surfaceElevationBounds: {
        minLuminance: 0,
        maxLuminance: 0.06,
        maxSurfaceHex: "#1B150D",
        maxElevationDp: 4,
      },
      darkCounterpartId: null,
      derivedDarkTokens: {
        background: "#000000",
        surface: "#1B150D",
        onSurface: "#FBF0D9",
        primary: "#E8BD38",
        onPrimary: "#171204",
        secondary: "#F7E4B5",
        onSecondary: "#1E1608",
        outline: "#A89572",
      },
      ambientAod: {
        lowBitColorBudget: 4,
        maxOnPixelRatio: 0.15,
        maxLuminance: 0.45,
        textHex: "#B1A999",
        accentHex: "#CBA531",
        minTextContrastRatio: 4.5,
      },
    });

    // Rejects invalid wearableAdaptation values during conversion and schema validation
    assert.throws(
      () =>
        convertWearableAdaptation({
          ...structuredClone(deco.wearableAdaptation),
          oledCanvas: "#101010",
        }),
      /oledCanvas/
    );
    assert.throws(
      () =>
        convertWearableAdaptation({
          ...structuredClone(deco.wearableAdaptation),
          ambientAod: {
            ...deco.wearableAdaptation.ambientAod,
            maxOnPixelRatio: 0.25,
          },
        }),
      /maxOnPixelRatio/
    );
    assert.throws(
      () =>
        convertWearableAdaptation({
          ...structuredClone(deco.wearableAdaptation),
          derivedDarkTokens: {
            ...deco.wearableAdaptation.derivedDarkTokens,
            surface: "#808080",
          },
        }),
      /exceeds surfaceElevationBounds\.maxLuminance/
    );

    const missingWearable = structuredClone(bundle);
    delete missingWearable.palettes[0].wearableAdaptation;
    assert.equal(validateCanonicalTokenBundle(missingWearable).valid, false);
  });

  it("exports all 21 layouts including swiss, brutalist, skeuomorph, and cyberpunk with asymmetric navIndicatorRadiusDp and desktopAdaptation", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.layouts.length, 21);
    assert.deepEqual(
      bundle.layouts.map((l) => l.canonicalId),
      PRIMARY_LAYOUT_KEYS
    );

    for (const requiredKey of [
      "swiss",
      "brutalist",
      "skeuomorph",
      "cyberpunk",
    ]) {
      const layout = bundle.layouts.find((l) => l.key === requiredKey);
      assert.ok(layout, `Missing required layout "${requiredKey}"`);
      assert.equal("androidKey" in layout, false);
      assert.ok(layout.desktopAdaptation?.windowChrome);
    }

    const lcars = bundle.layouts.find((l) => l.canonicalId === "lcars");
    assert.deepEqual(lcars.navIndicatorRadiusDp, {
      topStart: 0,
      topEnd: 999,
      bottomEnd: 999,
      bottomStart: 0,
    });

    const skeuomorph = bundle.layouts.find(
      (l) => l.canonicalId === "skeuomorph"
    );
    assert.ok(skeuomorph, "Missing skeuomorph layout");
    assert.equal(
      skeuomorph.desktopAdaptation.windowChrome.titleBarHeightDp,
      28
    );
    assert.equal(skeuomorph.desktopAdaptation.windowChrome.panelRadiusDp, 12);
    assert.equal(skeuomorph.desktopAdaptation.windowChrome.controlRadiusDp, 10);
    assert.equal(skeuomorph.desktopAdaptation.menuBar.textTransform, "NONE");
    assert.equal(skeuomorph.desktopAdaptation.menuBar.letterSpacingEm, 0.01);
    assert.equal(skeuomorph.desktopAdaptation.menuBar.dropdownRadiusDp, 12);
    assert.equal(skeuomorph.desktopAdaptation.sweep.titleCapRadiusDp, 12);

    const stargate = bundle.layouts.find((l) => l.canonicalId === "stargate");
    assert.ok(stargate, "Missing stargate layout");
    assert.equal(
      stargate.desktopAdaptation?.windowChrome?.headerStyle,
      "STARGATE_TACTICAL"
    );
    assert.equal(
      stargate.desktopAdaptation?.windowChrome?.cornerStyle,
      "SHARP"
    );
    assert.ok(stargate.stargateTelemetry, "Missing stargateTelemetry");
    assert.equal(
      Object.keys(stargate.stargateTelemetry).length,
      STARGATE_TELEMETRY_KEYS.length
    );
    assert.equal(STARGATE_TELEMETRY_KEYS.length, 38);
    assert.equal(stargate.stargateTelemetry.chevronCount, 7);
    assert.equal(stargate.stargateTelemetry.notchCount, 3);
  });

  it("preserves exact layoutAliases and paletteAliases", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.paletteAliases.pipboy, "pipboy_green");
    assert.equal(bundle.layoutAliases.art_deco, "rule_rail");
    assert.equal(bundle.layoutAliases.modern_glass, "liquid_glass");
    assert.equal(bundle.layoutAliases.material3, "m3_expressive");
    assert.equal(bundle.layoutAliases.retro_os, "win95");
    assert.equal(bundle.layoutAliases["psp-xmb"], "psp_xmb");
    assert.equal(bundle.layoutAliases["mac-aqua"], "mac_aqua");
  });

  it("exports resolved per-layout desktopAdaptation blocks for all 21 layouts including the 8 formerly contradicting packs and stargate", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    const byId = new Map(bundle.layouts.map((l) => [l.canonicalId, l]));

    const terminal = byId.get("terminal");
    assert.equal(terminal.desktopAdaptation.windowChrome.cornerStyle, "SHARP");
    assert.equal(terminal.desktopAdaptation.windowChrome.shadow.enabled, true);
    assert.equal(
      terminal.desktopAdaptation.menuBar.dropdownShadow.enabled,
      true
    );
    assert.equal(terminal.desktopAdaptation.cameraHud.shadow.enabled, true);

    for (const bevelId of ["retro_os", "winamp"]) {
      const layout = byId.get(bevelId);
      assert.equal(layout.desktopAdaptation.windowChrome.borderWidthDp, 1.5);
      assert.equal(layout.desktopAdaptation.windowChrome.shadow.enabled, false);
      assert.equal(
        layout.desktopAdaptation.menuBar.dropdownShadow.enabled,
        false
      );
      assert.equal(layout.desktopAdaptation.cameraHud.shadow.enabled, false);
    }

    const cyberpunk = byId.get("cyberpunk");
    assert.equal(cyberpunk.desktopAdaptation.windowChrome.panelRadiusDp, 0);
    assert.notEqual(
      cyberpunk.desktopAdaptation.windowChrome.headerStyle,
      "STANDARD"
    );

    const swiss = byId.get("swiss");
    assert.equal(swiss.desktopAdaptation.windowChrome.shadow.enabled, true);

    for (const borderlessId of ["lcars", "metro"]) {
      const layout = byId.get(borderlessId);
      assert.equal(layout.desktopAdaptation.windowChrome.borderWidthDp, 0);
    }

    const orbital = byId.get("orbital");
    assert.equal(orbital.desktopAdaptation.windowChrome.cornerStyle, "PILL");

    const stargate = byId.get("stargate");
    assert.equal(
      stargate.desktopAdaptation.windowChrome.headerStyle,
      "STARGATE_TACTICAL"
    );
    assert.equal(stargate.desktopAdaptation.windowChrome.cornerStyle, "SHARP");
    assert.equal(stargate.desktopAdaptation.windowChrome.panelRadiusDp, 6);
    assert.equal(stargate.desktopAdaptation.windowChrome.controlRadiusDp, 4);
    assert.equal(stargate.desktopAdaptation.windowChrome.borderWidthDp, 1);

    const pspXmb = byId.get("psp_xmb");
    assert.equal(pspXmb.borderWidthDp, 1);
    assert.equal(pspXmb.desktopAdaptation.windowChrome.borderWidthDp, 1);
  });

  it("rejects layouts missing desktopAdaptation or contradicting canonical corner, shadow, border, or sweep rules", async () => {
    const tmpDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-desktop-adaptation-")
    );
    try {
      const tmpDocsDir = path.join(tmpDir, "docs");
      fs.mkdirSync(tmpDocsDir, { recursive: true });
      fs.symlinkSync(
        path.join(REPO_ROOT, "docs", "shared"),
        path.join(tmpDocsDir, "shared"),
        "dir"
      );
      fs.symlinkSync(
        path.join(REPO_ROOT, "docs", "react"),
        path.join(tmpDocsDir, "react"),
        "dir"
      );

      const originalVariations = JSON.parse(
        fs.readFileSync(
          path.join(REPO_ROOT, "docs", "layout-variations.json"),
          "utf8"
        )
      );

      // 1. Missing desktopAdaptation must throw instead of falling back to global default
      const missingBlock = structuredClone(originalVariations);
      delete missingBlock.layouts.find((l) => l.id === "terminal")
        .desktopAdaptation;
      fs.writeFileSync(
        path.join(tmpDocsDir, "layout-variations.json"),
        JSON.stringify(missingBlock, null, 2),
        "utf8"
      );
      await assert.rejects(
        () => exportCanonicalTokens({ repoRoot: tmpDir }),
        /Layout "terminal" missing required desktopAdaptation block/
      );

      // 2. Corner, shadow, border, and sweep header contradictions must throw
      const contradictionCases = [
        {
          id: "terminal",
          mutate: (l) => {
            l.desktopAdaptation.windowChrome.cornerStyle = "rounded";
          },
          pattern: /cornerStyle.*SHARP/,
        },
        {
          id: "retro_os",
          mutate: (l) => {
            l.desktopAdaptation.windowChrome.shadow =
              "2px 2px 0 rgba(0,0,0,0.45)";
          },
          pattern: /windowChrome\.shadow\.enabled.*BEVEL/,
        },
        {
          id: "lcars",
          mutate: (l) => {
            l.desktopAdaptation.windowChrome.borderWidth = 1;
          },
          pattern: /borderWidthDp.*expected 0/,
        },
        {
          id: "cyberpunk",
          mutate: (l) => {
            l.desktopAdaptation.windowChrome.panelRadius = 6;
            l.desktopAdaptation.windowChrome.headerStyle = "standard";
          },
          pattern: /panelRadiusDp.*0dp.*SWEEP/s,
        },
        {
          id: "orbital",
          mutate: (l) => {
            l.desktopAdaptation.windowChrome.cornerStyle = "rounded";
          },
          pattern: /cornerStyle.*PILL/,
        },
      ];

      for (const { id, mutate, pattern } of contradictionCases) {
        const broken = structuredClone(originalVariations);
        const entry = broken.layouts.find((l) => l.id === id);
        mutate(entry);
        fs.writeFileSync(
          path.join(tmpDocsDir, "layout-variations.json"),
          JSON.stringify(broken, null, 2),
          "utf8"
        );
        await assert.rejects(
          () => exportCanonicalTokens({ repoRoot: tmpDir }),
          pattern,
          `Expected exportCanonicalTokens to reject contradiction on ${id}`
        );
      }

      // Direct unit check on validateLayoutDesktopAdaptation
      const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
      const swiss = bundle.layouts.find((l) => l.canonicalId === "swiss");
      const disabledShadow = structuredClone(swiss.desktopAdaptation);
      disabledShadow.windowChrome.shadow.enabled = false;
      const directErrors = validateLayoutDesktopAdaptation(
        "swiss",
        disabledShadow,
        {
          cornerProfile: swiss.cornerProfile,
          cornerMediumDp: swiss.cornerMediumDp,
          shadowPolicy: swiss.shadowPolicy,
          borderWidthDp: swiss.borderWidthDp,
          headLook: swiss.look.head,
        }
      );
      assert.equal(directErrors.length, 1);
      assert.match(directErrors[0], /shadowPolicy "ELEVATED"/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("enforces LCARS palette desktopAdaptation parity (0dp border and disabled shadows) across all four LCARS palettes", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    const palettesById = new Map(bundle.palettes.map((p) => [p.canonicalId, p]));
    const layoutsById = new Map(bundle.layouts.map((l) => [l.canonicalId, l]));

    for (const lcarsPaletteId of [
      "lcars",
      "lcars_blue",
      "lcars_tng",
      "lcars_picard",
    ]) {
      const palette = palettesById.get(lcarsPaletteId);
      assert.ok(palette, `Missing canonical palette "${lcarsPaletteId}"`);
      assert.equal(
        palette.desktopAdaptation.windowChrome.headerStyle,
        "LCARS_ELBOW"
      );
      assert.equal(
        palette.desktopAdaptation.windowChrome.borderWidthDp,
        0,
        `Palette "${lcarsPaletteId}" must export borderWidthDp === 0`
      );
      assert.equal(
        palette.desktopAdaptation.windowChrome.shadow.enabled,
        false
      );
      assert.equal(
        palette.desktopAdaptation.menuBar.dropdownShadow.enabled,
        false
      );
      assert.equal(palette.desktopAdaptation.cameraHud.shadow.enabled, false);
    }

    // Direct unit checks on validatePaletteDesktopAdaptation
    const lcarsPalette = palettesById.get("lcars");
    const nonZeroBorder = structuredClone(lcarsPalette.desktopAdaptation);
    nonZeroBorder.windowChrome.borderWidthDp = 1;
    const borderErrors = validatePaletteDesktopAdaptation(
      "lcars",
      nonZeroBorder,
      layoutsById
    );
    assert.equal(borderErrors.length, 1);
    assert.match(
      borderErrors[0],
      /palettes\.lcars\.desktopAdaptation\.windowChrome\.borderWidthDp: expected 0/
    );

    const enabledShadow = structuredClone(lcarsPalette.desktopAdaptation);
    enabledShadow.windowChrome.shadow.enabled = true;
    const shadowErrors = validatePaletteDesktopAdaptation(
      "lcars",
      enabledShadow,
      layoutsById
    );
    assert.equal(shadowErrors.length, 1);
    assert.match(
      shadowErrors[0],
      /palettes\.lcars\.desktopAdaptation\.windowChrome\.shadow\.enabled: expected false/
    );

    // End-to-end rejection when an LCARS palette manifest sets borderWidth: 1 or enables shadow
    const tmpDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-lcars-palette-parity-")
    );
    try {
      const tmpDocsDir = path.join(tmpDir, "docs");
      fs.mkdirSync(tmpDocsDir, { recursive: true });
      for (const entry of fs.readdirSync(path.join(REPO_ROOT, "docs"))) {
        if (entry === "lcars-blue.json") continue;
        const srcPath = path.join(REPO_ROOT, "docs", entry);
        const dstPath = path.join(tmpDocsDir, entry);
        const stat = fs.lstatSync(srcPath);
        fs.symlinkSync(srcPath, dstPath, stat.isDirectory() ? "dir" : "file");
      }

      const originalLcarsBlue = JSON.parse(
        fs.readFileSync(
          path.join(REPO_ROOT, "docs", "lcars-blue.json"),
          "utf8"
        )
      );

      const brokenBorder = structuredClone(originalLcarsBlue);
      brokenBorder.adaptation.desktopAdaptation.windowChrome.borderWidth = 1;
      fs.writeFileSync(
        path.join(tmpDocsDir, "lcars-blue.json"),
        JSON.stringify(brokenBorder, null, 2),
        "utf8"
      );
      await assert.rejects(
        () => exportCanonicalTokens({ repoRoot: tmpDir }),
        /Palette "lcars_blue" desktopAdaptation contradicts canonical layout tokens[\s\S]*borderWidthDp: expected 0.*got 1/
      );

      const brokenShadow = structuredClone(originalLcarsBlue);
      brokenShadow.adaptation.desktopAdaptation.windowChrome.shadow =
        "0 6px 18px rgba(0,0,0,0.34)";
      fs.writeFileSync(
        path.join(tmpDocsDir, "lcars-blue.json"),
        JSON.stringify(brokenShadow, null, 2),
        "utf8"
      );
      await assert.rejects(
        () => exportCanonicalTokens({ repoRoot: tmpDir }),
        /Palette "lcars_blue" desktopAdaptation contradicts canonical layout tokens[\s\S]*windowChrome\.shadow\.enabled: expected false.*got true/
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("supports CLI --validate, --check-deterministic, and --out end-to-end", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "canonical-tokens-"));
    const outFile = path.join(tmpDir, "canonical-tokens.json");
    try {
      const stdout = execFileSync(
        process.execPath,
        [
          path.join(REPO_ROOT, "scripts", "export-canonical-tokens.mjs"),
          "--validate",
          "--check-deterministic",
          "--out",
          outFile,
        ],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      assert.match(stdout, /Wrote schema v7 bundle/);
      const written = JSON.parse(fs.readFileSync(outFile, "utf8"));
      assert.equal(written.schemaVersion, 7);
      assert.equal(written.palettes.length, 64);
      assert.equal(written.layouts.length, 21);
      assert.equal(written.tactileBevel.disabledAlphaScale, 0.38);
      assert.equal(written.densityTokens.minTouchTarget, 48);
      assert.equal(written.motionContracts.id, "linkpoint-motion-contracts-v1");
      const validation = validateCanonicalTokenBundle(written);
      assert.equal(validation.valid, true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("enforces strict zero-waiver WCAG 2.1 4.5:1 contrast across all 64 palettes and rejects sub-4.5:1 pairs", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    assert.deepEqual(
      validatePaletteContrast(bundle),
      [],
      "All 64 canonical palettes must pass 4.5:1 WCAG 2.1 AA contrast on bg, surf, and surf2"
    );

    for (const palette of bundle.palettes) {
      for (const fgKey of PALETTE_CONTRAST_FG_KEYS) {
        for (const bgKey of PALETTE_CONTRAST_BG_KEYS) {
          const actual = contrastRatioWcag21(
            palette.colors[fgKey],
            palette.colors[bgKey]
          );
          assert.ok(
            actual >= PALETTE_CONTRAST_MIN_RATIO,
            `Expected ${palette.canonicalId} ${fgKey} (${
              palette.colors[fgKey]
            }) on ${bgKey} (${
              palette.colors[bgKey]
            }) >= 4.5:1, got ${actual.toFixed(2)}:1`
          );
        }
      }
    }

    // Mutating a muted token below 4.5:1 must fail validateCanonicalTokenBundle
    const brokenMuted = structuredClone(bundle);
    const mdDark = brokenMuted.palettes.find(
      (p) => p.canonicalId === "material_design_dark"
    );
    mdDark.colors.muted = "#877995";
    const mutedResult = validateCanonicalTokenBundle(brokenMuted);
    assert.equal(mutedResult.valid, false);
    assert.ok(
      mutedResult.errors.some((e) =>
        /material_design_dark.*colors\.muted \(#877995\).*colors\.surf2.*2\.31:1 < 4\.5:1/.test(
          e
        )
      ),
      `Expected contrast failure for material_design_dark muted on surf2, got: ${mutedResult.errors.join(
        "; "
      )}`
    );

    // Mutating a semantic status token below 4.5:1 must also fail validation
    const brokenStatus = structuredClone(bundle);
    const cobalt = brokenStatus.palettes.find(
      (p) => p.canonicalId === "cobalt"
    );
    cobalt.colors.info = "#F43F5E";
    const statusResult = validateCanonicalTokenBundle(brokenStatus);
    assert.equal(statusResult.valid, false);
    assert.ok(
      statusResult.errors.some((e) =>
        /cobalt.*colors\.info \(#F43F5E\).*colors\.surf2.*4\.00:1 < 4\.5:1/.test(
          e
        )
      ),
      `Expected contrast failure for cobalt info on surf2, got: ${statusResult.errors.join(
        "; "
      )}`
    );
  });
});
