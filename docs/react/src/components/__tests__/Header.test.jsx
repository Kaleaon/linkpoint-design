import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Header, {
  HEADER_COLLAPSE_FONT_SCALE,
  HEADER_COLLAPSE_WIDTH_PX,
  shouldCollapseHeaderActions,
} from "../Header.jsx";
import ScreenBody from "../ScreenBody.jsx";
import { AppContext } from "../../context/AppContext.jsx";
import { ThemeContext } from "../../context/ThemeContext.jsx";
import { HEAD } from "../../data/content.js";

const BASE_THEME_CONTEXT = {
  V: {
    bg: "#0b1012",
    surf: "#142024",
    surf2: "#1a2a2f",
    pri: "#00f0ff",
    onpri: "#001014",
    sec: "#6cff9a",
    onsec: "#001014",
    ok: "#6cff9a",
    ink: "#ffffff",
    ink2: "#aaa",
    outv: "#333",
    rs: "4px",
    tls: "0.1em",
  },
  t: { font: "sans-serif", dfont: "monospace" },
  LK: { gap: "8px", card: "box" },
  pad: "12px",
  d: { split: false },
  ink: () => "#ffffff",
  headLook: "stack",
  condPack: null,
  scr: "Transactions",
  norm: true,
  isConsole: false,
};

describe("Header & HEAD Balance Formatting", () => {
  it("formats Linden balance totals and USD estimates in HEAD helper", () => {
    const headData = HEAD(
      "Terminal",
      "Ink",
      {},
      { lindenBalance: 4250, exchangeRate: 248.5 }
    );
    expect(headData.Transactions[0]).toBe("L$ TRANSACTIONS");
    expect(headData.Transactions[1]).toContain(
      "balance L$ 4,250 (~$17.10 USD)"
    );
  });

  it("renders transaction balance header in Header component", () => {
    const mockState = {
      layout: "terminal",
      palette: "ink",
      lindenBalance: 4250,
      exchangeRate: 248.5,
      cacheCleared: {},
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
    };

    render(
      <AppContext.Provider value={{ state: mockState, actions: {} }}>
        <ThemeContext.Provider value={BASE_THEME_CONTEXT}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.getByText("L$ TRANSACTIONS")).toBeTruthy();
    expect(
      screen.getByText(
        "> balance L$ 4,250 (~$17.10 USD) · 14 in the last 30 days"
      )
    ).toBeTruthy();
  });

  it("renders SweepHead action buttons with at least 24x24px targets on desktop", () => {
    const mockState = {
      layout: "lcars",
      palette: "lcars",
      device: "desk",
      cacheCleared: {},
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
    };

    const mockThemeContext = {
      V: {
        pri: "#ff9900",
        onpri: "#000000",
        sec: "#cc99cc",
        onsec: "#000000",
        sec2: "#9999ff",
        bg: "#000000",
        surf2: "#222222",
        ink: "#ffffff",
        ink2: "#cccccc",
        outv: "#444444",
        tls: "0.1em",
      },
      t: { font: "sans-serif", dfont: "monospace" },
      headLook: "sweep",
      condPack: null,
      scr: "Friends",
      isConsole: false,
    };

    render(
      <AppContext.Provider
        value={{ state: mockState, actions: { openSearch: () => {} } }}
      >
        <ThemeContext.Provider value={mockThemeContext}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const buttons = [
      screen.getByRole("button", { name: "ADD FRIEND" }),
      screen.getByRole("button", { name: "SEARCH" }),
      screen.getByRole("button", { name: "Open Theme Studio" }),
    ];

    for (const btn of buttons) {
      expect(btn.style.width).toBe("24px");
      expect(btn.style.height).toBe("24px");
      expect(btn.style.minWidth).toBe("24px");
      expect(btn.style.minHeight).toBe("24px");
      expect(btn.style.display).toBe("flex");
      expect(btn.style.alignItems).toBe("center");
      expect(btn.style.justifyContent).toBe("center");
    }
  });
});

describe("Header unified action slot contract and sub-screen back affordance", () => {
  it("evaluates shouldCollapseHeaderActions against 420px width and 1.3x font scale", () => {
    expect(HEADER_COLLAPSE_WIDTH_PX).toBe(420);
    expect(HEADER_COLLAPSE_FONT_SCALE).toBe(1.3);
    expect(shouldCollapseHeaderActions(393, 1.0)).toBe(true);
    expect(shouldCollapseHeaderActions(419, 1.0)).toBe(true);
    expect(shouldCollapseHeaderActions(420, 1.0)).toBe(false);
    expect(shouldCollapseHeaderActions(840, 1.3)).toBe(false);
    expect(shouldCollapseHeaderActions(840, 1.31)).toBe(true);
  });

  it("collapses secondary global actions into topbar_more_actions_button below 420px or above 1.3x font scale", () => {
    const toggleSetting = vi.fn();
    const setScreen = vi.fn();
    const mockState = {
      layout: "terminal",
      palette: "ink",
      device: "ios",
      lindenBalance: 4250,
      exchangeRate: 248.5,
      cacheCleared: {},
      toggles: { audioMuted: false, voice: true, largeType: false },
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
    };

    const { rerender } = render(
      <AppContext.Provider
        value={{ state: mockState, actions: { toggleSetting, setScreen } }}
      >
        <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, scr: "Chat" }}>
          <Header viewportWidth={393} fontScale={1.0} />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const overflowBtn = screen.getByTestId("topbar_more_actions_button");
    expect(overflowBtn).toBeTruthy();
    expect(screen.queryByTestId("topbar_action_audio-mute")).toBeNull();

    fireEvent.click(overflowBtn);
    expect(screen.getByTestId("topbar_overflow_menu")).toBeTruthy();

    fireEvent.click(screen.getByTestId("topbar_overflow_audio-mute"));
    expect(toggleSetting).toHaveBeenCalledWith("audioMuted");
    expect(screen.queryByTestId("topbar_overflow_menu")).toBeNull();

    // Large font scale (>1.3x) on wide viewport also collapses secondary actions
    rerender(
      <AppContext.Provider
        value={{ state: mockState, actions: { toggleSetting, setScreen } }}
      >
        <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, scr: "Chat" }}>
          <Header viewportWidth={840} fontScale={1.38} />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.getByTestId("topbar_more_actions_button")).toBeTruthy();
    expect(screen.queryByTestId("topbar_action_notifications")).toBeNull();
  });

  it("renders secondary global actions inline at >=420px and <=1.3x font scale", () => {
    const setScreen = vi.fn();
    const mockState = {
      layout: "terminal",
      palette: "ink",
      device: "fold",
      lindenBalance: 4250,
      exchangeRate: 248.5,
      cacheCleared: {},
      toggles: { audioMuted: false, voice: true, largeType: false },
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
    };

    render(
      <AppContext.Provider value={{ state: mockState, actions: { setScreen } }}>
        <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, scr: "Chat" }}>
          <Header viewportWidth={840} fontScale={1.0} />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.queryByTestId("topbar_more_actions_button")).toBeNull();
    expect(screen.getByTestId("topbar_action_audio-mute")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_voice-status")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_linden-balance")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_notifications")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_account-hub")).toBeTruthy();

    fireEvent.click(screen.getByTestId("topbar_action_notifications"));
    expect(setScreen).toHaveBeenCalledWith("Notices");
  });

  it("renders a single-row sub-screen back affordance and optional return-tab chip inside ScreenBody without stacked back bars", () => {
    const setScreen = vi.fn();
    const mockState = {
      layout: "terminal",
      palette: "ink",
      device: "ios",
      screen: "Settings",
      lastPrimaryTab: "Chat",
      cond: "normal",
      lindenBalance: 4250,
      exchangeRate: 248.5,
      cacheCleared: {},
      toggles: { audioMuted: false, voice: true, largeType: false },
      prefs: {
        cacheLimit: 512,
        cacheLoc: "Internal storage",
        draw: "96 m",
        quality: "Balanced",
        fps: "60 fps",
        complexity: "80 000",
        volume: "70%",
        translate: "Off",
        maturity: "Moderate",
        bandwidth: "1 500 kbps",
        telemetryVerbosity: "simple",
      },
      tabs: {},
    };

    render(
      <AppContext.Provider value={{ state: mockState, actions: { setScreen } }}>
        <ThemeContext.Provider
          value={{ ...BASE_THEME_CONTEXT, scr: "Settings" }}
        >
          <ScreenBody />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const backButtons = screen.getAllByTestId("more_back_button");
    expect(backButtons).toHaveLength(1);
    const returnChip = screen.getByTestId("more_return_tab_chip");
    expect(returnChip.textContent).toContain("Chat");

    fireEvent.click(backButtons[0]);
    expect(setScreen).toHaveBeenCalledWith("More");

    fireEvent.click(returnChip);
    expect(setScreen).toHaveBeenCalledWith("Chat");
  });
});
