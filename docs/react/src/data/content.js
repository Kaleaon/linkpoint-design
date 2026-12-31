// Ported verbatim from the copy/content literals inside renderVals() in
// index.html — chat transcripts, friend/radar rosters, the
// inventory tree, map regions, profile blocks, login fields and the
// buildCards() function (the Friends/Groups/Notices/Teleport/Settings/
// Diagnostics card lists, including their accept/decline/toggle callbacks).

import { LAYOUTS, PRIMARY_LAYOUT_KEYS } from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import {
  SCREEN_REGISTRY,
  MORE_HUB_ID,
  MORE_HUB_ENTRY,
} from "../theme/constants.js";
import { NAVIGATION_TAXONOMY } from "../../../shared/navigationTaxonomy.js";

const SCREEN_BY_ID = new Map(SCREEN_REGISTRY.map((s) => [s.id, s]));

// Primary 6-item navigation model derived from docs/navigation-taxonomy.v1.json
// (5 core destinations + the categorized More hub), matching compactTabIds.
export const NAV_ALL = NAVIGATION_TAXONOMY.wideRailIds.map((id) => {
  if (id === MORE_HUB_ID) return MORE_HUB_ENTRY;
  const s = SCREEN_BY_ID.get(id);
  return {
    id: s.id,
    label: s.navLabel,
    fullLabel: s.label,
    tile: s.tile,
    icon: s.icon,
    ...(s.badge ? { badge: s.badge } : null),
  };
});

export const NAV_ALL_IDS = NAV_ALL.map((n) => n.id);

// Mobile bottom tabs keep 6 items (5 core screens + MORE hub) from
// docs/navigation-taxonomy.v1.json to preserve >=44px touch targets.
export const TABS_NAV_IDS = [...NAVIGATION_TAXONOMY.compactTabIds];

export const IM_CHIPS = ["Nyx Vaher", "Kit Sandalwood", "Sable Ashgrove"];
export const GROUP_CHIPS = ["Bay City Builders", "Ruthless Roofers"];

export const DEFAULT_HOME_REGION = {
  name: "Da Boom",
  coords: "<128, 128, 26>",
};

export const LANDMARKS_DATA = [
  {
    id: "lm-home",
    name: "Home — Da Boom Loft",
    region: "Da Boom",
    coords: "<128, 128, 26>",
    maturity: "General",
    category: "Favorites",
    avatars: 34,
    notes: "Primary build workshop and parcel landing point",
    slurl: "secondlife://Da%20Boom/128/128/26",
    pinned: true,
  },
  {
    id: "lm-hollywood",
    name: "Bay City — Hollywood Boardwalk",
    region: "Bay City — Hollywood",
    coords: "<112, 44, 51>",
    maturity: "Moderate",
    category: "Build Sites",
    avatars: 18,
    notes: "Urban architectural build jam and coastal tram line",
    slurl: "secondlife://Bay%20City%20—%20Hollywood/112/44/51",
    pinned: true,
  },
  {
    id: "lm-ahern",
    name: "Ahern Historic Welcome Hub",
    region: "Ahern",
    coords: "<128, 128, 28>",
    maturity: "General",
    category: "Social",
    avatars: 6,
    notes: "Historic mainland gateway and social gathering hub",
    slurl: "secondlife://Ahern/128/128/28",
    pinned: false,
  },
  {
    id: "lm-sansara",
    name: "Sansara Alpine Ridge Lookout",
    region: "Sansara Ridge",
    coords: "<64, 180, 42>",
    maturity: "General",
    category: "Nature",
    avatars: 0,
    notes: "Mountain trails, flight testing, and high vista overlook",
    slurl: "secondlife://Sansara%20Ridge/64/180/42",
    pinned: false,
  },
  {
    id: "lm-aqua",
    name: "Aqua Marina Coral Reef",
    region: "Aqua Marina",
    coords: "<200, 210, 15>",
    maturity: "Moderate",
    category: "Clubs",
    avatars: 12,
    notes: "Underwater dance club, live DJs, and ambient marine life",
    slurl: "secondlife://Aqua%20Marina/200/210/15",
    pinned: false,
  },
];

export const REGION_META = {
  Hollywood: {
    name: "Bay City — Hollywood",
    coords: "<112, 44, 51>",
    rating: "Adult",
    avatars: "18 avatars online",
    status: "online",
    capacity: 40,
    avatarCount: 18,
  },
  "Bay City — Hollywood": {
    name: "Bay City — Hollywood",
    coords: "<112, 44, 51>",
    rating: "Adult",
    avatars: "18 avatars online",
    status: "online",
    capacity: 40,
    avatarCount: 18,
  },
  "Da Boom": {
    name: "Da Boom",
    coords: "<128, 128, 26>",
    rating: "General",
    avatars: "34 avatars online",
    status: "online",
    capacity: 60,
    avatarCount: 34,
  },
  Ahern: {
    name: "Ahern Welcome Area",
    coords: "<128, 128, 24>",
    rating: "Moderate",
    avatars: "6 avatars online",
    status: "online",
    capacity: 40,
    avatarCount: 6,
  },
  "Sansara Ridge": {
    name: "Sansara Ridge",
    coords: "<64, 200, 88>",
    rating: "General",
    avatars: "0 avatars · maintenance",
    status: "offline",
    statusReason: "Region undergoing scheduled maintenance.",
    capacity: 40,
    avatarCount: 0,
  },
  "Aqua Marina": {
    name: "Aqua Marina",
    coords: "<200, 210, 15>",
    rating: "Moderate",
    avatars: "40/40 avatars · full",
    status: "full",
    statusReason: "Region has reached maximum avatar capacity (40/40).",
    capacity: 40,
    avatarCount: 40,
  },
};

export function checkRegionHealth(regionName, coords, options = {}) {
  const rawName = String(regionName || "").trim();
  if (!rawName) {
    return {
      healthy: false,
      status: "offline",
      region: "Unknown Region",
      coords: coords || "<128, 128, 26>",
      code: "REGION_UNREACHABLE",
      title: "Region Unavailable",
      reason: "No destination region was specified for teleport.",
    };
  }

  // Coordinate-only jumps stay within the active simulator
  if (rawName.startsWith("Coordinates:")) {
    return {
      healthy: true,
      status: "online",
      region: rawName,
      coords: coords || rawName.replace("Coordinates:", "").trim(),
    };
  }

  const normalized = rawName.toLowerCase();
  const knownEntry =
    REGION_META[rawName] ||
    REGION_META[rawName.split("—")[0].trim()] ||
    REGION_META[
      Object.keys(REGION_META).find(
        (k) =>
          normalized.includes(k.toLowerCase()) ||
          normalized.includes(REGION_META[k].name.toLowerCase())
      )
    ];

  const resolvedRegion = knownEntry ? knownEntry.name : rawName;
  const resolvedCoords = coords || knownEntry?.coords || "<128, 128, 26>";
  const overrideStatus =
    options.statusOverride ||
    options.regionHealthOverrides?.[resolvedRegion] ||
    options.regionHealthOverrides?.[rawName];
  const effectiveStatus = overrideStatus || knownEntry?.status || "online";

  if (options.simulateTimeout || effectiveStatus === "timeout") {
    return {
      healthy: false,
      status: "timeout",
      region: resolvedRegion,
      coords: resolvedCoords,
      code: "TRANSFER_TIMEOUT",
      title: "Teleport Timed Out",
      reason: `Transfer to ${resolvedRegion} timed out after a network packet drop during region crossing.`,
    };
  }

  if (
    effectiveStatus === "offline" ||
    normalized.includes("offline") ||
    normalized.includes("maintenance")
  ) {
    return {
      healthy: false,
      status: "offline",
      region: resolvedRegion,
      coords: resolvedCoords,
      code: "REGION_OFFLINE",
      title: "Region Unavailable",
      reason:
        knownEntry?.statusReason ||
        `${resolvedRegion} is currently offline or undergoing maintenance.`,
    };
  }

  if (effectiveStatus === "full") {
    return {
      healthy: false,
      status: "full",
      region: resolvedRegion,
      coords: resolvedCoords,
      code: "REGION_FULL",
      title: "Region Full",
      reason:
        knownEntry?.statusReason ||
        `${resolvedRegion} is currently at maximum avatar capacity.`,
    };
  }

  return {
    healthy: true,
    status: "online",
    region: resolvedRegion,
    coords: resolvedCoords,
  };
}

export const SLURL_REGEX =
  /(?:secondlife:\/\/|https?:\/\/(?:maps\.|slurl\.|locations\.)?secondlife\.com\/secondlife\/)([^/\s"'<>]+)(?:\/(\d+)(?:\/(\d+)(?:\/(\d+))?)?)?/i;

function normalizeRegionKey(value) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeRegionKeyLoose(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export const REGION_META_INDEX = (() => {
  const index = new Map();
  const addKey = (rawKey, meta) => {
    if (!rawKey) return;
    const exact = normalizeRegionKey(rawKey);
    if (exact && !index.has(exact)) {
      index.set(exact, meta);
    }
    const loose = normalizeRegionKeyLoose(rawKey);
    if (loose && !index.has(loose)) {
      index.set(loose, meta);
    }
  };

  for (const [key, meta] of Object.entries(REGION_META)) {
    addKey(key, meta);
  }
  for (const meta of Object.values(REGION_META)) {
    addKey(meta.name, meta);
  }
  return index;
})();

function lookupRegionMeta(regKey) {
  if (!regKey) return undefined;

  const exact = normalizeRegionKey(regKey);
  const directHit =
    REGION_META_INDEX.get(exact) ||
    REGION_META_INDEX.get(normalizeRegionKeyLoose(regKey));
  if (directHit) return directHit;

  if (/[—–-]/.test(regKey)) {
    const parts = regKey.split(/[—–-]+/);
    for (const part of parts) {
      const partExact = normalizeRegionKey(part);
      if (!partExact) continue;
      const hit =
        REGION_META_INDEX.get(partExact) ||
        REGION_META_INDEX.get(normalizeRegionKeyLoose(part));
      if (hit) return hit;
    }
  }

  return undefined;
}

function decodeSlurlRegion(rawSegment) {
  try {
    return decodeURIComponent(rawSegment).replace(/\+/g, " ");
  } catch {
    return rawSegment.replace(/\+/g, " ");
  }
}

export function parseSlurl(text, explicitUrl, explicitTitle) {
  let url = explicitUrl || "";
  let title = explicitTitle || "";
  let extractedUrl = null;
  let match = null;

  if (!url) {
    if (!text) return null;
    match = SLURL_REGEX.exec(text);
    if (!match) return null;
    extractedUrl = match[0];
    url = match[0];
    if (!title) {
      title = decodeSlurlRegion(match[1]);
    }
  } else {
    match = SLURL_REGEX.exec(url);
  }

  const regKey =
    title || (match ? decodeSlurlRegion(match[1]) : "Unknown Region");
  const coords = match
    ? `<${match[2] || "128"}, ${match[3] || "128"}, ${match[4] || "20"}>`
    : "<128, 128, 26>";

  const known = lookupRegionMeta(regKey);

  return {
    url,
    extractedUrl,
    regionName: known ? known.name : regKey,
    coords: known ? known.coords : coords,
    rating: known ? known.rating : "Moderate",
    avatars: known ? known.avatars : "4 avatars online",
  };
}

// Ported from the mockup's Component.REPLIES (index.html:2319) — the canned
// replies sendChat answers with after the typing pause.
export const CHAT_REPLIES = [
  "got it, heading over now",
  "sounds good 👍",
  "on it — give me a sec",
  "lol yeah saw that",
  "can you drop a landmark?",
];

export const LOCAL_MSGS = [
  {
    ts: "14:21",
    sender: "Nyx Vaher",
    text: "the roof build is up — teleport when you're free",
  },
  {
    ts: "14:22",
    sender: "Ruth Resident",
    text: "on my way, just rezzing the last sculpt",
    me: true,
  },
  {
    ts: "14:24",
    sender: "System",
    text: "Kit Sandalwood is online.",
    sys: true,
  },
  {
    ts: "14:25",
    sender: "Kit Sandalwood",
    text: "@Ruth check the landmark, second floor entrance",
    linkTitle: "Bay City — Hollywood",
    linkUrl: "secondlife://Hollywood/112/44/51",
  },
  {
    id: "lure-local-1",
    ts: "14:26",
    sender: "Kit Sandalwood",
    text: "Kit Sandalwood offers to teleport you",
    isLure: true,
    lureRegion: "Bay City — Hollywood",
    lureCoords: "<112, 44, 51>",
    lureMsg: "come see the build jam, we're on the roof",
  },
  { ts: "14:27", sender: "Ruth Resident", text: "got it 👍", me: true },
  {
    ts: "14:28",
    sender: "Nyx Vaher",
    text: "or check the welcome area secondlife://Ahern/128/128/24",
  },
  {
    ts: "14:29",
    sender: "Nyx Vaher",
    text: "bringing the light rig over, one sec",
  },
];

export const IM_THREADS = {
  "Nyx Vaher": [
    { ts: "13:52", sender: "Nyx Vaher", text: "you still at the build site?" },
    {
      ts: "13:53",
      sender: "Ruth Resident",
      text: "yeah, finishing the roof trim",
      me: true,
    },
    {
      ts: "13:54",
      sender: "Nyx Vaher",
      text: "send me the landmark when it's done",
    },
    {
      ts: "13:58",
      sender: "Ruth Resident",
      text: "will do — maybe 10 more min",
      me: true,
    },
  ],
  "Kit Sandalwood": [
    {
      ts: "13:40",
      sender: "Kit Sandalwood",
      text: "reslotted the brass texture, check inventory",
      linkTitle: "Bay City — Hollywood",
      linkUrl: "secondlife://Hollywood/112/44/51",
    },
    {
      id: "lure-im-1",
      ts: "13:41",
      sender: "Kit Sandalwood",
      text: "offers to teleport you to Bay City — Hollywood <112, 44, 51>",
      isLure: true,
      lureRegion: "Bay City — Hollywood",
      lureCoords: "<112, 44, 51>",
      lureMsg: "come inspect the UV alignment in person",
    },
    {
      ts: "13:47",
      sender: "Ruth Resident",
      text: "looking now, one sec",
      me: true,
    },
  ],
  "Sable Ashgrove": [
    {
      ts: "yesterday",
      sender: "Sable Ashgrove",
      text: "the texture pack is in your inventory, no rush",
    },
  ],
};

export const GROUP_THREADS = {
  "Bay City Builders": [
    {
      ts: "12:10",
      sender: "Marlowe Quill",
      text: "meeting moved to 6pm SLT at secondlife://Hollywood/112/44/51",
    },
    { ts: "12:12", sender: "Ruth Resident", text: "works for me", me: true },
    {
      ts: "12:15",
      sender: "System",
      text: "Sable Ashgrove joined the group.",
      sys: true,
    },
  ],
  "Ruthless Roofers": [
    {
      ts: "11:02",
      sender: "Oren Fairweather",
      text: "anyone have a spare roofing script?",
    },
    {
      ts: "11:05",
      sender: "Ruth Resident",
      text: "I do, sending a copy now",
      me: true,
    },
    { ts: "11:06", sender: "Oren Fairweather", text: "you're a lifesaver" },
  ],
};

export const GROUPS_DATA = [
  {
    id: "grp-1",
    name: "Bay City Builders",
    charter:
      "Collaborative urban architectural collective building the historic Bay City municipal grid and public tramway system.",
    members: 412,
    role: "Officer",
    title: "Chief Surveyor",
    activeTag: true,
    noticesEnabled: true,
    unreadNotices: 4,
    fee: 0,
    roles: [
      {
        name: "Founder / Owner",
        count: 2,
        powers: ["All Abilities", "Manage Roles", "Close Group"],
      },
      {
        name: "Officer",
        count: 18,
        powers: [
          "Send Notices",
          "Moderate Chat",
          "Eject Members",
          "Deed Land",
          "Object Return",
        ],
      },
      {
        name: "Member",
        count: 392,
        powers: ["Group Chat", "Receive Notices", "Rez Objects on Group Land"],
      },
    ],
  },
  {
    id: "grp-2",
    name: "Sansara Cartographers",
    charter:
      "Mapping the highways, waterways, and historic public roads across the Sansara continent.",
    members: 88,
    role: "Member",
    title: "Route Surveyor",
    activeTag: false,
    noticesEnabled: true,
    unreadNotices: 0,
    fee: 0,
    roles: [
      {
        name: "Cartographer Lead",
        count: 3,
        powers: ["All Abilities", "Manage Routes"],
      },
      { name: "Member", count: 85, powers: ["Group Chat", "Receive Notices"] },
    ],
  },
  {
    id: "grp-3",
    name: "Terraform Co-op",
    charter:
      "Landscaping, raw terrain sculpts, and atmospheric windlight presets for mainland parcels.",
    members: 1204,
    role: "Member",
    title: "Landscaper",
    activeTag: false,
    noticesEnabled: false,
    unreadNotices: 12,
    fee: 50,
    roles: [
      { name: "Directors", count: 4, powers: ["All Abilities"] },
      { name: "Member", count: 1200, powers: ["Group Chat", "Muted Notices"] },
    ],
  },
  {
    id: "grp-4",
    name: "Mono Script Guild",
    charter:
      "LSL & Mono optimization, memory efficiency, and event loop performance testing.",
    members: 56,
    role: "Member",
    title: "Script Apprentice",
    activeTag: false,
    noticesEnabled: false,
    unreadNotices: 0,
    fee: 100,
    roles: [
      { name: "Arch-Wizards", count: 2, powers: ["All Abilities"] },
      { name: "Scripters", count: 54, powers: ["Group Chat", "Code Reviews"] },
    ],
  },
  {
    id: "grp-5",
    name: "Ruthless Roofers",
    charter:
      "Master roofers crafting intricate timber frames, shingles, and slate domes across the grid.",
    members: 34,
    role: "Member",
    title: "Apprentice Roofer",
    activeTag: false,
    noticesEnabled: true,
    unreadNotices: 0,
    fee: 0,
    roles: [
      {
        name: "Founder / Owner",
        count: 2,
        powers: ["All Abilities", "Moderate Chat", "Eject Members"],
      },
      {
        name: "Officer",
        count: 4,
        powers: ["Send Notices", "Moderate Chat", "Eject Members"],
      },
      { name: "Member", count: 28, powers: ["Group Chat", "Receive Notices"] },
    ],
  },
];

export const GROUP_PARTICIPANTS = {
  "Bay City Builders": [
    {
      id: "p-ruth",
      name: "Ruth Resident",
      role: "Officer",
      title: "Chief Surveyor",
      online: true,
      voice: true,
      isSelf: true,
    },
    {
      id: "p-marlowe",
      name: "Marlowe Quill",
      role: "Officer",
      title: "Site Planner",
      online: true,
      voice: true,
    },
    {
      id: "p-kit",
      name: "Kit Sandalwood",
      role: "Founder / Owner",
      title: "Founder",
      online: true,
      voice: false,
    },
    {
      id: "p-nyx",
      name: "Nyx Vaher",
      role: "Officer",
      title: "Lighting Architect",
      online: true,
      voice: true,
    },
    {
      id: "p-sable",
      name: "Sable Ashgrove",
      role: "Member",
      title: "Apprentice",
      online: false,
      voice: false,
    },
    {
      id: "p-oren",
      name: "Oren Fairweather",
      role: "Member",
      title: "Structural Tech",
      online: false,
      voice: false,
    },
  ],
  "Ruthless Roofers": [
    {
      id: "p-oren-r",
      name: "Oren Fairweather",
      role: "Founder / Owner",
      title: "Master Roofer",
      online: true,
      voice: true,
    },
    {
      id: "p-ruth-r",
      name: "Ruth Resident",
      role: "Member",
      title: "Apprentice Roofer",
      online: true,
      voice: false,
      isSelf: true,
    },
    {
      id: "p-tamsin-r",
      name: "Tamsin Reed",
      role: "Member",
      title: "Timber Framer",
      online: false,
      voice: false,
    },
  ],
};

// [name, meta, online, rights] — rights are the classic SL friend permissions:
// eye = can see me online, map-pin = can see me on the map, pencil = can modify my objects.
export const FRIEND_ROWS = [
  ["Nyx Vaher", "ONLINE · id 4f2a9c11", true, ["eye", "map-pin", "pencil"]],
  ["Kit Sandalwood", "ONLINE · id 8b71ee02", true, ["eye", "map-pin"]],
  ["Marlowe Quill", "ONLINE · id 22c4a5de", true, ["eye"]],
  ["Sable Ashgrove", "OFFLINE · seen 2d ago", false, ["eye", "map-pin"]],
  ["Tamsin Reed", "OFFLINE · seen 5d ago", false, ["eye"]],
  ["Oren Fairweather", "OFFLINE · seen 1w ago", false, []],
];

// Grid residents who show up in Search but aren't friends yet.
export const SEARCH_STRANGERS = [
  "Lyra Sunspire",
  "Cove Ashworth",
  "Petra Vantage",
  "Wren Halloway",
];

// Radar entities with explicit schema and relative altitude (zDelta)
export const RADAR_AVATARS = [
  {
    id: "av-nyx",
    name: "Nyx Vaher",
    distance: 8,
    bearing: 45,
    zDelta: 12,
    meta: "friend · typing · payment info used",
    icon: "user-round",
    friend: true,
    isTyping: true,
    isSitting: false,
    ageDays: 1240,
    seenSeconds: 420,
  },
  {
    id: "av-kit",
    name: "Kit Sandalwood",
    distance: 17,
    bearing: 10,
    zDelta: 0,
    meta: "friend · voice active",
    icon: "user-round",
    friend: true,
    isTyping: false,
    isSitting: true,
    ageDays: 890,
    seenSeconds: 185,
  },
  {
    id: "av-marlowe",
    name: "Marlowe Quill",
    distance: 34,
    bearing: 95,
    zDelta: -4,
    meta: "age 14d · payment info on file",
    icon: "user",
    friend: false,
    isTyping: false,
    isSitting: false,
    ageDays: 14,
    seenSeconds: 45,
  },
  {
    id: "av-bramble",
    name: "Bramble Vex",
    distance: 48,
    bearing: 220,
    zDelta: 25,
    meta: "age 3y · no payment info",
    icon: "user",
    friend: false,
    isTyping: false,
    isSitting: true,
    ageDays: 1095,
    seenSeconds: 930,
  },
  {
    id: "av-juno",
    name: "Juno Halcyon",
    distance: 112,
    bearing: 175,
    zDelta: -15,
    meta: "beyond shout range",
    icon: "user",
    friend: false,
    isTyping: false,
    isSitting: false,
    ageDays: 210,
    seenSeconds: 3660,
  },
  {
    id: "av-wren",
    name: "Wren Ostara",
    distance: 146,
    bearing: 310,
    zDelta: 0,
    meta: "beyond draw distance",
    icon: "user",
    friend: false,
    isTyping: false,
    isSitting: false,
    ageDays: 5,
    seenSeconds: 20,
  },
];
export const RADAR_OBJECTS = [
  {
    id: "obj-lamp",
    name: "Vendor — Sunset Lamp v3",
    distance: 6,
    bearing: 60,
    zDelta: 0,
    meta: "Kit Sandalwood · 4 prims · 0.21ms",
    icon: "box",
  },
  {
    id: "obj-fountain",
    name: "Particle fountain",
    distance: 14,
    bearing: 120,
    zDelta: -2,
    meta: "Linden Public · 240 particles/s",
    icon: "sparkles",
  },
  {
    id: "obj-orb",
    name: "Security orb",
    distance: 22,
    bearing: 200,
    zDelta: 8,
    meta: "Marlowe Quill · scans every 5s",
    icon: "shield-alert",
  },
  {
    id: "obj-dance",
    name: "Dance ball",
    distance: 31,
    bearing: 15,
    zDelta: 3,
    meta: "Juno Halcyon · 1 script · 0.04ms",
    icon: "circle-dot",
  },
  {
    id: "obj-platform",
    name: "Rezzing platform",
    distance: 58,
    bearing: 285,
    zDelta: 45,
    meta: "you · 128 prims · no scripts",
    icon: "layers",
  },
];
export const COMPASS = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
];

export const REGIONS = [
  ["Da Boom", "you are here · 34 avatars"],
  ["Bay City — Hollywood", "18 avatars · adult"],
  ["Ahern", "6 avatars · moderate"],
  ["Sansara Ridge", "0 avatars · general"],
];

// [name, icon, depth, parent, version, tags, meta]
// The tree gained leaves under Clothing and Body Parts so the WORN sub-view has
// something to list: the 6th field tags an item `worn`, `recent` or both, and
// the 7th field provides `assetType` and `createdHoursAgo` for asset-type and
// Recent time-window filtering.
export const INVENTORY_ASSET_FILTERS = [
  { id: "objects", label: "OBJECTS", icon: "box" },
  { id: "clothing", label: "CLOTHING", icon: "shirt" },
  { id: "body_parts", label: "BODY PARTS", icon: "user" },
  { id: "landmarks", label: "LANDMARKS", icon: "map-pin" },
  { id: "textures", label: "TEXTURES", icon: "image" },
  { id: "scripts", label: "SCRIPTS", icon: "file-code" },
];

export const INVENTORY_RECENT_WINDOWS = [
  { id: "since_login", label: "Since login", maxHours: 6 },
  { id: "24h", label: "24h", maxHours: 24 },
  { id: "7d", label: "7d", maxHours: 24 * 7 },
  { id: "30d", label: "30d", maxHours: 24 * 30 },
];

export const INVENTORY_SOURCE = [
  ["Inventory", "folder-root", 0, null, "v42"],
  ["Objects", "box", 1, "Inventory", "v18"],
  [
    "Sunset Lamp v3",
    "box",
    2,
    "Objects",
    "",
    ["recent"],
    { assetType: "objects", createdHoursAgo: 2 },
  ],
  [
    "Roof Kit (unpacked)",
    "box",
    2,
    "Objects",
    "",
    ["recent"],
    { assetType: "objects", createdHoursAgo: 18 },
  ],
  ["Clothing", "shirt", 1, "Inventory", "v9"],
  [
    "Urban Jacket",
    "shirt",
    2,
    "Clothing",
    "",
    ["worn"],
    { assetType: "clothing", createdHoursAgo: 900 },
  ],
  [
    "Dark Jeans",
    "shirt",
    2,
    "Clothing",
    "",
    ["worn"],
    { assetType: "clothing", createdHoursAgo: 960 },
  ],
  [
    "Work Boots",
    "shirt",
    2,
    "Clothing",
    "",
    ["worn", "recent"],
    { assetType: "clothing", createdHoursAgo: 4 },
  ],
  ["Body Parts", "user", 1, "Inventory", "v4"],
  [
    "Ruth Classic Mesh",
    "user",
    2,
    "Body Parts",
    "",
    ["worn"],
    { assetType: "body_parts", createdHoursAgo: 1440 },
  ],
  [
    "Shape — Nyx v4",
    "user",
    2,
    "Body Parts",
    "",
    ["worn"],
    { assetType: "body_parts", createdHoursAgo: 1200 },
  ],
  ["Landmarks", "map-pin", 1, "Inventory", "v12"],
  [
    "Bay City — Hollywood",
    "map-pin",
    2,
    "Landmarks",
    "",
    ["recent"],
    { assetType: "landmarks", createdHoursAgo: 72 },
  ],
  ["Textures", "image", 1, "Inventory", "v31"],
  [
    "Brass Panel 512",
    "image",
    2,
    "Textures",
    "",
    ["recent"],
    { assetType: "textures", createdHoursAgo: 240 },
  ],
  ["Scripts", "file-code", 1, "Inventory", "v7"],
  [
    "Door Controller v2",
    "file-code",
    2,
    "Scripts",
    "",
    ["recent"],
    { assetType: "scripts", createdHoursAgo: 12 },
  ],
  ["Trash", "trash-2", 1, "Inventory", "v2"],
];
export const INVENTORY_FOLDERS = [
  "Inventory",
  "Objects",
  "Clothing",
  "Body Parts",
  "Landmarks",
  "Textures",
  "Scripts",
  "Trash",
];
export const INVENTORY_RECENTS = [
  "Sunset Lamp v3",
  "Roof Kit",
  "Hollywood LM",
  "Brass texture",
];

// A real SL profile splits the resident record from their picks; the blocks
// shown follow whichever sub-view is active.
export const PROFILE_BLOCKS = {
  "2ND LIFE": [
    {
      label: "2ND LIFE",
      body: "Builder, terraformer, occasional DJ. Bay City Builders officer. Ask me about mesh roofs.",
    },
    {
      label: "GROUPS",
      body: "Bay City Builders · Sansara Cartographers · Terraform Co-op",
    },
    { label: "REZZED", body: "2007-03-14 · 19 years · payment info on file" },
  ],
  PICKS: [
    {
      label: "THE ROOF BUILD",
      body: "Bay City — Hollywood <112, 44, 51>. Mesh roof kit demo, up until the next build jam.",
    },
    {
      label: "AHERN WELCOME AREA",
      body: "Ahern <128, 128, 24>. Where I answer build questions on Thursdays.",
    },
    {
      label: "SANSARA RIDGE OVERLOOK",
      body: "Sansara Ridge <64, 200, 88>. Best sunset draw distance on the continent.",
    },
  ],
};

// Cache contents, in notional megabytes. Both the Cache screen and the Settings
// row that links to it read this one table, so the totals can never disagree.
export const CACHE_ROWS = [
  {
    key: "tex",
    icon: "image",
    name: "Texture cache",
    mb: 318,
    note: "4 812 textures · evicted least-recently-used",
  },
  {
    key: "mesh",
    icon: "box",
    name: "Mesh & object cache",
    mb: 96,
    note: "1 204 rezzed assets · LOD levels 0-3",
  },
  {
    key: "snd",
    icon: "volume-2",
    name: "Sound cache",
    mb: 34,
    note: "612 clips · gestures and ambient loops",
  },
  {
    key: "inv",
    icon: "folder",
    name: "Inventory skeleton",
    mb: 21,
    note: "1 284 items · 42 folders · synced 14:32",
  },
  {
    key: "map",
    icon: "map",
    name: "Map tiles",
    mb: 12,
    note: "96 region tiles · secondlife-maps-cdn",
  },
  {
    key: "chat",
    icon: "message-square",
    name: "Chat & IM logs",
    mb: 4,
    note: "38 conversations · kept on device only",
  },
];
export const cacheRows = (cleared = {}) =>
  CACHE_ROWS.map((r) => ({ ...r, mb: cleared[r.key] ? 0 : r.mb }));
export const cacheUsed = (cleared = {}) =>
  cacheRows(cleared).reduce((n, r) => n + r.mb, 0);

export const HEAD = (
  layoutName,
  paletteName,
  cacheState = {},
  balanceState = {}
) => {
  const linden = balanceState.lindenBalance ?? 4250;
  const rate = balanceState.exchangeRate ?? 248.5;
  const usd = (linden / rate).toFixed(2);
  const formattedLinden = linden.toLocaleString("en-US");
  return {
    Chat: ["CHAT", "> Ruth Resident @ Da Boom"],
    Friends: ["FRIENDS", "> 3 online / 8 total · live · sync 14:32:07"],
    Radar: ["RADAR", "> 6 avatars in region · 2 in chat range"],
    Map: ["WORLD MAP", "> Da Boom <1000, 1000> · 4 regions loaded"],
    Inventory: ["INVENTORY", "> 1 284 items · 42 folders · Ruth Resident"],
    Profile: ["PROFILE", "> resident record · nyx.vaher"],
    Groups: ["GROUPS", "> 12 of 42 slots · 3 unread notices"],
    Notices: ["NOTIFICATIONS", "> 4 offline IMs queued · autoresponse ON"],
    Teleport: ["TELEPORT", "> 9 landmarks · 5 recent destinations"],
    Settings: [
      "SETTINGS",
      "> " + layoutName + " layout / " + paletteName + " colour",
    ],
    Cache: [
      "CACHE",
      "> " +
        cacheUsed(cacheState.cleared) +
        " MB of " +
        cacheState.limit +
        " MB · " +
        cacheState.loc,
    ],
    Diagnostics: ["DIAGNOSTICS", "> grid connectivity probe · agni"],
    // These five screens existed but had no HEAD entry, so they fell through to
    // ["", ""] and rendered an empty header band above their card list.
    Outfits: ["OUTFITS", "> 1 worn · 14 saved · Ruth Resident"],
    Objects: ["OBJECTS", "> 4 nearby · 25 prims in draw distance"],
    Parcel: ["PARCEL", "> Linden Public Park · Da Boom · general"],
    Transactions: [
      "L$ TRANSACTIONS",
      `> balance L$ ${formattedLinden} (~$${usd} USD) · 14 in the last 30 days`,
    ],
    "Mute List": ["MUTE LIST", "> 6 blocked · 3 residents / 3 objects"],
    "Offline Grid": ["OFFLINE GRID", "> local simulator · 127.0.0.1:9000"],
    "Grid Console": ["GRID CONSOLE", "> simulator telemetry & command log"],
    Search: ["SEARCH", "> friends, nearby & grid directory"],
    More: ["MORE", "> all screens · world, social & system"],
    ContactsScreen: [
      "CONTACTS",
      "> unified grid friends, on-device contacts & groups",
    ],
    ASSET_BLACKLIST: [
      "ASSET BLACKLIST",
      "> local derendered objects, avatars, textures & sounds",
    ],
    DESTINATIONS: [
      "DESTINATIONS",
      "> curated Second Life & OpenSim destination guide",
    ],
    RoutinesAndRulesScreen: [
      "ROUTINES & RULES",
      "> automation studio, triggers & kill-switch",
    ],
    GESTURES: ["GESTURES", "> avatar animation & chat gesture triggers"],
    ASSET_UPLOAD: [
      "ASSET UPLOAD",
      "> textures, sounds, animations & mesh with L$ fee preview",
    ],
    CONTROLS: ["CONTROLS", "> touch joystick, camera orbit & gamepad presets"],
    SOUND: ["SOUND", "> parcel audio stream, voice & ambient mixer"],
    CALENDAR: ["CALENDAR", "> upcoming in-world events & teleport reminders"],
    MCP_AGENT: [
      "MCP AGENT",
      "> local Model Context Protocol bridge & permissions",
    ],
    HELP_GRID_STATUS: [
      "HELP & GRID STATUS",
      "> live grid notices, support docs & diagnostics",
    ],
    REPORT_ABUSE: [
      "REPORT ABUSE",
      "> moderation incident report · Da Boom <128, 128, 25>",
    ],
    DEVELOPER_SETTINGS: [
      "DEVELOPER SETTINGS",
      "> renderer debug flags & packet traces",
    ],
    "3D View": ["", ""],
    Login: ["", ""],
  };
};

export const DETAIL = {
  Chat: {
    title: "Thread Context",
    sub: "Nyx Vaher · IM · online · Da Boom",
    rows: [
      ["THREAD STATUS", "Online · voice off · typing idle"],
      ["PARTICIPANTS", "Nyx Vaher (14m · Da Boom) · Ruth Resident (you)"],
      ["REGION", "Da Boom <128, 128, 26> · general · 6 avatars nearby"],
    ],
    quickActions: [
      { id: "profile", label: "Profile", screen: "Profile" },
      { id: "mute", label: "Mute", screen: "Mute List" },
      { id: "teleport", label: "Teleport", screen: "Teleport" },
    ],
  },
  Outfits: {
    title: "Urban Casual v2",
    sub: "outfit · 12 items worn · active outfit",
    rows: [
      ["BASE AVATAR", "Ruth Classic Mesh"],
      ["ATTACHMENTS", "8 rigged mesh items · 4 HUDs"],
      ["FOLDER", "My Outfits / Urban Casual v2"],
      ["ACTIONS", "Wear · Replace · Add · Take Off"],
    ],
  },
  Objects: {
    title: "Sunset Lamp v3",
    sub: "object · 4 prims · owner Kit Sandalwood",
    rows: [
      ["PARCEL", "Da Boom <128, 128, 26>"],
      ["PERMISSIONS", "copy · modify · no transfer"],
      ["SCRIPT STATE", "1 script running · 0.02ms CPU time"],
      ["ACTIONS", "Touch · Pay L$ · Inspect · Derezz"],
    ],
  },
  Parcel: {
    title: "Linden Public Park",
    sub: "parcel · 4096 sq.m. · general rating",
    rows: [
      ["OWNER", "Governor Linden"],
      ["PRIM USAGE", "1 240 / 1 875 prims (66%)"],
      ["AUDIO STREAM", "http://stream.sl-radio.net:8000/live"],
      ["FLAGS", "Voice Enabled · No Script Restrict · Edit Land"],
    ],
  },
  Transactions: {
    title: "L$ Balance: 4,250 (~$17.10 USD)",
    sub: "rate 1 USD = 248.5 L$ · 14 transactions in last 30 days",
    rows: [
      ["LAST PAYMENT", "+L$ 1,200 from Marlowe Quill"],
      ["TOTAL SPENT", "L$ 3,450 this month"],
      ["TOTAL EARNED", "L$ 8,900 this month"],
      ["FILTER", "All transactions"],
    ],
  },
  "Mute List": {
    title: "Blocked Entities",
    sub: "6 blocked items · 3 residents · 3 objects",
    rows: [
      ["SETTINGS", "Block text chat · voice · inventory offers"],
      ["LAST BLOCKED", "Spam Bot v4 (yesterday)"],
      ["STORAGE", "Synced with Second Life server"],
    ],
  },
  Inventory: {
    title: "Sunset Lamp v3",
    sub: "object · 4 prims · copy / mod / no-transfer",
    rows: [
      ["ACQUIRED", "2026-08-14 from Kit Sandalwood"],
      ["PERMISSIONS", "copy · modify · no transfer"],
      ["DESCRIPTION", "Warm brass lamp, scripted dimmer on channel -142."],
      ["ACTIONS", "Wear · Rez here · Rename · Move to Trash"],
    ],
  },
  Radar: {
    title: "Da Boom — region map",
    sub: "34 avatars · 4 parcels · restart in 2h",
    rows: [
      ["YOUR POSITION", "<128, 128, 26> · draw distance 96m"],
      ["PARCEL", "Linden Public · general · voice enabled"],
      ["NEARBY FRIENDS", "Nyx Vaher 8m · Kit Sandalwood 17m"],
      ["SCRIPTS", "1 204 running · 0.8ms frame time"],
    ],
  },
};

// Builds the CARDS[scr] arrays exactly like the mockup, wiring each card's
// actions to the same state transitions (dismiss/pin/toggleSetting/tab+screen
// navigation/cycle layout & palette).
export function buildCards({ state, actions, layoutName, paletteName }) {
  const { dismissed, toggles, pinned, dense, prefs } = state;
  const used = cacheUsed(state.cacheCleared);
  const free = Math.max(0, prefs.cacheLimit - used);
  const opts = (vals) => vals.map((v) => ({ label: String(v), value: v }));
  return {
    Outfits: [
      {
        sub: "WORN",
        icon: "shirt",
        title: "Urban Casual v2 (Active)",
        right: "WORN",
        body: "12 items · Mesh body, jacket, jeans, boots",
        actions: [
          {
            label: "EDIT OUTFIT",
            primary: true,
            pick: () => actions.notify("Editing Urban Casual v2"),
          },
        ],
      },
      {
        sub: "WORN",
        icon: "layers",
        title: "Worn attachments",
        right: "8",
        body: "Jacket, jeans, boots, hair, glasses · 4 HUDs on screen",
        actions: [
          {
            label: "TAKE OFF ALL",
            dim: true,
            pick: () => actions.notify("Detached 8 attachments"),
          },
        ],
      },
      {
        sub: "SAVED",
        icon: "user-check",
        title: "Cyberpunk Tactical",
        right: "SAVED",
        body: "15 items · Exo-suit, visor, combat boots",
        actions: [
          {
            label: "WEAR OUTFIT",
            primary: true,
            pick: () => actions.notify("Wearing Cyberpunk Tactical"),
          },
        ],
      },
      {
        sub: "SAVED",
        icon: "user-check",
        title: "Formal Eveningwear",
        right: "SAVED",
        body: "8 items · Tuxedo, dress shoes, watch",
        actions: [
          {
            label: "WEAR OUTFIT",
            pick: () => actions.notify("Wearing Formal Eveningwear"),
          },
        ],
      },
      {
        sub: "SAVED",
        icon: "folder-archive",
        title: "Beach & Swimwear",
        right: "SAVED",
        body: "5 items · Boardshorts, sunglasses, sandals",
        actions: [
          {
            label: "WEAR OUTFIT",
            pick: () => actions.notify("Wearing Beach & Swimwear"),
          },
        ],
      },
    ],
    Objects: [
      {
        sub: "NEARBY",
        icon: "box",
        title: "Sunset Lamp v3",
        right: "4 prims",
        body: "Owner: Kit Sandalwood · Scripted dimmer",
        actions: [
          {
            label: "TOUCH",
            primary: true,
            pick: () => actions.notify("Touched Sunset Lamp v3"),
          },
          {
            label: "INSPECT",
            pick: () => actions.setTab("Objects", "INSPECT"),
          },
        ],
      },
      {
        sub: "NEARBY",
        icon: "door-closed",
        title: "Roof Access Door",
        right: "12 prims",
        body: "Owner: Da Boom Parcel · Auto-open script",
        actions: [
          { label: "TOUCH", pick: () => actions.notify("Door activated") },
        ],
      },
      {
        sub: "NEARBY",
        icon: "armchair",
        title: "Lounge Chair Deluxe",
        right: "8 prims",
        body: "Owner: Nyx Vaher · 14 sit animations",
        actions: [
          {
            label: "SIT",
            primary: true,
            pick: () => actions.notify("Sat on Lounge Chair"),
          },
        ],
      },
      {
        sub: "NEARBY",
        icon: "trash-2",
        title: "Temp Build Platform",
        right: "1 prim",
        body: "Owner: Ruth Resident · Temporary object",
        actions: [
          {
            label: "DEREZ / RETURN",
            dim: true,
            pick: () => actions.notify("Derezzed Temp Build Platform"),
          },
        ],
      },
      // INSPECT is the selected object's record — the same fields the tablet's
      // split-detail pane shows, as cards for the devices that have no split pane.
      {
        sub: "INSPECT",
        icon: "box",
        title: "Sunset Lamp v3",
        right: "selected",
        body: "Object · 4 prims · owner Kit Sandalwood · created 2026-08-14",
      },
      {
        sub: "INSPECT",
        icon: "map-pin",
        title: "Position",
        right: "Da Boom",
        body: "<128, 128, 26> · rotation <0, 0, 41°> · scale <0.4, 0.4, 1.2>",
      },
      {
        sub: "INSPECT",
        icon: "key",
        title: "Permissions",
        right: "copy / mod",
        body: "You can copy and modify this object. Transfer is not permitted.",
      },
      {
        sub: "INSPECT",
        icon: "file-code",
        title: "Scripts",
        right: "1 running",
        body: "dimmer.lsl · 0.02 ms CPU · listens on channel -142",
        actions: [
          {
            label: "RESET SCRIPTS",
            dim: true,
            pick: () => actions.notify("Sunset Lamp v3 — scripts reset"),
          },
        ],
      },
      {
        sub: "INSPECT",
        icon: "arrow-left",
        title: "Back to nearby",
        body: "Stop inspecting and return to the objects in draw distance.",
        actions: [
          {
            label: "NEARBY OBJECTS",
            primary: true,
            pick: () => actions.setTab("Objects", "NEARBY"),
          },
        ],
      },
    ],
    Parcel: [
      {
        sub: "GENERAL",
        icon: "map-pin",
        title: "Linden Public Park",
        right: "4096 m²",
        body: "Sim: Da Boom <128, 128, 26> · Rating: General",
        actions: [
          {
            label: "TELEPORT HERE",
            primary: true,
            pick: () => actions.setScreen("Map"),
          },
        ],
      },
      {
        sub: "GENERAL",
        icon: "user",
        title: "Parcel Owner",
        right: "Governor Linden",
        body: "Group: Linden Department of Public Works",
      },
      {
        sub: "GENERAL",
        icon: "layers",
        title: "Parcel Capacity",
        right: "1240 / 1875",
        body: "66% prim capacity used · 635 prims available",
        meter: 1240 / 1875,
      },
      {
        sub: "GENERAL",
        icon: "flag",
        title: "Parcel flags",
        body: "Voice enabled · scripts allowed · terraform by group · no fly restriction",
      },
      {
        sub: "MEDIA",
        icon: "radio",
        title: "Audio & music stream",
        body: "http://stream.sl-radio.net:8000/live",
        actions: [
          {
            label: "PLAY STREAM",
            primary: true,
            pick: () => actions.notify("Playing region audio stream"),
          },
        ],
      },
      {
        sub: "MEDIA",
        icon: "monitor-play",
        title: "Shared media",
        right: "MOAP",
        body: "https://bay-city-builds.example/board · 512×512 on 2 faces",
        actions: [
          {
            label: "OPEN MEDIA",
            pick: () => actions.notify("Parcel media — opening"),
          },
        ],
      },
      {
        sub: "MEDIA",
        icon: "play",
        title: "Autoplay parcel media",
        body: "Start this parcel's stream and shared media without asking each time.",
        toggle: true,
        on: toggles.mediaAuto,
        togglePick: () => actions.toggleSetting("mediaAuto"),
      },
      {
        sub: "MEDIA",
        icon: "volume-2",
        title: "Master volume",
        right: prefs.volume,
        body: "Shared with Settings › Sound & voice.",
        select: true,
        options: opts(["Muted", "25%", "50%", "70%", "100%"]),
        value: prefs.volume,
        onChange: (v) => actions.setPref("volume", v),
      },
    ],
    // ALL lists every movement; PAYMENTS narrows to money leaving the account,
    // so the outgoing rows carry both tags and the incoming ones only ALL.
    Transactions: [
      {
        sub: ["ALL"],
        icon: "arrow-down-left",
        title: "Received L$ 1,200",
        right: "5h ago",
        body: "From Marlowe Quill for “Roof Kit”",
        accent: "ok",
        actions: [
          {
            label: "VIEW RECEIPT",
            primary: true,
            pick: () =>
              actions.setDialog({
                icon: "receipt",
                kind: "ITEMIZED RECEIPT",
                title: "Received L$ 1,200",
                body: "Payment received from Marlowe Quill for “Roof Kit”.",
                meta: "Transaction ID: TX-84920412 · Date: Today 14:32 SLT · Amount: L$ 1,200 (~$4.83 USD) · Status: Settled",
                buttons: [{ label: "CLOSE", primary: true }],
              }),
          },
        ],
      },
      {
        sub: ["ALL", "PAYMENTS"],
        icon: "arrow-up-right",
        title: "Paid L$ 350",
        right: "Yesterday",
        body: "To Bay City Land Co. for Parcel Rent",
        accent: "sec",
        actions: [
          {
            label: "VIEW RECEIPT",
            primary: true,
            pick: () =>
              actions.setDialog({
                icon: "receipt",
                kind: "ITEMIZED RECEIPT",
                title: "Paid L$ 350",
                body: "Payment sent to Bay City Land Co. for Parcel Rent.",
                meta: "Transaction ID: TX-84918230 · Date: Yesterday 11:15 SLT · Amount: L$ 350 (~$1.41 USD) · Status: Settled",
                buttons: [{ label: "CLOSE", primary: true }],
              }),
          },
        ],
      },
      {
        sub: ["ALL", "PAYMENTS"],
        icon: "arrow-up-right",
        title: "Paid L$ 500",
        right: "Sep 12",
        body: "To Kit Sandalwood for Sculpted Light Rig",
        actions: [
          {
            label: "VIEW RECEIPT",
            primary: true,
            pick: () =>
              actions.setDialog({
                icon: "receipt",
                kind: "ITEMIZED RECEIPT",
                title: "Paid L$ 500",
                body: "Payment sent to Kit Sandalwood for Sculpted Light Rig.",
                meta: "Transaction ID: TX-84890123 · Date: 2026-09-12 16:40 SLT · Amount: L$ 500 (~$2.01 USD) · Status: Settled",
                buttons: [{ label: "CLOSE", primary: true }],
              }),
          },
        ],
      },
      {
        sub: ["ALL"],
        icon: "arrow-down-left",
        title: "Received L$ 2,500",
        right: "Sep 10",
        body: "From Event Payout · Build Jam Winner",
        accent: "ok",
        actions: [
          {
            label: "VIEW RECEIPT",
            primary: true,
            pick: () =>
              actions.setDialog({
                icon: "receipt",
                kind: "ITEMIZED RECEIPT",
                title: "Received L$ 2,500",
                body: "Event Payout received for Build Jam Winner.",
                meta: "Transaction ID: TX-84872391 · Date: 2026-09-10 18:00 SLT · Amount: L$ 2,500 (~$10.06 USD) · Status: Settled",
                buttons: [{ label: "CLOSE", primary: true }],
              }),
          },
        ],
      },
      {
        sub: ["ALL", "PAYMENTS"],
        icon: "arrow-up-right",
        title: "Paid L$ 99",
        right: "Sep 08",
        body: "To Aurora Dance Crew for Group Join Fee",
        actions: [
          {
            label: "VIEW RECEIPT",
            primary: true,
            pick: () =>
              actions.setDialog({
                icon: "receipt",
                kind: "ITEMIZED RECEIPT",
                title: "Paid L$ 99",
                body: "Group Join Fee paid to Aurora Dance Crew.",
                meta: "Transaction ID: TX-84851204 · Date: 2026-09-08 09:20 SLT · Amount: L$ 99 (~$0.40 USD) · Status: Settled",
                buttons: [{ label: "CLOSE", primary: true }],
              }),
          },
        ],
      },
    ],
    "Mute List": [
      {
        sub: "AVATARS",
        icon: "volume-x",
        title: "Griefing Spambot 9000",
        right: "AVATAR",
        body: "Muted text, voice & gestures · Sep 14",
        actions: [
          {
            label: "UNMUTE",
            dim: true,
            pick: () => actions.notify("Unmuted Griefing Spambot 9000"),
          },
        ],
      },
      {
        sub: "AVATARS",
        icon: "volume-x",
        title: "Rezday Confetti Bot",
        right: "AVATAR",
        body: "Muted text & particles · Sep 09",
        actions: [
          {
            label: "UNMUTE",
            dim: true,
            pick: () => actions.notify("Unmuted Rezday Confetti Bot"),
          },
        ],
      },
      {
        sub: "AVATARS",
        icon: "volume-x",
        title: "Marrow Ashdown",
        right: "AVATAR",
        body: "Muted voice only · Aug 28",
        actions: [
          {
            label: "UNMUTE",
            dim: true,
            pick: () => actions.notify("Unmuted Marrow Ashdown"),
          },
        ],
      },
      {
        sub: "OBJECTS",
        icon: "box",
        title: "Noisy Emitter Prim",
        right: "OBJECT",
        body: "Muted object sounds · Sep 11",
        actions: [
          {
            label: "UNMUTE",
            dim: true,
            pick: () => actions.notify("Unmuted Noisy Emitter Prim"),
          },
        ],
      },
      {
        sub: "OBJECTS",
        icon: "box",
        title: "Annoying Vendor Script",
        right: "OBJECT",
        body: "Muted chat spam · Sep 02",
        actions: [
          {
            label: "UNMUTE",
            dim: true,
            pick: () => actions.notify("Unmuted Annoying Vendor Script"),
          },
        ],
      },
      {
        sub: "OBJECTS",
        icon: "box",
        title: "Roadside Ad Board",
        right: "OBJECT",
        body: "Muted chat spam · Aug 30",
        actions: [
          {
            label: "UNMUTE",
            dim: true,
            pick: () => actions.notify("Unmuted Roadside Ad Board"),
          },
        ],
      },
    ],
    Friends: [
      ...(state.tabs.Friends === "ONLINE" || dismissed.friendReq
        ? []
        : [
            {
              icon: "user-plus",
              title: "Kit Sandalwood",
              right: "14:28",
              body: "“met you at the Bay City build jam”",
              accent: "sec2",
              actions: [
                {
                  label: "DECLINE",
                  dim: true,
                  pick: () => actions.dismiss("friendReq"),
                },
                {
                  label: "ACCEPT",
                  primary: true,
                  pick: () => actions.dismiss("friendReq"),
                },
              ],
            },
          ]),
      ...FRIEND_ROWS.filter(
        ([, , online]) => state.tabs.Friends !== "ONLINE" || online
      ).map(([n, m, online, rights]) => ({
        title: n,
        body: m,
        icon: online ? "circle-dot" : "circle",
        right: online ? "IM" : "",
        rights,
      })),
    ],
    Groups: [
      ...(dismissed.groupNotice
        ? []
        : [
            {
              sub: "GROUPS",
              icon: "megaphone",
              title: "Notice · Bay City Builders",
              right: "2h",
              body: "Build jam Saturday 14:00 SLT — landmark attached.",
              accent: "pri",
              actions: [
                {
                  label: "KEEP LANDMARK",
                  pick: () => actions.dismiss("groupNotice"),
                },
                {
                  label: "OPEN CHAT",
                  primary: true,
                  pick: () => {
                    actions.setTab("Chat", "GROUP");
                    actions.setChip("Bay City Builders");
                    actions.setScreen("Chat");
                  },
                },
              ],
            },
          ]),
      {
        sub: "GROUPS",
        icon: "users",
        title: "Bay City Builders",
        body: "412 members · officer · notices on",
        badge: 4,
        actions: [
          {
            label: "ROLES & ABILITIES",
            pick: () => actions.setTab("Groups", "ROLES"),
          },
        ],
      },
      {
        sub: "GROUPS",
        icon: "users",
        title: "Sansara Cartographers",
        body: "88 members · member · notices on",
      },
      {
        sub: "GROUPS",
        icon: "users",
        title: "Terraform Co-op",
        body: "1 204 members · member · muted",
        badge: 12,
      },
      {
        sub: "GROUPS",
        icon: "users",
        title: "Mono Script Guild",
        body: "56 members · member · notices off",
      },
      ...(dismissed.groupInvite
        ? []
        : [
            {
              sub: "GROUPS",
              icon: "user-plus",
              title: "Invite · Aurora Dance Crew",
              body: "Nyx Vaher invited you — no join fee.",
              accent: "sec2",
              actions: [
                {
                  label: "IGNORE",
                  dim: true,
                  pick: () => actions.dismiss("groupInvite"),
                },
                {
                  label: "JOIN",
                  primary: true,
                  pick: () => actions.dismiss("groupInvite"),
                },
              ],
            },
          ]),
      // ROLES is scoped to the group you are an officer of — the one row whose
      // abilities you can actually act on.
      { sub: "ROLES", sect: true, title: "BAY CITY BUILDERS · ROLES" },
      {
        sub: "ROLES",
        icon: "crown",
        title: "Owners",
        right: "2",
        body: "Full abilities · can assign every role, change land and eject members.",
      },
      {
        sub: "ROLES",
        icon: "shield",
        title: "Officers",
        right: "9",
        body: "Your role · send notices, invite members, deed and terraform land.",
        accent: "pri",
        actions: [
          {
            label: "SEND A NOTICE",
            primary: true,
            pick: () => actions.notify("Bay City Builders — compose notice"),
          },
        ],
      },
      {
        sub: "ROLES",
        icon: "users",
        title: "Everyone",
        right: "412",
        body: "Default role · receive notices, chat in group, rez on group land.",
      },
      {
        sub: "ROLES",
        icon: "user-round-x",
        title: "Probation",
        right: "3",
        body: "No rez, no notices · assigned by an officer after an abuse report.",
      },
      {
        sub: "ROLES",
        icon: "arrow-left",
        title: "Back to groups",
        body: "Return to the list of groups you belong to.",
        actions: [
          {
            label: "ALL GROUPS",
            primary: true,
            pick: () => actions.setTab("Groups", "GROUPS"),
          },
        ],
      },
    ],
    // IM is person-to-person traffic; SYSTEM is everything the grid itself sent.
    Notices: [
      ...(dismissed.offlineIm
        ? []
        : [
            {
              sub: "IM",
              icon: "message-square",
              title: "Offline IM · Sable Ashgrove",
              right: "yesterday",
              body: "“the texture pack is in your inventory, no rush”",
              actions: [
                {
                  label: "QUICK REPLY",
                  primary: true,
                  pick: () => {
                    actions.dismiss("offlineIm");
                    actions.setTab("Chat", "IM");
                    actions.setChip("Sable Ashgrove");
                    actions.setScreen("Chat");
                  },
                },
                {
                  label: "MARK READ",
                  pick: () => actions.dismiss("offlineIm"),
                },
              ],
            },
          ]),
      ...(dismissed.invOffer
        ? []
        : [
            {
              sub: "IM",
              icon: "package",
              title: "Inventory offer · Nyx Vaher",
              right: "2h",
              body: "Bay City Landmark Pack · folder, 6 items",
              actions: [
                {
                  label: "DECLINE",
                  dim: true,
                  pick: () => actions.dismiss("invOffer"),
                },
                {
                  label: "ACCEPT",
                  primary: true,
                  pick: () => actions.dismiss("invOffer"),
                },
              ],
            },
          ]),
      {
        sub: "IM",
        icon: "message-square",
        title: "Offline IM · Kit Sandalwood",
        right: "2d",
        body: "“ping me when you’re back, the roof needs one more pass”",
        actions: [
          {
            label: "QUICK REPLY",
            primary: true,
            pick: () => {
              actions.setTab("Chat", "IM");
              actions.setChip("Kit Sandalwood");
              actions.setScreen("Chat");
            },
          },
        ],
      },
      {
        sub: "SYSTEM",
        icon: "banknote",
        title: "Payment received",
        right: "5h",
        body: "Marlowe Quill paid you L$ 1 200 for “Roof Kit”.",
      },
      {
        sub: "SYSTEM",
        icon: "megaphone",
        title: "Group notice · Terraform Co-op",
        right: "8h",
        body: "Sim edge terraform freeze until Monday.",
      },
      {
        sub: "SYSTEM",
        icon: "alert-triangle",
        title: "Estate message · Da Boom",
        right: "1d",
        body: "Region restarted for maintenance at 03:12 SLT.",
      },
      {
        sub: "SYSTEM",
        icon: "bell-off",
        title: "Autoresponse is " + (toggles.autoresponse ? "ON" : "OFF"),
        body: "“On mobile — replies may be slow.” Sent 4 times today.",
        toggle: true,
        on: toggles.autoresponse,
        togglePick: () => actions.toggleSetting("autoresponse"),
      },
    ],
    // LANDMARK is the saved places list; HISTORY is where you have actually been.
    Teleport: [
      {
        sub: "HISTORY",
        icon: "history",
        title: "Recent · Bay City — Hollywood",
        right: "14:02",
        body: "<112, 44, 51> · adult · 18 avatars",
        actions: [
          {
            label: "TELEPORT",
            primary: true,
            pick: () => actions.setScreen("Map"),
          },
          {
            label: pinned.hollywood ? "PINNED" : "PIN",
            primary: pinned.hollywood,
            pick: () => actions.pin("hollywood"),
          },
        ],
      },
      {
        sub: "HISTORY",
        icon: "history",
        title: "Recent · Sansara Ridge",
        right: "yesterday",
        body: "<64, 200, 88> · general",
      },
      {
        sub: "HISTORY",
        icon: "history",
        title: "Recent · Ahern Welcome Area",
        right: "2d",
        body: "<128, 128, 24> · moderate · 6 avatars",
      },
      {
        sub: "HISTORY",
        icon: "eraser",
        title: "Clear teleport history",
        body: "Removes the 5 recent destinations from this device.",
        actions: [
          {
            label: "CLEAR HISTORY",
            dim: true,
            pick: () => actions.notify("Teleport history cleared"),
          },
        ],
      },
      {
        sub: "LANDMARK",
        icon: "star",
        title: "Home",
        body: "Da Boom <128, 128, 26>",
      },
      {
        sub: "LANDMARK",
        icon: "star",
        title: "The Roof Build",
        body: "Bay City — Hollywood <112, 44, 51>",
      },
      {
        sub: "LANDMARK",
        icon: "star",
        title: "Ahern Welcome Area",
        body: "Ahern <128, 128, 24>",
      },
      {
        sub: "LANDMARK",
        icon: "star",
        title: "Sansara Ridge overlook",
        body: "Sansara Ridge <64, 200, 88>",
      },
      {
        sub: "LANDMARK",
        icon: "map-pin",
        title: "Paste a SLURL",
        body: "secondlife:// … · or scan a QR from desktop",
      },
    ],
    // Preferences, grouped the way a viewer's Preferences window is: a `sect` row
    // opens each group, so the list reads as sections rather than 30 loose rows.
    Settings: [
      { sect: true, title: "SESSION" },
      {
        icon: "user",
        title: "Session",
        right:
          state.loginMode === "offline"
            ? "offline"
            : "grid · " +
              ((actions.allGrids().find((g) => g.key === state.loginGrid) || {})
                .label || state.loginGrid),
        body:
          "Ruth Resident · Da Boom · agent 22c4a5de-11 · sim link " +
          (state.reconnecting
            ? "reconnecting…"
            : "LIVE · rx 18 204 / tx 6 118"),
      },
      {
        icon: "plug-zap",
        title: "Reconnect to grid",
        body: "Manually re-open the sim circuit without a full re-login.",
        actions: [
          {
            label: state.reconnecting ? "RECONNECTING…" : "RECONNECT",
            primary: !state.reconnecting,
            pick: state.reconnecting ? () => {} : () => actions.reconnect(),
          },
        ],
      },
      {
        icon: "log-out",
        title: "Disconnect",
        body: "Ends this session and returns to the login screen.",
        accent: "err",
        actions: [
          {
            label: "DISCONNECT",
            dim: true,
            pick: () => actions.setScreen("Login"),
          },
        ],
      },

      { sect: true, title: "APPEARANCE" },
      {
        icon: "palette",
        title: "Layout pack",
        right: layoutName,
        body: "13 layout packs: geometry, nav model, type and density. Colour is a separate pack.",
        actions: [{ label: "PREVIEW ALL", pick: () => actions.cycleLayout() }],
      },
      {
        icon: "layout",
        title: "Nav layout",
        body: "Tabs, rail, tiles, sweep console or desktop floaters — set by the pack.",
        select: true,
        options: PRIMARY_LAYOUT_KEYS.map((k) => ({
          label: LAYOUTS[k].name,
          value: k,
        })),
        value: state.layout,
        onChange: (v) => actions.setLayout(v),
      },
      {
        icon: "droplets",
        title: "Colour pack",
        right: paletteName,
        body: "37 Ktheme palettes grouped by family; any pack drops into any layout (296 combinations).",
        actions: [
          { label: "BROWSE PACKS", pick: () => actions.cyclePalette() },
          { label: "SYSTEM MATCH", pick: () => actions.setPalette("ink") },
        ],
      },
      {
        icon: "droplet",
        title: "Colour palette",
        body: "Pick a palette directly instead of cycling through them.",
        select: true,
        options: Object.keys(PALETTES).map((k) => ({
          label: PALETTES[k].name,
          value: k,
        })),
        value: state.palette,
        onChange: (v) => actions.setPalette(v),
      },
      {
        icon: "type",
        title: "Large type & high contrast",
        body: "Scales body to 18px, forces AA contrast, disables shimmer",
        toggle: true,
        on: toggles.largeType,
        togglePick: () => actions.toggleSetting("largeType"),
      },
      {
        icon: "rows-3",
        title: "Compact density",
        body: dense ? "ON · Lumiya-style dense rows" : "OFF · comfortable rows",
        toggle: true,
        on: dense,
        togglePick: () => actions.setDense(!dense),
        actions: [
          {
            label: dense ? "SWITCH TO COMFORTABLE" : "SWITCH TO COMPACT",
            primary: true,
            pick: () => actions.setDense(!dense),
          },
        ],
      },

      { sect: true, title: "GRAPHICS & PERFORMANCE" },
      {
        icon: "activity",
        title: "Telemetry verbosity",
        right:
          (prefs.telemetryVerbosity || "simple") === "advanced"
            ? "Advanced"
            : "Simple",
        body: "Choose plain-language labels or raw protocol telemetry for HUD overlays.",
        select: true,
        options: [
          { label: "Simple (Friendly)", value: "simple" },
          { label: "Advanced (Technical)", value: "advanced" },
        ],
        value: prefs.telemetryVerbosity || "simple",
        onChange: (v) =>
          actions.setTelemetryVerbosity
            ? actions.setTelemetryVerbosity(v)
            : actions.setPref("telemetryVerbosity", v),
      },
      {
        icon: toggles.telemetryPaused ? "play" : "pause",
        title: "Pause live telemetry",
        body: toggles.telemetryPaused
          ? "Paused · status bars and diagnostics stay static until resumed."
          : "Live · status bars and diagnostics update automatically.",
        toggle: true,
        on: Boolean(toggles.telemetryPaused),
        togglePick: () =>
          actions.toggleTelemetryPaused
            ? actions.toggleTelemetryPaused()
            : actions.toggleSetting("telemetryPaused"),
      },
      {
        icon: "eye",
        title: "Draw distance",
        right: prefs.draw,
        body: "How far objects and avatars stream in. Past 128 m mobile data and battery both suffer.",
        select: true,
        options: opts(["64 m", "96 m", "128 m", "192 m", "256 m"]),
        value: prefs.draw,
        onChange: (v) => actions.setPref("draw", v),
      },
      {
        icon: "gauge",
        title: "Graphics quality",
        right: prefs.quality,
        body: "Preset for LOD factor, particle count, reflections and terrain detail.",
        select: true,
        options: opts(["Low", "Balanced", "High", "Ultra"]),
        value: prefs.quality,
        onChange: (v) => actions.setPref("quality", v),
      },
      {
        icon: "activity",
        title: "Frame rate cap",
        right: prefs.fps,
        body: "Capping below the panel refresh is the single biggest battery win on mobile.",
        select: true,
        options: opts(["30 fps", "45 fps", "60 fps", "Uncapped"]),
        value: prefs.fps,
        onChange: (v) => actions.setPref("fps", v),
      },
      {
        icon: "user-round-x",
        title: "Avatar complexity limit",
        right: prefs.complexity,
        body: "Avatars heavier than this render as a coloured silhouette (jellydoll).",
        select: true,
        options: opts(["20 000", "40 000", "80 000", "160 000", "No limit"]),
        value: prefs.complexity,
        onChange: (v) => actions.setPref("complexity", v),
      },
      {
        icon: "sun",
        title: "Shadows & advanced lighting",
        body: "Off by default on mobile — roughly a third of the frame budget on a phone GPU.",
        toggle: true,
        on: toggles.shadows,
        togglePick: () => actions.toggleSetting("shadows"),
      },
      {
        icon: "battery-charging",
        title: "Battery saver",
        body: "Drops to 30 fps, stops object streaming and pauses the scene when backgrounded.",
        toggle: true,
        on: toggles.battery,
        togglePick: () => actions.toggleSetting("battery"),
      },

      { sect: true, title: "SOUND & VOICE" },
      {
        icon: "volume-2",
        title: "Master volume",
        right: prefs.volume,
        body: "Ambient, gestures, object sounds and UI feedback.",
        select: true,
        options: opts(["Muted", "25%", "50%", "70%", "100%"]),
        value: prefs.volume,
        onChange: (v) => actions.setPref("volume", v),
      },
      {
        icon: "mic",
        title: "Voice indicator",
        body: "Show speaking rings in radar and chat (listen-only on mobile)",
        toggle: true,
        on: toggles.voice,
        togglePick: () => actions.toggleSetting("voice"),
      },
      {
        icon: "radio",
        title: "Autoplay parcel media",
        body: "Start a parcel's audio stream and shared media without asking first.",
        toggle: true,
        on: toggles.mediaAuto,
        togglePick: () => actions.toggleSetting("mediaAuto"),
      },

      { sect: true, title: "CHAT & IM" },
      {
        icon: "keyboard",
        title: "Chat channel commands",
        body: "/1 gestures, /me, /shout mapped to compose-bar shortcuts",
        toggle: true,
        on: toggles.chatCmds,
        togglePick: () => actions.toggleSetting("chatCmds"),
      },
      {
        icon: "clock",
        title: "Timestamps in local chat",
        body: "Prefix every line with its sim time, the way the desktop viewer does.",
        toggle: true,
        on: toggles.timestamps,
        togglePick: () => actions.toggleSetting("timestamps"),
      },
      {
        icon: "save",
        title: "Keep IM logs on device",
        body: "Conversations are stored locally and never uploaded. Counts against the cache budget.",
        toggle: true,
        on: toggles.imLogs,
        togglePick: () => actions.toggleSetting("imLogs"),
      },
      {
        icon: "languages",
        title: "Translate incoming chat",
        right: prefs.translate,
        body: "Machine translation of local chat and IMs into your language.",
        select: true,
        options: opts([
          "Off",
          "English",
          "Deutsch",
          "Français",
          "日本語",
          "Português",
        ]),
        value: prefs.translate,
        onChange: (v) => actions.setPref("translate", v),
      },
      {
        icon: "pencil-line",
        title: "Send typing indicator",
        body: "Let the other side see that you are composing a reply.",
        toggle: true,
        on: toggles.typingSent,
        togglePick: () => actions.toggleSetting("typingSent"),
      },
      {
        icon: "bell-off",
        title: "Autoresponse while away / busy",
        body: "Sends a protocol dialog-20 BUSY_AUTO_RESPONSE with a 10-minute per-sender cooldown.",
        toggle: true,
        on: toggles.autoresponse,
        togglePick: () => actions.toggleSetting("autoresponse"),
      },
      {
        icon: "clock",
        title: "Auto-away on background",
        body: "Switch to Away when backgrounded and restore Online on return; manual Away/Busy stays sticky.",
        toggle: true,
        on: toggles.autoAwayOnBackground,
        togglePick: () => actions.toggleSetting("autoAwayOnBackground"),
      },
      {
        icon: "message-circle",
        title: "Online autoresponse",
        body: "Reply automatically to incoming 1:1 IMs even while Online.",
        toggle: true,
        on: toggles.onlineAutoresponse,
        togglePick: () => actions.toggleSetting("onlineAutoresponse"),
      },
      {
        icon: "users",
        title: "Non-friend autoresponse",
        body: "Reply automatically when the sender is not on your friends list.",
        toggle: true,
        on: toggles.nonFriendAutoresponse,
        togglePick: () => actions.toggleSetting("nonFriendAutoresponse"),
      },
      {
        icon: "shield",
        title: "Muted resident autoresponse",
        body: "Notify muted residents via dialog-20 autoresponse while keeping their messages suppressed.",
        toggle: true,
        on: toggles.mutedAutoresponse,
        togglePick: () => actions.toggleSetting("mutedAutoresponse"),
      },
      {
        icon: "bell-off",
        title: "Group chat snooze duration",
        right: prefs.groupSnoozeDuration,
        body: "Suppress unread badges and alerts for noisy groups while preserving chat history.",
        select: true,
        options: opts(["15 min", "30 min", "1 hr", "8 hr", "Until turned off"]),
        value: prefs.groupSnoozeDuration,
        onChange: (v) => actions.setPref("groupSnoozeDuration", v),
      },

      { sect: true, title: "NOTIFICATIONS" },
      {
        icon: "bell",
        title: "Push notifications",
        body: "IMs, group notices, teleport offers · quick reply from the shade",
        toggle: true,
        on: toggles.push,
        togglePick: () => actions.toggleSetting("push"),
      },
      {
        icon: "layout-dashboard",
        title: "Widgets",
        body: "Unread IMs, nearby count, L$ balance — lock-screen glance",
      },

      { sect: true, title: "PRIVACY & SAFETY" },
      {
        icon: "shield",
        title: "Mute & block list",
        right: "6",
        body: "3 residents · 3 objects",
        actions: [
          {
            label: "OPEN MUTE LIST",
            primary: true,
            pick: () => actions.setScreen("Mute List"),
          },
        ],
      },
      // The Permissions dialog tells the resident grants "can be revoked from
      // Settings › Scripted objects" — until now there was no such row to go to.
      {
        icon: "shield-alert",
        title: "Scripted object permissions",
        right: "4 granted",
        body: "Animate, attach and take-controls grants held by HUDs and objects you have touched.",
        actions: [
          {
            label: "REVIEW GRANTS",
            pick: () => actions.setDialog("Permissions"),
          },
          {
            label: "REVOKE ALL",
            dim: true,
            pick: () =>
              actions.notify("All scripted-object permissions revoked"),
          },
        ],
      },
      {
        icon: "eye-off",
        title: "Show me as online",
        body: "When off, friends see you offline and your map position is hidden.",
        toggle: true,
        on: toggles.showOnline,
        togglePick: () => actions.toggleSetting("showOnline"),
      },
      {
        icon: "lock",
        title: "RestrainedLove (RLV)",
        body: "Enable RLV script commands for viewer control & interactions",
        toggle: true,
        on: toggles.rlv,
        togglePick: () => actions.toggleSetting("rlv"),
      },
      {
        icon: "badge-alert",
        title: "Maturity rating",
        right: prefs.maturity,
        body: "Which regions and search results this account is allowed to reach.",
        select: true,
        options: opts(["General", "Moderate", "Adult"]),
        value: prefs.maturity,
        onChange: (v) => actions.setPref("maturity", v),
      },

      { sect: true, title: "NETWORK & STORAGE" },
      {
        icon: "gauge",
        title: "Bandwidth limit",
        right: prefs.bandwidth,
        body: "Ceiling for asset streaming. Lower it on a metered connection.",
        select: true,
        options: opts(["500 kbps", "1 500 kbps", "3 000 kbps", "Unlimited"]),
        value: prefs.bandwidth,
        onChange: (v) => actions.setPref("bandwidth", v),
      },
      {
        icon: "hard-drive",
        title: "Cache & storage",
        right: used + " / " + prefs.cacheLimit + " MB",
        body:
          "Texture, mesh, sound and inventory caches · " +
          prefs.cacheLoc.toLowerCase() +
          ".",
        meter: used / prefs.cacheLimit,
        actions: [
          {
            label: "OPEN CACHE MANAGER",
            primary: true,
            pick: () => actions.setScreen("Cache"),
          },
        ],
      },
      {
        icon: "activity",
        title: "Connection diagnostics",
        body: "Latency, DNS, TLS handshake and sim circuit counters.",
        actions: [
          { label: "RUN PROBE", pick: () => actions.setScreen("Diagnostics") },
        ],
      },

      { sect: true, title: "ABOUT" },
      {
        icon: "info",
        title: "Linkpoint Mobile",
        right: "2.0",
        body:
          "build 2026.09.21 · " +
          ((actions.allGrids().find((g) => g.key === state.loginGrid) || {})
            .host || "offline") +
          " · open source, AGPL-3.0",
        actions: [
          {
            label: "RELEASE NOTES",
            pick: () => actions.notify("Release notes — 2.0 (2026.09.21)"),
          },
          {
            label: "REPORT A BUG",
            pick: () => actions.notify("Bug report — opening issue tracker"),
          },
        ],
      },
    ],
    // Cache was one row on Settings with a single CLEAR CACHE button and no way to
    // see what was actually using the space. It is its own screen now.
    Cache: [
      {
        icon: "hard-drive",
        title: "Disk cache",
        right: used + " / " + prefs.cacheLimit + " MB",
        body:
          free +
          " MB free before the oldest assets start being evicted. Clearing a cache is safe — anything still in use is refetched from the sim.",
        meter: used / prefs.cacheLimit,
        actions: [
          {
            label: "CLEAR ALL",
            dim: true,
            pick: () => actions.clearAllCache(),
          },
          {
            label: "REFRESH",
            pick: () =>
              actions.notify("Cache recalculated — " + used + " MB in use"),
          },
        ],
      },
      { sect: true, title: "BY ASSET TYPE" },
      ...cacheRows(state.cacheCleared).map((r) => ({
        icon: r.icon,
        title: r.name,
        right: r.mb + " MB",
        body: r.mb === 0 ? "empty · refills as assets are requested" : r.note,
        meter: r.mb / (prefs.cacheLimit || 1),
        actions:
          r.mb === 0
            ? null
            : [
                {
                  label: "CLEAR",
                  dim: true,
                  pick: () => actions.clearCache(r.key, r.name),
                },
              ],
      })),
      { sect: true, title: "POLICY" },
      {
        icon: "database",
        title: "Cache size limit",
        right: prefs.cacheLimit + " MB",
        body: "A bigger cache means fewer refetches and a longer first-visit wait after you clear it.",
        select: true,
        options: [128, 256, 512, 1024, 2048].map((v) => ({
          label: v + " MB",
          value: v,
        })),
        value: prefs.cacheLimit,
        onChange: (v) => actions.setPref("cacheLimit", Number(v)),
      },
      {
        icon: "folder-open",
        title: "Cache location",
        right: prefs.cacheLoc,
        body: "Moving the cache copies it and clears the old location.",
        select: true,
        options: opts(["Internal storage", "SD card", "App sandbox"]),
        value: prefs.cacheLoc,
        onChange: (v) => actions.setPref("cacheLoc", v),
      },
      {
        icon: "trash-2",
        title: "Clear cache on exit",
        body: "Frees the space every time you log out, at the cost of a cold start next session.",
        toggle: true,
        on: toggles.cacheOnExit,
        togglePick: () => actions.toggleSetting("cacheOnExit"),
      },
      {
        icon: "refresh-cw",
        title: "Rebuild inventory skeleton",
        body: "Refetch all 1 284 items and 42 folders from the grid. Use this when inventory looks wrong.",
        actions: [
          {
            label: "REBUILD NOW",
            pick: () =>
              actions.notify("Inventory skeleton rebuilding — 1 284 items"),
          },
        ],
      },
    ],
    // AGNI and ADITI are two different grids, so the probe reports two different
    // sets of numbers — the tabs used to be highlight-only.
    Diagnostics: [
      {
        sub: "AGNI",
        title: "LATENCY",
        big: "84",
        body: "> excellent · agni · round trip",
        tone: "ok",
      },
      {
        sub: "AGNI",
        title: "DNS",
        right: "12 ms",
        body: "OK · login.agni.lindenlab.com",
        accent: "ok",
      },
      {
        sub: "AGNI",
        title: "TCP / TLS",
        right: "38 ms",
        body: "OK · handshake reachable",
        accent: "ok",
      },
      {
        sub: "AGNI",
        title: "SIM CIRCUIT",
        right: "live",
        body: "rx 18 204 / tx 6 118 packets · 0.2% loss",
      },
      {
        sub: "AGNI",
        title: "ENDPOINT",
        body: "viewer Linkpoint Mobile 2.0 · server_time 2026-09-10T14:32:07Z",
      },
      {
        sub: "AGNI",
        title: "CAPS",
        body: "display names OK · event queue OK · avatar picker OK · inventory skeleton OK",
      },
      {
        sub: "ADITI",
        title: "LATENCY",
        big: "212",
        body: "> fair · aditi · round trip",
        tone: "sec2",
      },
      {
        sub: "ADITI",
        title: "DNS",
        right: "34 ms",
        body: "OK · login.aditi.lindenlab.com",
        accent: "ok",
      },
      {
        sub: "ADITI",
        title: "TCP / TLS",
        right: "96 ms",
        body: "OK · handshake reachable · beta certificate",
        accent: "ok",
      },
      {
        sub: "ADITI",
        title: "SIM CIRCUIT",
        right: "idle",
        body: "no agent on this grid · last session 2026-08-30",
      },
      {
        sub: "ADITI",
        title: "ENDPOINT",
        body: "viewer Linkpoint Mobile 2.0 · server_time 2026-09-10T14:32:11Z · beta channel",
      },
      {
        sub: "ADITI",
        title: "CAPS",
        body: "display names OK · event queue OK · avatar picker DEGRADED · inventory skeleton OK",
        accent: "sec2",
      },
    ],
  };
}

export const DIRECTORY_PLACES = [
  {
    id: "place-da-boom-loft",
    name: "Da Boom Sky Loft & Sandbox",
    region: "Da Boom",
    coords: "<128, 128, 26>",
    category: "Education",
    maturity: "PG",
    dwell: 1420,
    forSale: false,
    price: 0,
    area: 4096,
    owner: "Nyx Vaher",
    description:
      "Historic mainland welcome plaza, open scripting tables, and public mesh build sandbox.",
  },
  {
    id: "place-bay-city-boardwalk",
    name: "Bay City — Hollywood Boardwalk",
    region: "Bay City — Hollywood",
    coords: "<112, 44, 51>",
    category: "Hangout",
    maturity: "Moderate",
    dwell: 2890,
    forSale: false,
    price: 0,
    area: 8192,
    owner: "Bay City Builders",
    description:
      "Coastal tramway, retro neon arcade, and waterfront jazz terrace open 24/7.",
  },
  {
    id: "place-aqua-coral-club",
    name: "Aqua Marina Coral Reef Club",
    region: "Aqua Marina",
    coords: "<200, 210, 15>",
    category: "Music",
    maturity: "Moderate",
    dwell: 1960,
    forSale: false,
    price: 0,
    area: 6144,
    owner: "Sable Ashgrove",
    description:
      "Submerged bioluminescent dance floor featuring nightly synthwave and deep house DJs.",
  },
  {
    id: "place-ahern-gallery",
    name: "Ahern Modern Sculpture Pavilion",
    region: "Ahern",
    coords: "<96, 148, 28>",
    category: "Arts & Culture",
    maturity: "PG",
    dwell: 875,
    forSale: false,
    price: 0,
    area: 2048,
    owner: "Kit Sandalwood",
    description:
      "Rotating exhibitions of procedural PBR installations and community photography.",
  },
  {
    id: "place-crimson-velvet-lounge",
    name: "Velvet Horizon Afterhours",
    region: "Zindra — Kama City",
    coords: "<184, 72, 34>",
    category: "Hangout",
    maturity: "Adult",
    dwell: 2340,
    forSale: false,
    price: 0,
    area: 4096,
    owner: "Vexen Calder",
    description:
      "Late-night rooftop lounge with live jazz vocals, private booths, and skyline views.",
  },
  {
    id: "place-sansara-market",
    name: "Sansara Mesh & Avatar Market",
    region: "Sansara Ridge",
    coords: "<64, 180, 42>",
    category: "Shopping",
    maturity: "PG",
    dwell: 1640,
    forSale: true,
    price: 12500,
    area: 4096,
    owner: "Talia Rook",
    description:
      "Curated indie creators offering rigged apparel, hair, and low-LI home furnishings.",
  },
  {
    id: "place-solstice-botanical",
    name: "Solstice Botanical Conservatory",
    region: "Bellisseria — Solstice",
    coords: "<142, 168, 24>",
    category: "Nature",
    maturity: "PG",
    dwell: 1120,
    forSale: false,
    price: 0,
    area: 8192,
    owner: "Maren Lind",
    description:
      "Glasshouse trails, koi ponds, and quiet photography nooks across four seasons.",
  },
];

export const DIRECTORY_EVENTS = [
  {
    id: "evt-synth-rooftop",
    name: "Synthwave Rooftop Live Set",
    creator: "DJ Nova",
    category: "Live Music",
    maturity: "Moderate",
    date: "Today 18:00 SLT",
    sortOrder: 1,
    duration: 120,
    cover: 0,
    region: "Bay City — Hollywood",
    coords: "<112, 44, 51>",
    description:
      "Two hours of live hardware synthwave with custom reactive stage lighting.",
  },
  {
    id: "evt-pbr-workshop",
    name: "glTF & PBR Materials Workshop",
    creator: "Nyx Vaher",
    category: "Education",
    maturity: "PG",
    date: "Today 19:30 SLT",
    sortOrder: 2,
    duration: 90,
    cover: 0,
    region: "Da Boom",
    coords: "<128, 128, 26>",
    description:
      "Hands-on walkthrough of authoring metallic-roughness PBR textures for low-LI builds.",
  },
  {
    id: "evt-coral-afterdark",
    name: "Deep Reef Electronic Night",
    creator: "Sable Ashgrove",
    category: "Nightlife",
    maturity: "Moderate",
    date: "Today 21:00 SLT",
    sortOrder: 3,
    duration: 180,
    cover: 50,
    region: "Aqua Marina",
    coords: "<200, 210, 15>",
    description:
      "Underwater dance floor with guest DJs, particle shows, and L$500 best-in-neon contest.",
  },
  {
    id: "evt-sculpture-opening",
    name: "Winter Light Exhibition Opening",
    creator: "Kit Sandalwood",
    category: "Arts & Culture",
    maturity: "PG",
    date: "Tomorrow 14:00 SLT",
    sortOrder: 4,
    duration: 60,
    cover: 0,
    region: "Ahern",
    coords: "<96, 148, 28>",
    description:
      "Guided gallery tour with participating sculptors and complimentary commemorative catalog.",
  },
  {
    id: "evt-velvet-cabaret",
    name: "Midnight Velvet Acoustic Cabaret",
    creator: "Vexen Calder",
    category: "Nightlife",
    maturity: "Adult",
    date: "Tomorrow 22:00 SLT",
    sortOrder: 5,
    duration: 120,
    cover: 100,
    region: "Zindra — Kama City",
    coords: "<184, 72, 34>",
    description:
      "Intimate late-night acoustic vocals and lounge ambience for verified adult residents.",
  },
  {
    id: "evt-opensim-townhall",
    name: "Cross-Grid Creators Roundtable",
    creator: "Talia Rook",
    category: "Discussion",
    maturity: "PG",
    date: "Sat 16:00 SLT",
    sortOrder: 6,
    duration: 90,
    cover: 0,
    region: "Da Boom",
    coords: "<128, 128, 26>",
    description:
      "Open Q&A covering SL/OpenSim mesh portability, scripting limits, and viewer performance.",
  },
];

export const DIRECTORY_GROUPS = [
  {
    id: "grp-bay-city-builders",
    name: "Bay City Builders",
    members: 1284,
    maturity: "PG",
    category: "Builders",
    openEnrollment: true,
    fee: 0,
    founder: "Nyx Vaher",
    charter:
      "Collaborative mainland urbanists designing trams, canals, and walkable Bay City parcels.",
  },
  {
    id: "grp-ruthless-roofers",
    name: "Ruthless Roofers",
    members: 642,
    maturity: "Moderate",
    category: "Builders",
    openEnrollment: true,
    fee: 0,
    founder: "Kit Sandalwood",
    charter:
      "High-altitude skybox engineers, architectural kitbashers, and weekly build-jam hosts.",
  },
  {
    id: "grp-neon-sound-collective",
    name: "Neon Sound Collective",
    members: 2190,
    maturity: "Moderate",
    category: "Music",
    openEnrollment: true,
    fee: 25,
    founder: "DJ Nova",
    charter:
      "Live musicians, stream DJs, and venue hosts sharing set schedules across the grid.",
  },
  {
    id: "grp-mesh-fashion-guild",
    name: "Grid Mesh Fashion Guild",
    members: 3410,
    maturity: "PG",
    category: "Shopping",
    openEnrollment: true,
    fee: 0,
    founder: "Talia Rook",
    charter:
      "Early-access group gifts, seasonal shopping hunts, and creator release notices.",
  },
  {
    id: "grp-velvet-afterhours",
    name: "Velvet Horizon VIP",
    members: 915,
    maturity: "Adult",
    category: "Social",
    openEnrollment: true,
    fee: 100,
    founder: "Vexen Calder",
    charter:
      "VIP lounge access, private concert invites, and adult-rated social events in Kama City.",
  },
  {
    id: "grp-solstice-explorers",
    name: "Solstice Explorers & Photographers",
    members: 1530,
    maturity: "PG",
    category: "Social",
    openEnrollment: true,
    fee: 0,
    founder: "Maren Lind",
    charter:
      "Daily scenic landmark hops, windlight presets, and collaborative photo challenges.",
  },
];

export const DIRECTORY_LAND_SALES = [
  {
    id: "land-bay-city-canal",
    name: "Bay City Canalfront Corner",
    region: "Bay City — Hollywood",
    coords: "<48, 210, 24>",
    landType: "Mainland",
    maturity: "Moderate",
    price: 4500,
    area: 1024,
    pricePerSqm: 4.4,
    owner: "Bay City Realty",
    description:
      "Protected Linden canal frontage with direct boat access and flat roadside grade.",
  },
  {
    id: "land-da-boom-meadow",
    name: "Da Boom Historic Roadside Plot",
    region: "Da Boom",
    coords: "<212, 88, 26>",
    landType: "Mainland",
    maturity: "PG",
    price: 2800,
    area: 512,
    pricePerSqm: 5.5,
    owner: "Nyx Vaher",
    description:
      "Quiet PG parcel steps from the original welcome hub; ideal for a studio or shop.",
  },
  {
    id: "land-aqua-homestead",
    name: "Aqua Marina Sunset Cove",
    region: "Aqua Marina",
    coords: "<32, 40, 22>",
    landType: "Estate",
    maturity: "Moderate",
    price: 8900,
    area: 4096,
    pricePerSqm: 2.2,
    owner: "Coral Estates",
    description:
      "Private estate corner with full terraforming rights, 1,250 LI allowance, and ocean views.",
  },
  {
    id: "land-sansara-auction",
    name: "Sansara Alpine Overlook (Auction #4412)",
    region: "Sansara Ridge",
    coords: "<190, 176, 62>",
    landType: "Auction",
    maturity: "PG",
    price: 3200,
    area: 2048,
    pricePerSqm: 1.6,
    owner: "Governor Linden",
    description:
      "Linden Lab mainland auction parcel perched above the snowy alpine ridge.",
  },
  {
    id: "land-zindra-commercial",
    name: "Kama City High-Traffic Strip",
    region: "Zindra — Kama City",
    coords: "<128, 196, 30>",
    landType: "Mainland",
    maturity: "Adult",
    price: 14500,
    area: 4096,
    pricePerSqm: 3.5,
    owner: "Zindra Properties",
    description:
      "Prime adult commercial frontage directly across from the Kama City transit plaza.",
  },
  {
    id: "land-solstice-beach",
    name: "Solstice Quiet Beachfront",
    region: "Bellisseria — Solstice",
    coords: "<224, 34, 21>",
    landType: "Estate",
    maturity: "PG",
    price: 5200,
    area: 2048,
    pricePerSqm: 2.5,
    owner: "Solstice Trust",
    description:
      "Low-lag residential beachfront parcel with sandy shoreline and sunset exposure.",
  },
];

export const DIRECTORY_CLASSIFIEDS = [
  {
    id: "cls-cyberpunk-outfitters",
    name: "Cyberpunk Mesh Outfitters — 40% Weekend Sale",
    creator: "Talia Rook",
    category: "Shopping",
    maturity: "PG",
    priceForListing: 500,
    region: "Sansara Ridge",
    coords: "<64, 180, 42>",
    expires: "2027-02-14",
    description:
      "Rigged jackets, cybernetic visors, and PBR boots fitted for major mesh bodies.",
  },
  {
    id: "cls-bay-city-rentals",
    name: "Bay City Waterfront Skyboxes & Lofts",
    creator: "Bay City Builders",
    category: "Land Rental",
    maturity: "Moderate",
    priceForListing: 350,
    region: "Bay City — Hollywood",
    coords: "<112, 44, 51>",
    expires: "2027-01-28",
    description:
      "Turnkey furnished lofts starting at L$250/week with generous prims and media control.",
  },
  {
    id: "cls-lsl-scripting",
    name: "Custom LSL & Experience Scripting Studio",
    creator: "Nyx Vaher",
    category: "Services",
    maturity: "PG",
    priceForListing: 250,
    region: "Da Boom",
    coords: "<128, 128, 26>",
    expires: "2027-03-01",
    description:
      "Bespoke HUDs, vehicle physics, vendor networks, and lag-free region automation.",
  },
  {
    id: "cls-dj-hiring",
    name: "Aqua Marina Club — Hiring Live DJs & Hosts",
    creator: "Sable Ashgrove",
    category: "Employment",
    maturity: "Moderate",
    priceForListing: 400,
    region: "Aqua Marina",
    coords: "<200, 210, 15>",
    expires: "2027-01-20",
    description:
      "Keep 100% of tips plus weekly featured-set bonuses. Electronic, synthwave, and house.",
  },
  {
    id: "cls-velvet-lounge",
    name: "Velvet Horizon — Adult Jazz & Private Suites",
    creator: "Vexen Calder",
    category: "Hangout",
    maturity: "Adult",
    priceForListing: 600,
    region: "Zindra — Kama City",
    coords: "<184, 72, 34>",
    expires: "2027-02-05",
    description:
      "Upscale adult jazz club with live vocalists nightly and private sky-suite rentals.",
  },
  {
    id: "cls-photo-portraits",
    name: "Solstice Editorial Avatar Photography",
    creator: "Maren Lind",
    category: "Services",
    maturity: "PG",
    priceForListing: 150,
    region: "Bellisseria — Solstice",
    coords: "<142, 168, 24>",
    expires: "2027-02-22",
    description:
      "High-resolution profile portraits, couple shoots, and brand lookbooks delivered in 48h.",
  },
];

