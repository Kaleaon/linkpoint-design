import { describe, it, expect, vi } from "vitest";
import React from "react";
import ReactDOMServer from "react-dom/server";
import { render, cleanup } from "@testing-library/react";

// Mock window for Node execution
if (typeof globalThis.window === "undefined") {
  globalThis.window = {
    location: { search: "", href: "http://localhost/" },
    innerWidth: 1024,
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    },
  };
}

import {
  computeTheme,
  computeThemeTokens,
  computeThemeRuntime,
  createTypographyStyle,
} from "../theme/computeTheme.js";
import {
  cardLooks,
  cardAccentStyle,
  actionButtonStyle,
} from "../theme/look.js";
import {
  ThemeTokensContext,
  ThemeRuntimeContext,
  ThemeProvider,
  useThemeTokens,
  useThemeRuntime,
  useTheme,
  createTypographyStyle as contextCreateTypographyStyle,
} from "../context/ThemeContext.jsx";
import { AppProvider } from "../context/AppContext.jsx";

describe("Split Theme Context Architecture", () => {
  it("exports all split context objects and hooks", () => {
    expect(ThemeTokensContext).toBeDefined();
    expect(ThemeRuntimeContext).toBeDefined();
    expect(typeof useThemeTokens).toBe("function");
    expect(typeof useThemeRuntime).toBe("function");
    expect(typeof useTheme).toBe("function");
    expect(typeof ThemeProvider).toBe("function");
  });

  it("computes design tokens and runtime properties correctly", () => {
    const mockState = {
      layout: "terminal",
      palette: "ink",
      customTheme: null,
      dense: false,
      device: "and",
      screen: "Chat",
      cond: "normal",
    };
    const mockCf = () => ({
      gap: 4,
      cur: 40,
      rad: 36,
      rail: 84,
      bar: 70,
      dock: 52,
      foot: 30,
      wide: false,
    });

    const tokens = computeThemeTokens(mockState);
    expect(tokens.V).toBeDefined();
    expect(tokens.t).toBeDefined();
    expect(tokens.pad).toBeDefined();
    expect(tokens.LK).toBeDefined();
    expect(typeof tokens.ink).toBe("function");
    expect(tokens.motion).toBeDefined();
    expect(tokens.motion.profile).toBe("STANDARD");
    expect(tokens.motion.duration).toBe("280ms");
    expect(tokens.motion.durationFast).toBe("120ms");
    expect(tokens.motion.durationReflow).toBe("200ms");
    expect(tokens.motion.durationToggleSlide).toBe("180ms");
    expect(tokens.motion.durationOverlay).toBe("200ms");
    expect(tokens.motion.easing).toBe("cubic-bezier(0.1, 0.9, 0.2, 1)");

    // Elevation & Z-Index Tokens
    expect(tokens.V.z).toBeDefined();
    expect(tokens.V.z.base).toBe(0);
    expect(tokens.V.z.card).toBe(1);
    expect(tokens.V.z.window).toBe(10);
    expect(tokens.V.z.dock).toBe(20);
    expect(tokens.V.z.taskbar).toBe(50);
    expect(tokens.V.z.header).toBe(80);
    expect(tokens.V.z.dropdown).toBe(90);
    expect(tokens.V.z.overlay).toBe(100);
    expect(tokens.V.z.toast).toBe(400);
    expect(tokens.V.z.modal).toBe(500);
    expect(tokens.V.z.popover).toBe(600);
    expect(tokens.V.z.tooltip).toBe(700);
    expect(tokens.V.z["z-modal"]).toBe(500);

    expect(tokens.V.elevation).toBeDefined();
    expect(tokens.V.elevation[0]).toBe("none");
    expect(tokens.V.elevation["elevation-0"]).toBe("none");
    expect(tokens.V.elevation[1]).toContain("rgba(0, 0, 0, 0.15)");
    expect(tokens.V.elevation["elevation-1"]).toContain("rgba(0, 0, 0, 0.15)");

    const runtime = computeThemeRuntime(mockState, mockCf, tokens);
    expect(runtime.d).toBeDefined();
    expect(runtime.nav).toBeDefined();
    expect(runtime.scr).toBeDefined();
    expect(typeof runtime.sel).toBe("function");
    expect("condPack" in runtime).toBe(true);
    expect("bare" in runtime).toBe(true);
    expect("immersive" in runtime).toBe(true);
    expect("headLook" in runtime).toBe(true);

    const composite = computeTheme(mockState, mockCf);
    expect(composite.V).toBeDefined();
    expect(composite.scr).toBeDefined();
  });

  it("verifies slice isolation across screen navigation", () => {
    const state1 = {
      layout: "terminal",
      palette: "ink",
      customTheme: null,
      dense: false,
      device: "and",
      screen: "Chat",
      cond: "normal",
    };
    const state2 = { ...state1, screen: "Profile" };
    const mockCf = () => ({
      gap: 4,
      cur: 40,
      rad: 36,
      rail: 84,
      bar: 70,
      dock: 52,
      foot: 30,
      wide: false,
    });

    const tokens1 = computeThemeTokens(state1);
    const tokens2 = computeThemeTokens(state2);

    expect(tokens1.V).toEqual(tokens2.V);
    expect(tokens1.t).toEqual(tokens2.t);
    expect(tokens1.pad).toBe(tokens2.pad);
    expect(tokens1.LK).toBe(tokens2.LK);

    const runtime1 = computeThemeRuntime(state1, mockCf, tokens1);
    const runtime2 = computeThemeRuntime(state2, mockCf, tokens2);

    expect(runtime1.scr).toBe("Chat");
    expect(runtime2.scr).toBe("Profile");
    expect(runtime1.scr).not.toBe(runtime2.scr);
  });

  it("renders components using ThemeProvider correctly", () => {
    let tokenComponentRenders = 0;
    let runtimeComponentRenders = 0;
    let compositeComponentRenders = 0;

    function TokenComponent() {
      const { t } = useThemeTokens();
      tokenComponentRenders++;
      return React.createElement("div", null, `Token: ${t.font}`);
    }

    function RuntimeComponent() {
      const { scr } = useThemeRuntime();
      runtimeComponentRenders++;
      return React.createElement("div", null, `Screen: ${scr}`);
    }

    function CompositeComponent() {
      const { scr } = useTheme();
      compositeComponentRenders++;
      return React.createElement("div", null, `Composite: ${scr}`);
    }

    function TestContainer() {
      return React.createElement(
        ThemeProvider,
        null,
        React.createElement(TokenComponent),
        React.createElement(RuntimeComponent),
        React.createElement(CompositeComponent)
      );
    }

    const html1 = ReactDOMServer.renderToString(
      React.createElement(AppProvider, null, React.createElement(TestContainer))
    );
    expect(html1).toContain("Chat");
    expect(tokenComponentRenders).toBe(1);
    expect(runtimeComponentRenders).toBe(1);
    expect(compositeComponentRenders).toBe(1);
  });

  it("resolves all canonical layout variations and legacy aliases without error", () => {
    const canonicalLayouts = [
      "terminal",
      "lcars",
      "metro",
      "frutiger_aero",
      "art_deco",
      "press",
      "modern_glass",
      "material3",
      "cyberpunk",
      "skeuomorph",
    ];
    const legacyAliases = ["sweep", "tiles", "glass", "rules"];
    const allKeys = [...canonicalLayouts, ...legacyAliases];
    const mockCf = () => ({
      gap: 4,
      cur: 40,
      rad: 36,
      rail: 84,
      bar: 70,
      dock: 52,
      foot: 30,
      wide: false,
    });

    for (const key of allKeys) {
      const state = {
        layout: key,
        palette: "ink",
        customTheme: null,
        dense: false,
        device: "and",
        screen: "Chat",
        cond: "normal",
      };

      const tokens = computeThemeTokens(state);
      expect(tokens).toBeDefined();
      expect(tokens.V).toBeDefined();
      expect(tokens.t.name).toBeDefined();
      expect(tokens.LK.card).toBeDefined();
      expect(tokens.LK.head).toBeDefined();

      const runtime = computeThemeRuntime(state, mockCf, tokens);
      expect(runtime).toBeDefined();
      expect(runtime.nav).toBeDefined();

      // Check specific layout design invariants
      if (key === "lcars" || key === "sweep") {
        expect(runtime.nav).toBe("sweep");
        expect(tokens.V.rs).toBe("999px");
        expect(tokens.LK.card).toBe("cap");
      }
      if (key === "metro" || key === "tiles") {
        expect(runtime.nav).toBe("tiles");
        expect(tokens.V.rs).toBe("0px");
        expect(tokens.LK.card).toBe("flat");
        expect(tokens.LK.head).toBe("pivot");
      }
      if (key === "frutiger_aero" || key === "glass") {
        expect(runtime.nav).toBe("tabs");
        expect(tokens.V.rs).toBe("12px");
        expect(tokens.LK.card).toBe("gloss");
      }
      if (key === "art_deco" || key === "rules") {
        expect(tokens.V.rs).toBe("0px");
        expect(tokens.LK.card).toBe("rule");
        expect(tokens.LK.head).toBe("rule");
      }
      if (key === "material3") {
        expect(tokens.LK.card).toBe("tonal");
        expect(tokens.V.rs).toBe("12px");
        expect(runtime.nav).toBe("tabs");
      }
      if (key === "cyberpunk") {
        expect(tokens.LK.card).toBe("chamfer");
        expect(tokens.V.rs).toBe("0px");
        expect(tokens.t.nav).toBe("RAIL");
        expect(runtime.nav).toBe("tabs");
      }
      if (key === "press") {
        expect(tokens.LK.card).toBe("quiet");
        expect(tokens.LK.head).toBe("editorial");
        expect(runtime.nav).toBe("tabs");
      }
      if (key === "modern_glass") {
        expect(tokens.LK.card).toBe("frosted");
        expect(tokens.V.rs).toBe("14px");
        expect(runtime.nav).toBe("tabs");
      }
      if (key === "skeuomorph") {
        expect(tokens.LK.card).toBe("bevel");
        expect(tokens.V.rs).toBe("10px");
        expect(runtime.nav).toBe("tabs");
      }
    }
  });

  it("renders distinct bevel, gloss, and frosted card looks with soft aliased to frosted", () => {
    const V = {
      surf: "#101A1C",
      surf2: "#1B2A2D",
      surfaceContainer: "#142023",
      surfaceContainerLow: "#101A1C",
      surfaceContainerHigh: "#1F3034",
      outv: "#365047",
      rp: "14px",
      rs: "12px",
      ink: "#D7F5E6",
      pri: "#6CFF9A",
      onpri: "#03240F",
      err: "#D37283",
    };
    const looks = cardLooks(V, "12px");

    // Skeuomorph bevel: completely opaque, zero backdrop blur
    expect(looks.bevel).toBeDefined();
    expect(looks.bevel.backdropFilter).toBeUndefined();
    expect(looks.bevel.WebkitBackdropFilter).toBeUndefined();
    expect(looks.bevel.backgroundColor).toBe(V.surfaceContainer);
    expect(looks.bevel.boxShadow).toContain("inset 0 1px 0");

    // Frutiger Aero gloss: glossy gradient sheen + light translucency
    expect(looks.gloss).toBeDefined();
    expect(looks.gloss.backgroundImage).toContain("linear-gradient");
    expect(looks.gloss.backdropFilter).toContain("blur(6px)");

    // Modern Glass frosted: deep frosted blur; soft is now distinct from frosted
    expect(looks.frosted).toBeDefined();
    expect(looks.frosted.backdropFilter).toContain("blur(16px)");
    expect(looks.soft).toBeDefined();
    expect(looks.soft).not.toEqual(looks.frosted);
    expect(looks.soft.backdropFilter).toContain("blur(10px)");

    // Accent styles preserve distinct shadow treatments
    expect(cardAccentStyle("bevel", V, V.pri).boxShadow).toContain(V.pri);
    expect(cardAccentStyle("gloss", V, V.pri).boxShadow).toContain(V.pri);
    expect(cardAccentStyle("frosted", V, V.pri).boxShadow).toContain(V.pri);
    expect(cardAccentStyle("soft", V, V.pri).boxShadow).toContain(V.pri);
    expect(cardAccentStyle("soft", V, V.pri)).not.toEqual(
      cardAccentStyle("frosted", V, V.pri)
    );

    // Action button styles include tactile bevel and glossy sheen treatments
    const bevelBtn = actionButtonStyle(
      V,
      "Helvetica",
      { primary: true },
      "bevel"
    );
    expect(bevelBtn.backgroundColor).toBe(V.pri);
    expect(bevelBtn.backgroundImage).toContain("linear-gradient");
    expect(bevelBtn.backdropFilter).toBeUndefined();

    const glossBtn = actionButtonStyle(
      V,
      "Nunito Sans",
      { primary: true },
      "gloss"
    );
    expect(glossBtn.backgroundColor).toBe(V.pri);
    expect(glossBtn.backgroundImage).toContain("linear-gradient");
  });

  it("verifies isSweepDesk desktop adaptation on lcars/sweep only and separates stargate and psp_xmb", () => {
    const mockCf = () => ({
      gap: 4,
      cur: 40,
      rad: 36,
      rail: 84,
      bar: 70,
      dock: 52,
      foot: 30,
      wide: false,
    });

    for (const key of ["lcars", "sweep"]) {
      const state = {
        layout: key,
        palette: "lcars",
        customTheme: null,
        dense: false,
        device: "desk",
        screen: "Chat",
        cond: "normal",
      };
      const tokens = computeThemeTokens(state);
      const runtime = computeThemeRuntime(state, mockCf, tokens);
      expect(runtime.isFloat).toBe(true);
      expect(runtime.isSweepDesk).toBe(true);
    }

    // Stargate is NOT LCARS sweep desk and uses dedicated stargate console on mobile
    const stargateDeskState = {
      layout: "stargate",
      palette: "ink",
      customTheme: null,
      dense: false,
      device: "desk",
      screen: "Chat",
      cond: "normal",
    };
    const stargateDeskTokens = computeThemeTokens(stargateDeskState);
    const stargateDeskRuntime = computeThemeRuntime(
      stargateDeskState,
      mockCf,
      stargateDeskTokens
    );
    expect(stargateDeskRuntime.isFloat).toBe(true);
    expect(stargateDeskRuntime.isSweepDesk).toBe(false);
    expect(stargateDeskRuntime.isStargateDesk).toBe(true);

    const stargateMobState = { ...stargateDeskState, device: "and" };
    const stargateMobRuntime = computeThemeRuntime(
      stargateMobState,
      mockCf,
      stargateDeskTokens
    );
    expect(stargateMobRuntime.nav).toBe("stargate");
    expect(stargateMobRuntime.isConsole).toBe(false);
    expect(stargateMobRuntime.isStargateConsole).toBe(true);
    expect(stargateMobRuntime.headLook).toBe("stargate");

    // PSP XMB is NOT Metro tiles/pivot on mobile
    const xmbState = {
      layout: "psp_xmb",
      palette: "ink",
      customTheme: null,
      dense: false,
      device: "and",
      screen: "Chat",
      cond: "normal",
    };
    const xmbTokens = computeThemeTokens(xmbState);
    const xmbRuntime = computeThemeRuntime(xmbState, mockCf, xmbTokens);
    expect(xmbRuntime.nav).toBe("xmb");
    expect(xmbRuntime.headLook).toBe("xmb");

    // Metro desktop floater is NOT sweep desk
    const metroState = {
      layout: "metro",
      palette: "metro",
      customTheme: null,
      dense: false,
      device: "desk",
      screen: "Chat",
      cond: "normal",
    };
    const metroTokens = computeThemeTokens(metroState);
    const metroRuntime = computeThemeRuntime(metroState, mockCf, metroTokens);
    expect(metroRuntime.isFloat).toBe(true);
    expect(metroRuntime.isSweepDesk).toBe(false);
  });

  it("provides typography tokens and createTypographyStyle helper bound to CSS variables", () => {
    const mockState = {
      layout: "terminal",
      palette: "ink",
      customTheme: null,
      dense: false,
      device: "and",
      screen: "Chat",
      cond: "normal",
    };
    const tokens = computeThemeTokens(mockState);
    expect(tokens.typography).toBeDefined();
    expect(tokens.typography.fontFamily).toContain("--ktheme-font-family");
    expect(tokens.typography.fontFamily).toContain(tokens.t.font);
    expect(tokens.typography.displayFontFamily).toContain(
      "--ktheme-display-font"
    );
    expect(tokens.typography.displayFontFamily).toContain(tokens.t.dfont);
    expect(tokens.typography.monoFontFamily).toContain("--ktheme-mono-font");
    expect(tokens.t.mfont).toBe('"JetBrains Mono","IBM Plex Mono",monospace');
    expect(tokens.typography.monoFontFamily).toContain(tokens.t.mfont);
    expect(tokens.typography.fontSizeSmall).toContain(
      "--ktheme-font-size-small"
    );
    // D63: base/h1 are downstream-minted rungs (BlockKeypad live fallbacks).
    expect(tokens.typography.fontSizeBase).toContain("--ktheme-font-size-base");
    expect(tokens.typography.fontSizeH1).toContain("--ktheme-font-size-h1");
    expect(tokens.typography.fontWeightBold).toContain(
      "--ktheme-font-weight-bold"
    );

    // Custom monospace layouts propagate their layout-specific mfont token
    const pipboyTokens = computeThemeTokens({
      ...mockState,
      layout: "pipboy",
    });
    expect(pipboyTokens.t.mfont).toContain("Share Tech Mono");
    expect(pipboyTokens.typography.monoFontFamily).toBe(
      `var(--ktheme-mono-font, ${pipboyTokens.t.mfont})`
    );

    const brutalistTokens = computeThemeTokens({
      ...mockState,
      layout: "brutalist",
    });
    expect(brutalistTokens.t.mfont).toBe('"Courier New",monospace');
    expect(brutalistTokens.typography.monoFontFamily).toBe(
      'var(--ktheme-mono-font, "Courier New",monospace)'
    );

    // Display-paired layout keeps distinct body, display, and mono font tokens
    const pressTokens = computeThemeTokens({
      ...mockState,
      layout: "press",
    });
    expect(pressTokens.typography.fontFamily).toBe(
      `var(--ktheme-font-family, ${pressTokens.t.font})`
    );
    expect(pressTokens.typography.displayFontFamily).toBe(
      `var(--ktheme-display-font, ${pressTokens.t.dfont})`
    );
    expect(pressTokens.typography.monoFontFamily).toBe(
      'var(--ktheme-mono-font, "JetBrains Mono", monospace)'
    );

    expect(typeof createTypographyStyle).toBe("function");
    expect(contextCreateTypographyStyle).toBe(createTypographyStyle);

    const defaultStyle = createTypographyStyle({
      size: "var(--ktheme-font-size-small, 11px)",
      weight: "var(--ktheme-font-weight-medium, 600)",
      lineHeight: "1",
    });

    expect(defaultStyle.fontFamily).toContain("--ktheme-font-family");
    expect(defaultStyle.fontSize).toContain("--ktheme-font-size-small");
    expect(defaultStyle.fontWeight).toContain("--ktheme-font-weight-medium");
    expect(defaultStyle.lineHeight).toBe("1");
    expect(defaultStyle.font).toBeUndefined();

    const displayStyle = createTypographyStyle({
      family: pressTokens.typography.displayFontFamily,
      size: "var(--ktheme-font-size-large, 18px)",
      weight: "var(--ktheme-font-weight-bold, 700)",
    });
    expect(displayStyle.fontFamily).toContain("--ktheme-display-font");
    expect(displayStyle.font).toBeUndefined();

    const monoStyle = createTypographyStyle({
      family: pressTokens.typography.monoFontFamily,
      size: "var(--ktheme-font-size-small, 12px)",
      weight: "var(--ktheme-font-weight-medium, 600)",
    });
    expect(monoStyle.fontFamily).toContain("--ktheme-mono-font");
    expect(monoStyle.font).toBeUndefined();
  });

  it("emits only longhand font properties and causes zero React style-conflict warnings across rerenders", () => {
    const partialStyle = createTypographyStyle({});
    expect(partialStyle.font).toBeUndefined();
    expect(partialStyle.fontFamily).toContain("--ktheme-font-family");
    expect(partialStyle.lineHeight).toBe("1");
    expect("fontSize" in partialStyle).toBe(false);
    expect("fontWeight" in partialStyle).toBe(false);
    expect("letterSpacing" in partialStyle).toBe(false);

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const Sample = ({ size, weight, lineHeight, overrideSize }) =>
        React.createElement(
          "span",
          {
            "data-testid": "typo-sample",
            style: {
              ...createTypographyStyle({
                size,
                weight,
                lineHeight,
              }),
              fontVariantNumeric: "tabular-nums",
              ...(overrideSize ? { fontSize: overrideSize } : {}),
            },
          },
          "1234"
        );

      const { rerender, getByTestId } = render(
        React.createElement(Sample, {
          size: "12px",
          weight: 500,
          lineHeight: "1.2",
        })
      );

      rerender(
        React.createElement(Sample, {
          size: "16px",
          weight: 700,
          lineHeight: "1.5",
          overrideSize: "18px",
        })
      );

      rerender(
        React.createElement(Sample, {
          size: "14px",
          weight: 600,
          lineHeight: "1.3",
        })
      );

      const node = getByTestId("typo-sample");
      expect(node.style.fontSize).toBe("14px");
      expect(node.style.fontWeight).toBe("600");
      expect(node.style.lineHeight).toBe("1.3");
      expect(node.style.fontVariantNumeric).toBe("tabular-nums");

      const styleConflictWarnings = errorSpy.mock.calls
        .map((args) => args.map(String).join(" "))
        .filter((msg) => msg.includes("shorthand"));
      expect(styleConflictWarnings).toEqual([]);
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      cleanup();
      errorSpy.mockRestore();
    }
  });

  it("attaches structured contrastAudit results to computed tokens", () => {
    const state = {
      layout: "terminal",
      palette: "ink",
      customTheme: null,
      dense: false,
      device: "and",
      screen: "Chat",
      cond: "normal",
    };
    const tokens = computeThemeTokens(state);
    expect(tokens.contrastAudit).toBeDefined();
    expect(Array.isArray(tokens.contrastAudit.pairs)).toBe(true);
    expect(Array.isArray(tokens.contrastAudit.violations)).toBe(true);
    expect(typeof tokens.contrastAudit.pass).toBe("boolean");
    expect(typeof tokens.contrastAudit.hasErrors).toBe("boolean");
    expect(tokens.contrastAudit.summary).toBeDefined();

    // Verify critical pairs are present
    expect(tokens.contrastAudit["primary vs background"]).toBeDefined();
    expect(tokens.contrastAudit["surface vs text"]).toBeDefined();
    expect(tokens.contrastAudit["outline vs surface"]).toBeDefined();
    expect(tokens.contrastAudit.primaryVsBackground).toBeDefined();
    expect(tokens.contrastAudit.surfaceVsText).toBeDefined();
    expect(tokens.contrastAudit.outlineVsSurface).toBeDefined();

    const priBg = tokens.contrastAudit["primary vs background"];
    expect(typeof priBg.ratio).toBe("number");
    expect(typeof priBg.pass).toBe("boolean");
    expect(priBg.tokenA).toBe("primary");
    expect(priBg.tokenB).toBe("background");
  });

  it("preserves authored V.sec fills and derives hue-preserving V.secText across all 45 palettes", async () => {
    const { PALETTES } = await import("../theme/palettes.js");
    const { ratio } = await import("../theme/color.js");

    const previouslyOverwritten = [
      "ink",
      "pipboy",
      "pipboy_amber",
      "retro_os",
      "cassette",
      "midcentury",
      "aero",
      "crimson",
      "nouveau",
      "forest",
      "royalb",
      "royals",
      "solarpunk",
    ];

    for (const [key, pal] of Object.entries(PALETTES)) {
      for (const largeType of [false, true]) {
        const { V } = computeThemeTokens({
          layout: "terminal",
          palette: key,
          customTheme: null,
          dense: false,
          device: "and",
          screen: "Chat",
          cond: "normal",
          toggles: { largeType },
        });

        // V.sec must keep its authored container fill color (no #FFFFFF/#000000 overwrite)
        expect(V.sec).toBe(pal.c.sec);
        if (previouslyOverwritten.includes(key)) {
          expect(V.sec.toUpperCase()).not.toBe("#FFFFFF");
          expect(V.sec.toUpperCase()).not.toBe("#000000");
        }

        // V.onsec on V.sec must always meet >= 4.5:1
        expect(ratio(V.onsec, V.sec)).toBeGreaterThanOrEqual(4.5);

        // Derived V.secText must meet >= 4.5:1 on V.bg and V.surf without pure monochrome fallback
        expect(V.secText).toBeTruthy();
        expect(V.secText.toUpperCase()).not.toBe("#FFFFFF");
        expect(V.secText.toUpperCase()).not.toBe("#000000");
        expect(ratio(V.secText, V.bg)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(V.secText, V.surf)).toBeGreaterThanOrEqual(4.5);

        // V.sec2 must also meet >= 4.5:1 on V.bg and V.surf without pure monochrome fallback
        expect(V.sec2.toUpperCase()).not.toBe("#FFFFFF");
        expect(V.sec2.toUpperCase()).not.toBe("#000000");
        expect(ratio(V.sec2, V.bg)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(V.sec2, V.surf)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});
