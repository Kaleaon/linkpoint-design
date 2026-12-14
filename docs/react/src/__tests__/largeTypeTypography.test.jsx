import { describe, it, expect, beforeEach, afterEach } from "vitest";
import React from "react";
import fs from "fs";
import path from "path";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  computeThemeTokens,
  TYPOGRAPHY_SCALES,
} from "../theme/computeTheme.js";
import { ratio } from "../theme/color.js";
import { PALETTES } from "../theme/palettes.js";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { LARGE_TYPE_STORAGE_KEY } from "../hooks/useAppState.js";
import Settings from "../screens/Settings.jsx";
import { SkeletonCardList } from "../components/Skeletons.jsx";

function walkJsx(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      results.push(...walkJsx(full));
    } else if (entry.name.endsWith(".jsx") && !entry.name.includes(".test.")) {
      results.push(full);
    }
  }
  return results;
}

describe("Large type typography scale, CSS vars, contrast, and persistence", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-large-type");
    Object.keys(TYPOGRAPHY_SCALES.default).forEach((k) => {
      document.documentElement.style.removeProperty(`--ktheme-font-size-${k}`);
    });
    document.documentElement.style.removeProperty("--ktheme-line-height");
    document.documentElement.style.removeProperty("--ktheme-font-family");
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-large-type");
  });

  it("computes default and largeType typography scales in computeThemeTokens", () => {
    const baseState = {
      layout: "terminal",
      palette: "ink",
      customTheme: null,
      dense: false,
      toggles: { largeType: false },
    };
    const defaultTokens = computeThemeTokens(baseState);
    expect(defaultTokens.largeType).toBe(false);
    expect(defaultTokens.typography.scale.micro).toBe("10px");
    expect(defaultTokens.typography.scale.body).toBe("13px");
    expect(defaultTokens.typography.cssVars["--ktheme-font-size-micro"]).toBe(
      "10px"
    );
    expect(defaultTokens.typography.cssVars["--ktheme-font-size-body"]).toBe(
      "13px"
    );

    const largeTokens = computeThemeTokens({
      ...baseState,
      toggles: { largeType: true },
    });
    expect(largeTokens.largeType).toBe(true);
    expect(largeTokens.typography.scale.body).toBe("18px");
    expect(
      parseFloat(largeTokens.typography.scale.micro)
    ).toBeGreaterThanOrEqual(14);
    expect(largeTokens.typography.cssVars["--ktheme-font-size-body"]).toBe(
      "18px"
    );
    expect(largeTokens.typography.cssVars["--ktheme-font-size-micro"]).toBe(
      "14px"
    );
    expect(largeTokens.typography.cssVars["--ktheme-font-size-display"]).toBe(
      "36px"
    );
    expect(largeTokens.typography.cssVars["--ktheme-line-height"]).toBe("1.6");
  });

  it("enforces WCAG AA contrast for muted ink and 3:1 border contrast across surfaces when largeType is active", () => {
    for (const paletteKey of Object.keys(PALETTES)) {
      const tokens = computeThemeTokens({
        layout: "terminal",
        palette: paletteKey,
        customTheme: null,
        dense: false,
        toggles: { largeType: true },
      });
      const { V } = tokens;
      const surfaces = [V.bg, V.surf, V.surf2].filter(Boolean);
      for (const sf of surfaces) {
        expect(ratio(V.ink, sf)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(V.ink2, sf)).toBeGreaterThanOrEqual(4.5);
      }
      for (const sf of [V.bg, V.surf].filter(Boolean)) {
        expect(ratio(V.outv, sf)).toBeGreaterThanOrEqual(3.0);
      }
    }
  });

  it("writes --ktheme-font-size-* CSS variables and data-large-type when toggled in Settings, and persists across remount", () => {
    const { unmount } = render(
      <AppProvider>
        <ThemeProvider>
          <Settings />
          <SkeletonCardList count={2} />
        </ThemeProvider>
      </AppProvider>
    );

    // Default state: largeType is off
    expect(document.documentElement.getAttribute("data-large-type")).toBeNull();
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-font-size-body")
    ).toBe("13px");
    expect(
      document.documentElement.style.getPropertyValue(
        "--ktheme-font-size-micro"
      )
    ).toBe("10px");
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-font-family")
    ).toBeTruthy();

    // Switch to UI & DENSITY category to inspect the Settings checkbox
    const uiTab = screen.getByRole("button", { name: /UI & DENSITY/i });
    fireEvent.click(uiTab);

    // Unified Settings copy
    expect(screen.getByText("Large type & high contrast")).toBeTruthy();
    const checkbox = screen.getByLabelText(
      /Scales body to 18px, forces AA contrast, disables shimmer/i
    );
    expect(checkbox.checked).toBe(false);

    // Enable Large type
    fireEvent.click(checkbox);
    expect(checkbox.checked).toBe(true);
    expect(localStorage.getItem(LARGE_TYPE_STORAGE_KEY)).toBe("true");
    expect(document.documentElement.getAttribute("data-large-type")).toBe(
      "true"
    );
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-font-size-body")
    ).toBe("18px");
    expect(
      document.documentElement.style.getPropertyValue(
        "--ktheme-font-size-micro"
      )
    ).toBe("14px");
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-line-height")
    ).toBe("1.6");

    // Skeleton shimmer elements exist under data-large-type="true"
    const shimmerItems = screen.getAllByTestId("skeleton-card-item");
    expect(shimmerItems.length).toBeGreaterThan(0);
    expect(shimmerItems[0].className).toContain("skeleton-shimmer");

    // Unmount and remount to simulate reload — localStorage must restore largeType
    unmount();
    document.documentElement.removeAttribute("data-large-type");

    render(
      <AppProvider>
        <ThemeProvider>
          <Settings />
        </ThemeProvider>
      </AppProvider>
    );

    expect(document.documentElement.getAttribute("data-large-type")).toBe(
      "true"
    );
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-font-size-body")
    ).toBe("18px");
  });

  it("ensures index.css disables .skeleton-shimmer animations under data-large-type=true", () => {
    const cssPath = path.resolve(__dirname, "../index.css");
    const css = fs.readFileSync(cssPath, "utf-8");
    expect(css).toMatch(
      /\[data-large-type="true"\]\s+\.skeleton-shimmer\s*\{[^}]*animation:\s*none\s*!important/
    );
  });

  it("ensures zero non-test JSX files retain hardcoded pixel font or fontSize declarations", () => {
    const srcRoot = path.resolve(__dirname, "..");
    const jsxFiles = walkJsx(srcRoot);
    expect(jsxFiles.length).toBeGreaterThan(40);

    const violations = [];
    for (const file of jsxFiles) {
      const lines = fs.readFileSync(file, "utf-8").split("\n");
      for (let i = 0; i < lines.length; i++) {
        const cleaned = lines[i].replace(
          /var\(--ktheme-font-size-[a-zA-Z0-9_-]+,\s*[^)]+\)/g,
          ""
        );
        if (/\bfontSize\s*:/.test(cleaned) && /\d+(?:\.\d+)?px/.test(cleaned)) {
          violations.push(`${path.relative(srcRoot, file)}:${i + 1}`);
        } else if (/\bfont\s*:/.test(cleaned)) {
          const block = (cleaned + " " + (lines[i + 1] || "")).replace(
            /var\(--ktheme-font-size-[a-zA-Z0-9_-]+,\s*[^)]+\)/g,
            ""
          );
          if (/\d+(?:\.\d+)?px/.test(block)) {
            violations.push(`${path.relative(srcRoot, file)}:${i + 1}`);
          }
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
