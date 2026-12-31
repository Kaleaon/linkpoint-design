import declutterContracts from "../../../declutter-contracts.v1.json";

export const DECLUTTER_CONTRACTS = declutterContracts;

/**
 * Parcel audio bar visibility predicate matching declutter-contracts.v1.json.
 * Stays hidden when idle (no configured URL, not active/loading, not metered-held, no error).
 */
export function shouldShowParcelAudioBar(input) {
  if (!input) return false;
  const {
    url = "",
    status = "stopped",
    meteredPaused = false,
    error = null,
    imeVisible = false,
    availableHeightDp = 900,
  } = input;
  const cfg = DECLUTTER_CONTRACTS.parcelAudioBar;
  const triggers = new Set(cfg.showWhen || []);
  const hasUrl =
    triggers.has("configuredUrl") && String(url ?? "").trim().length > 0;
  const isActive =
    triggers.has("activeStream") &&
    (status === "playing" || status === "loading");
  const isMeteredHeld = triggers.has("meteredPaused") && Boolean(meteredPaused);
  const isError =
    triggers.has("error") && (status === "error" || Boolean(error));

  const hasContent = hasUrl || isActive || isMeteredHeld || isError;
  if (!hasContent) return Boolean(cfg.defaultVisibleWhenIdle);
  if (
    cfg.hideOnConstrainedIme &&
    imeVisible &&
    availableHeightDp < cfg.imeVisibleMinHeightDp
  ) {
    return false;
  }
  return true;
}

/**
 * Voice chat bar visibility predicate matching declutter-contracts.v1.json.
 * Stays hidden in idle/closing/closed session states unless PTT is active.
 */
export function shouldShowVoiceChatBar(input) {
  if (!input) return false;
  const { sessionState, status, pttActive = false } = input;
  const cfg = DECLUTTER_CONTRACTS.voiceBar;
  if (cfg.visibleWhenPttActive && pttActive) return true;
  const normalized = String(sessionState ?? status ?? "idle").toLowerCase();
  if ((cfg.visibleSessionStates || []).includes(normalized)) return true;
  if ((cfg.hiddenSessionStates || []).includes(normalized)) return false;
  return Boolean(cfg.defaultVisibleWhenIdle);
}

/**
 * Default expanded state for a canonical More hub category.
 */
export function isMoreCategoryDefaultExpanded(category) {
  const cfg = DECLUTTER_CONTRACTS.moreHub;
  if ((cfg.defaultCollapsedCategories || []).includes(category)) return false;
  if ((cfg.defaultExpandedCategories || []).includes(category)) return true;
  return true;
}

/**
 * Resolves whether a Settings panel is expanded given filter, search, and manual overrides.
 */
export function isSettingsPanelExpanded({
  panelId,
  selectedCategory = null,
  searchQuery = "",
  manualOverrides = {},
} = {}) {
  const cfg = DECLUTTER_CONTRACTS.settingsPanels;
  if ((cfg.nonCollapsiblePanelIds || []).includes(panelId)) return true;
  if (
    cfg.manualToggleOverridesFilterAutoExpand &&
    Object.prototype.hasOwnProperty.call(manualOverrides, panelId)
  ) {
    return Boolean(manualOverrides[panelId]);
  }
  if (cfg.autoExpandOnCategoryFilter && selectedCategory != null) return true;
  if (
    cfg.autoExpandOnSearchQuery &&
    String(searchQuery || "").trim().length > 0
  ) {
    return true;
  }
  if ((cfg.defaultExpandedPanelIds || []).includes(panelId)) return true;
  return !cfg.defaultCollapsedOtherPanels;
}

/**
 * Chat composer assist strip visibility predicate.
 * Collapses to zero height (hidden) when idle.
 */
export function shouldShowChatAssistStrip({
  mentionSuggestions = [],
  emojiSuggestions = [],
  gestureTriggerSuggestions = [],
  isRecalling = false,
} = {}) {
  const cfg = DECLUTTER_CONTRACTS.chatChrome;
  const triggers = new Set(cfg.assistStripShowTriggers || []);
  const hasTrigger =
    (triggers.has("mentionSuggestions") && mentionSuggestions.length > 0) ||
    (triggers.has("emojiSuggestions") && emojiSuggestions.length > 0) ||
    (triggers.has("gestureTriggerSuggestions") &&
      gestureTriggerSuggestions.length > 0) ||
    (triggers.has("historyRecall") && Boolean(isRecalling));
  return hasTrigger ? true : !cfg.assistStripCollapsedWhenIdle;
}

/**
 * Default top essentials HUD chips for compact vs tablet viewports.
 */
export function getDefaultWorldHudTopEssentials(isTabletViewport = false) {
  const cfg = DECLUTTER_CONTRACTS.worldHud;
  return isTabletViewport
    ? [...cfg.defaultTopEssentialsTablet]
    : [...cfg.defaultTopEssentialsCompact];
}

/**
 * Default expanded state for the People Radar filter and utility strip.
 */
export function isRadarFilterStripDefaultExpanded() {
  return Boolean(DECLUTTER_CONTRACTS.peopleRadar?.defaultFilterStripExpanded);
}

/**
 * Default expanded state for the People Radar overflow-sheet moderation accordion.
 */
export function isRadarModerationDefaultExpanded() {
  return Boolean(
    DECLUTTER_CONTRACTS.peopleRadar?.overflowModerationExpandedByDefault
  );
}

/**
 * Default expanded state for the People Radar overflow-sheet secondary actions accordion.
 */
export function isRadarSecondaryActionsDefaultExpanded() {
  return Boolean(
    DECLUTTER_CONTRACTS.peopleRadar?.overflowSecondaryExpandedByDefault
  );
}

/**
 * Default expanded state for a per-card Friends permissions & secondary actions disclosure.
 */
export function isFriendCardDisclosureDefaultExpanded() {
  return Boolean(
    DECLUTTER_CONTRACTS.peopleFriends?.defaultCardDisclosureExpanded
  );
}

/**
 * Resolves whether an Area Search filter accordion section is expanded given
 * active filter counts and manual user overrides.
 */
export function isAreaSearchSectionExpanded({
  sectionId,
  activeFilterCount = 0,
  manualOverrides = {},
} = {}) {
  const cfg = DECLUTTER_CONTRACTS.areaSearchFilters;
  if (
    cfg?.manualToggleOverridesAutoExpand &&
    Object.prototype.hasOwnProperty.call(manualOverrides, sectionId)
  ) {
    return Boolean(manualOverrides[sectionId]);
  }
  if ((cfg?.defaultExpandedSections || []).includes(sectionId)) return true;
  if (cfg?.autoExpandCollapsedWithActiveFilter && activeFilterCount > 0) {
    return true;
  }
  if ((cfg?.defaultCollapsedSections || []).includes(sectionId)) return false;
  return false;
}
