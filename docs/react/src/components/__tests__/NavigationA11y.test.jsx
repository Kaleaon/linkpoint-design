import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import BottomTabs from "../BottomTabs.jsx";
import PivotHeader, { PIVOT_SECTIONS } from "../PivotHeader.jsx";
import ConsoleFrame from "../ConsoleFrame.jsx";
import SegmentedTabs from "../SegmentedTabs.jsx";
import ScreenBody from "../ScreenBody.jsx";
import { AppContext, AppProvider } from "../../context/AppContext.jsx";
import {
  ThemeContext,
  ThemeTokensContext,
  ThemeRuntimeContext,
  ThemeProvider,
} from "../../context/ThemeContext.jsx";
import { ShellContext } from "../../context/ShellContext.jsx";
import { computeThemeTokens } from "../../theme/computeTheme.js";

const baseState = {
  screen: "Chat",
  layout: "terminal",
  palette: "ink",
  device: "and",
  menu: null,
  flOpen: {},
  flMin: {},
  dialog: null,
  unreads: { Chat: 0, Radar: 0 },
  lindenBalance: 4250,
  exchangeRate: 248.5,
  cacheCleared: {},
  prefs: { cacheLimit: 512, cacheLoc: "Internal" },
  toggles: { mediaAuto: false, autoresponse: false },
  pinned: {},
  dismissed: {},
  tabs: { Chat: "IM", Friends: "ALL" },
  chip: "Nyx Vaher",
  lures: {},
  lureState: {},
};

function makeActions() {
  return {
    setMenu: vi.fn(),
    setScreen: vi.fn(),
    notify: vi.fn(),
    setTab: vi.fn(),
    setChip: vi.fn(),
    openSearch: vi.fn(),
    cTap: vi.fn(),
    allGrids: vi.fn(() => []),
    getEventBus: vi.fn(() => ({
      getLogs: () => [],
      dispatch: () => {},
      dispatchIntent: () => {},
    })),
  };
}

function renderWithTheme(
  ui,
  {
    stateOverrides = {},
    actions = makeActions(),
    themeOverrides = {},
    runtimeOverrides = {},
  } = {}
) {
  const state = { ...baseState, ...stateOverrides };
  const computed = computeThemeTokens({
    layout: state.layout,
    palette: state.palette,
    screen: state.screen,
    device: state.device,
  });
  const tokens = { ...computed, ...themeOverrides };
  const runtime = {
    norm: true,
    scr: state.screen,
    split: false,
    d: { split: false },
    ...runtimeOverrides,
  };

  return {
    actions,
    tokens,
    ...render(
      <AppContext.Provider value={{ state, actions }}>
        <ThemeRuntimeContext.Provider value={runtime}>
          <ThemeTokensContext.Provider value={tokens}>
            <ThemeContext.Provider value={{ ...tokens, ...runtime }}>
              <ShellContext.Provider value={{ openThemeStudio: vi.fn() }}>
                {ui}
              </ShellContext.Provider>
            </ThemeContext.Provider>
          </ThemeTokensContext.Provider>
        </ThemeRuntimeContext.Provider>
      </AppContext.Provider>
    ),
  };
}

describe("Unified Navigation Accessibility (WCAG 2.2 Level A)", () => {
  describe("BottomTabs", () => {
    it("renders semantic buttons inside <nav>, supports roving arrow/Home/End keys, and omits active state on Search", () => {
      const { actions } = renderWithTheme(<BottomTabs />, {
        stateOverrides: { screen: "Chat", layout: "terminal" },
        themeOverrides: { nav: "tabs", immersive: false },
      });

      const nav = screen.getByRole("navigation", {
        name: "Bottom Tabs Navigation",
      });
      expect(screen.queryByRole("tablist")).toBeNull();
      expect(screen.queryByRole("tabpanel")).toBeNull();

      const buttons = within(nav).getAllByRole("button");
      expect(buttons.length).toBe(5);
      expect(buttons[0].getAttribute("aria-current")).toBe("page");
      expect(buttons[0].getAttribute("tabindex")).toBe("0");
      expect(buttons[1].getAttribute("tabindex")).toBe("-1");
      // Non-color active indicator on flat tab
      expect(buttons[0].style.boxShadow).toContain("inset 0 2px 0");
      expect(buttons[1].style.boxShadow).toBe("");

      // Roving arrow keys move focus without trapping Tab
      buttons[0].focus();
      fireEvent.keyDown(buttons[0], { key: "ArrowRight" });
      expect(document.activeElement).toBe(buttons[1]);
      expect(buttons[1].getAttribute("tabindex")).toBe("0");
      expect(buttons[0].getAttribute("tabindex")).toBe("-1");

      fireEvent.keyDown(buttons[1], { key: "End" });
      expect(document.activeElement).toBe(buttons[buttons.length - 1]);

      fireEvent.keyDown(buttons[buttons.length - 1], { key: "Home" });
      expect(document.activeElement).toBe(buttons[0]);

      fireEvent.keyDown(buttons[0], { key: "ArrowLeft" });
      expect(document.activeElement).toBe(buttons[buttons.length - 1]);

      // Enter activates the focused destination
      fireEvent.keyDown(buttons[buttons.length - 1], { key: "Enter" });
      expect(actions.setScreen).toHaveBeenCalled();
    });

    it("marks zero items active on non-tab screens like Search and renders non-color indicator on capsule tabs", () => {
      const { unmount } = renderWithTheme(<BottomTabs />, {
        stateOverrides: { screen: "Search", layout: "terminal" },
        themeOverrides: { nav: "tabs", immersive: false },
      });

      const nav = screen.getByRole("navigation", {
        name: "Bottom Tabs Navigation",
      });
      const buttons = within(nav).getAllByRole("button");
      const activeBtns = buttons.filter(
        (b) => b.getAttribute("aria-current") === "page"
      );
      expect(activeBtns).toHaveLength(0);
      // First button stays keyboard-reachable
      expect(buttons[0].getAttribute("tabindex")).toBe("0");
      unmount();

      renderWithTheme(<BottomTabs />, {
        stateOverrides: {
          screen: "Chat",
          layout: "modern_glass",
          palette: "liquid_glass",
        },
        themeOverrides: { nav: "tabs", immersive: false },
      });
      const capsuleNav = screen.getByRole("navigation", {
        name: "Bottom Tabs Navigation",
      });
      const activeCapsule = within(capsuleNav).getByRole("button", {
        name: /CHAT/i,
      });
      expect(activeCapsule.getAttribute("aria-current")).toBe("page");
      expect(activeCapsule.style.boxShadow).toContain("inset 0 -2px 0");
    });
  });

  describe("PivotHeader", () => {
    it("exposes exactly 5 semantic buttons in <nav>, hides outer wrap clones, removes region tabIndex, and shows non-color underline", () => {
      const { actions } = renderWithTheme(<PivotHeader />, {
        stateOverrides: { screen: "Chat", layout: "metro", palette: "metro" },
      });

      const region = screen.getByRole("region");
      expect(region.getAttribute("tabindex")).toBeNull();
      expect(screen.queryByRole("tablist")).toBeNull();
      expect(screen.queryByRole("tab")).toBeNull();

      const nav = screen.getByRole("navigation", { name: "Pivot Navigation" });
      const buttons = within(nav).getAllByRole("button");
      expect(buttons).toHaveLength(PIVOT_SECTIONS.length);

      // Outer wrap clones are hidden from assistive tech and non-focusable
      const hiddenClones = nav.querySelectorAll('[aria-hidden="true"]');
      expect(hiddenClones).toHaveLength(PIVOT_SECTIONS.length * 2);
      hiddenClones.forEach((clone) => {
        expect(clone.tagName).toBe("SPAN");
        expect(clone.getAttribute("tabindex")).toBeNull();
      });

      // Active button has aria-current="page" and a visible bottom border rule
      const activeBtn = buttons.find(
        (b) => b.getAttribute("aria-current") === "page"
      );
      expect(activeBtn).toBeTruthy();
      expect(activeBtn.textContent).toBe("chat");
      expect(activeBtn.getAttribute("tabindex")).toBe("0");
      expect(activeBtn.style.borderBottom).toContain("2px solid");
      expect(activeBtn.style.borderBottom).not.toContain("transparent");

      // ArrowRight steps to next section and moves focus
      activeBtn.focus();
      fireEvent.keyDown(activeBtn, { key: "ArrowRight" });
      expect(actions.setScreen).toHaveBeenCalled();
    });
  });

  describe("ConsoleFrame", () => {
    it("emits aria-current='page' on active primary button, aria-current='true' on active sub-view, and renders non-color borders", () => {
      render(
        <AppProvider>
          <ThemeProvider>
            <ConsoleFrame />
          </ThemeProvider>
        </AppProvider>
      );

      const nav = screen.getByRole("navigation", {
        name: "Console Navigation",
      });
      const buttons = within(nav).getAllByRole("button");
      expect(buttons.length).toBeGreaterThan(5);

      const activePrimary = buttons.filter(
        (b) => b.getAttribute("aria-current") === "page"
      );
      expect(activePrimary).toHaveLength(1);
      expect(activePrimary[0].style.borderLeft).toContain("4px solid");

      const activeSub = buttons.filter(
        (b) => b.getAttribute("aria-current") === "true"
      );
      expect(activeSub).toHaveLength(1);
      expect(activeSub[0].style.borderLeft).toContain("3px solid");

      // Vertical roving navigation moves focus with ArrowDown
      activePrimary[0].focus();
      fireEvent.keyDown(activePrimary[0], { key: "ArrowDown" });
      expect(document.activeElement).not.toBe(activePrimary[0]);
      expect(nav.contains(document.activeElement)).toBe(true);
    });
  });

  describe("TabGroup, SegmentedTabs, and ScreenBody", () => {
    it("every emitted aria-controls on Chat resolves to a live tabpanel and inactive tabs omit dangling aria-controls", () => {
      const { container } = renderWithTheme(<ScreenBody />, {
        stateOverrides: { screen: "Chat", tabs: { Chat: "IM" } },
      });

      const allControlling = container.querySelectorAll(
        '[role="tab"][aria-controls]'
      );
      expect(allControlling.length).toBeGreaterThan(0);
      allControlling.forEach((el) => {
        const targetId = el.getAttribute("aria-controls");
        const target = document.getElementById(targetId);
        expect(target, `aria-controls="${targetId}" must resolve`).toBeTruthy();
        expect(target.getAttribute("role")).toBe("tabpanel");
      });

      // Inactive subnav tabs omit aria-controls
      const subnavList = screen.getByRole("tablist", { name: "View Filters" });
      const subTabs = within(subnavList).getAllByRole("tab");
      const inactiveSubTabs = subTabs.filter(
        (t) => t.getAttribute("aria-selected") === "false"
      );
      expect(inactiveSubTabs.length).toBe(2);
      inactiveSubTabs.forEach((t) => {
        expect(t.getAttribute("aria-controls")).toBeNull();
      });
    });

    it("does not mount an unlabelled role='tabpanel' in ScreenBody when a screen has no sub-views", () => {
      renderWithTheme(<ScreenBody />, {
        stateOverrides: { screen: "More" },
        runtimeOverrides: { scr: "More" },
      });

      expect(screen.queryByRole("tablist")).toBeNull();
      expect(screen.queryByRole("tabpanel")).toBeNull();
    });

    it("SegmentedTabs renders non-color active indicators in fill, text, and pivot variants", () => {
      for (const seg of ["fill", "text", "pivot"]) {
        const { unmount } = renderWithTheme(<SegmentedTabs />, {
          stateOverrides: { screen: "Chat", tabs: { Chat: "IM" } },
          themeOverrides: {
            LK: { seg, chips: true, card: "box", gap: "9px" },
            isFloat: false,
          },
        });

        const activeTab = screen
          .getAllByRole("tab")
          .find((t) => t.getAttribute("aria-selected") === "true");
        expect(activeTab).toBeTruthy();
        if (seg === "fill") {
          expect(activeTab.style.borderBottom).toContain("2px solid");
        } else {
          expect(activeTab.style.boxShadow).toContain("inset 0 -2px 0");
        }
        unmount();
      }
    });
  });
});
