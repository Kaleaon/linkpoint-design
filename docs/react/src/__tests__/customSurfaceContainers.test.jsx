import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { computeThemeTokens } from "../theme/computeTheme.js";
import {
  EDITABLE_THEME_TOKENS,
  auditCustomThemeContrast,
  decodeSharedTheme,
  deriveCustomSurfaceTokens,
  encodeSharedTheme,
  resolveCustomThemeColors,
} from "../theme/customTheme.js";
import { validateThemeJson } from "../theme/themeValidator.js";
import { PALETTES } from "../theme/palettes.js";
import { lum, ratio } from "../theme/color.js";
import { cardLooks, actionButtonStyle, segLooks } from "../theme/look.js";
import { buildRootCssVariables } from "../context/ThemeContext.jsx";
import { AppContext } from "../context/AppContext.jsx";
import ThemeStudio from "../components/ThemeStudio.jsx";

const LIGHT_CUSTOM_COLORS = {
  bg: "#F8FAFC",
  surf: "#FFFFFF",
  surf2: "#E2E8F0",
  ink: "#0F172A",
  ink2: "#334155",
  muted: "#475569",
  pri: "#1D4ED8",
  sec: "#0F766E",
  sec2: "#7C3AED",
  ok: "#166534",
  onok: "#FFFFFF",
  warn: "#92400E",
  onwarn: "#FFFFFF",
  err: "#991B1B",
  onerr: "#FFFFFF",
};

const DARK_CUSTOM_COLORS = {
  bg: "#0B1120",
  surf: "#111827",
  surf2: "#1F2937",
  ink: "#F8FAFC",
  ink2: "#CBD5E1",
  muted: "#94A3B8",
  pri: "#38BDF8",
  sec: "#34D399",
  sec2: "#FBBF24",
  ok: "#166534",
  onok: "#FFFFFF",
  warn: "#92400E",
  onwarn: "#FFFFFF",
  err: "#991B1B",
  onerr: "#FFFFFF",
};

const SURFACE_CONTAINER_KEYS = [
  "surfaceDim",
  "surfaceBright",
  "surfaceContainerLowest",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
];

function cardSurfaceColor(style) {
  return style.backgroundColor || style.background;
}

describe("Custom theme surface container derivation & contrast audit", () => {
  it("derives light M3 surface containers on dark base palette 'ink' with >= 4.5:1 contrast across look.js surfaces", () => {
    const tokens = computeThemeTokens({
      layout: "terminal",
      palette: "ink",
      dense: false,
      customTheme: {
        version: 1,
        active: true,
        name: "Light Slate",
        colors: LIGHT_CUSTOM_COLORS,
      },
    });
    const { V } = tokens;

    // All 7 M3 surface tokens are derived as light surfaces (not stale dark ink palette)
    for (const key of SURFACE_CONTAINER_KEYS) {
      expect(V[key]).toBeDefined();
      expect(V[key]).not.toBe(PALETTES.ink.c[key]);
      expect(lum(V[key])).toBeGreaterThanOrEqual(0.5);
    }

    // Light mode tonal direction: luminance decreases from Lowest -> Highest
    expect(lum(V.surfaceContainerLowest)).toBeGreaterThanOrEqual(
      lum(V.surfaceContainerLow)
    );
    expect(lum(V.surfaceContainerLow)).toBeGreaterThanOrEqual(
      lum(V.surfaceContainer)
    );
    expect(lum(V.surfaceContainer)).toBeGreaterThanOrEqual(
      lum(V.surfaceContainerHigh)
    );
    expect(lum(V.surfaceContainerHigh)).toBeGreaterThanOrEqual(
      lum(V.surfaceContainerHighest)
    );
    expect(lum(V.surfaceBright)).toBeGreaterThanOrEqual(lum(V.surfaceDim));

    // All opaque cardLooks achieve >= 4.5:1 contrast for both ink and ink2
    const looks = cardLooks(V, "12px");
    for (const kind of [
      "box",
      "flat",
      "bevel",
      "gloss",
      "frosted",
      "soft",
      "cap",
      "tonal",
      "chamfer",
    ]) {
      const bg = cardSurfaceColor(looks[kind]);
      expect(ratio(V.ink, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(V.ink2, bg)).toBeGreaterThanOrEqual(4.5);
    }

    // actionButtonStyle secondary & dim buttons achieve >= 4.5:1 contrast
    const secondaryBtn = actionButtonStyle(
      V,
      "sans-serif",
      { primary: false },
      "box"
    );
    expect(
      ratio(secondaryBtn.color, secondaryBtn.backgroundColor)
    ).toBeGreaterThanOrEqual(4.5);

    const dimBtn = actionButtonStyle(V, "sans-serif", { dim: true }, "box");
    expect(ratio(dimBtn.color, dimBtn.backgroundColor)).toBeGreaterThanOrEqual(
      4.5
    );

    // segLooks.fill tab achieves >= 4.5:1 contrast
    const segFill = segLooks(V, "sans-serif").fill;
    expect(ratio(segFill.color, segFill.background)).toBeGreaterThanOrEqual(
      4.5
    );

    // contrastAudit passes and includes rendered container pairs
    expect(tokens.contrastAudit.pass).toBe(true);
    expect(tokens.contrastAudit["surfaceContainerLow vs text"].pass).toBe(true);
    expect(tokens.contrastAudit["surfaceContainer vs text"].pass).toBe(true);
    expect(tokens.contrastAudit["surfaceContainer vs muted text"].pass).toBe(
      true
    );
    expect(tokens.contrastAudit["surfaceContainerHigh vs text"].pass).toBe(
      true
    );
    expect(
      tokens.contrastAudit["primaryContainer vs onPrimaryContainer"].pass
    ).toBe(true);
  });

  it("derives dark M3 surface containers on light base palette 'retro_os' with >= 4.5:1 contrast across look.js surfaces", () => {
    const tokens = computeThemeTokens({
      layout: "terminal",
      palette: "retro_os",
      dense: false,
      customTheme: {
        version: 1,
        active: true,
        name: "Midnight Slate",
        colors: DARK_CUSTOM_COLORS,
      },
    });
    const { V } = tokens;

    // All 7 M3 surface tokens are derived as dark surfaces (not stale light retro_os palette)
    for (const key of SURFACE_CONTAINER_KEYS) {
      expect(V[key]).toBeDefined();
      expect(V[key]).not.toBe(PALETTES.retro_os.c[key]);
      expect(lum(V[key])).toBeLessThan(0.5);
    }

    // Dark mode tonal direction: luminance increases from Lowest -> Highest
    expect(lum(V.surfaceContainerLowest)).toBeLessThanOrEqual(
      lum(V.surfaceContainerLow)
    );
    expect(lum(V.surfaceContainerLow)).toBeLessThanOrEqual(
      lum(V.surfaceContainer)
    );
    expect(lum(V.surfaceContainer)).toBeLessThanOrEqual(
      lum(V.surfaceContainerHigh)
    );
    expect(lum(V.surfaceContainerHigh)).toBeLessThanOrEqual(
      lum(V.surfaceContainerHighest)
    );
    expect(lum(V.surfaceDim)).toBeLessThanOrEqual(lum(V.surfaceBright));

    const looks = cardLooks(V, "12px");
    for (const kind of [
      "box",
      "flat",
      "bevel",
      "gloss",
      "frosted",
      "soft",
      "cap",
      "tonal",
      "chamfer",
    ]) {
      const bg = cardSurfaceColor(looks[kind]);
      expect(ratio(V.ink, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(V.ink2, bg)).toBeGreaterThanOrEqual(4.5);
    }

    const secondaryBtn = actionButtonStyle(
      V,
      "sans-serif",
      { primary: false },
      "box"
    );
    expect(
      ratio(secondaryBtn.color, secondaryBtn.backgroundColor)
    ).toBeGreaterThanOrEqual(4.5);

    const segFill = segLooks(V, "sans-serif").fill;
    expect(ratio(segFill.color, segFill.background)).toBeGreaterThanOrEqual(
      4.5
    );

    expect(tokens.contrastAudit.pass).toBe(true);
  });

  it("maintains >= 4.5:1 contrast for both light and dark custom themes across all base palettes", () => {
    const paletteKeys = Object.keys(PALETTES);
    expect(paletteKeys.length).toBeGreaterThanOrEqual(45);

    for (const baseKey of paletteKeys) {
      for (const [label, colors] of [
        ["Light Custom", LIGHT_CUSTOM_COLORS],
        ["Dark Custom", DARK_CUSTOM_COLORS],
      ]) {
        const { V } = computeThemeTokens({
          layout: "terminal",
          palette: baseKey,
          dense: false,
          customTheme: {
            version: 1,
            active: true,
            name: label,
            colors,
          },
        });

        const looks = cardLooks(V, "12px");
        expect(
          ratio(V.ink, cardSurfaceColor(looks.box)),
          `${label} on ${baseKey} box card`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          ratio(V.ink, cardSurfaceColor(looks.flat)),
          `${label} on ${baseKey} flat card`
        ).toBeGreaterThanOrEqual(4.5);

        const btn = actionButtonStyle(V, "sans-serif", {}, "box");
        expect(
          ratio(btn.color, btn.backgroundColor),
          `${label} on ${baseKey} secondary button`
        ).toBeGreaterThanOrEqual(4.5);

        const seg = segLooks(V, "sans-serif").fill;
        expect(
          ratio(seg.color, seg.background),
          `${label} on ${baseKey} filled tab`
        ).toBeGreaterThanOrEqual(4.5);

        expect(
          ratio(V.onpriC, V.priC),
          `${label} on ${baseKey} priC/onpriC`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("derives priC and outv from custom colors instead of stale base.c and guarantees readable onpriC", () => {
    const lightOnInk = computeThemeTokens({
      layout: "terminal",
      palette: "ink",
      dense: false,
      customTheme: {
        version: 1,
        active: true,
        name: "Light Custom",
        colors: LIGHT_CUSTOM_COLORS,
      },
    }).V;

    expect(lightOnInk.priC).not.toBe(PALETTES.ink.c.priC);
    expect(lightOnInk.outv).not.toBe(PALETTES.ink.c.outv);
    expect(lum(lightOnInk.priC)).toBeGreaterThanOrEqual(0.5);
    expect(ratio(lightOnInk.onpriC, lightOnInk.priC)).toBeGreaterThanOrEqual(
      4.5
    );

    const darkOnRetro = computeThemeTokens({
      layout: "terminal",
      palette: "retro_os",
      dense: false,
      customTheme: {
        version: 1,
        active: true,
        name: "Dark Custom",
        colors: DARK_CUSTOM_COLORS,
      },
    }).V;

    expect(darkOnRetro.priC).not.toBe(PALETTES.retro_os.c.priC);
    expect(darkOnRetro.outv).not.toBe(PALETTES.retro_os.c.outv);
    expect(lum(darkOnRetro.priC)).toBeLessThan(0.5);
    expect(ratio(darkOnRetro.onpriC, darkOnRetro.priC)).toBeGreaterThanOrEqual(
      4.5
    );
  });

  it("handles identical surf and surf2 cleanly for both light and dark themes", () => {
    const lightSame = deriveCustomSurfaceTokens({
      bg: "#FFFFFF",
      surf: "#FFFFFF",
      surf2: "#FFFFFF",
      pri: "#1D4ED8",
      ink: "#0F172A",
      ink2: "#334155",
    });
    expect(lum(lightSame.surfaceContainerLowest)).toBeGreaterThan(
      lum(lightSame.surfaceContainerLow)
    );
    expect(lum(lightSame.surfaceContainerLow)).toBeGreaterThan(
      lum(lightSame.surfaceContainer)
    );
    expect(lum(lightSame.surfaceContainer)).toBeGreaterThan(
      lum(lightSame.surfaceContainerHigh)
    );

    const darkSame = deriveCustomSurfaceTokens({
      bg: "#0A0F14",
      surf: "#111827",
      surf2: "#111827",
      pri: "#38BDF8",
      ink: "#F8FAFC",
      ink2: "#CBD5E1",
    });
    expect(lum(darkSame.surfaceContainerLowest)).toBeLessThan(
      lum(darkSame.surfaceContainerLow)
    );
    expect(lum(darkSame.surfaceContainerLow)).toBeLessThan(
      lum(darkSame.surfaceContainer)
    );
    expect(lum(darkSame.surfaceContainer)).toBeLessThan(
      lum(darkSame.surfaceContainerHigh)
    );
  });

  it("surfaces contrast warnings in auditCustomThemeContrast and ThemeStudio when text fails on derived containers", () => {
    // Low-contrast text on derived light containers & priC
    const failingColors = {
      ...LIGHT_CUSTOM_COLORS,
      ink: "#94A3B8", // fails 4.5:1 against light surfaces & containers
      ink2: "#CBD5E1",
    };
    const resolved = resolveCustomThemeColors(failingColors, PALETTES.ink.c);
    const warnings = auditCustomThemeContrast(resolved, PALETTES.ink.c);
    const labels = warnings.map((w) => w.label);

    expect(labels).toContain("Text on low surface container");
    expect(labels).toContain("Text on surface container");
    expect(labels).toContain("Text on high surface container");
    expect(labels).toContain("Text on primary container");
    expect(labels).toContain("Muted text on surface container");

    // Passing light custom theme on dark base palette 'ink' produces zero warnings
    expect(
      auditCustomThemeContrast(LIGHT_CUSTOM_COLORS, PALETTES.ink.c)
    ).toEqual([]);

    // Passing dark custom theme on light base palette 'retro_os' produces zero warnings
    expect(
      auditCustomThemeContrast(DARK_CUSTOM_COLORS, PALETTES.retro_os.c)
    ).toEqual([]);

    // ThemeStudio surfaces the container contrast warning live
    render(
      <AppContext.Provider
        value={{
          state: {
            palette: "ink",
            layout: "terminal",
            customTheme: {
              version: 1,
              active: true,
              name: "Low Contrast Containers",
              colors: failingColors,
            },
          },
          actions: {
            importTheme: vi.fn(),
            resetTheme: vi.fn(),
            saveTheme: vi.fn(),
            shareTheme: vi.fn(),
            downloadTheme: vi.fn(),
            renameTheme: vi.fn(),
            setThemeColor: vi.fn(),
          },
        }}
      >
        <ThemeStudio open={true} onClose={vi.fn()} />
      </AppContext.Provider>
    );

    const status = screen.getByRole("status");
    expect(status.textContent).toContain("Text on surface container");
    expect(status.textContent).toContain("Text on high surface container");
    expect(status.textContent).toContain("Text on primary container");
  });

  it("preserves identical token output for all built-in presets when customTheme.active is false", () => {
    for (const key of Object.keys(PALETTES)) {
      const baseline = computeThemeTokens({
        layout: "terminal",
        palette: key,
        dense: false,
        customTheme: null,
      });
      const inactiveCustom = computeThemeTokens({
        layout: "terminal",
        palette: key,
        dense: false,
        customTheme: {
          version: 1,
          active: false,
          name: "Inactive Draft",
          colors: LIGHT_CUSTOM_COLORS,
        },
      });

      expect(inactiveCustom.V).toEqual(baseline.V);
      expect(inactiveCustom.contrastAudit).toEqual(baseline.contrastAudit);
      expect(inactiveCustom.contrastAudit.pairs).toHaveLength(3);
    }
  });

  it("loads version 1 custom theme JSON and shared links without schema changes and populates root CSS variables", () => {
    expect(EDITABLE_THEME_TOKENS).toHaveLength(15);

    const v1Payload = {
      version: 1,
      active: true,
      name: "Shared Light V1",
      colors: LIGHT_CUSTOM_COLORS,
    };

    const validation = validateThemeJson(JSON.stringify(v1Payload));
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);

    const decoded = decodeSharedTheme(encodeSharedTheme(v1Payload));
    expect(decoded).not.toBeNull();
    expect(decoded.version).toBe(1);
    expect(Object.keys(decoded.colors)).toHaveLength(15);

    const tokens = computeThemeTokens({
      layout: "terminal",
      palette: "ink",
      dense: false,
      customTheme: decoded,
    });
    const cssVars = buildRootCssVariables(tokens);

    expect(cssVars["--ktheme-priC"]).toBe(tokens.V.priC);
    expect(cssVars["--ktheme-onpriC"]).toBe(tokens.V.onpriC);
    expect(cssVars["--ktheme-outv"]).toBe(tokens.V.outv);
    expect(cssVars["--md-sys-color-primary-container"]).toBe(tokens.V.priC);
    expect(cssVars["--md-sys-color-on-primary-container"]).toBe(
      tokens.V.onpriC
    );
    expect(cssVars["--md-sys-color-outline"]).toBe(tokens.V.outv);
    expect(cssVars["--md-sys-color-surface-dim"]).toBe(tokens.V.surfaceDim);
    expect(cssVars["--md-sys-color-surface-bright"]).toBe(
      tokens.V.surfaceBright
    );
    expect(cssVars["--md-sys-color-surface-container-lowest"]).toBe(
      tokens.V.surfaceContainerLowest
    );
    expect(cssVars["--md-sys-color-surface-container-low"]).toBe(
      tokens.V.surfaceContainerLow
    );
    expect(cssVars["--md-sys-color-surface-container"]).toBe(
      tokens.V.surfaceContainer
    );
    expect(cssVars["--md-sys-color-surface-container-high"]).toBe(
      tokens.V.surfaceContainerHigh
    );
    expect(cssVars["--md-sys-color-surface-container-highest"]).toBe(
      tokens.V.surfaceContainerHighest
    );
  });

  it("ensures Theme Studio alert ink on surf2 and hover ink on surf meet WCAG 2.2 AA across all 64 palettes and dismisses cleanly", async () => {
    const paletteKeys = Object.keys(PALETTES);
    expect(paletteKeys).toHaveLength(64);

    for (const key of paletteKeys) {
      const { ink, surf2, surf } = PALETTES[key].c;
      expect(
        ratio(ink, surf2),
        `${key}: ink on surf2 (.theme-studio-alert)`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        ratio(ink, surf),
        `${key}: ink on surf (.theme-studio-alert-dismiss:hover)`
      ).toBeGreaterThanOrEqual(4.5);
    }

    render(
      <AppContext.Provider
        value={{
          state: {
            palette: "ink",
            layout: "terminal",
            customTheme: {
              version: 1,
              active: true,
              name: "Import Error Check",
              colors: DARK_CUSTOM_COLORS,
            },
          },
          actions: {
            importTheme: vi.fn(),
            resetTheme: vi.fn(),
            saveTheme: vi.fn(),
            shareTheme: vi.fn(),
            downloadTheme: vi.fn(),
            renameTheme: vi.fn(),
            setThemeColor: vi.fn(),
          },
        }}
      >
        <ThemeStudio open={true} onClose={vi.fn()} />
      </AppContext.Provider>
    );

    const fileInput = screen.getByLabelText("Import theme JSON file");
    const invalidFile = {
      name: "broken.json",
      text: () => Promise.resolve("{not valid json"),
    };
    fireEvent.change(fileInput, { target: { files: [invalidFile] } });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveClass("theme-studio-alert");

    const dismissButton = screen.getByRole("button", {
      name: "Dismiss error",
    });
    expect(dismissButton).toHaveAttribute("type", "button");
    expect(dismissButton).toHaveClass("theme-studio-alert-dismiss");

    fireEvent.click(dismissButton);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
