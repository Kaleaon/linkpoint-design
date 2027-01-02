import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { useEffect, useRef } from "react";
import { fireEvent, render } from "@testing-library/react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { LAYOUTS, PRIMARY_LAYOUT_KEYS } from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import { computeThemeTokens } from "../theme/computeTheme.js";
import { ratio } from "../theme/color.js";
import {
  actionButtonStyle,
  panelLook,
  resolveChromeProfile,
} from "../theme/look.js";
import DeviceFrame from "../components/DeviceFrame.jsx";
import Header from "../components/Header.jsx";
import { PIVOT_SECTIONS } from "../components/PivotHeader.jsx";
import RailNav from "../components/RailNav.jsx";
import { ShellContext } from "../context/ShellContext.jsx";

import Cache from "../screens/Cache.jsx";
import Chat from "../screens/Chat.jsx";
import Diagnostics from "../screens/Diagnostics.jsx";
import Friends from "../screens/Friends.jsx";
import GridConsole from "../screens/GridConsole.jsx";
import Groups from "../screens/Groups.jsx";
import Inventory from "../screens/Inventory.jsx";
import Login from "../screens/Login.jsx";
import MapScreen from "../screens/Map.jsx";
import MuteList from "../screens/MuteList.jsx";
import Notices from "../screens/Notices.jsx";
import Objects from "../screens/Objects.jsx";
import OfflineGrid from "../screens/OfflineGrid.jsx";
import Outfits from "../screens/Outfits.jsx";
import Parcel from "../screens/Parcel.jsx";
import Profile from "../screens/Profile.jsx";
import Radar from "../screens/Radar.jsx";
import Search from "../screens/Search.jsx";
import Settings from "../screens/Settings.jsx";
import Teleport from "../screens/Teleport.jsx";
import Transactions from "../screens/Transactions.jsx";
import World3D from "../screens/World3D.jsx";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENS_DIR = path.resolve(__dirname, "../screens");
const SCREEN_BODY_PATH = path.resolve(
  __dirname,
  "../components/ScreenBody.jsx"
);

function LayoutSetter({ layoutId, children }) {
  const { actions } = useApp();
  useEffect(() => {
    actions.setLayout(layoutId);
  }, [layoutId, actions]);
  return children;
}

function renderWithLayout(layoutId, ui) {
  return render(
    <AppProvider>
      <LayoutSetter layoutId={layoutId}>
        <ThemeProvider>{ui}</ThemeProvider>
      </LayoutSetter>
    </AppProvider>
  );
}

describe("Shared layout surface primitives contract", () => {
  describe("panelLook unit contract across layout card kinds", () => {
    const getTokens = (layoutId) => {
      const L = LAYOUTS[layoutId];
      const P = PALETTES[L.defaultPalette] || PALETTES.linkpoint;
      return computeThemeTokens({
        layout: layoutId,
        palette: L.defaultPalette,
        device: "phone",
        customPalettes: {},
        L,
        P,
      });
    };

    it("applies 2px directional retro bevels and 0px radius on retro_os", () => {
      const tokens = getTokens("retro_os");
      expect(tokens.layoutId).toBe("retro_os");
      expect(tokens.V.layoutId).toBe("retro_os");
      const s = panelLook(
        tokens.V,
        tokens.LK,
        tokens.pad,
        undefined,
        tokens.layoutId
      );
      expect(s.borderRadius).toBe("0px");
      expect(s.borderTopWidth).toBe("2px");
      expect(s.borderLeftWidth).toBe("2px");
      expect(s.borderRightWidth).toBe("2px");
      expect(s.borderBottomWidth).toBe("2px");
      expect(s.borderTopColor).not.toBe(s.borderBottomColor);
    });

    it("applies chamfered clip-path on cyberpunk", () => {
      const tokens = getTokens("cyberpunk");
      const s = panelLook(
        tokens.V,
        tokens.LK,
        tokens.pad,
        undefined,
        tokens.layoutId
      );
      expect(s.clipPath).toContain("polygon(");
      expect(s.borderRadius).toBe("0px");
    });

    it("applies flat left-accent tiles on metro", () => {
      const tokens = getTokens("metro");
      const s = panelLook(
        tokens.V,
        tokens.LK,
        tokens.pad,
        undefined,
        tokens.layoutId
      );
      expect(s.borderLeftWidth).toBe("4px");
      expect(s.borderTopStyle).toBe("none");
      expect(s.borderRadius).toBe("0px");
    });

    it("applies left accent cap on lcars", () => {
      const tokens = getTokens("lcars");
      const s = panelLook(
        tokens.V,
        tokens.LK,
        tokens.pad,
        undefined,
        tokens.layoutId
      );
      expect(s.borderLeftWidth).toBe("10px");
      expect(s.borderLeftStyle).toBe("solid");
    });

    it("applies hairline top rule on swiss", () => {
      const tokens = getTokens("swiss");
      const s = panelLook(
        tokens.V,
        tokens.LK,
        tokens.pad,
        undefined,
        tokens.layoutId
      );
      expect(s.borderTopWidth).toBe("1px");
      expect(s.borderTopStyle).toBe("solid");
      expect(s.borderBottomStyle).toBe("none");
      expect(s.borderRadius).toBe("0px");
    });

    it("applies tonal borderless surface on material3", () => {
      const tokens = getTokens("material3");
      const s = panelLook(
        tokens.V,
        tokens.LK,
        tokens.pad,
        undefined,
        tokens.layoutId
      );
      expect(s.border).toBe("none");
    });

    it("applies quiet editorial bottom rule on press", () => {
      const tokens = getTokens("press");
      const s = panelLook(
        tokens.V,
        tokens.LK,
        tokens.pad,
        undefined,
        tokens.layoutId
      );
      expect(s.borderBottomWidth).toBe("1px");
      expect(s.borderBottomStyle).toBe("solid");
      expect(s.borderTopStyle).toBe("none");
      expect(s.borderRadius).toBe("0px");
    });

    it("emits backgroundColor longhand across all 21 canonical layouts and preserves backgroundImage gradients on frutiger_aero and skeuomorph", () => {
      expect(PRIMARY_LAYOUT_KEYS.length).toBe(21);
      for (const layoutId of PRIMARY_LAYOUT_KEYS) {
        const tokens = getTokens(layoutId);
        const s = panelLook(
          tokens.V,
          tokens.LK,
          tokens.pad,
          undefined,
          tokens.layoutId
        );
        expect(
          s.background,
          `${layoutId} should emit backgroundColor longhand instead of background shorthand`
        ).toBeUndefined();
        expect(
          s.backgroundColor,
          `${layoutId} should define backgroundColor`
        ).toBeTruthy();

        for (const tone of [
          "default",
          "recessed",
          "elevated",
          "primary",
          "ghost",
        ]) {
          const toned = panelLook(
            tokens.V,
            tokens.LK,
            tokens.pad,
            undefined,
            tokens.layoutId,
            { tone }
          );
          if (layoutId === "frutiger_aero" || layoutId === "skeuomorph") {
            expect(
              toned.backgroundImage,
              `${layoutId} tone=${tone} must retain linear-gradient backgroundImage`
            ).toContain("linear-gradient(");
          }
          if (layoutId === "retro_os") {
            expect(toned.borderTopWidth).toBe("2px");
            expect(toned.borderBottomWidth).toBe("2px");
            expect(toned.borderTopColor).not.toBe(toned.borderBottomColor);
            expect(toned.borderRadius).toBe("0px");
          }
        }
      }
    });

    it("keeps transparent backgrounds on rule and quiet layouts unless elevation=floating or tone=primary", () => {
      for (const layoutId of ["swiss", "art_deco", "press"]) {
        const tokens = getTokens(layoutId);
        for (const tone of ["default", "recessed", "elevated", "ghost"]) {
          const s = panelLook(
            tokens.V,
            tokens.LK,
            tokens.pad,
            undefined,
            tokens.layoutId,
            { tone }
          );
          expect(
            s.backgroundColor,
            `${layoutId} tone=${tone} must stay transparent`
          ).toBe("transparent");
        }

        const primaryPanel = panelLook(
          tokens.V,
          tokens.LK,
          tokens.pad,
          undefined,
          tokens.layoutId,
          { tone: "primary" }
        );
        expect(primaryPanel.backgroundColor).toBe(tokens.V.priC);
        expect(primaryPanel.color).toBe(tokens.V.onpriC);

        const floatingPanel = panelLook(
          tokens.V,
          tokens.LK,
          tokens.pad,
          undefined,
          tokens.layoutId,
          { elevation: "floating" }
        );
        expect(floatingPanel.backgroundColor).not.toBe("transparent");
      }
    });

    it("respects shadowPolicy on elevation=floating and composes with cardAccentStyle inset bars", () => {
      for (const layoutId of PRIMARY_LAYOUT_KEYS) {
        const tokens = getTokens(layoutId);
        const floating = panelLook(
          tokens.V,
          tokens.LK,
          tokens.pad,
          tokens.V.pri,
          tokens.layoutId,
          { elevation: "floating" }
        );

        if (tokens.LK.shadowPolicy === "none") {
          expect(
            floating.boxShadow,
            `${layoutId} has shadowPolicy=none and must remain shadow-free`
          ).toBeUndefined();
        } else {
          expect(
            floating.boxShadow,
            `${layoutId} with elevation=floating should emit boxShadow`
          ).toBeTruthy();
        }

        if (
          layoutId === "frutiger_aero" ||
          layoutId === "skeuomorph" ||
          layoutId === "modern_glass"
        ) {
          expect(floating.boxShadow).toContain(`inset 4px 0 0 ${tokens.V.pri}`);
        }
      }
    });

    it("applies shape=sheet corner flattening only on rounded layouts while preserving sharp 0px and lcars cap geometry", () => {
      const sharpLayouts = [
        "retro_os",
        "brutalist",
        "metro",
        "swiss",
        "art_deco",
        "press",
        "cyberpunk",
      ];
      for (const layoutId of sharpLayouts) {
        const tokens = getTokens(layoutId);
        const s = panelLook(
          tokens.V,
          tokens.LK,
          tokens.pad,
          undefined,
          tokens.layoutId,
          { shape: "sheet" }
        );
        expect(s.borderRadius, `${layoutId} shape=sheet must remain 0px`).toBe(
          "0px"
        );
      }

      const lcarsTokens = getTokens("lcars");
      const lcarsBase = panelLook(
        lcarsTokens.V,
        lcarsTokens.LK,
        lcarsTokens.pad,
        undefined,
        "lcars"
      );
      const lcarsSheet = panelLook(
        lcarsTokens.V,
        lcarsTokens.LK,
        lcarsTokens.pad,
        undefined,
        "lcars",
        { shape: "sheet" }
      );
      expect(lcarsSheet.borderRadius).toBe(lcarsBase.borderRadius);

      for (const roundedId of [
        "terminal",
        "modern_glass",
        "frutiger_aero",
        "material3",
        "skeuomorph",
      ]) {
        const tokens = getTokens(roundedId);
        const s = panelLook(
          tokens.V,
          tokens.LK,
          tokens.pad,
          undefined,
          roundedId,
          { shape: "sheet" }
        );
        expect(s.borderRadius).toBe(`${tokens.V.rl} ${tokens.V.rl} 0 0`);
      }
    });

    it("updates only active border sides for borderStyle=dashed while preserving single-side structure and retro_os bevels", () => {
      for (const [layoutId, activeSide] of [
        ["swiss", "Top"],
        ["art_deco", "Top"],
        ["press", "Bottom"],
        ["lcars", "Left"],
        ["metro", "Left"],
      ]) {
        const tokens = getTokens(layoutId);
        const s = panelLook(
          tokens.V,
          tokens.LK,
          tokens.pad,
          undefined,
          layoutId,
          { borderStyle: "dashed" }
        );
        for (const side of ["Top", "Right", "Bottom", "Left"]) {
          expect(
            s[`border${side}Style`],
            `${layoutId} ${side} border style`
          ).toBe(side === activeSide ? "dashed" : "none");
        }
      }

      const retroTokens = getTokens("retro_os");
      const retroDashed = panelLook(
        retroTokens.V,
        retroTokens.LK,
        retroTokens.pad,
        undefined,
        "retro_os",
        { borderStyle: "dashed" }
      );
      expect(retroDashed.borderTopStyle).toBe("dashed");
      expect(retroDashed.borderBottomStyle).toBe("dashed");
      expect(retroDashed.borderTopColor).not.toBe(
        retroDashed.borderBottomColor
      );

      const m3Tokens = getTokens("material3");
      const m3Dashed = panelLook(
        m3Tokens.V,
        m3Tokens.LK,
        m3Tokens.pad,
        undefined,
        "material3",
        { borderStyle: "dashed" }
      );
      expect(m3Dashed.border).toBe("none");
      expect(m3Dashed.outline).toContain("dashed");
    });

    it("maintains >= 4.5:1 contrast for tone=primary (V.priC + V.onpriC) across all palettes", () => {
      for (const paletteKey of Object.keys(PALETTES)) {
        const tokens = computeThemeTokens({
          layout: "modern_glass",
          palette: paletteKey,
          device: "phone",
          customPalettes: {},
        });
        const s = panelLook(
          tokens.V,
          tokens.LK,
          tokens.pad,
          tokens.V.pri,
          "modern_glass",
          { tone: "primary" }
        );
        expect(s.backgroundColor).toBe(tokens.V.priC);
        expect(s.color).toBe(tokens.V.onpriC);
        expect(ratio(s.color, s.backgroundColor)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it("produces distinct panelLook chrome for all 7 promoted layouts without falling back to modern_glass, retro_os, cyberpunk, or generic box", () => {
      const glassTokens = getTokens("modern_glass");
      const glassPanel = panelLook(
        glassTokens.V,
        glassTokens.LK,
        glassTokens.pad,
        undefined,
        "modern_glass"
      );
      const retroTokens = getTokens("retro_os");
      const retroPanel = panelLook(
        retroTokens.V,
        retroTokens.LK,
        retroTokens.pad,
        undefined,
        "retro_os"
      );
      const terminalTokens = getTokens("terminal");
      const terminalPanel = panelLook(
        terminalTokens.V,
        terminalTokens.LK,
        terminalTokens.pad,
        undefined,
        "terminal"
      );
      const cyberTokens = getTokens("cyberpunk");
      const cyberPanel = panelLook(
        cyberTokens.V,
        cyberTokens.LK,
        cyberTokens.pad,
        undefined,
        "cyberpunk"
      );

      const polished = getTokens("polished");
      const polishedPanel = panelLook(
        polished.V,
        polished.LK,
        polished.pad,
        undefined,
        "polished"
      );
      expect(resolveChromeProfile("polished", polished.LK, polished.V)).toBe(
        "BOTTOM_DOCK"
      );
      expect(polishedPanel).not.toEqual(glassPanel);
      expect(polishedPanel.backdropFilter).toContain("blur(10px)");

      const orbital = getTokens("orbital");
      const orbitalPanel = panelLook(
        orbital.V,
        orbital.LK,
        orbital.pad,
        undefined,
        "orbital"
      );
      expect(resolveChromeProfile("orbital", orbital.LK, orbital.V)).toBe(
        "ORBITAL_HUD"
      );
      expect(orbitalPanel).not.toEqual(glassPanel);
      expect(orbitalPanel).not.toEqual(polishedPanel);
      expect(orbitalPanel.backdropFilter).toContain("blur(14px)");

      const macAqua = getTokens("mac_aqua");
      const macAquaPanel = panelLook(
        macAqua.V,
        macAqua.LK,
        macAqua.pad,
        undefined,
        "mac_aqua"
      );
      expect(resolveChromeProfile("mac_aqua", macAqua.LK, macAqua.V)).toBe(
        "MAC_AQUA"
      );
      expect(macAquaPanel.backgroundImage).toContain(
        "repeating-linear-gradient"
      );
      expect(macAquaPanel.backdropFilter).toBeUndefined();

      const pspXmb = getTokens("psp_xmb");
      const pspXmbPanel = panelLook(
        pspXmb.V,
        pspXmb.LK,
        pspXmb.pad,
        undefined,
        "psp_xmb"
      );
      expect(resolveChromeProfile("psp_xmb", pspXmb.LK, pspXmb.V)).toBe(
        "PSP_XMB"
      );
      expect(pspXmbPanel.backdropFilter).toContain("blur(12px)");
      expect(pspXmbPanel.backgroundImage).toContain("135deg");

      const winamp = getTokens("winamp");
      const winampPanel = panelLook(
        winamp.V,
        winamp.LK,
        winamp.pad,
        undefined,
        "winamp"
      );
      expect(resolveChromeProfile("winamp", winamp.LK, winamp.V)).toBe(
        "WINAMP_CLASSIC"
      );
      expect(winampPanel.borderRadius).toBe(winamp.V.rp);
      expect(winampPanel.borderRadius).toBe("1px");
      expect(winampPanel).not.toEqual(retroPanel);
      expect(winampPanel.boxShadow).toContain("inset 0 2px 4px");

      const winampAction = actionButtonStyle(
        winamp.V,
        winamp.LK,
        winamp.t.font,
        { primary: true, layoutId: "winamp" }
      );
      expect(winampAction.borderRadius).toBe("0px");

      const winampActionFallback = actionButtonStyle(
        { ...winamp.V, rControl: undefined },
        winamp.LK,
        winamp.t.font,
        { primary: false, layoutId: "winamp" }
      );
      expect(winampActionFallback.borderRadius).toBe("0px");

      const compact = getTokens("compact");
      const compactPanel = panelLook(
        compact.V,
        compact.LK,
        compact.pad,
        undefined,
        "compact"
      );
      expect(resolveChromeProfile("compact", compact.LK, compact.V)).toBe(
        "COMPACT_DOCK"
      );
      expect(compactPanel).not.toEqual(terminalPanel);
      expect(compactPanel.boxShadow).toContain("inset 2px 0 0");

      const stargate = getTokens("stargate");
      const stargatePanel = panelLook(
        stargate.V,
        stargate.LK,
        stargate.pad,
        undefined,
        "stargate"
      );
      expect(resolveChromeProfile("stargate", stargate.LK, stargate.V)).toBe(
        "STARGATE_COMMAND"
      );
      expect(stargatePanel.clipPath).toContain("polygon(10px 0");
      expect(stargatePanel).not.toEqual(cyberPanel);
    });
  });

  describe("Dedicated React branches for all 7 promoted layouts", () => {
    function DeviceAndLayoutSetter({ layoutId, device = "and", children }) {
      const { actions } = useApp();
      useEffect(() => {
        actions.setDevice(device);
        actions.setLayout(layoutId);
        actions.setScreen("Chat");
      }, [layoutId, device, actions]);
      return children;
    }

    function renderShellForLayout(layoutId, ui, device = "and") {
      return render(
        <AppProvider>
          <DeviceAndLayoutSetter layoutId={layoutId} device={device}>
            <ThemeProvider>
              <ShellContext.Provider value={{ openThemeStudio: () => {} }}>
                {ui}
              </ShellContext.Provider>
            </ThemeProvider>
          </DeviceAndLayoutSetter>
        </AppProvider>
      );
    }

    it("routes stargate into dedicated StargateCommandFrame with single telemetry header instead of LCARS ConsoleFrame", () => {
      const { container } = renderShellForLayout("stargate", <DeviceFrame />);
      expect(
        container.querySelector('[data-testid="stargate-command-frame"]')
      ).toBeTruthy();
      expect(
        container.querySelector('[data-testid="stargate-telemetry-header"]')
      ).toBeTruthy();
      expect(
        container.querySelector('[data-testid="stargate-chevron-strip"]')
      ).toBeTruthy();
      expect(
        container.querySelector('[data-testid="stargate-chevron-header"]')
      ).toBeNull();
      expect(
        container.querySelector('[aria-label="Console Navigation"]')
      ).toBeNull();
      expect(container.textContent).not.toContain("4471-00");
    });

    it("routes psp_xmb into dedicated XmbNav and XmbHeader without Metro TileNav or Segoe UI", () => {
      const { container } = renderShellForLayout("psp_xmb", <DeviceFrame />);
      const xmbNav = container.querySelector('[data-testid="psp-xmb-nav"]');
      const xmbHeader = container.querySelector(
        '[data-testid="psp-xmb-header"]'
      );
      expect(xmbNav).toBeTruthy();
      expect(xmbHeader).toBeTruthy();
      expect(
        container.querySelector('[aria-label="Tile Navigation"]')
      ).toBeNull();
      expect(xmbHeader.style.fontFamily).not.toContain("Segoe UI");
      expect(xmbNav.style.fontFamily).not.toContain("Segoe UI");
    });

    it("renders XmbHeader with Heading, NavList semantics, and roving keyboard focus", () => {
      function XmbHarness({ initialScreen = "Chat" }) {
        const { actions } = useApp();
        const initializedRef = useRef(false);
        useEffect(() => {
          if (initializedRef.current) return;
          initializedRef.current = true;
          actions.setDevice("and");
          actions.setLayout("psp_xmb");
          actions.setScreen(initialScreen);
        }, [actions, initialScreen]);
        return <Header />;
      }

      const { container } = render(
        <AppProvider>
          <ThemeProvider>
            <ShellContext.Provider value={{ openThemeStudio: () => {} }}>
              <XmbHarness initialScreen="Chat" />
            </ShellContext.Provider>
          </ThemeProvider>
        </AppProvider>
      );

      const xmbHeader = container.querySelector(
        '[data-testid="psp-xmb-header"]'
      );
      expect(xmbHeader).toBeTruthy();

      const heading = xmbHeader.querySelector("h1");
      expect(heading).toBeTruthy();
      expect(heading.textContent).toBe("LINKPOINT · XMB");

      expect(xmbHeader.querySelector('[role="tablist"]')).toBeNull();
      expect(xmbHeader.querySelector('[role="tab"]')).toBeNull();

      const nav = xmbHeader.querySelector('nav[aria-label="XMB Categories"]');
      expect(nav).toBeTruthy();

      const buttons = Array.from(nav.querySelectorAll("button"));
      expect(buttons).toHaveLength(PIVOT_SECTIONS.slice(0, 5).length);

      const initialIdx = buttons.findIndex(
        (btn) => btn.getAttribute("aria-current") === "page"
      );
      expect(initialIdx).toBeGreaterThanOrEqual(0);
      buttons.forEach((btn, idx) => {
        expect(btn.tabIndex).toBe(idx === initialIdx ? 0 : -1);
      });

      buttons[initialIdx].focus();
      expect(document.activeElement).toBe(buttons[initialIdx]);

      const nextIdx = (initialIdx + 1) % buttons.length;
      fireEvent.keyDown(buttons[initialIdx], { key: "ArrowRight" });
      expect(document.activeElement).toBe(buttons[nextIdx]);
      expect(buttons[nextIdx].getAttribute("aria-current")).toBe("page");
      expect(buttons[nextIdx].tabIndex).toBe(0);
      expect(buttons[initialIdx].tabIndex).toBe(-1);

      fireEvent.keyDown(buttons[nextIdx], { key: "ArrowLeft" });
      expect(document.activeElement).toBe(buttons[initialIdx]);
      expect(buttons[initialIdx].getAttribute("aria-current")).toBe("page");
      expect(buttons[initialIdx].tabIndex).toBe(0);

      fireEvent.keyDown(buttons[initialIdx], { key: "End" });
      expect(document.activeElement).toBe(buttons[buttons.length - 1]);
      expect(buttons[buttons.length - 1].getAttribute("aria-current")).toBe(
        "page"
      );
      expect(buttons[buttons.length - 1].tabIndex).toBe(0);

      fireEvent.keyDown(buttons[buttons.length - 1], { key: "Home" });
      expect(document.activeElement).toBe(buttons[0]);
      expect(buttons[0].getAttribute("aria-current")).toBe("page");
      expect(buttons[0].tabIndex).toBe(0);
    });

    it("keeps first XmbHeader button tabbable with no aria-current on non-pivot screens", () => {
      function NonPivotXmbHarness() {
        const { actions } = useApp();
        const initializedRef = useRef(false);
        useEffect(() => {
          if (initializedRef.current) return;
          initializedRef.current = true;
          actions.setDevice("and");
          actions.setLayout("psp_xmb");
          actions.setScreen("More");
        }, [actions]);
        return <Header />;
      }

      const { container } = render(
        <AppProvider>
          <ThemeProvider>
            <ShellContext.Provider value={{ openThemeStudio: () => {} }}>
              <NonPivotXmbHarness />
            </ShellContext.Provider>
          </ThemeProvider>
        </AppProvider>
      );

      const nav = container.querySelector('nav[aria-label="XMB Categories"]');
      expect(nav).toBeTruthy();

      const buttons = Array.from(nav.querySelectorAll("button"));
      expect(buttons).toHaveLength(PIVOT_SECTIONS.slice(0, 5).length);
      buttons.forEach((btn, idx) => {
        expect(btn.getAttribute("aria-current")).toBeNull();
        expect(btn.tabIndex).toBe(idx === 0 ? 0 : -1);
      });

      buttons[0].focus();
      fireEvent.keyDown(buttons[0], { key: "ArrowRight" });
      expect(document.activeElement).toBe(buttons[1]);
      expect(buttons[1].getAttribute("aria-current")).toBe("page");
      expect(buttons[1].tabIndex).toBe(0);
      expect(buttons[0].tabIndex).toBe(-1);
    });

    it("renders ultra-slim 68px compact rail for compact vs 104px standard rail for art_deco", () => {
      const compactRes = renderShellForLayout("compact", <RailNav />, "tab");
      const compactNav = compactRes.container.querySelector(
        '[aria-label="Rail Navigation"]'
      );
      expect(compactNav).toBeTruthy();
      expect(compactNav.getAttribute("data-rail-mode")).toBe("compact");
      expect(compactNav.style.width).toBe("68px");
      compactRes.unmount();

      const artDecoRes = renderShellForLayout("art_deco", <RailNav />, "tab");
      const artDecoNav = artDecoRes.container.querySelector(
        '[aria-label="Rail Navigation"]'
      );
      expect(artDecoNav).toBeTruthy();
      expect(artDecoNav.getAttribute("data-rail-mode")).toBe("standard");
      expect(artDecoNav.style.width).toBe("104px");
      artDecoRes.unmount();
    });

    it("renders distinct layout-aware Header profiles for all 7 promoted layouts", () => {
      const expected = [
        ["polished", "BOTTOM_DOCK"],
        ["orbital", "ORBITAL_HUD"],
        ["compact", "COMPACT_DOCK"],
        ["stargate", "STARGATE_COMMAND"],
        ["winamp", "WINAMP_CLASSIC"],
        ["psp_xmb", "PSP_XMB"],
        ["mac_aqua", "MAC_AQUA"],
      ];
      for (const [layoutId, profile] of expected) {
        const { container, unmount } = renderShellForLayout(
          layoutId,
          <Header />,
          layoutId === "stargate" ? "flip" : "and"
        );
        const headerEl = container.querySelector(
          `[data-header-profile="${profile}"]`
        );
        expect(
          headerEl,
          `${layoutId} should render header with data-header-profile=${profile}`
        ).toBeTruthy();
        if (layoutId === "winamp") {
          const ledReadout = Array.from(headerEl.querySelectorAll("div")).find(
            (el) => el.style.boxShadow.includes("inset 0 1px 3px")
          );
          expect(ledReadout).toBeTruthy();
          expect(ledReadout.style.borderRadius).toBe("0px");
        }
        unmount();
      }
    });
  });

  describe("Live screens under retro_os", () => {
    const RETRO_SCREENS = [
      ["Settings", Settings],
      ["Friends", Friends],
      ["Groups", Groups],
      ["Notices", Notices],
      ["Cache", Cache],
      ["Profile", Profile],
      ["Transactions", Transactions],
      ["OfflineGrid", OfflineGrid],
      ["Outfits", Outfits],
    ];

    it.each(RETRO_SCREENS)(
      "%s renders raised 2px bevel SurfacePanels and retro-bevel-btn ActionButtons",
      (_name, ScreenComponent) => {
        const { container } = renderWithLayout("retro_os", <ScreenComponent />);
        const panels = container.querySelectorAll(
          '[data-surface-panel="true"]'
        );
        expect(panels.length).toBeGreaterThan(0);
        const firstPanel = panels[0];
        expect(firstPanel.style.borderRadius).toBe("0px");
        expect(firstPanel.style.borderTopWidth).toBe("2px");
        expect(firstPanel.style.borderBottomWidth).toBe("2px");

        const buttons = container.querySelectorAll(
          '[data-action-button="true"]'
        );
        expect(buttons.length).toBeGreaterThan(0);
        buttons.forEach((btn) => {
          expect(btn.classList.contains("retro-bevel-btn")).toBe(true);
        });
      }
    );
  });

  describe("Live screens under press (reading measure vs fullBleed spatial canvases)", () => {
    const READING_SCREENS = [
      ["Settings", Settings],
      ["Friends", Friends],
      ["Groups", Groups],
      ["Notices", Notices],
      ["Cache", Cache],
      ["Diagnostics", Diagnostics],
      ["MuteList", MuteList],
      ["OfflineGrid", OfflineGrid],
      ["Outfits", Outfits],
      ["Parcel", Parcel],
      ["Profile", Profile],
      ["Radar", Radar],
      ["Search", Search],
      ["Teleport", Teleport],
      ["Transactions", Transactions],
      ["Objects", Objects],
      ["GridConsole", GridConsole],
      ["Chat", Chat],
      ["Inventory", Inventory],
      ["Login", Login],
    ];

    it.each(READING_SCREENS)(
      "%s applies press 58ch reading measure on ScreenContainer",
      (_name, ScreenComponent) => {
        const { container } = renderWithLayout("press", <ScreenComponent />);
        const sc = container.querySelector('[data-screen-container="true"]');
        expect(sc).not.toBeNull();
        expect(sc.getAttribute("data-full-bleed")).toBe("false");
        expect(sc.style.maxWidth).toBe("58ch");
      }
    );

    it("World3D stays fullBleed under press (no 58ch maxWidth constraint)", () => {
      const { container } = renderWithLayout("press", <World3D />);
      const sc = container.querySelector('[data-screen-container="true"]');
      expect(sc).not.toBeNull();
      expect(sc.getAttribute("data-full-bleed")).toBe("true");
      expect(sc.style.maxWidth).toBe("none");
    });

    it("Map stays fullBleed under press (no 58ch maxWidth constraint)", () => {
      const { container } = renderWithLayout("press", <MapScreen />);
      const sc = container.querySelector('[data-screen-container="true"]');
      expect(sc).not.toBeNull();
      expect(sc.getAttribute("data-full-bleed")).toBe("true");
      expect(sc.style.maxWidth).toBe("none");
    });
  });

  describe("Live screens across metro, lcars, cyberpunk, material3, and swiss", () => {
    it("Friends reflects metro flat cards and tile gap", () => {
      const { container } = renderWithLayout("metro", <Friends />);
      const sc = container.querySelector('[data-screen-container="true"]');
      expect(sc.style.gap).toBe(LAYOUTS.metro.look.gap);
      const panel = container.querySelector('[data-surface-panel="true"]');
      expect(panel.getAttribute("data-card-look")).toBe("flat");
      expect(panel.style.borderRadius).toBe("0px");
    });

    it("Notices reflects lcars cap cards and gap", () => {
      const { container } = renderWithLayout("lcars", <Notices />);
      const sc = container.querySelector('[data-screen-container="true"]');
      expect(sc.style.gap).toBe(LAYOUTS.lcars.look.gap);
      const panel = container.querySelector('[data-surface-panel="true"]');
      expect(panel.getAttribute("data-card-look")).toBe("cap");
      expect(panel.style.borderLeftWidth).toBe("10px");
    });

    it("Groups reflects cyberpunk chamfered clip-path cards", () => {
      const { container } = renderWithLayout("cyberpunk", <Groups />);
      const panel = container.querySelector('[data-surface-panel="true"]');
      expect(panel.getAttribute("data-card-look")).toBe("chamfer");
      expect(panel.style.clipPath).toContain("polygon(");
    });

    it("Settings reflects material3 tonal cards and gap", () => {
      const { container } = renderWithLayout("material3", <Settings />);
      const sc = container.querySelector('[data-screen-container="true"]');
      expect(sc.style.gap).toBe(LAYOUTS.material3.look.gap);
      const panel = container.querySelector('[data-surface-panel="true"]');
      expect(panel.getAttribute("data-card-look")).toBe("tonal");
    });

    it("Cache reflects swiss hairline rule cards and 0px gap", () => {
      const { container } = renderWithLayout("swiss", <Cache />);
      const sc = container.querySelector('[data-screen-container="true"]');
      expect(sc.style.gap).toBe(LAYOUTS.swiss.look.gap);
      const panel = container.querySelector('[data-surface-panel="true"]');
      expect(panel.getAttribute("data-card-look")).toBe("rule");
      expect(panel.style.borderTopWidth).toBe("1px");
    });
  });

  describe("Static source audit for all 36 live screens (23 core + 13 extended cross-platform) and ScreenBody", () => {
    const liveScreens = fs
      .readdirSync(SCREENS_DIR)
      .filter((f) => f.endsWith(".jsx") && !f.endsWith(".test.jsx"))
      .sort();

    it("covers all 36 live screens with ScreenContainer, SurfacePanel, and ActionButton and zero local actBtn helpers", () => {
      expect(liveScreens.length).toBe(36);
      for (const file of liveScreens) {
        const src = fs.readFileSync(path.join(SCREENS_DIR, file), "utf8");
        expect(src, `${file} should use ScreenContainer`).toContain(
          "ScreenContainer"
        );
        expect(src, `${file} should use SurfacePanel`).toContain(
          "SurfacePanel"
        );
        expect(src, `${file} should use ActionButton`).toContain(
          "ActionButton"
        );
        expect(src, `${file} must not define local actBtn`).not.toMatch(
          /\bconst actBtn\b/
        );
      }
    });

    it("removes dead CARD_SCREENS branch from ScreenBody.jsx", () => {
      const src = fs.readFileSync(SCREEN_BODY_PATH, "utf8");
      expect(src).not.toContain("CARD_SCREENS");
    });

    it("enforces zero raw <button>, <input>, or <select> tags across all 23 live screens", () => {
      const rawControlRe = /<(button|input|select)(?=[\s>/])/g;
      for (const file of liveScreens) {
        const src = fs.readFileSync(path.join(SCREENS_DIR, file), "utf8");
        const matches = [...src.matchAll(rawControlRe)].map((m) => m[0]);
        expect(
          matches,
          `${file} must use shared primitives instead of raw HTML controls`
        ).toEqual([]);
      }
    });

    it("enforces zero hardcoded non-zero borderRadius pixel literals across all 23 live screens", () => {
      const hardcodedRadiusRe =
        /borderRadius\s*:\s*["']\s*[1-9]\d*(?:\.\d+)?px\b/g;
      for (const file of liveScreens) {
        const src = fs.readFileSync(path.join(SCREENS_DIR, file), "utf8");
        const matches = [...src.matchAll(hardcodedRadiusRe)].map((m) => m[0]);
        expect(
          matches,
          `${file} must use V.rs / V.rl / V.rp tokens instead of hardcoded non-zero px borderRadius`
        ).toEqual([]);
      }
    });

    it("enforces tokenized spacing (no hardcoded inline gap/padding px literals) across all 23 live screens", () => {
      const hardcodedGapRe = /\bgap\s*:\s*["']\s*(?!var\()\d+(?:\.\d+)?px\b/g;
      const hardcodedPaddingRe =
        /\bpadding\s*:\s*["']\s*(?!var\()\d+(?:\.\d+)?px\b/g;
      for (const file of liveScreens) {
        const src = fs.readFileSync(path.join(SCREENS_DIR, file), "utf8");
        const gapMatches = [...src.matchAll(hardcodedGapRe)].map((m) => m[0]);
        const padMatches = [...src.matchAll(hardcodedPaddingRe)].map(
          (m) => m[0]
        );
        expect(
          gapMatches,
          `${file} must use LK.gap or ScreenContainer/SurfacePanel defaults instead of hardcoded gap px`
        ).toEqual([]);
        expect(
          padMatches,
          `${file} must use pad or ScreenContainer/SurfacePanel defaults instead of hardcoded padding px`
        ).toEqual([]);
      }
    });

    it("removes CardList.jsx and ensures every non-test component in src/components/ has active references", () => {
      const componentsDir = path.resolve(__dirname, "../components");
      const srcRoot = path.resolve(__dirname, "..");
      expect(fs.existsSync(path.join(componentsDir, "CardList.jsx"))).toBe(
        false
      );

      const nonTestFiles = [];
      const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (entry.name === "__tests__") continue;
            walk(full);
          } else if (
            /\.(jsx?|mjs)$/.test(entry.name) &&
            !entry.name.includes(".test.")
          ) {
            nonTestFiles.push(full);
          }
        }
      };
      walk(srcRoot);

      const componentFiles = fs
        .readdirSync(componentsDir)
        .filter((f) => f.endsWith(".jsx") && !f.endsWith(".test.jsx"));

      const screenCatalogPath = path.resolve(
        __dirname,
        "../../../screen-catalog.json"
      );
      const screenCatalogSrc = fs.existsSync(screenCatalogPath)
        ? fs.readFileSync(screenCatalogPath, "utf8")
        : "";

      const unreferenced = [];
      for (const compFile of componentFiles) {
        const compPath = path.join(componentsDir, compFile);
        const baseName = compFile.replace(/\.jsx$/, "");
        const refRe = new RegExp(`["'][^"']*\\b${baseName}(?:\\.jsx)?["']`);
        const isReferencedInSrc = nonTestFiles.some((file) => {
          if (file === compPath) return false;
          const content = fs.readFileSync(file, "utf8");
          return refRe.test(content);
        });
        const isCatalogedArchetype = screenCatalogSrc.includes(
          `"referenceComponent": "docs/react/src/components/${compFile}"`
        );
        if (!isReferencedInSrc && !isCatalogedArchetype) {
          unreferenced.push(compFile);
        }
      }
      expect(unreferenced).toEqual([]);
    });

    it("forbids inline SurfacePanel surface-chrome style overrides across docs/react/src/ and catches regressions in both unit audit and ktheme-style-lint.py", () => {
      const FORBIDDEN_SURFACE_PROPS_RE =
        /\b(background|backgroundColor|border|borderColor|borderStyle|boxShadow|borderRadius)\s*:/g;

      const findSurfacePanelOverrides = (source) => {
        const lines = source.split("\n");
        const hits = [];
        const openRe = /<SurfacePanel\b/g;
        let match;
        while ((match = openRe.exec(source)) !== null) {
          const start = match.index;
          const tagLineNo = source.slice(0, start).split("\n").length;
          if (
            /ktheme-ignore|ktheme-style-lint-disable/.test(lines[tagLineNo - 1])
          ) {
            continue;
          }
          // Walk to matching '>' outside braces/strings
          let i = start;
          let depth = 0;
          let inStr = null;
          while (i < source.length) {
            const ch = source[i];
            if (inStr) {
              if (ch === "\\" && i + 1 < source.length) {
                i += 2;
                continue;
              }
              if (ch === inStr) inStr = null;
            } else if (ch === "'" || ch === '"' || ch === "`") {
              inStr = ch;
            } else if (ch === "{") {
              depth += 1;
            } else if (ch === "}") {
              depth = Math.max(0, depth - 1);
            } else if (ch === ">" && depth === 0) {
              break;
            }
            i += 1;
          }
          const tag = source.slice(start, i + 1);
          const styleMatch = /\bstyle\s*=\s*\{/.exec(tag);
          if (!styleMatch) continue;
          const styleBody = tag.slice(styleMatch.index);
          let propMatch;
          FORBIDDEN_SURFACE_PROPS_RE.lastIndex = 0;
          while (
            (propMatch = FORBIDDEN_SURFACE_PROPS_RE.exec(styleBody)) !== null
          ) {
            const absOffset = start + styleMatch.index + propMatch.index;
            const propLineNo = source.slice(0, absOffset).split("\n").length;
            if (
              /ktheme-ignore|ktheme-style-lint-disable/.test(
                lines[propLineNo - 1]
              )
            ) {
              continue;
            }
            hits.push({ line: propLineNo, prop: propMatch[1] });
          }
        }
        return hits;
      };

      const srcRoot = path.resolve(__dirname, "..");
      const allSrcFiles = [];
      const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (entry.name === "__tests__") continue;
            walk(full);
          } else if (
            /\.(jsx?|tsx?)$/.test(entry.name) &&
            !entry.name.includes(".test.")
          ) {
            allSrcFiles.push(full);
          }
        }
      };
      walk(srcRoot);

      const repoViolations = [];
      for (const file of allSrcFiles) {
        const src = fs.readFileSync(file, "utf8");
        if (!src.includes("<SurfacePanel")) continue;
        for (const hit of findSurfacePanelOverrides(src)) {
          repoViolations.push(
            `${path.relative(srcRoot, file)}:${hit.line} (${hit.prop})`
          );
        }
      }
      expect(repoViolations).toEqual([]);

      // Verify regression fixture triggers both the unit audit and scripts/ktheme-style-lint.py
      const badFixture =
        "export function Demo({ V }) { return <SurfacePanel style={{ background: V.surf2 }} />; }\n";
      expect(findSurfacePanelOverrides(badFixture)).toEqual([
        { line: 1, prop: "background" },
      ]);

      const repoRoot = path.resolve(__dirname, "../../../..");
      const lintScript = path.join(repoRoot, "scripts", "ktheme-style-lint.py");
      const tmpDir = fs.mkdtempSync(
        path.join(os.tmpdir(), "surface-panel-lint-")
      );
      try {
        const badFile = path.join(tmpDir, "BadSurfacePanel.jsx");
        fs.writeFileSync(badFile, badFixture);
        let lintErr = null;
        try {
          execFileSync("python3", [lintScript, badFile], {
            encoding: "utf8",
            stdio: "pipe",
          });
        } catch (err) {
          lintErr = err;
        }
        expect(lintErr).not.toBeNull();
        expect(lintErr.status).not.toBe(0);
        expect(lintErr.stdout).toContain("SurfacePanel");
        expect(lintErr.stdout).toContain("background");

        // Escape hatch with ktheme-ignore passes both checks
        const ignoredFixture =
          "export function Demo({ V }) { return <SurfacePanel style={{ background: V.surf2 }} />; } // ktheme-ignore\n";
        expect(findSurfacePanelOverrides(ignoredFixture)).toEqual([]);
        const ignoredFile = path.join(tmpDir, "IgnoredSurfacePanel.jsx");
        fs.writeFileSync(ignoredFile, ignoredFixture);
        expect(() =>
          execFileSync("python3", [lintScript, ignoredFile], {
            encoding: "utf8",
            stdio: "pipe",
          })
        ).not.toThrow();
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });
});
