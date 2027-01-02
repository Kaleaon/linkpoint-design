import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { useEffect, useRef } from "react";
import { render, screen } from "@testing-library/react";
import { AppContext, AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeContext, ThemeProvider } from "../context/ThemeContext.jsx";
import BottomTabs from "../components/BottomTabs.jsx";
import FloaterWindow from "../components/FloaterWindow.jsx";
import FloatersDesktop from "../components/FloatersDesktop.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import SegmentedTabs from "../components/SegmentedTabs.jsx";
import FormInput from "../components/FormInput.jsx";
import { LAYOUTS, PRIMARY_LAYOUT_KEYS } from "../theme/layouts.js";
import { LAYOUTS as SHARED_LAYOUTS } from "../../../shared/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import { computeThemeTokens } from "../theme/computeTheme.js";
import {
  TACTILE_BEVEL_TOKENS,
  resolveTactileBevelStyle,
  cardLooks,
  actionButtonStyle,
  bottomTabBarStyle,
  bottomTabItemStyle,
  floaterWindowChromeStyle,
  loginHeaderStyle,
  previewCardChromeStyle,
} from "../theme/look.js";

vi.mock("../components/ScreenBody.jsx", () => ({
  default: () => <div data-testid="screen-body-mock" />,
}));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.resolve(__dirname, "../../..");

const TABS_LAYOUTS = PRIMARY_LAYOUT_KEYS.filter(
  (key) => LAYOUTS[key].nav === "TABS"
);

function renderBottomTabsWithTheme(
  layout,
  palette = "ink",
  activeScreen = "Chat"
) {
  const state = {
    layout,
    palette,
    screen: activeScreen,
    device: "and",
    dense: false,
    largeType: false,
  };
  const tokens = computeThemeTokens(state);
  const actions = { setScreen: vi.fn() };
  const result = render(
    <AppContext.Provider value={{ state, actions }}>
      <ThemeContext.Provider
        value={{
          ...tokens,
          nav: "tabs",
          immersive: false,
        }}
      >
        <BottomTabs />
      </ThemeContext.Provider>
    </AppContext.Provider>
  );
  return { ...result, tokens };
}

function renderFloaterWithLayout(layout, isActive, palette = "ink") {
  const state = {
    layout,
    palette,
    screen: "Chat",
    device: "desk",
    dense: false,
    largeType: false,
  };
  const tokens = computeThemeTokens(state);
  const isRetroOs = layout === "retro_os";
  const isSweepDesk = layout === "lcars" || layout === "sweep";
  const actions = {
    flFocus: vi.fn(),
    flMove: vi.fn(),
    flDrag: vi.fn(),
    flResize: vi.fn(),
    dispatchIntent: vi.fn(),
  };

  const result = render(
    <FloaterWindow
      floater={{ id: "Chat", title: "CHAT", icon: "message-square" }}
      rect={{ x: 20, y: 24, w: 424, h: 296 }}
      isActive={isActive}
      isTopZ={isActive}
      isShaded={false}
      zIndexOffset={isActive ? 1 : 0}
      rows={isActive ? null : [{ a: "Hello", b: "14:00" }]}
      titleBarHeight={isRetroOs ? 32 : 26}
      isTitlebarChrome={isRetroOs}
      isSweepDesk={isSweepDesk}
      layoutId={layout}
      V={tokens.V}
      t={tokens.t}
      LK={tokens.LK}
      ink={tokens.ink}
      actions={actions}
    />
  );

  return { ...result, tokens };
}

describe("Shared Tab & Floater Chrome Driven by Layout Tokens", () => {
  it("keeps 3-way shadowPolicy parity across layout-variations.json, React layouts.js, and shared docs/shared/layouts.js", () => {
    const lv = JSON.parse(
      fs.readFileSync(path.join(DOCS_DIR, "layout-variations.json"), "utf8")
    );

    const expectedZeroShadow = new Set(["brutalist", "metro", "lcars"]);
    const expectedBevelShadow = new Set(["retro_os", "winamp"]);
    for (const id of PRIMARY_LAYOUT_KEYS) {
      const jsonDef = lv.layouts.find((item) => item.id === id);
      const reactDef = LAYOUTS[id];
      const sharedDef = SHARED_LAYOUTS[id];

      const expectedPolicy = expectedZeroShadow.has(id)
        ? "none"
        : expectedBevelShadow.has(id)
          ? "bevel"
          : "elevated";

      expect(jsonDef.shadowPolicy).toBe(expectedPolicy);
      expect(reactDef.look.shadowPolicy).toBe(expectedPolicy);
      expect(sharedDef.look.shadowPolicy).toBe(expectedPolicy);
    }
  });

  it("removes LIQUID_GLASS_PALETTES gate and uses shared builders in React BottomTabs.jsx and FloaterWindow.jsx", () => {
    const bottomTabsSrc = fs.readFileSync(
      path.join(DOCS_DIR, "react/src/components/BottomTabs.jsx"),
      "utf8"
    );
    const floaterWinSrc = fs.readFileSync(
      path.join(DOCS_DIR, "react/src/components/FloaterWindow.jsx"),
      "utf8"
    );
    const indexHtmlSrc = fs.readFileSync(
      path.join(DOCS_DIR, "index.html"),
      "utf8"
    );

    expect(bottomTabsSrc).not.toContain("LIQUID_GLASS_PALETTES");
    expect(bottomTabsSrc).toContain("bottomTabBarStyle");
    expect(bottomTabsSrc).toContain("bottomTabItemStyle");
    expect(floaterWinSrc).toContain("floaterWindowChromeStyle");

    // Retired vanilla <x-dc> mockup is replaced by the hosted React entry
    expect(indexHtmlSrc).not.toContain("LIQUID_GLASS_PALETTES");
    expect(indexHtmlSrc).not.toMatch(/<x-dc[\s>]/i);
    expect(indexHtmlSrc).toContain("./app/assets/app.js");
  });

  it("covers all TABS layouts with contract-compliant bottom tab chrome", () => {
    expect(TABS_LAYOUTS).toHaveLength(13);

    for (const layout of TABS_LAYOUTS) {
      const { container, tokens, unmount } = renderBottomTabsWithTheme(
        layout,
        "ink",
        "Chat"
      );
      const nav = container.querySelector("nav");
      const activeTab = screen.getByRole("button", { name: /CHAT/i });
      const inactiveTab = screen.getByRole("button", { name: /FRIENDS/i });

      expect(nav).toBeTruthy();
      expect(nav.style.paddingBottom).toContain("env(safe-area-inset-bottom");
      expect(activeTab).toBeTruthy();
      expect(inactiveTab).toBeTruthy();

      const expectedBar = bottomTabBarStyle(tokens.V, tokens.LK, layout);
      const expectedActive = bottomTabItemStyle(
        tokens.V,
        tokens.LK,
        true,
        layout
      );

      if (layout === "material3") {
        expect(expectedBar.backgroundColor).toBe(tokens.V.surf2);
        expect(expectedActive.borderRadius).toBe("999px");
        expect(expectedActive.background).toBe(tokens.V.priC);
        expect(expectedActive.color).toBe(tokens.V.onpriC);
        expect(activeTab.style.borderRadius).toBe("999px");
      } else if (layout === "modern_glass") {
        expect(expectedBar.borderRadius).toBe("999px");
        expect(expectedBar.backdropFilter).toContain("blur(20px)");
        expect(nav.style.borderRadius).toBe("999px");
        expect(nav.style.backdropFilter).toContain("blur(20px)");
      } else if (layout === "polished") {
        expect(nav.getAttribute("data-chrome-profile")).toBe("BOTTOM_DOCK");
        expect(expectedBar.borderRadius).toBe("18px 18px 0 0");
        expect(expectedBar.backdropFilter).toContain("blur(12px)");
        expect(expectedActive.borderRadius).toBe("12px");
      } else if (layout === "orbital") {
        expect(nav.getAttribute("data-chrome-profile")).toBe("ORBITAL_HUD");
        expect(expectedBar.borderRadius).toBe("24px");
        expect(expectedBar.backdropFilter).toContain("blur(14px)");
        expect(expectedActive.borderRadius).toBe("999px");
        expect(expectedActive.border).toContain("1px solid");
      } else if (layout === "mac_aqua") {
        expect(nav.getAttribute("data-chrome-profile")).toBe("MAC_AQUA");
        expect(expectedBar.backgroundImage).toContain(
          "repeating-linear-gradient"
        );
        expect(expectedBar.backdropFilter).toBeUndefined();
        expect(expectedActive.borderRadius).toBe("999px");
        expect(expectedActive.backgroundImage).toContain("linear-gradient");
      } else if (layout === "winamp") {
        expect(nav.getAttribute("data-chrome-profile")).toBe("WINAMP_CLASSIC");
        expect(expectedBar.borderTop).toContain("2px solid");
        expect(expectedActive.borderRadius).toBe("0px");
        expect(activeTab.style.borderRadius).toBe("0px");
        expect(expectedActive.boxShadow).toContain("inset 0 3px 0");
        const fallbackTab = bottomTabItemStyle(
          { ...tokens.V, rNav: undefined },
          tokens.LK,
          true,
          tokens.t.font,
          layout
        );
        expect(fallbackTab.borderRadius).toBe("0px");
      } else if (layout === "pipboy") {
        expect(expectedBar.borderTop).toContain("3px solid");
        expect(expectedActive.border).toContain("2px solid");
      } else if (layout === "retro_os") {
        expect(expectedActive.borderRadius).toBe("0px");
        expect(expectedActive.borderTopColor).toContain("rgba(0, 0, 0");
      } else if (layout === "skeuomorph") {
        expect(expectedBar.backgroundImage).toContain("linear-gradient");
        expect(expectedBar.backdropFilter).toBeUndefined();
      } else if (layout === "frutiger_aero") {
        expect(expectedBar.backdropFilter).toContain("blur(6px)");
        expect(expectedActive.borderRadius).toBe("12px");
      } else {
        // terminal, press, brutalist preserve flat top-ruled bar
        expect(expectedBar.borderTop).toContain("1px solid");
        expect(expectedBar.borderRadius).toBeUndefined();
      }

      unmount();
    }
  });

  it("renders material3 999px tonal pill indicator across palettes", () => {
    for (const palette of ["ink", "vaporwave", "paper", "material_design"]) {
      const { tokens, unmount } = renderBottomTabsWithTheme(
        "material3",
        palette,
        "Chat"
      );
      const activeTab = screen.getByRole("button", { name: /CHAT/i });
      const itemStyle = bottomTabItemStyle(
        tokens.V,
        tokens.LK,
        true,
        "material3"
      );

      expect(itemStyle.borderRadius).toBe("999px");
      expect(itemStyle.background).toBe(tokens.V.priC);
      expect(itemStyle.color).toBe(tokens.V.onpriC);
      expect(activeTab.style.borderRadius).toBe("999px");
      unmount();
    }
  });

  it("renders modern_glass frosted capsule tab chrome across all 45 palettes", () => {
    const paletteKeys = Object.keys(PALETTES);
    expect(paletteKeys.length).toBeGreaterThanOrEqual(45);

    for (const palette of paletteKeys) {
      const tokens = computeThemeTokens({
        layout: "modern_glass",
        palette,
        screen: "Chat",
        device: "and",
      });
      const bar = bottomTabBarStyle(tokens.V, tokens.LK, "modern_glass");
      const activeItem = bottomTabItemStyle(
        tokens.V,
        tokens.LK,
        true,
        "modern_glass"
      );
      expect(bar.borderRadius).toBe("999px");
      expect(bar.backdropFilter).toContain("blur(20px)");
      expect(activeItem.background).toBe(tokens.V.priC);
      expect(activeItem.color).toBe(tokens.V.onpriC);
    }

    // Also verify rendered React DOM for non-Liquid-Glass palettes (ink, vaporwave, paper)
    for (const palette of ["ink", "vaporwave", "paper"]) {
      const { container, unmount } = renderBottomTabsWithTheme(
        "modern_glass",
        palette,
        "Chat"
      );
      const nav = container.querySelector("nav");
      expect(nav.style.borderRadius).toBe("999px");
      expect(nav.style.backdropFilter).toContain("blur(20px)");
      unmount();
    }
  });

  it("suppresses desktop floater drop shadows for brutalist, metro, and lcars (active and inactive)", () => {
    for (const layout of ["brutalist", "metro", "lcars"]) {
      for (const isActive of [true, false]) {
        const { container, tokens, unmount } = renderFloaterWithLayout(
          layout,
          isActive
        );
        const win = container.querySelector('[data-floater-id="Chat"]');
        expect(win).toBeTruthy();
        expect(win.style.boxShadow).toBe("none");

        const chrome = floaterWindowChromeStyle(tokens.V, tokens.LK, {
          isActive,
          isShaded: false,
          isSweepDesk: layout === "lcars",
          layoutId: layout,
        });
        expect(chrome.boxShadow).toBe("none");
        unmount();
      }
    }
  });

  it("renders borderless (0px) LCARS sweep floaters in standard contrast and 2px borders in high contrast", () => {
    for (const isActive of [true, false]) {
      const tokens = computeThemeTokens({
        layout: "lcars",
        palette: "lcars",
        screen: "Chat",
        device: "desk",
        dense: false,
        largeType: false,
      });
      const expectedColor = isActive ? tokens.V.pri : tokens.V.outv;

      const standardChrome = floaterWindowChromeStyle(tokens.V, tokens.LK, {
        isActive,
        isShaded: false,
        isSweepDesk: true,
        layoutId: "lcars",
        highContrast: false,
      });
      expect(standardChrome.border).toBe(`0px solid ${expectedColor}`);
      expect(standardChrome.boxShadow).toBe("none");

      const hcChrome = floaterWindowChromeStyle(tokens.V, tokens.LK, {
        isActive,
        isShaded: false,
        isSweepDesk: true,
        layoutId: "lcars",
        highContrast: true,
      });
      expect(hcChrome.border).toBe(`2px solid ${expectedColor}`);
      expect(hcChrome.boxShadow).toBe("none");

      const { container, unmount } = renderFloaterWithLayout("lcars", isActive);
      const win = container.querySelector('[data-floater-id="Chat"]');
      expect(win).toBeTruthy();
      expect(win.style.borderWidth).toBe("0px");
      unmount();
    }
  });

  it("preserves bevel floater shadow for retro_os and elevated shadows for other desktop layouts", () => {
    const retroActive = renderFloaterWithLayout("retro_os", true);
    const retroWin = retroActive.container.querySelector(
      '[data-floater-id="Chat"]'
    );
    expect(retroWin.style.boxShadow).toContain("3px 3px 0");
    const retroActiveTitlebar = retroActive.container.querySelector(
      '[data-floater-titlebar="true"]'
    );
    expect(retroActiveTitlebar.style.backgroundImage).toContain(
      "linear-gradient(90deg,"
    );
    retroActive.unmount();

    const retroInactive = renderFloaterWithLayout("retro_os", false);
    const retroInactiveTitlebar = retroInactive.container.querySelector(
      '[data-floater-titlebar="true"]'
    );
    expect(retroInactiveTitlebar.style.backgroundImage).toContain(
      "linear-gradient(90deg,"
    );
    retroInactive.unmount();

    const retroHcTokens = computeThemeTokens({
      layout: "retro_os",
      palette: "ink",
      screen: "Chat",
      device: "desk",
      dense: false,
      largeType: false,
    });
    const retroHc = render(
      <FloaterWindow
        floater={{ id: "Chat", title: "CHAT", icon: "message-square" }}
        rect={{ x: 20, y: 24, w: 424, h: 296 }}
        isActive={true}
        isTopZ={true}
        isShaded={false}
        zIndexOffset={1}
        rows={null}
        titleBarHeight={32}
        isTitlebarChrome={true}
        isSweepDesk={false}
        layoutId="retro_os"
        highContrast={true}
        V={retroHcTokens.V}
        t={retroHcTokens.t}
        LK={retroHcTokens.LK}
        ink={retroHcTokens.ink}
        actions={{
          flFocus: vi.fn(),
          flMove: vi.fn(),
          flDrag: vi.fn(),
          flResize: vi.fn(),
          dispatchIntent: vi.fn(),
        }}
      />
    );
    const retroHcTitlebar = retroHc.container.querySelector(
      '[data-floater-titlebar="true"]'
    );
    expect(retroHcTitlebar.style.backgroundImage).not.toContain(
      "linear-gradient"
    );
    retroHc.unmount();

    const termActive = renderFloaterWithLayout("terminal", true);
    const termWin = termActive.container.querySelector(
      '[data-floater-id="Chat"]'
    );
    expect(termWin.style.boxShadow).toContain("0 18px 48px");
    termActive.unmount();

    const termInactive = renderFloaterWithLayout("terminal", false);
    const termInactiveWin = termInactive.container.querySelector(
      '[data-floater-id="Chat"]'
    );
    expect(termInactiveWin.style.boxShadow).toContain("0 6px 18px");
    termInactive.unmount();
  });

  it("renders distinct desktop floater chrome for all 7 promoted layouts without LCARS or Metro fallbacks", () => {
    const promotedProfiles = [
      ["polished", "BOTTOM_DOCK"],
      ["orbital", "ORBITAL_HUD"],
      ["compact", "COMPACT_DOCK"],
      ["stargate", "STARGATE_COMMAND"],
      ["winamp", "WINAMP_CLASSIC"],
      ["psp_xmb", "PSP_XMB"],
      ["mac_aqua", "MAC_AQUA"],
    ];

    for (const [layout, expectedProfile] of promotedProfiles) {
      const { container, unmount } = renderFloaterWithLayout(layout, true);
      const win = container.querySelector('[data-floater-id="Chat"]');
      expect(win).toBeTruthy();
      expect(win.getAttribute("data-chrome-profile")).toBe(expectedProfile);

      if (layout === "stargate") {
        expect(win.style.clipPath).toContain("polygon(");
        expect(
          container.querySelector('[data-testid="stargate-floater-badge"]')
        ).toBeTruthy();
        expect(
          container.querySelector('[data-testid="lcars-floater-badge"]')
        ).toBeNull();
        expect(container.textContent).not.toContain("LCARS");
      } else if (layout === "psp_xmb") {
        expect(win.style.borderRadius).not.toBe("0px");
        expect(win.style.backdropFilter).toContain("blur(12px)");
        expect(win.style.boxShadow).not.toBe("none");
      } else if (layout === "winamp") {
        expect(win.style.borderRadius).toBe("2px");
        expect(win.style.borderWidth).toBe("1.5px");
        expect(win.style.boxShadow).not.toContain("0 10px 26px");
        expect(win.style.boxShadow).not.toContain("0 4px 14px");
        expect(win.style.boxShadow).toContain("inset 0 1px 0");
        expect(win.style.boxShadow).toContain("inset 1px 0 0");
        expect(win.style.boxShadow).toContain("inset 0 -1px 0");
        expect(win.style.boxShadow).toContain("inset -1px 0 0");
        const titlebarButtons = container.querySelectorAll(
          '[data-floater-titlebar="true"] button'
        );
        expect(titlebarButtons.length).toBeGreaterThan(0);
        for (const btn of titlebarButtons) {
          expect(btn.style.borderRadius).toBe("2px");
          expect(btn.style.boxShadow).toContain("inset 0 1px 0");
          expect(btn.style.boxShadow).toContain("inset 0 -1px 0");
        }
        const winampTokens = computeThemeTokens({
          layout: "winamp",
          palette: "ink",
          screen: "Chat",
          device: "dsk",
          dense: false,
          largeType: false,
        });
        const inactiveChrome = floaterWindowChromeStyle(
          winampTokens.V,
          winampTokens.LK,
          { isActive: false, isShaded: false, layoutId: "winamp" }
        );
        expect(inactiveChrome.border).toMatch(/^1\.5px solid /);
        expect(inactiveChrome.borderRadius).toBe("2px");
        expect(inactiveChrome.boxShadow).not.toContain("0 4px 14px");
        expect(inactiveChrome.boxShadow).toContain("inset 0 1px 0");
        expect(inactiveChrome.boxShadow).toContain("inset 0 -1px 0");
        const shadedChrome = floaterWindowChromeStyle(
          winampTokens.V,
          winampTokens.LK,
          { isActive: true, isShaded: true, layoutId: "winamp" }
        );
        expect(shadedChrome.border).toMatch(/^1\.5px solid /);
        expect(shadedChrome.borderRadius).toBe("2px");
        expect(shadedChrome.boxShadow).not.toContain("0 10px 26px");
      } else if (layout === "mac_aqua") {
        const titlebar = container.querySelector(
          '[data-floater-titlebar="true"]'
        );
        expect(titlebar.style.backgroundImage).toContain(
          "repeating-linear-gradient"
        );
        expect(win.style.borderRadius).not.toBe("0px");
      } else if (layout === "orbital") {
        expect(win.style.backdropFilter).toContain("blur(14px)");
      } else if (layout === "polished") {
        expect(win.style.backdropFilter).toContain("blur(10px)");
      } else if (layout === "compact") {
        expect(win.style.boxShadow).toContain("inset 2px 0 0");
      }

      unmount();
    }

    // Confirm LCARS still renders its LCARS badge on active desktop floaters
    const lcarsActive = renderFloaterWithLayout("lcars", true);
    expect(
      lcarsActive.container.querySelector('[data-testid="lcars-floater-badge"]')
        ?.textContent
    ).toBe("LCARS");
    lcarsActive.unmount();
  });

  it("renders CYBERPUNK desktop floater chrome with asymmetric 8px/4px chamfers, tactical titlebar controls, SVG overlay, and 2px High Contrast floor", () => {
    const tokens = computeThemeTokens({
      layout: "cyberpunk",
      palette: "cyber_ice",
      screen: "Chat",
      device: "desk",
    });

    const activeNormal = floaterWindowChromeStyle(tokens.V, tokens.LK, {
      isActive: true,
      isShaded: false,
      layoutId: "cyberpunk",
      highContrast: false,
    });
    expect(activeNormal.border).toBe(`1px solid ${tokens.V.pri}`);
    expect(activeNormal.borderRadius).toBe("0px");
    expect(activeNormal.clipPath).toBe(
      "polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))"
    );
    expect(activeNormal.boxShadow).not.toContain("0 18px 48px");
    expect(activeNormal.boxShadow).toContain("inset 0 1px 0");

    const shadedHc = floaterWindowChromeStyle(tokens.V, tokens.LK, {
      isActive: false,
      isShaded: true,
      layoutId: "cyberpunk",
      highContrast: true,
    });
    expect(shadedHc.border).toBe(`2px solid ${tokens.V.outv}`);
    expect(shadedHc.borderRadius).toBe("0px");
    expect(shadedHc.clipPath).toBe(
      "polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 4px 100%, 0 calc(100% - 4px))"
    );
    expect(shadedHc.boxShadow).toBe("none");

    const actions = {
      flFocus: vi.fn(),
      flMove: vi.fn(),
      flDrag: vi.fn(),
      flResize: vi.fn(),
      dispatchIntent: vi.fn(),
    };

    const { container, unmount } = render(
      <FloaterWindow
        floater={{ id: "Chat", title: "CHAT", icon: "message-square" }}
        rect={{ x: 20, y: 24, w: 424, h: 296 }}
        isActive={true}
        isTopZ={true}
        isShaded={false}
        zIndexOffset={1}
        rows={null}
        titleBarHeight={26}
        isTitlebarChrome={false}
        isSweepDesk={false}
        layoutId="cyberpunk"
        highContrast={true}
        V={tokens.V}
        t={tokens.t}
        LK={tokens.LK}
        ink={tokens.ink}
        actions={actions}
      />
    );

    const win = container.querySelector('[data-floater-id="Chat"]');
    expect(win.getAttribute("data-chrome-profile")).toBe("CYBERPUNK");
    expect(win.style.clipPath).toContain("calc(100% - 8px)");
    expect(win.style.border).toContain("2px solid");

    const overlay = win.querySelector('[data-cyberpunk-tactical-frame="true"]');
    expect(overlay).toBeTruthy();
    expect(overlay.getAttribute("aria-hidden")).toBe("true");
    expect(overlay.style.pointerEvents).toBe("none");
    expect(overlay.getAttribute("data-cut-size")).toBe("8");
    expect(overlay.getAttribute("data-stroke-width")).toBe("2");
    expect(overlay.getAttribute("data-high-contrast")).toBe("true");

    const shadeBtn = screen.getByRole("button", { name: /Shade/i });
    const closeBtn = screen.getByRole("button", { name: /Close/i });
    for (const btn of [shadeBtn, closeBtn]) {
      expect(btn.style.borderRadius).toBe("0px");
      expect(btn.style.clipPath).toContain("calc(100% - 4px)");
      expect(btn.style.border).toContain("2px solid");
    }

    unmount();
  });

  it("renders SKEUOMORPH desktop floater chrome with tactile bevel sheen, soft elevation, disabled scaling, and High Contrast rim floor", () => {
    const darkTokens = computeThemeTokens({
      layout: "skeuomorph",
      palette: "ink",
      screen: "Chat",
      device: "desk",
    });
    const lightTokens = computeThemeTokens({
      layout: "skeuomorph",
      palette: "paper",
      screen: "Chat",
      device: "desk",
    });

    const darkActive = floaterWindowChromeStyle(darkTokens.V, darkTokens.LK, {
      isActive: true,
      isShaded: false,
      layoutId: "skeuomorph",
    });
    expect(darkActive.border).toBe(`1px solid ${darkTokens.V.pri}`);
    expect(darkActive.borderRadius).toBe("12px");
    expect(darkActive.backgroundImage).toContain("rgba(255,255,255,0.08)");
    expect(darkActive.backgroundImage).toContain("rgba(0,0,0,0.12)");
    expect(darkActive.boxShadow).toContain(
      "inset 0 1px 0 rgba(255,255,255,0.22)"
    );
    expect(darkActive.boxShadow).toContain("inset 0 -1px 0 rgba(0,0,0,0.34)");
    expect(darkActive.boxShadow).toContain("0 14px 36px rgba(0,0,0,0.5)");

    const lightActive = floaterWindowChromeStyle(
      lightTokens.V,
      lightTokens.LK,
      {
        isActive: true,
        isShaded: false,
        layoutId: "skeuomorph",
      }
    );
    expect(lightActive.borderRadius).toBe("12px");
    expect(lightActive.backgroundImage).toContain("rgba(255,255,255,0.14)");
    expect(lightActive.backgroundImage).toContain("rgba(0,0,0,0.08)");
    expect(lightActive.boxShadow).toContain(
      "inset 0 1px 0 rgba(255,255,255,0.42)"
    );
    expect(lightActive.boxShadow).toContain("inset 0 -1px 0 rgba(0,0,0,0.24)");

    const shaded = floaterWindowChromeStyle(darkTokens.V, darkTokens.LK, {
      isActive: false,
      isShaded: true,
      layoutId: "skeuomorph",
    });
    expect(shaded.borderRadius).toBe("10px");
    expect(shaded.border).toBe(`1px solid ${darkTokens.V.outv}`);
    expect(shaded.boxShadow).toContain("0 6px 18px");

    // Disabled state honors tactileBevel.disabledAlphaScale (0.38)
    const disabled = floaterWindowChromeStyle(darkTokens.V, darkTokens.LK, {
      isActive: true,
      isShaded: false,
      layoutId: "skeuomorph",
      disabled: true,
    });
    expect(disabled.backgroundImage).toContain("rgba(255,255,255,0.0304)");
    expect(disabled.backgroundImage).toContain("rgba(0,0,0,0.0456)");
    expect(disabled.boxShadow).toContain(
      "inset 0 1px 0 rgba(255,255,255,0.0836)"
    );
    expect(disabled.boxShadow).toContain("inset 0 -1px 0 rgba(0,0,0,0.1292)");

    // High contrast honors highContrastAlphaScale (0) and highContrastRimWidthFloor (2)
    const hc = floaterWindowChromeStyle(darkTokens.V, darkTokens.LK, {
      isActive: true,
      isShaded: false,
      layoutId: "skeuomorph",
      highContrast: true,
    });
    expect(hc.border).toBe(`2px solid ${darkTokens.V.pri}`);
    expect(hc.backgroundImage).toBe("none");
    expect(hc.boxShadow).toBe("none");

    const rendered = renderFloaterWithLayout("skeuomorph", true, "ink");
    const win = rendered.container.querySelector('[data-floater-id="Chat"]');
    expect(win).toBeTruthy();
    expect(win.getAttribute("data-chrome-profile")).toBe("SKEUOMORPH");
    expect(win.style.borderRadius).toBe("12px");
    expect(win.style.backgroundImage).toContain("linear-gradient");
    rendered.unmount();
  });

  it("renders art_deco (LEFT_RAIL) desktop floater chrome across active, inactive, shaded, and High Contrast states", () => {
    const tokens = computeThemeTokens({
      layout: "art_deco",
      palette: "ink",
      screen: "Chat",
      device: "desk",
    });

    const activeNormal = floaterWindowChromeStyle(tokens.V, tokens.LK, {
      isActive: true,
      isShaded: false,
      layoutId: "art_deco",
      highContrast: false,
    });
    expect(activeNormal.border).toBe(`2px solid ${tokens.V.pri}`);
    expect(activeNormal.borderRadius).toBe("0px");
    expect(activeNormal.boxShadow).toContain("0 14px 36px");
    expect(activeNormal.boxShadow).toContain(
      `inset 0 0 0 3px ${tokens.V.bg}, inset 0 0 0 4px ${tokens.V.outv}`
    );

    const inactiveNormal = floaterWindowChromeStyle(tokens.V, tokens.LK, {
      isActive: false,
      isShaded: false,
      layoutId: "art_deco",
      highContrast: false,
    });
    expect(inactiveNormal.border).toBe(`1px solid ${tokens.V.outv}`);
    expect(inactiveNormal.borderRadius).toBe("0px");
    expect(inactiveNormal.boxShadow).toContain("0 6px 18px");
    expect(inactiveNormal.boxShadow).toContain(
      `inset 0 0 0 3px ${tokens.V.bg}, inset 0 0 0 4px ${tokens.V.outv}`
    );

    const shadedNormal = floaterWindowChromeStyle(tokens.V, tokens.LK, {
      isActive: true,
      isShaded: true,
      layoutId: "art_deco",
      highContrast: false,
    });
    expect(shadedNormal.borderRadius).toBe("0px");
    expect(shadedNormal.boxShadow).toContain(`inset 0 0 0 3px ${tokens.V.bg}`);

    const inactiveHighContrast = floaterWindowChromeStyle(tokens.V, tokens.LK, {
      isActive: false,
      isShaded: false,
      layoutId: "art_deco",
      highContrast: true,
    });
    expect(inactiveHighContrast.border).toBe(`2px solid ${tokens.V.outv}`);
    expect(inactiveHighContrast.borderRadius).toBe("0px");
    expect(inactiveHighContrast.boxShadow).toContain(
      `inset 0 0 0 3px ${tokens.V.bg}, inset 0 0 0 5px ${tokens.V.outv}`
    );

    const actions = {
      flFocus: vi.fn(),
      flMove: vi.fn(),
      flDrag: vi.fn(),
      flResize: vi.fn(),
      dispatchIntent: vi.fn(),
    };

    const renderArtDeco = ({
      isActive = true,
      isShaded = false,
      highContrast = false,
    } = {}) =>
      render(
        <FloaterWindow
          floater={{ id: "Chat", title: "Chat", icon: "message-square" }}
          rect={{ x: 20, y: 24, w: 424, h: 296 }}
          isActive={isActive}
          isTopZ={isActive}
          isShaded={isShaded}
          zIndexOffset={isActive ? 1 : 0}
          rows={isActive || isShaded ? null : [{ a: "Hello", b: "14:00" }]}
          titleBarHeight={26}
          isTitlebarChrome={false}
          isSweepDesk={false}
          layoutId="art_deco"
          highContrast={highContrast}
          V={tokens.V}
          t={tokens.t}
          LK={tokens.LK}
          ink={tokens.ink}
          actions={actions}
        />
      );

    // Active expanded
    const activeView = renderArtDeco({
      isActive: true,
      isShaded: false,
      highContrast: false,
    });
    const activeWin = activeView.container.querySelector(
      '[data-floater-id="Chat"]'
    );
    const activeTitlebar = activeView.container.querySelector(
      '[data-floater-titlebar="true"]'
    );
    const activeBadge = activeView.container.querySelector(
      '[data-testid="art-deco-floater-badge"]'
    );
    expect(activeWin.getAttribute("data-chrome-profile")).toBe("LEFT_RAIL");
    expect(activeWin.style.borderRadius).toBe("0px");
    expect(activeWin.style.boxShadow).toContain("inset 0 0 0 3px");
    expect(activeTitlebar.style.letterSpacing).toBe("0.18em");
    expect(activeTitlebar.style.textTransform).toBe("uppercase");
    expect(activeTitlebar.style.borderBottom).toContain("1px solid");
    expect(activeTitlebar.style.boxShadow).toContain("inset 0 -2px 0");
    expect(activeBadge).toBeTruthy();
    expect(activeBadge.textContent).toBe("◆");
    expect(activeBadge.getAttribute("aria-hidden")).toBe("true");
    for (const btn of activeView.container.querySelectorAll(
      '[data-floater-titlebar="true"] button'
    )) {
      expect(btn.style.borderRadius).toBe("0px");
      expect(btn.style.border).toContain("1px solid");
    }
    activeView.unmount();

    // Inactive expanded
    const inactiveView = renderArtDeco({
      isActive: false,
      isShaded: false,
      highContrast: false,
    });
    const inactiveWin = inactiveView.container.querySelector(
      '[data-floater-id="Chat"]'
    );
    const inactiveBadge = inactiveView.container.querySelector(
      '[data-testid="art-deco-floater-badge"]'
    );
    expect(inactiveWin.getAttribute("data-chrome-profile")).toBe("LEFT_RAIL");
    expect(inactiveWin.style.borderRadius).toBe("0px");
    expect(inactiveWin.style.border).toContain("1px solid");
    expect(inactiveWin.style.boxShadow).toContain("0 6px 18px");
    expect(inactiveBadge?.textContent).toBe("◆");
    expect(inactiveBadge?.getAttribute("aria-hidden")).toBe("true");
    inactiveView.unmount();

    // Shaded
    const shadedView = renderArtDeco({
      isActive: true,
      isShaded: true,
      highContrast: false,
    });
    const shadedWin = shadedView.container.querySelector(
      '[data-floater-id="Chat"]'
    );
    const shadedTitlebar = shadedView.container.querySelector(
      '[data-floater-titlebar="true"]'
    );
    const shadedBadge = shadedView.container.querySelector(
      '[data-testid="art-deco-floater-badge"]'
    );
    expect(shadedWin.getAttribute("data-chrome-profile")).toBe("LEFT_RAIL");
    expect(shadedWin.style.height).toBe("26px");
    expect(shadedWin.style.borderRadius).toBe("0px");
    expect(shadedTitlebar.style.letterSpacing).toBe("0.18em");
    expect(shadedTitlebar.style.textTransform).toBe("uppercase");
    expect(shadedBadge?.textContent).toBe("◆");
    expect(shadedBadge?.getAttribute("aria-hidden")).toBe("true");
    shadedView.unmount();

    // High Contrast (inactive)
    const hcView = renderArtDeco({
      isActive: false,
      isShaded: false,
      highContrast: true,
    });
    const hcWin = hcView.container.querySelector('[data-floater-id="Chat"]');
    const hcTitlebar = hcView.container.querySelector(
      '[data-floater-titlebar="true"]'
    );
    expect(hcWin.getAttribute("data-chrome-profile")).toBe("LEFT_RAIL");
    expect(hcWin.style.borderRadius).toBe("0px");
    expect(hcWin.style.border).toContain("2px solid");
    expect(hcWin.style.boxShadow).toContain("inset 0 0 0 5px");
    expect(hcTitlebar.style.borderBottom).toContain("2px solid");
    expect(hcTitlebar.style.boxShadow).toContain("inset 0 -4px 0");
    for (const btn of hcView.container.querySelectorAll(
      '[data-floater-titlebar="true"] button'
    )) {
      expect(btn.style.borderRadius).toBe("0px");
      expect(btn.style.border).toContain("2px solid");
    }
    hcView.unmount();
  });

  it("matches CANONICAL_TACTILE_BEVEL tokens and resolves raised/sunken/light/dark/disabled/highContrast bevel styles", () => {
    const skinContracts = JSON.parse(
      fs.readFileSync(path.resolve(DOCS_DIR, "skin-contracts.v2.json"), "utf8")
    );
    expect(TACTILE_BEVEL_TOKENS).toEqual({
      disabledAlphaScale: skinContracts.tactileBevelSurfaces.disabledAlphaScale,
      highContrastAlphaScale:
        skinContracts.tactileBevelSurfaces.highContrastAlphaScale,
      normalRimWidth: skinContracts.tactileBevelSurfaces.normalRimWidth,
      highContrastRimWidthFloor:
        skinContracts.tactileBevelSurfaces.highContrastRimWidthFloor,
      raised: {
        light: {
          topSheen: 0.14,
          bottomSheen: 0.08,
          topArc: 0.42,
          bottomArc: 0.24,
        },
        dark: {
          topSheen: 0.08,
          bottomSheen: 0.12,
          topArc: 0.22,
          bottomArc: 0.34,
        },
      },
      sunken: {
        light: {
          topSheen: 0.14,
          bottomSheen: 0.08,
          topArc: 0.28,
          bottomArc: 0.24,
        },
        dark: {
          topSheen: 0.22,
          bottomSheen: 0.06,
          topArc: 0.4,
          bottomArc: 0.14,
        },
      },
    });

    const raisedLight = resolveTactileBevelStyle({
      polarity: "raised",
      dark: false,
    });
    expect(raisedLight.rimWidth).toBe(1);
    expect(raisedLight.backgroundImage).toContain("rgba(255,255,255,0.14)");
    expect(raisedLight.backgroundImage).toContain("rgba(0,0,0,0.08)");
    expect(raisedLight.boxShadow).toBe(
      "inset 0 1px 0 rgba(255,255,255,0.42), inset 0 -1px 0 rgba(0,0,0,0.24)"
    );

    const sunkenDark = resolveTactileBevelStyle({
      polarity: "sunken",
      dark: true,
    });
    expect(sunkenDark.rimWidth).toBe(1);
    expect(sunkenDark.backgroundImage).toContain("rgba(0,0,0,0.22)");
    expect(sunkenDark.backgroundImage).toContain("rgba(255,255,255,0.06)");
    expect(sunkenDark.boxShadow).toBe(
      "inset 0 1px 0 rgba(0,0,0,0.4), inset 0 -1px 0 rgba(255,255,255,0.14)"
    );

    const sunkenLightDisabled = resolveTactileBevelStyle({
      polarity: "sunken",
      dark: false,
      disabled: true,
    });
    expect(sunkenLightDisabled.alphaScale).toBe(0.38);
    expect(sunkenLightDisabled.topSheen).toBe(0.0532);
    expect(sunkenLightDisabled.bottomSheen).toBe(0.0304);
    expect(sunkenLightDisabled.topArc).toBe(0.1064);
    expect(sunkenLightDisabled.bottomArc).toBe(0.0912);

    const hcSunken = resolveTactileBevelStyle({
      polarity: "sunken",
      dark: true,
      highContrast: true,
      disabled: true,
    });
    expect(hcSunken.alphaScale).toBe(0);
    expect(hcSunken.rimWidth).toBe(2);
    expect(hcSunken.backgroundImage).toBe("none");
    expect(hcSunken.boxShadow).toBe("none");
  });

  it("routes all six legacy bevel helpers through resolveTactileBevelStyle with light/dark, disabled, and High Contrast states", () => {
    const darkTokens = computeThemeTokens({
      layout: "skeuomorph",
      palette: "ink",
      screen: "Chat",
      device: "and",
    });
    const lightTokens = computeThemeTokens({
      layout: "skeuomorph",
      palette: "paper",
      screen: "Chat",
      device: "and",
    });

    // 1. cardLooks.bevel
    const cardDark = cardLooks(darkTokens.V, "12px", {
      layoutId: "skeuomorph",
    }).bevel;
    const cardLight = cardLooks(lightTokens.V, "12px", {
      layoutId: "skeuomorph",
    }).bevel;
    const cardDisabled = cardLooks(darkTokens.V, "12px", {
      layoutId: "skeuomorph",
      disabled: true,
    }).bevel;
    const cardHc = cardLooks(darkTokens.V, "12px", {
      layoutId: "skeuomorph",
      highContrast: true,
    }).bevel;
    expect(cardDark.backgroundImage).toContain("rgba(255,255,255,0.08)");
    expect(cardLight.backgroundImage).toContain("rgba(255,255,255,0.14)");
    expect(cardDisabled.backgroundImage).toContain("rgba(255,255,255,0.0304)");
    expect(cardHc.backgroundImage).toBe("none");
    expect(cardHc.boxShadow).toBe("none");
    expect(cardHc.borderTopWidth).toBe("2px");

    // 2. actionButtonStyle (isBevel)
    const btnDark = actionButtonStyle(
      darkTokens.V,
      darkTokens.t.font,
      { primary: true },
      "bevel",
      "skeuomorph"
    );
    const btnDisabled = actionButtonStyle(
      darkTokens.V,
      darkTokens.t.font,
      { primary: true, disabled: true },
      "bevel",
      "skeuomorph"
    );
    const btnHc = actionButtonStyle(
      darkTokens.V,
      darkTokens.t.font,
      { primary: true },
      "bevel",
      "skeuomorph",
      { highContrast: true }
    );
    expect(btnDark.backgroundImage).toContain("rgba(255,255,255,0.08)");
    expect(btnDisabled.backgroundImage).toContain("rgba(255,255,255,0.0304)");
    expect(btnDisabled.cursor).toBe("not-allowed");
    expect(btnHc.backgroundImage).toBe("none");
    expect(btnHc.boxShadow).toBe("none");
    expect(btnHc.borderWidth).toBe("2px");

    // 3. bottomTabBarStyle (isBevel)
    const barLight = bottomTabBarStyle(
      lightTokens.V,
      lightTokens.LK,
      "skeuomorph"
    );
    const barHc = bottomTabBarStyle(darkTokens.V, darkTokens.LK, "skeuomorph", {
      highContrast: true,
    });
    expect(barLight.backgroundImage).toContain("rgba(255,255,255,0.14)");
    expect(barHc.backgroundImage).toBe("none");
    expect(barHc.boxShadow).toBe("none");
    expect(barHc.borderTop).toContain("2px solid");

    // 4. bottomTabItemStyle (isBevel)
    const tabActiveDark = bottomTabItemStyle(
      darkTokens.V,
      darkTokens.LK,
      true,
      "skeuomorph"
    );
    const tabActiveDisabled = bottomTabItemStyle(
      darkTokens.V,
      darkTokens.LK,
      true,
      "skeuomorph",
      { disabled: true }
    );
    const tabActiveHc = bottomTabItemStyle(
      darkTokens.V,
      darkTokens.LK,
      true,
      "skeuomorph",
      { highContrast: true }
    );
    expect(tabActiveDark.backgroundImage).toContain("rgba(0,0,0,0.22)");
    expect(tabActiveDark.boxShadow).toContain("inset 0 1px 0 rgba(0,0,0,0.4)");
    expect(tabActiveDisabled.backgroundImage).toContain("rgba(0,0,0,0.0836)");
    expect(tabActiveHc.backgroundImage).toBe("none");
    expect(tabActiveHc.boxShadow).toBe("none");
    expect(tabActiveHc.border).toContain("2px solid");

    // 5. SKEUOMORPH_BEZEL
    const loginDark = loginHeaderStyle(
      "SKEUOMORPH_BEZEL",
      darkTokens.V,
      darkTokens.LK
    );
    const loginHc = loginHeaderStyle(
      "SKEUOMORPH_BEZEL",
      darkTokens.V,
      darkTokens.LK,
      { highContrast: true }
    );
    expect(loginDark.containerStyle.backgroundImage).toContain(
      "rgba(255,255,255,0.08)"
    );
    expect(loginHc.containerStyle.backgroundImage).toBe("none");
    expect(loginHc.containerStyle.boxShadow).toBe("none");
    expect(loginHc.containerStyle.borderBottom).toContain("2px solid");

    // 6. SKEUOMORPH_TACTILE
    const previewInactive = previewCardChromeStyle(
      "SKEUOMORPH_TACTILE",
      lightTokens.V,
      false
    );
    const previewActive = previewCardChromeStyle(
      "SKEUOMORPH_TACTILE",
      darkTokens.V,
      true
    );
    const previewHc = previewCardChromeStyle(
      "SKEUOMORPH_TACTILE",
      darkTokens.V,
      false,
      { highContrast: true }
    );
    expect(previewInactive.backgroundImage).toContain("rgba(255,255,255,0.14)");
    expect(previewActive.backgroundImage).toContain("rgba(0,0,0,0.22)");
    expect(previewHc.backgroundImage).toBe("none");
    expect(previewHc.boxShadow).toBe("none");
    expect(previewHc.border).toContain("2px solid");
  });

  it("wires all five tactileBevelSurfaces forwarding surfaces with disabled and High Contrast state", () => {
    const darkTokens = computeThemeTokens({
      layout: "skeuomorph",
      palette: "ink",
      screen: "Chat",
      device: "and",
    });
    const lightTokens = computeThemeTokens({
      layout: "skeuomorph",
      palette: "paper",
      screen: "Chat",
      device: "and",
    });

    // 1. THEMED_SURFACE (SurfacePanel)
    const { container: surfContainer, unmount: unmountSurf } = render(
      <ThemeContext.Provider value={{ ...darkTokens, layoutId: "skeuomorph" }}>
        <SurfacePanel data-testid="surf-normal">Normal</SurfacePanel>
        <SurfacePanel data-testid="surf-disabled" disabled>
          Disabled
        </SurfacePanel>
        <SurfacePanel data-testid="surf-hc" highContrast>
          High Contrast
        </SurfacePanel>
      </ThemeContext.Provider>
    );
    const surfNormal = surfContainer.querySelector(
      '[data-testid="surf-normal"]'
    );
    const surfDisabled = surfContainer.querySelector(
      '[data-testid="surf-disabled"]'
    );
    const surfHc = surfContainer.querySelector('[data-testid="surf-hc"]');
    expect(surfNormal.style.backgroundImage).toContain(
      "rgba(255, 255, 255, 0.08)"
    );
    expect(surfDisabled.style.backgroundImage).toMatch(/0\.03(04)?/);
    expect(surfDisabled.getAttribute("aria-disabled")).toBe("true");
    expect(surfDisabled.style.opacity).toBe("0.68");
    expect(surfHc.style.backgroundImage).toBe("none");
    expect(surfHc.style.boxShadow).toBe("none");
    expect(surfHc.style.borderTopWidth).toBe("2px");
    unmountSurf();

    // 2. FLOATER_CAPTION_BUTTON (FloaterWindow)
    const actions = {
      flFocus: vi.fn(),
      flDrag: vi.fn(),
      flMove: vi.fn(),
      dispatchIntent: vi.fn(),
      flResize: vi.fn(),
    };
    const deskDark = computeThemeTokens({
      layout: "skeuomorph",
      palette: "ink",
      screen: "Chat",
      device: "desk",
    });
    const renderSkeuoFloater = (extraProps = {}) =>
      render(
        <FloaterWindow
          floater={{ id: "Chat", title: "CHAT", icon: "message-square" }}
          rect={{ x: 20, y: 24, w: 424, h: 296 }}
          isActive={true}
          isTopZ={true}
          isShaded={false}
          zIndexOffset={1}
          rows={null}
          titleBarHeight={28}
          isTitlebarChrome={false}
          isSweepDesk={false}
          layoutId="skeuomorph"
          V={deskDark.V}
          t={deskDark.t}
          LK={deskDark.LK}
          ink={deskDark.ink}
          actions={actions}
          {...extraProps}
        />
      );
    const floaterNormal = renderSkeuoFloater();
    const captionBtns = floaterNormal.container.querySelectorAll(
      '[data-floater-titlebar="true"] button'
    );
    expect(captionBtns.length).toBeGreaterThanOrEqual(4);
    for (const btn of captionBtns) {
      expect(btn.style.borderRadius).toBe(deskDark.V.rControl || deskDark.V.rs);
      expect(btn.style.borderRadius).not.toBe("0px");
      expect(btn.style.backgroundImage).toContain("linear-gradient");
      expect(btn.style.boxShadow).toContain("inset 0 1px 0");
    }
    floaterNormal.unmount();

    const floaterDisabled = renderSkeuoFloater({ disabled: true });
    const disabledCaptionBtns = floaterDisabled.container.querySelectorAll(
      '[data-floater-titlebar="true"] button'
    );
    for (const btn of disabledCaptionBtns) {
      expect(btn.disabled).toBe(true);
      expect(btn.style.backgroundImage).toMatch(/0\.03(04)?/);
      expect(btn.style.opacity).toBe("0.55");
    }
    floaterDisabled.unmount();

    const floaterHc = renderSkeuoFloater({ highContrast: true });
    const hcCaptionBtns = floaterHc.container.querySelectorAll(
      '[data-floater-titlebar="true"] button'
    );
    for (const btn of hcCaptionBtns) {
      expect(btn.style.border).toContain("2px solid");
      expect(btn.style.backgroundImage).toBe("none");
      expect(btn.style.boxShadow).toBe("none");
    }
    floaterHc.unmount();

    // 3. DESKTOP_TASKBAR_TOGGLE (FloatersDesktop)
    function DesktopStateInit({ children }) {
      const { actions: appActions } = useApp();
      const didInit = useRef(false);
      useEffect(() => {
        if (didInit.current) return;
        didInit.current = true;
        appActions.setLayout("skeuomorph");
        appActions.setPalette("ink");
        appActions.setDevice("desk");
        appActions.setScreen("Chat");
      }, [appActions]);
      return children;
    }
    const renderDesktop = (extraProps = {}) =>
      render(
        <AppProvider>
          <DesktopStateInit>
            <ThemeProvider>
              <FloatersDesktop {...extraProps} />
            </ThemeProvider>
          </DesktopStateInit>
        </AppProvider>
      );
    const desktopNormal = renderDesktop();
    const activeTaskBtn =
      desktopNormal.container.querySelector("#taskbar-btn-Chat");
    const inactiveTaskBtn =
      desktopNormal.container.querySelector("#taskbar-btn-Radar");
    expect(activeTaskBtn).toBeTruthy();
    expect(inactiveTaskBtn).toBeTruthy();
    expect(activeTaskBtn.getAttribute("data-tactile-bevel")).toBe("sunken");
    expect(inactiveTaskBtn.getAttribute("data-tactile-bevel")).toBe("raised");
    expect(activeTaskBtn.style.borderRadius).toBe(
      deskDark.V.rControl || deskDark.V.rs
    );
    expect(activeTaskBtn.style.backgroundImage).toContain("0.22");
    expect(inactiveTaskBtn.style.backgroundImage).toContain("0.08");
    desktopNormal.unmount();

    const desktopDisabled = renderDesktop({ disabled: true });
    const disabledTaskBtn =
      desktopDisabled.container.querySelector("#taskbar-btn-Radar");
    expect(disabledTaskBtn.disabled).toBe(true);
    expect(disabledTaskBtn.style.backgroundImage).toMatch(/0\.03(04)?/);
    expect(disabledTaskBtn.style.opacity).toBe("0.55");
    desktopDisabled.unmount();

    const desktopHc = renderDesktop({ highContrast: true });
    const hcTaskBtn = desktopHc.container.querySelector("#taskbar-btn-Chat");
    expect(hcTaskBtn.style.border).toContain("2px solid");
    expect(hcTaskBtn.style.backgroundImage).toBe("none");
    expect(hcTaskBtn.style.boxShadow).toBe("none");
    desktopHc.unmount();

    // 4. SEGMENTED_SELECTOR (SegmentedTabs)
    const segState = {
      layout: "skeuomorph",
      palette: "ink",
      screen: "Chat",
      device: "and",
      dense: false,
      largeType: false,
      tabs: { Chat: "LOCAL" },
    };
    const renderSeg = (extraProps = {}, tokens = darkTokens) =>
      render(
        <AppContext.Provider
          value={{ state: segState, actions: { setSub: vi.fn() } }}
        >
          <ThemeContext.Provider
            value={{
              ...tokens,
              nav: "tabs",
              isFloat: false,
              norm: true,
              scr: "Chat",
            }}
          >
            <SegmentedTabs {...extraProps} />
          </ThemeContext.Provider>
        </AppContext.Provider>
      );
    const segNormal = renderSeg();
    const segTabs = segNormal.getAllByRole("tab");
    expect(segTabs.length).toBeGreaterThanOrEqual(2);
    expect(segTabs[0].getAttribute("data-tactile-bevel")).toBe("sunken");
    expect(segTabs[1].getAttribute("data-tactile-bevel")).toBe("raised");
    expect(segTabs[0].style.borderRadius).toBe(
      darkTokens.V.rControl || darkTokens.V.rs
    );
    expect(segTabs[1].style.borderRadius).toBe(
      darkTokens.V.rControl || darkTokens.V.rs
    );
    expect(segTabs[0].style.borderRadius).not.toBe("0px");
    expect(segTabs[0].style.backgroundImage).toContain("0.22");
    expect(segTabs[1].style.backgroundImage).toContain("0.08");
    segNormal.unmount();

    const segDisabled = renderSeg({ disabled: true });
    const disabledSegTabs = segDisabled.getAllByRole("tab");
    expect(disabledSegTabs[0].getAttribute("aria-disabled")).toBe("true");
    expect(disabledSegTabs[1].style.backgroundImage).toMatch(/0\.03(04)?/);
    expect(disabledSegTabs[1].style.opacity).toBe("0.55");
    segDisabled.unmount();

    const segHc = renderSeg({ highContrast: true });
    const hcSegTabs = segHc.getAllByRole("tab");
    expect(hcSegTabs[0].style.border).toContain("2px solid");
    expect(hcSegTabs[0].style.backgroundImage).toBe("none");
    expect(hcSegTabs[0].style.boxShadow).toBe("none");
    segHc.unmount();

    // 5. TEXT_FIELD_WELL (FormInput)
    const { container: inputContainer, unmount: unmountInput } = render(
      <ThemeContext.Provider value={{ ...lightTokens, layoutId: "skeuomorph" }}>
        <FormInput data-testid="well-normal" type="text" aria-label="Normal" />
        <FormInput
          data-testid="well-disabled"
          type="text"
          disabled
          aria-label="Disabled"
        />
        <FormInput
          data-testid="well-hc"
          type="text"
          highContrast
          aria-label="High Contrast"
        />
        <FormInput data-testid="well-range" type="range" aria-label="Range" />
      </ThemeContext.Provider>
    );
    const wellNormal = inputContainer.querySelector(
      '[data-testid="well-normal"]'
    );
    const wellDisabled = inputContainer.querySelector(
      '[data-testid="well-disabled"]'
    );
    const wellHc = inputContainer.querySelector('[data-testid="well-hc"]');
    const wellRange = inputContainer.querySelector(
      '[data-testid="well-range"]'
    );
    expect(wellNormal.getAttribute("data-tactile-bevel")).toBe("sunken");
    expect(wellNormal.style.borderRadius).toBe(
      lightTokens.V.rControl || lightTokens.V.rs
    );
    expect(wellNormal.style.backgroundImage).toContain("0.14");
    expect(wellNormal.style.boxShadow).toContain("inset 0 1px 0");
    expect(wellDisabled.disabled).toBe(true);
    expect(wellDisabled.style.backgroundImage).toMatch(/0\.053(2)?/);
    expect(wellDisabled.style.opacity).toBe("0.6");
    expect(wellHc.style.border).toContain("2px solid");
    expect(wellHc.style.backgroundImage).toBe("none");
    expect(wellHc.style.boxShadow).toBe("none");
    expect(wellRange.getAttribute("data-tactile-bevel")).toBeNull();
    unmountInput();
  });
});
