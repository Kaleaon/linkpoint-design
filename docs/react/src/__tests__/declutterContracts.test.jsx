import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider, ThemeContext } from "../context/ThemeContext.jsx";
import { ShellContext } from "../context/ShellContext.jsx";
import ScreenBody from "../components/ScreenBody.jsx";
import SplitDetail from "../components/SplitDetail.jsx";
import MoreHub from "../screens/MoreHub.jsx";
import Settings from "../screens/Settings.jsx";
import Chat from "../screens/Chat.jsx";
import World3D from "../screens/World3D.jsx";
import Parcel from "../screens/Parcel.jsx";
import {
  DECLUTTER_CONTRACTS,
  shouldShowParcelAudioBar,
  shouldShowVoiceChatBar,
  isMoreCategoryDefaultExpanded,
  isSettingsPanelExpanded,
  shouldShowChatAssistStrip,
  getDefaultWorldHudTopEssentials,
  isParcelEstateSectionDefaultExpanded,
  isParcelEstateDangerSection,
} from "../theme/declutterContracts.js";

function withProviders(ui) {
  return (
    <AppProvider>
      <ThemeProvider>
        <ShellContext.Provider value={{ openThemeStudio: () => {} }}>
          {ui}
        </ShellContext.Provider>
      </ThemeProvider>
    </AppProvider>
  );
}

describe("Declutter Contracts v1 React Parity", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("1. Idle media & voice chrome", () => {
    it("hides ParcelAudioBar and VoiceChatBar when idle and shows them when active", () => {
      expect(
        shouldShowParcelAudioBar({
          url: "",
          playing: false,
          status: "IDLE",
          imeVisible: false,
          availableHeightDp: 800,
        })
      ).toBe(false);
      expect(
        shouldShowParcelAudioBar({
          url: "https://radio.baycity.example/jazz.mp3",
          playing: false,
          status: "IDLE",
          imeVisible: true,
          availableHeightDp: 600,
        })
      ).toBe(false);
      expect(
        shouldShowParcelAudioBar({
          url: "https://radio.baycity.example/jazz.mp3",
          playing: false,
          status: "IDLE",
          imeVisible: true,
          availableHeightDp: 720,
        })
      ).toBe(true);

      expect(shouldShowVoiceChatBar({ sessionState: "idle" })).toBe(false);
      expect(shouldShowVoiceChatBar({ sessionState: "closed" })).toBe(false);
      expect(shouldShowVoiceChatBar({ sessionState: "connecting" })).toBe(true);
      expect(shouldShowVoiceChatBar({ sessionState: "connected" })).toBe(true);
      expect(shouldShowVoiceChatBar({ sessionState: "failed" })).toBe(true);
      expect(
        shouldShowVoiceChatBar({ sessionState: "idle", pttActive: true })
      ).toBe(true);

      function ChromeHarness() {
        const { actions } = useApp();
        return (
          <div>
            <button
              type="button"
              data-testid="start-stream"
              onClick={() =>
                actions.setParcelAudioUrl(
                  "https://radio.baycity.example/jazz.mp3"
                )
              }
            >
              Start Stream
            </button>
            <button
              type="button"
              data-testid="connect-voice"
              onClick={() => actions.setVoiceSessionState("connected")}
            >
              Connect Voice
            </button>
            <ScreenBody />
          </div>
        );
      }

      render(withProviders(<ChromeHarness />));
      expect(screen.queryByTestId("parcel-audio-bar")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Toggle voice mode/i })
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId("start-stream"));
      expect(screen.getByTestId("parcel-audio-bar")).toBeInTheDocument();

      fireEvent.click(screen.getByTestId("connect-voice"));
      expect(
        screen.getByRole("button", { name: /Toggle voice mode/i })
      ).toBeInTheDocument();
    });
  });

  describe("2. Split-pane default visibility", () => {
    it("starts collapsed by default and toggles open on demand", () => {
      expect(DECLUTTER_CONTRACTS.splitPane.defaultVisible).toBe(false);

      const mockTheme = {
        V: {
          pri: "#00f0ff",
          ink: "#ffffff",
          ink2: "#aaaaaa",
          outv: "#333333",
          surf: "#111111",
          bg: "#000000",
          rs: "4px",
        },
        t: { font: "sans-serif", dfont: "monospace" },
        d: { split: true },
        isFloat: false,
        scr: "Chat",
      };

      render(
        <AppProvider>
          <ThemeContext.Provider value={mockTheme}>
            <SplitDetail />
          </ThemeContext.Provider>
        </AppProvider>
      );

      expect(
        screen.getByTestId("split-pane-collapsed-rail")
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { level: 2 })
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId("chat-side-pane-toggle"));
      expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();

      // Collapse again
      fireEvent.click(screen.getByTestId("chat-side-pane-toggle"));
      expect(
        screen.getByTestId("split-pane-collapsed-rail")
      ).toBeInTheDocument();
    });
  });

  describe("3. More Hub default section disclosure", () => {
    it("expands World & Social sections and collapses System and Account by default", () => {
      expect(isMoreCategoryDefaultExpanded("World and Assets")).toBe(true);
      expect(isMoreCategoryDefaultExpanded("Social and Grid")).toBe(true);
      expect(isMoreCategoryDefaultExpanded("System and Account")).toBe(false);

      render(withProviders(<MoreHub />));

      const worldToggle = screen.getByTestId(
        "more-section-toggle-world-and-assets"
      );
      const socialToggle = screen.getByTestId(
        "more-section-toggle-social-and-grid"
      );
      const systemToggle = screen.getByTestId(
        "more-section-toggle-system-and-account"
      );

      expect(worldToggle).toHaveAttribute("aria-expanded", "true");
      expect(socialToggle).toHaveAttribute("aria-expanded", "true");
      expect(systemToggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.queryByRole("button", { name: "Settings" })
      ).not.toBeInTheDocument();

      fireEvent.click(systemToggle);
      expect(systemToggle).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByRole("button", { name: "Settings" })
      ).toBeInTheDocument();
    });
  });

  describe("4. Settings panel disclosure & filter auto-expand", () => {
    it("expands Appearance by default, collapses other panels, and auto-expands on filter or search", () => {
      expect(isSettingsPanelExpanded({ panelId: "appearance" })).toBe(true);
      expect(isSettingsPanelExpanded({ panelId: "graphics" })).toBe(false);
      expect(
        isSettingsPanelExpanded({
          panelId: "graphics",
          selectedCategory: "GRAPHICS",
        })
      ).toBe(true);
      expect(
        isSettingsPanelExpanded({
          panelId: "graphics",
          searchQuery: "draw",
        })
      ).toBe(true);

      render(withProviders(<Settings />));

      expect(
        screen.getByTestId("settings-panel-toggle-appearance")
      ).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByTestId("settings-panel-toggle-graphics")
      ).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByLabelText("Draw Distance")).not.toBeInTheDocument();

      // Search query auto-expands matching collapsed panel
      fireEvent.change(screen.getByTestId("settings-search-input"), {
        target: { value: "draw" },
      });
      expect(screen.getByLabelText("Draw Distance")).toBeInTheDocument();
    });
  });

  describe("5. Chat chrome overflow & composer assist strip", () => {
    it("hides secondary chat controls in overflow menu and collapses idle assist strip", () => {
      expect(
        shouldShowChatAssistStrip({
          mentionSuggestions: [],
          emojiSuggestions: [],
          gestureTriggerSuggestions: [],
          isRecalling: false,
        })
      ).toBe(false);
      expect(shouldShowChatAssistStrip({ mentionSuggestions: ["lyra"] })).toBe(
        true
      );

      render(withProviders(<Chat />));

      expect(screen.getByTestId("chat-presence-pill")).toBeInTheDocument();
      expect(screen.getByTestId("chat-search-btn")).toBeInTheDocument();
      expect(
        screen.queryByTestId("chat-overflow-auto-translate")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("chat-overflow-logs")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("chat-composer-assist-strip")
      ).not.toBeInTheDocument();

      // Overflow menu reveals secondary controls
      fireEvent.click(screen.getByTestId("chat-chrome-overflow-btn"));
      expect(
        screen.getByTestId("chat-overflow-auto-translate")
      ).toBeInTheDocument();
      expect(screen.getByTestId("chat-overflow-logs")).toBeInTheDocument();

      // Typing '@' reveals the composer assist strip
      const composer = screen.getByLabelText("Chat message");
      fireEvent.change(composer, { target: { value: "@ny" } });
      expect(
        screen.getByTestId("chat-composer-assist-strip")
      ).toBeInTheDocument();
    });
  });

  describe("6. World 3D HUD progressive disclosure", () => {
    it("exposes compact top essentials and keeps CAM/GFX strip collapsed by default", () => {
      expect(getDefaultWorldHudTopEssentials(false)).toEqual([
        "VOICE",
        "QUICK_PREFS",
        "TOOLS_MENU",
      ]);
      expect(getDefaultWorldHudTopEssentials(true)).toEqual([
        "AUDIO_MUTE",
        "VOICE",
        "QUICK_PREFS",
        "TOOLS_MENU",
      ]);

      render(withProviders(<World3D />));

      expect(
        screen.getByTestId("world-hud-top-essentials")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("world-hud-essential-voice")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("world-hud-essential-quick_prefs")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("world-hud-essential-tools_menu")
      ).toBeInTheDocument();

      const camToggle = screen.getByTestId("world-cam-controls-toggle");
      expect(camToggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByText("GFX")).not.toBeInTheDocument();

      fireEvent.click(camToggle);
      expect(camToggle).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByText("GFX")).toBeInTheDocument();
    });
  });

  describe("7. Parcel & Estate admin accordion disclosure", () => {
    it("matches contract defaults and isolates Estate danger zones collapsed by default", () => {
      expect(isParcelEstateSectionDefaultExpanded("parcel_hero")).toBe(true);
      expect(isParcelEstateSectionDefaultExpanded("parcel_media_stream")).toBe(
        true
      );
      expect(
        isParcelEstateSectionDefaultExpanded("watchdog_urgent_leases")
      ).toBe(true);
      expect(isParcelEstateSectionDefaultExpanded("parcel_rights_flags")).toBe(
        false
      );
      expect(isParcelEstateSectionDefaultExpanded("estate_region_flags")).toBe(
        false
      );
      expect(
        isParcelEstateSectionDefaultExpanded("estate_debug_switches")
      ).toBe(false);
      expect(isParcelEstateSectionDefaultExpanded("estate_object_return")).toBe(
        false
      );
      expect(isParcelEstateDangerSection("estate_debug_switches")).toBe(true);
      expect(isParcelEstateDangerSection("estate_object_return")).toBe(true);
      expect(isParcelEstateDangerSection("estate_danger_actions")).toBe(true);
      expect(isParcelEstateDangerSection("parcel_rights_flags")).toBe(false);

      function ParcelHarness() {
        const { actions } = useApp();
        return (
          <div>
            <button
              type="button"
              data-testid="switch-to-estate"
              onClick={() => actions.setTab("Parcel", "ESTATE")}
            >
              Estate Tab
            </button>
            <Parcel />
          </div>
        );
      }

      render(withProviders(<ParcelHarness />));

      // Hero stays expanded; secondary GENERAL accordions start collapsed
      expect(screen.getByTestId("parcel-hero-panel")).toBeInTheDocument();
      const primToggle = screen.getByTestId(
        "parcel-section-toggle-parcel_prim_capacity"
      );
      const flagsToggle = screen.getByTestId(
        "parcel-section-toggle-parcel_rights_flags"
      );
      expect(primToggle).toHaveAttribute("aria-expanded", "false");
      expect(flagsToggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.queryByRole("button", { name: "Apply parcel permissions" })
      ).not.toBeInTheDocument();

      // Expanding Rights & Flags reveals flag toggles + paired Apply button
      fireEvent.click(flagsToggle);
      expect(flagsToggle).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByRole("button", { name: "Apply parcel permissions" })
      ).toBeInTheDocument();

      // Switch to ESTATE sub-view and verify routine & danger accordions start collapsed
      fireEvent.click(screen.getByTestId("switch-to-estate"));
      expect(screen.getByTestId("estate-admin-prototype")).toBeInTheDocument();

      const regionToggle = screen.getByTestId(
        "estate-section-toggle-estate_region_flags"
      );
      const debugToggle = screen.getByTestId(
        "estate-section-toggle-estate_debug_switches"
      );
      const returnToggle = screen.getByTestId(
        "estate-section-toggle-estate_object_return"
      );
      expect(regionToggle).toHaveAttribute("aria-expanded", "false");
      expect(debugToggle).toHaveAttribute("aria-expanded", "false");
      expect(returnToggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.queryByRole("button", { name: "Return resident objects" })
      ).not.toBeInTheDocument();

      // Expanding danger zone reveals destructive object return & kick actions
      fireEvent.click(returnToggle);
      expect(returnToggle).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByRole("button", { name: "Return resident objects" })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Kick resident from estate" })
      ).toBeInTheDocument();
    });
  });
});
