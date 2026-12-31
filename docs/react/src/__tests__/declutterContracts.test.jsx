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
import { PoserDrawer } from "../components/WorldHudDrawerShell.jsx";
import {
  DECLUTTER_CONTRACTS,
  shouldShowParcelAudioBar,
  shouldShowParcelAudioBarForScreen,
  shouldShowVoiceChatBar,
  isMoreCategoryDefaultExpanded,
  isSettingsPanelExpanded,
  shouldShowChatAssistStrip,
  getDefaultWorldHudTopEssentials,
  isEepSectionDefaultExpanded,
  getPoserDrawerAlwaysVisibleSections,
  getPoserDrawerDefaultCollapsedSections,
  isPoserSectionDefaultExpanded,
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
    it("hides ParcelAudioBar and VoiceChatBar when idle, shows them when active, and suppresses ParcelAudioBar on Chat when voice is active", () => {
      expect(
        shouldShowParcelAudioBar({
          url: "",
          playing: false,
          status: "stopped",
          imeVisible: false,
          availableHeightDp: 800,
        })
      ).toBe(false);
      // Configured URL alone without active/error/meteredPaused stays hidden
      expect(
        shouldShowParcelAudioBar({
          url: "https://radio.baycity.example/jazz.mp3",
          playing: false,
          status: "stopped",
          imeVisible: false,
          availableHeightDp: 800,
        })
      ).toBe(false);
      expect(
        shouldShowParcelAudioBar({
          url: "https://radio.baycity.example/jazz.mp3",
          status: "playing",
          imeVisible: true,
          availableHeightDp: 600,
        })
      ).toBe(false);
      expect(
        shouldShowParcelAudioBar({
          url: "https://radio.baycity.example/jazz.mp3",
          status: "playing",
          imeVisible: true,
          availableHeightDp: 720,
        })
      ).toBe(true);

      // Single-bar arbitration on Chat
      expect(
        shouldShowParcelAudioBarForScreen({
          screen: "Chat",
          parcelAudio: { status: "playing" },
          voice: { status: "connected", pttActive: false },
        })
      ).toBe(false);
      expect(
        shouldShowParcelAudioBarForScreen({
          screen: "Radar",
          parcelAudio: { status: "playing" },
          voice: { status: "connected", pttActive: false },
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
              onClick={() => {
                actions.setParcelAudioUrl(
                  "https://radio.baycity.example/jazz.mp3"
                );
                actions.setParcelAudioStatus("playing", null);
              }}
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

      // Connecting voice on Chat suppresses ParcelAudioBar so zero stacked bars appear
      fireEvent.click(screen.getByTestId("connect-voice"));
      expect(
        screen.getByRole("button", { name: /Toggle voice mode/i })
      ).toBeInTheDocument();
      expect(screen.queryByTestId("parcel-audio-bar")).not.toBeInTheDocument();
      expect(
        screen.getByTestId("voice-chat-bar-music-indicator")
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
    it("exposes unified SOUND top essentials on compact and tablet viewports and keeps CAM/GFX strip collapsed by default", () => {
      expect(getDefaultWorldHudTopEssentials(false)).toEqual([
        "SOUND",
        "QUICK_PREFS",
        "TOOLS_MENU",
      ]);
      expect(getDefaultWorldHudTopEssentials(true)).toEqual([
        "SOUND",
        "QUICK_PREFS",
        "TOOLS_MENU",
      ]);

      render(withProviders(<World3D />));

      expect(
        screen.getByTestId("world-hud-top-essentials")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("world-hud-essential-sound")
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId("world-hud-essential-audio_mute")
      ).not.toBeInTheDocument();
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

    it("enforces PoserDrawer default-collapsed secondary accordions and active-override badges", () => {
      expect(getPoserDrawerAlwaysVisibleSections()).toEqual([
        "quick_presets",
        "body_group_joint",
      ]);
      expect(getPoserDrawerDefaultCollapsedSections()).toEqual([
        "publish_capture",
        "timeline",
        "spatial_alignment",
        "group_presets",
      ]);
      expect(isPoserSectionDefaultExpanded("quick_presets")).toBe(true);
      expect(isPoserSectionDefaultExpanded("body_group_joint")).toBe(true);
      expect(isPoserSectionDefaultExpanded("publish_capture")).toBe(false);
      expect(isPoserSectionDefaultExpanded("timeline")).toBe(false);
      expect(isPoserSectionDefaultExpanded("spatial_alignment")).toBe(false);
      expect(isPoserSectionDefaultExpanded("group_presets")).toBe(false);

      render(withProviders(<PoserDrawer />));

      // Primary Quick Presets and Reset controls are immediately visible
      expect(screen.getByTestId("poser-preset-stand")).toBeInTheDocument();
      expect(screen.getByTestId("poser-reset-pose")).toBeInTheDocument();

      // Secondary workflows start collapsed with 44px touch targets and no active badges
      const secondaryIds = [
        "publish_capture",
        "timeline",
        "spatial_alignment",
        "group_presets",
      ];
      for (const id of secondaryIds) {
        const toggle = screen.getByTestId(`poser-accordion-toggle-${id}`);
        expect(toggle).toHaveAttribute("aria-expanded", "false");
        expect(toggle.style.minHeight).toBe("44px");
        expect(
          screen.queryByTestId(`poser-accordion-active-${id}`)
        ).not.toBeInTheDocument();
      }

      // Picking a non-default pose surfaces the Publish & Capture active-override badge while collapsed
      fireEvent.click(screen.getByTestId("poser-preset-portrait"));
      expect(
        screen.getByTestId("poser-accordion-active-publish_capture")
      ).toBeInTheDocument();

      // Expanding Spatial Alignment, nudging X, and collapsing surfaces its active-override badge
      const spatialToggle = screen.getByTestId(
        "poser-accordion-toggle-spatial_alignment"
      );
      fireEvent.click(spatialToggle);
      expect(spatialToggle).toHaveAttribute("aria-expanded", "true");
      fireEvent.click(screen.getByTestId("poser-spatial-nudge-right"));
      fireEvent.click(spatialToggle);
      expect(spatialToggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.getByTestId("poser-accordion-active-spatial_alignment")
      ).toBeInTheDocument();

      // Expanding Timeline, adding a keyframe, and collapsing surfaces its active-override badge
      const timelineToggle = screen.getByTestId(
        "poser-accordion-toggle-timeline"
      );
      fireEvent.click(timelineToggle);
      fireEvent.click(screen.getByTestId("poser-timeline-add-keyframe"));
      fireEvent.click(timelineToggle);
      expect(
        screen.getByTestId("poser-accordion-active-timeline")
      ).toBeInTheDocument();

      // Expanding Group Presets, selecting a preset, and collapsing surfaces its active-override badge
      const groupToggle = screen.getByTestId(
        "poser-accordion-toggle-group_presets"
      );
      fireEvent.click(groupToggle);
      fireEvent.click(screen.getByTestId("poser-group-preset-couple-portrait"));
      fireEvent.click(groupToggle);
      expect(
        screen.getByTestId("poser-accordion-active-group_presets")
      ).toBeInTheDocument();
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
