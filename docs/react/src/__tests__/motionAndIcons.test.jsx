import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect, beforeEach } from "vitest";
import { render, act } from "@testing-library/react";
import { flushCssVariables } from "@ktheme/react";
import { LAYOUTS } from "../../../shared/layouts.js";
import { PALETTES } from "../../../shared/palettes.js";
import {
  computeThemeTokens,
  MOTION_PROFILES,
  DEFAULT_ICON_STYLE,
} from "../theme/computeTheme.js";
import {
  ThemeProvider,
  ThemeTokensContext,
  buildRootCssVariables,
} from "../context/ThemeContext.jsx";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import Icon from "../components/Icon.jsx";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../../../..");

const EXPRESSIVE_LAYOUT_IDS = [
  "modern_glass",
  "material3",
  "cyberpunk",
  "orbital",
  "stargate",
  "psp_xmb",
];

const EXPECTED_ICON_THEMES = {
  deco: {
    id: "art-deco",
    style: "line",
    strokeWidth: 1.9,
    sizeScale: 0.98,
    cornerStyle: "sharp",
  },
  metro_cyan: {
    id: "metro-cyan",
    style: "line",
    strokeWidth: 1.6,
    sizeScale: 1,
    cornerStyle: "sharp",
  },
  metro_magenta: {
    id: "metro-magenta",
    style: "line",
    strokeWidth: 1.6,
    sizeScale: 1,
    cornerStyle: "sharp",
  },
  metro_zune: {
    id: "metro-zune",
    style: "line",
    strokeWidth: 1.6,
    sizeScale: 1,
    cornerStyle: "sharp",
  },
  metro: {
    id: "windows-phone-metro",
    style: "line",
    strokeWidth: 1.6,
    sizeScale: 1,
    cornerStyle: "sharp",
  },
  lcars: {
    id: "lcars",
    style: "filled",
    strokeWidth: 0,
    sizeScale: 0.95,
    cornerStyle: "rounded",
  },
  lcars_blue: {
    id: "lcars-blue",
    style: "filled",
    strokeWidth: 0,
    sizeScale: 0.95,
    cornerStyle: "rounded",
  },
  lcars_picard: {
    id: "lcars-picard",
    style: "filled",
    strokeWidth: 0,
    sizeScale: 0.95,
    cornerStyle: "rounded",
  },
  lcars_tng: {
    id: "lcars-tng",
    style: "filled",
    strokeWidth: 0,
    sizeScale: 0.95,
    cornerStyle: "rounded",
  },
  nouveau: {
    id: "art-nouveau",
    style: "duotone",
    strokeWidth: 1.3,
    sizeScale: 1.05,
    cornerStyle: "rounded",
  },
  aero: {
    id: "frutiger-aero",
    style: "duotone",
    strokeWidth: 1.4,
    sizeScale: 1.1,
    cornerStyle: "rounded",
  },
};

describe("Motion profiles wiring", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("data-motion-profile");
    window.history.replaceState({}, "", "/");
  });

  it("matches docs/layout-variations.json motionProfile across all 21 layouts in docs/shared/layouts.js", () => {
    const variations = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs/layout-variations.json"),
        "utf8"
      )
    );
    expect(variations.layouts).toHaveLength(21);

    let expressiveCount = 0;
    let standardCount = 0;
    for (const def of variations.layouts) {
      const shared = LAYOUTS[def.id];
      expect(
        shared,
        `Missing layout ${def.id} in docs/shared/layouts.js`
      ).toBeDefined();
      expect(shared.motionProfile).toBe(def.motionProfile);
      if (def.motionProfile === "EXPRESSIVE") expressiveCount++;
      if (def.motionProfile === "STANDARD") standardCount++;
    }
    expect(expressiveCount).toBe(6);
    expect(standardCount).toBe(15);
  });

  it("emits distinct motion tokens and CSS custom properties for all 6 EXPRESSIVE layouts vs STANDARD layouts", () => {
    const stdTokens = computeThemeTokens({
      layout: "terminal",
      palette: "ink",
      dense: false,
    });
    const stdVars = buildRootCssVariables(stdTokens);

    expect(stdTokens.motion).toEqual(MOTION_PROFILES.STANDARD);
    expect(stdVars["--ktheme-motion-duration"]).toBe("280ms");
    expect(stdVars["--ktheme-motion-duration-fast"]).toBe("120ms");
    expect(stdVars["--ktheme-motion-duration-slow"]).toBe("500ms");
    expect(stdVars["--ktheme-motion-easing"]).toBe(
      "cubic-bezier(0.1, 0.9, 0.2, 1)"
    );

    for (const layoutId of EXPRESSIVE_LAYOUT_IDS) {
      const expTokens = computeThemeTokens({
        layout: layoutId,
        palette: "ink",
        dense: false,
      });
      const expVars = buildRootCssVariables(expTokens);

      expect(expTokens.motion).toEqual(MOTION_PROFILES.EXPRESSIVE);
      expect(expVars["--ktheme-motion-duration"]).toBe(
        MOTION_PROFILES.EXPRESSIVE.duration
      );
      expect(expVars["--ktheme-motion-duration-fast"]).toBe(
        MOTION_PROFILES.EXPRESSIVE.durationFast
      );
      expect(expVars["--ktheme-motion-duration-slow"]).toBe(
        MOTION_PROFILES.EXPRESSIVE.durationSlow
      );
      expect(expVars["--ktheme-motion-easing"]).toBe(
        MOTION_PROFILES.EXPRESSIVE.easing
      );

      expect(expVars["--ktheme-motion-duration"]).not.toBe(
        stdVars["--ktheme-motion-duration"]
      );
      expect(expVars["--ktheme-motion-duration-fast"]).not.toBe(
        stdVars["--ktheme-motion-duration-fast"]
      );
      expect(expVars["--ktheme-motion-duration-slow"]).not.toBe(
        stdVars["--ktheme-motion-duration-slow"]
      );
      expect(expTokens.motion.spring.enabled).toBe(true);
    }
  });

  it("sets data-motion-profile and motion CSS vars on document.documentElement via ThemeProvider", () => {
    let appActions;
    function Probe() {
      const { actions } = useApp();
      appActions = actions;
      return <div data-testid="probe" />;
    }

    render(
      <AppProvider>
        <ThemeProvider>
          <Probe />
        </ThemeProvider>
      </AppProvider>
    );

    expect(document.documentElement.getAttribute("data-motion-profile")).toBe(
      "STANDARD"
    );
    expect(
      document.documentElement.style.getPropertyValue(
        "--ktheme-motion-duration-fast"
      )
    ).toBe(MOTION_PROFILES.STANDARD.durationFast);

    act(() => {
      appActions.setLayout("modern_glass");
    });
    flushCssVariables();

    expect(document.documentElement.getAttribute("data-motion-profile")).toBe(
      "EXPRESSIVE"
    );
    expect(
      document.documentElement.style.getPropertyValue(
        "--ktheme-motion-duration-fast"
      )
    ).toBe(MOTION_PROFILES.EXPRESSIVE.durationFast);
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-motion-easing")
    ).toBe(MOTION_PROFILES.EXPRESSIVE.easing);
  });
});

describe("Theme icon styles wiring", () => {
  it("preserves canonical adaptation.icons metadata for all 11 declaring themes and defaults the remaining 53 to line", () => {
    const paletteKeys = Object.keys(PALETTES);
    expect(paletteKeys).toHaveLength(64);

    for (const [key, expected] of Object.entries(EXPECTED_ICON_THEMES)) {
      const pal = PALETTES[key];
      expect(pal, `Missing palette ${key}`).toBeDefined();
      expect(pal.icons).toEqual({
        style: expected.style,
        strokeWidth: expected.strokeWidth,
        sizeScale: expected.sizeScale,
        cornerStyle: expected.cornerStyle,
      });

      const tokens = computeThemeTokens({
        layout: "terminal",
        palette: key,
        dense: false,
      });
      expect(tokens.icons).toEqual(pal.icons);
    }

    const nonDeclaringKeys = paletteKeys.filter(
      (k) => !(k in EXPECTED_ICON_THEMES)
    );
    expect(nonDeclaringKeys).toHaveLength(53);
    for (const key of nonDeclaringKeys) {
      expect(PALETTES[key].icons).toEqual(DEFAULT_ICON_STYLE);
    }
  });

  it("renders distinct line, filled, and duotone SVG attributes in Icon.jsx", () => {
    const renderWithPalette = (paletteKey, props = {}) => {
      const tokens = computeThemeTokens({
        layout: "terminal",
        palette: paletteKey,
        dense: false,
      });
      const { container } = render(
        <ThemeTokensContext.Provider value={tokens}>
          <Icon name="home" {...props} />
        </ThemeTokensContext.Provider>
      );
      return container.querySelector("svg");
    };

    // line theme (art-deco): sharp corners, strokeWidth 1.9, sizeScale 0.98
    const decoSvg = renderWithPalette("deco");
    expect(decoSvg).not.toBeNull();
    expect(decoSvg.getAttribute("data-icon-style")).toBe("line");
    expect(decoSvg.getAttribute("data-icon-corner")).toBe("sharp");
    expect(decoSvg.getAttribute("fill")).toBe("none");
    expect(decoSvg.getAttribute("stroke-width")).toBe("1.9");
    expect(decoSvg.getAttribute("stroke-linecap")).toBe("square");
    expect(decoSvg.getAttribute("stroke-linejoin")).toBe("miter");
    expect(decoSvg.getAttribute("width")).toBe(
      String(Math.round(18 * 0.98 * 100) / 100)
    );

    // filled theme (lcars): solid fill, rounded corners, sizeScale 0.95
    const lcarsSvg = renderWithPalette("lcars");
    expect(lcarsSvg).not.toBeNull();
    expect(lcarsSvg.getAttribute("data-icon-style")).toBe("filled");
    expect(lcarsSvg.getAttribute("data-icon-corner")).toBe("rounded");
    expect(lcarsSvg.getAttribute("fill")).toBe("currentColor");
    expect(lcarsSvg.getAttribute("fill-opacity")).toBe("1");
    expect(lcarsSvg.getAttribute("stroke-linecap")).toBe("round");
    expect(lcarsSvg.getAttribute("width")).toBe(
      String(Math.round(18 * 0.95 * 100) / 100)
    );

    // duotone theme (frutiger-aero): translucent fill, strokeWidth 1.4, sizeScale 1.1
    const aeroSvg = renderWithPalette("aero");
    expect(aeroSvg).not.toBeNull();
    expect(aeroSvg.getAttribute("data-icon-style")).toBe("duotone");
    expect(aeroSvg.getAttribute("data-icon-corner")).toBe("rounded");
    expect(aeroSvg.getAttribute("fill")).toBe("currentColor");
    expect(aeroSvg.getAttribute("fill-opacity")).toBe("0.24");
    expect(aeroSvg.getAttribute("stroke-width")).toBe("1.4");
    expect(aeroSvg.getAttribute("width")).toBe(
      String(Math.round(18 * 1.1 * 100) / 100)
    );
  });

  it("honors explicit caller prop overrides on Icon.jsx", () => {
    const tokens = computeThemeTokens({
      layout: "terminal",
      palette: "lcars",
      dense: false,
    });
    const { container } = render(
      <ThemeTokensContext.Provider value={tokens}>
        <Icon
          name="home"
          size={24}
          strokeWidth={3}
          fill="none"
          style={{ width: "32px", height: "32px" }}
        />
      </ThemeTokensContext.Provider>
    );
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg.getAttribute("stroke-width")).toBe("3");
    expect(svg.getAttribute("fill")).toBe("none");
    expect(svg.getAttribute("width")).toBe("32px");
    expect(svg.getAttribute("height")).toBe("32px");
  });

  it("renders cleanly outside ThemeProvider with default line styling", () => {
    const { container } = render(<Icon name="home" size={20} />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg.getAttribute("data-icon-style")).toBe("line");
    expect(svg.getAttribute("data-icon-corner")).toBe("rounded");
    expect(svg.getAttribute("fill")).toBe("none");
    expect(svg.getAttribute("stroke-width")).toBe("2");
    expect(svg.getAttribute("width")).toBe("20");
    expect(svg.getAttribute("height")).toBe("20");
  });
});
