// Re-export canonical shared UI constant tables from docs/shared/constants.js
// while keeping React-specific screen registries and sub-view helpers here.

import { NAVIGATION_TAXONOMY } from "../../../shared/navigationTaxonomy.js";
import {
  DEVICES,
  FBAR,
  FLOATERS,
  FMENU,
  SCREENS,
  GRIDS,
  CBTN,
  CSUB,
  CPAD,
  CPADR,
  HUDS,
  HUD_DEFAULT,
  TARGETS,
  STATES,
} from "../../../shared/constants.js";

export {
  DEVICES,
  FBAR,
  FLOATERS,
  FMENU,
  SCREENS,
  GRIDS,
  CBTN,
  CSUB,
  CPAD,
  CPADR,
  HUDS,
  HUD_DEFAULT,
  TARGETS,
  STATES,
};

export const MORE_HUB_ID = "More";

export const MORE_CATEGORIES = NAVIGATION_TAXONOMY.moreCategories.map((c) =>
  typeof c === "string" ? c : c.id
);

export const MORE_CATEGORY_DEFAULTS = Object.fromEntries(
  NAVIGATION_TAXONOMY.moreCategories.map((c) =>
    typeof c === "string" ? [c, true] : [c.id, c.defaultExpanded]
  )
);

export const MORE_HUB_ENTRY = {
  id: MORE_HUB_ID,
  label: "MORE",
  navLabel: "MORE",
  tile: "more",
  icon: "layout-grid",
  description: "Categorized directory of secondary and system workflows",
  category: "System and Account",
  tier: "core",
  desktopMode: "hub",
  reactComponent: "docs/react/src/screens/MoreHub.jsx",
};

// Canonical screen registry for all 22 Second Life viewer workflows.
// Drives SCREENS, NAV_ALL, TABS_NAV_IDS, the categorized More hub,
// navActive highlighting, and desktop presentation mode routing.
export const SCREEN_REGISTRY = [
  {
    id: "Chat",
    label: "Chat",
    navLabel: "CHAT",
    tile: "chat",
    icon: "message-square",
    description: "Local, IM, and group conversations",
    category: "Social and Grid",
    inTabs: true,
    inRail: true,
    inMoreHub: false,
    desktopMode: "floater",
    badge: 3,
  },
  {
    id: "Friends",
    label: "Friends",
    navLabel: "FRIENDS",
    tile: "people",
    icon: "users",
    description: "Online contacts and permissions",
    category: "Social and Grid",
    inTabs: true,
    inRail: true,
    inMoreHub: false,
    desktopMode: "floater",
  },
  {
    id: "Radar",
    label: "Radar",
    navLabel: "RADAR",
    tile: "radar",
    icon: "radar",
    description: "Nearby avatars and distances",
    category: "World and Assets",
    inTabs: false,
    inRail: false,
    inMoreHub: false,
    desktopMode: "floater",
  },
  {
    id: "Map",
    label: "World Map",
    navLabel: "MAP",
    tile: "map",
    icon: "map",
    description: "Grid regions and coordinates",
    category: "World and Assets",
    inTabs: true,
    inRail: true,
    inMoreHub: false,
    desktopMode: "floater",
  },
  {
    id: "3D View",
    label: "3D World",
    navLabel: "3D WORLD",
    tile: "3d",
    icon: "box",
    description: "Live 3D viewport and camera",
    category: "World and Assets",
    inTabs: true,
    inRail: true,
    inMoreHub: false,
    desktopMode: "scene",
  },
  {
    id: "Inventory",
    label: "Inventory",
    navLabel: "INVENTORY",
    tile: "inventory",
    icon: "folder",
    description: "Items, folders, and wearable assets",
    category: "World and Assets",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Profile",
    label: "Profile",
    navLabel: "PROFILE",
    tile: "profile",
    icon: "user",
    description: "Resident bio, picks, and groups",
    category: "Social and Grid",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Groups",
    label: "Groups",
    navLabel: "GROUPS",
    tile: "groups",
    icon: "users-round",
    description: "Group roles, titles, and chat",
    category: "Social and Grid",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Notices",
    label: "Notices",
    navLabel: "NOTICES",
    tile: "notices",
    icon: "bell",
    description: "Group notices and offline alerts",
    category: "Social and Grid",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Teleport",
    label: "Places",
    navLabel: "PLACES",
    tile: "teleport",
    icon: "zap",
    description: "Favorites, landmarks, history, and destinations",
    category: "World and Assets",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Outfits",
    label: "Outfits",
    navLabel: "OUTFITS",
    tile: "outfits",
    icon: "shirt",
    description: "Saved looks and worn attachments",
    category: "World and Assets",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Objects",
    label: "Objects",
    navLabel: "OBJECTS",
    tile: "objects",
    icon: "box",
    description: "Nearby prims and object inspector",
    category: "World and Assets",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Parcel",
    label: "Parcel",
    navLabel: "PARCEL",
    tile: "parcel",
    icon: "map-pin",
    description: "Land details, media, and access",
    category: "World and Assets",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Transactions",
    label: "Transactions",
    navLabel: "TRANSACTIONS",
    tile: "money",
    icon: "banknote",
    description: "L$ balance and transfer ledger",
    category: "Social and Grid",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Mute List",
    label: "Mute List",
    navLabel: "MUTE LIST",
    tile: "muted",
    icon: "volume-x",
    description: "Blocked residents and objects",
    category: "Social and Grid",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Settings",
    label: "Settings",
    navLabel: "SETTINGS",
    tile: "settings",
    icon: "settings",
    description: "Preferences, themes, and viewer setup",
    category: "System and Account",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Cache",
    label: "Cache",
    navLabel: "CACHE",
    tile: "cache",
    icon: "hard-drive",
    description: "Disk cache storage and cleanup",
    category: "System and Account",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Diagnostics",
    label: "Diagnostics",
    navLabel: "DIAG",
    tile: "diagnostics",
    icon: "activity",
    description: "Grid probes, latency, and telemetry",
    category: "System and Account",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Offline Grid",
    label: "Offline Grid",
    navLabel: "OFFLINE",
    tile: "offline",
    icon: "server",
    description: "Local simulator and OAR regions",
    category: "System and Account",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Grid Console",
    label: "Grid Console",
    navLabel: "CONSOLE",
    tile: "console",
    icon: "terminal",
    description: "Simulator logs and command console",
    category: "System and Account",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
  {
    id: "Login",
    label: "Login",
    navLabel: "LOGIN",
    tile: "login",
    icon: "log-in",
    description: "Switch account or grid connection",
    category: "System and Account",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "overlay",
  },
  {
    id: "Search",
    label: "Search",
    navLabel: "SEARCH",
    tile: "search",
    icon: "search",
    description: "Find residents, friends, and people",
    category: "Social and Grid",
    inTabs: false,
    inRail: false,
    inMoreHub: true,
    desktopMode: "floater",
  },
];

// Canonical 23 routes rendered by ScreenBody.jsx (22 SCREEN_REGISTRY screens + MoreHub).
export const CANONICAL_ROUTES = [...SCREENS, MORE_HUB_ID];

export const MORE_HUB_SCREEN_IDS = SCREEN_REGISTRY.filter(
  (s) => s.inMoreHub
).map((s) => s.id);

// Extended React-only cross-platform reference prototypes (inIndexHtml: false).
// Preserves SCREEN_REGISTRY (22) and CANONICAL_ROUTES (23) while allowing
// MoreHub and ScreenBody to launch all 13 shared mobile screens.
export const EXTENDED_SCREEN_REGISTRY = [
  {
    id: "ContactsScreen",
    label: "Contacts",
    icon: "users",
    description: "Unified grid friends, on-device contacts, groups & blocked",
    category: "Social and Grid",
    sourceKind: "standalone-screen",
  },
  {
    id: "ASSET_BLACKLIST",
    label: "Asset Blacklist",
    icon: "eye-off",
    description: "Temporarily derendered & permanently blacklisted assets",
    category: "World and Assets",
    sourceKind: "more-route",
  },
  {
    id: "DESTINATIONS",
    label: "Destinations",
    icon: "compass",
    description: "Curated destination guide regions & one-tap teleport",
    category: "World and Assets",
    sourceKind: "standalone-screen",
  },
  {
    id: "RoutinesAndRulesScreen",
    label: "Routines & Rules",
    icon: "zap",
    description: "Automation rules, quick routines & kill-switch studio",
    category: "System and Account",
    sourceKind: "standalone-screen",
  },
  {
    id: "GESTURES",
    label: "Gestures",
    icon: "sparkles",
    description: "Activate, preview, and bind avatar animation gestures",
    category: "World and Assets",
    sourceKind: "more-route",
  },
  {
    id: "ASSET_UPLOAD",
    label: "Asset Upload",
    icon: "file-up",
    description: "Upload textures, sounds, animations & mesh with L$ fee",
    category: "World and Assets",
    sourceKind: "more-route",
  },
  {
    id: "CONTROLS",
    label: "Controls",
    icon: "sliders",
    description: "Touch joystick, camera sensitivity & gamepad presets",
    category: "World and Assets",
    sourceKind: "more-route",
  },
  {
    id: "SOUND",
    label: "Sound",
    icon: "volume-2",
    description: "Parcel audio streams, voice & ambient channel mixer",
    category: "World and Assets",
    sourceKind: "more-route",
  },
  {
    id: "CALENDAR",
    label: "Calendar",
    icon: "clock",
    description: "Upcoming in-world events, maturity filters & reminders",
    category: "Social and Grid",
    sourceKind: "more-route",
  },
  {
    id: "MCP_AGENT",
    label: "MCP Agent",
    icon: "terminal",
    description: "Local MCP bridge endpoints, permissions & kill-switch",
    category: "System and Account",
    sourceKind: "more-route",
  },
  {
    id: "HELP_GRID_STATUS",
    label: "Help & Grid Status",
    icon: "info",
    description: "Live grid status notices, docs & version diagnostics",
    category: "System and Account",
    sourceKind: "more-route",
  },
  {
    id: "REPORT_ABUSE",
    label: "Report Abuse",
    icon: "flag",
    description: "Moderation abuse report with region coords & snapshot",
    category: "Social and Grid",
    sourceKind: "more-route",
  },
  {
    id: "DEVELOPER_SETTINGS",
    label: "Developer Settings",
    icon: "wrench",
    description: "Renderer debug flags, packet traces & experimental tools",
    category: "System and Account",
    sourceKind: "more-route",
  },
];

export const EXTENDED_SCREEN_IDS = EXTENDED_SCREEN_REGISTRY.map((s) => s.id);

export const getScreenMeta = (id) =>
  SCREEN_REGISTRY.find((s) => s.id === id) ||
  EXTENDED_SCREEN_REGISTRY.find((s) => s.id === id) ||
  null;

// The screen's current sub-view: `tabs[screen]` when it is one of that screen's
// own labels, otherwise the first label. Every screen defaults to its leading
// sub-view rather than to an implicit "no filter", so the tab strip and the
// LCARS sub-nav always agree on what is highlighted.
//  - Radar's sub-view predates this table and still lives in `rMode`.
//  - Preferences and Cache are two screens, not two tabs, so the sub-view is
//    simply which of them you are on.
export const subView = (state, scr) => {
  const subs = (CSUB[scr] || []).map((x) => x[0]);
  if (!subs.length) return null;
  if (scr === "Radar") return state.rMode === "OBJ" ? "OBJECT" : "AVATAR";
  if (scr === "Search") return state.searchTab || "FRIENDS";
  if (scr === "Settings" || scr === "Cache")
    return scr === "Cache" ? "CACHE" : "PREFS";
  const cur = state.tabs[scr];
  return subs.includes(cur) ? cur : subs[0];
};
export const setSub = (actions, scr, label) => {
  if (scr === "Radar")
    return actions.setRMode(label === "AVATAR" ? "AV" : "OBJ");
  if (scr === "Search") return actions.setSearchTab(label);
  if (scr === "Settings" || scr === "Cache")
    return actions.setScreen(label === "CACHE" ? "Cache" : "Settings");
  return actions.setTab(scr, label);
};
