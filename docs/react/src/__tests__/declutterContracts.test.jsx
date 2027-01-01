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
import Parcel from "../screens/Parcel.jsx";
import Radar from "../screens/Radar.jsx";
import Friends from "../screens/Friends.jsx";
import Groups from "../screens/Groups.jsx";
import Outfits from "../screens/Outfits.jsx";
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
  isParcelEstateSectionDefaultExpanded,
  isParcelEstateDangerSection,
  isRadarFilterStripDefaultExpanded,
  isRadarModerationDefaultExpanded,
  isRadarSecondaryActionsDefaultExpanded,
  isFriendCardDisclosureDefaultExpanded,
  isAreaSearchSectionExpanded,
  getPoserDrawerAlwaysVisibleSections,
  getPoserDrawerDefaultCollapsedSections,
  isPoserSectionDefaultExpanded,
  isAppearanceSectionExpanded,
  isOutfitsWornGroupDefaultExpanded,
  getBodyShapeHeaderActions,
  getOutfitsInspectorActions,
  getProfileQuickActionsContract,
  isFriendDetailSectionDefaultExpanded,
  isFriendDetailDangerSection,
  isGroupNotificationRuleSectionDefaultExpanded,
  getEventDetailDialogFooterActions,
  getMerchantReplyTemplateRowActions,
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
        "SLT_CLOCK",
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

  describe("8. People Radar collapsed filter strip & overflow accordions", () => {
    it("starts with filters collapsed, displays active filter badge, and collapses moderation in overflow sheet", () => {
      expect(isRadarFilterStripDefaultExpanded()).toBe(false);
      expect(isRadarSecondaryActionsDefaultExpanded()).toBe(true);
      expect(isRadarModerationDefaultExpanded()).toBe(false);
      expect(
        DECLUTTER_CONTRACTS.peopleRadar.overflowModerationDangerStyle
      ).toBe(true);

      render(withProviders(<Radar />));

      const filterToggle = screen.getByTestId("radar-toggle-filters");
      expect(filterToggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.queryByTestId("radar-filter-chip-strip")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("radar-active-filters")
      ).not.toBeInTheDocument();

      // Expand filters and activate a non-default filter
      fireEvent.click(filterToggle);
      expect(filterToggle).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByTestId("radar-filter-chip-strip")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("radar-filter-chat"));

      // Collapse filters and verify active count badge remains visible
      fireEvent.click(filterToggle);
      expect(filterToggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.getByTestId("radar-active-filters")).toHaveTextContent(
        "1 ACTIVE"
      );

      // Tap first avatar and open More overflow sheet
      fireEvent.click(screen.getByLabelText("Nyx Vaher"));
      fireEvent.click(screen.getByTestId("radar-action-more"));
      expect(screen.getByTestId("radar-overflow-sheet")).toBeInTheDocument();

      // Secondary actions accordion starts expanded; moderation starts collapsed
      expect(
        screen.getByTestId("radar-overflow-toggle-secondary")
      ).toHaveAttribute("aria-expanded", "true");
      const modToggle = screen.getByTestId("radar-overflow-toggle-moderation");
      expect(modToggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByLabelText("EJECT")).not.toBeInTheDocument();

      fireEvent.click(modToggle);
      expect(modToggle).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByLabelText("EJECT")).toBeInTheDocument();
    });
  });

  describe("9. People Friends compact card disclosures", () => {
    it("keeps primary IM visible and collapses per-card permissions and secondary actions by default", () => {
      expect(isFriendCardDisclosureDefaultExpanded()).toBe(false);
      expect(DECLUTTER_CONTRACTS.peopleFriends.primaryImAlwaysVisible).toBe(
        true
      );
      expect(DECLUTTER_CONTRACTS.peopleFriends.collapsedCardSections).toEqual([
        "permissions",
        "secondaryActions",
      ]);

      render(withProviders(<Friends />));

      // Primary IM button is immediately visible on cards
      expect(screen.getByTestId("friend-card-im-fr-1")).toBeInTheDocument();

      // Per-card permission & secondary action wall is collapsed by default
      const cardToggle = screen.getByTestId("friend-card-toggle-fr-1");
      expect(cardToggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.queryByTestId("friend-card-permissions-fr-1")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("friend-card-actions-fr-1")
      ).not.toBeInTheDocument();

      // Expanding reveals the 3 permission toggles and secondary actions
      fireEvent.click(cardToggle);
      expect(cardToggle).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByTestId("friend-card-permissions-fr-1")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("friend-card-actions-fr-1")
      ).toBeInTheDocument();
    });
  });

  describe("10. Area Search filter accordion disclosure contract", () => {
    it("expands display/range/sort by default, collapses advanced sections, and auto-expands active filters unless manually overridden", () => {
      expect(
        DECLUTTER_CONTRACTS.areaSearchFilters.defaultExpandedSections
      ).toEqual(["display", "range", "sort"]);
      expect(
        DECLUTTER_CONTRACTS.areaSearchFilters.defaultCollapsedSections
      ).toEqual([
        "objectFlags",
        "clickAction",
        "distance",
        "exclude",
        "permissions",
        "forSale",
      ]);

      expect(isAreaSearchSectionExpanded({ sectionId: "display" })).toBe(true);
      expect(isAreaSearchSectionExpanded({ sectionId: "range" })).toBe(true);
      expect(isAreaSearchSectionExpanded({ sectionId: "sort" })).toBe(true);
      expect(isAreaSearchSectionExpanded({ sectionId: "objectFlags" })).toBe(
        false
      );
      expect(
        isAreaSearchSectionExpanded({
          sectionId: "objectFlags",
          activeFilterCount: 1,
        })
      ).toBe(true);
      expect(
        isAreaSearchSectionExpanded({
          sectionId: "objectFlags",
          activeFilterCount: 2,
          manualOverrides: { objectFlags: false },
        })
      ).toBe(false);
    });
  });

  describe("11. Appearance editors & outfits progressive disclosure", () => {
    it("evaluates appearanceEditors contract predicates accurately", () => {
      expect(isOutfitsWornGroupDefaultExpanded("body")).toBe(true);
      expect(isOutfitsWornGroupDefaultExpanded("clothing")).toBe(true);
      expect(isOutfitsWornGroupDefaultExpanded("attachments")).toBe(false);

      expect(
        isAppearanceSectionExpanded({
          sectionId: "shape_body",
          isActiveCategory: true,
        })
      ).toBe(true);
      expect(
        isAppearanceSectionExpanded({
          sectionId: "shape_head",
          isActiveCategory: false,
        })
      ).toBe(false);
      expect(
        isAppearanceSectionExpanded({
          sectionId: "hoverHeight",
          hoverHeightMeters: 0,
        })
      ).toBe(false);
      expect(
        isAppearanceSectionExpanded({
          sectionId: "hoverHeight",
          hoverHeightMeters: 0.08,
        })
      ).toBe(true);
      expect(
        isAppearanceSectionExpanded({
          sectionId: "shape_head",
          searchQuery: "jaw",
          hasMatchingSearchResults: true,
        })
      ).toBe(true);
      expect(
        isAppearanceSectionExpanded({
          sectionId: "shape_head",
          searchQuery: "jaw",
          hasMatchingSearchResults: true,
          manualOverrides: { shape_head: false },
        })
      ).toBe(false);

      const studioActions = getBodyShapeHeaderActions();
      expect(studioActions.primary).toEqual([
        "undo",
        "redo",
        "compare",
        "syncToGrid",
        "revert",
        "overflowMenu",
      ]);
      expect(studioActions.overflow).toContain("poseStand");
      expect(studioActions.overflow).toContain("exportXml");
      expect(studioActions.overflow).toContain("importXml");

      const inspectorActions = getOutfitsInspectorActions();
      expect(inspectorActions.primary).toEqual([
        "primaryAction",
        "overflowMenu",
      ]);
      expect(inspectorActions.overflow).toContain("addToLook");
      expect(inspectorActions.overflow).toContain("rebake");
    });

    it("wraps Outfits WORN groups in AccordionSection and moves secondary header actions to overflow", () => {
      render(withProviders(<Outfits />));

      expect(screen.getByTestId("outfits-worn-toggle-body")).toHaveAttribute(
        "aria-expanded",
        "true"
      );
      expect(
        screen.getByTestId("outfits-worn-toggle-clothing")
      ).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByTestId("outfits-worn-toggle-attachments")
      ).toHaveAttribute("aria-expanded", "false");

      expect(
        screen.queryByTestId("outfits-overflow-detach-all")
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("outfits-header-overflow-btn"));
      expect(
        screen.getByTestId("outfits-overflow-detach-all")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("outfits-overflow-reset-skeleton")
      ).toBeInTheDocument();
    });

    it("renders Outfits APPEARANCE sub-view with 1-tap history, overflow menu, collapsed hover height, and search auto-expand with manual override", () => {
      function AppearanceHarness() {
        const { actions } = useApp();
        return (
          <div>
            <button
              type="button"
              data-testid="switch-to-appearance"
              onClick={() => actions.setTab("Outfits", "APPEARANCE")}
            >
              Appearance
            </button>
            <Outfits />
          </div>
        );
      }

      render(withProviders(<AppearanceHarness />));
      fireEvent.click(screen.getByTestId("switch-to-appearance"));

      expect(
        screen.getByTestId("outfits-appearance-subview")
      ).toBeInTheDocument();
      expect(screen.getByTestId("outfits-appearance-undo")).toBeInTheDocument();
      expect(screen.getByTestId("outfits-appearance-redo")).toBeInTheDocument();
      expect(
        screen.getByTestId("outfits-appearance-compare")
      ).toBeInTheDocument();
      expect(screen.getByTestId("outfits-appearance-sync")).toBeInTheDocument();

      // Secondary utilities live in compact overflow menu
      expect(
        screen.queryByTestId("outfits-appearance-overflow-pose-stand")
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("outfits-appearance-overflow-btn"));
      expect(
        screen.getByTestId("outfits-appearance-overflow-pose-stand")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("outfits-appearance-overflow-export-xml")
      ).toBeInTheDocument();

      // Body expanded by default; Head & Hover Height (0.00m) collapsed by default
      expect(
        screen.getByTestId("appearance-shape-toggle-body")
      ).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByTestId("appearance-shape-toggle-head")
      ).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.getByTestId("appearance-section-toggle-hover-height")
      ).toHaveAttribute("aria-expanded", "false");

      // Search auto-expands matching Head category
      fireEvent.change(screen.getByTestId("outfits-appearance-search"), {
        target: { value: "stretch" },
      });
      expect(
        screen.getByTestId("appearance-shape-toggle-head")
      ).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByTestId("appearance-slider-head_stretch")
      ).toBeInTheDocument();

      // Manual collapse overrides search auto-expand
      fireEvent.click(screen.getByTestId("appearance-shape-toggle-head"));
      expect(
        screen.getByTestId("appearance-shape-toggle-head")
      ).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.queryByTestId("appearance-slider-head_stretch")
      ).not.toBeInTheDocument();
    });
  });

  describe("12. Parcel & Estate admin accordion disclosure", () => {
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

  describe("11. Social, event, and merchant progressive-disclosure contracts", () => {
    it("enforces overflow and accordion defaults for profile quick actions, friend detail sheet, event dialog, and merchant reply templates", () => {
      const profileQa = getProfileQuickActionsContract();
      expect(profileQa.maxPrimaryResidentActions).toBe(2);
      expect(profileQa.primary).toEqual(["im", "offerTeleport"]);
      expect(profileQa.moderationInOverflowMenu).toBe(true);
      expect(profileQa.moderationOverflow).toEqual([
        "blockToggle",
        "reportAbuse",
      ]);

      expect(isFriendDetailSectionDefaultExpanded("social")).toBe(true);
      expect(isFriendDetailSectionDefaultExpanded("utilities")).toBe(false);
      expect(isFriendDetailSectionDefaultExpanded("moderation")).toBe(false);
      expect(isFriendDetailSectionDefaultExpanded("permissions")).toBe(false);
      expect(isFriendDetailSectionDefaultExpanded("aliasAndSets")).toBe(false);
      expect(
        isFriendDetailSectionDefaultExpanded("identityLinksAndNotes")
      ).toBe(false);
      expect(isFriendDetailDangerSection("moderation")).toBe(true);
      expect(isFriendDetailDangerSection("social")).toBe(false);

      const eventFooter = getEventDetailDialogFooterActions();
      expect(eventFooter.singlePrimaryFooterRow).toBe(true);
      expect(eventFooter.maxPrimaryFooterActions).toBe(2);
      expect(eventFooter.primary).toEqual(["teleport", "remindMe"]);
      expect(eventFooter.overflow).toEqual([
        "createLandmark",
        "saveToCalendar",
        "showOnMap",
        "hostProfile",
      ]);

      const merchantTemplates = getMerchantReplyTemplateRowActions();
      expect(merchantTemplates.maxInlineRowActionButtons).toBe(1);
      expect(merchantTemplates.rowActionTrigger).toBe("overflowMenu");
      expect(merchantTemplates.overflow).toEqual([
        "moveUp",
        "moveDown",
        "edit",
        "delete",
      ]);
      expect(merchantTemplates.minTouchTargetDp).toBe(48);
    });

    it("renders Groups.jsx notification rules sheet with Delivery Mode expanded and Quiet Hours / keyword accordions collapsed by default", () => {
      expect(
        isGroupNotificationRuleSectionDefaultExpanded("deliveryMode")
      ).toBe(true);
      expect(isGroupNotificationRuleSectionDefaultExpanded("quietHours")).toBe(
        false
      );
      expect(
        isGroupNotificationRuleSectionDefaultExpanded("mutedSpamKeywords")
      ).toBe(false);
      expect(
        isGroupNotificationRuleSectionDefaultExpanded("watchedKeywords")
      ).toBe(false);

      render(withProviders(<Groups />));

      expect(
        screen.queryByTestId("group-notification-rules-sheet")
      ).not.toBeInTheDocument();

      // Open rules sheet for first group
      const rulesButtons = screen.getAllByRole("button", {
        name: /Configure notification rules for/i,
      });
      expect(rulesButtons.length).toBeGreaterThan(0);
      fireEvent.click(rulesButtons[0]);

      expect(
        screen.getByTestId("group-notification-rules-sheet")
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("group-rules-section-deliveryMode")
      ).toBeInTheDocument();

      const quietToggle = screen.getByTestId("group-rules-toggle-quietHours");
      const spamToggle = screen.getByTestId(
        "group-rules-toggle-mutedSpamKeywords"
      );
      const watchedToggle = screen.getByTestId(
        "group-rules-toggle-watchedKeywords"
      );

      expect(quietToggle).toHaveAttribute("aria-expanded", "false");
      expect(spamToggle).toHaveAttribute("aria-expanded", "false");
      expect(watchedToggle).toHaveAttribute("aria-expanded", "false");
      expect(
        screen.getByTestId("group-rules-active-quietHours")
      ).toHaveTextContent("22:00 - 08:00");

      // Expanding Quiet Hours reveals the schedule toggle
      fireEvent.click(quietToggle);
      expect(quietToggle).toHaveAttribute("aria-expanded", "true");
      expect(
        screen.getByTestId("group-rules-quiet-hours-switch")
      ).toBeInTheDocument();
    });
  });
});
