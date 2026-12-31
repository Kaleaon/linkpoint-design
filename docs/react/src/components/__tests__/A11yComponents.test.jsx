import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import RailNav from "../RailNav.jsx";
import BottomTabs from "../BottomTabs.jsx";
import FloatersDesktop from "../FloatersDesktop.jsx";
import ConsoleFrame from "../ConsoleFrame.jsx";
import MenuBar from "../MenuBar.jsx";
import { AppContext } from "../../context/AppContext.jsx";
import { ThemeContext } from "../../context/ThemeContext.jsx";

const baseState = {
  screen: "Chat",
  layout: "terminal",
  palette: "ink",
  tabs: { Chat: "LOCAL", Friends: "ALL", Diagnostics: "AGNI" },
  invOpen: { Objects: true },
  dismissed: {},
  pinned: {},
  flOpen: { Chat: true, Radar: true },
  flMin: {},
  flZ: ["Chat", "Radar"],
  cDock: ["fly", "sit", "snap"],
  cTog: {},
  cEdit: false,
  cPad: true,
  cRun: false,
  cHeld: "",
  cCam: "ORBIT",
  cHdg: 0,
  cPitch: 0,
  cDrag: false,
  menu: null,
  prefs: {
    draw: "high",
    quality: "ultra",
    fps: "60fps",
    cacheLimit: 512,
    cacheLoc: "Internal storage",
  },
  toggles: {},
};

const baseTheme = {
  V: {
    surf: "#111",
    surf2: "#222",
    outv: "#333",
    pri: "#00f",
    priC: "#00a",
    onpriC: "#fff",
    ink: "#fff",
    ink2: "#aaa",
    rp: "8px",
    rs: "4px",
    navr: "4px",
    sec: "#555",
    sec2: "#444",
    bg: "#000",
    gnd: "#222",
    gnd2: "#111",
    sky1: "#003",
    sky2: "#005",
    err: "#f00",
  },
  t: { font: "sans-serif", dfont: "monospace" },
  d: { split: false },
  ink: () => "#ffffff",
  nav: "rail",
  immersive: false,
  isFloat: true,
  isSweepDesk: false,
  consoleScene: false,
  C: {
    bar: 32,
    wide: true,
    gap: 4,
    rail: 104,
    cur: 16,
    foot: 24,
    dock: 40,
    rad: 8,
  },
};

function renderComponent(
  ui,
  stateOverrides = {},
  themeOverrides = {},
  actionOverrides = {}
) {
  const state = { ...baseState, ...stateOverrides };
  const theme = { ...baseTheme, ...themeOverrides };
  const setScreen = vi.fn();
  const setMenu = vi.fn();
  const flToggle = vi.fn();
  const flClose = vi.fn();
  const cPress = vi.fn();
  const cTap = vi.fn();
  const dispatchIntent = vi.fn((type, payload) => {
    if (type === "FLOATER_MINIMIZE" || type === "FLOATER_TOGGLE") {
      flToggle(payload?.id);
    } else if (type === "FLOATER_CLOSE") {
      flClose(payload?.id);
    }
  });
  const actions = {
    setScreen,
    setMenu,
    flToggle,
    flClose,
    cPress,
    cTap,
    dispatchIntent,
    flFocus: vi.fn(),
    flR: () => ({ x: 0, y: 0, w: 200, h: 200 }),
    notify: vi.fn(),
    allGrids: () => [{ key: "agni", label: "Agni" }],
    ...actionOverrides,
  };

  const utils = render(
    <AppContext.Provider value={{ state, actions }}>
      <ThemeContext.Provider value={theme}>{ui}</ThemeContext.Provider>
    </AppContext.Provider>
  );

  return { ...utils, actions };
}

describe("Keyboard Accessibility in Refactored Controls", () => {
  it("RailNav items have role=button, tabIndex=0, and trigger navigation on Enter/Space", () => {
    const { actions } = renderComponent(<RailNav />, {}, { nav: "rail" });
    const chatBtn = screen.getByRole("button", { name: "CHAT" });
    expect(chatBtn.getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(chatBtn, { key: "Enter" });
    expect(actions.setScreen).toHaveBeenCalledWith("Chat");

    fireEvent.keyDown(chatBtn, { key: " " });
    expect(actions.setScreen).toHaveBeenCalledWith("Chat");
  });

  it("BottomTabs items have role=button, aria-current='page', tabIndex=0, and trigger navigation on Enter/Space", () => {
    const { actions } = renderComponent(<BottomTabs />, {}, { nav: "tabs" });
    const chatBtn = screen.getByRole("button", { name: /CHAT/i });
    expect(chatBtn.getAttribute("tabindex")).toBe("0");
    expect(chatBtn.getAttribute("aria-current")).toBe("page");

    fireEvent.keyDown(chatBtn, { key: "Enter" });
    expect(actions.setScreen).toHaveBeenCalledWith("Chat");

    fireEvent.keyDown(chatBtn, { key: " " });
    expect(actions.setScreen).toHaveBeenCalledWith("Chat");
  });

  // Modern Glass renders an inset floating frosted capsule tab bar across all
  // palettes (palette-decoupled layout contract), while non-frosted TABS layouts
  // keep their own tab bar treatment regardless of palette.
  it("BottomTabs renders an inset floating capsule for Modern Glass + Liquid Glass", () => {
    const { container } = renderComponent(
      <BottomTabs />,
      { layout: "modern_glass", palette: "liquid_glass" },
      { nav: "tabs" }
    );
    const nav = container.querySelector("nav");
    expect(nav.style.borderRadius).toBe("999px");
    expect(nav.style.marginLeft).toBe("12px");
    expect(nav.style.marginBottom).toBe("12px");
  });

  it("BottomTabs renders an inset floating capsule for Modern Glass + Liquid Glass Dark", () => {
    const { container } = renderComponent(
      <BottomTabs />,
      { layout: "modern_glass", palette: "liquid_glass_dark" },
      { nav: "tabs" }
    );
    expect(container.querySelector("nav").style.borderRadius).toBe("999px");
  });

  it("BottomTabs renders an inset floating frosted capsule for Modern Glass with non-Liquid-Glass palettes", () => {
    const { container } = renderComponent(
      <BottomTabs />,
      { layout: "modern_glass", palette: "ink" },
      { nav: "tabs" }
    );
    const nav = container.querySelector("nav");
    expect(nav.style.borderRadius).toBe("999px");
    expect(nav.style.marginLeft).toBe("12px");
    expect(nav.style.marginBottom).toBe("12px");
    expect(nav.style.backdropFilter).toContain("blur(20px)");
  });

  it("BottomTabs keeps the flat bar for Liquid Glass on any other TABS layout", () => {
    const { container } = renderComponent(
      <BottomTabs />,
      { layout: "terminal", palette: "liquid_glass" },
      { nav: "tabs" }
    );
    const nav = container.querySelector("nav");
    expect(nav.style.borderRadius).toBe("");
    expect(nav.style.marginBottom).toBe("");
  });

  it("FloatersDesktop HUD close button and window controls respond to keyboard focus and keypresses", () => {
    const { actions } = renderComponent(<FloatersDesktop />);
    const closeHudBtn = screen.getByRole("button", {
      name: "Close Camera HUD",
    });
    expect(closeHudBtn.getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(closeHudBtn, { key: "Enter" });
    expect(screen.queryByText("CAMERA CONTROLS")).toBeNull();

    const minBtns = screen.getAllByRole("button", { name: "Minimize" });
    expect(minBtns[0].getAttribute("tabindex")).toBe("0");
    fireEvent.keyDown(minBtns[0], { key: "Enter" });
    expect(actions.flToggle).toHaveBeenCalled();
  });

  it("ConsoleFrame rail buttons and dock slots support keyboard focus and keypresses", () => {
    const { actions } = renderComponent(
      <ConsoleFrame />,
      {},
      { isConsole: true }
    );
    const chatRailBtn = screen.getByRole("button", { name: "CHAT" });
    expect(chatRailBtn.getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(chatRailBtn, { key: "Enter" });
    expect(actions.cTap).toHaveBeenCalledWith("Chat");
  });

  it("MenuBar headers and dropdown items support keyboard focus and state toggling", () => {
    const { actions } = renderComponent(
      <MenuBar />,
      { menu: "Edit" },
      { isFloat: true }
    );
    const editMenuBtn =
      screen.queryByRole("menuitem", { name: /^Edit/i }) ||
      screen.getByRole("button", { name: /Edit/i });
    expect(editMenuBtn.getAttribute("tabindex")).toBe("0");
    expect(editMenuBtn.getAttribute("aria-expanded")).toBe("true");

    const preferenceItem =
      screen.queryByRole("menuitem", { name: /Preferences…/i }) ||
      screen.getByRole("button", { name: /Preferences…/i });
    expect(preferenceItem.getAttribute("tabindex")).toMatch(/^(0|-1)$/);

    fireEvent.keyDown(preferenceItem, { key: "Enter" });
    expect(actions.flFocus).toHaveBeenCalledWith("Settings");
  });
});
