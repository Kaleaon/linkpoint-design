import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import "@testing-library/jest-dom";

import { PALETTES } from "../theme/palettes.js";
import { ratio, rgbToHex } from "../theme/color.js";
import {
  HIGH_CONTRAST_STROKE_FLOOR_PX,
  actionButtonStyle,
  cardLooks,
  floaterWindowChromeStyle,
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
import FloaterWindow from "../components/FloaterWindow.jsx";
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

    it("styles CYBERPUNK actionButtonStyle across default, primary, and danger variants with 6px asymmetric chamfers, 44px minHeight, and 2px HC floor", () => {
      const tokens = computeThemeTokens({
        layout: "cyberpunk",
        palette: "cyber_ice",
      });
      const defBtn = actionButtonStyle(
        tokens.V,
        tokens.t.font,
        {},
        tokens.LK.card,
        "cyberpunk"
      );
      const priBtn = actionButtonStyle(
        tokens.V,
        tokens.t.font,
        { primary: true },
        tokens.LK.card,
        "cyberpunk"
      );
      const dangerBtn = actionButtonStyle(
        tokens.V,
        tokens.t.font,
        { dim: true },
        tokens.LK.card,
        "cyberpunk"
      );
      const hcBtn = actionButtonStyle(
        tokens.V,
        tokens.t.font,
        {},
        tokens.LK.card,
        "cyberpunk",
        { highContrast: true }
      );

      const expectedChamfer =
        "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))";
      for (const btn of [defBtn, priBtn, dangerBtn, hcBtn]) {
        expect(btn.minHeight).toBe("44px");
        expect(btn.borderRadius).toBe("0px");
        expect(btn.clipPath).toBe(expectedChamfer);
        expect(btn.textTransform).toBe("uppercase");
        expect(btn.letterSpacing).toBe(".16em");
      }
      expect(defBtn.borderWidth).toBe("1px");
      expect(defBtn.borderColor).toBe(tokens.V.pri);
      expect(priBtn.borderColor).toBe(tokens.V.pri);
      expect(dangerBtn.borderColor).toBe(tokens.V.err);
      expect(hcBtn.borderWidth).toBe("2px");
    });

    it("wires resolveCyberpunkTacticalFrameColors and pointer-events-none SVG overlay into SurfacePanel with dual-zone WCAG contrast", () => {
      const tokens = computeThemeTokens({
        layout: "cyberpunk",
        palette: "cyber_ice",
      });
      const lightHeader = PALETTES.material_design.c.surf;
      const ctxVal = { ...tokens, layoutId: "cyberpunk" };

      const { container } = render(
        <ThemeContext.Provider value={ctxVal}>
          <SurfacePanel topSurfaceColor={lightHeader} highContrast={true}>
            <span>Tactical Telemetry</span>
          </SurfacePanel>
        </ThemeContext.Provider>
      );

      const panel = container.querySelector('[data-surface-panel="true"]');
      expect(panel).toHaveAttribute("data-chrome-profile", "CYBERPUNK");
      expect(panel.style.borderTopWidth).toBe("2px");

      const overlay = panel.querySelector(
        '[data-cyberpunk-tactical-frame="true"]'
      );
      expect(overlay).toBeInTheDocument();
      expect(overlay).toHaveAttribute("aria-hidden", "true");
      expect(overlay.style.pointerEvents).toBe("none");
      expect(overlay).toHaveAttribute("data-stroke-width", "2");
      expect(overlay).toHaveAttribute("data-cut-size", "8");

      const topColor = overlay.getAttribute("data-top-border-color");
      const bottomColor = overlay.getAttribute("data-bottom-border-color");
      expect(ratio(topColor, lightHeader)).toBeGreaterThanOrEqual(4.5);
      expect(
        ratio(bottomColor, tokens.V.surfaceContainer || tokens.V.surf)
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        overlay.querySelector('[data-cyberpunk-tick="top-right"]')
      ).toBeInTheDocument();
      expect(
        overlay.querySelector('[data-cyberpunk-tick="bottom-left"]')
      ).toBeInTheDocument();
    });

    it("resolves dual-zone WCAG contrast on Cyberpunk FloaterWindow for normal and High Contrast modes", () => {
      const tokens = computeThemeTokens({
        layout: "cyberpunk",
        palette: "cyber_ice",
        device: "desk",
      });
      const noopActions = {
        flFocus: () => {},
        flMove: () => {},
        flDrag: () => {},
        flResize: () => {},
        dispatchIntent: () => {},
      };

      for (const highContrast of [false, true]) {
        const minContrast = highContrast ? 4.5 : 3.0;
        const expectedStroke = highContrast ? "2" : "1";

        const chrome = floaterWindowChromeStyle(tokens.V, tokens.LK, {
          isActive: true,
          isShaded: false,
          layoutId: "cyberpunk",
          highContrast,
        });
        expect(chrome.border).toBe(`${expectedStroke}px solid ${tokens.V.pri}`);

        const { container, unmount } = render(
          <FloaterWindow
            floater={{ id: "Chat", title: "CHAT", icon: "message-square" }}
            rect={{ x: 12, y: 12, w: 360, h: 240 }}
            isActive={true}
            isTopZ={true}
            isShaded={false}
            zIndexOffset={1}
            rows={[{ a: "Telemetry", b: "OK" }]}
            titleBarHeight={26}
            isTitlebarChrome={false}
            isSweepDesk={false}
            layoutId="cyberpunk"
            highContrast={highContrast}
            V={tokens.V}
            t={tokens.t}
            LK={tokens.LK}
            ink={tokens.ink}
            actions={noopActions}
          />
        );

        const overlay = container.querySelector(
          '[data-cyberpunk-tactical-frame="true"]'
        );
        expect(overlay).toBeInTheDocument();
        expect(overlay).toHaveAttribute("aria-hidden", "true");
        expect(overlay.style.pointerEvents).toBe("none");
        expect(overlay).toHaveAttribute("data-stroke-width", expectedStroke);

        const topBorder = overlay.getAttribute("data-top-border-color");
        const bottomBorder = overlay.getAttribute("data-bottom-border-color");
        // Active titlebar background is V.pri, body surface is V.surf
        expect(ratio(topBorder, tokens.V.pri)).toBeGreaterThanOrEqual(
          minContrast
        );
        expect(ratio(bottomBorder, tokens.V.surf)).toBeGreaterThanOrEqual(
          minContrast
        );

        unmount();
      }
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
