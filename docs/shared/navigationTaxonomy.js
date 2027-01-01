// Shared ESM mirror of docs/navigation-taxonomy.v1.json so both Node scripts
// and Vite/React runtime code consume the exact same navigation contract without
// requiring JSON import attributes. Parity with docs/navigation-taxonomy.v1.json
// is enforced by scripts/validate-screen-catalog.mjs and navigationReachability.test.jsx.

export const NAVIGATION_TAXONOMY = {
  schemaVersion: 1,
  id: "linkpoint-navigation-taxonomy-v1",
  wideRailIds: ["Chat", "Friends", "Map", "3D View", "More"],
  compactTabIds: ["Chat", "Friends", "Map", "3D View", "More"],
  androidWideRailIds: [
    "Chat",
    "Friends",
    "Groups",
    "Map",
    "3D View",
    "Inventory",
    "Outfits",
    "Objects",
    "Parcel",
    "Transactions",
    "Mute List",
    "More",
  ],
  androidCompactTabIds: [
    "Chat",
    "Friends",
    "Map",
    "3D View",
    "Inventory",
    "More",
  ],
  compactPivotSections: [
    { id: "3d", screen: "3D View" },
    { id: "chat", screen: "Chat" },
    { id: "people", screen: "Friends" },
    { id: "inventory", screen: "Inventory" },
  ],
  moreCategories: [
    { id: "World and Assets", defaultExpanded: true },
    { id: "Social and Grid", defaultExpanded: true },
    { id: "System and Account", defaultExpanded: false },
  ],
  moreHubDestinations: [
    {
      id: "Inventory",
      label: "Inventory",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Places",
      label: "Places",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Outfits",
      label: "Outfits",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Objects",
      label: "Objects",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Parcel",
      label: "Parcel",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Profile",
      label: "Profile",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Groups",
      label: "Groups",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Notices",
      label: "Notices",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Transactions",
      label: "Transactions",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Mute List",
      label: "Mute List",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Search",
      label: "Search",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Settings",
      label: "Settings",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Cache",
      label: "Cache",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Diagnostics",
      label: "Diagnostics",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: true,
    },
    {
      id: "Offline Grid",
      label: "Offline Grid",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "Grid Console",
      label: "Grid Console",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: true,
    },
    {
      id: "Login",
      label: "Login",
      category: "System and Account",
      platforms: ["design"],
      requiresDeveloperMode: false,
    },
    {
      id: "GESTURES",
      label: "Gestures",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "ASSET_UPLOAD",
      label: "Asset Upload",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "CONTROLS",
      label: "Controls",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "SOUND",
      label: "Sound",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "PERFORMANCE_DECK",
      label: "Performance Deck",
      category: "System and Account",
      platforms: ["android"],
      requiresDeveloperMode: false,
    },
    {
      id: "ASSET_BLACKLIST",
      label: "Asset Blacklist",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "AVATAR_RENDER_SETTINGS",
      label: "Avatar Render Settings",
      category: "World and Assets",
      platforms: ["android"],
      requiresDeveloperMode: false,
    },
    {
      id: "MY_LAND",
      label: "My Land",
      category: "World and Assets",
      platforms: ["android"],
      requiresDeveloperMode: false,
    },
    {
      id: "EXPERIENCES",
      label: "Experiences",
      category: "Social and Grid",
      platforms: ["android", "apple"],
      requiresDeveloperMode: false,
    },
    {
      id: "CALENDAR",
      label: "Calendar",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "MCP_AGENT",
      label: "MCP Agent",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: true,
    },
    {
      id: "HELP_GRID_STATUS",
      label: "Help & Grid Status",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "EVIDENCE_LOCKER",
      label: "Evidence Locker",
      category: "Social and Grid",
      platforms: ["android"],
      requiresDeveloperMode: false,
    },
    {
      id: "REPORT_ABUSE",
      label: "Report Abuse",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: false,
    },
    {
      id: "DEVELOPER_SETTINGS",
      label: "Developer Settings",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
      requiresDeveloperMode: true,
    },
  ],
};

export const MORE_CATEGORY_IDS = NAVIGATION_TAXONOMY.moreCategories.map(
  (c) => c.id
);

export const MORE_CATEGORY_DEFAULTS = Object.fromEntries(
  NAVIGATION_TAXONOMY.moreCategories.map((c) => [c.id, c.defaultExpanded])
);

export const DESIGN_MORE_HUB_IDS = NAVIGATION_TAXONOMY.moreHubDestinations
  .filter((d) => d.platforms.includes("design"))
  .map((d) => d.id);

export const DEVELOPER_MORE_HUB_IDS = NAVIGATION_TAXONOMY.moreHubDestinations
  .filter((d) => d.requiresDeveloperMode)
  .map((d) => d.id);
