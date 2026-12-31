// Ported verbatim from index.html's <script> block: device list,
// the desktop floater/window model, the menu bar, screen order, custom dock
// buttons, per-screen sub-segments, the movement pad, worn HUDs, world-view
// targets and the loading/empty/error copy bank.

import { NAVIGATION_TAXONOMY } from "../../../shared/navigationTaxonomy.js";

export const DEVICES = {
  ios: {
    name: "iPhone 15 Pro",
    dims: "393×852",
    w: 393,
    h: 852,
    split: false,
    notch: "island",
  },
  and: {
    name: "Pixel 8",
    dims: "412×892",
    w: 412,
    h: 892,
    split: false,
    notch: "hole",
  },
  tab: {
    name: 'Tablet 12.9" landscape',
    dims: "1194×834",
    w: 1194,
    h: 834,
    split: true,
    notch: "none",
  },
  fold: {
    name: "Foldable, unfolded",
    dims: "840×880",
    w: 840,
    h: 880,
    split: true,
    notch: "hole",
  },
  desk: {
    name: "Desktop",
    dims: "1440×900",
    w: 1440,
    h: 900,
    split: true,
    notch: "none",
    desk: true,
  },
  flip: {
    name: "Schok SC3218 (flip phone)",
    dims: "320×533",
    w: 320,
    h: 533,
    split: false,
    notch: "none",
    keypad: true,
  },
};

// Desktop SL is not a screen stack — it is N resizable windows over one scene. The
// floater set is the window model: position, size, z-order and minimise all live in state.
export const FBAR = 26;
export const FLOATERS = [
  {
    id: "Chat",
    title: "Local Chat",
    icon: "message-square",
    x: 20,
    y: 24,
    w: 424,
    h: 296,
  },
  {
    id: "Radar",
    title: "Nearby",
    icon: "radar",
    x: 462,
    y: 24,
    w: 372,
    h: 296,
  },
  {
    id: "Friends",
    title: "People",
    icon: "users",
    x: 20,
    y: 340,
    w: 300,
    h: 262,
  },
  {
    id: "Inventory",
    title: "Inventory",
    icon: "folder",
    x: 1056,
    y: 24,
    w: 346,
    h: 420,
  },
  {
    id: "Map",
    title: "World Map",
    icon: "map",
    x: 462,
    y: 340,
    w: 372,
    h: 262,
  },
  {
    id: "Profile",
    title: "Profile",
    icon: "user",
    x: 340,
    y: 110,
    w: 392,
    h: 430,
  },
  {
    id: "Groups",
    title: "Groups",
    icon: "users-round",
    x: 852,
    y: 24,
    w: 196,
    h: 252,
  },
  {
    id: "Notices",
    title: "Notifications",
    icon: "bell",
    x: 852,
    y: 292,
    w: 196,
    h: 252,
  },
  {
    id: "Teleport",
    title: "Places",
    icon: "zap",
    x: 330,
    y: 150,
    w: 370,
    h: 350,
  },
  {
    id: "Settings",
    title: "Preferences",
    icon: "settings",
    x: 290,
    y: 80,
    w: 540,
    h: 470,
  },
  {
    id: "Cache",
    title: "Cache",
    icon: "hard-drive",
    x: 360,
    y: 120,
    w: 460,
    h: 420,
  },
  {
    id: "Diagnostics",
    title: "Statistics",
    icon: "activity",
    x: 1056,
    y: 462,
    w: 346,
    h: 196,
  },
  {
    id: "Offline Grid",
    title: "Offline Grid",
    icon: "server",
    x: 220,
    y: 60,
    w: 520,
    h: 480,
  },
  {
    id: "Grid Console",
    title: "Grid Console",
    icon: "terminal",
    x: 180,
    y: 90,
    w: 560,
    h: 450,
  },
  {
    id: "Outfits",
    title: "Outfits",
    icon: "shirt",
    x: 380,
    y: 140,
    w: 400,
    h: 420,
  },
  {
    id: "Objects",
    title: "Objects",
    icon: "box",
    x: 420,
    y: 120,
    w: 440,
    h: 380,
  },
  {
    id: "Parcel",
    title: "About Land",
    icon: "map-pin",
    x: 360,
    y: 160,
    w: 420,
    h: 400,
  },
  {
    id: "Transactions",
    title: "L$ Ledger",
    icon: "banknote",
    x: 390,
    y: 130,
    w: 450,
    h: 390,
  },
  {
    id: "Mute List",
    title: "Block List",
    icon: "volume-x",
    x: 440,
    y: 170,
    w: 410,
    h: 360,
  },
  {
    id: "Search",
    title: "Search",
    icon: "search",
    x: 340,
    y: 90,
    w: 460,
    h: 440,
  },
];
export const FMENU = [
  {
    label: "File",
    items: [
      ["Upload Image…", "⌘U"],
      ["Take Snapshot", "⌘`"],
      ["Save Texture As…", ""],
      ["Quit", "⌘Q"],
    ],
  },
  {
    label: "Edit",
    items: [
      ["Undo", "⌘Z"],
      ["Redo", "⇧⌘Z"],
      ["Appearance…", ""],
      ["Preferences…", "⌘,"],
    ],
  },
  { label: "View", items: "WINDOWS" },
  {
    label: "World",
    items: [
      ["Teleport Home", "⇧⌘H"],
      ["Set Home to Here", ""],
      ["About Land…", ""],
      ["Region / Estate…", ""],
    ],
  },
  {
    label: "Avatar",
    items: [
      ["Appearance…", ""],
      ["Force Appearance Update (Rebake)", "Ctrl+Alt+R"],
      ["Reset Skeleton", ""],
    ],
  },
  {
    label: "Build",
    items: [
      ["Focus", "⌥1"],
      ["Move", "⌥2"],
      ["Edit", "⌥3"],
      ["Create", "⌥4"],
      ["Land", "⌥5"],
    ],
  },
  {
    label: "Help",
    items: [
      ["Second Life Help", "F1"],
      ["Report Abuse…", ""],
      ["Report Bug…", ""],
      ["About Linkpoint", ""],
    ],
  },
];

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

export const SCREENS = SCREEN_REGISTRY.map((s) => s.id);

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
// Grid picker for Login: Second Life's own two (Agni/Aditi) plus a few
// well-known OpenSim grids, so the login screen isn't LL-only.
export const GRIDS = [
  { key: "agni", label: "Agni (Main)", host: "login.agni.lindenlab.com" },
  { key: "aditi", label: "Aditi (Beta)", host: "login.aditi.lindenlab.com" },
  { key: "osgrid", label: "OSgrid", host: "login.osgrid.org" },
  { key: "kitely", label: "Kitely", host: "login.kitely.com" },
];

// Firestorm-style custom button array: the user's dock is a list of keys into this palette.
export const CBTN = {
  fly: { label: "FLY", icon: "plane", tog: true, off: "no fly in this region" },
  sit: { label: "SIT", icon: "armchair" },
  snap: { label: "SNAP", icon: "camera" },
  mini: { label: "MAP", icon: "map" },
  inv: { label: "INV", icon: "package" },
  home: { label: "HOME", icon: "house" },
  ao: { label: "AO", icon: "person-standing", tog: true },
  sun: { label: "NOON", icon: "sun", tog: true },
  mute: { label: "MUTE", icon: "volume-x", tog: true },
  drnd: { label: "DEREND", icon: "eye-off" },
  rgn: { label: "REGION", icon: "info" },
  bld: { label: "BUILD", icon: "hammer", off: "not your land" },
};

// Rail sub-segments are per-screen sub-nav, not decoration: each active area exposes
// its own two or three sub-views the way LCARS indents sub-functions off the spine.
// Every screen's sub-views, in one table. This is the model, not decoration: the
// LCARS rail indents it off the spine as sub-segments, every other layout pack
// renders it as the segmented tab strip above the body, and both write the same
// `tabs[screen]` state that the screen bodies filter on. A screen missing from
// this table simply has no sub-views. Mirrors the CSUB table in docs/index.html.
export const CSUB = {
  "3D View": [
    ["CAM", "· 01"],
    ["GFX", "· 02"],
  ],
  Chat: [
    ["LOCAL", "· 01"],
    ["IM", "· 02"],
    ["GROUP", "· 03"],
  ],
  Friends: [
    ["ALL", "· 01"],
    ["ONLINE", "· 02"],
    ["OFFLINE", "· 03"],
  ],
  Radar: [
    ["AVATAR", "· 01"],
    ["OBJECT", "· 02"],
  ],
  Map: [
    ["WORLD", "· 01"],
    ["MINI", "· 02"],
  ],
  Inventory: [
    ["ALL", "· 01"],
    ["RECENT", "· 02"],
    ["WORN", "· 03"],
    ["INBOX", "· 04"],
    ["MARKETPLACE", "· 05"],
    ["LIBRARY", "· 06"],
  ],
  Profile: [
    ["2ND LIFE", "· 01"],
    ["PICKS", "· 02"],
  ],
  Groups: [
    ["GROUPS", "· 01"],
    ["ROLES", "· 02"],
    ["NOTICES", "· 03"],
  ],
  Notices: [
    ["IM", "· 01"],
    ["SYSTEM", "· 02"],
  ],
  Teleport: [
    ["LANDMARK", "· 01"],
    ["HISTORY", "· 02"],
  ],
  Settings: [
    ["PREFS", "· 01"],
    ["CACHE", "· 02"],
  ],
  Cache: [
    ["PREFS", "· 01"],
    ["CACHE", "· 02"],
  ],
  Diagnostics: [
    ["AGNI", "· 01"],
    ["ADITI", "· 02"],
  ],
  Outfits: [
    ["WORN", "· 01"],
    ["SAVED", "· 02"],
    ["FAVORITES", "· 03"],
    ["STARTERS", "· 04"],
    ["APPEARANCE", "· 05"],
  ],
  Objects: [
    ["NEARBY", "· 01"],
    ["INSPECT", "· 02"],
  ],
  Parcel: [
    ["GENERAL", "· 01"],
    ["MEDIA", "· 02"],
    ["PERMISSIONS", "· 03"],
    ["OBJECTS", "· 04"],
    ["ACCESS", "· 05"],
    ["TERRAFORM", "· 06"],
    ["ESTATE", "· 07"],
    ["EXPERIENCES", "· 08"],
  ],
  Transactions: [
    ["ALL", "· 01"],
    ["PAYMENTS", "· 02"],
    ["RECEIPTS", "· 03"],
  ],
  "Mute List": [
    ["ALL", "· 01"],
    ["RESIDENTS", "· 02"],
    ["OBJECTS", "· 03"],
    ["SOUNDS", "· 04"],
  ],
  "Offline Grid": [
    ["STATUS", "· 01"],
    ["ACCOUNT", "· 02"],
    ["OAR", "· 03"],
    ["ASSETS", "· 04"],
    ["CACHE", "· 05"],
  ],
  "Grid Console": [
    ["ALL", "· 01"],
    ["ERRORS", "· 02"],
  ],
  Search: [
    ["DESTINATIONS", "· 01"],
    ["PLACES", "· 02"],
    ["LAND SALES", "· 03"],
    ["EVENTS", "· 04"],
    ["GROUPS", "· 05"],
    ["PEOPLE", "· 06"],
    ["CLASSIFIEDS", "· 07"],
  ],
};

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

// Movement pad: turning is drag-to-look, so the pad is a cross with a camera-mode centre.
export const CPAD = [
  { k: "" },
  { k: "fwd", icon: "chevron-up" },
  { k: "" },
  { k: "lft", icon: "chevron-left" },
  { k: "cam", icon: "video" },
  { k: "rgt", icon: "chevron-right" },
  { k: "" },
  { k: "bck", icon: "chevron-down" },
  { k: "" },
];
export const CPADR = {
  1: "50% 50% 0 0",
  3: "50% 0 0 50%",
  5: "0 50% 50% 0",
  7: "0 0 50% 50%",
};

// Worn HUDs, Lumiya-style: the viewer lists what you have on, you pick which ones
// paint over the 3D view, and each visible one can be dragged to a new spot.
// D217/W8: dance y=332 clears the vehicle panel's rendered bottom (324) + 8px —
// at y=230 dance overlapped AO (66x54) and vehicle (80x74), covering AO's close
// x and its own under vehicle (D115). Keep dance top >= vehicle bottom + 8.
export const HUDS = [
  {
    id: "ao",
    name: "ZHAO II · AO",
    attach: "bottom left",
    w: 146,
    h: 56,
    kind: "row",
    x: 12,
    y: 250,
  },
  {
    id: "meter",
    name: "Combat Meter",
    attach: "top left",
    w: 124,
    h: 40,
    kind: "bar",
    x: 12,
    y: 96,
  },
  {
    id: "hands",
    name: "Bento Hands",
    attach: "top right",
    w: 118,
    h: 104,
    kind: "grid",
    x: 160,
    y: 96,
  },
  {
    id: "dance",
    name: "Dance HUD v4",
    attach: "bottom",
    w: 164,
    h: 74,
    kind: "list",
    x: 92,
    y: 332,
  },
  {
    id: "vehicle",
    name: "Vehicle Control",
    attach: "bottom right",
    w: 104,
    h: 104,
    kind: "pad",
    x: 176,
    y: 214,
  },
];
export const HUD_DEFAULT = { ao: true, meter: true };

export const TARGETS = [
  { id: "nyx", icon: "user", name: "Nyx Vaher", meta: "avatar · 8m · friend" },
  { id: "kit", icon: "user", name: "Kit Sandalwood", meta: "avatar · 17m" },
  {
    id: "lamp",
    icon: "box",
    name: "Sunset Lamp v3",
    meta: "object · 4 prims · touch",
  },
  {
    id: "door",
    icon: "box",
    name: "Roof Access Door",
    meta: "object · scripted · sit",
  },
  {
    id: "sign",
    icon: "signpost",
    name: "Bay City Notice",
    meta: "object · touch to read",
  },
];

// Loading / empty / error copy per screen, with a generic fallback for the rest.
export const STATES = {
  loading: {
    _: {
      sub: "> awaiting simulator",
      icon: "loader",
      title: "SYNCING",
      body: "Waiting on the simulator to answer.",
      log: ["> request sent · agni", "> awaiting capability grant"],
      bar: 0.34,
    },
    Chat: {
      sub: "> joining local · restoring queue",
      icon: "message-square",
      title: "OPENING CHANNELS",
      body: "Joining local chat and restoring 4 conversations from the offline queue.",
      log: [
        "> local channel … ok",
        "> group im … ok",
        "> offline queue … 4 of 12",
      ],
      bar: 0.55,
    },
    Map: {
      sub: "> fetching 4 region tiles",
      icon: "map",
      title: "REGION HANDSHAKE",
      body: "Fetching map tiles for Da Boom and three adjacent regions.",
      log: [
        "> map-1-1000-1000 … ok",
        "> map-1-1001-1000 … ok",
        "> map-1-1000-1001 … pending",
      ],
      bar: 0.68,
    },
    "3D View": {
      sub: "> streaming objects · 812 / 1 204",
      icon: "box",
      title: "RENDERING SCENE",
      body: "Streaming region objects and rigged mesh. Avatars appear as they resolve.",
      log: ["> objects 812 / 1 204", "> textures 44 / 96", "> avatars 2 / 6"],
      bar: 0.62,
    },
    Inventory: {
      sub: "> 640 / 1 284 items",
      icon: "folder",
      title: "FETCHING INVENTORY",
      body: "1 284 items across 42 folders. Skeleton loads first, contents on demand.",
      log: ["> folder skeleton … ok", "> items 640 / 1 284"],
      bar: 0.5,
    },
    Teleport: {
      sub: "> handing off · do not close",
      icon: "zap",
      title: "TELEPORTING",
      body: "Handing off to Sansara Ridge. Hold still, this takes a moment on mobile data.",
      log: [
        "> region handoff requested",
        "> circuit established",
        "> awaiting arrival",
      ],
      bar: 0.8,
    },
  },
  empty: {
    _: {
      sub: "> 0 items",
      icon: "inbox",
      title: "NOTHING HERE YET",
      body: "When there is something to show, it will land in this list.",
      btn: "REFRESH",
    },
    Chat: {
      sub: "> 0 in 20m · shout reaches 100m",
      icon: "message-square-dashed",
      title: "NO LOCAL CHATTER",
      body: "Nobody has said anything within 20m in the last hour. Shout reaches 100m.",
      btn: "SAY HELLO",
    },
    Friends: {
      sub: "> 0 online / 8 total · last sync 14:32:07",
      icon: "users",
      title: "NOBODY ONLINE",
      body: "All 8 of your friends are offline. You will get a push when someone logs in.",
      btn: "MANAGE ALERTS",
    },
    Radar: {
      sub: "> 0 avatars in draw distance",
      icon: "radar",
      title: "REGION IS EMPTY",
      body: "No other avatars within draw distance. Raise it to 256m to look further out.",
      btn: "RAISE DRAW DISTANCE",
    },
    Inventory: {
      sub: "> 0 of 1 284 match “brass roof”",
      icon: "search-x",
      title: "NO MATCHES",
      body: "Nothing in 1 284 items matches “brass roof”. Try a shorter filter or a different folder.",
      btn: "CLEAR FILTER",
    },
    Notices: {
      sub: "> inbox clear · autoresponse ON",
      icon: "bell-off",
      title: "INBOX CLEAR",
      body: "No unread group notices or offline IMs. Autoresponse stays on while you are away.",
      btn: "NOTIFICATION SETTINGS",
    },
    Teleport: {
      sub: "> no landmarks saved",
      icon: "map-pin-off",
      title: "NO LANDMARKS",
      body: "You have not saved any landmarks yet. Star a place from the map to keep it here.",
      btn: "OPEN MAP",
    },
    Groups: {
      sub: "> 0 of 42 slots",
      icon: "users",
      title: "NO GROUPS",
      body: "You are not in any groups. You can hold up to 42 slots on this account.",
      btn: "SEARCH GROUPS",
    },
  },
  error: {
    _: {
      sub: "> circuit down · session held 60s",
      icon: "plug-zap",
      title: "GRID CONNECTION LOST",
      body: "The simulator stopped answering. Your session is held for 60 seconds before logout.",
      btn: "RECONNECT",
      log: ["! circuit timeout after 30s", "> retry 1 of 3 in 8s"],
    },
    Chat: {
      sub: "> 2 messages queued",
      icon: "wifi-off",
      title: "CHANNEL LOST",
      body: "Chat went quiet because the circuit dropped. Anything you send now is queued and delivered on reconnect.",
      btn: "RECONNECT",
      log: ["! local chat circuit closed", "> 2 messages queued"],
    },
    Map: {
      sub: "> tiles unavailable · cached names only",
      icon: "cloud-off",
      title: "REGION UNREACHABLE",
      body: "Map tiles could not be fetched. The vector grid below is drawn from cached region names.",
      btn: "RETRY TILES",
      log: ["! secondlife-maps-cdn 504", "> falling back to vector grid"],
    },
    Teleport: {
      sub: "> destination full · still at Da Boom",
      icon: "zap-off",
      title: "TELEPORT FAILED",
      body: "Sansara Ridge refused the handoff — the region is full. You are still at Da Boom.",
      btn: "TRY AGAIN",
      log: ["! destination full (40/40)", "> position unchanged"],
    },
    "3D View": {
      sub: "> renderer paused at 812 / 1 204",
      icon: "box",
      title: "SCENE STALLED",
      body: "Object streaming stopped at 812 of 1 204. Rendering is paused to save battery.",
      btn: "RESUME STREAMING",
      log: ["! asset fetch timeout", "> renderer paused"],
    },
  },
};
