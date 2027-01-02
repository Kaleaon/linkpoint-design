// Shared pure Stargate telemetry sector mapping and geometry/breakpoint resolvers.
// Mirrors Linkpoint-Android's StargateChevronStrip.kt, StargateCommandShell.kt,
// and DesktopMenuTelemetryLayout.kt using canonical LAYOUTS.stargate.stargateTelemetry tokens.

import { LAYOUTS } from "./layouts.js";

export const STARGATE_TELEMETRY = Object.freeze({
  ...LAYOUTS.stargate.stargateTelemetry,
});

export const STARGATE_CHEVRON_SECTORS = Object.freeze([
  Object.freeze({
    id: "COMMS",
    chevronIndex: 0,
    chevronNumber: 1,
    label: "COMMS",
  }),
  Object.freeze({
    id: "CONTACTS",
    chevronIndex: 1,
    chevronNumber: 2,
    label: "CONTACTS",
  }),
  Object.freeze({
    id: "CARTOGRAPHY",
    chevronIndex: 2,
    chevronNumber: 3,
    label: "CARTOGRAPHY",
  }),
  Object.freeze({
    id: "GATE_ROOM",
    chevronIndex: 3,
    chevronNumber: 4,
    label: "GATE ROOM",
  }),
  Object.freeze({
    id: "ARMORY",
    chevronIndex: 4,
    chevronNumber: 5,
    label: "ARMORY",
  }),
  Object.freeze({
    id: "OPERATIONS",
    chevronIndex: 5,
    chevronNumber: 6,
    label: "OPERATIONS",
  }),
  Object.freeze({
    id: "COMMAND",
    chevronIndex: 6,
    chevronNumber: 7,
    label: "COMMAND",
  }),
]);

export const STARGATE_SECTOR_BY_ID = Object.freeze(
  Object.fromEntries(STARGATE_CHEVRON_SECTORS.map((s) => [s.id, s]))
);

export const STARGATE_HEADER_CHEVRON_MODE = Object.freeze({
  FULL_ROW: "FULL_ROW",
  COMPACT_INLINE: "COMPACT_INLINE",
  COMPACT_HAIRLINE: "COMPACT_HAIRLINE",
});

// Exhaustive screen-to-sector map covering all 22 SCREEN_REGISTRY screens,
// More, all 13 EXTENDED_SCREEN_REGISTRY screens, and Android NavDestination aliases.
export const STARGATE_SCREEN_SECTOR_MAP = Object.freeze({
  // Sector 1 (index 0): COMMS
  Chat: "COMMS",
  Notices: "COMMS",

  // Sector 2 (index 1): CONTACTS
  Friends: "CONTACTS",
  Radar: "CONTACTS",
  Groups: "CONTACTS",
  Profile: "CONTACTS",
  Search: "CONTACTS",
  ContactsScreen: "CONTACTS",
  CALENDAR: "CONTACTS",

  // Sector 3 (index 2): CARTOGRAPHY
  Map: "CARTOGRAPHY",
  Parcel: "CARTOGRAPHY",
  Teleport: "CARTOGRAPHY",
  DESTINATIONS: "CARTOGRAPHY",

  // Sector 4 (index 3): GATE ROOM
  "3D View": "GATE_ROOM",
  "3D World": "GATE_ROOM",
  World: "GATE_ROOM",
  CONTROLS: "GATE_ROOM",
  SOUND: "GATE_ROOM",

  // Sector 5 (index 4): ARMORY
  Inventory: "ARMORY",
  Outfits: "ARMORY",
  GESTURES: "ARMORY",
  ASSET_UPLOAD: "ARMORY",
  ASSET_BLACKLIST: "ARMORY",

  // Sector 6 (index 5): OPERATIONS
  Objects: "OPERATIONS",
  Transactions: "OPERATIONS",
  Diagnostics: "OPERATIONS",
  Cache: "OPERATIONS",
  "Offline Grid": "OPERATIONS",
  "Grid Console": "OPERATIONS",
  RoutinesAndRulesScreen: "OPERATIONS",
  MCP_AGENT: "OPERATIONS",

  // Sector 7 (index 6): COMMAND
  "Mute List": "COMMAND",
  MUTE_LIST: "COMMAND",
  More: "COMMAND",
  MORE: "COMMAND",
  Settings: "COMMAND",
  Login: "COMMAND",
  HELP_GRID_STATUS: "COMMAND",
  REPORT_ABUSE: "COMMAND",
  DEVELOPER_SETTINGS: "COMMAND",
});

const NORMALIZED_SCREEN_SECTOR_MAP = new Map(
  Object.entries(STARGATE_SCREEN_SECTOR_MAP).map(([key, sectorId]) => [
    key.trim().toLowerCase(),
    sectorId,
  ])
);

const NORMALIZED_SECTOR_LOOKUP = new Map(
  STARGATE_CHEVRON_SECTORS.flatMap((sector) => [
    [sector.id.toLowerCase(), sector],
    [sector.label.toLowerCase(), sector],
  ])
);

/**
 * Resolves any React screen ID, Android NavDestination name, or sector ID/object
 * to one of the 7 canonical SGC chevron sectors. Unbound or unknown callers
 * deterministically lock to COMMAND (chevron 7).
 */
export function resolveStargateChevronSector(screenOrSector) {
  if (
    screenOrSector &&
    typeof screenOrSector === "object" &&
    typeof screenOrSector.id === "string" &&
    STARGATE_SECTOR_BY_ID[screenOrSector.id]
  ) {
    return STARGATE_SECTOR_BY_ID[screenOrSector.id];
  }
  if (typeof screenOrSector === "string") {
    const trimmed = screenOrSector.trim();
    if (trimmed) {
      if (STARGATE_SECTOR_BY_ID[trimmed]) {
        return STARGATE_SECTOR_BY_ID[trimmed];
      }
      const directSectorId = STARGATE_SCREEN_SECTOR_MAP[trimmed];
      if (directSectorId && STARGATE_SECTOR_BY_ID[directSectorId]) {
        return STARGATE_SECTOR_BY_ID[directSectorId];
      }
      const normalized = trimmed.toLowerCase();
      if (NORMALIZED_SECTOR_LOOKUP.has(normalized)) {
        return NORMALIZED_SECTOR_LOOKUP.get(normalized);
      }
      const normalizedSectorId = NORMALIZED_SCREEN_SECTOR_MAP.get(normalized);
      if (normalizedSectorId && STARGATE_SECTOR_BY_ID[normalizedSectorId]) {
        return STARGATE_SECTOR_BY_ID[normalizedSectorId];
      }
    }
  }
  return STARGATE_SECTOR_BY_ID.COMMAND;
}

/**
 * Returns per-chevron engagement descriptors matching Android's active (1.0),
 * engaged (0.65), and idle (0.0) progress states.
 */
export function resolveStargateChevronStates(
  activeSector,
  chevronCount = STARGATE_TELEMETRY.chevronCount
) {
  const sector = resolveStargateChevronSector(activeSector);
  const count = Math.max(1, Number(chevronCount) || 7);
  const activeIndex = Math.min(count - 1, Math.max(0, sector.chevronIndex));
  return Array.from({ length: count }, (_, index) => {
    if (index === activeIndex) {
      return { index, number: index + 1, state: "active", engagement: 1.0 };
    }
    if (index < activeIndex) {
      return { index, number: index + 1, state: "engaged", engagement: 0.65 };
    }
    return { index, number: index + 1, state: "idle", engagement: 0.0 };
  });
}

/**
 * Mirrors Android resolveStargateChevronPreferredGapDp(totalWidthDp).
 */
export function resolveStargateChevronPreferredGapPx(
  totalWidthPx,
  telemetry = STARGATE_TELEMETRY
) {
  const safeWidth = Math.max(0, Number(totalWidthPx) || 0);
  if (safeWidth >= telemetry.chevronNarrowWidthThresholdDp) {
    return telemetry.chevronFullPreferredGapDp;
  }
  const scaledGap =
    (safeWidth / telemetry.chevronNarrowWidthThresholdDp) *
    telemetry.chevronNarrowMaxGapDp;
  return Math.min(
    telemetry.chevronNarrowMaxGapDp,
    Math.max(telemetry.chevronNarrowMinGapDp, scaledGap)
  );
}

/**
 * Mirrors Android resolveStargateChevronTipPx(segmentWidthPx, stripHeightPx, maxTipPx).
 */
export function resolveStargateChevronTipPx(
  segmentWidthPx,
  stripHeightPx,
  maxTipPx = STARGATE_TELEMETRY.chevronMaxTipDp,
  telemetry = STARGATE_TELEMETRY
) {
  return Math.min(
    Math.max(0, Number(maxTipPx) || 0),
    Math.max(0, Number(segmentWidthPx) || 0) *
      telemetry.chevronTipMaxWidthRatio,
    Math.max(0, Number(stripHeightPx) || 0) * telemetry.chevronTipMaxHeightRatio
  );
}

/**
 * Formats a 4-vertex angular trapezoid polygon clip-path for a chevron segment.
 */
export function formatTrapezoidChevronClipPath(tipPx) {
  const safeTip = Math.max(0, Number(tipPx) || 0);
  const formatted = Number.isInteger(safeTip)
    ? `${safeTip}px`
    : `${Number(safeTip.toFixed(2))}px`;
  return `polygon(${formatted} 0px, calc(100% - ${formatted}) 0px, 100% 100%, 0px 100%)`;
}

/**
 * Mirrors Android resolveStargateHeaderAvailableWidth(...).
 */
export function resolveStargateHeaderAvailableWidth({
  viewportWidth,
  useStartRail = false,
  railWidth = 88,
  dividerThickness = 2,
  fontScale = 1,
} = {}) {
  const safeViewportWidth = Math.max(0, Number(viewportWidth) || 0);
  if (!useStartRail) return safeViewportWidth;
  const safeFontScale = Math.max(1, Number(fontScale) || 1);
  const scaledRailWidth = Math.round(
    Math.max(0, Number(railWidth) || 0) * safeFontScale
  );
  return Math.max(
    0,
    safeViewportWidth -
      scaledRailWidth -
      Math.max(0, Number(dividerThickness) || 0)
  );
}

/**
 * Mirrors Android resolveStargateHeaderChevronLayout(...).
 */
export function resolveStargateHeaderChevronLayout({
  collapseHeaderToSingleLine = false,
  availableWidth = 412,
  fontScale = 1,
  telemetry = STARGATE_TELEMETRY,
} = {}) {
  const safeFontScale = Math.max(1, Number(fontScale) || 1);
  if (!collapseHeaderToSingleLine) {
    return {
      mode: STARGATE_HEADER_CHEVRON_MODE.FULL_ROW,
      stripWidth: telemetry.headerFullStripMaxWidthDp,
      stripHeight: telemetry.headerFullStripHeightDp,
      readoutMaxWidth: null,
    };
  }
  const effectiveWidth =
    Math.max(0, Number(availableWidth) || 0) / safeFontScale;
  if (effectiveWidth >= telemetry.headerCompactInlineWideWidthDp) {
    return {
      mode: STARGATE_HEADER_CHEVRON_MODE.COMPACT_INLINE,
      stripWidth: telemetry.headerCompactInlineStripWideWidthDp,
      stripHeight: telemetry.headerCompactInlineStripHeightDp,
      readoutMaxWidth: Math.round(
        telemetry.headerCompactInlineReadoutMaxWidthDp * safeFontScale
      ),
    };
  }
  if (effectiveWidth >= telemetry.headerCompactInlineMinWidthDp) {
    return {
      mode: STARGATE_HEADER_CHEVRON_MODE.COMPACT_INLINE,
      stripWidth: telemetry.headerCompactInlineStripCompactWidthDp,
      stripHeight: telemetry.headerCompactInlineStripHeightDp,
      readoutMaxWidth: Math.round(
        telemetry.headerCompactInlineReadoutMaxWidthDp * safeFontScale
      ),
    };
  }
  return {
    mode: STARGATE_HEADER_CHEVRON_MODE.COMPACT_HAIRLINE,
    stripWidth: telemetry.headerCompactHairlineStripMaxWidthDp,
    stripHeight: telemetry.headerCompactHairlineStripHeightDp,
    readoutMaxWidth: null,
  };
}

/**
 * Mirrors Android resolveDesktopMenuStargateTelemetryLayout(...).
 */
export function resolveDesktopMenuStargateTelemetryLayout({
  menuBarWidth = 1440,
  fontScale = 1,
  reservedWidth = 0,
  telemetry = STARGATE_TELEMETRY,
} = {}) {
  const safeFontScale = Math.max(1, Number(fontScale) || 1);
  const effectiveWidth = Math.max(
    0,
    Math.max(0, Number(menuBarWidth) || 0) / safeFontScale -
      Math.max(0, Number(reservedWidth) || 0)
  );
  if (effectiveWidth >= telemetry.desktopMenuReadoutBreakpointDp) {
    return {
      showChevronStrip: true,
      showReadout: true,
      stripWidth: telemetry.desktopMenuStripWideWidthDp,
      readoutMaxWidth: telemetry.desktopMenuReadoutMaxWidthDp,
    };
  }
  if (effectiveWidth >= telemetry.desktopMenuMediumBreakpointDp) {
    return {
      showChevronStrip: true,
      showReadout: false,
      stripWidth: telemetry.desktopMenuStripMediumWidthDp,
      readoutMaxWidth: 0,
    };
  }
  if (effectiveWidth >= telemetry.desktopMenuStripMinBreakpointDp) {
    return {
      showChevronStrip: true,
      showReadout: false,
      stripWidth: telemetry.desktopMenuStripCompactWidthDp,
      readoutMaxWidth: 0,
    };
  }
  return {
    showChevronStrip: false,
    showReadout: false,
    stripWidth: 0,
    readoutMaxWidth: 0,
  };
}

/**
 * Resolves the active target for desktop MenuBar Stargate chevron locking:
 * respects modal overlays (e.g. Login), otherwise picks the top-most focused
 * open non-minimized floater from flZ, falling back to state.screen.
 */
export function resolveActiveStargateDesktopTarget(state) {
  if (!state) return "COMMAND";
  if (state.screen === "Login") return "Login";
  const flZ = Array.isArray(state.flZ) ? state.flZ : [];
  for (let i = flZ.length - 1; i >= 0; i -= 1) {
    const id = flZ[i];
    if (state.flOpen?.[id] && !state.flMin?.[id]) {
      return id;
    }
  }
  return state.screen || "COMMAND";
}
