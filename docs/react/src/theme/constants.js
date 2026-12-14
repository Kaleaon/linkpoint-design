// Ported verbatim from index.html's <script> block: device list,
// the desktop floater/window model, the menu bar, screen order, custom dock
// buttons, per-screen sub-segments, the movement pad, worn HUDs, world-view
// targets and the loading/empty/error copy bank.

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

export const SCREENS = [
  "Chat",
  "Friends",
  "Radar",
  "Map",
  "3D View",
  "Inventory",
  "Profile",
  "Groups",
  "Notices",
  "Teleport",
  "Outfits",
  "Objects",
  "Parcel",
  "Transactions",
  "Mute List",
  "Settings",
  "Cache",
  "Diagnostics",
  "Offline Grid",
  "Grid Console",
  "Login",
  "Search",
];
// Grid picker for Login: Second Life's own two (Agni/Aditi) plus a few
// well-known OpenSim grids, so the login screen isn't LL-only.
// termsUrl (D245, A3/M3 — Android 41e8d244): where the grid's Terms of
// Service can be read; Agni/Aditi publish Linden Lab's SL terms, OSgrid /
// Kitely publish none here, so the login falls back to the "read them on
// the grid's website" line. Custom grids carry no termsUrl.
export const GRIDS = [
  {
    key: "agni",
    label: "Agni (Main)",
    host: "login.agni.lindenlab.com",
    termsUrl: "https://lindenlab.com/legal/second-life-terms-and-conditions",
  },
  {
    key: "aditi",
    label: "Aditi (Beta)",
    host: "login.aditi.lindenlab.com",
    termsUrl: "https://lindenlab.com/legal/second-life-terms-and-conditions",
  },
  { key: "osgrid", label: "OSgrid", host: "login.osgrid.org" },
  { key: "kitely", label: "Kitely", host: "login.kitely.com" },
];

// The viewer version the mockup stands for (D245, A3/C4 — Android
// 41e8d244): the app substitutes its real CI-stamped build version at
// runtime (Android: BuildConfig.VERSION_NAME). Verified live against the
// Linkpoint-Android latest release, 2026-12-05: v2.0.0.96.
export const VIEWER_VERSION = "2.0.0.96";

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
  ],
  Profile: [
    ["2ND LIFE", "· 01"],
    ["PICKS", "· 02"],
  ],
  Groups: [
    ["GROUPS", "· 01"],
    ["ROLES", "· 02"],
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
  ],
  Objects: [
    ["NEARBY", "· 01"],
    ["INSPECT", "· 02"],
  ],
  Parcel: [
    ["GENERAL", "· 01"],
    ["MEDIA", "· 02"],
  ],
  Transactions: [
    ["ALL", "· 01"],
    ["PAYMENTS", "· 02"],
  ],
  "Mute List": [
    ["AVATARS", "· 01"],
    ["OBJECTS", "· 02"],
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
    ["FRIENDS", "· 01"],
    ["NEARBY", "· 02"],
    ["SEARCH", "· 03"],
  ],
};

// D239 (F1 piece 3b): drill-down sub-view parents for Back rule 2 (§4.6).
// Only Objects INSPECT is a drill-down — entered from a NEARBY row action
// and returned by the "Back to nearby" card. Every other segment strip is
// peer navigation (D237): switching segments moves sideways, not down, so
// Back there pops the screen stack (rule 3) instead. Mirrors the
// SUBVIEW_PARENT table in docs/index.html.
export const SUBVIEW_PARENT = { Objects: { INSPECT: "NEARBY" } };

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
// A card tagged `sub` belongs to those sub-views only; an untagged card shows
// under all of them. Section headings carry the tag too, so a heading never
// outlives the rows beneath it.
export const inSub = (c, curSub) =>
  !c.sub || (Array.isArray(c.sub) ? c.sub.includes(curSub) : c.sub === curSub);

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
// D658 (mirror 583 / Android 764e98e0): global HUD overlay scale +
// edge padding — same contract as vanilla. Scale clamps 0.50-1.75;
// presets none/compact/comfortable/safe_inset, hand-set padding reads
// Custom; safe_inset is the platform inset in the app (28px mockup
// stand-in, applied once, never stacked). hudSeat is the one seat
// calculation fit and pick share: edge HUDs move inward by the padding
// delta but never centre-cross the scene; centre HUDs recentre on
// (bottom-top)/2 so they grow symmetrically.
export const HUD_PAD_PRESETS = [
  { id: "none", label: "None", pad: 0 },
  { id: "compact", label: "Compact", pad: 12 },
  { id: "comfortable", label: "Comfortable", pad: 20 },
  { id: "safe_inset", label: "Safe inset", pad: 28 },
];
export function hudSeat(h, p, scale, pad, sceneW) {
  const w = Math.round(h.w * scale);
  const bodyH = Math.max(18, Math.round((h.h - 26) * scale));
  const delta = pad - 12;
  let x, y;
  if (h.attach.includes("left")) x = Math.max(pad, Math.min(p.x + delta, sceneW / 2 - w / 2));
  else if (h.attach.includes("right")) x = Math.min(sceneW - pad - w, Math.max(p.x - delta - (w - h.w), sceneW / 2 - w / 2));
  else x = p.x + h.w / 2 - w / 2;
  if (h.attach.includes("bottom")) y = p.y - delta - (bodyH - (h.h - 26));
  else if (h.attach.includes("top")) y = p.y + delta;
  else y = (p.y + (p.y + h.h)) / 2 - (bodyH + 26) / 2;
  return { x: Math.round(x), y: Math.round(y), w, bodyH };
}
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

// D261 (A-list item 11, piece 2): the O1 registry's animation_override
// panel (DESIGN_LANGUAGE §4.10) — a floating docked-model panel, NOT one
// of the five worn HUDs above. It EDITS the override set the ZHAO II · AO
// attachment applies: the attachment stays the compact in-world control
// (its first cell is pri while the AO is on, surf2 while off); the panel
// is the editor. Defaults are measured, not guessed: phone/tablet/desktop
// (181, 414) sits zero-overlap against all five rendered HUD boxes
// (dance renders to y=412 in vanilla, the fly column starts at y=576) —
// the D217 method; flip (12, 180) is the measured compromise (D261
// recovery): the flip scene is 320x404 and the two default closes sit
// 154px apart (Combat 107, ZHAO 261) — 2px short of the 156px panel,
// so no in-scene position covers zero closes. (12, 180) sits inside
// the scene (bottom 336) and covers exactly one close, the ZHAO
// attachment's own (the panel edits that attachment); the other four
// stay reachable, and the panel drags/nudges per D216/D88 to reveal it.
// The first draft's (12, 276) was wrong on both counts: it overflowed
// the 404 scene bottom by 28px and covered Dance HUD v4's close.
export const AO_PANEL = {
  id: "aoPanel",
  name: "ANIMATION OVERRIDE",
  set: "ZHAO II · Default",
  w: 200,
  h: 156,
  x: 181,
  y: 414,
  flipX: 12,
  flipY: 180,
};
export const AO_SLOTS = [
  { id: "stand", label: "STAND", anim: "ZHAO Stand 3" },
  { id: "walk", label: "WALK", anim: "ZHAO Walk 2" },
  { id: "run", label: "RUN", anim: "ZHAO Run 1" },
  { id: "sit", label: "SIT", anim: "ZHAO Sit 2" },
  { id: "ground", label: "GROUND SIT", anim: "ZHAO Ground Sit 1" },
  { id: "fly", label: "FLY", anim: "ZHAO Fly 1" },
  { id: "hover", label: "HOVER", anim: "ZHAO Hover 1" },
  { id: "fall", label: "FALL", anim: "ZHAO Fall 1" },
  { id: "typing", label: "TYPING", anim: "ZHAO Typing 1" },
];

// D262 (A-list item 11, piece 3): the O1 registry's poser panel
// (DESIGN_LANGUAGE §4.10) — a floating docked-model panel, NOT one of
// the five worn HUDs. It POSES the avatar: a preset pose set in the
// Avatar Poser app's categories (Neutral / Emote / Action / Combat,
// poses as data — applied with a notify, the mockup has no avatar to
// animate), held by a FREEZE switch (SL convention: a posed avatar holds
// the pose while frozen; unfrozen it resumes its AO animations).
// Defaults are measured, not guessed (d262-measure): (128, 572) is the
// ONLY free 200x156 pocket on phone/tablet/desktop with all five HUDs
// on + the AO panel open at (181, 414) — 2px below the AO panel, 2px
// right of the joystick, 3px left of the fly column, covering no close;
// flip (0, 116) is the measured compromise (D261 precedent): the
// 320x404 scene holds no free 200x156 rect at all, so it covers exactly
// one close — the ZHAO attachment's own, the same single cover the AO
// panel itself takes on flip — with a 9px margin above the Combat/Bento
// close centres. No Android ground truth exists for this panel (checked:
// the android seed holds no Poser UI) — designed from the registry entry
// + the SL poser convention + the Avatar Poser app's pose categories.
export const POSER_PANEL = {
  id: "poserPanel",
  name: "POSER",
  set: "Poser · Default",
  w: 200,
  h: 156,
  x: 128,
  y: 572,
  flipX: 0,
  flipY: 116,
};
export const POSER_POSES = [
  { id: "stand", label: "NEUTRAL", pose: "Stand Neutral" },
  { id: "relax", label: "NEUTRAL", pose: "Relaxed Lean" },
  { id: "sit", label: "NEUTRAL", pose: "Seated Crossed" },
  { id: "wave", label: "EMOTE", pose: "Wave Hello" },
  { id: "bow", label: "EMOTE", pose: "Bow" },
  { id: "point", label: "ACTION", pose: "Point" },
  { id: "dance", label: "ACTION", pose: "Dance Spin" },
  { id: "combat", label: "COMBAT", pose: "Combat Ready" },
];

// D263 (A-list item 11, piece 4): the O1 registry's photo tools panel
// (DESIGN_LANGUAGE §4.10) — a floating docked-model panel, NOT one of
// the five worn HUDs. It edits the photo setup: the six post-processing
// effect groups from the linkpoint-base core model (PhotoTools.kt —
// DepthOfFieldSettings, LensFlareSettings, VignetteSettings,
// BlackAndWhiteSettings, MotionBlurSettings, ShadowDistanceSettings),
// each an on/off switch. The core's PhotoSettings.DEFAULT is everything
// off / unset (null = shell default, nothing invents a Filament value),
// so the panel starts with all six off and the summaries name the
// parameters without inventing values. Motion blur has no Filament
// 1.81.0 built-in (core survey F293.3) — the summary says so. Defaults
// are measured, not guessed (d263-measure): (128, 412) is the last free
// 200x156 pocket on the phone scene with AO + POSER closed — 2px right
// of the joystick, directly below Dance, 4px above POSER's default, 3px
// left of the fly column; with the AO panel open it overlaps the AO
// panel's body but covers no close (the AO close sits at x 352+, the
// photo panel ends at 328). Flip (0, 0) is the top-left corner pocket —
// the 320x404 scene holds no free 200x156 rect at all, so it covers
// exactly one close, Combat Meter's. No Android ground truth exists for
// this panel (checked: the android seed holds no Phototools UI) —
// designed from the registry entry + the base core PhotoTools model.
export const PHOTO_TOOLS_PANEL = {
  id: "photoPanel",
  name: "PHOTO TOOLS",
  set: "Photo Tools · Default",
  w: 200,
  h: 156,
  x: 128,
  y: 412,
  flipX: 0,
  flipY: 0,
};
export const PHOTO_TOOLS = [
  { id: "dof", name: "DEPTH OF FIELD", summary: "focus · aperture · rings · CoC" },
  { id: "flare", name: "LENS FLARE", summary: "starburst · ghosts · halo" },
  { id: "vignette", name: "VIGNETTE", summary: "midpoint · roundness · feather" },
  { id: "bw", name: "BLACK & WHITE", summary: "saturation 0 · colour grade" },
  { id: "motion", name: "MOTION BLUR", summary: "strength · custom material only" },
  { id: "shadow", name: "SHADOW DISTANCE", summary: "shadow far · 3 cascades" },
];

// D264: the MATERIAL EDITOR panel (registry material_editor) — a floating
// docked-model panel, NOT one of the five worn HUDs. It edits the PBR
// material of the selected face: the factor set of the linkpoint-base core
// model (GltfMaterial.kt — baseColorFactor, metallicFactor, roughnessFactor,
// emissiveFactor, alphaMode, alphaCutoff, doubleSided, the five TextureSlots).
// The panel edits the mockup's only standalone material asset, the Brass PBR
// from the upload studio (brass-pbr.json: baseColor 0.72/0.55/0.26/1.00,
// metallic 1.00, roughness 0.35, OPAQUE) — the mockup has no live selection
// wiring to a renderer, so a live shell would bind it to the selected face's
// resolved material (base asset -> override -> sDefault, ResolvedPbr) and the
// per-face override path (0x4175) is not modelled here. Factors step 0.05
// (21 options) so the Brass roughness 0.35 is representable exactly — a 0.25
// grid could not hold it. Metallic is binary in practice (0 dielectric, 1
// metal) but the core clamps [0,1] and transition pixels use in-betweens,
// so the full range is offered. Base colour, emissive and the texture slots
// are shown, not edited — a colour picker surface is a follow-up (the POSER
// joint-level-posing precedent). Defaults are measured, not guessed
// (d264-measure + d264-measure2): (0, 312) covers ZERO closes with all five
// HUDs + AO + POSER + PHOTO open (the D115 rule) and is completely free at
// first layout (only ZHAO + Combat on), stacking exactly under ZHAO, which
// ends at y=312; the cost is body overlap with Dance (65%), the AO panel's
// left edge and the PHOTO panel's left edge — the phone scene holds no free
// 200x156 rect with all panels open. Flip (120, 0) is the top-right corner
// no panel uses: the lowest-overlap flip position (8028 px²), covering
// exactly the Combat + Bento closes — the two single-close flip positions
// coincide with PHOTO's (0,0) and POSER's (0,116) defaults, which would bury
// those panels. No Android ground truth exists for this panel (checked: the
// android seed holds no Material Editor UI) — designed from the registry
// entry + the base core GltfMaterial model, not ported.
export const MATERIAL_EDITOR_PANEL = {
  id: "materialPanel",
  name: "MATERIAL EDITOR",
  set: "Brass · PBR",
  w: 200,
  h: 156,
  x: 0,
  y: 312,
  flipX: 120,
  flipY: 0,
};
export const MATERIAL_FACTOR_STEPS = Array.from({ length: 21 }, (_, i) =>
  (i * 0.05).toFixed(2)
);
export const MATERIAL_EDITOR = [
  { id: "metallic", kind: "select", name: "METALLIC", summary: "factor · 0 dielectric · 1 metal" },
  { id: "roughness", kind: "select", name: "ROUGHNESS", summary: "factor · 0 mirror · 1 matte" },
  { id: "baseColor", kind: "display", name: "BASE COLOR", summary: "0.72 · 0.55 · 0.26 · alpha 1.00", swatch: "#B88C42", value: "#B88C42" },
  { id: "emissive", kind: "display", name: "EMISSIVE", summary: "exposure-independent · reaches bloom", value: "none · 0, 0, 0" },
  { id: "normalMap", kind: "display", name: "NORMAL MAP", summary: "applied before lighting · gated", value: "none set" },
  { id: "glow", kind: "display", name: "GLOW", summary: "lit · mask gates glow only", value: "off · no mask" },
  { id: "renderPath", kind: "display", name: "RENDER PATH", summary: "static · skinned · one material", value: "unified" },
  { id: "litBlend", kind: "display", name: "LIT BLEND", summary: "conserve gate · no double light", value: "on" },
  { id: "alphaMode", kind: "select", name: "ALPHA MODE", summary: "how the alpha channel is read" },
  { id: "alphaCutoff", kind: "select", name: "ALPHA CUTOFF", summary: "cutoff · below this alpha is cut", gate: "MASK" },
  { id: "doubleSided", kind: "switch", name: "DOUBLE-SIDED", summary: "render both faces" },
  { id: "textures", kind: "display", name: "TEXTURES", summary: "base · normal · metallic-rough · emissive · occlusion", value: "5 slots · none set" },
];
export const MATERIAL_BRASS = {
  metallic: "1.00",
  roughness: "0.35",
  alphaMode: "OPAQUE",
  alphaCutoff: "0.50",
  doubleSided: false,
};
export const MATERIAL_DEFAULTS = {
  metallic: "1.00",
  roughness: "1.00",
  alphaMode: "OPAQUE",
  alphaCutoff: "0.50",
  doubleSided: false,
};

// D623 (app-to-design intake, Android PR #545 sculpt seam / invert winding /
// linear taper-shear, merge dbd057fc, mirrored cycle 551): the PRIM GEOMETRY
// panel — no geometry surface existed in either renderer. Seam is a derived
// read-only state (pre-duplicated iff every opposite-edge pair is within
// 0.02, else a duplicated closing column/row with monotonic expanded UVs);
// winding is derived (mirror 0x80 XOR invert 0x40 reverses winding only,
// sampling stays forward) and never stored; taper / shear / path scale are
// stepped selects so non-finite or out-of-range input cannot be entered.
// Shear is centred (shear*(t-0.5)); scale is the linear taperScale path.
export const GEOMETRY_PANEL = {
  id: "geometryPanel",
  name: "PRIM GEOMETRY",
  set: "Sculpt · prim volume",
  w: 200,
  h: 232,
  x: 192,
  y: 340,
  flipX: 120,
  flipY: 156,
};
export const GEOMETRY_STEPS = {
  taper: ["-1.00", "-0.50", "0.00", "0.50", "1.00"],
  shear: ["-1.00", "-0.50", "0.00", "0.50", "1.00"],
  pathScale: ["0.00", "0.25", "0.50", "0.75", "1.00"],
};
export const GEOMETRY_ROWS = [
  { id: "seam", kind: "display", name: "SCULPT SEAM", summary: "monotonic expanded UVs", value: "sealed" },
  { id: "mirror", kind: "switch", name: "MIRROR", summary: "0x80 · sampling forward" },
  { id: "invert", kind: "switch", name: "INVERT", summary: "0x40 · sampling forward" },
  { id: "winding", kind: "display", name: "WINDING", summary: "mirror XOR invert" },
  { id: "taper", kind: "select", name: "TAPER", summary: "taperScale(taper, t)" },
  { id: "shear", kind: "select", name: "SHEAR", summary: "centred shear×(t−0.5)" },
  { id: "pathScale", kind: "select", name: "PATH SCALE", summary: "taperScale(1−path, t)" },
];
export const GEOMETRY_SAMPLE = { mirror: true, invert: false, taper: "0.50", shear: "0.00", pathScale: "0.50" };
export const GEOMETRY_DEFAULTS = { mirror: false, invert: false, taper: "0.00", shear: "0.00", pathScale: "0.00" };

// D625 (app-to-design intake, Android PR #574 planet hold pads, merge
// 1f95026f, mirrored cycle 552): the PLANET HOLD PADS panel. App values
// kept (yaw ±0.03, pitch ±0.02, strafe/forward ±1; Leave/Fly outlined,
// Jump filled); guardrails improved (live-region-controller: polite
// atomic status region existing before it changes, short Held/Released):
// every pad named, held is text + fill (never the 180ms pulse alone),
// release total (up/leave/cancel/key-up/blur/minimise/close) so no pad
// sticks held. Labels in one table for localisation as a set.
export const HOLD_PADS_PANEL = {
  id: "holdPadsPanel",
  name: "PLANET HOLD PADS",
  set: "Planet · hold to move",
  w: 200,
  h: 344,
  x: 192,
  y: 340,
  flipX: 120,
  flipY: 60,
};
export const HOLD_PADS = [
  { id: "yawLeft", label: "Yaw left", name: "YAW −", value: "−0.03" },
  { id: "yawRight", label: "Yaw right", name: "YAW +", value: "+0.03" },
  { id: "pitchDown", label: "Pitch down", name: "PITCH −", value: "−0.02" },
  { id: "pitchUp", label: "Pitch up", name: "PITCH +", value: "+0.02" },
  { id: "strafeLeft", label: "Strafe left", name: "STRAFE −", value: "−1" },
  { id: "strafeRight", label: "Strafe right", name: "STRAFE +", value: "+1" },
  { id: "back", label: "Move back", name: "BACK", value: "−1" },
  { id: "forward", label: "Move forward", name: "FORWARD", value: "+1" },
];
export const HOLD_PAD_ACTIONS = [
  { id: "leave", label: "Leave planet", name: "LEAVE", filled: false },
  { id: "fly", label: "Fly", name: "FLY", filled: false },
  { id: "jump", label: "Jump", name: "JUMP", filled: true },
];
// D660 (app-to-design sync intake, Android PR #588 snap grounded avatars
// to terrain, merge 507f9c0c, mirrored cycle 580): grounding is a named
// state shown in text — GROUNDED / AIRBORNE / FLYING — never colour
// alone. Jump is edge-triggered (wasPressed, auto-repeat ignored) and
// gated on wasGrounded, so holding Jump cannot bunny-hop; a gated press
// explains itself. Landing is descent contact: snap to the terrain
// radius, radial velocity zeroed, only descending and not flying — the
// LAND control stands in for that contact. Fly turns ground snap off;
// Fly off falls, then lands. Defects not copied: unbounded cliff snap,
// level-triggered bunny-hop, NaN passthrough, fly-descend contradiction.
export const HOLD_PAD_GROUND_NAMES = {
  grounded: "GROUNDED",
  airborne: "AIRBORNE",
  flying: "FLYING",
};

// D627 (app-to-design intake, Android PR #568 head-tracked spatial
// audio, merge 44ab1157, mirrored cycle 553): object/shot sounds only —
// voice keeps its own spatial path and is never rerouted by this
// switch. Active is DERIVED from six gates, never stored: OS support,
// user preference, spatializer available, system enabled, head tracker
// present, multichannel spatializable. The sample gates below model a
// ready device so the mockup shows the active branch; the summary
// precedence is the app's exact order. Shared verbatim with vanilla.
export const SPATIAL_AUDIO_SAMPLE_GATES = {
  supportedByOs: true,
  isAvailable: true,
  isEnabled: true,
  isHeadTrackerAvailable: true,
  canSpatializeMultichannel: true,
};
export function spatialAudioStatus(prefOn, g) {
  const active = !!(g.supportedByOs && prefOn && g.isAvailable && g.isEnabled &&
    g.isHeadTrackerAvailable && g.canSpatializeMultichannel);
  if (!g.supportedByOs) return { active, route: "BINAURAL HRTF",
    summary: "Head tracking needs Android 13+ Spatial Audio; world sounds stay 3D via software binaural HRTF on any headphones." };
  if (!prefOn && g.isHeadTrackerAvailable) return { active, route: "BINAURAL HRTF",
    summary: "Off · Head-tracking earbuds detected; enable to follow head turns. World sounds are binaural HRTF either way." };
  if (!prefOn) return { active, route: "BINAURAL HRTF",
    summary: "Off · World sounds use software binaural HRTF (direction, distance and height) on any headphones." };
  if (active) return { active, route: "5.1 SPATIALIZER",
    summary: "Active · Head-tracking earbuds connected (5.1 OS Spatializer)." };
  if (g.isAvailable && !g.isEnabled) return { active, route: "BINAURAL HRTF",
    summary: "Spatial Audio is off in Android system settings; software binaural HRTF keeps world sounds 3D." };
  return { active, route: "BINAURAL HRTF",
    summary: "Waiting for head-tracking earbuds; software binaural HRTF keeps world sounds 3D." };
}

// D266 (A-list item 11, piece 6): the O1 registry's area_search panel
// (DESIGN_LANGUAGE §4.10) — a floating docked-model panel, NOT one of
// the five worn HUDs. It searches the region around the avatar: the
// Firestorm Area Search convention — a name filter, an Objects/Avatars
// filter, and results by distance with a teleport action per result.
// The sample set is the mockup's own nearby entities (TARGETS, the
// inventory tile names, Ruth Resident the chat sender); distances are
// sample values, sorted nearest first, the SL convention. No Android
// ground truth exists for this panel (checked: the android seed holds
// no Area Search UI) — designed from the registry entry + the SL Area
// Search convention, not ported. Defaults are measured, not guessed
// (d266-measure): phone/tablet/desktop (0, 512) covers ZERO closes with
// AO + POSER + PHOTO + MATERIAL open (the D115 rule) — the bottom-left
// pocket, ending exactly at the scene bottom (744); the cost is body
// overlap only (POSER 11232 + joystick 12544 + PHOTO 4032 + AO 1102
// px²). Flip (0, 0) is the top-left corner — the 320x404 scene holds no
// zero-close 200x232 rect at all, so it covers exactly one close,
// Combat Meter's (the PHOTO panel's own flip cover), at the lowest
// overlap of any single-cover position (11972 px²).
export const AREA_SEARCH_PANEL = {
  id: "areaSearchPanel",
  name: "AREA SEARCH",
  w: 200,
  h: 276,
  x: 0,
  y: 512,
  flipX: 0,
  flipY: 0,
};
export const AREA_SEARCH_RESULTS = [
  { id: "brass", kind: "object", name: "Brass texture", dist: 5 },
  { id: "nyx", kind: "avatar", name: "Nyx Vaher", dist: 8 },
  { id: "lamp", kind: "object", name: "Sunset Lamp v3", dist: 12 },
  { id: "ruth", kind: "avatar", name: "Ruth Resident", dist: 14 },
  { id: "kit", kind: "avatar", name: "Kit Sandalwood", dist: 17 },
  { id: "notice", kind: "object", name: "Bay City Notice", dist: 19 },
  { id: "holly", kind: "object", name: "Hollywood LM", dist: 22 },
  { id: "door", kind: "object", name: "Roof Access Door", dist: 26 },
];
// Pure filter: substring match on the name (case-insensitive) + the kind
// filter ("all" | "object" | "avatar"); the source list is already
// distance-sorted, so the result keeps that order.
export const filterAreaSearch = (list, q, f) => {
  const needle = String(q || "").trim().toLowerCase();
  return list.filter(
    (r) =>
      (f === "all" || r.kind === f) &&
      (!needle || r.name.toLowerCase().indexOf(needle) !== -1)
  );
};

// D267 (A-list item 11, piece 7): the O1 registry's blacklist panel
// (DESIGN_LANGUAGE §4.10) — a floating docked-model panel, NOT one of
// the five worn HUDs. It edits the session's working copy of the mute /
// block list the Mute List screen shows: the same 6 entries (3 residents
// / 3 objects) with their mute scope + date, verbatim from the screen's
// sample data. UNMUTE removes the row from the panel (and notifies with
// the screen's exact copy, "Unmuted <name>") — the Mute List screen
// itself is the static record and does not yet reflect panel unmutes;
// unifying the screen, the React Block & Mute Manager and this panel
// into one store is a queued follow-up, not this cycle. No Android
// ground truth exists (checked: the android seed holds no mute /
// blacklist UI — the only "mute" hits are a Mutex name and an HTTP
// error string) — designed from the registry entry + the mockup's own
// Mute List sample data + the SL mute/blacklist convention, not ported.
// Defaults are measured, not guessed (d267-measure): phone/tablet/
// desktop (0, 0) and flip (0, 0) — the top-left corner covers exactly
// one close, Combat Meter's, at the lowest overlap of any single-cover
// position at this size (10,916 px² phone / 13,604 px² flip); the phone
// scene holds no zero-close 200x244 rect with all five sibling panels
// open. Height 244 = bar ~32 + set row 28 + filter row 52 + list 132
// (exactly 3 full 44px rows; the count line carries the "more below"
// signal — the AREA SEARCH peek does not fit at this size).
export const BLACKLIST_PANEL = {
  id: "blacklistPanel",
  name: "BLACKLIST",
  w: 200,
  h: 244,
  x: 0,
  y: 0,
  flipX: 0,
  flipY: 0,
};
export const BLACKLIST_ENTRIES = [
  { id: "griefing", kind: "avatar", name: "Griefing Spambot 9000", scope: "Muted text, voice & gestures", date: "Sep 14" },
  { id: "confetti", kind: "avatar", name: "Rezday Confetti Bot", scope: "Muted text & particles", date: "Sep 09" },
  { id: "marrow", kind: "avatar", name: "Marrow Ashdown", scope: "Muted voice only", date: "Aug 28" },
  { id: "emitter", kind: "object", name: "Noisy Emitter Prim", scope: "Muted object sounds", date: "Sep 11" },
  { id: "vendor", kind: "object", name: "Annoying Vendor Script", scope: "Muted chat spam", date: "Sep 02" },
  { id: "adboard", kind: "object", name: "Roadside Ad Board", scope: "Muted chat spam", date: "Aug 30" },
];
// Pure filter: drop the unmuted ids, then the kind filter
// ("all" | "avatar" | "object"); the source list is already in the
// screen's order, so the result keeps it.
export const filterBlacklist = (list, unmuted, f) => {
  const muted = unmuted || [];
  return list.filter(
    (r) => muted.indexOf(r.id) === -1 && (f === "all" || r.kind === f)
  );
};

// D268 (A-list item 11, piece 8): the O1 registry's automation panel
// (DESIGN_LANGUAGE §4.10) — a floating docked-model panel, NOT one of
// the five worn HUDs. It is the rule set that answers offers and presence
// on the avatar's behalf while away or busy: the SL auto-accept /
// auto-away convention (Firestorm's auto-accept teleport, inventory,
// group and friend offers + auto-reply while away + auto-away on idle).
// The core already accepts offers manually (ViewerSession.acceptOffer
// for Lure / Friendship / Inventory PendingOffers) — this panel is the
// automatic half of that same surface, one rule per offer kind. No
// Android ground truth exists (checked: the android seed holds no
// automation UI — the only "auto" hits are AutoMirrored icons, and
// acceptOffer is a manual session call with no auto setting) — designed
// from the registry entry + the SL convention, not ported. The master
// switch is the validation gate (the workflow-automation lens: one gate
// for the whole rule set — a rule toggle is a no-op while the master is
// off, the AO enable precedent); toggling a rule is silent (switch +
// row name turning pri is the feedback, the PHOTO TOOLS precedent).
// Defaults are measured, not guessed (d268-measure): phone/tablet/
// desktop (192, 108) and flip (0, 0). The phone scene holds no zero-close
// 200x232 rect with all six sibling panels open; (192, 108) covers
// exactly one close, Vehicle Control's, at the lowest overlap of any
// single-cover position (20,364 px² — Bento Hands 8,624 + Vehicle
// Control 9,900 + Dance 528 + MATERIAL EDITOR 224 + BLACKLIST 1,088),
// and at first layout (only ZHAO + Combat on) it is completely free and
// covers zero closes. Flip (0, 0) covers exactly one close, Combat
// Meter's, at 11,972 px² (Combat 5,796 + Bento 4,400 + Vehicle 432 +
// joystick 1,344). Height 232 = bar ~32 + set row 56 (44 + 12 padding)
// + count line 28 +
// list 112 (~2.5 rows visible; the count line carries the "more below"
// signal, the BLACKLIST precedent). Rules start OFF (auto-accept is
// opt-in — silently accepting offers is a griefing vector) under a
// master that starts ON.
export const AUTOMATION_PANEL = {
  id: "automationPanel",
  name: "AUTOMATION",
  set: "Automation · Default",
  w: 200,
  h: 232,
  x: 192,
  y: 108,
  flipX: 0,
  flipY: 0,
};
export const AUTOMATION_RULES = [
  { id: "teleport", name: "TELEPORT OFFERS", summary: "friends' lures accept themselves" },
  { id: "inventory", name: "INVENTORY OFFERS", summary: "items from friends accept themselves" },
  { id: "groups", name: "GROUP INVITATIONS", summary: "group invites accept themselves" },
  { id: "friends", name: "FRIEND REQUESTS", summary: "friend requests accept themselves" },
  { id: "away", name: "AWAY REPLY", summary: "IMs get your away reply while away" },
  { id: "autoaway", name: "AUTO-AWAY", summary: "away after 10 minutes idle" },
];

// D269 (A-list item 11, piece 9): the O1 registry's text_mode panel
// (DESIGN_LANGUAGE §4.10) — the U-60 Radegast text-only mode surface:
// the core TextModeSettings.noAssetFetch gate (base-seed
// core/mode/TextModeSettings.kt) plus the three verb families the PC
// shell's TextModePanel wires to the live session (pc-seed TextMode.kt):
// nearby objects (Touch / Grab / Release / nudge ±X/±Y in 0.5 m steps),
// landmarks (create + teleport), and gestures/animations (play by item
// UUID, start/stop by animation UUID, stop all). The gate gates
// DOWNLOADS only (D60.4): ObjectUpdate still flows, so the nearby list
// stays live with the gate on. Touch is tap (grab + de-grab); Grab
// holds one object at a time; the surface is always ZERO — text mode
// has no pick. Object-sit has NO verb (spec §13 gap G7). Defaults are
// measured, not guessed (measure.cjs): phone/tablet/desktop (0, 384)
// and flip (0, 0). The three pure verb functions are shared verbatim
// with the vanilla mockup (docs/index.html); check.py extracts both
// copies and evals them over the same transition table.
export const TEXT_MODE_PANEL = {
  id: "textModePanel",
  name: "TEXT MODE",
  set: "Text Mode · Default",
  w: 200,
  h: 360,
  x: 0,
  y: 384,
  flipX: 0,
  flipY: 0,
};
// D270 (A-list item 11, piece 9): the O1 registry's camera panel
// (DESIGN_LANGUAGE §4.10) — a floating docked-model panel, NOT the CAM
// HUD. It is the EDITOR for the camera the CAM HUD drives (the AO
// precedent: the HUD stays the compact in-world control — 24x24 orbit
// grid + ORB/LOOK mode button — and the panel edits the same state
// with full readouts). The camera model is the mockup's own: cCam is
// ORBIT or MOUSELOOK, cHdg starts 214 and accumulates without bound
// (displayed normalised 0-359, the region-readout format), cPitch is
// clamped -70..+70; the nudge steps are the HUD's exact ±15 heading /
// ±10 pitch, and RESET restores the full default framing (ORBIT / 214 /
// 0 — the HUD's reset restores heading + pitch only). The target is the
// avatar — the mockup's camera orbits the avatar, and no other target
// exists, so there is no target picker (the skill's one authoritative
// target). There is NO zoom control: no zoom/distance state exists in
// either renderer, so a zoom slider would be dead. No Android ground
// truth exists for this panel (checked: the android seed's WorldRenderer
// holds no orbit/mouselook/flycam strings, and no camera panel UI) —
// designed from the mockup's camera model + the SL orbit/mouselook
// convention + the build-game-camera-controls skill (authoritative
// target, clamped pitch, reset framing). Defaults are measured, not
// guessed (d270-measure.cjs): phone/tablet/desktop (192, 512) covers
// exactly one close, POSER's, at the lowest overlap (51,090 px²) of
// any single-cover 200x232 seat with all eight sibling panels open —
// the phone scene holds no zero-close rect; at first layout (only
// ZHAO + Combat on) the same seat is free. Flip (0, 0) covers exactly
// one close, Combat Meter's (11,972 px², the D268/D269 flip seat).
export const CAMERA_PANEL = {
  id: "cameraPanel",
  name: "CAMERA",
  set: "Camera · Default",
  w: 200,
  h: 232,
  x: 192,
  y: 512,
  flipX: 0,
  flipY: 0,
};
// D271 (A-list item 11, piece 11): the O1 registry's voice panel
// (DESIGN_LANGUAGE §4.10) — a floating docked-model panel, NOT the
// VoiceChatBar. It is the EDITOR for the voice state the bar drives (the
// AO/CAMERA precedent: the bar stays the compact in-world control — mode
// chip + channel + wave meter + PTT hold — and the panel edits the same
// state with full readouts). The voice model is the mockup's own: the
// bar's three modes (muted / active open-mic / ptt), speaking derived
// (active, or ptt while held), channel following the Chat tab (Spatial /
// Direct / Group — the bar's voiceChannel rule, single-sourced here),
// and the bar's five wave bars [8,14,11,16,7]. There is NO mic-level
// slider (no AudioEnergy state exists in either renderer — the bars are
// the bar's fixed-height visual, driven by speaking state only, so a
// slider would be dead) and NO speaker-volume control (no per-channel
// volume state — master volume lives in Settings › Sound & voice) and
// NO participant speech list (the Chat roster's voice flags mean "has
// voice", not "speaking now"). Mic permission is a platform concern
// (Android RECORD_AUDIO / iOS NSMicrophoneUsageDescription before
// joining an audio channel — the skill's step 7); the mockup assumes
// granted. No Android ground truth exists for this panel (checked: the
// android seed holds only the voice caps — ParcelVoiceInfoRequest /
// ProvisionVoiceAccountRequest in Caps.kt — plus a voice-config login
// flag; no Vivox/WebRTC UI, no voice panel) — designed from the mockup's
// own voice model + the SL voice convention (Vivox spatial/group/direct
// channels, PTT/open-mic) + the setup-vivox-voice-chat skill. Defaults
// are measured, not guessed (d271-measure.cjs): phone/tablet/desktop
// (0, 28) covers exactly one close, Combat Meter's, at the lowest
// overlap (57,196 px²) of any single-cover 200x232 seat with all nine
// sibling panels open — the phone scene holds no zero-close rect, and
// ZHAO's close at y=261 clears the panel bottom (260) by 1px. Flip
// (0, 0) covers exactly one close, Combat Meter's (11,972 px², the
// D268/D269/D270 flip seat).
export const VOICE_PANEL = {
  id: "voicePanel",
  name: "VOICE",
  set: "Voice · Default",
  w: 200,
  h: 232,
  x: 0,
  y: 28,
  flipX: 0,
  flipY: 0,
};
// The four pure voice functions — the panel's whole status contract,
// shared verbatim with the vanilla port (index.html); check.py extracts
// both copies and evals them over the same transition table. Channel
// names are the VoiceChatBar's exact words; labels are the bar's exact
// mode labels (SPEAKING / PTT READY / MUTED); the bar heights are the
// bar's fixed five with its exact speaking formula.
export function voiceChannelName(curTab, activeChip) {
  if (curTab === "IM") return "Direct Voice · " + activeChip;
  if (curTab === "GROUP") return "Group Voice · " + activeChip;
  return "Spatial Voice · Heliotrope";
}
export function voiceSpeaking(mode, pttHeld) {
  return mode === "active" || (mode === "ptt" && !!pttHeld);
}
export function voiceModeLabel(mode, pttHeld) {
  return voiceSpeaking(mode, pttHeld) ? "SPEAKING" : mode === "ptt" ? "PTT READY" : "MUTED";
}
export function voiceBarHeights(speaking, reducedMotion) {
  return [8, 14, 11, 16, 7].map((h, i) => speaking ? (reducedMotion ? h : Math.max(4, (h * ((i % 2) + 1)) % 16)) : 3);
}
export const TEXT_MODE_OBJECTS = [
  { id: "lamp", name: "Sunset Lamp v3", localId: 1042, x: 128, y: 64, z: 21 },
  { id: "door", name: "Roof Access Door", localId: 1177, x: 96, y: 40, z: 21 },
  { id: "sign", name: "Bay City Notice", localId: 1203, x: 112, y: 88, z: 21 },
];
export const TEXT_MODE_LANDMARKS = [
  { id: "home", name: "Home", desc: "Da Boom" },
  { id: "baycity", name: "Bay City", desc: "Hollywood <112, 44, 51>" },
];
export function textModeObjectVerb(verb, held, selectedId) {
  if (verb === "touch") {
    if (selectedId == null) return { status:"Select an object first.", held:held };
    return { status:"Touched object " + selectedId + ".", held:held };
  }
  if (verb === "grab") {
    if (selectedId == null) return { status:"Select an object first.", held:held };
    if (held != null) return { status:"Already holding object " + held + " \u2014 release it first.", held:held };
    return { status:"Grabbing object " + selectedId + " \u2014 use Move, then Release.", held:selectedId };
  }
  if (verb === "release") {
    if (held == null) return { status:"Nothing is grabbed.", held:held };
    return { status:"Released object " + held + ".", held:null };
  }
  if (held == null) return { status:"Grab an object first \u2014 there is nothing to move.", held:held };
  return { status:"Moved the grabbed object.", held:held };
}
export function textModeLandmarkVerb(verb, name, selectedName, folderKnown) {
  if (verb === "create") {
    if (!folderKnown) return { status:"Inventory still loading \u2014 landmarks need the Landmarks folder first.", created:null };
    if (!name || !name.trim()) return { status:"Give the landmark a name first.", created:null };
    return { status:"Landmark \u201c" + name.trim() + "\u201d requested \u2014 the simulator assigns its id.", created:name.trim() };
  }
  if (selectedName == null) return { status:"Select a landmark first.", created:null };
  return { status:"Teleporting to landmark\u2026", created:null };
}
export function textModeUuidVerb(verb, uuid) {
  const ok = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(uuid || "");
  if (verb === "gesture") return ok ? "Playing gesture\u2026" : "That is not an inventory item UUID.";
  if (verb === "animStart") return ok ? "Starting animation\u2026" : "That is not an animation UUID.";
  if (verb === "animStop") return ok ? "Stopping animation\u2026" : "That is not an animation UUID.";
  return "Stopping all animations\u2026";
}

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
