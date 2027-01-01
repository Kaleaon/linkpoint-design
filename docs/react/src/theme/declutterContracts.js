import declutterContracts from "../../../declutter-contracts.v1.json";

export const DECLUTTER_CONTRACTS = declutterContracts;

/**
 * Parcel audio bar visibility predicate matching declutter-contracts.v1.json.
 * Stays hidden when idle (not active/loading, not metered-held, no error).
 */
export function shouldShowParcelAudioBar(input) {
  if (!input) return false;
  const {
    status = "stopped",
    meteredPaused = false,
    error = null,
    imeVisible = false,
    availableHeightDp = 900,
  } = input;
  const cfg = DECLUTTER_CONTRACTS.parcelAudioBar;
  const triggers = new Set(cfg.showWhen || []);
  const isActive =
    triggers.has("activeStream") &&
    (status === "playing" || status === "loading");
  const isMeteredHeld = triggers.has("meteredPaused") && Boolean(meteredPaused);
  const isError =
    triggers.has("error") && (status === "error" || Boolean(error));

  const hasContent = isActive || isMeteredHeld || isError;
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
 * Active audio bar arbitration matching declutter-contracts.v1.json.
 * On Chat, an active voice bar suppresses ParcelAudioBar so at most one active
 * audio bar renders above the transcript. Other non-World screens continue to
 * display ParcelAudioBar when active.
 */
export function shouldShowParcelAudioBarForScreen({
  screen = "",
  parcelAudio,
  voice,
  voiceSessionState,
} = {}) {
  if (!shouldShowParcelAudioBar(parcelAudio)) return false;
  const arb = DECLUTTER_CONTRACTS.activeAudioBarArbitration;
  if (arb?.voiceBarSuppressesParcelAudioBarOnChat && screen === "Chat") {
    const voiceVisible = shouldShowVoiceChatBar({
      sessionState: voiceSessionState ?? voice?.status,
      status: voice?.status,
      pttActive: Boolean(voice?.pttActive),
    });
    if (voiceVisible) return false;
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
 * Default expanded state for an EEP Environment Editor parameter group.
 */
export function isEepSectionDefaultExpanded(groupId) {
  const cfg = DECLUTTER_CONTRACTS.eepEditor;
  if (!cfg) return false;
  if ((cfg.nonCollapsibleGroups || []).includes(groupId)) return true;
  if ((cfg.defaultCollapsedGroups || []).includes(groupId)) return false;
  if ((cfg.defaultExpandedGroups || []).includes(groupId)) return true;
  return false;
}

/**
 * Default expanded state for a Parcel or Estate admin accordion section.
 * Primary summary sections stay expanded; secondary and danger sections start collapsed.
 */
export function isParcelEstateSectionDefaultExpanded(sectionId) {
  const cfg = DECLUTTER_CONTRACTS.parcelEstateAdmin;
  if (!cfg) return false;
  if (
    (cfg.dangerSections || []).includes(sectionId) &&
    cfg.dangerSectionsDefaultCollapsed
  ) {
    return false;
  }
  if ((cfg.defaultCollapsedSections || []).includes(sectionId)) return false;
  if ((cfg.defaultExpandedSections || []).includes(sectionId)) return true;
  return false;
}

/**
 * Whether a Parcel or Estate admin section is classified as a danger zone.
 */
export function isParcelEstateDangerSection(sectionId) {
  const cfg = DECLUTTER_CONTRACTS.parcelEstateAdmin;
  return Boolean((cfg?.dangerSections || []).includes(sectionId));
}

/**
 * Always-visible primary section IDs for the World 3D Poser drawer.
 */
export function getPoserDrawerAlwaysVisibleSections() {
  const cfg = DECLUTTER_CONTRACTS.worldHud?.poserDrawer;
  return [...(cfg?.alwaysVisibleSections || [])];
}

/**
 * Default-collapsed secondary section IDs for the World 3D Poser drawer.
 */
export function getPoserDrawerDefaultCollapsedSections() {
  const cfg = DECLUTTER_CONTRACTS.worldHud?.poserDrawer;
  return [...(cfg?.defaultCollapsedSections || [])];
}

/**
 * Default expanded state predicate for a World 3D Poser drawer section.
 */
export function isPoserSectionDefaultExpanded(sectionId) {
  const cfg = DECLUTTER_CONTRACTS.worldHud?.poserDrawer;
  if ((cfg?.alwaysVisibleSections || []).includes(sectionId)) return true;
  if ((cfg?.defaultCollapsedSections || []).includes(sectionId)) return false;
  return false;
}

/**
 * Canonical Build Studio progressive-disclosure contract from declutter-contracts.v1.json.
 */
export function getBuildStudioContract() {
  return DECLUTTER_CONTRACTS.buildStudio;
}

/**
 * Returns the declutter contract entry for a Build Studio tab by id or label (case-insensitive).
 */
export function getBuildStudioTabContract(tabIdOrLabel) {
  const needle = String(tabIdOrLabel || "").toLowerCase();
  const tabs = DECLUTTER_CONTRACTS.buildStudio?.tabs || [];
  return (
    tabs.find(
      (tab) =>
        tab.id.toLowerCase() === needle || tab.label.toLowerCase() === needle
    ) || null
  );
}

/**
 * Returns the initial set of expanded section IDs across all Build Studio tabs.
 */
export function getBuildStudioDefaultExpandedSectionIds() {
  const tabs = DECLUTTER_CONTRACTS.buildStudio?.tabs || [];
  const expanded = new Set();
  for (const tab of tabs) {
    for (const section of tab.sections || []) {
      if (section.defaultExpanded) {
        expanded.add(section.id);
      }
    }
  }
  return expanded;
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

/**
 * Resolves whether an Appearance Editor / Body Shape / Outfits accordion section
 * is expanded given active category, hover height, search query, and manual overrides.
 */
export function isAppearanceSectionExpanded({
  sectionId,
  isActiveCategory = false,
  hasMatchingSearchResults = false,
  searchQuery = "",
  hoverHeightMeters = 0,
  manualOverrides = {},
} = {}) {
  const cfg = DECLUTTER_CONTRACTS.appearanceEditors;
  if (
    cfg.manualToggleOverridesSearchAutoExpand &&
    Object.prototype.hasOwnProperty.call(manualOverrides, sectionId)
  ) {
    return Boolean(manualOverrides[sectionId]);
  }
  const hasQuery = String(searchQuery || "").trim().length > 0;
  if (hasQuery && cfg.autoExpandOnSearchQuery) {
    return Boolean(hasMatchingSearchResults);
  }
  if (sectionId === "hoverHeight") {
    if (Math.abs(Number(hoverHeightMeters) || 0) > 0.004) return true;
    return Boolean(cfg.hoverHeightExpandedByDefaultWhenZero);
  }
  if (isActiveCategory) {
    return (cfg.defaultExpandedSections || []).includes("activeCategory");
  }
  if ((cfg.defaultExpandedSections || []).includes(sectionId)) return true;
  if ((cfg.defaultCollapsedSections || []).includes(sectionId)) return false;
  return false;
}

/**
 * Default expanded state for Outfits WORN accordion groups.
 */
export function isOutfitsWornGroupDefaultExpanded(groupKey) {
  const keyToSection = {
    body: "wornBody",
    clothing: "wornClothing",
    attachments: "wornAttachments",
  };
  const sectionId = keyToSection[groupKey] || groupKey;
  return isAppearanceSectionExpanded({ sectionId });
}

/**
 * Primary vs overflow header action lists for Body Shape Studio.
 */
export function getBodyShapeHeaderActions() {
  const cfg = DECLUTTER_CONTRACTS.appearanceEditors;
  return {
    primary: [...(cfg.bodyShapePrimaryHeaderActions || [])],
    overflow: [...(cfg.bodyShapeOverflowActions || [])],
  };
}

/**
 * Primary vs overflow action lists for Outfits Detail Inspector.
 */
export function getOutfitsInspectorActions() {
  const cfg = DECLUTTER_CONTRACTS.appearanceEditors;
  return {
    primary: [...(cfg.outfitsInspectorPrimaryActions || [])],
    overflow: [...(cfg.outfitsInspectorOverflowActions || [])],
  };
}

/**
 * Primary vs overflow action lists for Profile QuickActionsBar.
 */
export function getProfileQuickActionsContract() {
  const cfg = DECLUTTER_CONTRACTS.profileQuickActions;
  return {
    maxPrimaryResidentActions: cfg?.maxPrimaryResidentActions ?? 2,
    primary: [...(cfg?.visiblePrimaryActions || [])],
    chrome: [...(cfg?.visibleChromeActions || [])],
    overflow: [...(cfg?.overflowActions || [])],
    moderationOverflow: [...(cfg?.overflowModerationActions || [])],
    moderationInOverflowMenu: Boolean(cfg?.moderationInOverflowMenu),
  };
}

/**
 * Default expanded state for a FriendDetailSheet accordion section.
 */
export function isFriendDetailSectionDefaultExpanded(sectionId) {
  const cfg = DECLUTTER_CONTRACTS.friendDetailSheet;
  if (!cfg) return false;
  if (
    (cfg.dangerSections || []).includes(sectionId) &&
    cfg.dangerSectionsDefaultCollapsed
  ) {
    return false;
  }
  if ((cfg.defaultCollapsedSections || []).includes(sectionId)) return false;
  if ((cfg.defaultExpandedSections || []).includes(sectionId)) return true;
  return false;
}

/**
 * Whether a FriendDetailSheet section is classified as a danger zone.
 */
export function isFriendDetailDangerSection(sectionId) {
  const cfg = DECLUTTER_CONTRACTS.friendDetailSheet;
  return Boolean((cfg?.dangerSections || []).includes(sectionId));
}

/**
 * Default expanded state for a GroupNotificationRulesSheet section.
 */
export function isGroupNotificationRuleSectionDefaultExpanded(sectionId) {
  const cfg = DECLUTTER_CONTRACTS.groupNotificationRules;
  if (!cfg) return false;
  if ((cfg.defaultCollapsedSections || []).includes(sectionId)) return false;
  if ((cfg.defaultExpandedSections || []).includes(sectionId)) return true;
  return false;
}

/**
 * Primary vs overflow footer action lists for GridSearchEventDetailDialog.
 */
export function getEventDetailDialogFooterActions() {
  const cfg = DECLUTTER_CONTRACTS.eventDetailDialog;
  return {
    singlePrimaryFooterRow: Boolean(cfg?.singlePrimaryFooterRow),
    maxPrimaryFooterActions: cfg?.maxPrimaryFooterActions ?? 2,
    primary: [...(cfg?.primaryFooterActions || [])],
    overflow: [...(cfg?.overflowMenuActions || [])],
  };
}

/**
 * Overflow row action contract for ImMerchantReplyTemplates cards.
 */
export function getMerchantReplyTemplateRowActions() {
  const cfg = DECLUTTER_CONTRACTS.merchantReplyTemplates;
  return {
    maxInlineRowActionButtons: cfg?.maxInlineRowActionButtons ?? 1,
    rowActionTrigger: cfg?.rowActionTrigger || "overflowMenu",
    overflow: [...(cfg?.overflowMenuActions || [])],
    minTouchTargetDp: cfg?.minTouchTargetDp ?? 48,
  };
}
