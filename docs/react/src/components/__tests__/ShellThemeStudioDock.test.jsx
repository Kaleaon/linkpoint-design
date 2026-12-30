import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import Header from "../Header.jsx";
import PivotHeader from "../PivotHeader.jsx";
import MenuBar from "../MenuBar.jsx";
import BottomTabs from "../BottomTabs.jsx";
import DeviceFrame from "../DeviceFrame.jsx";
import Map from "../../screens/Map.jsx";
import Login from "../../screens/Login.jsx";
import Search from "../../screens/Search.jsx";
import { AppContext } from "../../context/AppContext.jsx";
import { ThemeContext } from "../../context/ThemeContext.jsx";
import { ShellContext } from "../../context/ShellContext.jsx";

const baseV = {
  pri: "#6cff9a",
  onpri: "#0a1112",
  priC: "#1b2a2d",
  onpriC: "#d7ffe4",
  sec: "#8ad0b0",
  sec2: "#55a080",
  bg: "#0a1112",
  surf: "#101a1c",
  surf2: "#1b2a2d",
  ink: "#d7f5e6",
  ink2: "#a7c8bc",
  outv: "#365047",
  ok: "#6cff9a",
  onok: "#0a1112",
  err: "#ff6c6c",
  rs: "4px",
  rp: "6px",
  rl: "8px",
  navr: "4px",
  tls: ".12em",
  bdg: "#ff6c6c",
  onbdg: "#ffffff",
};

const baseT = {
  font: "Inter, sans-serif",
  dfont: "JetBrains Mono, monospace",
};

const makeState = (overrides = {}) => ({
  layout: "terminal",
  palette: "ink",
  device: "ios",
  screen: "Friends",
  cond: "normal",
  tabs: { Chat: "LOCAL", Friends: "ALL", Diagnostics: "AGNI", Map: "WORLD" },
  prefs: { cacheLimit: 512, cacheLoc: "Internal", draw: "128m" },
  toggles: { mediaAuto: false, shadows: true, battery: false },
  dismissed: {},
  pinned: {},
  muted: [],
  invItems: [],
  invOpen: {},
  cacheCleared: {},
  lindenBalance: 4250,
  exchangeRate: 248.5,
  menu: null,
  flOpen: { Chat: true },
  flMin: {},
  loginMode: "grid",
  loginGrid: "agni",
  storedAccounts: [],
  searchTab: "FRIENDS",
  searchQuery: "",
  searchState: {},
  ...overrides,
});

const makeActions = (overrides = {}) => ({
  openSearch: vi.fn(),
  notify: vi.fn(),
  setScreen: vi.fn(),
  setMenu: vi.fn(),
  flFocus: vi.fn(),
  flToggle: vi.fn(),
  teleportToRegion: vi.fn(),
  saveLandmark: vi.fn(),
  allGrids: () => [{ key: "agni", label: "Second Life (Agni)" }],
  setLoginMode: vi.fn(),
  setLoginGrid: vi.fn(),
  openAddGrid: vi.fn(),
  setLoginAvatarName: vi.fn(),
  setLoginPassword: vi.fn(),
  saveAccountProfile: vi.fn(),
  connectLogin: vi.fn(),
  setSearchTab: vi.fn(),
  setSearchQuery: vi.fn(),
  startIm: vi.fn(),
  ...overrides,
});

describe("Docked Theme Studio Trigger & Target Size Compliance", () => {
  it.each(["stack", "sweep", "rule", "editorial"])(
    "docks Open Theme Studio in Header (%s) with >=44px mobile targets and calls openThemeStudio",
    (headLook) => {
      const openThemeStudio = vi.fn();
      const state = makeState({ device: "ios", screen: "Friends" });
      const actions = makeActions();
      const theme = {
        V: baseV,
        t: baseT,
        headLook,
        condPack: null,
        scr: "Friends",
        isConsole: false,
      };

      render(
        <AppContext.Provider value={{ state, actions }}>
          <ThemeContext.Provider value={theme}>
            <ShellContext.Provider value={{ openThemeStudio }}>
              <Header />
            </ShellContext.Provider>
          </ThemeContext.Provider>
        </AppContext.Provider>
      );

      const accountBtn = screen.getByTestId("topbar_action_account");
      const addFriendBtn = screen.getByRole("button", { name: "ADD FRIEND" });
      const searchBtn = screen.getByRole("button", { name: "SEARCH" });

      for (const btn of [accountBtn, addFriendBtn, searchBtn]) {
        expect(btn.tagName).toBe("BUTTON");
        expect(btn.style.minWidth).toBe("44px");
        expect(btn.style.minHeight).toBe("44px");
        expect(btn.style.position).not.toBe("absolute");
      }

      fireEvent.click(accountBtn);
      const themeBtn = screen.getByTestId("topbar_account_appearance");
      expect(themeBtn.style.minHeight).toBe("44px");
      fireEvent.click(themeBtn);
      expect(openThemeStudio).toHaveBeenCalledTimes(1);

      fireEvent.click(accountBtn);
      const themeBtnAgain = screen.getByTestId("topbar_account_appearance");
      fireEvent.keyDown(themeBtnAgain, { key: "Enter" });
      expect(openThemeStudio).toHaveBeenCalledTimes(2);
    }
  );

  it("docks Open Theme Studio in PivotHeader and opens on click/Space", () => {
    const openThemeStudio = vi.fn();
    const state = makeState({ device: "ios", layout: "metro", screen: "Chat" });
    const actions = makeActions();
    const theme = {
      V: baseV,
      t: baseT,
      headLook: "pivot",
      condPack: null,
      scr: "Chat",
      isConsole: false,
    };

    render(
      <AppContext.Provider value={{ state, actions }}>
        <ThemeContext.Provider value={theme}>
          <ShellContext.Provider value={{ openThemeStudio }}>
            <PivotHeader subtitle="> local chat" />
          </ShellContext.Provider>
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const themeBtn = screen.getByRole("button", { name: "Open Theme Studio" });
    expect(themeBtn.style.minWidth).toBe("44px");
    expect(themeBtn.style.minHeight).toBe("44px");

    fireEvent.click(themeBtn);
    fireEvent.keyDown(themeBtn, { key: " " });
    expect(openThemeStudio).toHaveBeenCalledTimes(2);
  });

  it("docks Open Theme Studio on the trailing right side of desktop MenuBar", () => {
    const openThemeStudio = vi.fn();
    const state = makeState({ device: "desk" });
    const actions = makeActions();
    const theme = {
      V: baseV,
      t: baseT,
      ink: () => "#0a1112",
      isFloat: true,
      isSweepDesk: false,
    };

    render(
      <AppContext.Provider value={{ state, actions }}>
        <ThemeContext.Provider value={theme}>
          <ShellContext.Provider value={{ openThemeStudio }}>
            <MenuBar />
          </ShellContext.Provider>
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const themeBtn = screen.getByRole("button", { name: "Open Theme Studio" });
    expect(themeBtn.style.minWidth).toBe("24px");
    expect(themeBtn.style.minHeight).toBe("24px");

    fireEvent.click(themeBtn);
    fireEvent.keyDown(themeBtn, { key: "Enter" });
    expect(openThemeStudio).toHaveBeenCalledTimes(2);
  });

  it("renders fallback Open Theme Studio trigger on bare Login and Search screens", () => {
    const openThemeStudio = vi.fn();
    const theme = {
      V: baseV,
      t: baseT,
      headLook: "none",
      isFloat: false,
      isConsole: false,
    };

    const { unmount } = render(
      <AppContext.Provider
        value={{
          state: makeState({ screen: "Search" }),
          actions: makeActions(),
        }}
      >
        <ThemeContext.Provider value={theme}>
          <ShellContext.Provider value={{ openThemeStudio }}>
            <Search />
          </ShellContext.Provider>
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const searchThemeBtn = screen.getByRole("button", {
      name: "Open Theme Studio",
    });
    expect(searchThemeBtn.style.minWidth).toBe("44px");
    fireEvent.click(searchThemeBtn);
    expect(openThemeStudio).toHaveBeenCalledTimes(1);
    unmount();

    render(
      <AppContext.Provider
        value={{
          state: makeState({ screen: "Login" }),
          actions: makeActions(),
        }}
      >
        <ThemeContext.Provider value={theme}>
          <ShellContext.Provider value={{ openThemeStudio }}>
            <Login />
          </ShellContext.Provider>
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const loginThemeBtn = screen.getByRole("button", {
      name: "Open Theme Studio",
    });
    expect(loginThemeBtn.style.minWidth).toBe("44px");
    fireEvent.click(loginThemeBtn);
    expect(openThemeStudio).toHaveBeenCalledTimes(2);
  });

  it("preserves env(safe-area-inset-bottom) in BottomTabs across flat, capsule, and Pip-Boy variants", () => {
    const variants = [
      { layout: "terminal", palette: "ink" },
      { layout: "modern_glass", palette: "liquid_glass" },
      { layout: "pipboy", palette: "pipboy" },
    ];

    for (const { layout, palette } of variants) {
      const { container, unmount } = render(
        <AppContext.Provider
          value={{
            state: makeState({ layout, palette, screen: "Map" }),
            actions: makeActions(),
          }}
        >
          <ThemeContext.Provider
            value={{ V: baseV, t: baseT, nav: "tabs", immersive: false }}
          >
            <BottomTabs />
          </ThemeContext.Provider>
        </AppContext.Provider>
      );

      const nav = container.querySelector("nav");
      expect(nav).toBeTruthy();
      expect(nav.style.paddingBottom).toContain("env(safe-area-inset-bottom");
      unmount();
    }
  });

  it("enforces flexShrink: 0 and minHeight: 44px on Map footer action buttons", () => {
    render(
      <AppContext.Provider
        value={{
          state: makeState({ screen: "Map" }),
          actions: makeActions(),
        }}
      >
        <Map />
      </AppContext.Provider>
    );

    const teleportBtn = screen.getByRole("button", {
      name: "Teleport to region",
    });
    const bookmarkBtn = screen.getByRole("button", {
      name: "Bookmark location",
    });

    expect(teleportBtn.style.minHeight).toBe("44px");
    expect(teleportBtn.style.flexShrink).toBe("0");
    expect(bookmarkBtn.style.minHeight).toBe("44px");
    expect(bookmarkBtn.style.flexShrink).toBe("0");
    expect(teleportBtn.parentElement.style.flexShrink).toBe("0");
    expect(teleportBtn.parentElement.style.padding).toContain(
      "env(safe-area-inset-bottom"
    );
  });

  it("does not render an absolutely positioned zIndex 1800 Theme Studio FAB in DeviceFrame", () => {
    const { container } = render(
      <AppContext.Provider
        value={{
          state: makeState({
            screen: "Friends",
            customTheme: {
              version: 1,
              active: false,
              name: "Ink",
              colors: baseV,
            },
          }),
          actions: makeActions(),
        }}
      >
        <ThemeContext.Provider
          value={{
            V: baseV,
            t: baseT,
            LK: {
              seg: "fill",
              chips: true,
              card: "box",
              head: "stack",
              gap: "9px",
            },
            ink: () => "#0a1112",
            isFloat: false,
            isConsole: false,
            nav: "tabs",
            immersive: false,
            headLook: "stack",
            condPack: null,
            scr: "Friends",
            norm: true,
            d: { w: 390, h: 844, split: false, desk: false },
          }}
        >
          <DeviceFrame />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const accountBtn = screen.getByTestId("topbar_action_account");
    expect(accountBtn.style.position).not.toBe("absolute");
    expect(accountBtn.style.zIndex).not.toBe("1800");
    expect(
      screen.queryByRole("button", { name: "Open Theme Studio" })
    ).toBeNull();

    const tabpanel = container.querySelector('[role="tabpanel"]');
    expect(tabpanel).toBeTruthy();
    expect(tabpanel.style.overflow).toBe("hidden");
  });
});
