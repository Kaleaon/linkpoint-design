import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Header, {
  FavoritesBar,
  HEADER_COLLAPSE_FONT_SCALE,
  HEADER_COLLAPSE_WIDTH_PX,
  resolveHeaderSoundIndicator,
  shouldCollapseHeaderActions,
} from "../Header.jsx";
import ScreenBody from "../ScreenBody.jsx";
import { AppContext, AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeContext, ThemeProvider } from "../../context/ThemeContext.jsx";
import { HEAD, LANDMARKS_DATA } from "../../data/content.js";
import { CHAMFER_MODES, chamferClipPath } from "../../theme/look.js";

const BASE_STATE = {
  layout: "terminal",
  palette: "ink",
  device: "ios",
  screen: "Chat",
  lindenBalance: 4250,
  exchangeRate: 248.5,
  cacheCleared: {},
  prefs: { cacheLimit: 512, cacheLoc: "Internal" },
  landmarks: LANDMARKS_DATA,
};

const BASE_THEME_CONTEXT = {
  V: {
    bg: "#0b1012",
    surf: "#142024",
    surf2: "#1a2a2f",
    pri: "#00f0ff",
    onpri: "#001014",
    sec: "#6cff9a",
    sec2: "#88ccff",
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
      screen.getByTestId("topbar_sound_button"),
      screen.getByTestId("topbar_action_notifications"),
      screen.getByTestId("topbar_action_account"),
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

  it("renders exactly three global top-bar controls (Sound, Notifications, Account) across all widths and font scales", () => {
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

    expect(screen.getByTestId("topbar_sound_button")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_notifications")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_account")).toBeTruthy();
    expect(screen.queryByTestId("topbar_action_audio-mute")).toBeNull();
    expect(screen.queryByTestId("topbar_action_voice-status")).toBeNull();
    expect(screen.queryByTestId("topbar_action_linden-balance")).toBeNull();
    expect(screen.queryByTestId("topbar_more_actions_button")).toBeNull();

    // Sound control opens unified SoundSheet with Master, Parcel Music, and Voice
    fireEvent.click(screen.getByTestId("topbar_sound_button"));
    expect(screen.getByTestId("sound-sheet")).toBeTruthy();
    expect(screen.getByTestId("sound-sheet-voice-section")).toBeTruthy();

    fireEvent.click(screen.getByTestId("sound-sheet-master-mute"));
    expect(toggleSetting).toHaveBeenCalledWith("audioMuted");

    fireEvent.click(screen.getByTestId("sound-sheet-close"));
    expect(screen.queryByTestId("sound-sheet")).toBeNull();

    // Large font scale (>1.3x) on wide viewport still renders the same 3 global slots
    rerender(
      <AppContext.Provider
        value={{ state: mockState, actions: { toggleSetting, setScreen } }}
      >
        <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, scr: "Chat" }}>
          <Header viewportWidth={840} fontScale={1.38} />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.getByTestId("topbar_sound_button")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_notifications")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_account")).toBeTruthy();
  });

  it("exposes L$ balance, Appearance, and Teleport history inside Account menu at wide viewports", () => {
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

    // At most 3 global controls on wide viewports
    expect(screen.getByTestId("topbar_sound_button")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_notifications")).toBeTruthy();
    expect(screen.getByTestId("topbar_action_account")).toBeTruthy();
    expect(screen.queryByTestId("topbar_action_linden-balance")).toBeNull();
    expect(screen.queryByTestId("topbar_action_voice-status")).toBeNull();

    fireEvent.click(screen.getByTestId("topbar_action_notifications"));
    expect(setScreen).toHaveBeenCalledWith("Notices");

    fireEvent.click(screen.getByTestId("topbar_action_account"));
    expect(screen.getByTestId("topbar_account_menu")).toBeTruthy();
    expect(
      screen.getByTestId("topbar_account_linden-balance").textContent
    ).toContain("L$ 4,250");
    expect(screen.getByTestId("topbar_account_appearance")).toBeTruthy();
    expect(screen.getByTestId("topbar_account_teleport")).toBeTruthy();

    fireEvent.click(screen.getByTestId("topbar_account_teleport"));
    expect(setScreen).toHaveBeenCalledWith("Teleport");
  });

  it("resolves combined Sound header indicator state and opens unified SoundSheet with Master, Parcel Music, and Voice", () => {
    expect(resolveHeaderSoundIndicator({}).state).toBe("idle");
    expect(resolveHeaderSoundIndicator({ audioMuted: true }).state).toBe(
      "muted"
    );
    expect(
      resolveHeaderSoundIndicator({ parcelAudioStatus: "playing" }).state
    ).toBe("music");
    expect(
      resolveHeaderSoundIndicator({ voiceStatus: "connected" }).state
    ).toBe("voice");
    expect(
      resolveHeaderSoundIndicator({
        parcelAudioStatus: "error",
        voiceStatus: "connected",
      }).state
    ).toBe("error");

    render(
      <AppProvider>
        <ThemeProvider>
          <ScreenBody />
        </ThemeProvider>
      </AppProvider>
    );

    // Idle Chat: one Sound button, zero audio or voice bars
    const soundBtn = screen.getByTestId("topbar_sound_button");
    expect(soundBtn.getAttribute("data-sound-state")).toBe("idle");
    expect(screen.queryByTestId("parcel-audio-bar")).toBeNull();
    expect(screen.queryByTestId("voice-chat-bar")).toBeNull();

    // Open unified Sound sheet
    fireEvent.click(soundBtn);
    expect(screen.getByTestId("sound-sheet")).toBeTruthy();
    expect(screen.getByTestId("sound-sheet-master-section")).toBeTruthy();
    expect(screen.getByTestId("sound-sheet-music-section")).toBeTruthy();
    expect(screen.getByTestId("sound-sheet-voice-section")).toBeTruthy();

    // Starting parcel music mounts ParcelAudioBar
    fireEvent.click(screen.getByTestId("sound-sheet-music-play"));
    expect(screen.getByTestId("parcel-audio-bar")).toBeTruthy();
    expect(soundBtn.getAttribute("data-sound-state")).toBe("music");

    // Joining voice mounts VoiceChatBar, suppresses ParcelAudioBar on Chat, and updates indicator
    fireEvent.click(screen.getByTestId("sound-sheet-voice-connect"));
    expect(screen.getByTestId("voice-chat-bar")).toBeTruthy();
    expect(screen.queryByTestId("parcel-audio-bar")).toBeNull();
    expect(screen.getByTestId("voice-chat-bar-music-indicator")).toBeTruthy();
    expect(soundBtn.getAttribute("data-sound-state")).toBe("voice");

    // Master mute updates indicator
    fireEvent.click(screen.getByTestId("sound-sheet-master-mute"));
    expect(soundBtn.getAttribute("data-sound-state")).toBe("muted");

    // Close sheet
    fireEvent.click(screen.getByTestId("sound-sheet-close"));
    expect(screen.queryByTestId("sound-sheet")).toBeNull();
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

describe("Header Landmark FavoritesBar", () => {
  it.each(["stack", "sweep", "pivot", "rule", "editorial", "titlebar"])(
    "hides FavoritesBar on Chat by default in Header (%s layout)",
    (headLook) => {
      const teleportToRegion = vi.fn();
      render(
        <AppContext.Provider
          value={{
            state: BASE_STATE,
            actions: { teleportToRegion, setScreen: vi.fn() },
          }}
        >
          <ThemeContext.Provider
            value={{ ...BASE_THEME_CONTEXT, scr: "Chat", headLook }}
          >
            <Header />
          </ThemeContext.Provider>
        </AppContext.Provider>
      );

      expect(screen.queryByTestId("header-favorites-bar")).toBeNull();
    }
  );

  it("renders FavoritesBar on Chat when toggles.showFavoritesOnChat is explicitly enabled", () => {
    const teleportToRegion = vi.fn();
    render(
      <AppContext.Provider
        value={{
          state: {
            ...BASE_STATE,
            toggles: { ...BASE_STATE.toggles, showFavoritesOnChat: true },
          },
          actions: { teleportToRegion, setScreen: vi.fn() },
        }}
      >
        <ThemeContext.Provider
          value={{ ...BASE_THEME_CONTEXT, scr: "Chat", headLook: "stack" }}
        >
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.getByTestId("header-favorites-bar")).toBeTruthy();
  });

  it.each(["stack", "sweep", "pivot", "rule", "editorial", "titlebar"])(
    "renders pinned landmark chips in Header on non-Chat screens (%s layout)",
    (headLook) => {
      const teleportToRegion = vi.fn();
      render(
        <AppContext.Provider
          value={{
            state: BASE_STATE,
            actions: { teleportToRegion, setScreen: vi.fn() },
          }}
        >
          <ThemeContext.Provider
            value={{ ...BASE_THEME_CONTEXT, scr: "Map", headLook }}
          >
            <Header />
          </ThemeContext.Provider>
        </AppContext.Provider>
      );

      const bar = screen.getByTestId("header-favorites-bar");
      expect(bar).toBeTruthy();
      expect(bar.getAttribute("aria-label")).toBe("Pinned landmark favorites");

      // Only pinned landmarks should appear
      const pinned = LANDMARKS_DATA.filter((lm) => lm.pinned);
      const unpinned = LANDMARKS_DATA.filter((lm) => !lm.pinned);

      for (const lm of pinned) {
        expect(
          screen.getByRole("button", { name: `Teleport to ${lm.name}` })
        ).toBeTruthy();
      }
      for (const lm of unpinned) {
        expect(
          screen.queryByRole("button", { name: `Teleport to ${lm.name}` })
        ).toBeNull();
      }
    }
  );

  it("dispatches teleportToRegion with region and coordinates on click and keyboard activation", () => {
    const teleportToRegion = vi.fn();
    render(
      <AppContext.Provider
        value={{
          state: BASE_STATE,
          actions: { teleportToRegion },
        }}
      >
        <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, scr: "Map" }}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const homeChip = screen.getByRole("button", {
      name: "Teleport to Home — Da Boom Loft",
    });
    const hollywoodChip = screen.getByRole("button", {
      name: "Teleport to Bay City — Hollywood Boardwalk",
    });

    fireEvent.click(homeChip);
    expect(teleportToRegion).toHaveBeenCalledWith("Da Boom", "<128, 128, 26>");

    fireEvent.keyDown(hollywoodChip, { key: "Enter" });
    expect(teleportToRegion).toHaveBeenCalledWith(
      "Bay City — Hollywood",
      "<112, 44, 51>"
    );

    fireEvent.keyDown(homeChip, { key: " " });
    expect(teleportToRegion).toHaveBeenCalledTimes(3);
  });

  it("truncates long landmark names with ellipsis and preserves full name in title and aria-label", () => {
    const longName =
      "Extremely Long Second Life Mainland Botanical Conservatory & Skybox Observatory Deck";
    const longLandmarks = [
      {
        id: "lm-long",
        name: longName,
        region: "Botanical Skybox",
        coords: "<200, 150, 950>",
        pinned: true,
      },
    ];

    render(
      <AppContext.Provider
        value={{
          state: { ...BASE_STATE, landmarks: longLandmarks },
          actions: { teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, scr: "Chat" }}>
          <FavoritesBar />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const chip = screen.getByRole("button", {
      name: `Teleport to ${longName}`,
    });
    expect(chip.getAttribute("title")).toBe(
      `${longName} (Botanical Skybox <200, 150, 950>)`
    );
    expect(chip.style.maxWidth).toBe("180px");
    expect(chip.style.overflow).toBe("hidden");

    const labelSpan = screen.getByText(longName);
    expect(labelSpan.style.overflow).toBe("hidden");
    expect(labelSpan.style.textOverflow).toBe("ellipsis");
    expect(labelSpan.style.whiteSpace).toBe("nowrap");
  });

  it("handles empty state gracefully when no landmarks are pinned", () => {
    const unpinnedOnly = LANDMARKS_DATA.map((lm) => ({ ...lm, pinned: false }));

    const { rerender } = render(
      <AppContext.Provider
        value={{
          state: { ...BASE_STATE, landmarks: unpinnedOnly },
          actions: { teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, scr: "Chat" }}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.queryByTestId("header-favorites-bar")).toBeNull();

    rerender(
      <AppContext.Provider
        value={{
          state: { ...BASE_STATE, landmarks: [] },
          actions: { teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, scr: "Chat" }}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.queryByTestId("header-favorites-bar")).toBeNull();
  });

  it("syncs with AppProvider state when teleporting and toggling pinned landmarks", () => {
    function Harness() {
      const { state, actions } = useApp();
      return (
        <div>
          <div data-testid="screen">{state.screen}</div>
          <div data-testid="toast">{state.toast}</div>
          <button type="button" onClick={() => actions.setScreen("Radar")}>
            Go Radar
          </button>
          <button
            type="button"
            onClick={() => actions.toggleLandmarkPin("lm-ahern")}
          >
            Pin Ahern
          </button>
          <Header />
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

    // Switch to a non-Chat screen where FavoritesBar is visible by default
    fireEvent.click(screen.getByRole("button", { name: "Go Radar" }));

    // Initially Ahern is unpinned
    expect(
      screen.queryByRole("button", {
        name: "Teleport to Ahern Historic Welcome Hub",
      })
    ).toBeNull();

    // Pin Ahern and verify chip appears
    fireEvent.click(screen.getByRole("button", { name: "Pin Ahern" }));
    const ahernChip = screen.getByRole("button", {
      name: "Teleport to Ahern Historic Welcome Hub",
    });
    expect(ahernChip).toBeTruthy();

    // Click Ahern chip and verify teleportToRegion updates toast and screen
    fireEvent.click(ahernChip);
    expect(screen.getByTestId("toast").textContent).toContain(
      "Teleporting to Ahern <128, 128, 28>"
    );
    expect(screen.getByTestId("screen").textContent).toBe("Map");
  });
});

describe("SweepHead corner tokens and RuleHead title centering", () => {
  it("uses V.rs (0px) across SweepHead caps, sweep controls, LINK badge, and FavoritesBar chips for Cyberpunk", () => {
    const mockState = {
      ...BASE_STATE,
      layout: "cyberpunk",
      palette: "ink",
      screen: "Chat",
      toggles: { showFavoritesOnChat: true, audioMuted: true },
    };

    const cyberpunkTheme = {
      ...BASE_THEME_CONTEXT,
      V: {
        ...BASE_THEME_CONTEXT.V,
        rs: "0px",
      },
      headLook: "sweep",
      scr: "Chat",
      isConsole: false,
    };

    render(
      <AppContext.Provider
        value={{
          state: mockState,
          actions: { setScreen: vi.fn(), teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={cyberpunkTheme}>
          <Header
            subScreenBack={{
              onBack: vi.fn(),
              label: "Back to More",
              returnTab: "Chat",
              onReturnTab: vi.fn(),
            }}
          />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const leftCap = screen.getByText("LINKPOINT");
    const headerRow = leftCap.parentElement;
    const rightCap = headerRow.lastElementChild;

    expect(leftCap.style.borderRadius).toBe("0px 0 0 0px");
    expect(rightCap.style.borderRadius).toBe("0 0px 0px 0");

    expect(screen.getByTestId("more_back_button").style.borderRadius).toBe(
      "0px"
    );
    expect(screen.getByTestId("more_return_tab_chip").style.borderRadius).toBe(
      "0px"
    );
    expect(screen.getByTestId("topbar_sound_button").style.borderRadius).toBe(
      "0px"
    );
    expect(
      screen.getByTestId("topbar_sound_indicator").style.borderRadius
    ).toBe("0px");
    expect(
      screen.getByTestId("topbar_action_notifications").style.borderRadius
    ).toBe("0px");
    expect(screen.getByTestId("topbar_action_account").style.borderRadius).toBe(
      "0px"
    );
    expect(screen.getByText("LINK").style.borderRadius).toBe("0px");

    const favBar = screen.getByTestId("header-favorites-bar");
    const favChips = Array.from(favBar.querySelectorAll("button"));
    expect(favChips.length).toBeGreaterThan(0);
    for (const chip of favChips) {
      expect(chip.style.borderRadius).toBe("0px");
    }
  });

  it("falls back to 999px pill radii in SweepHead and sweep controls when V.rs is omitted", () => {
    const mockState = {
      ...BASE_STATE,
      layout: "lcars",
      palette: "lcars",
      screen: "Chat",
      toggles: { showFavoritesOnChat: true },
    };

    const vWithoutRs = { ...BASE_THEME_CONTEXT.V };
    delete vWithoutRs.rs;
    const fallbackTheme = {
      ...BASE_THEME_CONTEXT,
      V: vWithoutRs,
      headLook: "sweep",
      scr: "Chat",
      isConsole: false,
    };

    render(
      <AppContext.Provider
        value={{
          state: mockState,
          actions: { setScreen: vi.fn(), teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={fallbackTheme}>
          <Header
            subScreenBack={{
              onBack: vi.fn(),
              label: "Back to More",
              returnTab: "Chat",
              onReturnTab: vi.fn(),
            }}
          />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const leftCap = screen.getByText("LINKPOINT");
    const rightCap = leftCap.parentElement.lastElementChild;

    expect(leftCap.style.borderRadius).toBe("999px 0 0 999px");
    expect(rightCap.style.borderRadius).toBe("0 999px 999px 0");
    expect(screen.getByTestId("more_back_button").style.borderRadius).toBe(
      "999px"
    );
    expect(screen.getByTestId("more_return_tab_chip").style.borderRadius).toBe(
      "999px"
    );
    expect(screen.getByTestId("topbar_sound_button").style.borderRadius).toBe(
      "999px"
    );
    expect(screen.getByText("LINK").style.borderRadius).toBe("999px");

    const favBar = screen.getByTestId("header-favorites-bar");
    const favChips = Array.from(favBar.querySelectorAll("button"));
    expect(favChips.length).toBeGreaterThan(0);
    for (const chip of favChips) {
      expect(chip.style.borderRadius).toBe("999px");
    }
  });

  it("centers both title and subtitle in RuleHead with balanced side slots and ellipsis truncation", () => {
    const mockState = {
      ...BASE_STATE,
      layout: "artdeco",
      palette: "ink",
      screen: "Chat",
    };

    const ruleTheme = {
      ...BASE_THEME_CONTEXT,
      V: {
        ...BASE_THEME_CONTEXT.V,
        rs: "0px",
      },
      headLook: "rule",
      scr: "Chat",
      isConsole: false,
    };

    render(
      <AppContext.Provider
        value={{ state: mockState, actions: { setScreen: vi.fn() } }}
      >
        <ThemeContext.Provider value={ruleTheme}>
          <Header
            subScreenBack={{
              onBack: vi.fn(),
              label: "Back to More",
            }}
          />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.style.textAlign).toBe("center");
    expect(heading.style.minWidth).toBe("0px");
    expect(heading.style.overflow).toBe("hidden");
    expect(heading.style.textOverflow).toBe("ellipsis");
    expect(heading.style.whiteSpace).toBe("nowrap");

    const row = heading.parentElement;
    const [leftSlot, centerHeading, rightSlot] = Array.from(row.children);
    expect(centerHeading).toBe(heading);
    expect(leftSlot.contains(screen.getByTestId("more_back_button"))).toBe(
      true
    );
    expect(
      rightSlot.contains(screen.getByTestId("topbar_action_account"))
    ).toBe(true);
    expect(leftSlot.style.flex).toBe("1 1 0px");
    expect(rightSlot.style.flex).toBe("1 1 0px");

    const subtitleEl = row.nextElementSibling;
    expect(subtitleEl.style.textAlign).toBe("center");
  });

  it("renders StargateHead and 8-vertex chamfered FavoritesBar chips on non-console Stargate devices (flip)", () => {
    const mockState = {
      ...BASE_STATE,
      layout: "stargate",
      palette: "stargate_sg1",
      device: "flip",
      screen: "Friends",
    };

    const stargateTheme = {
      ...BASE_THEME_CONTEXT,
      headLook: "stargate",
      scr: "Friends",
      isConsole: false,
      isStargateConsole: false,
      layoutId: "stargate",
    };

    render(
      <AppContext.Provider
        value={{
          state: mockState,
          actions: { setScreen: vi.fn(), teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={stargateTheme}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const stargateHeader = screen.getByTestId("stargate-chevron-header");
    expect(stargateHeader).toBeTruthy();

    // Directional 4-vertex chevron icon glyph inside StargateHead remains untouched
    const chevronGlyph = stargateHeader.querySelector(
      'span[aria-hidden="true"]'
    );
    expect(chevronGlyph.style.clipPath).toBe(
      "polygon(0 0, 100% 50%, 0 100%, 28% 50%)"
    );

    const favBar = screen.getByTestId("header-favorites-bar");
    expect(favBar.style.padding).toBe("6px 10px");
    const chips = Array.from(favBar.querySelectorAll("button"));
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      expect(chip.style.borderRadius).toBe("0px");
      expect(chip.style.clipPath).toBe(
        chamferClipPath("6px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER)
      );
      expect(chip.style.border).toBe("1px solid rgb(0, 240, 255)");
      expect(chip.style.background).toBe("rgb(26, 42, 47)");
      expect(chip.style.minWidth).toBe("44px");
      expect(chip.style.minHeight).toBe("44px");
    }
  });

  it("suppresses StargateHead when isStargateConsole is true while preserving FavoritesBar when showFavorites is true", () => {
    const mockState = {
      ...BASE_STATE,
      layout: "stargate",
      palette: "stargate_sg1",
      device: "and",
      screen: "Friends",
    };

    const consoleTheme = {
      ...BASE_THEME_CONTEXT,
      headLook: "stargate",
      scr: "Friends",
      isConsole: false,
      isStargateConsole: true,
      layoutId: "stargate",
    };

    const { rerender } = render(
      <AppContext.Provider
        value={{
          state: mockState,
          actions: { setScreen: vi.fn(), teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={consoleTheme}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.queryByTestId("stargate-chevron-header")).toBeNull();
    const favBar = screen.getByTestId("header-favorites-bar");
    const chips = Array.from(favBar.querySelectorAll("button"));
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      expect(chip.style.borderRadius).toBe("0px");
      expect(chip.style.clipPath).toBe(
        chamferClipPath("6px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER)
      );
    }

    // On Chat without showFavoritesOnChat, Header renders nothing inside StargateCommandFrame
    rerender(
      <AppContext.Provider
        value={{
          state: { ...mockState, screen: "Chat" },
          actions: { setScreen: vi.fn(), teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={{ ...consoleTheme, scr: "Chat" }}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.queryByTestId("stargate-chevron-header")).toBeNull();
    expect(screen.queryByTestId("header-favorites-bar")).toBeNull();
  });

  it("renders FavoritesBar in stargate mode with 24px touch targets on desktop and 8-vertex chamfer styling", () => {
    const mockState = {
      ...BASE_STATE,
      layout: "stargate",
      palette: "stargate_sg1",
      device: "desk",
    };

    render(
      <AppContext.Provider
        value={{
          state: mockState,
          actions: { teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={BASE_THEME_CONTEXT}>
          <FavoritesBar headLook="stargate" />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const favBar = screen.getByTestId("header-favorites-bar");
    const chips = Array.from(favBar.querySelectorAll("button"));
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      expect(chip.style.borderRadius).toBe("0px");
      expect(chip.style.clipPath).toBe(
        chamferClipPath("6px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER)
      );
      expect(chip.style.minWidth).toBe("24px");
      expect(chip.style.minHeight).toBe("24px");
    }
  });

  it("renders StargateHead with chamfered back, return-tab, action, LINK, and popover menu controls while preserving RuleHead flat squares", () => {
    const stargateState = {
      ...BASE_STATE,
      layout: "stargate",
      palette: "stargate_sg1",
      device: "flip",
      screen: "Chat",
    };

    const stargateTheme = {
      ...BASE_THEME_CONTEXT,
      headLook: "stargate",
      scr: "Chat",
      isConsole: false,
      isStargateConsole: false,
      layoutId: "stargate",
    };

    const { unmount } = render(
      <AppContext.Provider
        value={{
          state: stargateState,
          actions: { setScreen: vi.fn(), openSearch: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={stargateTheme}>
          <Header
            subScreenBack={{
              onBack: vi.fn(),
              label: "Back to More",
              returnTab: "CHAT",
              onReturnTab: vi.fn(),
            }}
          />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const expectedControlClip = chamferClipPath(
      "6px",
      CHAMFER_MODES.SYMMETRIC_FOUR_CORNER
    );
    const expectedCompactClip = chamferClipPath(
      "4px",
      CHAMFER_MODES.SYMMETRIC_FOUR_CORNER
    );
    const expectedHudClip = chamferClipPath(
      "8px",
      CHAMFER_MODES.SYMMETRIC_FOUR_CORNER
    );

    const backBtn = screen.getByTestId("more_back_button");
    expect(backBtn.style.borderRadius).toBe("0px");
    expect(backBtn.style.clipPath).toBe(expectedControlClip);
    expect(backBtn.style.minWidth).toBe("44px");
    expect(backBtn.style.minHeight).toBe("44px");

    const returnChip = screen.getByTestId("more_return_tab_chip");
    expect(returnChip.style.borderRadius).toBe("0px");
    expect(returnChip.style.clipPath).toBe(expectedControlClip);
    expect(returnChip.style.minHeight).toBe("44px");

    const linkBadge = screen.getByTestId("topbar_link_badge");
    expect(linkBadge.style.borderRadius).toBe("0px");
    expect(linkBadge.style.clipPath).toBe(expectedCompactClip);

    const soundBtn = screen.getByTestId("topbar_sound_button");
    const notifBtn = screen.getByTestId("topbar_action_notifications");
    const accountBtn = screen.getByTestId("topbar_action_account");
    for (const btn of [soundBtn, notifBtn, accountBtn]) {
      expect(btn.style.borderRadius).toBe("0px");
      expect(btn.style.clipPath).toBe(expectedControlClip);
      expect(btn.style.minWidth).toBe("44px");
      expect(btn.style.minHeight).toBe("44px");
    }

    fireEvent.click(accountBtn);
    const accountMenu = screen.getByTestId("topbar_account_menu");
    expect(accountMenu.style.borderRadius).toBe("0px");
    expect(accountMenu.style.clipPath).toBe(expectedHudClip);
    const menuItems = Array.from(accountMenu.querySelectorAll("button"));
    expect(menuItems.length).toBeGreaterThan(0);
    for (const item of menuItems) {
      expect(item.style.borderRadius).toBe("0px");
      expect(item.style.clipPath).toBe(expectedCompactClip);
    }
    unmount();

    // Verify Swiss Grid RuleHead still renders flat variant="rule" squares with no chamfer clipPath
    const ruleState = {
      ...BASE_STATE,
      layout: "swiss",
      palette: "ink",
      device: "ios",
      screen: "Chat",
    };
    const ruleTheme = {
      ...BASE_THEME_CONTEXT,
      V: { ...BASE_THEME_CONTEXT.V, rs: "0px" },
      headLook: "rule",
      scr: "Chat",
      isConsole: false,
      layoutId: "swiss",
    };
    render(
      <AppContext.Provider
        value={{
          state: ruleState,
          actions: { setScreen: vi.fn(), openSearch: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={ruleTheme}>
          <Header
            subScreenBack={{
              onBack: vi.fn(),
              label: "Back to More",
              returnTab: "CHAT",
              onReturnTab: vi.fn(),
            }}
          />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const ruleBack = screen.getByTestId("more_back_button");
    expect(ruleBack.style.borderRadius).toBe("0px");
    expect(ruleBack.style.clipPath).toBe("");

    const ruleReturn = screen.getByTestId("more_return_tab_chip");
    expect(ruleReturn.style.borderRadius).toBe("0px");
    expect(ruleReturn.style.clipPath).toBe("");

    const ruleSound = screen.getByTestId("topbar_sound_button");
    expect(ruleSound.style.borderRadius).toBe("0px");
    expect(ruleSound.style.clipPath).toBe("");

    const ruleAccount = screen.getByTestId("topbar_action_account");
    fireEvent.click(ruleAccount);
    const ruleMenu = screen.getByTestId("topbar_account_menu");
    expect(ruleMenu.style.borderRadius).toBe("0px");
    expect(ruleMenu.style.clipPath).toBe("");
  });
});
