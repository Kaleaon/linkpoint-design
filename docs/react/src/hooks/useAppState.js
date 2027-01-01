import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  EventBus,
  intentReducer,
  THEME_INTENT_TYPES,
  normalizeLayoutKey,
  normalizePaletteKey,
} from "../../../shared/eventBus.js";
import {
  LAYOUTS,
  PRIMARY_LAYOUT_KEYS,
  resolveLayout,
} from "../theme/layouts.js";
import { PALETTES, resolvePalette } from "../theme/palettes.js";
import {
  DEVICES,
  FLOATERS,
  HUD_DEFAULT,
  HUDS,
  CBTN,
  GRIDS,
  MORE_HUB_SCREEN_IDS,
  getScreenMeta,
} from "../theme/constants.js";
import {
  CACHE_ROWS,
  CHAT_REPLIES,
  DEFAULT_HOME_REGION,
  INVENTORY_FOLDERS,
  INVENTORY_SOURCE,
  LANDMARKS_DATA,
  SLURL_REGEX,
  checkRegionHealth,
  parseSlurl,
} from "../data/content.js";
import {
  lookupGridInfoFixture,
  normalizeGridUri,
} from "../utils/gridDiscovery.js";
import {
  LOGIN_AUTH_PHASES,
  filterMfaCode,
  isMfaCodePresent,
  normalizeMfaCode,
} from "../screens/loginAuthHelpers.js";
import {
  decodeSharedTheme,
  encodeSharedTheme,
  readSavedTheme,
  sanitizeTheme,
  themeFromPalette,
  THEME_STORAGE_KEY,
} from "../theme/customTheme.js";
import { DECLUTTER_CONTRACTS } from "../theme/declutterContracts.js";

const VALID_START_LOCATIONS = new Set(["last", "home", "custom"]);

function normalizeStartLocationChoice(value) {
  return VALID_START_LOCATIONS.has(value) ? value : "last";
}

function clampRegionCoord(raw, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(4096, Math.round(n)));
}

/**
 * Normalizes login start location to match linkpoint-base LoginClient.normalizeStart:
 * "last", "home", or "uri:<Region>&<x>&<y>&<z>".
 */
export function normalizeLoginStart(startLocation, customStart = "") {
  const mode = normalizeStartLocationChoice(startLocation);
  if (mode === "home" || mode === "last") {
    return { ok: true, start: mode };
  }

  const trimmed = String(customStart || "").trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Enter a custom region name or SLURL to start at.",
    };
  }

  if (/^uri:/i.test(trimmed)) {
    const body = trimmed.slice(4).trim();
    const parts = body.split("&");
    const region = (parts[0] || "").trim();
    if (!region || /[<>"']/.test(region)) {
      return {
        ok: false,
        error: "Enter a valid region name or Second Life SLURL.",
      };
    }
    if (parts.length > 4) {
      return {
        ok: false,
        error: "Enter a valid region name or Second Life SLURL.",
      };
    }
    for (let i = 1; i < parts.length; i += 1) {
      if (parts[i].trim() !== "" && !/^\d+$/.test(parts[i].trim())) {
        return {
          ok: false,
          error: "Enter a valid region name or Second Life SLURL.",
        };
      }
    }
    const x = clampRegionCoord(parts[1], 128);
    const y = clampRegionCoord(parts[2], 128);
    const z = clampRegionCoord(parts[3], 20);
    return { ok: true, start: `uri:${region}&${x}&${y}&${z}` };
  }

  const parsedSlurl = parseSlurl(trimmed);
  if (parsedSlurl && parsedSlurl.regionName) {
    const slurlMatch = SLURL_REGEX.exec(trimmed);
    let regionName = parsedSlurl.regionName.trim();
    if (slurlMatch && slurlMatch[1]) {
      try {
        regionName = decodeURIComponent(slurlMatch[1])
          .replace(/\+/g, " ")
          .trim();
      } catch {
        regionName = slurlMatch[1].replace(/\+/g, " ").trim();
      }
    }
    const x = clampRegionCoord(slurlMatch?.[2], 128);
    const y = clampRegionCoord(slurlMatch?.[3], 128);
    const z = clampRegionCoord(slurlMatch?.[4], 20);
    return {
      ok: true,
      start: `uri:${regionName}&${x}&${y}&${z}`,
    };
  }

  if (/^(?:secondlife:|https?:)/i.test(trimmed)) {
    return {
      ok: false,
      error: "Enter a valid region name or Second Life SLURL.",
    };
  }

  const slashParts = trimmed.split("/");
  const region = (slashParts[0] || "").trim();
  if (!region || /[<>"']/.test(region) || slashParts.length > 4) {
    return {
      ok: false,
      error: "Enter a valid region name or Second Life SLURL.",
    };
  }
  for (let i = 1; i < slashParts.length; i += 1) {
    if (slashParts[i].trim() !== "" && !/^\d+$/.test(slashParts[i].trim())) {
      return {
        ok: false,
        error: "Enter a valid region name or Second Life SLURL.",
      };
    }
  }
  const x = clampRegionCoord(slashParts[1], 128);
  const y = clampRegionCoord(slashParts[2], 128);
  const z = clampRegionCoord(slashParts[3], 20);
  return { ok: true, start: `uri:${region}&${x}&${y}&${z}` };
}

const SYSTEM_INVENTORY_FOLDER_SET = new Set(INVENTORY_FOLDERS);

export const FLOATER_MIN_W = 216;
export const FLOATER_MIN_H = 96;
export const FLOATER_TASKBAR_H = 40;
export const FLOATER_MENUBAR_H = 32;

export function getFloaterWorkspaceBoundsFromElement(container) {
  if (container && container.clientWidth > 0 && container.clientHeight > 0) {
    return {
      w: Math.max(FLOATER_MIN_W, container.clientWidth),
      h: Math.max(FLOATER_MIN_H, container.clientHeight - FLOATER_TASKBAR_H),
    };
  }
  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;
  return {
    w: Math.max(FLOATER_MIN_W, vw),
    h: Math.max(FLOATER_MIN_H, vh - FLOATER_MENUBAR_H - FLOATER_TASKBAR_H),
  };
}

export function getFloaterWorkspaceBounds(targetEl) {
  const container =
    targetEl?.closest?.(
      '[data-cf-wrap="true"], [data-floater-workspace="true"]'
    ) ||
    (typeof document !== "undefined"
      ? document.querySelector(
          '[data-cf-wrap="true"], [data-floater-workspace="true"]'
        )
      : null);
  return getFloaterWorkspaceBoundsFromElement(container);
}

export function clampFloaterRectWithBounds(rect, bounds) {
  const { w: wsW, h: wsH } = bounds;
  const w = Math.max(FLOATER_MIN_W, Math.min(rect.w, wsW));
  const h = Math.max(FLOATER_MIN_H, Math.min(rect.h, wsH));
  const x = Math.max(0, Math.min(rect.x, Math.max(0, wsW - w)));
  const y = Math.max(0, Math.min(rect.y, Math.max(0, wsH - h)));
  return { x, y, w, h };
}

export function clampFloaterResizeWithBounds(rect, nextW, nextH, bounds) {
  const { w: wsW, h: wsH } = bounds;
  const x = Math.max(0, Math.min(rect.x, Math.max(0, wsW - FLOATER_MIN_W)));
  const y = Math.max(0, Math.min(rect.y, Math.max(0, wsH - FLOATER_MIN_H)));
  const maxW = Math.max(FLOATER_MIN_W, wsW - x);
  const maxH = Math.max(FLOATER_MIN_H, wsH - y);
  return {
    x,
    y,
    w: Math.max(FLOATER_MIN_W, Math.min(nextW, maxW)),
    h: Math.max(FLOATER_MIN_H, Math.min(nextH, maxH)),
  };
}

export function isSystemInventoryFolder(name) {
  return SYSTEM_INVENTORY_FOLDER_SET.has(name);
}

export function getTrashDescendantNames(items = []) {
  const byName = new Map();
  for (const item of items) {
    if (item && item.name) {
      byName.set(item.name, item);
    }
  }
  const trashNames = new Set();
  for (const item of items) {
    if (!item || !item.name || isSystemInventoryFolder(item.name)) continue;
    let curParent = item.parent;
    const visited = new Set([item.name]);
    while (curParent && !visited.has(curParent)) {
      if (curParent === "Trash") {
        trashNames.add(item.name);
        break;
      }
      visited.add(curParent);
      curParent = byName.get(curParent)?.parent;
    }
  }
  return trashNames;
}

export function insertIntoFolderSubtree(items, targetParent, nodesToInsert) {
  if (!nodesToInsert.length) return items;
  const parentIndex = items.findIndex((item) => item.name === targetParent);
  if (parentIndex === -1) {
    return [...items, ...nodesToInsert];
  }
  const parentDepth = items[parentIndex].depth ?? 0;
  let insertAt = parentIndex + 1;
  while (
    insertAt < items.length &&
    (items[insertAt].depth ?? 0) > parentDepth
  ) {
    insertAt += 1;
  }
  return [
    ...items.slice(0, insertAt),
    ...nodesToInsert,
    ...items.slice(insertAt),
  ];
}

/**
 * Compute descriptive screen title reflecting active screen, sub-tab, and entity focus.
 */
export function computeScreenTitle(screen, tabs = {}, chip = "") {
  if (screen === "Chat") {
    const curTab = tabs?.Chat;
    if ((curTab === "IM" || curTab === "GROUP") && chip) {
      return `Chat with ${chip}`;
    }
    return "Chat";
  }
  return screen;
}

export function formatDocumentTitle(screenName) {
  return `${screenName} | Linkpoint Mobile`;
}

export const LINKPOINT_ACCOUNTS_KEY = "linkpoint_stored_accounts";
export const LARGE_TYPE_STORAGE_KEY = "linkpoint_large_type";
export const TELEMETRY_PAUSED_STORAGE_KEY = "linkpoint_telemetry_paused";
export const LINKPOINT_PREFS_KEY = "linkpoint_viewer_preferences";

export const DEFAULT_TOGGLES = {
  largeType: false,
  push: true,
  voice: true,
  chatCmds: true,
  autoresponse: true,
  autoAwayOnBackground: false,
  onlineAutoresponse: false,
  nonFriendAutoresponse: false,
  mutedAutoresponse: false,
  rlv: false,
  shadows: false,
  battery: true,
  timestamps: true,
  imLogs: true,
  mediaAuto: false,
  showOnline: true,
  typingSent: true,
  cacheOnExit: false,
  audioMuted: false,
  developerMode: false,
  telemetryPaused: false,
};

export const DEFAULT_PREFS = {
  draw: "96 m",
  quality: "Balanced",
  fps: "60 fps",
  complexity: "80 000",
  volume: "70%",
  translate: "Off",
  groupSnoozeDuration: "15 min",
  maturity: "Moderate",
  bandwidth: "1 500 kbps",
  cacheLimit: 512,
  cacheLoc: "Internal storage",
  telemetryVerbosity: "simple",
};

export const DEFAULT_PARCEL_AUDIO_URL = "http://stream.sl-radio.net:8000/live";
export const DEFAULT_PARCEL_AUDIO_TITLE = "SL Radio Live · Linden Public Park";

export function parseVolumePref(volumePref) {
  if (typeof volumePref === "number" && Number.isFinite(volumePref)) {
    return Math.max(0, Math.min(100, Math.round(volumePref)));
  }
  const str = String(volumePref ?? "").trim();
  if (!str || str.toLowerCase() === "muted") return 0;
  const parsed = parseInt(str.replace(/%/g, ""), 10);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 70;
}

export function deriveStreamTitle(url) {
  const trimmed = String(url ?? "").trim();
  if (!trimmed) return "No Parcel Stream";
  if (trimmed === DEFAULT_PARCEL_AUDIO_URL) return DEFAULT_PARCEL_AUDIO_TITLE;
  try {
    const parsed = new URL(trimmed);
    const path = parsed.pathname.replace(/\/+$/, "");
    return path && path !== "/" ? `${parsed.hostname}${path}` : parsed.hostname;
  } catch {
    return trimmed;
  }
}

function readSavedPreferences() {
  try {
    const raw = localStorage.getItem(LINKPOINT_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    /* ignore storage or parse error */
  }
  return null;
}

function prefersReducedMotionDefault() {
  try {
    if (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function"
    ) {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
  } catch {
    /* ignore matchMedia error */
  }
  return false;
}

export const INITIAL_CONSOLE_LOGS = [
  {
    ts: "16:30:33,123",
    level: "INFO",
    tag: "[LOGIN SERVICE]",
    msg: "User Jane Doe authenticated via XML-RPC.",
  },
  {
    ts: "16:30:35,456",
    level: "INFO",
    tag: "[SCENE]",
    msg: "Region Welcome Island loaded 1420 prims from OAR archive.",
  },
  {
    ts: "16:31:02,890",
    level: "WARN",
    tag: "[ASSET SERVICE]",
    msg: "Texture 89a2f1... fetch took > 1500ms.",
  },
  {
    ts: "16:32:10,012",
    level: "ERROR",
    tag: "[HYPERGRID]",
    msg: "Unable to resolve remote grid link test.osgrid.org:8002.",
  },
  {
    ts: "16:33:01,500",
    level: "INFO",
    tag: "[LOCAL GRID]",
    msg: "Grid listener active on 127.0.0.1:9000.",
  },
];

export const obscureToken = (plainText) => {
  if (!plainText) return "";
  try {
    return btoa(unescape(encodeURIComponent(plainText)));
  } catch {
    return plainText;
  }
};

export const unobscureToken = (token) => {
  if (!token) return "";
  try {
    return decodeURIComponent(escape(atob(token)));
  } catch {
    return token;
  }
};

// Ported from the mockup's clock() (index.html:2318): "HH:MM" message stamps.
const chatClock = () => {
  const d = new Date();
  return (
    String(d.getHours()).padStart(2, "0") +
    ":" +
    String(d.getMinutes()).padStart(2, "0")
  );
};

const DEFAULT_STORED_ACCOUNTS = [
  {
    id: "acc-ruth-agni",
    profileLabel: "Ruth Resident (Agni)",
    avatarName: "Ruth Resident",
    gridKey: "agni",
    token: obscureToken("••••••••"),
  },
];

export function deviceForViewport(
  width = typeof window !== "undefined" ? window.innerWidth : 393,
  height = typeof window !== "undefined" ? window.innerHeight : 852
) {
  if (width >= 1280) return "desk";
  if (width >= 900) return "tab";
  if (width >= 600) return "fold";
  if (width <= 360 || (width < 400 && height <= 600)) return "flip";
  return width >= 400 ? "and" : "ios";
}

// Ported from the mockup's `state = {...}` initializer and its instance
// methods (flR/flDrag/flFocus/flToggle/flClose, hudDrag/toggleHud, T/D/navMode,
// set/setTab/dismiss/toggleSetting/pin/cycle, cf/cTap/cHold/cPress).
// This hook is the state + actions layer;
// theme/viewModel.js is the "renderVals()" computation layer that consumes it.
export function useAppState() {
  const [layout, setLayout] = useState("terminal");
  const [palette, setPalette] = useState("ink");
  const [customTheme, setCustomTheme] = useState(() => {
    const shared = decodeSharedTheme(
      new URLSearchParams(window.location.search).get("theme") || ""
    );
    return shared || readSavedTheme() || themeFromPalette(PALETTES.ink);
  });
  const [deviceOverride, setDeviceOverrideState] = useState(null);
  const [device, setDevice] = useState(() => deviceForViewport());
  const setDeviceOverride = useCallback((nextDevice) => {
    if (!nextDevice || nextDevice === "auto") {
      setDeviceOverrideState(null);
      setDevice(deviceForViewport());
      return;
    }
    if (DEVICES[nextDevice]) {
      setDeviceOverrideState(nextDevice);
      setDevice(nextDevice);
    }
  }, []);
  const [screen, setScreen] = useState("Chat");
  const [lastPrimaryTab, setLastPrimaryTab] = useState("Chat");
  const lastWorkspaceScreenRef = useRef("Chat");
  const [dialog, setDialog] = useState(null);
  const [dense, setDense] = useState(() => {
    const saved = readSavedPreferences();
    return typeof saved?.dense === "boolean" ? saved.dense : false;
  });
  const [tabs, setTabs] = useState({
    Chat: "LOCAL",
    Friends: "ALL",
    Diagnostics: "AGNI",
  });
  const [chip, setChip] = useState("Nyx Vaher");
  const [tileOk, setTileOk] = useState(true);
  const [invOpen, setInvOpen] = useState({ Objects: true });
  const [invActiveFolder, setInvActiveFolder] = useState("Inventory");
  const [invSelectMode, setInvSelectMode] = useState(false);
  const [invSelected, setInvSelected] = useState([]);
  const [invAssetTypes, setInvAssetTypes] = useState([]);
  const [invRecentWindow, setInvRecentWindow] = useState("since_login");
  const [invMoveModal, setInvMoveModal] = useState(false);
  const [invPurgeModal, setInvPurgeModal] = useState(false);
  const [invNewFolderModal, setInvNewFolderModal] = useState(false);
  const [invItems, setInvItems] = useState(() => {
    const now = Date.now();
    return INVENTORY_SOURCE.map(
      ([name, icon, depth, parent, ver, tags, meta]) => {
        const createdHoursAgo =
          typeof meta?.createdHoursAgo === "number"
            ? meta.createdHoursAgo
            : null;
        return {
          name,
          icon,
          depth,
          parent,
          ver,
          tags: tags || [],
          assetType: meta?.assetType || null,
          createdHoursAgo,
          createdAt:
            createdHoursAgo != null
              ? now - createdHoursAgo * 3600 * 1000
              : null,
          isFolder: INVENTORY_FOLDERS.includes(name),
        };
      }
    );
  });
  const invItemsRef = useRef(invItems);
  invItemsRef.current = invItems;
  const [dismissed, setDismissed] = useState({});
  const [pinned, setPinned] = useState({});
  const [landmarks, setLandmarks] = useState(() =>
    LANDMARKS_DATA.map((lm) => ({ ...lm }))
  );
  const [lureState, setLureState] = useState({});
  // Chat composer — ported from the mockup's sendChat (index.html:2320):
  // sent messages per channel key, plus the simulated reply typing state.
  const [chatSent, setChatSent] = useState({});
  const [chatTyping, setChatTyping] = useState(false);
  const [chatTypingWho, setChatTypingWho] = useState("");
  const [toggles, setToggles] = useState(() => {
    const saved = readSavedPreferences();
    const savedToggles =
      saved?.toggles &&
      typeof saved.toggles === "object" &&
      !Array.isArray(saved.toggles)
        ? saved.toggles
        : null;
    const merged = savedToggles
      ? { ...DEFAULT_TOGGLES, ...savedToggles }
      : { ...DEFAULT_TOGGLES };
    let hasExplicitTelemetryOverride =
      typeof savedToggles?.telemetryPaused === "boolean";
    try {
      const storedLargeType = localStorage.getItem(LARGE_TYPE_STORAGE_KEY);
      if (storedLargeType === "true" || storedLargeType === "false") {
        merged.largeType = storedLargeType === "true";
      }
      const storedTelemetryPaused = localStorage.getItem(
        TELEMETRY_PAUSED_STORAGE_KEY
      );
      if (
        storedTelemetryPaused === "true" ||
        storedTelemetryPaused === "false"
      ) {
        merged.telemetryPaused = storedTelemetryPaused === "true";
        hasExplicitTelemetryOverride = true;
      }
    } catch {
      /* ignore storage error */
    }
    if (!hasExplicitTelemetryOverride) {
      merged.telemetryPaused = prefersReducedMotionDefault();
    }
    return merged;
  });
  const togglesRef = useRef(toggles);
  useEffect(() => {
    togglesRef.current = toggles;
  }, [toggles]);
  // Everything the preferences screens expose as a <select>: one flat bag so a
  // new preference is one entry here plus one card, not a new state key each time.
  const [prefs, setPrefs] = useState(() => {
    const saved = readSavedPreferences();
    const savedPrefs =
      saved?.prefs &&
      typeof saved.prefs === "object" &&
      !Array.isArray(saved.prefs)
        ? saved.prefs
        : null;
    let savedVerbosity =
      savedPrefs?.telemetryVerbosity === "simple" ||
      savedPrefs?.telemetryVerbosity === "advanced"
        ? savedPrefs.telemetryVerbosity
        : "simple";
    if (!savedPrefs?.telemetryVerbosity) {
      try {
        const val = localStorage.getItem("telemetryVerbosity");
        if (val === "simple" || val === "advanced") {
          savedVerbosity = val;
        }
      } catch {
        /* ignore storage error */
      }
    }
    return {
      ...DEFAULT_PREFS,
      ...(savedPrefs || {}),
      telemetryVerbosity: savedVerbosity,
    };
  });
  const [parcelAudio, setParcelAudio] = useState(() => {
    const initialVol = parseVolumePref(prefs.volume);
    return {
      url: DECLUTTER_CONTRACTS.parcelAudioBar.defaultVisibleWhenIdle
        ? DEFAULT_PARCEL_AUDIO_URL
        : "",
      title: DECLUTTER_CONTRACTS.parcelAudioBar.defaultVisibleWhenIdle
        ? DEFAULT_PARCEL_AUDIO_TITLE
        : deriveStreamTitle(""),
      status: "stopped",
      meteredPaused: false,
      error: null,
      volume: initialVol,
      muted: initialVol === 0,
      lastNonZeroVolume: initialVol > 0 ? initialVol : 70,
    };
  });
  const [splitPaneVisible, setSplitPaneVisible] = useState(
    () => DECLUTTER_CONTRACTS.splitPane.defaultVisible
  );
  const toggleSplitPaneVisible = useCallback(
    () => setSplitPaneVisible((prev) => !prev),
    []
  );
  const [masterVolume, setMasterVolumeState] = useState(80);
  const [voice, setVoice] = useState(() => ({
    status: "idle",
    mode: "muted",
    pttActive: false,
    error: null,
  }));
  const setVoiceSessionState = useCallback((status) => {
    setVoice((prev) => ({
      ...prev,
      status: status || "idle",
    }));
  }, []);
  const [soundSheetOpen, setSoundSheetOpen] = useState(false);
  const [cacheCleared, setCacheCleared] = useState({});
  const [camPreset, setCamPreset] = useState("ORBIT");
  const [cond, setCond] = useState("normal");
  const [hudOn, setHudOn] = useState({ ...HUD_DEFAULT });
  const [hudPos, setHudPos] = useState({});
  const hudPosRef = useRef(hudPos);
  hudPosRef.current = hudPos;
  const [hudPicker, setHudPicker] = useState(false);
  const [target, setTarget] = useState(null);
  const [targetPicker, setTargetPicker] = useState(false);
  const [navPeek, setNavPeek] = useState(false);
  const [cPad, setCPad] = useState(true);
  const [cHeld, setCHeld] = useState("");
  const [cRun, setCRun] = useState(false);
  const [cCam, setCCam] = useState("ORBIT");
  const [cHdg, setCHdg] = useState(214);
  const [cPitch, setCPitch] = useState(0);
  const [cDrag, setCDrag] = useState(false);
  const cDragRef = useRef(cDrag);
  cDragRef.current = cDrag;
  const [cEdit, setCEdit] = useState(false);
  const [cFlash, setCFlash] = useState("");
  const [cReason, setCReason] = useState("");
  const [cTog, setCTog] = useState({});
  const [rMode, setRMode] = useState("AV");
  // D222 (W12 piece 2): the persistent pane's scope — "both" | "radar" |
  // "map". Cycled by the pane header's ⌘K chip and by the ⌘K shortcut.
  const [paneMode, setPaneMode] = useState("both");
  // D221 amendment: Chat split context pane is opt-in and collapsed by default.
  const [sidePaneVisible, setSidePaneVisible] = useState(false);
  const [rOpen, setROpen] = useState(null);
  const [rMenu, setRMenu] = useState(null);
  const [cDock, setCDock] = useState([
    "fly",
    "sit",
    "snap",
    "mini",
    "inv",
    "home",
    "ao",
    "sun",
  ]);
  const [flOpen, setFlOpen] = useState({
    Chat: true,
    Radar: true,
    Friends: true,
    Inventory: true,
    Map: true,
  });
  const [flMin, setFlMin] = useState({});
  const [flShade, setFlShade] = useState({});
  const [flRect, setFlRect] = useState({});
  const flRectRef = useRef(flRect);
  flRectRef.current = flRect;
  const [flZ, setFlZ] = useState([
    "Map",
    "Inventory",
    "Friends",
    "Radar",
    "Chat",
  ]);
  const [menu, setMenu] = useState(null);
  const [storedAccounts, setStoredAccounts] = useState(() => {
    try {
      const val = localStorage.getItem(LINKPOINT_ACCOUNTS_KEY);
      if (val) {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      /* ignore parse error */
    }
    return DEFAULT_STORED_ACCOUNTS;
  });
  const [selectedAccountId, setSelectedAccountId] = useState(() => {
    return storedAccounts.length > 0 ? storedAccounts[0].id : "";
  });
  const [loginAvatarName, setLoginAvatarNameState] = useState(() => {
    return storedAccounts.length > 0
      ? storedAccounts[0].avatarName
      : "Ruth Resident";
  });
  const [loginPassword, setLoginPasswordState] = useState(() => {
    return storedAccounts.length > 0
      ? unobscureToken(storedAccounts[0].token)
      : "••••••••";
  });
  const [loginMode, setLoginModeState] = useState("grid");
  const [loginGrid, setLoginGridState] = useState("agni");
  const [loginStartLocation, setLoginStartLocationState] = useState(() => {
    return storedAccounts.length > 0
      ? normalizeStartLocationChoice(storedAccounts[0].startLocation)
      : "last";
  });
  const [loginCustomStart, setLoginCustomStartState] = useState(() => {
    return storedAccounts.length > 0 &&
      typeof storedAccounts[0].customStart === "string"
      ? storedAccounts[0].customStart
      : "";
  });
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState(null);
  const [loginAuthPhase, setLoginAuthPhaseState] = useState(
    LOGIN_AUTH_PHASES.IDLE
  );
  const [loginMfaCode, setLoginMfaCodeState] = useState("");
  const [loginMfaTrustDevice, setLoginMfaTrustDeviceState] = useState(false);
  const [loginMfaHash, setLoginMfaHash] = useState("");
  const [loginMfaError, setLoginMfaError] = useState(null);
  const [loginStatusMessage, setLoginStatusMessage] = useState(null);
  const [customGrids, setCustomGrids] = useState([]);
  const [addGrid, setAddGrid] = useState(false);
  const [addGridName, setAddGridName] = useState("");
  const [addGridHost, setAddGridHostState] = useState("");
  const [addGridLookupStatus, setAddGridLookupStatus] = useState("idle");
  const [addGridLookupMessage, setAddGridLookupMessage] = useState("");
  const [addGridInfo, setAddGridInfo] = useState(null);
  const [searchFrom, setSearchFrom] = useState("Friends");
  const [offlineRunning, setOfflineRunning] = useState(true);
  const [offlineUser, setOfflineUser] = useState({
    firstName: "Jane",
    lastName: "Doe",
  });
  const [offlineAccountModal, setOfflineAccountModal] = useState(false);
  const [offlineAccountFirstName, setOfflineAccountFirstName] =
    useState("Jane");
  const [offlineAccountLastName, setOfflineAccountLastName] = useState("Doe");
  const [offlineAccountPassword, setOfflineAccountPassword] = useState("");
  const [oarFile] = useState("A1_Grid_Region_v2.oar");
  const [oarRegionName] = useState("Welcome Island");
  const [oarCoords] = useState("1000, 1000");
  const [oarPrims] = useState(1420);
  const [assetName, setAssetName] = useState("Grass Texture");
  const [assetType, setAssetType] = useState("Texture");
  const [localAssets, setLocalAssets] = useState([
    {
      id: "ast-1",
      name: "Grass Texture 1024",
      type: "Texture",
      size: "2.1 MB",
      uuid: "e84d72a9-1102-4211-9a99-0a8811f3d82a",
    },
    {
      id: "ast-2",
      name: "Ambient Forest Sound",
      type: "Sound",
      size: "512 KB",
      uuid: "f32a0018-912c-491a-b118-2993881023a1",
    },
  ]);
  const [offlineCacheSize, setOfflineCacheSize] = useState(1024);
  const [consoleLevel, setConsoleLevel] = useState("ALL");
  const [consoleQuery, setConsoleQuery] = useState("");
  const [consoleAutoscroll, setConsoleAutoscroll] = useState(true);
  const [consoleLogs, setConsoleLogs] = useState(() =>
    INITIAL_CONSOLE_LOGS.map((entry) => ({ ...entry }))
  );
  const [searchTab, setSearchTab] = useState("FRIENDS");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchState, setSearchState] = useState({});
  const [reconnecting, setReconnecting] = useState(false);
  const [toast, setToast] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [invFilterQuery, setInvFilterQuery] = useState("");
  const [lindenBalance, setLindenBalance] = useState(4250);
  const [exchangeRate, setExchangeRate] = useState(248.5);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());
  const [joystickVector, setJoystickVector] = useState({ x: 0, y: 0 });
  const [currentRegion, setCurrentRegion] = useState(DEFAULT_HOME_REGION);
  const [homeRegion, setHomeRegionState] = useState(DEFAULT_HOME_REGION);
  const [teleportError, setTeleportError] = useState(null);
  const teleportErrorRef = useRef(null);
  teleportErrorRef.current = teleportError;

  // ---- Centralized Recovery State Machine & Async Queries ----------------
  const [recoveryState, setRecoveryState] = useState("idle"); // "idle" | "stopped" | "cancelled" | "detecting" | "reconnecting" | "recovered" | "failed"
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [nextRetryDelay, setNextRetryDelay] = useState(1000);
  const [asyncQueryState, setAsyncQueryState] = useState({
    search: { status: "idle", loading: false, error: null },
    inventory: { status: "idle", loading: false, error: null },
  });

  const recoverySubscribersRef = useRef(new Set());
  const recoveryTimerRef = useRef(null);
  const healthCheckTimerRef = useRef(null);
  const offlineRunningRef = useRef(offlineRunning);
  const userStoppedOfflineRef = useRef(false);

  useEffect(() => {
    offlineRunningRef.current = offlineRunning;
  }, [offlineRunning]);

  const emitRecoveryEvent = useCallback((event) => {
    const payload = { ...event, timestamp: new Date() };
    recoverySubscribersRef.current.forEach((cb) => {
      try {
        cb(payload);
      } catch (err) {
        console.error("Error in recovery event subscriber:", err);
      }
    });
  }, []);

  const subscribeRecoveryEvent = useCallback((cb) => {
    recoverySubscribersRef.current.add(cb);
    return () => {
      recoverySubscribersRef.current.delete(cb);
    };
  }, []);

  const addDiagnosticLog = useCallback((level, tag, msg) => {
    const ts =
      new Date().toLocaleTimeString() +
      "," +
      String(Math.floor(Math.random() * 899 + 100));
    setConsoleLogs((prev) => [...prev, { ts, level, tag, msg }]);
  }, []);
  // Form factor is an implementation concern in the real app. When embedded
  // directly via App.jsx, the app follows its host viewport automatically;
  // hosted preview mode can lock a form factor via setDeviceOverride().
  useEffect(() => {
    if (deviceOverride) return undefined;
    const syncDevice = () => setDevice(deviceForViewport());
    window.addEventListener("resize", syncDevice);
    return () => window.removeEventListener("resize", syncDevice);
  }, [deviceOverride]);

  // ---- timers / drag refs (were plain `this.x` fields on the class) -----
  const eventBusRef = useRef(null);
  if (!eventBusRef.current) {
    eventBusRef.current = new EventBus();
  }
  const isDispatchingLocalRef = useRef(false);
  const themeStateRef = useRef({ layout, palette, customTheme });
  themeStateRef.current = { layout, palette, customTheme };
  const cflRef = useRef(null); // console-nav tap flash timeout
  const clpRef = useRef(null); // console dock long-press-to-edit timeout
  const rlpRef = useRef(null); // radar row long-press timeout
  const lpFiredRef = useRef(false);
  const lxRef = useRef(0);
  const lyRef = useRef(0);
  const loginTimerRef = useRef(null);
  const gridLookupTimerRef = useRef(null);
  const autoFilledGridNameRef = useRef("");
  const searchTimerRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const chatTypingTimerRef = useRef(null); // sendChat typing-pause timeout
  const chatReplyTimerRef = useRef(null); // sendChat simulated-reply timeout
  const pollTimerRef = useRef(null);

  useEffect(
    () => () => {
      clearTimeout(cflRef.current);
      clearTimeout(clpRef.current);
      clearTimeout(rlpRef.current);
      clearTimeout(loginTimerRef.current);
      clearTimeout(gridLookupTimerRef.current);
      clearTimeout(searchTimerRef.current);
      clearTimeout(reconnectTimerRef.current);
      clearTimeout(toastTimerRef.current);
      clearTimeout(recoveryTimerRef.current);
      clearInterval(pollTimerRef.current);
      clearInterval(healthCheckTimerRef.current);
    },
    []
  );

  // ---- background 30-second balance polling & sync -----------------------
  useEffect(() => {
    const pollInterval = setInterval(() => {
      setLastSyncedAt(new Date());
    }, 30000);
    pollTimerRef.current = pollInterval;
    return () => clearInterval(pollInterval);
  }, []);

  // ---- transient acknowledgement toast (notify) --------------------------
  // Ported from the mockup's `notify(msg)` — the shared feedback channel for
  // actions that don't have a more specific effect (dialog buttons, header
  // icons, map/profile/inventory taps, …).
  const notify = useCallback((msg) => {
    clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(""), 2200);
  }, []);

  const announce = useCallback((msg) => {
    setAnnouncement(msg);
  }, []);

  const getBackoffDelay = useCallback((attempt) => {
    return Math.min(1000 * Math.pow(2, Math.max(0, attempt - 1)), 16000);
  }, []);

  const cancelRecovery = useCallback(() => {
    clearTimeout(recoveryTimerRef.current);
    recoveryTimerRef.current = null;
    setRecoveryState("cancelled");
    setReconnectAttempts(0);
    addDiagnosticLog(
      "INFO",
      "[RECOVERY SERVICE]",
      "Recovery sequence cancelled by resident."
    );
    notify("Auto-reconnection cancelled.");
    emitRecoveryEvent({ type: "RECOVERY_CANCELLED" });
  }, [addDiagnosticLog, notify, emitRecoveryEvent]);

  const resetRecovery = useCallback(() => {
    clearTimeout(recoveryTimerRef.current);
    recoveryTimerRef.current = null;
    setRecoveryState("idle");
    setReconnectAttempts(0);
    setNextRetryDelay(1000);
    emitRecoveryEvent({ type: "RECOVERY_RESET" });
  }, [emitRecoveryEvent]);

  const attemptReconnection = useCallback(
    (attemptNum) => {
      clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
      setReconnectAttempts(attemptNum);
      setRecoveryState("reconnecting");
      const delay = getBackoffDelay(attemptNum);
      setNextRetryDelay(delay);

      addDiagnosticLog(
        "INFO",
        "[RECOVERY SERVICE]",
        "Auto-reconnect attempt #" + attemptNum + " pinging 127.0.0.1:9000..."
      );
      emitRecoveryEvent({
        type: "RECONNECT_ATTEMPT",
        attempt: attemptNum,
        delay,
      });

      const isOnline = offlineRunningRef.current;

      if (isOnline) {
        setRecoveryState("recovered");
        setReconnectAttempts(0);
        addDiagnosticLog(
          "INFO",
          "[RECOVERY SERVICE]",
          "Reconnection successful on attempt #" +
            attemptNum +
            ". Server 127.0.0.1:9000 reachable."
        );
        notify("Reconnected to OpenSim local grid.");
        emitRecoveryEvent({ type: "RECOVERY_SUCCESS", attempt: attemptNum });

        recoveryTimerRef.current = setTimeout(() => {
          recoveryTimerRef.current = null;
          setRecoveryState("idle");
        }, 2000);
      } else {
        if (attemptNum < 5) {
          addDiagnosticLog(
            "WARN",
            "[RECOVERY SERVICE]",
            "Attempt #" +
              attemptNum +
              " failed (connection refused). Next retry in " +
              delay / 1000 +
              "s."
          );

          recoveryTimerRef.current = setTimeout(() => {
            attemptReconnection(attemptNum + 1);
          }, delay);
        } else {
          setRecoveryState("failed");
          addDiagnosticLog(
            "ERROR",
            "[RECOVERY SERVICE]",
            "Max reconnection attempts (" +
              attemptNum +
              ") reached. Local server offline."
          );
          notify(
            "Unable to reconnect to the local OpenSim server after " +
              attemptNum +
              " attempts."
          );
          emitRecoveryEvent({ type: "RECOVERY_FAILED", attempt: attemptNum });
        }
      }
    },
    [getBackoffDelay, addDiagnosticLog, notify, emitRecoveryEvent]
  );

  const retryReconnection = useCallback(() => {
    clearTimeout(recoveryTimerRef.current);
    recoveryTimerRef.current = null;
    userStoppedOfflineRef.current = false;
    if (!offlineRunningRef.current) {
      offlineRunningRef.current = true;
      setOfflineRunning(true);
    }
    attemptReconnection(1);
  }, [attemptReconnection]);

  const triggerRecovery = useCallback(
    (reason = "Local OpenSim server disconnected") => {
      clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
      setRecoveryState("detecting");
      addDiagnosticLog(
        "WARN",
        "[RECOVERY SERVICE]",
        reason + " - Initiating exponential backoff recovery."
      );
      notify(reason + ". Attempting to reconnect...");
      emitRecoveryEvent({ type: "RECOVERY_STARTED", reason });

      recoveryTimerRef.current = setTimeout(() => {
        attemptReconnection(1);
      }, 500);
    },
    [addDiagnosticLog, notify, emitRecoveryEvent, attemptReconnection]
  );

  // ---- background health check poller (Requirement 2) -------------------
  useEffect(() => {
    if (recoveryState === "stopped" || recoveryState === "cancelled") {
      clearInterval(healthCheckTimerRef.current);
      healthCheckTimerRef.current = null;
      return undefined;
    }

    const healthPoller = setInterval(() => {
      const isOnline = offlineRunningRef.current;
      if (
        !isOnline &&
        !userStoppedOfflineRef.current &&
        recoveryState === "idle"
      ) {
        triggerRecovery("OpenSim endpoint unreachable");
      }
    }, 3000);
    healthCheckTimerRef.current = healthPoller;
    return () => {
      clearInterval(healthPoller);
      if (healthCheckTimerRef.current === healthPoller) {
        healthCheckTimerRef.current = null;
      }
    };
  }, [recoveryState, triggerRecovery]);

  // ---- Centralized Async Query Manager (Requirement 4) ------------------
  const runAsyncQuery = useCallback(
    (queryKey, queryFn, timeoutMs = 2500) => {
      setAsyncQueryState((prev) => ({
        ...prev,
        [queryKey]: { status: "loading", loading: true, error: null },
      }));
      emitRecoveryEvent({ type: "ASYNC_QUERY_STARTED", queryKey });

      return new Promise((resolve, reject) => {
        let isSettled = false;

        const timer = setTimeout(() => {
          if (isSettled) return;
          isSettled = true;
          setAsyncQueryState((prev) => ({
            ...prev,
            [queryKey]: {
              status: "timeout",
              loading: false,
              error: "Query timed out after " + timeoutMs + "ms",
            },
          }));
          addDiagnosticLog(
            "WARN",
            "[ASYNC QUERY]",
            queryKey +
              " query timed out (" +
              timeoutMs +
              "ms). Recovery state injected."
          );
          notify(
            "[Query Timeout] " +
              queryKey +
              " query timed out. Injected recovery fallback."
          );
          emitRecoveryEvent({ type: "ASYNC_QUERY_TIMEOUT", queryKey });
          reject(new Error("Query timed out"));
        }, timeoutMs);

        try {
          const resultPromise =
            typeof queryFn === "function"
              ? queryFn()
              : Promise.resolve(queryFn);
          Promise.resolve(resultPromise)
            .then((res) => {
              if (isSettled) return;
              isSettled = true;
              clearTimeout(timer);
              setAsyncQueryState((prev) => ({
                ...prev,
                [queryKey]: {
                  status: "success",
                  loading: false,
                  error: null,
                  data: res,
                },
              }));
              emitRecoveryEvent({ type: "ASYNC_QUERY_SUCCESS", queryKey });
              resolve(res);
            })
            .catch((err) => {
              if (isSettled) return;
              isSettled = true;
              clearTimeout(timer);
              const errStr = err?.message || "Async query error";
              setAsyncQueryState((prev) => ({
                ...prev,
                [queryKey]: { status: "error", loading: false, error: errStr },
              }));
              addDiagnosticLog(
                "ERROR",
                "[ASYNC QUERY]",
                queryKey + " query failed: " + errStr
              );
              notify("[Query Error] " + queryKey + ": " + errStr);
              emitRecoveryEvent({
                type: "ASYNC_QUERY_ERROR",
                queryKey,
                error: errStr,
              });
              reject(err);
            });
        } catch (err) {
          if (isSettled) return;
          isSettled = true;
          clearTimeout(timer);
          const errStr = err?.message || "Execution exception";
          setAsyncQueryState((prev) => ({
            ...prev,
            [queryKey]: { status: "error", loading: false, error: errStr },
          }));
          emitRecoveryEvent({
            type: "ASYNC_QUERY_ERROR",
            queryKey,
            error: errStr,
          });
          reject(err);
        }
      });
    },
    [addDiagnosticLog, notify, emitRecoveryEvent]
  );

  const retryAsyncQuery = useCallback(
    (queryKey, queryFn, timeoutMs) => {
      return runAsyncQuery(queryKey, queryFn, timeoutMs);
    },
    [runAsyncQuery]
  );

  const saveTheme = useCallback(() => {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(customTheme));
    notify("Theme saved to this device.");
  }, [customTheme, notify]);
  const downloadTheme = useCallback(() => {
    const blob = new Blob([JSON.stringify(customTheme, null, 2)], {
      type: "application/json",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${
      customTheme.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "linkpoint-theme"
    }.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify("Theme JSON exported.");
  }, [customTheme, notify]);
  const shareTheme = useCallback(async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("theme", encodeSharedTheme(customTheme));
    try {
      await navigator.clipboard.writeText(url.toString());
      notify("Share link copied.");
    } catch {
      window.prompt("Copy this theme link", url.toString());
    }
  }, [customTheme, notify]);

  // ---- derived lookups (T()/D()/navMode()) -------------------------------
  const T = useCallback(() => {
    const L = resolveLayout(layout),
      P = resolvePalette(palette);
    return {
      name: L.name + " / " + P.name,
      nav: L.nav,
      font: L.font,
      dfont: L.dfont,
      note: L.note + "   Colour pack: " + P.note + ".",
      v: { ...P.c, ...L.s },
    };
  }, [layout, palette]);

  const D = useCallback(() => DEVICES[device], [device]);

  const navMode = useCallback(() => {
    const t = T(),
      d = D();
    if (d.desk) return "floaters";
    if (d.keypad) return "tabs";
    if (t.nav === "SWEEP") return "sweep";
    if (d.split) return "rail";
    return t.nav === "TILES"
      ? "tiles"
      : t.nav === "RAIL" && d.w > 700
        ? "rail"
        : "tabs";
  }, [T, D]);

  // ---- simple setters (set/setTab/dismiss/toggleSetting/pin/cycle) ------
  const setTab = useCallback(
    (scr, v) => setTabs((s) => ({ ...s, [scr]: v })),
    []
  );
  const dismiss = useCallback(
    (key) => setDismissed((s) => ({ ...s, [key]: true })),
    []
  );
  const setTelemetryPaused = useCallback(
    (nextPaused) => {
      const resolved = Boolean(nextPaused);
      togglesRef.current = { ...togglesRef.current, telemetryPaused: resolved };
      setToggles((s) => ({ ...s, telemetryPaused: resolved }));
      try {
        localStorage.setItem(TELEMETRY_PAUSED_STORAGE_KEY, String(resolved));
      } catch {
        /* ignore storage error */
      }
      announce(resolved ? "Live telemetry paused" : "Live telemetry resumed");
    },
    [announce]
  );
  const toggleTelemetryPaused = useCallback(() => {
    setTelemetryPaused(!togglesRef.current.telemetryPaused);
  }, [setTelemetryPaused]);
  const toggleSetting = useCallback(
    (key) => {
      if (key === "telemetryPaused") {
        setTelemetryPaused(!togglesRef.current.telemetryPaused);
        return;
      }
      setToggles((s) => {
        const nextVal = !s[key];
        if (key === "largeType") {
          try {
            localStorage.setItem(LARGE_TYPE_STORAGE_KEY, String(nextVal));
          } catch {
            /* ignore storage error */
          }
        }
        return { ...s, [key]: nextVal };
      });
    },
    [setTelemetryPaused]
  );
  const setTelemetryVerbosity = useCallback((mode) => {
    const validMode = mode === "advanced" ? "advanced" : "simple";
    setPrefs((s) => ({ ...s, telemetryVerbosity: validMode }));
    try {
      localStorage.setItem("telemetryVerbosity", validMode);
    } catch {
      /* ignore storage error */
    }
  }, []);

  // D222 (W12 piece 2): cycle the persistent pane's scope
  // both → radar → map → both.
  const cyclePaneMode = useCallback(() => {
    setPaneMode((m) =>
      m === "radar" ? "map" : m === "map" ? "both" : "radar"
    );
  }, []);
  const toggleSidePaneVisible = useCallback(() => {
    setSidePaneVisible((visible) => !visible);
  }, []);
  const setPref = useCallback(
    (key, v) => {
      if (key === "telemetryVerbosity") {
        setTelemetryVerbosity(v);
      } else {
        setPrefs((s) => ({ ...s, [key]: v }));
        if (key === "volume") {
          const parsedVol = parseVolumePref(v);
          setParcelAudio((prev) => ({
            ...prev,
            volume: parsedVol,
            muted: parsedVol === 0,
            lastNonZeroVolume:
              parsedVol > 0 ? parsedVol : prev.lastNonZeroVolume,
          }));
        }
      }
    },
    [setTelemetryVerbosity]
  );
  const setParcelAudioUrl = useCallback((url) => {
    const nextUrl = String(url ?? "");
    const trimmed = nextUrl.trim();
    setParcelAudio((prev) => ({
      ...prev,
      url: nextUrl,
      title: deriveStreamTitle(trimmed),
      error: null,
      status: !trimmed
        ? "stopped"
        : prev.status === "error"
          ? "stopped"
          : prev.status,
    }));
  }, []);
  const setParcelAudioStatus = useCallback((status, error = null) => {
    setParcelAudio((prev) => ({
      ...prev,
      status,
      error: error || null,
    }));
  }, []);
  const setParcelAudioVolume = useCallback((volume) => {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(volume) || 0)));
    setParcelAudio((prev) => ({
      ...prev,
      volume: clamped,
      muted: clamped === 0,
      lastNonZeroVolume: clamped > 0 ? clamped : prev.lastNonZeroVolume,
    }));
    setPrefs((s) => ({
      ...s,
      volume: clamped === 0 ? "Muted" : `${clamped}%`,
    }));
  }, []);
  const toggleParcelAudioMute = useCallback(() => {
    setParcelAudio((prev) => {
      const nextMuted = !prev.muted;
      const nextVolume = nextMuted
        ? 0
        : prev.volume > 0
          ? prev.volume
          : prev.lastNonZeroVolume || 70;
      setPrefs((s) => ({
        ...s,
        volume: nextMuted || nextVolume === 0 ? "Muted" : `${nextVolume}%`,
      }));
      return {
        ...prev,
        muted: nextMuted,
        volume: nextMuted ? prev.volume : nextVolume,
        lastNonZeroVolume:
          prev.volume > 0 ? prev.volume : prev.lastNonZeroVolume,
      };
    });
  }, []);
  const setMasterVolume = useCallback((volume) => {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(volume) || 0)));
    setMasterVolumeState(clamped);
  }, []);
  const setVoiceStatus = useCallback((status, error = null) => {
    setVoice((prev) => ({
      ...prev,
      status,
      error: error || null,
      pttActive:
        status === "idle" || status === "failed" ? false : prev.pttActive,
    }));
  }, []);
  const setVoiceMode = useCallback((mode) => {
    setVoice((prev) => ({
      ...prev,
      mode,
      pttActive: mode === "ptt" ? prev.pttActive : false,
    }));
  }, []);
  const setVoicePttActive = useCallback((pttActive) => {
    setVoice((prev) => ({
      ...prev,
      pttActive: Boolean(pttActive),
    }));
  }, []);
  const pin = useCallback(
    (key) => setPinned((s) => ({ ...s, [key]: !s[key] })),
    []
  );
  const respondLure = useCallback(
    (lureId, response, regionName, coords) => {
      setLureState((s) => ({ ...s, [lureId]: response }));
      if (response === "accepted") {
        if (loginMode === "offline") {
          notify("Cannot accept teleport lure while offline");
        } else {
          notify(
            `Teleporting to ${regionName || "destination"} ${coords || ""}…`
          );
          setScreen("Map");
        }
      } else {
        notify("Teleport lure declined");
      }
    },
    [loginMode, notify]
  );
  const dismissTeleportError = useCallback(() => {
    setTeleportError(null);
  }, []);

  const setHomeRegion = useCallback(
    (name, coords) => {
      const nextHome = {
        name: name || currentRegion.name || DEFAULT_HOME_REGION.name,
        coords: coords || currentRegion.coords || DEFAULT_HOME_REGION.coords,
      };
      setHomeRegionState(nextHome);
      notify(`Home location set to ${nextHome.name} ${nextHome.coords}`);
      announce(`Home location updated to ${nextHome.name}`);
    },
    [currentRegion, notify, announce]
  );

  const teleportToRegion = useCallback(
    (regionName, coords, options = {}) => {
      const targetName = String(regionName || "region").trim();
      const attempt = options.retryAttempt || 1;

      if (loginMode === "offline" && !options.isHomeFallback) {
        const errPayload = {
          id: Date.now(),
          code: "CLIENT_OFFLINE",
          title: "Grid Disconnected",
          reason:
            "Cannot teleport while offline. Reconnect to the grid or teleport home.",
          region: targetName,
          coords: coords || "<128, 128, 26>",
          status: "offline",
          attempt,
          timestamp: new Date().toISOString(),
        };
        setTeleportError(errPayload);
        addDiagnosticLog(
          "WARN",
          "[TELEPORT]",
          `Teleport to ${targetName} blocked: client offline.`
        );
        notify("Cannot teleport while offline");
        announce(
          `Teleport failed: cannot teleport to ${targetName} while offline`
        );
        return { ok: false, error: errPayload };
      }

      const health = checkRegionHealth(targetName, coords, options);
      if (!health.healthy) {
        const errPayload = {
          id: Date.now(),
          code: health.code,
          title: health.title,
          reason: health.reason,
          region: health.region,
          coords: health.coords,
          status: health.status,
          attempt,
          timestamp: new Date().toISOString(),
        };
        setTeleportError(errPayload);
        addDiagnosticLog(
          "WARN",
          "[TELEPORT]",
          `Pre-check failed for ${health.region} (${health.code}): ${health.reason}`
        );
        notify(`Teleport failed: ${health.title} (${health.region})`);
        announce(`Teleport failed to ${health.region}: ${health.reason}`);
        return { ok: false, error: errPayload };
      }

      setTeleportError(null);
      setCurrentRegion({
        name: health.region,
        coords: health.coords,
      });
      addDiagnosticLog(
        "INFO",
        "[TELEPORT]",
        `Region pre-check passed for ${health.region} ${health.coords}. Initiating transfer.`
      );
      notify(`Teleporting to ${regionName || "region"} ${coords || ""}…`);
      announce(`Teleporting to ${health.region} ${health.coords}`);
      setScreen("Map");
      return { ok: true, region: health.region, coords: health.coords };
    },
    [loginMode, addDiagnosticLog, notify, announce]
  );

  const retryTeleport = useCallback(() => {
    const err = teleportErrorRef.current;
    if (!err) return { ok: false };
    return teleportToRegion(err.region, err.coords, {
      retryAttempt: (err.attempt || 1) + 1,
    });
  }, [teleportToRegion]);

  const teleportHome = useCallback(() => {
    const home = homeRegion || DEFAULT_HOME_REGION;
    setTeleportError(null);
    setCurrentRegion({ name: home.name, coords: home.coords });
    addDiagnosticLog(
      "INFO",
      "[TELEPORT]",
      `Teleport Home fallback dispatched to ${home.name} ${home.coords}.`
    );
    notify(`Teleporting Home to ${home.name} ${home.coords}…`);
    announce(`Teleporting home to ${home.name}`);
    setScreen("Map");
    return { ok: true, region: home.name, coords: home.coords };
  }, [homeRegion, addDiagnosticLog, notify, announce]);
  const teleportToAvatar = useCallback(
    (avatarName) => {
      if (loginMode === "offline") {
        notify("Cannot teleport to avatar while offline");
        return;
      }
      notify(`Teleporting to avatar ${avatarName || "resident"}…`);
    },
    [loginMode, notify]
  );
  const savePreferences = useCallback(() => {
    try {
      localStorage.setItem(
        LINKPOINT_PREFS_KEY,
        JSON.stringify({ prefs, toggles, dense })
      );
      if (prefs.telemetryVerbosity) {
        localStorage.setItem("telemetryVerbosity", prefs.telemetryVerbosity);
      }
      localStorage.setItem(
        TELEMETRY_PAUSED_STORAGE_KEY,
        String(Boolean(toggles.telemetryPaused))
      );
      notify("Preferences saved to local storage");
      return true;
    } catch {
      notify("Unable to save preferences: browser storage unavailable");
      return false;
    }
  }, [prefs, toggles, dense, notify]);

  const applySettingsSnapshot = useCallback(
    (snapshot, message) => {
      if (!snapshot || typeof snapshot !== "object") return false;
      const nextPrefs = snapshot.prefs ?? prefs;
      const nextToggles = snapshot.toggles ?? toggles;
      const nextDense =
        typeof snapshot.dense === "boolean" ? snapshot.dense : dense;
      setPrefs(nextPrefs);
      setToggles(nextToggles);
      setDense(nextDense);
      if (Array.isArray(snapshot.customGrids)) {
        setCustomGrids(snapshot.customGrids);
      }
      try {
        localStorage.setItem(
          LINKPOINT_PREFS_KEY,
          JSON.stringify({
            prefs: nextPrefs,
            toggles: nextToggles,
            dense: nextDense,
          })
        );
      } catch {
        /* ignore storage error */
      }
      if (message) {
        notify(message);
      }
      return true;
    },
    [prefs, toggles, dense, notify]
  );
  const sendChat = useCallback((channelKey, replier, text) => {
    // Ported from the mockup's sendChat(channelKey, replier) (index.html:2320):
    // plain Enter sends (composeKeyDown, index.html:3583). The "⌘↩ sends"
    // label was wrong in both renderers — no modifier is checked anywhere —
    // so the label now reads "↩ sends".
    const trimmed = (text || "").trim();
    if (!trimmed) return;
    setChatSent((s) => ({
      ...s,
      [channelKey]: (s[channelKey] || []).concat([
        { ts: chatClock(), sender: "Ruth Resident", text: trimmed, me: true },
      ]),
    }));
    clearTimeout(chatTypingTimerRef.current);
    clearTimeout(chatReplyTimerRef.current);
    chatTypingTimerRef.current = setTimeout(() => {
      setChatTyping(true);
      setChatTypingWho(replier);
      chatReplyTimerRef.current = setTimeout(() => {
        const reply =
          CHAT_REPLIES[Math.floor(Math.random() * CHAT_REPLIES.length)];
        setChatTyping(false);
        setChatSent((s) => ({
          ...s,
          [channelKey]: (s[channelKey] || []).concat([
            { ts: chatClock(), sender: replier, text: reply },
          ]),
        }));
      }, 1300);
    }, 550);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(chatTypingTimerRef.current);
      clearTimeout(chatReplyTimerRef.current);
    },
    []
  );
  const toggleLandmarkPin = useCallback((lmId) => {
    setLandmarks((prev) =>
      prev.map((lm) => (lm.id === lmId ? { ...lm, pinned: !lm.pinned } : lm))
    );
  }, []);

  const saveLandmark = useCallback(
    (name) => {
      const k = name.toLowerCase().replace(/[^a-z0-9]+/g, "");
      setPinned((s) => {
        const isPinned = !s[k];
        notify(
          isPinned
            ? `Landmark saved to Inventory: ${name}`
            : `Landmark removed: ${name}`
        );
        return { ...s, [k]: isPinned };
      });
    },
    [notify]
  );

  // ---- login (setLoginMode/setLoginGrid/connectLogin) --------------------
  const setLoginAvatarName = useCallback(
    (name) => {
      setLoginAvatarNameState(name);
      setSelectedAccountId((currId) => {
        const match = storedAccounts.find((a) => a.id === currId);
        if (match && match.avatarName !== name) {
          return "";
        }
        return currId;
      });
    },
    [storedAccounts]
  );

  const setLoginPassword = useCallback(
    (pass) => {
      setLoginPasswordState(pass);
      setSelectedAccountId((currId) => {
        const match = storedAccounts.find((a) => a.id === currId);
        if (match && unobscureToken(match.token) !== pass) {
          return "";
        }
        return currId;
      });
    },
    [storedAccounts]
  );

  const selectAccountProfile = useCallback(
    (accId) => {
      setSelectedAccountId(accId);
      if (!accId) return;
      const match = storedAccounts.find((a) => a.id === accId);
      if (match) {
        setLoginAvatarNameState(match.avatarName || "");
        setLoginPasswordState(unobscureToken(match.token) || "");
        if (match.gridKey) {
          setLoginGridState(match.gridKey);
        }
        setLoginStartLocationState(
          normalizeStartLocationChoice(match.startLocation)
        );
        setLoginCustomStartState(
          typeof match.customStart === "string" ? match.customStart : ""
        );
        setLoginError(null);
      }
    },
    [storedAccounts]
  );

  const saveAccountProfile = useCallback(
    (customLabel) => {
      const avatarName = (loginAvatarName || "").trim();
      const password = loginPassword || "";
      const gridKey = loginGrid || "agni";
      const startLocation = normalizeStartLocationChoice(loginStartLocation);
      const customStart =
        startLocation === "custom" ? (loginCustomStart || "").trim() : "";

      if (!avatarName) {
        notify("Avatar Name is required to save a profile.");
        return null;
      }

      const gridObj = GRIDS.concat(customGrids).find((g) => g.key === gridKey);
      const gridLabel = gridObj ? gridObj.label : gridKey;
      const label =
        (customLabel || "").trim() || `${avatarName} (${gridLabel})`;

      let existingIndex = storedAccounts.findIndex(
        (a) =>
          a.id === selectedAccountId ||
          (a.avatarName === avatarName && a.gridKey === gridKey)
      );

      let updatedAccounts;
      let savedId;

      if (existingIndex >= 0) {
        savedId = storedAccounts[existingIndex].id;
        const updatedAcc = {
          ...storedAccounts[existingIndex],
          profileLabel: label,
          avatarName,
          gridKey,
          token: obscureToken(password),
          startLocation,
          customStart,
        };
        updatedAccounts = [...storedAccounts];
        updatedAccounts[existingIndex] = updatedAcc;
      } else {
        savedId = "acc-" + Date.now();
        const newAcc = {
          id: savedId,
          profileLabel: label,
          avatarName,
          gridKey,
          token: obscureToken(password),
          startLocation,
          customStart,
        };
        updatedAccounts = [...storedAccounts, newAcc];
      }

      setStoredAccounts(updatedAccounts);
      setSelectedAccountId(savedId);

      try {
        localStorage.setItem(
          LINKPOINT_ACCOUNTS_KEY,
          JSON.stringify(updatedAccounts)
        );
      } catch (err) {
        console.warn("Failed to write accounts to LocalStorage:", err);
      }

      notify(`Saved profile: ${label}`);
      return savedId;
    },
    [
      loginAvatarName,
      loginPassword,
      loginGrid,
      loginStartLocation,
      loginCustomStart,
      selectedAccountId,
      storedAccounts,
      customGrids,
      notify,
    ]
  );

  const removeAccountProfile = useCallback(
    (accId) => {
      const targetId = accId || selectedAccountId;
      if (!targetId) return;

      const targetAcc = storedAccounts.find((a) => a.id === targetId);
      const updatedAccounts = storedAccounts.filter((a) => a.id !== targetId);

      setStoredAccounts(updatedAccounts);

      try {
        localStorage.setItem(
          LINKPOINT_ACCOUNTS_KEY,
          JSON.stringify(updatedAccounts)
        );
      } catch (err) {
        console.warn("Failed to write accounts to LocalStorage:", err);
      }

      if (selectedAccountId === targetId) {
        setSelectedAccountId("");
        setLoginAvatarNameState("");
        setLoginPasswordState("");
        setLoginStartLocationState("last");
        setLoginCustomStartState("");
      }

      notify(`Removed profile: ${targetAcc?.profileLabel || targetId}`);
    },
    [selectedAccountId, storedAccounts, notify]
  );

  // All known grids: the built-in Second Life / OpenSim presets plus
  // whatever the resident has added themselves this session.
  const allGrids = useCallback(() => GRIDS.concat(customGrids), [customGrids]);
  const setLoginMode = useCallback(
    (m) => {
      if (loginBusy) return;
      setLoginModeState(m);
      setLoginError(null);
      setLoginMfaError(null);
      setLoginStatusMessage(null);
      setLoginAuthPhaseState(LOGIN_AUTH_PHASES.IDLE);
      setLoginMfaCodeState("");
    },
    [loginBusy]
  );
  const setLoginGrid = useCallback(
    (gridKey) => {
      if (loginBusy) return;
      setLoginGridState(gridKey);
      setLoginError(null);
      setLoginMfaError(null);
      setLoginStatusMessage(null);
      setLoginAuthPhaseState(LOGIN_AUTH_PHASES.IDLE);
      setLoginMfaCodeState("");
    },
    [loginBusy]
  );
  const setLoginMfaCode = useCallback((raw) => {
    setLoginMfaCodeState(filterMfaCode(raw));
    setLoginMfaError(null);
  }, []);
  const setLoginStartLocation = useCallback((loc) => {
    setLoginStartLocationState(normalizeStartLocationChoice(loc));
    setLoginError(null);
  }, []);
  const setLoginCustomStart = useCallback((val) => {
    setLoginCustomStartState(val);
    setLoginError(null);
  }, []);
  const setLoginMfaTrustDevice = useCallback((trusted) => {
    setLoginMfaTrustDeviceState(Boolean(trusted));
  }, []);
  const cancelMfaChallenge = useCallback(() => {
    if (loginBusy) return;
    setLoginAuthPhaseState(LOGIN_AUTH_PHASES.IDLE);
    setLoginMfaCodeState("");
    setLoginMfaError(null);
    setLoginStatusMessage(null);
    setLoginError(null);
  }, [loginBusy]);
  const triggerLoginAuthPhase = useCallback(
    (phase, customMessage) => {
      clearTimeout(loginTimerRef.current);
      const grid = allGrids().find((g) => g.key === loginGrid) || GRIDS[0];
      if (phase === LOGIN_AUTH_PHASES.CONNECTING) {
        setLoginBusy(true);
        setLoginAuthPhaseState(LOGIN_AUTH_PHASES.CONNECTING);
        setLoginError(null);
        setLoginMfaError(null);
        setLoginStatusMessage(customMessage || `Connecting to ${grid.label}…`);
        return;
      }
      setLoginBusy(false);
      setLoginAuthPhaseState(phase || LOGIN_AUTH_PHASES.IDLE);
      if (phase === LOGIN_AUTH_PHASES.MFA_REQUIRED) {
        setLoginError(null);
        setLoginMfaError(null);
        setLoginStatusMessage(
          customMessage ||
            `Two-factor authentication is required for ${grid.label}. Enter the code from your authenticator app.`
        );
      } else if (phase === LOGIN_AUTH_PHASES.MFA_FAILED) {
        setLoginError(null);
        setLoginMfaError(
          customMessage ||
            "Authenticator code was rejected. Check the code and try again."
        );
        setLoginStatusMessage(
          `Verification failed on ${grid.label}. Enter a fresh authenticator code.`
        );
      } else if (phase === LOGIN_AUTH_PHASES.BAD_CREDENTIALS) {
        setLoginMfaError(null);
        setLoginStatusMessage(null);
        setLoginError(
          customMessage ||
            `Invalid avatar name or password for ${grid.label}. Check your credentials or reset your password.`
        );
      } else if (phase === LOGIN_AUTH_PHASES.ERROR) {
        setLoginMfaError(null);
        setLoginStatusMessage(null);
        setLoginError(
          customMessage ||
            "Unable to reach " +
              grid.host +
              " — check your connection and try again."
        );
      } else {
        setLoginError(null);
        setLoginMfaError(null);
        setLoginStatusMessage(customMessage || null);
      }
    },
    [allGrids, loginGrid]
  );
  const applyJoinCredentials = useCallback(
    ({ username, password }) => {
      if (!username || !password) return;
      setSelectedAccountId("");
      setLoginAvatarNameState(username);
      setLoginPasswordState(password);
      setLoginError(null);
      setLoginMfaError(null);
      setLoginAuthPhaseState(LOGIN_AUTH_PHASES.IDLE);
      setLoginMfaCodeState("");
      setLoginStatusMessage(
        `Account ${username} is ready. Select Connect to Grid to sign in.`
      );
      notify(`Prefilled login for ${username}`);
    },
    [notify]
  );

  // ---- login: add a custom grid ------------------------------------------
  // A resident can point the viewer at any OpenSim grid, not just the
  // built-in presets — supports single-URI /get_grid_info lookup with
  // host-derived fallback naming when metadata is unavailable.
  const resetAddGridLookup = useCallback(() => {
    clearTimeout(gridLookupTimerRef.current);
    setAddGridLookupStatus("idle");
    setAddGridLookupMessage("");
    setAddGridInfo(null);
  }, []);

  const setAddGridHost = useCallback(
    (value) => {
      setAddGridHostState(value);
      const prevAutoFilled = autoFilledGridNameRef.current;
      if (prevAutoFilled) {
        autoFilledGridNameRef.current = "";
        setAddGridName((prev) => (prev === prevAutoFilled ? "" : prev));
      }
      resetAddGridLookup();
    },
    [resetAddGridLookup]
  );

  const openAddGrid = useCallback(() => {
    if (loginBusy) return;
    autoFilledGridNameRef.current = "";
    setAddGrid(true);
    setAddGridName("");
    setAddGridHostState("");
    resetAddGridLookup();
  }, [loginBusy, resetAddGridLookup]);

  const cancelAddGrid = useCallback(() => {
    autoFilledGridNameRef.current = "";
    resetAddGridLookup();
    setAddGrid(false);
  }, [resetAddGridLookup]);

  const fetchCustomGridInfo = useCallback(() => {
    clearTimeout(gridLookupTimerRef.current);
    const parsed = normalizeGridUri(addGridHost);
    if (!parsed.ok) {
      setAddGridLookupStatus("error");
      setAddGridLookupMessage(parsed.error);
      setAddGridInfo(null);
      return;
    }

    setAddGridLookupStatus("loading");
    setAddGridLookupMessage(
      "Fetching /get_grid_info from " + parsed.infoUrl + "…"
    );
    setAddGridInfo(null);

    const requestedUri = addGridHost;
    gridLookupTimerRef.current = setTimeout(() => {
      const result = lookupGridInfoFixture(requestedUri);
      setAddGridLookupStatus(result.status);
      setAddGridLookupMessage(result.message);
      setAddGridInfo(result.gridInfo);
      if (result.status === "success" && result.gridInfo) {
        const discoveredName =
          result.gridInfo.gridName ||
          result.gridInfo.gridNick ||
          result.fallbackName;
        if (discoveredName) {
          autoFilledGridNameRef.current = discoveredName;
          setAddGridName(discoveredName);
        }
        if (result.normalizedUri) setAddGridHostState(result.normalizedUri);
      }
    }, 180);
  }, [addGridHost]);

  const saveCustomGrid = useCallback(() => {
    const parsed = normalizeGridUri(addGridHost);
    if (!parsed.ok) {
      setAddGridLookupStatus("error");
      setAddGridLookupMessage(parsed.error);
      notify(parsed.error);
      return;
    }
    const resolvedName =
      addGridName.trim() ||
      addGridInfo?.gridName ||
      addGridInfo?.gridNick ||
      parsed.fallbackName;
    const resolvedHost = addGridInfo?.loginUrl || parsed.normalizedUri;
    const key =
      "custom-" +
      resolvedName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 24) +
      "-" +
      (customGrids.length + 1);
    setCustomGrids((g) =>
      g.concat([
        {
          key,
          label: resolvedName,
          host: resolvedHost,
          gridInfo: addGridInfo || null,
        },
      ])
    );
    setLoginGridState(key);
    autoFilledGridNameRef.current = "";
    resetAddGridLookup();
    setAddGrid(false);
    notify("Added grid — " + resolvedName);
  }, [
    addGridName,
    addGridHost,
    addGridInfo,
    customGrids,
    notify,
    resetAddGridLookup,
  ]);

  // ---- resident search (searchAdd) ----------------------------------------
  const searchAdd = useCallback((name) => {
    setSearchState((s) => ({ ...s, [name]: "sending" }));
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(
      () => setSearchState((s) => ({ ...s, [name]: "sent" })),
      700
    );
  }, []);

  // ---- cache management ---------------------------------------------------
  const clearCache = useCallback(
    (key, name) => {
      setCacheCleared((c) => ({ ...c, [key]: true }));
      notify(name + " cleared \u2014 assets refetch on demand");
    },
    [notify]
  );
  const clearAllCache = useCallback(() => {
    setCacheCleared(Object.fromEntries(CACHE_ROWS.map((r) => [r.key, true])));
    notify("All caches cleared \u2014 assets refetch on demand");
  }, [notify]);

  // ---- settings: reconnect to grid ---------------------------------------
  const reconnect = useCallback(() => {
    setReconnecting(true);
    clearTimeout(reconnectTimerRef.current);
    reconnectTimerRef.current = setTimeout(() => setReconnecting(false), 1200);
  }, []);

  // ---- desktop floater window model (flR/flDrag/flFocus/flToggle/flClose) --
  const flR = useCallback((id, boundsOverride) => {
    const f = FLOATERS.find((x) => x.id === id) || {
      x: 24,
      y: 24,
      w: 320,
      h: 240,
    };
    const bounds = boundsOverride || getFloaterWorkspaceBounds();
    return clampFloaterRectWithBounds(flRectRef.current[id] || f, bounds);
  }, []);

  // Focusing a window has to open it as well: only five floaters start open, so
  // navigating to Preferences/Groups/Notices/Teleport/Profile/Statistics on Desktop
  // used to raise and un-minimise a window that was never opened — the screen
  // simply did not change.
  const flFocus = useCallback((id) => {
    if (id !== "Inventory") {
      setInvSelectMode(false);
      setInvSelected((prev) => (prev.length === 0 ? prev : []));
      setInvMoveModal(false);
    }
    setFlOpen((o) => (o[id] ? o : { ...o, [id]: true }));
    setFlZ((z) =>
      z[z.length - 1] === id ? z : z.filter((x) => x !== id).concat(id)
    );
    setScreen(id);
    setFlMin((m) => (m[id] === false ? m : { ...m, [id]: false }));
    setMenu(null);
  }, []);

  const flDrag = useCallback(
    (id, e, mode) => {
      e.preventDefault();
      e.stopPropagation();
      const targetEl = e.currentTarget;
      const bounds = getFloaterWorkspaceBounds(targetEl);
      const r = flR(id, bounds),
        sx = e.clientX,
        sy = e.clientY;
      const move = (ev) => {
        const dx = ev.clientX - sx,
          dy = ev.clientY - sy;
        const n =
          mode === "size"
            ? clampFloaterResizeWithBounds(r, r.w + dx, r.h + dy, bounds)
            : clampFloaterRectWithBounds(
                {
                  x: r.x + dx,
                  y: r.y + dy,
                  w: r.w,
                  h: r.h,
                },
                bounds
              );
        setFlRect((st) => ({ ...st, [id]: n }));
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
      flFocus(id);
    },
    [flR, flFocus]
  );

  // Shared single-pointer & keyboard floater step actions (WCAG 2.5.7 / G219).
  const flMoveBy = useCallback(
    (id, dx, dy, targetEl) => {
      const def = FLOATERS.find((x) => x.id === id) || {
        x: 24,
        y: 24,
        w: 320,
        h: 240,
      };
      const bounds = getFloaterWorkspaceBounds(targetEl);
      setFlRect((st) => {
        const cur = clampFloaterRectWithBounds(st[id] || def, bounds);
        return {
          ...st,
          [id]: clampFloaterRectWithBounds(
            {
              x: cur.x + dx,
              y: cur.y + dy,
              w: cur.w,
              h: cur.h,
            },
            bounds
          ),
        };
      });
      flFocus(id);
      const dirParts = [];
      if (dy < 0) dirParts.push("up");
      else if (dy > 0) dirParts.push("down");
      if (dx < 0) dirParts.push("left");
      else if (dx > 0) dirParts.push("right");
      announce(
        `Moved ${def.title || id} window${
          dirParts.length ? " " + dirParts.join(" ") : ""
        }`
      );
    },
    [flFocus, announce]
  );

  const flResizeBy = useCallback(
    (id, dw, dh, targetEl) => {
      const def = FLOATERS.find((x) => x.id === id) || {
        x: 24,
        y: 24,
        w: 320,
        h: 240,
      };
      const bounds = getFloaterWorkspaceBounds(targetEl);
      setFlRect((st) => {
        const cur = clampFloaterRectWithBounds(st[id] || def, bounds);
        return {
          ...st,
          [id]: clampFloaterResizeWithBounds(
            cur,
            cur.w + dw,
            cur.h + dh,
            bounds
          ),
        };
      });
      flFocus(id);
      announce(`Resized ${def.title || id} window`);
    },
    [flFocus, announce]
  );

  const flReset = useCallback(
    (id, targetEl) => {
      const def = FLOATERS.find((x) => x.id === id) || {
        x: 24,
        y: 24,
        w: 320,
        h: 240,
      };
      const bounds = getFloaterWorkspaceBounds(targetEl);
      setFlRect((st) => ({
        ...st,
        [id]: clampFloaterRectWithBounds(
          { x: def.x, y: def.y, w: def.w, h: def.h },
          bounds
        ),
      }));
      flFocus(id);
      announce(`Reset ${def.title || id} window position and size`);
    },
    [flFocus, announce]
  );

  // Keyboard resize for a floater (D104): the 15x15 grip is mouse-only
  // otherwise (WCAG 2.1.1), so arrows resize 10px, Shift+arrows 1px,
  // clamped to flDrag's size mins (w >= 216, h >= 96) and workspace bounds.
  const flResize = useCallback(
    (id, e) => {
      const step = e.shiftKey ? 1 : 10;
      const d = {
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
      }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      flResizeBy(id, d[0], d[1], e.currentTarget);
    },
    [flResizeBy]
  );

  const flToggle = useCallback(
    (id) => {
      setFlOpen((open) => {
        const isMin = flMin[id];
        if (open[id] && !isMin) {
          setFlMin((m) => ({ ...m, [id]: true }));
          setMenu(null);
          return open;
        }
        setFlMin((m) => ({ ...m, [id]: false }));
        setFlZ((z) => z.filter((x) => x !== id).concat(id));
        setScreen(id);
        setMenu(null);
        return { ...open, [id]: true };
      });
    },
    [flMin]
  );

  const flToggleShade = useCallback((id) => {
    setFlShade((s) => ({ ...s, [id]: !s[id] }));
  }, []);

  const flClose = useCallback((id) => {
    setFlOpen((o) => ({ ...o, [id]: false }));
    setFlShade((s) => ({ ...s, [id]: false }));
    setMenu(null);
  }, []);

  // ---- worn HUDs (hudDrag/toggleHud) -------------------------------------
  // HUD panel clamp (D216): a dragged/nudged panel must stay fully inside
  // the 3D scene — the scene clips overflow, so a panel dragged out is
  // unreachable for the session (D96: single-flick loss on the phone,
  // no reset control). Bounds are measured from the DOM (panel box vs
  // its positioned scene container) so they hold on every device/pack;
  // null when unmeasurable, and the caller then leaves the position as-is.
  // DESIGN_LANGUAGE App. B.1 records the same rule for the Apple port
  // ("clamped into the safe area, never clipped") — this is the mockup
  // side of it, the scene in place of the safe area.
  const hudClampBounds = (el) => {
    if (!el || !el.offsetParent) return null;
    return {
      maxX: Math.max(0, el.offsetParent.clientWidth - el.offsetWidth),
      maxY: Math.max(0, el.offsetParent.clientHeight - el.offsetHeight),
    };
  };
  const hudClampPos = (x, y, b) =>
    b
      ? {
          x: Math.min(Math.max(0, x), b.maxX),
          y: Math.min(Math.max(0, y), b.maxY),
        }
      : { x, y };
  // Drag a visible HUD to reposition it, the way Lumiya 3.0.2 allows.
  // D216: clamped so the whole panel stays inside the scene.
  const hudDrag = useCallback((id, e) => {
    const start = hudPosRef.current[id] || {
      x: (HUDS.find((h) => h.id === id) || {}).x || 12,
      y: (HUDS.find((h) => h.id === id) || {}).y || 90,
    };
    const sx = e.clientX,
      sy = e.clientY;
    const b = hudClampBounds(e.currentTarget);
    const move = (ev) =>
      setHudPos((s) => ({
        ...s,
        [id]: hudClampPos(
          start.x + (ev.clientX - sx),
          start.y + (ev.clientY - sy),
          b
        ),
      }));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    e.preventDefault();
  }, []);

  // Shared single-pointer & keyboard HUD step actions (WCAG 2.5.7 / G219).
  const hudMoveBy = useCallback(
    (id, dx, dy, targetEl) => {
      const def = HUDS.find((h) => h.id === id) || {};
      const panelEl = targetEl?.closest?.("[data-hud-panel]") || targetEl;
      const b = hudClampBounds(panelEl);
      setHudPos((s) => {
        const cur = s[id] || { x: def.x || 12, y: def.y || 90 };
        return { ...s, [id]: hudClampPos(cur.x + dx, cur.y + dy, b) };
      });
      const dirParts = [];
      if (dy < 0) dirParts.push("up");
      else if (dy > 0) dirParts.push("down");
      if (dx < 0) dirParts.push("left");
      else if (dx > 0) dirParts.push("right");
      announce(
        `Moved ${def.name || id} panel${
          dirParts.length ? " " + dirParts.join(" ") : ""
        }`
      );
    },
    [announce]
  );

  const hudReset = useCallback(
    (id, targetEl) => {
      const def = HUDS.find((h) => h.id === id) || {};
      const panelEl = targetEl?.closest?.("[data-hud-panel]") || targetEl;
      const b = hudClampBounds(panelEl);
      setHudPos((s) => ({
        ...s,
        [id]: hudClampPos(def.x || 12, def.y || 90, b),
      }));
      announce(`Reset ${def.name || id} panel position`);
    },
    [announce]
  );
  // Keyboard move for a worn HUD panel (D88): drag has no keyboard path
  // otherwise (WCAG 2.1.1), so arrows nudge 10px, Shift+arrows 1px.
  // D216: clamped the same as a pointer drag, so a keyboard nudge can
  // never push a panel off-screen either.
  const hudNudge = useCallback(
    (id, e) => {
      const step = e.shiftKey ? 1 : 10;
      const d = {
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
      }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      hudMoveBy(id, d[0], d[1], e.currentTarget);
    },
    [hudMoveBy]
  );
  const toggleHud = useCallback(
    (id) => setHudOn((s) => ({ ...s, [id]: !s[id] })),
    []
  );

  // Keyboard move for a floater (D105): the panel div is mouse-only
  // otherwise (WCAG 2.1.1), so arrows move 10px, Shift+arrows 1px,
  // clamped to the measured workspace bounds above the 40px taskbar.
  const flMove = useCallback(
    (id, e) => {
      if (e.target !== e.currentTarget) return;
      const step = e.shiftKey ? 1 : 10;
      const d = {
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
      }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      flMoveBy(id, d[0], d[1], e.currentTarget);
    },
    [flMoveBy]
  );

  // ---- console frame geometry (cf()) -------------------------------------
  const cf = useCallback(() => {
    const d = D(),
      wide = !!d.split && !d.desk;
    const gap = 4,
      cur = wide ? 64 : 40;
    const bar = wide ? 104 : 70,
      foot = wide ? 36 : 30;
    return {
      gap,
      cur,
      rad: cur - gap,
      rail: wide ? 132 : 84,
      bar,
      dock: wide ? 58 : 52,
      foot,
      wide,
      // Rail column height (top bar underside to footer top edge). The
      // console rail fits its segments into this budget — see fitRail in
      // ConsoleFrame.jsx; without it the wide pattern overflowed the
      // tablet/fold column and pushed the bottom segments off-device.
      availH: d.h - bar - foot - gap,
    };
  }, [D]);

  const cTap = useCallback((id) => {
    clearTimeout(cflRef.current);
    setScreen(id);
    setCFlash(id);
    cflRef.current = setTimeout(() => setCFlash(""), 200);
  }, []);

  const cHold = useCallback((k) => {
    if (k === "run") setCRun((r) => !r);
    else if (k === "cam")
      setCCam((c) => (c === "ORBIT" ? "MOUSELOOK" : "ORBIT"));
    else setCHeld(k);
  }, []);

  const handleJoystickMove = useCallback((normX, normY) => {
    setJoystickVector({ x: normX, y: normY });
    if (Math.abs(normX) < 0.15 && Math.abs(normY) < 0.15) {
      setCHeld("");
    } else {
      if (Math.abs(normY) >= Math.abs(normX)) {
        setCHeld(normY < 0 ? "fwd" : "bck");
      } else {
        setCHeld(normX < 0 ? "lft" : "rgt");
      }
      if (Math.abs(normX) >= 0.15) {
        setCHdg((h) => h + normX * 1.5);
      }
    }
  }, []);

  const cPress = useCallback((k) => {
    const b = CBTN[k];
    if (b.off) {
      setCReason("DENIED — " + b.off);
      return;
    }
    if (b.tog) {
      setCTog((s) => ({ ...s, [k]: !s[k] }));
      setCReason("");
    } else setCReason(b.label + " — ACKNOWLEDGED");
  }, []);

  // ---- console scene drag (sceneDown/sceneMove/sceneUp) ------------------
  const sceneDown = useCallback((e) => {
    lxRef.current = e.clientX;
    lyRef.current = e.clientY;
    cDragRef.current = true;
    setCDrag(true);
  }, []);
  const sceneMove = useCallback((e) => {
    if (!cDragRef.current) return;
    const dx = e.clientX - lxRef.current,
      dy = e.clientY - lyRef.current;
    lxRef.current = e.clientX;
    lyRef.current = e.clientY;
    setCHdg((h) => h + dx * 0.35);
    setCPitch((p) => Math.max(-70, Math.min(70, p + dy * 0.5)));
  }, []);
  const sceneUp = useCallback(() => {
    cDragRef.current = false;
    setCDrag((d) => (d ? false : d));
  }, []);
  const orbitCamera = useCallback((deltaHdg = 0, deltaPitch = 0) => {
    if (deltaHdg) {
      setCHdg((h) => h + deltaHdg);
    }
    if (deltaPitch) {
      setCPitch((p) => Math.max(-70, Math.min(70, p + deltaPitch)));
    }
  }, []);
  const resetCamera = useCallback(() => {
    setCHdg(214);
    setCPitch(0);
    notify("Camera Reset");
  }, [notify]);

  // ---- console dock hold-to-edit / radar long-press ----------------------
  const holdStart = useCallback(() => {
    clpRef.current = setTimeout(() => setCEdit(true), 480);
  }, []);
  const holdEnd = useCallback(() => clearTimeout(clpRef.current), []);
  const endEdit = useCallback(() => setCEdit(false), []);
  const togglePad = useCallback(() => setCPad((p) => !p), []);
  const toggleRun = useCallback(() => setCRun((r) => !r), []);
  const flyUpDown = useCallback(() => setCHeld("up"), []);
  const flyDnDown = useCallback(() => setCHeld("dn"), []);
  const flyRelease = useCallback(() => setCHeld(""), []);
  const addSlot = useCallback(() => {
    setCDock((dock) => {
      const miss = Object.keys(CBTN).filter((k) => dock.indexOf(k) < 0);
      if (!miss.length) {
        setCReason("PALETTE EMPTY");
        return dock;
      }
      return dock.concat(miss[0]);
    });
  }, []);
  const removeDockSlot = useCallback(
    (k) => setCDock((d) => d.filter((x) => x !== k)),
    []
  );

  const radarTap = useCallback((id) => {
    if (lpFiredRef.current) {
      lpFiredRef.current = false;
      return;
    }
    setROpen((cur) => (cur === id ? null : id));
    setRMenu(null);
  }, []);
  const radarHold = useCallback((id) => {
    rlpRef.current = setTimeout(() => {
      lpFiredRef.current = true;
      setRMenu(id);
      setROpen(null);
    }, 460);
  }, []);
  const radarRelease = useCallback(() => clearTimeout(rlpRef.current), []);
  const radarBlipPick = useCallback((name) => {
    setROpen((cur) => (cur === name ? null : name));
    setRMenu(null);
  }, []);

  const toggleInvFolder = useCallback((name) => {
    setInvActiveFolder(name);
    setInvOpen((st) => ({ ...st, [name]: !(st[name] !== false) }));
  }, []);

  const toggleInvSelectMode = useCallback(() => {
    setInvSelectMode((mode) => {
      if (mode) {
        setInvSelected([]);
        setInvMoveModal(false);
      }
      return !mode;
    });
  }, []);

  const toggleInvSelectedItem = useCallback((itemName) => {
    setInvSelectMode(true);
    setInvSelected((prev) =>
      prev.includes(itemName)
        ? prev.filter((i) => i !== itemName)
        : [...prev, itemName]
    );
  }, []);

  const invLongPressItem = useCallback((itemName) => {
    setInvSelectMode(true);
    setInvSelected((prev) =>
      prev.includes(itemName) ? prev : [...prev, itemName]
    );
  }, []);

  const toggleInvAssetType = useCallback((assetType) => {
    setInvAssetTypes((prev) =>
      prev.includes(assetType)
        ? prev.filter((type) => type !== assetType)
        : [...prev, assetType]
    );
  }, []);

  const clearInvAssetTypes = useCallback(() => {
    setInvAssetTypes([]);
  }, []);

  const invWearSelected = useCallback(() => {
    setInvSelected((sel) => {
      const count = sel.length;
      if (count > 0) {
        const selectedNames = new Set(sel);
        setInvItems((items) => {
          const replacedTypes = new Set(
            items
              .filter(
                (item) =>
                  selectedNames.has(item.name) &&
                  !item.isFolder &&
                  !isSystemInventoryFolder(item.name) &&
                  item.assetType
              )
              .map((item) => item.assetType)
          );
          return items.map((item) => {
            if (item.isFolder || isSystemInventoryFolder(item.name)) {
              return item;
            }
            const tags = Array.isArray(item.tags) ? item.tags : [];
            if (selectedNames.has(item.name)) {
              if (tags.includes("worn")) {
                return item;
              }
              return { ...item, tags: [...tags, "worn"] };
            }
            if (
              item.assetType &&
              replacedTypes.has(item.assetType) &&
              tags.includes("worn")
            ) {
              return { ...item, tags: tags.filter((tag) => tag !== "worn") };
            }
            return item;
          });
        });
        notify("Equipped " + count + " selected item" + (count > 1 ? "s" : ""));
      }
      return [];
    });
    setInvSelectMode(false);
  }, [notify]);

  const invAddSelected = useCallback(() => {
    setInvSelected((sel) => {
      const count = sel.length;
      if (count > 0) {
        const selectedNames = new Set(sel);
        setInvItems((items) =>
          items.map((item) => {
            if (
              !selectedNames.has(item.name) ||
              item.isFolder ||
              isSystemInventoryFolder(item.name)
            ) {
              return item;
            }
            const tags = Array.isArray(item.tags) ? item.tags : [];
            if (tags.includes("worn")) {
              return item;
            }
            return { ...item, tags: [...tags, "worn"] };
          })
        );
        notify("Added " + count + " selected item" + (count > 1 ? "s" : ""));
      }
      return [];
    });
    setInvSelectMode(false);
  }, [notify]);

  const invWearItem = useCallback(
    (itemName) => {
      if (!itemName || isSystemInventoryFolder(itemName)) return;
      setInvItems((items) => {
        const target = items.find(
          (item) => item.name === itemName && !item.isFolder
        );
        if (!target) return items;
        return items.map((item) => {
          if (item.isFolder || isSystemInventoryFolder(item.name)) return item;
          const tags = Array.isArray(item.tags) ? item.tags : [];
          if (item.name === itemName) {
            return tags.includes("worn")
              ? item
              : { ...item, tags: [...tags, "worn"] };
          }
          if (
            target.assetType &&
            item.assetType === target.assetType &&
            tags.includes("worn")
          ) {
            return { ...item, tags: tags.filter((tag) => tag !== "worn") };
          }
          return item;
        });
      });
      notify("Wearing " + itemName);
    },
    [notify]
  );

  const invAddItem = useCallback(
    (itemName) => {
      if (!itemName || isSystemInventoryFolder(itemName)) return;
      setInvItems((items) =>
        items.map((item) => {
          if (
            item.name !== itemName ||
            item.isFolder ||
            isSystemInventoryFolder(item.name)
          ) {
            return item;
          }
          const tags = Array.isArray(item.tags) ? item.tags : [];
          return tags.includes("worn")
            ? item
            : { ...item, tags: [...tags, "worn"] };
        })
      );
      notify("Added " + itemName);
    },
    [notify]
  );

  const invRenameItem = useCallback(
    (itemName, nextName) => {
      const trimmed = String(nextName || "").trim();
      if (!trimmed) {
        return { ok: false, error: "Item name cannot be empty." };
      }
      if (isSystemInventoryFolder(itemName)) {
        return { ok: false, error: "System folders cannot be renamed." };
      }
      const currentItems = invItemsRef.current || [];
      const duplicate = currentItems.some(
        (item) =>
          item.name !== itemName &&
          item.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `An item named "${trimmed}" already exists.`,
        };
      }
      setInvItems((items) =>
        items.map((item) =>
          item.name === itemName ? { ...item, name: trimmed } : item
        )
      );
      setInvSelected((sel) =>
        sel.map((name) => (name === itemName ? trimmed : name))
      );
      notify("Renamed to " + trimmed);
      return { ok: true, name: trimmed };
    },
    [notify]
  );

  const invMoveItem = useCallback(
    (itemName, targetFolder) => {
      if (!itemName || !targetFolder || isSystemInventoryFolder(itemName)) {
        return;
      }
      setInvItems((items) => {
        const targetNode = items.find((i) => i.name === targetFolder);
        const nextDepth = (targetNode?.depth ?? 1) + 1;
        const moved = [];
        const remaining = [];
        for (const item of items) {
          if (item.name === itemName && !isSystemInventoryFolder(item.name)) {
            moved.push({
              ...item,
              parent: targetFolder,
              depth: nextDepth,
            });
          } else {
            remaining.push(item);
          }
        }
        return insertIntoFolderSubtree(remaining, targetFolder, moved);
      });
      setInvOpen((st) => ({ ...st, [targetFolder]: true }));
      notify("Moved " + itemName + " to " + targetFolder);
    },
    [notify]
  );

  const invShareItem = useCallback(
    (itemName) => {
      if (!itemName) return;
      notify("Shared " + itemName);
    },
    [notify]
  );

  const invDeleteItem = useCallback(
    (itemName) => {
      if (!itemName || isSystemInventoryFolder(itemName)) return;
      setInvItems((items) => {
        const trashNode = items.find((i) => i.name === "Trash");
        const nextDepth = (trashNode?.depth ?? 1) + 1;
        const trashed = [];
        const remaining = [];
        for (const item of items) {
          if (item.name === itemName && !isSystemInventoryFolder(item.name)) {
            trashed.push({
              ...item,
              parent: "Trash",
              depth: nextDepth,
            });
          } else {
            remaining.push(item);
          }
        }
        return insertIntoFolderSubtree(remaining, "Trash", trashed);
      });
      setInvSelected((sel) => sel.filter((name) => name !== itemName));
      setInvOpen((st) => ({ ...st, Trash: true }));
      notify("Moved " + itemName + " to Trash");
    },
    [notify]
  );

  const invOpenMoveModal = useCallback(() => {
    setInvMoveModal(true);
  }, []);

  const invCloseMoveModal = useCallback(() => {
    setInvMoveModal(false);
  }, []);

  const invMoveSelected = useCallback(
    (targetFolder) => {
      setInvSelected((sel) => {
        const count = sel.length;
        if (count > 0) {
          setInvItems((items) => {
            const targetNode = items.find((i) => i.name === targetFolder);
            const nextDepth = (targetNode?.depth ?? 1) + 1;
            const moved = [];
            const remaining = [];
            for (const item of items) {
              if (
                sel.includes(item.name) &&
                !isSystemInventoryFolder(item.name)
              ) {
                moved.push({
                  ...item,
                  parent: targetFolder,
                  depth: nextDepth,
                });
              } else {
                remaining.push(item);
              }
            }
            return insertIntoFolderSubtree(remaining, targetFolder, moved);
          });
          setInvOpen((st) => ({ ...st, [targetFolder]: true }));
          notify(
            "Moved " +
              count +
              " item" +
              (count > 1 ? "s" : "") +
              " to " +
              targetFolder
          );
        }
        return [];
      });
      setInvMoveModal(false);
      setInvSelectMode(false);
    },
    [notify]
  );

  const invDeleteSelected = useCallback(() => {
    setInvSelected((sel) => {
      const movable = sel.filter((name) => !isSystemInventoryFolder(name));
      const count = movable.length;
      if (count > 0) {
        setInvItems((items) => {
          const trashNode = items.find((i) => i.name === "Trash");
          const nextDepth = (trashNode?.depth ?? 1) + 1;
          const trashed = [];
          const remaining = [];
          for (const item of items) {
            if (movable.includes(item.name)) {
              trashed.push({
                ...item,
                parent: "Trash",
                depth: nextDepth,
              });
            } else {
              remaining.push(item);
            }
          }
          return insertIntoFolderSubtree(remaining, "Trash", trashed);
        });
        setInvOpen((st) => ({ ...st, Trash: true }));
        notify(
          "Moved " + count + " item" + (count > 1 ? "s" : "") + " to Trash"
        );
      }
      return [];
    });
    setInvSelectMode(false);
  }, [notify]);

  const invOpenPurgeModal = useCallback(() => {
    setInvPurgeModal(true);
  }, []);

  const invClosePurgeModal = useCallback(() => {
    setInvPurgeModal(false);
  }, []);

  const invPurgeTrash = useCallback(() => {
    const currentItems = invItemsRef.current || [];
    const purgeNames = getTrashDescendantNames(currentItems);
    const purgedCount = purgeNames.size;
    if (purgedCount > 0) {
      setInvItems((items) => {
        const latestPurgeNames = getTrashDescendantNames(items);
        return items.filter(
          (item) =>
            isSystemInventoryFolder(item.name) ||
            !latestPurgeNames.has(item.name)
        );
      });
      setInvSelected((sel) => sel.filter((name) => !purgeNames.has(name)));
      notify(
        "Purged " +
          purgedCount +
          " item" +
          (purgedCount > 1 ? "s" : "") +
          " from Trash"
      );
    } else {
      notify("Trash is already empty");
    }
    setInvPurgeModal(false);
  }, [notify]);

  const invOpenNewFolderModal = useCallback(() => {
    setInvNewFolderModal(true);
  }, []);

  const invCloseNewFolderModal = useCallback(() => {
    setInvNewFolderModal(false);
  }, []);

  const invCreateFolder = useCallback(
    (folderName, parentFolder) => {
      const trimmed = String(folderName || "").trim();
      if (!trimmed) {
        return { ok: false, error: "Folder name cannot be empty." };
      }
      const currentItems = invItemsRef.current || [];
      const duplicate = currentItems.some(
        (item) => item.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `A folder or item named "${trimmed}" already exists.`,
        };
      }
      const candidateParent =
        parentFolder ||
        (invActiveFolder && invActiveFolder !== "Trash"
          ? invActiveFolder
          : "Inventory");
      const parentNode = currentItems.find(
        (item) =>
          item.name === candidateParent &&
          (item.isFolder || isSystemInventoryFolder(item.name))
      );
      const resolvedParent = parentNode ? parentNode.name : "Inventory";
      const resolvedParentNode =
        parentNode || currentItems.find((item) => item.name === "Inventory");
      const nextDepth = (resolvedParentNode?.depth ?? 0) + 1;
      const newFolderNode = {
        name: trimmed,
        icon: "folder",
        depth: nextDepth,
        parent: resolvedParent,
        ver: "",
        tags: [],
        isFolder: true,
      };
      setInvItems((items) =>
        insertIntoFolderSubtree(items, resolvedParent, [newFolderNode])
      );
      setInvOpen((st) => ({
        ...st,
        [resolvedParent]: true,
        [trimmed]: true,
      }));
      setInvActiveFolder(trimmed);
      setInvNewFolderModal(false);
      notify(`Created folder "${trimmed}" in ${resolvedParent}`);
      return { ok: true, name: trimmed, parent: resolvedParent };
    },
    [invActiveFolder, notify]
  );

  const toggleOfflineGrid = useCallback(() => {
    const next = !offlineRunningRef.current;
    offlineRunningRef.current = next;
    userStoppedOfflineRef.current = !next;
    clearTimeout(recoveryTimerRef.current);
    recoveryTimerRef.current = null;
    setOfflineRunning(next);
    setReconnectAttempts(0);
    setNextRetryDelay(1000);
    setRecoveryState(next ? "idle" : "stopped");
    addDiagnosticLog(
      "INFO",
      "[RECOVERY SERVICE]",
      next
        ? "Local OpenSim server started by resident (127.0.0.1:9000)."
        : "Local OpenSim server stopped by resident. Health checks paused."
    );
    notify(
      next
        ? "Local OpenSim server started (127.0.0.1:9000)."
        : "Local OpenSim server stopped."
    );
  }, [addDiagnosticLog, notify]);

  const saveOfflineAccount = useCallback(() => {
    setOfflineUser({
      firstName: offlineAccountFirstName || "Jane",
      lastName: offlineAccountLastName || "Resident",
    });
    setOfflineAccountModal(false);
    notify(
      "Local Account Saved: " +
        (offlineAccountFirstName || "Jane") +
        " " +
        (offlineAccountLastName || "Resident")
    );
  }, [offlineAccountFirstName, offlineAccountLastName, notify]);

  const importOarBackup = useCallback(() => {
    notify("Importing OAR backup " + oarFile + "...");
  }, [oarFile, notify]);

  const addLocalAsset = useCallback(() => {
    const name = assetName || "New Asset";
    const type = assetType || "Texture";
    const newAst = {
      id: "ast-" + Date.now(),
      name,
      type,
      size: "1.4 MB",
      uuid:
        "a" +
        Math.random().toString(16).substr(2, 8) +
        "-4000-8000-100000000000",
    };
    setLocalAssets((ast) => [newAst, ...ast]);
    setAssetName("");
    notify("Local Asset Created: " + name);
  }, [assetName, assetType, notify]);

  const clearOfflineCache = useCallback(() => {
    setOfflineCacheSize(256);
    notify("Offline Asset & Region Cache Cleared.");
  }, [notify]);

  const clearConsoleLogs = useCallback(() => {
    setConsoleLogs([]);
    notify("Grid Console Logs Cleared.");
  }, [notify]);

  const restoreConsoleLogs = useCallback(() => {
    setConsoleLogs(INITIAL_CONSOLE_LOGS.map((entry) => ({ ...entry })));
    setConsoleQuery("");
    notify("Grid Console Logs Restored.");
  }, [notify]);

  const copyConsoleLogs = useCallback(() => {
    notify("Console Logs copied to clipboard.");
  }, [notify]);

  const downloadConsoleLogs = useCallback(() => {
    notify("Downloading opensim-grid-log.txt...");
  }, [notify]);

  // ---- balance refresh & sync ---------------------------------------------
  const refreshBalance = useCallback(() => {
    const now = new Date();
    setLastSyncedAt(now);
    const usd = (lindenBalance / exchangeRate).toFixed(2);
    notify(
      "Balance synced: L$ " +
        lindenBalance.toLocaleString("en-US") +
        " (~$" +
        usd +
        " USD)"
    );
    return { lindenBalance, exchangeRate, lastSyncedAt: now };
  }, [lindenBalance, exchangeRate, notify]);

  const screenPick = useCallback(
    (id) => {
      if (id !== "Inventory") {
        setInvSelectMode(false);
        setInvSelected([]);
        setInvMoveModal(false);
      }
      if (getScreenMeta(id)?.desktopMode !== "overlay") {
        lastWorkspaceScreenRef.current = id;
      }
      if (!MORE_HUB_SCREEN_IDS.includes(id) && id !== "More") {
        setLastPrimaryTab(id);
      }
      if (navMode() === "floaters" && FLOATERS.some((f) => f.id === id)) {
        flFocus(id);
        setDialog(null);
        return;
      }
      setScreen(id);
      setDialog(null);
    },
    [navMode, flFocus]
  );

  const returnFromOverlay = useCallback(() => {
    screenPick(lastWorkspaceScreenRef.current || "Chat");
  }, [screenPick]);

  // Declared after screenPick so offline login can route through screenPick
  // (which focuses the Chat floater on desktop and switches screens elsewhere).
  const connectLogin = useCallback(
    (options) => {
      if (loginBusy) return;
      const grid = allGrids().find((g) => g.key === loginGrid) || GRIDS[0];
      const inMfaPhase =
        loginAuthPhase === LOGIN_AUTH_PHASES.MFA_REQUIRED ||
        loginAuthPhase === LOGIN_AUTH_PHASES.MFA_FAILED;
      const explicitOutcome =
        options && typeof options === "object" && !("nativeEvent" in options)
          ? options.simulateOutcome
          : undefined;

      if (loginMode === "grid" && inMfaPhase) {
        if (!isMfaCodePresent(loginMfaCode)) {
          setLoginMfaError("Enter your authenticator code to continue.");
          return;
        }
        setLoginMfaError(null);
        setLoginError(null);
        setLoginBusy(true);
        clearTimeout(loginTimerRef.current);
        loginTimerRef.current = setTimeout(() => {
          setLoginBusy(false);
          const normalized = normalizeMfaCode(loginMfaCode);
          const shouldFail =
            explicitOutcome === LOGIN_AUTH_PHASES.MFA_FAILED ||
            normalized.length < 6 ||
            normalized === "000000";
          if (shouldFail) {
            setLoginAuthPhaseState(LOGIN_AUTH_PHASES.MFA_FAILED);
            setLoginMfaError(
              "Authenticator code was rejected. Check the code and try again."
            );
            setLoginStatusMessage(
              `Verification failed on ${grid.label}. Enter a fresh authenticator code.`
            );
            return;
          }
          setLoginAuthPhaseState(LOGIN_AUTH_PHASES.IDLE);
          setLoginMfaCodeState("");
          setLoginMfaError(null);
          setLoginError(null);
          if (loginMfaTrustDevice) {
            setLoginMfaHash(`mfa_hash_${grid.key}_trusted`);
          }
          const msg = loginMfaTrustDevice
            ? `Verified MFA for ${grid.label} (device trusted).`
            : `Verified MFA for ${grid.label}.`;
          setLoginStatusMessage(msg);
          notify(msg);
        }, 900);
        return;
      }

      if (loginMode === "grid" && loginStartLocation === "custom") {
        const resolved = normalizeLoginStart(
          loginStartLocation,
          loginCustomStart
        );
        if (!resolved.ok) {
          clearTimeout(loginTimerRef.current);
          setLoginBusy(false);
          setLoginAuthPhaseState(LOGIN_AUTH_PHASES.IDLE);
          setLoginMfaError(null);
          setLoginStatusMessage(null);
          setLoginError(resolved.error);
          return;
        }
      }

      setLoginError(null);
      setLoginMfaError(null);
      setLoginStatusMessage(null);
      setLoginBusy(true);
      setLoginAuthPhaseState(LOGIN_AUTH_PHASES.CONNECTING);
      clearTimeout(loginTimerRef.current);
      loginTimerRef.current = setTimeout(() => {
        setLoginBusy(false);
        if (loginMode !== "grid") {
          setLoginAuthPhaseState(LOGIN_AUTH_PHASES.IDLE);
          setLoginError(null);
          screenPick("Chat");
          notify("Offline mode active — chat stays local.");
          return;
        }

        const lowerName = (loginAvatarName || "").trim().toLowerCase();
        const lowerPass = (loginPassword || "").trim().toLowerCase();
        let outcome = explicitOutcome;
        if (!outcome) {
          if (lowerName.includes("mfa")) {
            outcome = LOGIN_AUTH_PHASES.MFA_REQUIRED;
          } else if (
            !lowerPass ||
            lowerPass === "wrong" ||
            lowerPass === "invalid"
          ) {
            outcome = LOGIN_AUTH_PHASES.BAD_CREDENTIALS;
          } else {
            outcome = LOGIN_AUTH_PHASES.ERROR;
          }
        }

        if (outcome === LOGIN_AUTH_PHASES.MFA_REQUIRED) {
          setLoginAuthPhaseState(LOGIN_AUTH_PHASES.MFA_REQUIRED);
          setLoginStatusMessage(
            `Two-factor authentication is required for ${grid.label}. Enter the code from your authenticator app.`
          );
          setLoginError(null);
        } else if (outcome === LOGIN_AUTH_PHASES.BAD_CREDENTIALS) {
          setLoginAuthPhaseState(LOGIN_AUTH_PHASES.BAD_CREDENTIALS);
          setLoginError(
            `Invalid avatar name or password for ${grid.label}. Check your credentials or reset your password.`
          );
        } else if (outcome === "success") {
          setLoginAuthPhaseState(LOGIN_AUTH_PHASES.IDLE);
          setLoginError(null);
          setLoginStatusMessage(`Connected to ${grid.label}.`);
        } else {
          setLoginAuthPhaseState(LOGIN_AUTH_PHASES.ERROR);
          setLoginError(
            "Unable to reach " +
              grid.host +
              " — check your connection and try again."
          );
        }
      }, 900);
    },
    [
      loginBusy,
      loginMode,
      loginGrid,
      loginStartLocation,
      loginCustomStart,
      loginAuthPhase,
      loginMfaCode,
      loginMfaTrustDevice,
      loginAvatarName,
      loginPassword,
      allGrids,
      screenPick,
      notify,
    ]
  );

  // ---- resident search (openSearch / startIm) -----------------------------
  // Routed through screenPick so Desktop opens & focuses the Search / Chat
  // floater instead of dropping to an unfocused scene.
  const openSearch = useCallback(
    (from, tab = "FRIENDS") => {
      setSearchFrom(from);
      setSearchTab(tab);
      setSearchQuery("");
      screenPick("Search");
    },
    [screenPick]
  );

  // Start (or resume) an IM thread with a resident picked from Friends/Nearby.
  const startIm = useCallback(
    (name) => {
      setTabs((s) => ({ ...s, Chat: "IM" }));
      setChip(name);
      screenPick("Chat");
    },
    [screenPick]
  );

  const getEventBus = useCallback(() => eventBusRef.current, []);

  const applyThemeIntent = useCallback((intentEvent) => {
    if (!intentEvent || !THEME_INTENT_TYPES.has(intentEvent.type)) {
      return;
    }

    const current = themeStateRef.current;
    const rawPayload = intentEvent.payload || {};
    let normalizedPayload = rawPayload;

    if (intentEvent.type === "IMPORT_THEME") {
      const sanitized = sanitizeTheme(
        rawPayload.theme || rawPayload.customTheme
      );
      if (!sanitized) return;
      normalizedPayload = { ...rawPayload, theme: sanitized };
    } else if (
      intentEvent.type === "SET_PALETTE" ||
      intentEvent.type === "CYCLE_PALETTE"
    ) {
      const rawPalette = rawPayload.palette || rawPayload.key;
      let targetPalette =
        rawPalette !== undefined && rawPalette !== null && rawPalette !== ""
          ? normalizePaletteKey(rawPalette)
          : null;
      if (
        rawPalette !== undefined &&
        rawPalette !== null &&
        rawPalette !== "" &&
        !targetPalette
      ) {
        return;
      }
      if (
        !targetPalette &&
        intentEvent.type === "CYCLE_PALETTE" &&
        Array.isArray(rawPayload.palettes) &&
        rawPayload.palettes.length > 0
      ) {
        const validPalettes = rawPayload.palettes
          .map(normalizePaletteKey)
          .filter(Boolean);
        if (validPalettes.length === 0) return;
        const currentPalette = normalizePaletteKey(current.palette);
        const idx = validPalettes.indexOf(currentPalette);
        targetPalette = validPalettes[(idx + 1) % validPalettes.length];
      } else if (!targetPalette && intentEvent.type === "CYCLE_PALETTE") {
        const ks = Object.keys(PALETTES);
        const currentPalette = normalizePaletteKey(current.palette);
        targetPalette = ks[(ks.indexOf(currentPalette) + 1) % ks.length];
      }
      if (!targetPalette) return;
      if (PALETTES[targetPalette] && !rawPayload.customTheme) {
        normalizedPayload = {
          ...rawPayload,
          palette: targetPalette,
          customTheme: themeFromPalette(PALETTES[targetPalette]),
        };
      } else {
        normalizedPayload = {
          ...rawPayload,
          palette: targetPalette,
        };
      }
    } else if (intentEvent.type === "RESET_THEME") {
      let targetPalette = current.palette;
      if (
        rawPayload.palette !== undefined &&
        rawPayload.palette !== null &&
        rawPayload.palette !== ""
      ) {
        const normalized = normalizePaletteKey(rawPayload.palette);
        if (!normalized) return;
        targetPalette = normalized;
      }
      if (!rawPayload.customTheme) {
        normalizedPayload = {
          ...rawPayload,
          palette: targetPalette,
          customTheme: themeFromPalette(resolvePalette(targetPalette)),
        };
      }
    } else if (
      intentEvent.type === "CYCLE_LAYOUT" &&
      !rawPayload.layout &&
      !Array.isArray(rawPayload.layouts)
    ) {
      const ks = PRIMARY_LAYOUT_KEYS.filter((k) => LAYOUTS[k]);
      const currentLayout = normalizeLayoutKey(current.layout);
      normalizedPayload = {
        ...rawPayload,
        layout: ks[(ks.indexOf(currentLayout) + 1) % ks.length],
        layouts: ks,
      };
    }

    const next = intentReducer(current, {
      type: intentEvent.type,
      payload: normalizedPayload,
    });

    themeStateRef.current = {
      layout: next.layout,
      palette: next.palette,
      customTheme: next.customTheme,
    };

    if (next.layout !== current.layout) {
      setLayout(next.layout);
    }
    if (next.palette !== current.palette) {
      setPalette(next.palette);
    }
    if (next.customTheme !== current.customTheme) {
      setCustomTheme(next.customTheme);
    }
  }, []);

  useEffect(() => {
    const bus = eventBusRef.current;
    if (!bus) return undefined;
    bus.connect();
    const unsubscribe = bus.subscribe((intentEvent) => {
      if (
        !isDispatchingLocalRef.current &&
        THEME_INTENT_TYPES.has(intentEvent.type)
      ) {
        applyThemeIntent(intentEvent);
      }
    });
    return () => {
      unsubscribe();
      bus.close();
    };
  }, [applyThemeIntent]);

  const dispatchIntent = useCallback(
    (type, payload = {}) => {
      const bus = eventBusRef.current;
      isDispatchingLocalRef.current = true;
      let intentEvent;
      try {
        intentEvent = bus.dispatch({ type, payload });
      } finally {
        isDispatchingLocalRef.current = false;
      }

      if (THEME_INTENT_TYPES.has(type)) {
        applyThemeIntent(intentEvent);
      } else if (type === "DIALOG_ACTION" || type === "DIALOG_BUTTON_CLICK") {
        const hasCustomAmount =
          typeof payload.amount === "number" &&
          Number.isFinite(payload.amount) &&
          payload.amount > 0;
        if (payload.actionId === "TOP_UP_LINDEN") {
          screenPick("Transactions");
          if (!payload.suppressToast) {
            notify("Transactions — Top up L$");
          }
        } else {
          setDialog(null);
          if (hasCustomAmount) {
            setLindenBalance((prev) => Math.max(0, prev - payload.amount));
          }
          if (!payload.suppressToast) {
            const buttonLabel =
              payload.label ||
              (hasCustomAmount
                ? `L$ ${payload.amount.toLocaleString("en-US")}`
                : "") ||
              payload.actionId ||
              "";
            const dlgTitle = payload.title || "";
            if (dlgTitle && buttonLabel) {
              notify(
                dlgTitle.split(" ").slice(0, 4).join(" ") + " — " + buttonLabel
              );
            } else if (buttonLabel) {
              notify(buttonLabel);
            }
          }
        }
      } else if (type === "DIALOG_CLOSE" || type === "DIALOG_DISMISS") {
        setDialog(null);
      } else if (type === "FLOATER_MINIMIZE" || type === "FLOATER_TOGGLE") {
        if (payload.id) flToggle(payload.id);
      } else if (type === "FLOATER_SHADE") {
        if (payload.id) flToggleShade(payload.id);
      } else if (type === "FLOATER_CLOSE") {
        if (payload.id) flClose(payload.id);
      } else if (type === "NAVIGATE_SCREEN") {
        if (payload.screen) screenPick(payload.screen);
      } else if (type === "QUICK_CHAT_SUBMIT") {
        if (payload.message) notify("Local Chat (" + payload.message + ")");
      } else if (
        type === "GROUP_MODERATION_ACTION" ||
        type === "GROUP_MEMBER_MUTE" ||
        type === "GROUP_MEMBER_KICK" ||
        type === "GROUP_MEMBER_EJECT"
      ) {
        const action =
          payload.action ||
          (type.includes("MUTE")
            ? "mute"
            : type.includes("KICK") || type.includes("EJECT")
              ? "kick"
              : "profile");
        const target = payload.target || payload.member || "";
        const group = payload.group || "";
        if (action === "mute") {
          notify(`Muted ${target} in ${group}`);
        } else if (action === "kick" || action === "eject") {
          notify(`Ejected ${target} from ${group}`);
        } else if (action === "profile") {
          screenPick("Profile");
          notify(`Viewing profile: ${target}`);
        }
      }

      return intentEvent;
    },
    [applyThemeIntent, flToggle, flToggleShade, flClose, notify, screenPick]
  );

  const selectLayout = useCallback(
    (key) => {
      const canonical = normalizeLayoutKey(key);
      if (!canonical) return;
      dispatchIntent("SET_LAYOUT", { layout: canonical });
    },
    [dispatchIntent]
  );

  const selectPalette = useCallback(
    (key) => {
      const canonical = normalizePaletteKey(key);
      if (!canonical) return;
      dispatchIntent("SET_PALETTE", {
        palette: canonical,
        ...(PALETTES[canonical]
          ? { customTheme: themeFromPalette(PALETTES[canonical]) }
          : {}),
      });
    },
    [dispatchIntent]
  );

  const setThemeColor = useCallback(
    (key, value) => {
      dispatchIntent("SET_THEME_COLOR", { key, value });
    },
    [dispatchIntent]
  );

  const renameTheme = useCallback(
    (name) => {
      dispatchIntent("RENAME_THEME", { name });
    },
    [dispatchIntent]
  );

  const resetTheme = useCallback(() => {
    const activePalette = themeStateRef.current.palette;
    localStorage.removeItem(THEME_STORAGE_KEY);
    dispatchIntent("RESET_THEME", {
      palette: activePalette,
      customTheme: themeFromPalette(resolvePalette(activePalette)),
    });
    notify("Theme reset to the selected colour pack.");
  }, [dispatchIntent, notify]);

  const importTheme = useCallback(
    async (json) => {
      try {
        const imported = sanitizeTheme(JSON.parse(json));
        if (!imported) throw new Error();
        dispatchIntent("IMPORT_THEME", { theme: imported });
        notify(`Imported “${imported.name}”.`);
        return true;
      } catch {
        notify("That file is not a valid Linkpoint theme.");
        return false;
      }
    },
    [dispatchIntent, notify]
  );

  const cycleLayout = useCallback(() => {
    const ks = PRIMARY_LAYOUT_KEYS.filter((k) => LAYOUTS[k]);
    const cur = normalizeLayoutKey(themeStateRef.current.layout);
    const next = ks[(ks.indexOf(cur) + 1) % ks.length];
    dispatchIntent("CYCLE_LAYOUT", { layout: next, layouts: ks });
  }, [dispatchIntent]);

  const cyclePalette = useCallback(() => {
    const ks = Object.keys(PALETTES);
    const cur = normalizePaletteKey(themeStateRef.current.palette);
    const next = ks[(ks.indexOf(cur) + 1) % ks.length];
    dispatchIntent("CYCLE_PALETTE", {
      palette: next,
      palettes: ks,
      customTheme: themeFromPalette(resolvePalette(next)),
    });
  }, [dispatchIntent]);

  const screenTitle = useMemo(
    () => computeScreenTitle(screen, tabs, chip),
    [screen, tabs, chip]
  );

  const title = useMemo(() => formatDocumentTitle(screenTitle), [screenTitle]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = title;
    }
  }, [title]);

  const actions = useMemo(
    () => ({
      setLayout: selectLayout,
      setPalette: selectPalette,
      setThemeColor,
      renameTheme,
      saveTheme,
      resetTheme,
      importTheme,
      downloadTheme,
      shareTheme,
      setDevice,
      setDeviceOverride,
      setScreen: screenPick,
      returnFromOverlay,
      setDialog,
      setDense,
      allGrids,
      openAddGrid,
      cancelAddGrid,
      fetchCustomGridInfo,
      saveCustomGrid,
      setAddGridName,
      setAddGridHost,
      setTab,
      setChip,
      setTileOk,
      toggleInvFolder,
      setInvActiveFolder,
      toggleInvSelectMode,
      toggleInvSelectedItem,
      toggleInvAssetType,
      clearInvAssetTypes,
      setInvRecentWindow,
      invLongPressItem,
      invWearSelected,
      invAddSelected,
      invWearItem,
      invAddItem,
      invRenameItem,
      invMoveItem,
      invShareItem,
      invDeleteItem,
      invOpenMoveModal,
      invCloseMoveModal,
      invMoveSelected,
      invDeleteSelected,
      invOpenPurgeModal,
      invClosePurgeModal,
      invPurgeTrash,
      invOpenNewFolderModal,
      invCloseNewFolderModal,
      invCreateFolder,
      dismiss,
      toggleSetting,
      pin,
      respondLure,
      sendChat,
      teleportToRegion,
      retryTeleport,
      teleportHome,
      dismissTeleportError,
      setHomeRegion,
      teleportToAvatar,
      savePreferences,
      applySettingsSnapshot,
      saveLandmark,
      toggleLandmarkPin,
      cycleLayout,
      cyclePalette,
      setCond,
      setMenu,
      flR,
      flDrag,
      flMoveBy,
      flResizeBy,
      flReset,
      flResize,
      flMove,
      flFocus,
      flToggle,
      flToggleShade,
      flClose,
      hudDrag,
      hudMoveBy,
      hudReset,
      hudNudge,
      toggleHud,
      setHudPicker,
      setTarget,
      setTargetPicker,
      setNavPeek,
      cf,
      cTap,
      cHold,
      cPress,
      sceneDown,
      sceneMove,
      sceneUp,
      orbitCamera,
      resetCamera,
      handleJoystickMove,
      holdStart,
      holdEnd,
      endEdit,
      togglePad,
      toggleRun,
      flyUpDown,
      flyDnDown,
      flyRelease,
      addSlot,
      removeDockSlot,
      radarTap,
      radarHold,
      radarRelease,
      radarBlipPick,
      setRMode,
      cyclePaneMode,
      setSidePaneVisible,
      toggleSidePaneVisible,
      setLoginMode,
      setLoginGrid,
      setLoginStartLocation,
      setLoginCustomStart,
      setLoginMfaCode,
      setLoginMfaTrustDevice,
      cancelMfaChallenge,
      triggerLoginAuthPhase,
      applyJoinCredentials,
      connectLogin,
      openSearch,
      setSearchTab,
      setSearchQuery,
      searchAdd,
      startIm,
      reconnect,
      notify,
      announce,
      setInvFilterQuery,
      setLoginAvatarName,
      setLoginPassword,
      selectAccountProfile,
      saveAccountProfile,
      removeAccountProfile,
      setPref,
      setParcelAudioUrl,
      setParcelAudioStatus,
      setParcelAudioVolume,
      toggleParcelAudioMute,
      setVoiceSessionState,
      setSplitPaneVisible,
      toggleSplitPaneVisible,
      setMasterVolume,
      setVoiceStatus,
      setVoiceMode,
      setVoicePttActive,
      setSoundSheetOpen,
      setTelemetryVerbosity,
      setTelemetryPaused,
      toggleTelemetryPaused,
      clearCache,
      clearAllCache,
      setCamPreset,
      toggleOfflineGrid,
      setOfflineAccountModal,
      setOfflineAccountFirstName,
      setOfflineAccountLastName,
      setOfflineAccountPassword,
      saveOfflineAccount,
      importOarBackup,
      setAssetName,
      setAssetType,
      addLocalAsset,
      setOfflineCacheSize,
      clearOfflineCache,
      setConsoleLevel,
      setConsoleQuery,
      setConsoleAutoscroll,
      clearConsoleLogs,
      restoreConsoleLogs,
      copyConsoleLogs,
      downloadConsoleLogs,
      refreshBalance,
      setLindenBalance,
      setExchangeRate,
      dispatchIntent,
      getEventBus,
      triggerRecovery,
      attemptReconnection,
      retryReconnection,
      cancelRecovery,
      resetRecovery,
      runAsyncQuery,
      retryAsyncQuery,
      addDiagnosticLog,
      emitRecoveryEvent,
      subscribeRecoveryEvent,
    }),
    [
      selectLayout,
      selectPalette,
      setThemeColor,
      renameTheme,
      saveTheme,
      resetTheme,
      importTheme,
      downloadTheme,
      shareTheme,
      screenPick,
      returnFromOverlay,
      allGrids,
      openAddGrid,
      cancelAddGrid,
      fetchCustomGridInfo,
      saveCustomGrid,
      setAddGridHost,
      setTab,
      setChip,
      setTileOk,
      toggleInvFolder,
      toggleInvSelectMode,
      toggleInvSelectedItem,
      toggleInvAssetType,
      clearInvAssetTypes,
      invLongPressItem,
      invWearSelected,
      invAddSelected,
      invWearItem,
      invAddItem,
      invRenameItem,
      invMoveItem,
      invShareItem,
      invDeleteItem,
      invOpenMoveModal,
      invCloseMoveModal,
      invMoveSelected,
      invDeleteSelected,
      invOpenPurgeModal,
      invClosePurgeModal,
      invPurgeTrash,
      invOpenNewFolderModal,
      invCloseNewFolderModal,
      invCreateFolder,
      dismiss,
      toggleSetting,
      pin,
      respondLure,
      sendChat,
      teleportToRegion,
      retryTeleport,
      teleportHome,
      dismissTeleportError,
      setHomeRegion,
      teleportToAvatar,
      savePreferences,
      applySettingsSnapshot,
      saveLandmark,
      toggleLandmarkPin,
      cycleLayout,
      cyclePalette,
      flR,
      flDrag,
      flMoveBy,
      flResizeBy,
      flReset,
      flResize,
      flMove,
      flFocus,
      flToggle,
      flToggleShade,
      flClose,
      hudDrag,
      hudMoveBy,
      hudReset,
      hudNudge,
      toggleHud,
      cf,
      cTap,
      cHold,
      cPress,
      sceneDown,
      sceneMove,
      sceneUp,
      orbitCamera,
      resetCamera,
      handleJoystickMove,
      holdStart,
      holdEnd,
      endEdit,
      togglePad,
      toggleRun,
      flyUpDown,
      flyDnDown,
      flyRelease,
      addSlot,
      removeDockSlot,
      radarTap,
      radarHold,
      radarRelease,
      radarBlipPick,
      cyclePaneMode,
      toggleSidePaneVisible,
      setLoginMode,
      setLoginGrid,
      setLoginStartLocation,
      setLoginCustomStart,
      setLoginMfaCode,
      setLoginMfaTrustDevice,
      cancelMfaChallenge,
      triggerLoginAuthPhase,
      applyJoinCredentials,
      connectLogin,
      openSearch,
      searchAdd,
      startIm,
      reconnect,
      notify,
      announce,
      selectAccountProfile,
      saveAccountProfile,
      removeAccountProfile,
      setPref,
      setParcelAudioUrl,
      setParcelAudioStatus,
      setParcelAudioVolume,
      toggleParcelAudioMute,
      setMasterVolume,
      setVoiceSessionState,
      setVoiceStatus,
      setVoiceMode,
      setVoicePttActive,
      setSoundSheetOpen,
      setTelemetryVerbosity,
      setTelemetryPaused,
      toggleTelemetryPaused,
      clearCache,
      clearAllCache,
      toggleOfflineGrid,
      saveOfflineAccount,
      importOarBackup,
      addLocalAsset,
      clearOfflineCache,
      clearConsoleLogs,
      restoreConsoleLogs,
      copyConsoleLogs,
      downloadConsoleLogs,
      refreshBalance,
      dispatchIntent,
      getEventBus,
      triggerRecovery,
      attemptReconnection,
      retryReconnection,
      cancelRecovery,
      resetRecovery,
      runAsyncQuery,
      retryAsyncQuery,
      addDiagnosticLog,
      emitRecoveryEvent,
      subscribeRecoveryEvent,
      toggleSplitPaneVisible,
      setDeviceOverride,
    ]
  );

  const interactionState = useMemo(
    () => ({
      flRect,
      hudPos,
      cHdg,
      cPitch,
      cDrag,
      joystickVector,
    }),
    [flRect, hudPos, cHdg, cPitch, cDrag, joystickVector]
  );

  const syncState = useMemo(
    () => ({
      lastSyncedAt,
    }),
    [lastSyncedAt]
  );

  const appState = useMemo(
    () => ({
      layout,
      palette,
      customTheme,
      device,
      deviceOverride,
      screen,
      lastPrimaryTab,
      dialog,
      dense,
      tabs,
      chip,
      tileOk,
      invOpen,
      invActiveFolder,
      invSelectMode,
      invSelected,
      invAssetTypes,
      invRecentWindow,
      invMoveModal,
      invPurgeModal,
      invNewFolderModal,
      invItems,
      dismissed,
      pinned,
      landmarks,
      lureState,
      chatSent,
      chatTyping,
      chatTypingWho,
      toggles,
      developerMode: Boolean(toggles.developerMode),
      telemetryPaused: Boolean(toggles.telemetryPaused),
      cond,
      hudOn,
      hudPicker,
      target,
      targetPicker,
      navPeek,
      cPad,
      cHeld,
      cRun,
      cCam,
      cEdit,
      cFlash,
      cReason,
      cTog,
      rMode,
      paneMode,
      sidePaneVisible,
      rOpen,
      rMenu,
      cDock,
      flOpen,
      flMin,
      flShade,
      flZ,
      menu,
      storedAccounts,
      selectedAccountId,
      loginAvatarName,
      loginPassword,
      loginMode,
      loginGrid,
      loginStartLocation,
      loginCustomStart,
      loginBusy,
      loginError,
      loginAuthPhase,
      loginMfaCode,
      loginMfaTrustDevice,
      loginMfaHash,
      loginMfaError,
      loginStatusMessage,
      customGrids,
      addGrid,
      addGridName,
      addGridHost,
      addGridLookupStatus,
      addGridLookupMessage,
      addGridInfo,
      searchFrom,
      searchTab,
      searchQuery,
      searchState,
      reconnecting,
      toast,
      announcement,
      invFilterQuery,
      offlineRunning,
      offlineUser,
      offlineAccountModal,
      offlineAccountFirstName,
      offlineAccountLastName,
      offlineAccountPassword,
      oarFile,
      oarRegionName,
      oarCoords,
      oarPrims,
      assetName,
      assetType,
      localAssets,
      offlineCacheSize,
      consoleLevel,
      consoleQuery,
      consoleAutoscroll,
      consoleLogs,
      prefs,
      parcelAudio,
      voiceSessionState: voice.status,
      splitPaneVisible,
      masterVolume,
      voice,
      soundSheetOpen,
      cacheCleared,
      camPreset,
      lindenBalance,
      exchangeRate,
      recoveryState,
      reconnectAttempts,
      nextRetryDelay,
      asyncQueryState,
      currentRegion,
      homeRegion,
      teleportError,
      title,
      screenTitle,
    }),
    [
      layout,
      palette,
      customTheme,
      device,
      deviceOverride,
      screen,
      lastPrimaryTab,
      dialog,
      dense,
      tabs,
      chip,
      tileOk,
      invOpen,
      invActiveFolder,
      invSelectMode,
      invSelected,
      invAssetTypes,
      invRecentWindow,
      invMoveModal,
      invPurgeModal,
      invNewFolderModal,
      invItems,
      dismissed,
      pinned,
      landmarks,
      lureState,
      chatSent,
      chatTyping,
      chatTypingWho,
      toggles,
      cond,
      hudOn,
      hudPicker,
      target,
      targetPicker,
      navPeek,
      cPad,
      cHeld,
      cRun,
      cCam,
      cEdit,
      cFlash,
      cReason,
      cTog,
      rMode,
      paneMode,
      sidePaneVisible,
      rOpen,
      rMenu,
      cDock,
      flOpen,
      flMin,
      flShade,
      flZ,
      menu,
      storedAccounts,
      selectedAccountId,
      loginAvatarName,
      loginPassword,
      loginMode,
      loginGrid,
      loginStartLocation,
      loginCustomStart,
      loginBusy,
      loginError,
      loginAuthPhase,
      loginMfaCode,
      loginMfaTrustDevice,
      loginMfaHash,
      loginMfaError,
      loginStatusMessage,
      customGrids,
      addGrid,
      addGridName,
      addGridHost,
      addGridLookupStatus,
      addGridLookupMessage,
      addGridInfo,
      searchFrom,
      searchTab,
      searchQuery,
      searchState,
      reconnecting,
      toast,
      announcement,
      invFilterQuery,
      offlineRunning,
      offlineUser,
      offlineAccountModal,
      offlineAccountFirstName,
      offlineAccountLastName,
      offlineAccountPassword,
      oarFile,
      oarRegionName,
      oarCoords,
      oarPrims,
      assetName,
      assetType,
      localAssets,
      offlineCacheSize,
      consoleLevel,
      consoleQuery,
      consoleAutoscroll,
      consoleLogs,
      prefs,
      parcelAudio,
      splitPaneVisible,
      masterVolume,
      voice,
      soundSheetOpen,
      cacheCleared,
      camPreset,
      lindenBalance,
      exchangeRate,
      recoveryState,
      reconnectAttempts,
      nextRetryDelay,
      asyncQueryState,
      currentRegion,
      homeRegion,
      teleportError,
      title,
      screenTitle,
    ]
  );

  const state = useMemo(
    () => ({
      ...appState,
      ...interactionState,
      ...syncState,
    }),
    [appState, interactionState, syncState]
  );

  return {
    state,
    appState,
    interactionState,
    syncState,
    actions,
    T,
    D,
    navMode,
  };
}
