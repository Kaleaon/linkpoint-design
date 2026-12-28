// Shared ESM mirror of docs/navigation-taxonomy.v1.json so both Node scripts
// and Vite/React runtime code consume the exact same navigation contract without
// requiring JSON import attributes. Parity with docs/navigation-taxonomy.v1.json
// is enforced by scripts/validate-screen-catalog.mjs and navigationReachability.test.jsx.

export const NAVIGATION_TAXONOMY = {
  schemaVersion: 1,
  id: "linkpoint-navigation-taxonomy-v1",
  wideRailIds: [
    "Chat",
    "Friends",
    "Radar",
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
  compactTabIds: ["Chat", "Friends", "Radar", "Map", "3D View", "More"],
  compactPivotSections: [
    { id: "3d", screen: "3D View" },
    { id: "chat", screen: "Chat" },
    { id: "radar", screen: "Radar" },
    { id: "people", screen: "Friends" },
    { id: "inventory", screen: "Inventory" },
  ],
  moreCategories: ["World and Assets", "Social and Grid", "System and Account"],
  moreHubDestinations: [
    {
      id: "Inventory",
      label: "Inventory",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Teleport",
      label: "Teleport",
      category: "World and Assets",
      platforms: ["android", "design"],
    },
    {
      id: "Outfits",
      label: "Outfits",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Objects",
      label: "Objects",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Parcel",
      label: "Parcel",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Profile",
      label: "Profile",
      category: "Social and Grid",
      platforms: ["android", "design"],
    },
    {
      id: "Groups",
      label: "Groups",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Notices",
      label: "Notices",
      category: "Social and Grid",
      platforms: ["android", "design"],
    },
    {
      id: "Transactions",
      label: "Transactions",
      category: "Social and Grid",
      platforms: ["android", "design"],
    },
    {
      id: "Mute List",
      label: "Mute List",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Search",
      label: "Search",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Settings",
      label: "Settings",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Cache",
      label: "Cache",
      category: "System and Account",
      platforms: ["android", "design"],
    },
    {
      id: "Diagnostics",
      label: "Diagnostics",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "Offline Grid",
      label: "Offline Grid",
      category: "System and Account",
      platforms: ["android", "design"],
    },
    {
      id: "Grid Console",
      label: "Grid Console",
      category: "System and Account",
      platforms: ["android", "design"],
    },
    {
      id: "Login",
      label: "Login",
      category: "System and Account",
      platforms: ["design"],
    },
    {
      id: "GESTURES",
      label: "Gestures",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "ASSET_UPLOAD",
      label: "Asset Upload",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "CONTROLS",
      label: "Controls",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "DESTINATIONS",
      label: "Destinations",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "SOUND",
      label: "Sound",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "ASSET_BLACKLIST",
      label: "Asset Blacklist",
      category: "World and Assets",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "CALENDAR",
      label: "Calendar",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "MCP_AGENT",
      label: "MCP Agent",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "HELP_GRID_STATUS",
      label: "Help & Grid Status",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "REPORT_ABUSE",
      label: "Report Abuse",
      category: "Social and Grid",
      platforms: ["android", "apple", "design"],
    },
    {
      id: "DEVELOPER_SETTINGS",
      label: "Developer Settings",
      category: "System and Account",
      platforms: ["android", "apple", "design"],
    },
  ],
};

export const DESIGN_MORE_HUB_IDS = NAVIGATION_TAXONOMY.moreHubDestinations
  .filter((d) => d.platforms.includes("design"))
  .map((d) => d.id);
