import { describe, it, expect } from "vitest";
import React from "react";
import { render, act, cleanup } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { flushCssVariables } from "@ktheme/react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { computeThemeTokens } from "../theme/computeTheme.js";
import { PALETTES } from "../theme/palettes.js";
import { ratio } from "../theme/color.js";

const SYNCED_KTHEME_VARS = [
  ["--ktheme-bg", "bg"],
  ["--ktheme-surf", "surf"],
  ["--ktheme-surf2", "surf2"],
  ["--ktheme-ink", "ink"],
  ["--ktheme-ink2", "ink2"],
  ["--ktheme-pri", "pri"],
  ["--ktheme-onpri", "onpri"],
  ["--ktheme-priC", "priC"],
  ["--ktheme-onpriC", "onpriC"],
  ["--ktheme-outv", "outv"],
  ["--ktheme-err", "err"],
  ["--ktheme-onerr", "onerr"],
  ["--ktheme-warn", "warn"],
];

describe("Root --ktheme-* CSS Custom Properties & Light-Theme Contrast", () => {
  it("syncs all 13 --ktheme-* CSS variables onto document.documentElement for all 17 light themes", () => {
    const lightKeys = Object.entries(PALETTES)
      .filter(([, p]) => p.light)
      .map(([k]) => k);

    expect(lightKeys.length).toBe(17);

    let setPaletteFn;
    function PaletteController() {
      const { actions } = useApp();
      setPaletteFn = actions.setPalette;
      return <div data-testid="probe" />;
    }

    render(
      <AppProvider>
        <ThemeProvider>
          <PaletteController />
        </ThemeProvider>
      </AppProvider>
    );

    for (const paletteKey of lightKeys) {
      act(() => {
        setPaletteFn(paletteKey);
      });
      flushCssVariables();

      const expectedTokens = computeThemeTokens({
        layout: "terminal",
        palette: paletteKey,
        dense: false,
      });

      for (const [cssVar, tokenKey] of SYNCED_KTHEME_VARS) {
        const actual = document.documentElement.style
          .getPropertyValue(cssVar)
          .trim();
        expect(actual).toBe(expectedTokens.V[tokenKey]);
      }
    }

    cleanup();
  });

  it("guarantees >= 4.5:1 WCAG 2.2 AA contrast for links, hover, tag:hover, and .skip-link across all 64 palettes", () => {
    const keys = Object.keys(PALETTES);
    expect(keys.length).toBe(64);

    for (const key of keys) {
      const tokens = computeThemeTokens({
        layout: "terminal",
        palette: key,
        dense: false,
      });
      const { bg, surf, ink, pri } = tokens.V;

      // a (pri on bg and surf)
      expect(ratio(pri, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(pri, surf)).toBeGreaterThanOrEqual(4.5);
      // a:hover (ink on bg and surf)
      expect(ratio(ink, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(ink, surf)).toBeGreaterThanOrEqual(4.5);
      // .sidepanels .tag:hover and .skip-link (pri on surf)
      expect(ratio(pri, surf)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("binds global link, sidepanel, and skip-link rules in index.css to --ktheme-* tokens", () => {
    const cssPath = path.resolve(__dirname, "../index.css");
    const css = fs.readFileSync(cssPath, "utf8");

    expect(css).toContain("color: var(--ktheme-pri, #6cff9a);");
    expect(css).toContain("color: var(--ktheme-ink, #a9ffc7);");
    expect(css).toContain("background: var(--ktheme-surf, #171614);");
    expect(css).toContain("border-color: var(--ktheme-pri, #6cff9a);");
    expect(css).toContain("background: var(--ktheme-surf, #0f0f17);");
    expect(css).toContain("border: 2px solid var(--ktheme-pri, #6cff9a);");
  });
});
