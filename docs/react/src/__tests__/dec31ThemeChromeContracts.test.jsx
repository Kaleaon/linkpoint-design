import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";

import { PALETTES } from "../theme/palettes.js";
import { ratio, rgbToHex } from "../theme/color.js";
import {
  HIGH_CONTRAST_STROKE_FLOOR_PX,
  cardLooks,
  panelLook,
  resolveBrutalistBorderPolicy,
  resolveCyberpunkTacticalFrameColors,
  resolveHighContrastHairlineWidth,
  resolveThemedBorderSpec,
  resolveTintedSurfaceColors,
  shouldSuppressTonalSurfaceBorder,
} from "../theme/look.js";
import { ThemeContext } from "../context/ThemeContext.jsx";
import { AppProvider } from "../context/AppContext.jsx";
import { computeThemeTokens } from "../theme/computeTheme.js";
import SurfacePanel from "../components/SurfacePanel.jsx";
import MuteList from "../screens/MuteList.jsx";

describe("Dec 31 Android theme, palette, and pack-chrome parity contracts", () => {
  describe("1. Material 3 fallback ok token harmonization", () => {
    it("uses distinct green ok hues for material_design and material_design_dark with WCAG AA contrast", () => {
      const light = PALETTES.material_design.c;
      expect(light.ok).toBe(rgbToHex(0x19, 0x6b, 0x37));
      expect(light.onok).toBe(rgbToHex(0xff, 0xff, 0xff));
      expect(light.ok.toUpperCase()).not.toBe(light.pri.toUpperCase());
      expect(ratio(light.ok, light.bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(light.ok, light.surf)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(light.onok, light.ok)).toBeGreaterThanOrEqual(4.5);

      const dark = PALETTES.material_design_dark.c;
      expect(dark.ok).toBe(rgbToHex(0x6c, 0xe0, 0x94));
      expect(dark.onok).toBe(rgbToHex(0x1f, 0x1f, 0x1f));
      expect(dark.ok.toUpperCase()).not.toBe(dark.pri.toUpperCase());
      expect(ratio(dark.ok, dark.bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(dark.ok, dark.surf)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(dark.onok, dark.ok)).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe("2. Cyberpunk dual-zone frame resolver & High Contrast 2px stroke floor", () => {
    it("resolves distinct WCAG-safe top and bottom border colors when topSurfaceColor differs", () => {
      const cyber = PALETTES.cyber_ice.c;
      const lightTop = PALETTES.material_design.c.surf;
      const res = resolveCyberpunkTacticalFrameColors({
        accentColor: cyber.pri,
        containerColor: cyber.surf,
        fallbackSurface: cyber.bg,
        topSurfaceColor: lightTop,
        highContrast: false,
      });

      expect(ratio(res.bottomBorderColor, cyber.surf)).toBeGreaterThanOrEqual(
        3
      );
      expect(ratio(res.topBorderColor, lightTop)).toBeGreaterThanOrEqual(3);
      expect(res.tickColor).toBe(res.topBorderColor);
      expect(res.topBorderColor).not.toBe(res.bottomBorderColor);
    });

    it("composites translucent topSurfaceColor over opaque containerColor and enforces 4.5:1 in High Contrast", () => {
      const dark = PALETTES.material_design_dark.c;
      const lightPri = PALETTES.material_design.c.pri;
      const res = resolveCyberpunkTacticalFrameColors({
        accentColor: lightPri,
        containerColor: dark.surf,
        fallbackSurface: dark.bg,
        topSurfaceColor: "rgba(255, 255, 255, 0.8)",
        highContrast: true,
      });

      expect(ratio(res.bottomBorderColor, dark.surf)).toBeGreaterThanOrEqual(
        4.5
      );
      expect(res.tickColor).toBe(res.topBorderColor);
      expect(res.topBorderColor).not.toBe(res.bottomBorderColor);
    });

    it("reuses bottom border color when topSurfaceColor is omitted", () => {
      const cyber = PALETTES.cyber_ice.c;
      const res = resolveCyberpunkTacticalFrameColors({
        accentColor: cyber.pri,
        containerColor: cyber.surf,
      });
      expect(res.topBorderColor).toBe(res.bottomBorderColor);
      expect(res.tickColor).toBe(res.bottomBorderColor);
    });

    it("clamps Cyberpunk overlay hairlines to >= 2px in High Contrast", () => {
      expect(HIGH_CONTRAST_STROKE_FLOOR_PX).toBe(2);
      expect(resolveHighContrastHairlineWidth(false, 1)).toBe(1);
      expect(resolveHighContrastHairlineWidth(false, 1.25)).toBe(1.25);
      expect(resolveHighContrastHairlineWidth(true, 1)).toBe(2);
      expect(resolveHighContrastHairlineWidth(true, 1.25)).toBe(2);
      expect(resolveHighContrastHairlineWidth(true, 1.5)).toBe(2);
      expect(resolveHighContrastHairlineWidth(true, 3)).toBe(3);
      expect(resolveHighContrastHairlineWidth(true, 0)).toBe(0);

      const V = PALETTES.cyber_ice.c;
      const normalChamfer = cardLooks(V, "10px").chamfer;
      const hcChamfer = cardLooks(V, "10px", { highContrast: true }).chamfer;
      expect(normalChamfer.borderTopWidth).toBe("1px");
      expect(hcChamfer.borderTopWidth).toBe("2px");
    });
  });

  describe("3. Brutalist borderless opt-out & opaque-fill guard", () => {
    it("requires explicit allowBorderlessInBrutalist opt-out when useDefaultBorder is false", () => {
      const unannounced = resolveBrutalistBorderPolicy({
        layoutId: "brutalist",
        useDefaultBorder: false,
        allowBorderlessInBrutalist: false,
      });
      expect(unannounced.renderBorder).toBe(true);
      expect(unannounced.requiresExplicitOptOut).toBe(true);

      const optedOut = resolveBrutalistBorderPolicy({
        layoutId: "brutalist",
        useDefaultBorder: false,
        allowBorderlessInBrutalist: true,
      });
      expect(optedOut.renderBorder).toBe(false);
      expect(optedOut.requiresExplicitOptOut).toBe(false);

      const nonBrutalist = resolveBrutalistBorderPolicy({
        layoutId: "terminal",
        useDefaultBorder: false,
      });
      expect(nonBrutalist.renderBorder).toBe(false);
      expect(nonBrutalist.requiresExplicitOptOut).toBe(false);
    });

    it("enforces Brutalist borderless opt-out inside SurfacePanel", () => {
      const tokens = computeThemeTokens({
        layout: "brutalist",
        palette: "paper",
      });
      const ctxVal = { ...tokens, layoutId: "brutalist" };

      const { container: forcedContainer } = render(
        <ThemeContext.Provider value={ctxVal}>
          <SurfacePanel useDefaultBorder={false}>Forced Border</SurfacePanel>
        </ThemeContext.Provider>
      );
      const forcedPanel = forcedContainer.querySelector(
        '[data-surface-panel="true"]'
      );
      expect(forcedPanel.style.borderTopWidth).toBe("1px");

      const { container: optOutContainer } = render(
        <ThemeContext.Provider value={ctxVal}>
          <SurfacePanel useDefaultBorder={false} allowBorderlessInBrutalist>
            Opted Out
          </SurfacePanel>
        </ThemeContext.Provider>
      );
      const optOutPanel = optOutContainer.querySelector(
        '[data-surface-panel="true"]'
      );
      expect(optOutPanel.style.borderTopStyle).toBe("none");
    });

    it("forces opaque containerColor in resolveTintedSurfaceColors for Brutalist and High Contrast", () => {
      const dark = PALETTES.material_design_dark.c;
      const normal = resolveTintedSurfaceColors({
        parentSurface: dark.surf,
        tintColor: dark.warn,
        blendFraction: 0.16,
        brutalist: false,
        highContrast: false,
      });
      expect(normal.isOpaque).toBe(false);
      expect(normal.containerColor).toMatch(/^rgba\(/);

      const brutalist = resolveTintedSurfaceColors({
        parentSurface: dark.surf,
        tintColor: dark.warn,
        blendFraction: 0.16,
        brutalist: true,
        highContrast: false,
      });
      expect(brutalist.isOpaque).toBe(true);
      expect(brutalist.containerColor).toBe(brutalist.effectiveBackground);
      expect(brutalist.containerColor).toMatch(/^#[0-9A-F]{6}$/);
      expect(
        ratio(brutalist.iconColor, brutalist.effectiveBackground)
      ).toBeGreaterThanOrEqual(3);

      const hc = resolveTintedSurfaceColors({
        parentSurface: dark.surf,
        tintColor: dark.warn,
        blendFraction: 0.16,
        brutalist: false,
        highContrast: true,
      });
      expect(hc.isOpaque).toBe(true);
      expect(hc.containerColor).toBe(hc.effectiveBackground);
      expect(
        ratio(hc.textColor, hc.effectiveBackground)
      ).toBeGreaterThanOrEqual(7);
    });

    it("renders BlockedTypeBadge in MuteList via SurfacePanel with opaque fill in Brutalist layout", () => {
      const tokens = computeThemeTokens({
        layout: "brutalist",
        palette: "paper",
      });
      const ctxVal = { ...tokens, layoutId: "brutalist" };

      const { container } = render(
        <AppProvider>
          <ThemeContext.Provider value={ctxVal}>
            <MuteList />
          </ThemeContext.Provider>
        </AppProvider>
      );

      const badges = container.querySelectorAll(
        '[data-blocked-type-badge="true"]'
      );
      expect(badges.length).toBeGreaterThan(0);
      for (const badge of badges) {
        expect(badge).toHaveAttribute("data-surface-panel", "true");
        expect(badge).toHaveAttribute("data-brutalist-opaque", "true");
        expect(badge.style.background).not.toMatch(/rgba\(/);
      }
    });
  });

  describe("4. Centralized tonal border suppression", () => {
    it("suppresses flat solid borders on tonal/material3 in normal contrast unless allowOnTonal or highContrast", () => {
      expect(
        shouldSuppressTonalSurfaceBorder({
          cardKind: "tonal",
          highContrast: false,
          allowOnTonal: false,
        })
      ).toBe(true);

      expect(
        shouldSuppressTonalSurfaceBorder({
          layoutId: "material3",
          highContrast: false,
          allowOnTonal: false,
        })
      ).toBe(true);

      expect(
        shouldSuppressTonalSurfaceBorder({
          cardKind: "tonal",
          highContrast: false,
          allowOnTonal: true,
        })
      ).toBe(false);

      expect(
        shouldSuppressTonalSurfaceBorder({
          cardKind: "tonal",
          highContrast: true,
          allowOnTonal: false,
        })
      ).toBe(false);

      expect(
        shouldSuppressTonalSurfaceBorder({
          cardKind: "tonal",
          highContrast: false,
          allowOnTonal: false,
          isSolidBorder: false,
        })
      ).toBe(false);
    });

    it("resolves 0px width for suppressed tonal borders and >= 2px in High Contrast via resolveThemedBorderSpec", () => {
      const V = PALETTES.material_design.c;
      const LK = { card: "tonal", layoutId: "material3" };

      const suppressed = resolveThemedBorderSpec({ V, LK });
      expect(suppressed.suppressed).toBe(true);
      expect(suppressed.suppressedForTonal).toBe(true);
      expect(suppressed.widthPx).toBe(0);

      const optedIn = resolveThemedBorderSpec({ V, LK, allowOnTonal: true });
      expect(optedIn.suppressed).toBe(false);
      expect(optedIn.widthPx).toBe(1);

      const hc = resolveThemedBorderSpec({ V, LK, highContrast: true });
      expect(hc.suppressed).toBe(false);
      expect(hc.widthPx).toBe(2);

      const normalPanel = panelLook(V, LK, "14px");
      expect(normalPanel.border).toBe("none");

      const hcPanel = panelLook(V, LK, "14px", null, { highContrast: true });
      expect(hcPanel.borderTopWidth).toBe("2px");
    });
  });
});
