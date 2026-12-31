import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import TileNav from "../TileNav.jsx";
import RailNav from "../RailNav.jsx";
import BottomTabs from "../BottomTabs.jsx";
import { AppContext, AppProvider, useApp } from "../../context/AppContext.jsx";
import {
  ThemeContext,
  ThemeProvider,
  useTheme,
} from "../../context/ThemeContext.jsx";
import { deviceForViewport } from "../../hooks/useAppState.js";
import { computeThemeRuntime } from "../../theme/computeTheme.js";
import { DEVICES } from "../../theme/constants.js";
import { NAV_ALL, TABS_NAV_IDS } from "../../data/content.js";

const mockTheme = {
  V: {
    bg: "#000000",
    surf: "#1A1A1A",
    surf2: "#222222",
    outv: "#333333",
    pri: "#00AEEF",
    priC: "#003B54",
    onpri: "#000000",
    onpriC: "#FFFFFF",
    ink: "#FFFFFF",
    ink2: "#AAAAAA",
    bdg: "#00AEEF",
    onbdg: "#000000",
    navr: "4px",
  },
  t: { font: "Segoe UI, sans-serif", dfont: "Segoe UI, sans-serif" },
  immersive: false,
};

function setViewport(width, height) {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    writable: true,
    value: height,
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("deviceForViewport breakpoints", () => {
  it("maps 320x533 and compact viewports to flip while preserving ios, and, fold, tab, and desk", () => {
    expect(deviceForViewport(320, 533)).toBe("flip");
    expect(deviceForViewport(360, 640)).toBe("flip");
    expect(deviceForViewport(380, 600)).toBe("flip");
    expect(deviceForViewport(393, 852)).toBe("ios");
    expect(deviceForViewport(412, 892)).toBe("and");
    expect(deviceForViewport(840, 880)).toBe("fold");
    expect(deviceForViewport(1194, 834)).toBe("tab");
    expect(deviceForViewport(1440, 900)).toBe("desk");
  });

  it("reads window.innerWidth and window.innerHeight when called with no arguments", () => {
    setViewport(320, 533);
    expect(deviceForViewport()).toBe("flip");

    setViewport(393, 852);
    expect(deviceForViewport()).toBe("ios");

    setViewport(412, 892);
    expect(deviceForViewport()).toBe("and");
  });
});

describe("computeThemeRuntime and navMode on keypad flip devices", () => {
  const cf = () => ({
    bar: 32,
    wide: false,
    gap: 4,
    rail: 104,
    cur: 16,
    foot: 24,
    dock: 40,
    rad: 8,
  });

  it("exposes isKeypad=true, d===DEVICES.flip, and forces nav='tabs' across layouts", () => {
    for (const layout of ["metro", "lcars", "swiss_grid", "terminal"]) {
      const runtime = computeThemeRuntime(
        { device: "flip", layout, screen: "Chat", cond: "normal" },
        cf
      );
      expect(runtime.d).toBe(DEVICES.flip);
      expect(runtime.isKeypad).toBe(true);
      expect(runtime.nav).toBe("tabs");
    }
  });

  it("exposes isKeypad=false on non-keypad devices and preserves layout nav", () => {
    const metroIos = computeThemeRuntime(
      { device: "ios", layout: "metro", screen: "Chat", cond: "normal" },
      cf
    );
    expect(metroIos.d).toBe(DEVICES.ios);
    expect(metroIos.isKeypad).toBe(false);
    expect(metroIos.nav).toBe("tiles");

    const desktopRuntime = computeThemeRuntime(
      { device: "desk", layout: "metro", screen: "Chat", cond: "normal" },
      cf
    );
    expect(desktopRuntime.isKeypad).toBe(false);
    expect(desktopRuntime.nav).toBe("floaters");
  });

  it("renders BottomTabs instead of TileNav or RailNav on a 320x533 viewport", () => {
    setViewport(320, 533);

    function Harness() {
      const { actions, navMode } = useApp();
      const { d, isKeypad, nav } = useTheme();
      return (
        <div>
          <button type="button" onClick={() => actions.setLayout("metro")}>
            Switch Metro
          </button>
          <span data-testid="device-name">{d.name}</span>
          <span data-testid="is-keypad">{String(isKeypad)}</span>
          <span data-testid="nav-mode">{nav}</span>
          <span data-testid="hook-nav-mode">{navMode()}</span>
          <RailNav />
          <BottomTabs />
          <TileNav />
        </div>
      );
    }

    render(
      <AppProvider>
        <ThemeProvider>
          <Harness />
        </ThemeProvider>
      </AppProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Switch Metro" }));

    expect(screen.getByTestId("device-name").textContent).toBe(
      DEVICES.flip.name
    );
    expect(screen.getByTestId("is-keypad").textContent).toBe("true");
    expect(screen.getByTestId("nav-mode").textContent).toBe("tabs");
    expect(screen.getByTestId("hook-nav-mode").textContent).toBe("tabs");
    const bottomNav = screen.getByRole("navigation", {
      name: "Bottom Tabs Navigation",
    });
    expect(bottomNav).toBeTruthy();
    expect(bottomNav.querySelectorAll("button")).toHaveLength(
      TABS_NAV_IDS.length
    );
    expect(
      screen.queryByRole("navigation", { name: "Tile Navigation" })
    ).toBeNull();
    expect(
      screen.queryByRole("navigation", { name: "Rail Navigation" })
    ).toBeNull();
  });
});

describe("TileNav scrollable container, scrollIntoView, and roving focus", () => {
  it("enables horizontal scroll snap and 68px minimum width on all 5 primary tiles with aria-current", () => {
    render(
      <AppContext.Provider
        value={{
          state: { screen: "Map" },
          actions: { setScreen: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={{ ...mockTheme, nav: "tiles" }}>
          <TileNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const nav = screen.getByRole("navigation", { name: "Tile Navigation" });
    expect(nav.style.overflowX).toBe("auto");
    expect(nav.style.overflowY).toBe("hidden");
    expect(nav.style.scrollSnapType).toBe("x proximity");

    const buttons = within(nav).getAllByRole("button");
    expect(buttons).toHaveLength(NAV_ALL.length);

    buttons.forEach((btn) => {
      expect(btn.style.flex).toBe("0 0 auto");
      expect(btn.style.minWidth).toBe("68px");
      expect(btn.style.height).toBe("64px");
      expect(btn.style.scrollSnapAlign).toBe("start");
      expect(btn.style.borderRadius).toBe(mockTheme.V.navr);
    });

    const mapBtn = within(nav).getByRole("button", { name: "Go to Map" });
    const chatBtn = within(nav).getByRole("button", { name: "Go to Chat" });
    expect(mapBtn.getAttribute("aria-current")).toBe("page");
    expect(chatBtn.getAttribute("aria-current")).toBeNull();
  });

  it("scrolls active tile into view with smooth or instant behavior based on prefers-reduced-motion", () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    const matchMediaSpy = vi
      .spyOn(window, "matchMedia")
      .mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

    const { rerender } = render(
      <AppContext.Provider
        value={{ state: { screen: "Chat" }, actions: { setScreen: vi.fn() } }}
      >
        <ThemeContext.Provider value={{ ...mockTheme, nav: "tiles" }}>
          <TileNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    scrollSpy.mockClear();

    rerender(
      <AppContext.Provider
        value={{
          state: { screen: "Settings" },
          actions: { setScreen: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={{ ...mockTheme, nav: "tiles" }}>
          <TileNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });

    // Now verify instant scrolling under prefers-reduced-motion: reduce
    matchMediaSpy.mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    scrollSpy.mockClear();

    render(
      <AppContext.Provider
        value={{ state: { screen: "Parcel" }, actions: { setScreen: vi.fn() } }}
      >
        <ThemeContext.Provider value={{ ...mockTheme, nav: "tiles" }}>
          <TileNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: "instant",
      block: "nearest",
      inline: "nearest",
    });

    delete Element.prototype.scrollIntoView;
  });

  it("supports ArrowRight, ArrowLeft, Home, and End roving focus", () => {
    render(
      <AppContext.Provider
        value={{ state: { screen: "Chat" }, actions: { setScreen: vi.fn() } }}
      >
        <ThemeContext.Provider value={{ ...mockTheme, nav: "tiles" }}>
          <TileNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const nav = screen.getByRole("navigation", { name: "Tile Navigation" });
    const buttons = within(nav).getAllByRole("button");

    expect(buttons[0].getAttribute("tabindex")).toBe("0");
    expect(buttons[1].getAttribute("tabindex")).toBe("-1");

    buttons[0].focus();
    fireEvent.keyDown(buttons[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons[1].getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(buttons[1], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(buttons[0], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);

    fireEvent.keyDown(buttons[buttons.length - 1], { key: "Home" });
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(buttons[0], { key: "End" });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
  });
});

describe("RailNav vertical scroll container and roving focus", () => {
  it("enables vertical scrolling with flexShrink: 0 on brand header and all 12 buttons", () => {
    render(
      <AppContext.Provider
        value={{ state: { screen: "Chat" }, actions: { setScreen: vi.fn() } }}
      >
        <ThemeContext.Provider value={{ ...mockTheme, nav: "rail" }}>
          <RailNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const nav = screen.getByRole("navigation", { name: "Rail Navigation" });
    expect(nav.style.overflowY).toBe("auto");
    expect(["0", "0px"]).toContain(nav.style.minHeight);
    expect(nav.style.maxHeight).toBe("100%");
    expect(nav.style.overscrollBehavior).toBe("contain");

    const brandHeader = nav.firstElementChild;
    expect(brandHeader.style.flexShrink).toBe("0");

    const buttons = within(nav).getAllByRole("button");
    expect(buttons).toHaveLength(NAV_ALL.length);
    buttons.forEach((btn) => {
      expect(btn.style.flexShrink).toBe("0");
    });
  });

  it("supports ArrowDown, ArrowUp, Home, and End roving focus", () => {
    render(
      <AppContext.Provider
        value={{ state: { screen: "Chat" }, actions: { setScreen: vi.fn() } }}
      >
        <ThemeContext.Provider value={{ ...mockTheme, nav: "rail" }}>
          <RailNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const nav = screen.getByRole("navigation", { name: "Rail Navigation" });
    const buttons = within(nav).getAllByRole("button");

    expect(buttons[0].getAttribute("tabindex")).toBe("0");
    expect(buttons[1].getAttribute("tabindex")).toBe("-1");

    buttons[0].focus();
    fireEvent.keyDown(buttons[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons[1].getAttribute("tabindex")).toBe("0");

    fireEvent.keyDown(buttons[1], { key: "ArrowUp" });
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(buttons[0], { key: "ArrowUp" });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);

    fireEvent.keyDown(buttons[buttons.length - 1], { key: "Home" });
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(buttons[0], { key: "End" });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
  });
});
