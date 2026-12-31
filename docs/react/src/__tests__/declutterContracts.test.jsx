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
import CreativeStudioSheet from "../components/CreativeStudioSheet.jsx";
import {
  DECLUTTER_CONTRACTS,
  shouldShowParcelAudioBar,
  shouldShowVoiceChatBar,
  isMoreCategoryDefaultExpanded,
  isSettingsPanelExpanded,
  shouldShowChatAssistStrip,
  getDefaultWorldHudTopEssentials,
  isEepSectionDefaultExpanded,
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

  describe("7. EEP Environment Editor accordion disclosure & compact footer", () => {
    it("resolves default EEP group expansion from contract and renders accordions with override badges and overflow footer", () => {
      expect(isEepSectionDefaultExpanded("sun_moon_geometry")).toBe(true);
      expect(isEepSectionDefaultExpanded("water_absorption_fog")).toBe(true);
      expect(isEepSectionDefaultExpanded("day_cycle_scrubber")).toBe(true);
      expect(isEepSectionDefaultExpanded("sunlight_horizon")).toBe(false);
      expect(isEepSectionDefaultExpanded("atmosphere_clouds_ibl")).toBe(false);
      expect(isEepSectionDefaultExpanded("surface_reflections")).toBe(false);

      render(
        withProviders(
          <CreativeStudioSheet
            inline={true}
            formFactor="phone"
            initialStudioId="eep-editor-dialog"
          />
        )
      );

      // Sky tab defaults: Sun & Moon Geometry expanded (4), Sunlight & Horizon (7) and Atmosphere (6) collapsed
      expect(
        screen.getByTestId("eep-section-toggle-sun_moon_geometry")
      ).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByTestId("eep-section-count-sun_moon_geometry")
      ).toHaveTextContent("4");
      expect(
        screen.getByTestId("eep-section-toggle-sunlight_horizon")
      ).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.getByTestId("eep-section-count-sunlight_horizon")
      ).toHaveTextContent("7");
      expect(
        screen.getByTestId("eep-section-toggle-atmosphere_clouds_ibl")
      ).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.getByTestId("eep-section-count-atmosphere_clouds_ibl")
      ).toHaveTextContent("6");

      // Expand Sunlight & Horizon, modify a slider, collapse -> active override badge appears
      const sunlightToggle = screen.getByTestId(
        "eep-section-toggle-sunlight_horizon"
      );
      fireEvent.click(sunlightToggle);
      expect(sunlightToggle).toHaveAttribute("aria-expanded", "true");
      fireEvent.change(screen.getByTestId("eep-slider-sunlightR"), {
        target: { value: "1.4" },
      });
      fireEvent.click(sunlightToggle);
      expect(sunlightToggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.getByTestId("eep-section-active-sunlight_horizon")
      ).toBeInTheDocument();

      // Switch to Water tab: Water Absorption & Fog expanded (5), Surface Reflections collapsed (4)
      fireEvent.click(screen.getByRole("button", { name: "Water" }));
      expect(
        screen.getByTestId("eep-section-toggle-water_absorption_fog")
      ).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByTestId("eep-section-count-water_absorption_fog")
      ).toHaveTextContent("5");
      expect(
        screen.getByTestId("eep-section-toggle-surface_reflections")
      ).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.getByTestId("eep-section-count-surface_reflections")
      ).toHaveTextContent("4");

      // Compact footer renders primary Apply/Save + overflow menu with secondary actions
      expect(screen.getByTestId("eep-compact-footer")).toBeInTheDocument();
      expect(screen.getByTestId("eep-footer-apply")).toBeInTheDocument();
      expect(screen.getByTestId("eep-footer-save")).toBeInTheDocument();
      expect(
        screen.queryByTestId("eep-footer-overflow-menu")
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId("eep-footer-overflow-toggle"));
      expect(
        screen.getByTestId("eep-footer-overflow-menu")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("eep-overflow-apply-parcel")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("eep-overflow-apply-region")
      ).toBeInTheDocument();
      expect(screen.getByTestId("eep-overflow-load")).toBeInTheDocument();
      expect(screen.getByTestId("eep-overflow-revert")).toBeInTheDocument();

      // Revert clears active override badge
      fireEvent.click(screen.getByTestId("eep-overflow-revert"));
      fireEvent.click(screen.getByRole("button", { name: "Sky" }));
      expect(
        screen.queryByTestId("eep-section-active-sunlight_horizon")
      ).not.toBeInTheDocument();
    });
  });
});
