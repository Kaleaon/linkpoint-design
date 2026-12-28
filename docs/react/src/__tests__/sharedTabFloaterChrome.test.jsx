import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { AppContext } from "../context/AppContext.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";
import BottomTabs from "../components/BottomTabs.jsx";
import FloaterWindow from "../components/FloaterWindow.jsx";
import { LAYOUTS, PRIMARY_LAYOUT_KEYS } from "../theme/layouts.js";
import { LAYOUTS as SHARED_LAYOUTS } from "../../../shared/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import { computeThemeTokens } from "../theme/computeTheme.js";
import {
  bottomTabBarStyle,
  bottomTabItemStyle,
  floaterWindowChromeStyle,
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
  const isSweepDesk = layout === "lcars" || tokens.t.nav === "SWEEP";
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
      isRetroOs={isRetroOs}
      isSweepDesk={isSweepDesk}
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
    for (const id of PRIMARY_LAYOUT_KEYS) {
      const jsonDef = lv.layouts.find((item) => item.id === id);
      const reactDef = LAYOUTS[id];
      const sharedDef = SHARED_LAYOUTS[id];

      const expectedPolicy = expectedZeroShadow.has(id)
        ? "none"
        : id === "retro_os"
          ? "bevel"
          : "elevated";

      expect(jsonDef.shadowPolicy).toBe(expectedPolicy);
      expect(reactDef.look.shadowPolicy).toBe(expectedPolicy);
      expect(sharedDef.look.shadowPolicy).toBe(expectedPolicy);
    }
  });

  it("removes LIQUID_GLASS_PALETTES gate and uses shared builders in both BottomTabs.jsx and docs/index.html", () => {
    const bottomTabsSrc = fs.readFileSync(
      path.join(DOCS_DIR, "react/src/components/BottomTabs.jsx"),
      "utf8"
    );
    const indexHtmlSrc = fs.readFileSync(
      path.join(DOCS_DIR, "index.html"),
      "utf8"
    );

    expect(bottomTabsSrc).not.toContain("LIQUID_GLASS_PALETTES");
    expect(bottomTabsSrc).toContain("bottomTabBarStyle");
    expect(bottomTabsSrc).toContain("bottomTabItemStyle");

    expect(indexHtmlSrc).not.toContain("LIQUID_GLASS_PALETTES");
    expect(indexHtmlSrc).not.toMatch(/isCapsuleTabs\s*=/);
    expect(indexHtmlSrc).toContain("bottomTabBarStyle(V, LK, s.layout)");
    expect(indexHtmlSrc).toContain("bottomTabItemStyle(V, LK,");
    expect(indexHtmlSrc).toContain("floaterWindowChromeStyle(V, LK,");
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
      const activeTab = screen.getByRole("tab", { name: /CHAT/i });
      const inactiveTab = screen.getByRole("tab", { name: /FRIENDS/i });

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
      } else if (tokens.LK.card === "frosted" || tokens.LK.card === "soft") {
        expect(expectedBar.borderRadius).toBe("999px");
        expect(expectedBar.backdropFilter).toContain("blur(20px)");
        expect(nav.style.borderRadius).toBe("999px");
        expect(nav.style.backdropFilter).toContain("blur(20px)");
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
        // terminal, press, brutalist, winamp preserve flat top-ruled bar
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
      const activeTab = screen.getByRole("tab", { name: /CHAT/i });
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

  it("preserves bevel floater shadow for retro_os and elevated shadows for other desktop layouts", () => {
    const retroActive = renderFloaterWithLayout("retro_os", true);
    const retroWin = retroActive.container.querySelector(
      '[data-floater-id="Chat"]'
    );
    expect(retroWin.style.boxShadow).toContain("3px 3px 0");
    retroActive.unmount();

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

  it("omits border on tonal material3 floaters and uses daylight shadows on light palettes", () => {
    const lightTokens = computeThemeTokens({
      layout: "material3",
      palette: "material_design",
      screen: "Chat",
      device: "desk",
    });
    const lightActive = floaterWindowChromeStyle(
      lightTokens.V,
      lightTokens.LK,
      {
        isActive: true,
        isShaded: false,
        isSweepDesk: false,
        layoutId: "material3",
      }
    );
    const lightInactive = floaterWindowChromeStyle(
      lightTokens.V,
      lightTokens.LK,
      {
        isActive: false,
        isShaded: false,
        isSweepDesk: false,
        layoutId: "material3",
      }
    );
    expect(lightActive.border).toBe("none");
    expect(lightInactive.border).toBe("none");
    expect(lightActive.boxShadow).toBe("0 10px 26px rgba(0,0,0,.20)");
    expect(lightInactive.boxShadow).toBe("0 4px 12px rgba(0,0,0,.13)");

    const darkTokens = computeThemeTokens({
      layout: "material3",
      palette: "material_design_dark",
      screen: "Chat",
      device: "desk",
    });
    const darkActive = floaterWindowChromeStyle(darkTokens.V, darkTokens.LK, {
      isActive: true,
      isShaded: false,
      isSweepDesk: false,
      layoutId: "material3",
    });
    expect(darkActive.border).toBe("none");
    expect(darkActive.boxShadow).toBe("0 18px 48px rgba(0,0,0,.65)");
  });
});
