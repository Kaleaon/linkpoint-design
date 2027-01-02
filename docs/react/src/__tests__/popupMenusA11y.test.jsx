import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { useState } from "react";
import Header from "../components/Header.jsx";
import ChatTabUtilityActions from "../components/ChatTabUtilityActions.jsx";
import SoundMixerReference from "../components/SoundMixerReference.jsx";
import CreativeStudioSheet from "../components/CreativeStudioSheet.jsx";
import Outfits from "../screens/Outfits.jsx";
import { AppContext, AppProvider } from "../context/AppContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import {
  ThemeContext,
  ThemeProvider,
  ThemeTokensContext,
} from "../context/ThemeContext.jsx";
import { LANDMARKS_DATA } from "../data/content.js";

const MOCK_THEME = {
  V: {
    bg: "#0b1012",
    surf: "#142024",
    surf2: "#1a2a2f",
    pri: "#00f0ff",
    priC: "rgba(0, 240, 255, 0.16)",
    onpri: "#001014",
    onpriC: "#00f0ff",
    sec: "#6cff9a",
    sec2: "#88ccff",
    secText: "#88ccff",
    onsec: "#001014",
    ok: "#6cff9a",
    warn: "#facc15",
    err: "#f87171",
    ink: "#ffffff",
    ink2: "#aaaaaa",
    outv: "#333333",
    rs: "4px",
    rp: "6px",
    rl: "12px",
    tls: "0.1em",
  },
  t: { font: "sans-serif", dfont: "monospace" },
  LK: { gap: "8px", card: "box" },
  pad: "12px",
  d: { split: false },
  bleed: false,
  ink: () => "#ffffff",
  headLook: "stack",
  condPack: null,
  scr: "Chat",
  norm: true,
  isConsole: false,
};

function assertPopupMenuAria(trigger, menu, expectedLabel) {
  expect(trigger).toHaveAttribute("aria-haspopup", "menu");
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  const controlsId = trigger.getAttribute("aria-controls");
  expect(controlsId).toBeTruthy();
  expect(menu).toHaveAttribute("role", "menu");
  expect(menu).toHaveAttribute("id", controlsId);
  if (expectedLabel) {
    expect(menu).toHaveAttribute("aria-label", expectedLabel);
  } else {
    const hasName =
      Boolean(menu.getAttribute("aria-label")) ||
      Boolean(menu.getAttribute("aria-labelledby"));
    expect(hasName).toBe(true);
  }
}

describe("Popup Menus WCAG 2.2 Level A Regression Suite", () => {
  it("Header topbar_account_menu supports ARIA wiring, keyboard navigation, Escape focus return, outside click, and closes SoundSheet on open", () => {
    const setScreen = vi.fn();
    const setSoundSheetOpen = vi.fn();
    const state = {
      layout: "terminal",
      palette: "ink",
      device: "ios",
      screen: "Chat",
      lindenBalance: 4250,
      exchangeRate: 248.5,
      soundSheetOpen: true,
      cacheCleared: {},
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
      landmarks: LANDMARKS_DATA,
    };

    render(
      <FocusStackProvider>
        <AppContext.Provider
          value={{
            state,
            actions: { setScreen, setSoundSheetOpen },
            sync: {},
          }}
        >
          <ThemeContext.Provider value={MOCK_THEME}>
            <ThemeTokensContext.Provider value={MOCK_THEME}>
              <Header />
              <button type="button" data-testid="outside-btn">
                Outside
              </button>
            </ThemeTokensContext.Provider>
          </ThemeContext.Provider>
        </AppContext.Provider>
      </FocusStackProvider>
    );

    const trigger = screen.getByTestId("topbar_action_account");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.getAttribute("aria-controls")).toBeTruthy();

    // ArrowDown opens and focuses first enabled item, closing SoundSheet
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(setSoundSheetOpen).toHaveBeenCalledWith(false);
    const menu = screen.getByTestId("topbar_account_menu");
    assertPopupMenuAria(trigger, menu, "Account and appearance menu");

    const items = within(menu).getAllByRole("menuitem");
    expect(items).toHaveLength(4);
    expect(document.activeElement).toBe(items[0]);

    // ArrowDown -> second item, End -> last item, Home -> first item, ArrowUp -> wraps to last item
    fireEvent.keyDown(items[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(items[1], { key: "End" });
    expect(document.activeElement).toBe(items[3]);
    fireEvent.keyDown(items[3], { key: "Home" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[3]);

    // Escape closes and returns focus to trigger
    fireEvent.keyDown(items[3], { key: "Escape" });
    expect(screen.queryByTestId("topbar_account_menu")).toBeNull();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(trigger);

    // ArrowUp opens on last item, Enter activates Profile and restores focus
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    const reopenedItems = within(
      screen.getByTestId("topbar_account_menu")
    ).getAllByRole("menuitem");
    expect(document.activeElement).toBe(reopenedItems[3]);
    fireEvent.keyDown(reopenedItems[3], { key: "Enter" });
    expect(setScreen).toHaveBeenCalledWith("Profile");
    expect(screen.queryByTestId("topbar_account_menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // Outside click dismisses without stealing focus from clicked control
    fireEvent.click(trigger);
    expect(screen.getByTestId("topbar_account_menu")).toBeInTheDocument();
    const outsideBtn = screen.getByTestId("outside-btn");
    outsideBtn.focus();
    fireEvent.pointerDown(outsideBtn);
    expect(screen.queryByTestId("topbar_account_menu")).toBeNull();
    expect(document.activeElement).toBe(outsideBtn);
  });

  it("ChatTabUtilityActions chat-chrome-more-menu tracks dynamic item count and supports full keyboard navigation and outside dismissal", () => {
    const showToast = vi.fn();

    render(
      <FocusStackProvider>
        <AppContext.Provider
          value={{
            state: { device: "ios", toggles: { largeType: false } },
            actions: { showToast },
          }}
        >
          <ThemeContext.Provider value={MOCK_THEME}>
            <ChatTabUtilityActions curSub="LOCAL" viewportWidth={360} />
            <button type="button" data-testid="outside-chat-btn">
              Outside
            </button>
          </ThemeContext.Provider>
        </AppContext.Provider>
      </FocusStackProvider>
    );

    const trigger = screen.getByTestId("chat-chrome-more-button");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.getAttribute("aria-controls")).toBeTruthy();

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const menu = screen.getByTestId("chat-chrome-more-menu");
    assertPopupMenuAria(trigger, menu, "Chat actions");

    // Collapsed + LOCAL renders 4 items: presence, search, auto-translate, chat logs
    const items = within(menu).getAllByRole("menuitem");
    expect(items).toHaveLength(4);
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(items[0], { key: "End" });
    expect(document.activeElement).toBe(items[3]);
    fireEvent.keyDown(items[3], { key: "Home" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[3]);

    // Space activates Chat logs and restores focus
    fireEvent.keyDown(items[3], { key: " " });
    expect(showToast).toHaveBeenCalledWith("Chat logs");
    expect(screen.queryByTestId("chat-chrome-more-menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // Tab closes without restoring focus
    fireEvent.click(trigger);
    const activeItem = within(
      screen.getByTestId("chat-chrome-more-menu")
    ).getAllByRole("menuitem")[0];
    fireEvent.keyDown(activeItem, { key: "Tab" });
    expect(screen.queryByTestId("chat-chrome-more-menu")).toBeNull();

    // Outside click dismisses without stealing focus
    fireEvent.click(trigger);
    const outsideBtn = screen.getByTestId("outside-chat-btn");
    outsideBtn.focus();
    fireEvent.mouseDown(outsideBtn);
    expect(screen.queryByTestId("chat-chrome-more-menu")).toBeNull();
    expect(document.activeElement).toBe(outsideBtn);
  });

  it("SoundMixerReference audio row overflow menu exposes descriptive aria-label, aria-controls, keyboard navigation, and outside click dismissal", () => {
    render(
      <FocusStackProvider>
        <ThemeContext.Provider value={MOCK_THEME}>
          <SoundMixerReference initialTargetKey="parcel_music_stream" />
          <button type="button" data-testid="outside-sound-btn">
            Outside
          </button>
        </ThemeContext.Provider>
      </FocusStackProvider>
    );

    const trigger = screen.getByTestId("sound_bookmark_more_bm-1");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.getAttribute("aria-controls")).toBeTruthy();

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const menu = screen.getByTestId("sound_bookmark_menu_bm-1");
    assertPopupMenuAria(
      trigger,
      menu,
      "Audio actions for SomaFM Groove Salad Ambient Stream"
    );

    const items = within(menu).getAllByRole("menuitem");
    expect(items.length).toBeGreaterThanOrEqual(2);
    expect(document.activeElement).toBe(items[0]);

    fireEvent.keyDown(items[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(items[1], { key: "Home" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "End" });
    expect(document.activeElement).toBe(items[items.length - 1]);

    // Escape closes menu and returns focus to trigger
    fireEvent.keyDown(items[items.length - 1], { key: "Escape" });
    expect(screen.queryByTestId("sound_bookmark_menu_bm-1")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // Outside click dismisses without stealing focus
    fireEvent.click(trigger);
    expect(screen.getByTestId("sound_bookmark_menu_bm-1")).toBeInTheDocument();
    const outsideBtn = screen.getByTestId("outside-sound-btn");
    outsideBtn.focus();
    fireEvent.pointerDown(outsideBtn);
    expect(screen.queryByTestId("sound_bookmark_menu_bm-1")).toBeNull();
    expect(document.activeElement).toBe(outsideBtn);
  });

  it("CreativeStudioSheet eep-footer-overflow-menu isolates Escape from AccessibleDialogPortal and supports full keyboard navigation", () => {
    const onClose = vi.fn();

    function StudioHarness() {
      const [open, setOpen] = useState(true);
      return (
        <AppProvider>
          <FocusStackProvider>
            <ThemeProvider>
              <div id="app-root" />
              <div id="modal-root" />
              <CreativeStudioSheet
                isOpen={open}
                inline={false}
                initialStudioId="eep-editor-dialog"
                formFactor="phone"
                onClose={() => {
                  onClose();
                  setOpen(false);
                }}
              />
            </ThemeProvider>
          </FocusStackProvider>
        </AppProvider>
      );
    }

    render(<StudioHarness />);

    const trigger = screen.getByTestId("eep-footer-overflow-toggle");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.getAttribute("aria-controls")).toBeTruthy();

    // Open menu via ArrowDown
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const menu = screen.getByTestId("eep-footer-overflow-menu");
    assertPopupMenuAria(trigger, menu, "EEP secondary actions");

    const items = within(menu).getAllByRole("menuitem");
    expect(items).toHaveLength(4);
    expect(document.activeElement).toBe(items[0]);

    // ArrowDown, End, Home, ArrowUp
    fireEvent.keyDown(items[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.keyDown(items[1], { key: "End" });
    expect(document.activeElement).toBe(items[3]);
    fireEvent.keyDown(items[3], { key: "Home" });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0], { key: "ArrowUp" });
    expect(document.activeElement).toBe(items[3]);

    // First Escape closes ONLY eep-footer-overflow-menu, keeping CreativeStudioSheet mounted
    fireEvent.keyDown(items[3], { key: "Escape" });
    expect(screen.queryByTestId("eep-footer-overflow-menu")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(
      screen.getByTestId("eep-footer-overflow-toggle")
    ).toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);

    // Second Escape closes CreativeStudioSheet via AccessibleDialogPortal
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("eep-footer-overflow-toggle")).toBeNull();
  });

  it("Outfits header and appearance overflow menus support ARIA wiring, keyboard navigation, focus restoration, and outside click dismissal", () => {
    const notify = vi.fn();

    function renderOutfits(subTab) {
      return render(
        <FocusStackProvider>
          <AppContext.Provider
            value={{
              state: { tabs: { Outfits: subTab } },
              actions: {
                notify,
                announce: vi.fn(),
                setDialog: vi.fn(),
                setTab: vi.fn(),
              },
            }}
          >
            <ThemeContext.Provider value={MOCK_THEME}>
              <ThemeTokensContext.Provider value={MOCK_THEME}>
                <Outfits />
                <button type="button" data-testid="outside-outfits-btn">
                  Outside
                </button>
              </ThemeTokensContext.Provider>
            </ThemeContext.Provider>
          </AppContext.Provider>
        </FocusStackProvider>
      );
    }

    // 1. outfits-header-overflow-menu
    const { unmount } = renderOutfits("WORN");
    const headerTrigger = screen.getByTestId("outfits-header-overflow-btn");
    expect(headerTrigger).toHaveAttribute("aria-haspopup", "menu");
    expect(headerTrigger).toHaveAttribute("aria-expanded", "false");
    expect(headerTrigger.getAttribute("aria-controls")).toBeTruthy();

    fireEvent.keyDown(headerTrigger, { key: "ArrowDown" });
    const headerMenu = screen.getByTestId("outfits-header-overflow-menu");
    assertPopupMenuAria(headerTrigger, headerMenu, "More outfit actions");

    const headerItems = within(headerMenu).getAllByRole("menuitem");
    expect(headerItems).toHaveLength(2);
    expect(document.activeElement).toBe(headerItems[0]);

    fireEvent.keyDown(headerItems[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(headerItems[1]);
    fireEvent.keyDown(headerItems[1], { key: "Home" });
    expect(document.activeElement).toBe(headerItems[0]);
    fireEvent.keyDown(headerItems[0], { key: "End" });
    expect(document.activeElement).toBe(headerItems[1]);
    fireEvent.keyDown(headerItems[1], { key: "Escape" });
    expect(screen.queryByTestId("outfits-header-overflow-menu")).toBeNull();
    expect(document.activeElement).toBe(headerTrigger);

    // Outside click dismisses without stealing focus
    fireEvent.click(headerTrigger);
    const outsideHeaderBtn = screen.getByTestId("outside-outfits-btn");
    outsideHeaderBtn.focus();
    fireEvent.pointerDown(outsideHeaderBtn);
    expect(screen.queryByTestId("outfits-header-overflow-menu")).toBeNull();
    expect(document.activeElement).toBe(outsideHeaderBtn);
    unmount();

    // 2. outfits-appearance-overflow-menu
    renderOutfits("APPEARANCE");
    const appearanceTrigger = screen.getByTestId(
      "outfits-appearance-overflow-btn"
    );
    expect(appearanceTrigger).toHaveAttribute("aria-haspopup", "menu");
    expect(appearanceTrigger).toHaveAttribute("aria-expanded", "false");
    expect(appearanceTrigger.getAttribute("aria-controls")).toBeTruthy();

    fireEvent.keyDown(appearanceTrigger, { key: "ArrowUp" });
    const appearanceMenu = screen.getByTestId(
      "outfits-appearance-overflow-menu"
    );
    assertPopupMenuAria(
      appearanceTrigger,
      appearanceMenu,
      "More appearance utilities"
    );

    const appearanceItems = within(appearanceMenu).getAllByRole("menuitem");
    expect(appearanceItems).toHaveLength(5);
    expect(document.activeElement).toBe(appearanceItems[4]);

    fireEvent.keyDown(appearanceItems[4], { key: "Home" });
    expect(document.activeElement).toBe(appearanceItems[0]);
    fireEvent.keyDown(appearanceItems[0], { key: "ArrowDown" });
    expect(document.activeElement).toBe(appearanceItems[1]);
    fireEvent.keyDown(appearanceItems[1], { key: "Enter" });
    expect(notify).toHaveBeenCalledWith(
      "Reset shape sliders to neutral defaults"
    );
    expect(screen.queryByTestId("outfits-appearance-overflow-menu")).toBeNull();
    expect(document.activeElement).toBe(appearanceTrigger);

    // Outside click dismisses without stealing focus
    fireEvent.click(appearanceTrigger);
    const outsideAppearanceBtn = screen.getByTestId("outside-outfits-btn");
    outsideAppearanceBtn.focus();
    fireEvent.mouseDown(outsideAppearanceBtn);
    expect(screen.queryByTestId("outfits-appearance-overflow-menu")).toBeNull();
    expect(document.activeElement).toBe(outsideAppearanceBtn);
  });
});
