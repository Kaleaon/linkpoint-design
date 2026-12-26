import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EventBus, intentReducer } from "../../../shared/eventBus.js";
import { LAYOUTS } from "../theme/layouts.js";
import { PALETTES, FAMILIES } from "../theme/palettes.js";
import { DEVICES,
  FLOATERS,
  HUD_DEFAULT,
  HUDS,
  AO_PANEL,
  AO_SLOTS,
  CBTN,
  GRIDS,
  SUBVIEW_PARENT,
  VIEWER_VERSION,
  MATERIAL_BRASS,
  MATERIAL_DEFAULTS,
  GEOMETRY_SAMPLE,
  GEOMETRY_DEFAULTS,
  GEOMETRY_STEPS,
  HOLD_PADS,
  HOLD_PAD_ACTIONS,
  TEXT_MODE_OBJECTS,
  TEXT_MODE_LANDMARKS,
  textModeObjectVerb,
  textModeLandmarkVerb,
  textModeUuidVerb,
  subView,
} from "../theme/constants.js";
import { DIALOGS } from "../theme/dialogs.js";
import {
  dpadFocusables,
  dpadIsTextEditable,
  dpadMove,
  dpadPick,
  dpadScope,
  dpadVisibleIn,
} from "./useDpadNav.js";
import { CACHE_ROWS, CHAT_REPLIES, INVENTORY_SOURCE } from "../data/content.js";
import {
  GAMEPAD_PRESETS,
  KEY_BINDINGS_DEFAULT,
  matchingGamepadPreset,
} from "../data/gamepad.js";
import {
  PAY_DEFAULT_VENDOR,
  PAY_TARGETS,
  payEvaluate,
  payFetchOutcome,
  paySuggestedCustom,
} from "../data/payment.js";
import {
  UPDATE_CHECK_FAILURE,
  UPDATE_SAMPLE_RELEASE,
  updateIsAvailable,
} from "../data/update.js";
import {
  BUG_CRASH_NOTES_MAX,
  BUG_CRASH_SENTENCE,
  BUG_MAX_STORED_REPORTS,
  BUG_REPORT_EMAIL,
  BUG_SAMPLE_REPORTS,
  bugCanSaveSnapshot,
  bugCaptureFromCompose,
  bugIsValidEndpoint,
  bugPendingCrash,
  bugReportCanSend,
} from "../data/bugreport.js";
import {
  UPLOAD_DEFAULT_DESC,
  UPLOAD_KINDS,
  UPLOAD_MAX_DESC,
  UPLOAD_MAX_NAME,
  UPLOAD_MAX_RECEIPTS,
  UPLOAD_SAMPLES,
  uploadDetectKind,
  uploadFirstSampleForKind,
  uploadFormatByteSize,
  uploadIsReady,
  uploadKindForType,
} from "../data/upload.js";
import {
  decodeSharedTheme,
  encodeSharedTheme,
  readSavedTheme,
  sanitizeTheme,
  themeFromPalette,
  THEME_STORAGE_KEY,
} from "../theme/customTheme.js";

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
  const deviceForViewport = useCallback(() => {
    const width = window.innerWidth;
    if (width >= 1280) return "desk";
    if (width >= 900) return "tab";
    if (width >= 600) return "fold";
    return width >= 400 ? "and" : "ios";
  }, []);
  const [device, setDevice] = useState(deviceForViewport);
  const [screen, setScreen] = useState("Chat");
  const [dialog, setDialog] = useState(null);
  // D237 (F1 piece 3a): flip soft-key state — the LSK destination menu
  // and the text-entry flag the soft-key bar labels read.
  const [softKeyMenu, setSoftKeyMenu] = useState(false);
  const [textEntry, setTextEntry] = useState(false);
  const [dense, setDense] = useState(false);
  // D258 (P2): Appearance preset groups — Android AppearancePicker.kt.
  // All groups start minimized; presetFamily filters the groups shown.
  const [presetExpanded, setPresetExpanded] = useState([]);
  const [presetFamily, setPresetFamily] = useState("ALL");
  const [tabs, setTabs] = useState({
    Chat: "LOCAL",
    Friends: "ALL",
    Diagnostics: "AGNI",
  });
  const [chip, setChip] = useState("Nyx Vaher");
  const [tileOk, setTileOk] = useState(true);
  const [invOpen, setInvOpen] = useState({ Objects: true });
  const [invSelectMode, setInvSelectMode] = useState(false);
  const [invSelected, setInvSelected] = useState([]);
  const [invMoveModal, setInvMoveModal] = useState(false);
  const [invGiveModal, setInvGiveModal] = useState(false);
  const [invGiveQuery, setInvGiveQuery] = useState("");
  const [invGiveUuid, setInvGiveUuid] = useState("");
  const [invItems, setInvItems] = useState(() =>
    INVENTORY_SOURCE.map(([name, icon, depth, parent, ver, tags]) => ({
      name,
      icon,
      depth,
      parent,
      ver,
      tags: tags || [],
    }))
  );
  const [dismissed, setDismissed] = useState({});
  const [pinned, setPinned] = useState({});
  const [lureState, setLureState] = useState({});
  // Chat composer — ported from the mockup's sendChat (index.html:2320):
  // sent messages per channel key, plus the simulated reply typing state.
  const [chatSent, setChatSent] = useState({});
  // D276 (B1 piece 2): the message-row ⋯ menu — blockedSenders is the
  // session block set (name -> true); msgMenu is the mId of the message
  // whose overflow menu is open, or null. The Mute List screen keeps
  // its own six sample entries — the two stores are not yet unified
  // (the D267 divergence, queued not papered over).
  const [blockedSenders, setBlockedSenders] = useState({});
  const [msgMenu, setMsgMenu] = useState(null);
  const [chatTyping, setChatTyping] = useState(false);
  const [chatTypingWho, setChatTypingWho] = useState("");
  const [toggles, setToggles] = useState({
    largeType: false,
    push: true,
    voice: true,
    chatCmds: true,
    autoresponse: true,
    rlv: false,
    shadows: false,
    battery: true,
    timestamps: true,
    imLogs: true,
    mediaAuto: false,
    showOnline: true,
    typingSent: true,
    cacheOnExit: false,
    // D246 (A4 piece 1): hardware input — Android InputConfig
    // (keyboardEnabled / gamepadEnabled / invertLookY / invertLookX).
    keyboardEnabled: true,
    gamepadEnabled: true,
    invertLookY: false,
    invertLookX: false,
    // D637 (Android PR #487): handheld gyro camera, off by default —
    // motion input is opt-in; sensor presence is derived, not stored.
    gyroCamera: false,
    // D251 (A6): graphics — Android GraphicsSettingsSection (6bb511b5):
    // dynamicResolutionEnabled / predictiveTexturePreloading /
    // gpuSkinningEnabled / dynamicSkyIbl / glowOn, all on by default.
    dynamicResolution: true,
    predictivePreload: true,
    gpuSkinning: true,
    skyIbl: true,
    glow: true,
    // D614 (app→design sync intake, Android PR #383): per-channel
    // notification switches + connection/background switches. Sample
    // state only — the app owns the real defaults.
    notifPrivateIM: true,
    notifGroupChat: true,
    notifLocalChat: false,
    notifWorldAlerts: true,
    autoReconnect: true,
    keepWifiAwake: false,
    // D627 (Android PR #568): head-tracked spatial audio preference,
    // on by default in the app; active state is derived, not stored.
    headTrackedSpatialAudio: true,
  });
  // Everything the preferences screens expose as a <select>: one flat bag so a
  // new preference is one entry here plus one card, not a new state key each time.
  const [prefs, setPrefs] = useState(() => {
    let savedVerbosity = "simple";
    try {
      const val = localStorage.getItem("telemetryVerbosity");
      if (val === "simple" || val === "advanced") {
        savedVerbosity = val;
      }
    } catch {
      /* ignore storage error */
    }
    return {
      draw: "96 m",
      quality: "Mid",
      fps: "60 fps",
      complexity: "80 000",
      volume: "70%",
      translate: "Off",
      maturity: "Moderate",
      bandwidth: "1 500 kbps",
      cacheLimit: 512,
      cacheLoc: "Internal storage",
      telemetryVerbosity: savedVerbosity,
      // D246 (A4 piece 1): controls — Android InputConfig defaults
      // (GamepadPreset.SL_STANDARD, LeftStickMode.SL_STRAFE, deadzone 0.15,
      // lookSensitivity 1.0, turnSpeed 2.1 rad/s), as stepped selects.
      gamepadPreset: "SL Standard",
      leftStickMode: "Twin-Stick (Move & Strafe)",
      stickDeadzone: "15%",
      lookSensitivity: "1.00×",
      turnSpeed: "2.1 rad/s",
      gyroSensitivity: "1.00×",
      // D251 (A6): graphics — Android GraphicsPreset / Prefs defaults
      // (maxDrawnObjects 1000, lodFactor 1.25, shadowResolutionScale 1.0,
      // vramBudgetMb 256), as stepped selects; quality is now the 7-tier
      // Android ladder (Low..Ultra, Mid recommended) instead of the old
      // 4-option list — "Balanced" maps to Mid per GraphicsPreset.byKey.
      maxObjects: "1000",
      lodFactor: "1.25×",
      shadowScale: "1.00×",
      vram: "256 MB",
      fov: "60°",
    };
  });
  const [cacheCleared, setCacheCleared] = useState({});
  const [camPreset, setCamPreset] = useState("ORBIT");
  const [cond, setCond] = useState("normal");
  const [hudOn, setHudOn] = useState({ ...HUD_DEFAULT });
  const [hudPos, setHudPos] = useState({});
  const [hudPicker, setHudPicker] = useState(false);
  const [hudScale, setHudScale] = useState(1);
  const [hudPadPreset, setHudPadPreset] = useState("compact");
  const [hudPad, setHudPad] = useState(12);
  // D261: the AO panel — closed by default (FLOATING, closed per the
  // registry); its position lives in hudPos under AO_PANEL.id, the AO
  // is on, and the avatar is standing.
  const [aoPanelOpen, setAoPanelOpen] = useState(false);
  const [aoEnabled, setAoEnabled] = useState(true);
  const [aoActiveSlot, setAoActiveSlot] = useState("stand");
  const [aoMinimised, setAoMinimised] = useState(false);
  // D651: the AO docked detent host (mirror 569/573) — peek by default.
  const [aoDetent, setAoDetent] = useState("peek");
  // D666: RLVa run+sit locks (mirror 591 / Android PR #796) — sample
  // lock set for the audit readout; emergency clear empties it and is
  // never itself locked away.
  const [rlvaLocks, setRlvaLocks] = useState({
    alwaysRun: true, tempRun: true, sitGround: true, sitDistanceM: 1.5,
  });
  const clearRlvaLocks = useCallback(() => {
    setRlvaLocks({ alwaysRun: false, tempRun: false, sitGround: false, sitDistanceM: null });
  }, []);
  // D668: SurfaceInfo touch sample (mirror 592 / Android PR #815).
  // ST is raw; UV is the TE-transformed mapping (outside 0-1 here,
  // never silently clamped). Binormal unknown says so — never
  // fabricated. Phase: idle -> grabbed -> updated -> idle (degrab,
  // offered only after a grab, never unconditionally).
  const [touchSurface, setTouchSurface] = useState({
    face: 3, st: [0.25, 0.75], uv: [1.25, -0.5],
    normal: "measured", binormal: "unknown", phase: "idle",
  });
  const cycleTouchSurface = useCallback(() => {
    setTouchSurface((ts) => ({
      ...ts,
      phase: ts.phase === "idle" ? "grabbed" : ts.phase === "grabbed" ? "updated" : "idle",
    }));
  }, []);
  // D670: notecard embedded-items sample (mirror 593 / Android
  // PR #806). edit = 3 embedded preserved on save; malformed =
  // embedded block unreadable, save fails closed (never silently
  // strips); create = new notecard, 0 embedded, nothing to preserve.
  const [notecardEditor, setNotecardEditor] = useState({ mode: "edit", embedded: 3 });
  const cycleNotecardEditor = useCallback(() => {
    setNotecardEditor((nc) =>
      nc.mode === "edit" ? { mode: "malformed", embedded: 3 }
      : nc.mode === "malformed" ? { mode: "create", embedded: 0 }
      : { mode: "edit", embedded: 3 });
  }, []);
  // D671: scaled-scene render-scale sample (mirror 594 / Android
  // PR #662). native = 1.00x armed-not-scaling; scaled = 0.72x
  // ladder step, HUD native; unsupported = no GLES 3 target;
  // degraded = bloom allocation failed, scene still renders.
  const [renderScale, setRenderScale] = useState({ mode: "native" });
  const cycleRenderScale = useCallback(() => {
    setRenderScale((rs) => ({ mode:
      rs.mode === "native" ? "scaled" : rs.mode === "scaled" ? "unsupported"
      : rs.mode === "unsupported" ? "degraded" : "native" }));
  }, []);
  // D675: per-grid web-storage sample (mirror 596 / Android PR
  // #848). isolated = own store per grid; clear-this = this grid
  // only, grid stays saved; clear-all = every store, still not
  // delete-grid; fallback = shared profile, shown openly.
  const [webStorage, setWebStorage] = useState({ mode: "isolated" });
  const cycleWebStorage = useCallback(() => {
    setWebStorage((ws) => ({ mode:
      ws.mode === "isolated" ? "clear-this" : ws.mode === "clear-this" ? "clear-all"
      : ws.mode === "clear-all" ? "fallback" : "isolated" }));
  }, []);
  // D677: planet render-budget sample (mirror 597 / Android PR
  // #798). standard / constrained / battery / thermal / pip (cap
  // reasons distinct) / unsupported (notice shown, Leave enabled).
  const [planetBudget, setPlanetBudget] = useState({ mode: "standard" });
  const cyclePlanetBudget = useCallback(() => {
    setPlanetBudget((pb) => ({ mode:
      pb.mode === "standard" ? "constrained" : pb.mode === "constrained" ? "battery"
      : pb.mode === "battery" ? "thermal" : pb.mode === "thermal" ? "pip"
      : pb.mode === "pip" ? "unsupported" : "standard" }));
  }, []);
  // D679: single viewport-host sample (mirror 604 / Apple #208).
  // single / recreate (camera/FOV/selection preserved) / cache
  // (budgets + eviction named) / lod (histogram) / degraded.
  const [viewportHost, setViewportHost] = useState({ mode: "single" });
  const cycleViewportHost = useCallback(() => {
    setViewportHost((vh) => ({ mode:
      vh.mode === "single" ? "recreate" : vh.mode === "recreate" ? "cache"
      : vh.mode === "cache" ? "lod" : vh.mode === "lod" ? "degraded" : "single" }));
  }, []);
  // D681: platform-build sample (mirror 605 / Apple #211).
  // slices / fallback / immersive / voice / ungated.
  const [platformBuild, setPlatformBuild] = useState({ mode: "slices" });
  const cyclePlatformBuild = useCallback(() => {
    setPlatformBuild((pb2) => ({ mode:
      pb2.mode === "slices" ? "fallback" : pb2.mode === "fallback" ? "immersive"
      : pb2.mode === "immersive" ? "voice" : pb2.mode === "voice" ? "ungated" : "slices" }));
  }, []);
  // D683: focus-provenance sample (mirror 606 / Apple #195).
  // wrapper / ring / canvas / header / guardrail.
  const [focusProvenance, setFocusProvenance] = useState({ mode: "wrapper" });
  const cycleFocusProvenance = useCallback(() => {
    setFocusProvenance((fp) => ({ mode:
      fp.mode === "wrapper" ? "ring" : fp.mode === "ring" ? "canvas"
      : fp.mode === "canvas" ? "header" : fp.mode === "header" ? "guardrail" : "wrapper" }));
  }, []);
  // D685: localization-ratchet sample (mirror 607/608, #187).
  // coverage / offenders / ratchet / claimed / unknown.
  const [localization, setLocalization] = useState({ mode: "coverage" });
  const cycleLocalization = useCallback(() => {
    setLocalization((lz) => ({ mode:
      lz.mode === "coverage" ? "offenders" : lz.mode === "offenders" ? "ratchet"
      : lz.mode === "ratchet" ? "claimed" : lz.mode === "claimed" ? "unknown" : "coverage" }));
  }, []);
  // D685: world-tools capability sample (mirror 607/608, #167).
  // granted / readonly / pending / destructive / invalid.
  const [worldTools, setWorldTools] = useState({ mode: "granted" });
  const cycleWorldTools = useCallback(() => {
    setWorldTools((wt) => ({ mode:
      wt.mode === "granted" ? "readonly" : wt.mode === "readonly" ? "pending"
      : wt.mode === "pending" ? "destructive" : wt.mode === "destructive" ? "invalid" : "granted" }));
  }, []);
  // D687: teleport-failure sample (mirror 612, Android #851).
  // expected / unexpected / invalid / unknown / provenance.
  const [teleportFailure, setTeleportFailure] = useState({ mode: "expected" });
  const cycleTeleportFailure = useCallback(() => {
    setTeleportFailure((tf) => ({ mode:
      tf.mode === "expected" ? "unexpected" : tf.mode === "unexpected" ? "invalid"
      : tf.mode === "invalid" ? "unknown" : tf.mode === "unknown" ? "provenance" : "expected" }));
  }, []);
  // D689: profile/contacts sample (mirror 613, Apple #207).
  // profile / contacts / ambiguous / textbox / verbs.
  const [profileContacts, setProfileContacts] = useState({ mode: "profile" });
  const cycleProfileContacts = useCallback(() => {
    setProfileContacts((pc) => ({ mode:
      pc.mode === "profile" ? "contacts" : pc.mode === "contacts" ? "ambiguous"
      : pc.mode === "ambiguous" ? "textbox" : pc.mode === "textbox" ? "verbs" : "profile" }));
  }, []);
  // D691: staged-engine sample (mirror 614, Apple #216).
  // stable / optin / effects / lod / defects.
  const [stagedEngine, setStagedEngine] = useState({ mode: "stable" });
  const cycleStagedEngine = useCallback(() => {
    setStagedEngine((se) => ({ mode:
      se.mode === "stable" ? "optin" : se.mode === "optin" ? "effects"
      : se.mode === "effects" ? "lod" : se.mode === "lod" ? "defects" : "stable" }));
  }, []);
  // D693: state-observation sample (mirror 615/616, Apple #192).
  // owner / derived / ignored / lifecycle / defects.
  const [stateObservation, setStateObservation] = useState({ mode: "owner" });
  const cycleStateObservation = useCallback(() => {
    setStateObservation((so) => ({ mode:
      so.mode === "owner" ? "derived" : so.mode === "derived" ? "ignored"
      : so.mode === "ignored" ? "lifecycle" : so.mode === "lifecycle" ? "defects" : "owner" }));
  }, []);
  // D695: voice/identity sample (mirror 617/618).
  // ready / restart / idle / identity / defects.
  const [voiceIdentity, setVoiceIdentity] = useState({ mode: "ready" });
  const cycleVoiceIdentity = useCallback(() => {
    setVoiceIdentity((vi) => ({ mode:
      vi.mode === "ready" ? "restart" : vi.mode === "restart" ? "idle"
      : vi.mode === "idle" ? "identity" : vi.mode === "identity" ? "defects" : "ready" }));
  }, []);
  // D697: unpack sample (mirror 619).
  // rez / progress / done / partial / defects.
  const [unpackRez, setUnpackRez] = useState({ mode: "rez" });
  const cycleUnpackRez = useCallback(() => {
    setUnpackRez((ur) => ({ mode:
      ur.mode === "rez" ? "progress" : ur.mode === "progress" ? "done"
      : ur.mode === "done" ? "partial" : ur.mode === "partial" ? "defects" : "rez" }));
  }, []);
  // D700: session/language sample (mirror 621).
  // logout / cleared / language / merge / defects.
  const [sessionLanguage, setSessionLanguage] = useState({ mode: "logout" });
  const cycleSessionLanguage = useCallback(() => {
    setSessionLanguage((sl) => ({ mode:
      sl.mode === "logout" ? "cleared" : sl.mode === "cleared" ? "language"
      : sl.mode === "language" ? "merge" : sl.mode === "merge" ? "defects" : "logout" }));
  }, []);
  // D702: capability/hub sample (mirror 622).
  // host / hub / notifications / catalog / defects.
  const [capabilityHub, setCapabilityHub] = useState({ mode: "host" });
  const cycleCapabilityHub = useCallback(() => {
    setCapabilityHub((ch) => ({ mode:
      ch.mode === "host" ? "hub" : ch.mode === "hub" ? "notifications"
      : ch.mode === "notifications" ? "catalog" : ch.mode === "catalog" ? "defects" : "host" }));
  }, []);
  // D704: chat-log export sample (mirror 623).
  // export / empty / hosts / audit / defects.
  const [chatLogExport, setChatLogExport] = useState({ mode: "export" });
  const cycleChatLogExport = useCallback(() => {
    setChatLogExport((ce) => ({ mode:
      ce.mode === "export" ? "empty" : ce.mode === "empty" ? "hosts"
      : ce.mode === "hosts" ? "audit" : ce.mode === "audit" ? "defects" : "export" }));
  }, []);
  // D706: deadline/storage sample (mirror 624).
  // deadline / timeout / orphan / live / defects.
  const [deadlineStorage, setDeadlineStorage] = useState({ mode: "deadline" });
  const cycleDeadlineStorage = useCallback(() => {
    setDeadlineStorage((ds) => ({ mode:
      ds.mode === "deadline" ? "timeout" : ds.mode === "timeout" ? "orphan"
      : ds.mode === "orphan" ? "live" : ds.mode === "live" ? "defects" : "deadline" }));
  }, []);
  // D708: profile/SLurl sample (mirror 625).
  // loading / hub / slurl / cached / defects.
  const [profileSlurl, setProfileSlurl] = useState({ mode: "loading" });
  const cycleProfileSlurl = useCallback(() => {
    setProfileSlurl((ps) => ({ mode:
      ps.mode === "loading" ? "hub" : ps.mode === "hub" ? "slurl"
      : ps.mode === "slurl" ? "cached" : ps.mode === "cached" ? "defects" : "loading" }));
  }, []);
  // D710: profile-offline sample (mirror 626).
  // unavailable / retained / loading / retry / defects.
  const [profileOffline, setProfileOffline] = useState({ mode: "unavailable" });
  const cycleProfileOffline = useCallback(() => {
    setProfileOffline((po) => ({ mode:
      po.mode === "unavailable" ? "retained" : po.mode === "retained" ? "loading"
      : po.mode === "loading" ? "retry" : po.mode === "retry" ? "defects" : "unavailable" }));
  }, []);
  // D712: bounded-download sample (mirror 627).
  // declared / streaming / forwarding / cancel / defects.
  const [boundedDownload, setBoundedDownload] = useState({ mode: "declared" });
  const cycleBoundedDownload = useCallback(() => {
    setBoundedDownload((bd) => ({ mode:
      bd.mode === "declared" ? "streaming" : bd.mode === "streaming" ? "forwarding"
      : bd.mode === "forwarding" ? "cancel" : bd.mode === "cancel" ? "defects" : "declared" }));
  }, []);
  // D714: grid-sweep sample (mirror 628).
  // ordered / orphan / aliases / default / defects.
  const [gridSweep, setGridSweep] = useState({ mode: "ordered" });
  const cycleGridSweep = useCallback(() => {
    setGridSweep((gs) => ({ mode:
      gs.mode === "ordered" ? "orphan" : gs.mode === "orphan" ? "aliases"
      : gs.mode === "aliases" ? "default" : gs.mode === "default" ? "defects" : "ordered" }));
  }, []);
  // D716: cap-verdict sample (mirror 629).
  // verdict / user / stall / doubles / defects.
  const [capVerdict, setCapVerdict] = useState({ mode: "verdict" });
  const cycleCapVerdict = useCallback(() => {
    setCapVerdict((cv) => ({ mode:
      cv.mode === "verdict" ? "user" : cv.mode === "user" ? "stall"
      : cv.mode === "stall" ? "doubles" : cv.mode === "doubles" ? "defects" : "verdict" }));
  }, []);
  // D718: status-notice sample (mirror 630).
  // typed / language / transient / verbatim / defects.
  const [statusNotice, setStatusNotice] = useState({ mode: "typed" });
  const cycleStatusNotice = useCallback(() => {
    setStatusNotice((sn) => ({ mode:
      sn.mode === "typed" ? "language" : sn.mode === "language" ? "transient"
      : sn.mode === "transient" ? "verbatim" : sn.mode === "verbatim" ? "defects" : "typed" }));
  }, []);
  // D720: profile-notice sample (mirror 631).
  // identity / fallback / template / capdouble / defects.
  const [profileNotice, setProfileNotice] = useState({ mode: "identity" });
  const cycleProfileNotice = useCallback(() => {
    setProfileNotice((pn) => ({ mode:
      pn.mode === "identity" ? "fallback" : pn.mode === "fallback" ? "template"
      : pn.mode === "template" ? "capdouble" : pn.mode === "capdouble" ? "defects" : "identity" }));
  }, []);
  // D722: teleport-notice sample (mirror 632).
  // typed / retranslate / unknown / ratchet / defects.
  const [teleportNotice, setTeleportNotice] = useState({ mode: "typed" });
  const cycleTeleportNotice = useCallback(() => {
    setTeleportNotice((tn) => ({ mode:
      tn.mode === "typed" ? "retranslate" : tn.mode === "retranslate" ? "unknown"
      : tn.mode === "unknown" ? "ratchet" : tn.mode === "ratchet" ? "defects" : "typed" }));
  }, []);
  // D724: login-error sample (mirror 633).
  // typed / retranslate / unknown / critical / defects.
  const [loginErrorNotice, setLoginErrorNotice] = useState({ mode: "typed" });
  const cycleLoginErrorNotice = useCallback(() => {
    setLoginErrorNotice((le) => ({ mode:
      le.mode === "typed" ? "retranslate" : le.mode === "retranslate" ? "unknown"
      : le.mode === "unknown" ? "critical" : le.mode === "critical" ? "defects" : "typed" }));
  }, []);
  // D726: release-symbols sample (mirror 634).
  // readable / gated / noted / partial / defects.
  const [releaseSymbols, setReleaseSymbols] = useState({ mode: "readable" });
  const cycleReleaseSymbols = useCallback(() => {
    setReleaseSymbols((rs) => ({ mode:
      rs.mode === "readable" ? "gated" : rs.mode === "gated" ? "noted"
      : rs.mode === "noted" ? "partial" : rs.mode === "partial" ? "defects" : "readable" }));
  }, []);
  // D728: test-environment sample (mirror 635).
  // named / fresh / plural / partial / defects.
  const [testEnvironment, setTestEnvironment] = useState({ mode: "named" });
  const cycleTestEnvironment = useCallback(() => {
    setTestEnvironment((te) => ({ mode:
      te.mode === "named" ? "fresh" : te.mode === "fresh" ? "plural"
      : te.mode === "plural" ? "partial" : te.mode === "partial" ? "defects" : "named" }));
  }, []);
  // D730: observable-stores sample (mirror 636).
  // migrating / unchanged / deduped / parity / defects.
  const [observableStores, setObservableStores] = useState({ mode: "migrating" });
  const cycleObservableStores = useCallback(() => {
    setObservableStores((os) => ({ mode:
      os.mode === "migrating" ? "unchanged" : os.mode === "unchanged" ? "deduped"
      : os.mode === "deduped" ? "parity" : os.mode === "parity" ? "defects" : "migrating" }));
  }, []);
  // D732: full-suite sample (mirror 637).
  // fullsuite / windows / migrating / gated / defects.
  const [fullSuite, setFullSuite] = useState({ mode: "fullsuite" });
  const cycleFullSuite = useCallback(() => {
    setFullSuite((fs) => ({ mode:
      fs.mode === "fullsuite" ? "windows" : fs.mode === "windows" ? "migrating"
      : fs.mode === "migrating" ? "gated" : fs.mode === "gated" ? "defects" : "fullsuite" }));
  }, []);
  // D734: narrow-panel sample (mirror 638).
  // stacked / panelwidth / labels / rowname / defects.
  const [narrowPanel, setNarrowPanel] = useState({ mode: "stacked" });
  const cycleNarrowPanel = useCallback(() => {
    setNarrowPanel((np) => ({ mode:
      np.mode === "stacked" ? "panelwidth" : np.mode === "panelwidth" ? "labels"
      : np.mode === "labels" ? "rowname" : np.mode === "rowname" ? "defects" : "stacked" }));
  }, []);
  // D736: panel-consumer sample (mirror 639).
  // wired / seam / batch / verdict / defects.
  const [panelConsumer, setPanelConsumer] = useState({ mode: "wired" });
  const cyclePanelConsumer = useCallback(() => {
    setPanelConsumer((pc) => ({ mode:
      pc.mode === "wired" ? "seam" : pc.mode === "seam" ? "batch"
      : pc.mode === "batch" ? "verdict" : pc.mode === "verdict" ? "defects" : "wired" }));
  }, []);
  // D738: renderer-recovery sample (mirror 640).
  // marker / malformed / retry / optional / defects.
  const [rendererRecovery, setRendererRecovery] = useState({ mode: "marker" });
  const cycleRendererRecovery = useCallback(() => {
    setRendererRecovery((rr) => ({ mode:
      rr.mode === "marker" ? "malformed" : rr.mode === "malformed" ? "retry"
      : rr.mode === "retry" ? "optional" : rr.mode === "optional" ? "defects" : "marker" }));
  }, []);
  // D740: marker-durability sample (mirror 641).
  // durable / failclosed / clean / clear / defects.
  const [markerDurability, setMarkerDurability] = useState({ mode: "durable" });
  const cycleMarkerDurability = useCallback(() => {
    setMarkerDurability((md) => ({ mode:
      md.mode === "durable" ? "failclosed" : md.mode === "failclosed" ? "clean"
      : md.mode === "clean" ? "clear" : md.mode === "clear" ? "defects" : "durable" }));
  }, []);
  // D742: attempt-gate sample (mirror 642).
  // optional / cancel / singleflight / bothfail / defects.
  const [attemptGate, setAttemptGate] = useState({ mode: "optional" });
  const cycleAttemptGate = useCallback(() => {
    setAttemptGate((ag) => ({ mode:
      ag.mode === "optional" ? "cancel" : ag.mode === "cancel" ? "singleflight"
      : ag.mode === "singleflight" ? "bothfail" : ag.mode === "bothfail" ? "defects" : "optional" }));
  }, []);
  // D744: safe-mode sample (mirror 643).
  // latched / placeholder / usable / retryexit / defects.
  const [safeMode, setSafeMode] = useState({ mode: "latched" });
  const cycleSafeMode = useCallback(() => {
    setSafeMode((sm) => ({ mode:
      sm.mode === "latched" ? "placeholder" : sm.mode === "placeholder" ? "usable"
      : sm.mode === "usable" ? "retryexit" : sm.mode === "retryexit" ? "defects" : "latched" }));
  }, []);
  // D746: deferred-staging sample (mirror 644).
  // firstframe / budget / singleowner / atomic / defects.
  const [deferredStaging, setDeferredStaging] = useState({ mode: "firstframe" });
  const cycleDeferredStaging = useCallback(() => {
    setDeferredStaging((ds) => ({ mode:
      ds.mode === "firstframe" ? "budget" : ds.mode === "budget" ? "singleowner"
      : ds.mode === "singleowner" ? "atomic" : ds.mode === "atomic" ? "defects" : "firstframe" }));
  }, []);
  // D748: session-recovery sample (mirror 645).
  // recovering / paused / budget / deadletter / defects.
  const [sessionRecovery, setSessionRecovery] = useState({ mode: "recovering" });
  const cycleSessionRecovery = useCallback(() => {
    setSessionRecovery((sr) => ({ mode:
      sr.mode === "recovering" ? "paused" : sr.mode === "paused" ? "budget"
      : sr.mode === "budget" ? "deadletter" : sr.mode === "deadletter" ? "defects" : "recovering" }));
  }, []);
  // D750: live-recovery sample (mirror 646).
  // live / path / scene / window / defects.
  const [liveRecovery, setLiveRecovery] = useState({ mode: "live" });
  const cycleLiveRecovery = useCallback(() => {
    setLiveRecovery((lr) => ({ mode:
      lr.mode === "live" ? "path" : lr.mode === "path" ? "scene"
      : lr.mode === "scene" ? "window" : lr.mode === "window" ? "defects" : "live" }));
  }, []);
  // D752: capability-honesty sample (mirror 647).
  // probe / nosession / verbs / consumer / defects.
  const [capabilityHonesty, setCapabilityHonesty] = useState({ mode: "probe" });
  const cycleCapabilityHonesty = useCallback(() => {
    setCapabilityHonesty((ch) => ({ mode:
      ch.mode === "probe" ? "nosession" : ch.mode === "nosession" ? "verbs"
      : ch.mode === "verbs" ? "consumer" : ch.mode === "consumer" ? "defects" : "probe" }));
  }, []);
  // D754: presence-verb-gate sample (mirror 648).
  // bridge / presence / verbgate / verify / defects.
  const [presenceVerbGate, setPresenceVerbGate] = useState({ mode: "bridge" });
  const cyclePresenceVerbGate = useCallback(() => {
    setPresenceVerbGate((pv) => ({ mode:
      pv.mode === "bridge" ? "presence" : pv.mode === "presence" ? "verbgate"
      : pv.mode === "verbgate" ? "verify" : pv.mode === "verify" ? "defects" : "bridge" }));
  }, []);
  // D756: held-intent sample (mirror 649).
  // pending / accepted / drain / terminal / defects.
  const [heldIntent, setHeldIntent] = useState({ mode: "pending" });
  const cycleHeldIntent = useCallback(() => {
    setHeldIntent((hi) => ({ mode:
      hi.mode === "pending" ? "accepted" : hi.mode === "accepted" ? "drain"
      : hi.mode === "drain" ? "terminal" : hi.mode === "terminal" ? "defects" : "pending" }));
  }, []);
  // D758: supersede-confirm sample (mirror 650).
  // supersede / outcomes / attach / named / defects.
  const [supersedeConfirm, setSupersedeConfirm] = useState({ mode: "supersede" });
  const cycleSupersedeConfirm = useCallback(() => {
    setSupersedeConfirm((sc) => ({ mode:
      sc.mode === "supersede" ? "outcomes" : sc.mode === "outcomes" ? "attach"
      : sc.mode === "attach" ? "named" : sc.mode === "named" ? "defects" : "supersede" }));
  }, []);
  // D760: retained-gate sample (mirror 651).
  // retained / handoff / gate / absent / defects.
  const [retainedGate, setRetainedGate] = useState({ mode: "retained" });
  const cycleRetainedGate = useCallback(() => {
    setRetainedGate((rg) => ({ mode:
      rg.mode === "retained" ? "handoff" : rg.mode === "handoff" ? "gate"
      : rg.mode === "gate" ? "absent" : rg.mode === "absent" ? "defects" : "retained" }));
  }, []);
  // D763: terminal-outcome sample (mirror 652).
  // exhausted / retained / latch / verdict / defects.
  const [terminalOutcome, setTerminalOutcome] = useState({ mode: "exhausted" });
  const cycleTerminalOutcome = useCallback(() => {
    setTerminalOutcome((to) => ({ mode:
      to.mode === "exhausted" ? "retained" : to.mode === "retained" ? "latch"
      : to.mode === "latch" ? "verdict" : to.mode === "verdict" ? "defects" : "exhausted" }));
  }, []);
  // D766: failure-notice sample (mirror 653).
  // banner / details / retry / owner / defects.
  const [failureNotice, setFailureNotice] = useState({ mode: "banner" });
  const cycleFailureNotice = useCallback(() => {
    setFailureNotice((fn) => ({ mode:
      fn.mode === "banner" ? "details" : fn.mode === "details" ? "retry"
      : fn.mode === "retry" ? "owner" : fn.mode === "owner" ? "defects" : "banner" }));
  }, []);
  // D768: rearm-gate sample (mirror 654).
  // prefoff / armed / capped / once / defects.
  const [rearmGate, setRearmGate] = useState({ mode: "prefoff" });
  const cycleRearmGate = useCallback(() => {
    setRearmGate((rg) => ({ mode:
      rg.mode === "prefoff" ? "armed" : rg.mode === "armed" ? "capped"
      : rg.mode === "capped" ? "once" : rg.mode === "once" ? "defects" : "prefoff" }));
  }, []);
  // D770: exhausted-surface sample (mirror 655).
  // surface / episode / typed / retained / defects.
  const [exhaustedSurface, setExhaustedSurface] = useState({ mode: "surface" });
  const cycleExhaustedSurface = useCallback(() => {
    setExhaustedSurface((es) => ({ mode:
      es.mode === "surface" ? "episode" : es.mode === "episode" ? "typed"
      : es.mode === "typed" ? "retained" : es.mode === "retained" ? "defects" : "surface" }));
  }, []);
  // D772: retry-budget sample (mirror 656).
  // budget / retained / passive / generation / defects.
  const [retryBudget, setRetryBudget] = useState({ mode: "budget" });
  const cycleRetryBudget = useCallback(() => {
    setRetryBudget((rb) => ({ mode:
      rb.mode === "budget" ? "retained" : rb.mode === "retained" ? "passive"
      : rb.mode === "passive" ? "generation" : rb.mode === "generation" ? "defects" : "budget" }));
  }, []);
  // D774: locale-decimal sample (mirror 657).
  // locale / grouping / typed / once / defects.
  const [localeDecimal, setLocaleDecimal] = useState({ mode: "locale" });
  const cycleLocaleDecimal = useCallback(() => {
    setLocaleDecimal((ld) => ({ mode:
      ld.mode === "locale" ? "grouping" : ld.mode === "grouping" ? "typed"
      : ld.mode === "typed" ? "once" : ld.mode === "once" ? "defects" : "locale" }));
  }, []);
  // D776: decimal-display sample (mirror 658).
  // roundtrip / plain / zero / window / defects.
  const [decimalDisplay, setDecimalDisplay] = useState({ mode: "roundtrip" });
  const cycleDecimalDisplay = useCallback(() => {
    setDecimalDisplay((dd) => ({ mode:
      dd.mode === "roundtrip" ? "plain" : dd.mode === "plain" ? "zero"
      : dd.mode === "zero" ? "window" : dd.mode === "window" ? "defects" : "roundtrip" }));
  }, []);
  // D778: docked-reopen sample (mirror 659).
  // reason / exact / named / once / defects.
  const [dockedReopen, setDockedReopen] = useState({ mode: "reason" });
  const cycleDockedReopen = useCallback(() => {
    setDockedReopen((dr) => ({ mode:
      dr.mode === "reason" ? "exact" : dr.mode === "exact" ? "named"
      : dr.mode === "named" ? "once" : dr.mode === "once" ? "defects" : "reason" }));
  }, []);
  // D780: reopen-consumer sample (mirror 660).
  // consumer / labels / stale / language / defects.
  const [reopenConsumer, setReopenConsumer] = useState({ mode: "consumer" });
  const cycleReopenConsumer = useCallback(() => {
    setReopenConsumer((rc) => ({ mode:
      rc.mode === "consumer" ? "labels" : rc.mode === "labels" ? "stale"
      : rc.mode === "stale" ? "language" : rc.mode === "language" ? "defects" : "consumer" }));
  }, []);
  // D782: font-banner-stack sample (mirror 661).
  // scale / banner / stack / push / defects.
  const [fontBannerStack, setFontBannerStack] = useState({ mode: "scale" });
  const cycleFontBannerStack = useCallback(() => {
    setFontBannerStack((f) => ({ mode:
      f.mode === "scale" ? "banner" : f.mode === "banner" ? "stack"
      : f.mode === "stack" ? "push" : f.mode === "push" ? "defects" : "scale" }));
  }, []);
  // D784: snapshot-sound-cap sample (mirror 662).
  // snapshot / chatbar / sound / honest / defects.
  const [snapshotSoundCap, setSnapshotSoundCap] = useState({ mode: "snapshot" });
  const cycleSnapshotSoundCap = useCallback(() => {
    setSnapshotSoundCap((f) => ({ mode:
      f.mode === "snapshot" ? "chatbar" : f.mode === "chatbar" ? "sound"
      : f.mode === "sound" ? "honest" : f.mode === "honest" ? "defects" : "snapshot" }));
  }, []);
  // D786: gate-sound-retain sample (mirror 663).
  // gate / width / sound / retain / defects.
  const [gateSoundRetain, setGateSoundRetain] = useState({ mode: "gate" });
  const cycleGateSoundRetain = useCallback(() => {
    setGateSoundRetain((f) => ({ mode:
      f.mode === "gate" ? "width" : f.mode === "width" ? "sound"
      : f.mode === "sound" ? "retain" : f.mode === "retain" ? "defects" : "gate" }));
  }, []);
  // D788: stand-sound-payload sample (mirror 664).
  // stand / attach / payload / choice / defects.
  const [standSoundPayload, setStandSoundPayload] = useState({ mode: "stand" });
  const cycleStandSoundPayload = useCallback(() => {
    setStandSoundPayload((f) => ({ mode:
      f.mode === "stand" ? "attach" : f.mode === "attach" ? "payload"
      : f.mode === "payload" ? "choice" : f.mode === "choice" ? "defects" : "stand" }));
  }, []);
  // D790: flexi-budget sample (mirror 665).
  // range / rate / stagger / power / defects.
  const [flexiBudget, setFlexiBudget] = useState({ mode: "range" });
  const cycleFlexiBudget = useCallback(() => {
    setFlexiBudget((f) => ({ mode:
      f.mode === "range" ? "rate" : f.mode === "rate" ? "stagger"
      : f.mode === "stagger" ? "power" : f.mode === "power" ? "defects" : "range" }));
  }, []);
  // D792: pending-inert sample (mirror 666).
  // pending / ungated / closed / reopen / defects.
  const [pendingInert, setPendingInert] = useState({ mode: "pending" });
  const cyclePendingInert = useCallback(() => {
    setPendingInert((f) => ({ mode:
      f.mode === "pending" ? "ungated" : f.mode === "ungated" ? "closed"
      : f.mode === "closed" ? "reopen" : f.mode === "reopen" ? "defects" : "pending" }));
  }, []);
  // D794: ui-cues sample (mirror 667).
  // drawer / mute / kinds / equivalent / defects.
  const [uiCues, setUiCues] = useState({ mode: "drawer" });
  const cycleUiCues = useCallback(() => {
    setUiCues((f) => ({ mode:
      f.mode === "drawer" ? "mute" : f.mode === "mute" ? "kinds"
      : f.mode === "kinds" ? "equivalent" : f.mode === "equivalent" ? "defects" : "drawer" }));
  }, []);
  // D796: cue-consumer sample (mirror 668).
  // claim / settings / sink / performed / defects.
  const [cueConsumer, setCueConsumer] = useState({ mode: "claim" });
  const cycleCueConsumer = useCallback(() => {
    setCueConsumer((f) => ({ mode:
      f.mode === "claim" ? "settings" : f.mode === "settings" ? "sink"
      : f.mode === "sink" ? "performed" : f.mode === "performed" ? "defects" : "claim" }));
  }, []);
  // D798: snooze-cues sample (mirror 669).
  // snooze / unread / sites / titles / defects.
  const [snoozeCues, setSnoozeCues] = useState({ mode: "snooze" });
  const cycleSnoozeCues = useCallback(() => {
    setSnoozeCues((f) => ({ mode:
      f.mode === "snooze" ? "unread" : f.mode === "unread" ? "sites"
      : f.mode === "sites" ? "titles" : f.mode === "titles" ? "defects" : "snooze" }));
  }, []);
  // D800: cue-lifecycle sample (mirror 670).
  // drawer / origin / expiry / persist / defects.
  const [cueLifecycle, setCueLifecycle] = useState({ mode: "drawer" });
  const cycleCueLifecycle = useCallback(() => {
    setCueLifecycle((f) => ({ mode:
      f.mode === "drawer" ? "origin" : f.mode === "origin" ? "expiry"
      : f.mode === "expiry" ? "persist" : f.mode === "persist" ? "defects" : "drawer" }));
  }, []);
  // D802: cue-volume sample (mirror 671).
  // tab / sites / zero / commit / defects.
  const [cueVolume, setCueVolume] = useState({ mode: "tab" });
  // D804: IK-arbitration sample (mirror 672).
  // priority / ease / leftover / chain / defects.
  const [ikArbitration, setIkArbitration] = useState({ mode: "priority" });
  const cycleIkArbitration = useCallback(() => {
    setIkArbitration((f) => ({ mode:
      f.mode === "priority" ? "ease" : f.mode === "ease" ? "leftover"
      : f.mode === "leftover" ? "chain" : f.mode === "chain" ? "defects" : "priority" }));
  }, []);
  // D806: Places/presets sample (mirror 673).
  // places / preset / mirror / switchrow / defects.
  const [placesPresets, setPlacesPresets] = useState({ mode: "places" });
  const cyclePlacesPresets = useCallback(() => {
    setPlacesPresets((f) => ({ mode:
      f.mode === "places" ? "preset" : f.mode === "preset" ? "mirror"
      : f.mode === "mirror" ? "switchrow" : f.mode === "switchrow" ? "defects" : "places" }));
  }, []);
  // D808: edit-history sample (mirror 674).
  // history / redo / precision / commit / defects.
  const [editHistory, setEditHistory] = useState({ mode: "history" });
  const cycleEditHistory = useCallback(() => {
    setEditHistory((f) => ({ mode:
      f.mode === "history" ? "redo" : f.mode === "redo" ? "precision"
      : f.mode === "precision" ? "commit" : f.mode === "commit" ? "defects" : "history" }));
  }, []);
  // D810: Places-travel sample (mirror 675).
  // travel / arrival / find / grids / defects.
  const [placesTravel, setPlacesTravel] = useState({ mode: "travel" });
  const cyclePlacesTravel = useCallback(() => {
    setPlacesTravel((f) => ({ mode:
      f.mode === "travel" ? "arrival" : f.mode === "arrival" ? "find"
      : f.mode === "find" ? "grids" : f.mode === "grids" ? "defects" : "travel" }));
  }, []);
  // D812: settings-search sample (mirror 676).
  // keywords / folding / tokens / original / defects.
  const [settingsSearch, setSettingsSearch] = useState({ mode: "keywords" });
  const cycleSettingsSearch = useCallback(() => {
    setSettingsSearch((f) => ({ mode:
      f.mode === "keywords" ? "folding" : f.mode === "folding" ? "tokens"
      : f.mode === "tokens" ? "original" : f.mode === "original" ? "defects" : "keywords" }));
  }, []);
  // D814: inventory share-picker sample (mirror 677).
  // recipient / eligibility / confirm / feedback / defects.
  const [sharePicker, setSharePicker] = useState({ mode: "recipient" });
  const cycleSharePicker = useCallback(() => {
    setSharePicker((f) => ({ mode:
      f.mode === "recipient" ? "eligibility" : f.mode === "eligibility" ? "confirm"
      : f.mode === "confirm" ? "feedback" : f.mode === "feedback" ? "defects" : "recipient" }));
  }, []);
  // D816: data-saver/reminders/channels sample (mirror 678).
  // saver / reminders / outfit / channels / defects.
  const [dataSaver, setDataSaver] = useState({ mode: "saver" });
  const cycleDataSaver = useCallback(() => {
    setDataSaver((f) => ({ mode:
      f.mode === "saver" ? "reminders" : f.mode === "reminders" ? "outfit"
      : f.mode === "outfit" ? "channels" : f.mode === "channels" ? "defects" : "saver" }));
  }, []);
  // D818: texture-safety/reminders sample (mirror 679).
  // siz / placeholder / cap / reminders / defects.
  const [textureSafety, setTextureSafety] = useState({ mode: "siz" });
  const cycleTextureSafety = useCallback(() => {
    setTextureSafety((f) => ({ mode:
      f.mode === "siz" ? "placeholder" : f.mode === "placeholder" ? "cap"
      : f.mode === "cap" ? "reminders" : f.mode === "reminders" ? "defects" : "siz" }));
  }, []);
  // D820: outfit-link/reminder-teleport sample (mirror 680).
  // unlink / overflow / teleport / stale / defects.
  const [outfitLink, setOutfitLink] = useState({ mode: "unlink" });
  const cycleOutfitLink = useCallback(() => {
    setOutfitLink((f) => ({ mode:
      f.mode === "unlink" ? "overflow" : f.mode === "overflow" ? "teleport"
      : f.mode === "teleport" ? "stale" : f.mode === "stale" ? "defects" : "unlink" }));
  }, []);
  // D822: spend-guardrail/lost-and-found sample (mirror 681).
  // confirm / block / duplicate / empty / defects.
  const [spendGuard, setSpendGuard] = useState({ mode: "confirm" });
  const cycleSpendGuard = useCallback(() => {
    setSpendGuard((f) => ({ mode:
      f.mode === "confirm" ? "block" : f.mode === "block" ? "duplicate"
      : f.mode === "duplicate" ? "empty" : f.mode === "empty" ? "defects" : "confirm" }));
  }, []);
  // D824: plain-words/entry-pass sample (mirror 682).
  // code / plain / selling / invalid / defects.
  const [plainWords, setPlainWords] = useState({ mode: "code" });
  const cyclePlainWords = useCallback(() => {
    setPlainWords((f) => ({ mode:
      f.mode === "code" ? "plain" : f.mode === "plain" ? "selling"
      : f.mode === "selling" ? "invalid" : f.mode === "invalid" ? "defects" : "code" }));
  }, []);
  // D826: ledger/wording/sale-guard sample (mirror 684).
  // ledger / wording / guards / empty / defects.
  const [ledgerWords, setLedgerWords] = useState({ mode: "ledger" });
  const cycleLedgerWords = useCallback(() => {
    setLedgerWords((f) => ({ mode:
      f.mode === "ledger" ? "wording" : f.mode === "wording" ? "guards"
      : f.mode === "guards" ? "empty" : f.mode === "empty" ? "defects" : "ledger" }));
  }, []);
  // D828: offer-wording/share-guard sample (mirror 685).
  // offer / give / blocked / nocopy / defects.
  const [shareGive, setShareGive] = useState({ mode: "offer" });
  const cycleShareGive = useCallback(() => {
    setShareGive((f) => ({ mode:
      f.mode === "offer" ? "give" : f.mode === "give" ? "blocked"
      : f.mode === "blocked" ? "nocopy" : f.mode === "nocopy" ? "defects" : "offer" }));
  }, []);
  // D830: DM-history/sound/wording sample (mirror 686).
  // history / repeats / sound / wording / defects.
  const [dmSound, setDmSound] = useState({ mode: "history" });
  const cycleDmSound = useCallback(() => {
    setDmSound((f) => ({ mode:
      f.mode === "history" ? "repeats" : f.mode === "repeats" ? "sound"
      : f.mode === "sound" ? "wording" : f.mode === "wording" ? "defects" : "history" }));
  }, []);
  // D832: DM-sync/peer sample (mirror 687).
  // merge / paging / presented / peer / defects.
  const [dmSync, setDmSync] = useState({ mode: "merge" });
  const cycleDmSync = useCallback(() => {
    setDmSync((f) => ({ mode:
      f.mode === "merge" ? "paging" : f.mode === "paging" ? "presented"
      : f.mode === "presented" ? "peer" : f.mode === "peer" ? "defects" : "merge" }));
  }, []);
  // D834: banner/offer/HUD-media sample (mirror 688).
  // routing / offer / hudmedia / dialog / defects.
  const [bannerOffer, setBannerOffer] = useState({ mode: "routing" });
  const cycleBannerOffer = useCallback(() => {
    setBannerOffer((f) => ({ mode:
      f.mode === "routing" ? "offer" : f.mode === "offer" ? "hudmedia"
      : f.mode === "hudmedia" ? "dialog" : f.mode === "dialog" ? "defects" : "routing" }));
  }, []);
  // D836: banner-controls/offer/mute sample (mirror 689).
  // controls / offer / mute / legacy / defects.
  const [bannerMute, setBannerMute] = useState({ mode: "controls" });
  const cycleBannerMute = useCallback(() => {
    setBannerMute((f) => ({ mode:
      f.mode === "controls" ? "offer" : f.mode === "offer" ? "mute"
      : f.mode === "mute" ? "legacy" : f.mode === "legacy" ? "defects" : "controls" }));
  }, []);
  // D838: themed-button state sample (mirror 690).
  // toggle / selected / description / icon / defects.
  const [buttonState, setButtonState] = useState({ mode: "toggle" });
  const cycleButtonState = useCallback(() => {
    setButtonState((f) => ({ mode:
      f.mode === "toggle" ? "selected" : f.mode === "selected" ? "description"
      : f.mode === "description" ? "icon" : f.mode === "icon" ? "defects" : "toggle" }));
  }, []);
  // D840: find-original / honest-verdict sample (mirror 691).
  // found / broken / region / ack / defects.
  const [findOriginal, setFindOriginal] = useState({ mode: "found" });
  const cycleFindOriginal = useCallback(() => {
    setFindOriginal((f) => ({ mode:
      f.mode === "found" ? "broken" : f.mode === "broken" ? "region"
      : f.mode === "region" ? "ack" : f.mode === "ack" ? "defects" : "found" }));
  }, []);
  // D842: teleport-recovery / no-silent-defaults sample (mirror 692).
  // recovery / coords / retry / flush / defects.
  const [teleportRecovery, setTeleportRecovery] = useState({ mode: "recovery" });
  const cycleTeleportRecovery = useCallback(() => {
    setTeleportRecovery((f) => ({ mode:
      f.mode === "recovery" ? "coords" : f.mode === "coords" ? "retry"
      : f.mode === "retry" ? "flush" : f.mode === "flush" ? "defects" : "recovery" }));
  }, []);
  // D844: HUD disclosure / atomic-swap sample (mirror 693).
  // disclose / collapse / atomic / guard / defects.
  const [hudDisclosure, setHudDisclosure] = useState({ mode: "disclose" });
  const cycleHudDisclosure = useCallback(() => {
    setHudDisclosure((f) => ({ mode:
      f.mode === "disclose" ? "collapse" : f.mode === "collapse" ? "atomic"
      : f.mode === "atomic" ? "guard" : f.mode === "guard" ? "defects" : "disclose" }));
  }, []);
  // D846: cache-clear honest-states sample (mirror 694).
  // pending / awaited / overview / failure / defects.
  const [cacheClear, setCacheClear] = useState({ mode: "pending" });
  const cycleCacheClear = useCallback(() => {
    setCacheClear((f) => ({ mode:
      f.mode === "pending" ? "awaited" : f.mode === "awaited" ? "overview"
      : f.mode === "overview" ? "failure" : f.mode === "failure" ? "defects" : "pending" }));
  }, []);
  // D848: announcer / panel-finder / exit-guard sample (mirror 695).
  // polite / scrollback / finder / exit / defects.
  const [announcerExit, setAnnouncerExit] = useState({ mode: "polite" });
  const cycleAnnouncerExit = useCallback(() => {
    setAnnouncerExit((f) => ({ mode:
      f.mode === "polite" ? "scrollback" : f.mode === "scrollback" ? "finder"
      : f.mode === "finder" ? "exit" : f.mode === "exit" ? "defects" : "polite" }));
  }, []);
  // D850: parcel-draft / wearable / presence / outfit sample (mirror 696).
  // draft / wearable / presence / outfit / defects.
  const [parcelDraft, setParcelDraft] = useState({ mode: "draft" });
  const cycleParcelDraft = useCallback(() => {
    setParcelDraft((f) => ({ mode:
      f.mode === "draft" ? "wearable" : f.mode === "wearable" ? "presence"
      : f.mode === "presence" ? "outfit" : f.mode === "outfit" ? "defects" : "draft" }));
  }, []);
  // D852: parcel-mirror / wearable-lock / worn-state sample (mirror 697).
  // parcel / wearable / lookbook / parity / defects.
  const [wornMirror, setWornMirror] = useState({ mode: "parcel" });
  const cycleWornMirror = useCallback(() => {
    setWornMirror((f) => ({ mode:
      f.mode === "parcel" ? "wearable" : f.mode === "wearable" ? "lookbook"
      : f.mode === "lookbook" ? "parity" : f.mode === "parity" ? "defects" : "parcel" }));
  }, []);
  // D854: bounded-switcher / overflow sample (mirror 698).
  // cap / pinned / wrap / more / defects.
  const [boundedOverflow, setBoundedOverflow] = useState({ mode: "cap" });
  const cycleBoundedOverflow = useCallback(() => {
    setBoundedOverflow((f) => ({ mode:
      f.mode === "cap" ? "pinned" : f.mode === "pinned" ? "wrap"
      : f.mode === "wrap" ? "more" : f.mode === "more" ? "defects" : "cap" }));
  }, []);
  // D856: pane-title / lookbook sample (mirror 699).
  // title / announce / blank / lookbook / defects.
  const [paneTitle, setPaneTitle] = useState({ mode: "title" });
  const cyclePaneTitle = useCallback(() => {
    setPaneTitle((f) => ({ mode:
      f.mode === "title" ? "announce" : f.mode === "announce" ? "blank"
      : f.mode === "blank" ? "lookbook" : f.mode === "lookbook" ? "defects" : "title" }));
  }, []);
  // D858: commerce-hold / reconnect sample (mirror 700).
  // ledger / submitting / reconnect / identity / defects.
  const [commerceHold, setCommerceHold] = useState({ mode: "ledger" });
  const cycleCommerceHold = useCallback(() => {
    setCommerceHold((f) => ({ mode:
      f.mode === "ledger" ? "submitting" : f.mode === "submitting" ? "reconnect"
      : f.mode === "reconnect" ? "identity" : f.mode === "identity" ? "defects" : "ledger" }));
  }, []);
  // D860: drag-payload / stylus sample (mirror 701).
  // payload / hover / stylus / keyboard / defects.
  const [dragStylus, setDragStylus] = useState({ mode: "payload" });
  const cycleDragStylus = useCallback(() => {
    setDragStylus((f) => ({ mode:
      f.mode === "payload" ? "hover" : f.mode === "hover" ? "stylus"
      : f.mode === "stylus" ? "keyboard" : f.mode === "keyboard" ? "defects" : "payload" }));
  }, []);
  // D862: english-ratchet sample (mirror 702).
  // zero / scanner / allowlist / expansion / defects.
  const [englishRatchet, setEnglishRatchet] = useState({ mode: "zero" });
  const cycleEnglishRatchet = useCallback(() => {
    setEnglishRatchet((f) => ({ mode:
      f.mode === "zero" ? "scanner" : f.mode === "scanner" ? "allowlist"
      : f.mode === "allowlist" ? "expansion" : f.mode === "expansion" ? "defects" : "zero" }));
  }, []);
  // D864: thread-switcher sample (mirror 703).
  // bounded / selected / overflow / verbgate / defects.
  const [threadSwitcher, setThreadSwitcher] = useState({ mode: "bounded" });
  const cycleThreadSwitcher = useCallback(() => {
    setThreadSwitcher((f) => ({ mode:
      f.mode === "bounded" ? "selected" : f.mode === "selected" ? "overflow"
      : f.mode === "overflow" ? "verbgate" : f.mode === "verbgate" ? "defects" : "bounded" }));
  }, []);
  // D866: state-semantics sample (mirror 704).
  // semantics / announcer / confirmshare / identity / defects.
  const [stateSemantics, setStateSemantics] = useState({ mode: "semantics" });
  const cycleStateSemantics = useCallback(() => {
    setStateSemantics((f) => ({ mode:
      f.mode === "semantics" ? "announcer" : f.mode === "announcer" ? "confirmshare"
      : f.mode === "confirmshare" ? "identity" : f.mode === "identity" ? "defects" : "semantics" }));
  }, []);
  // D868: RLVa live-gate sample (mirror 705).
  // projection / confirm / disabled / hosts / defects.
  const [rlvaGate, setRlvaGate] = useState({ mode: "projection" });
  const cycleRlvaGate = useCallback(() => {
    setRlvaGate((f) => ({ mode:
      f.mode === "projection" ? "confirm" : f.mode === "confirm" ? "disabled"
      : f.mode === "disabled" ? "hosts" : f.mode === "hosts" ? "defects" : "projection" }));
  }, []);
  // D870: thread-announcer sample (mirror 706).
  // identity / polite / blocked / hover / defects.
  const [threadAnnouncer, setThreadAnnouncer] = useState({ mode: "identity" });
  const cycleThreadAnnouncer = useCallback(() => {
    setThreadAnnouncer((f) => ({ mode:
      f.mode === "identity" ? "polite" : f.mode === "polite" ? "blocked"
      : f.mode === "blocked" ? "hover" : f.mode === "hover" ? "defects" : "identity" }));
  }, []);
  // D872: in-thread strip sample (mirror 707).
  // strip / lone / escape / pencil / defects.
  const [inThreadStrip, setInThreadStrip] = useState({ mode: "strip" });
  const cycleInThreadStrip = useCallback(() => {
    setInThreadStrip((f) => ({ mode:
      f.mode === "strip" ? "lone" : f.mode === "lone" ? "escape"
      : f.mode === "escape" ? "pencil" : f.mode === "pencil" ? "defects" : "strip" }));
  }, []);
  // D874: conference gate sample (mirror 708).
  // announcer / dismissal / generation / escape / defects.
  const [conferenceGate, setConferenceGate] = useState({ mode: "announcer" });
  const cycleConferenceGate = useCallback(() => {
    setConferenceGate((f) => ({ mode:
      f.mode === "announcer" ? "dismissal" : f.mode === "dismissal" ? "generation"
      : f.mode === "generation" ? "escape" : f.mode === "escape" ? "defects" : "announcer" }));
  }, []);
  // D876: hover & health sample (mirror 709).
  // hover / health / toggle / order / defects.
  const [hoverHealth, setHoverHealth] = useState({ mode: "hover" });
  const cycleHoverHealth = useCallback(() => {
    setHoverHealth((f) => ({ mode:
      f.mode === "hover" ? "health" : f.mode === "health" ? "toggle"
      : f.mode === "toggle" ? "order" : f.mode === "order" ? "defects" : "hover" }));
  }, []);
  // D878: kicked banner sample (mirror 710).
  // kicked / acknowledge / withheld / clamp / defects.
  const [kickedBanner, setKickedBanner] = useState({ mode: "kicked" });
  const cycleKickedBanner = useCallback(() => {
    setKickedBanner((f) => ({ mode:
      f.mode === "kicked" ? "acknowledge" : f.mode === "acknowledge" ? "withheld"
      : f.mode === "withheld" ? "clamp" : f.mode === "clamp" ? "defects" : "kicked" }));
  }, []);
  // D880: destination health sample (mirror 711).
  // badge / freshness / spoken / catalog / defects.
  const [destinationHealth, setDestinationHealth] = useState({ mode: "badge" });
  const cycleDestinationHealth = useCallback(() => {
    setDestinationHealth((f) => ({ mode:
      f.mode === "badge" ? "freshness" : f.mode === "freshness" ? "spoken"
      : f.mode === "spoken" ? "catalog" : f.mode === "catalog" ? "defects" : "badge" }));
  }, []);
  // D882: layout parity sample (mirror 712).
  // spacing / aliases / tristate / biometric / defects.
  const [layoutHealth, setLayoutHealth] = useState({ mode: "spacing" });
  const cycleLayoutHealth = useCallback(() => {
    setLayoutHealth((f) => ({ mode:
      f.mode === "spacing" ? "aliases" : f.mode === "aliases" ? "tristate"
      : f.mode === "tristate" ? "biometric" : f.mode === "biometric" ? "defects" : "spacing" }));
  }, []);
  // D884: badge voice sample (mirror 713).
  // onenode / folded / unknown / order / defects.
  const [badgeVoice, setBadgeVoice] = useState({ mode: "onenode" });
  const cycleBadgeVoice = useCallback(() => {
    setBadgeVoice((f) => ({ mode:
      f.mode === "onenode" ? "folded" : f.mode === "folded" ? "unknown"
      : f.mode === "unknown" ? "order" : f.mode === "order" ? "defects" : "onenode" }));
  }, []);
  // D886: onboarding gate sample (mirror 714).
  // gate / orient / defer / returning / defects.
  const [onboardingGate, setOnboardingGate] = useState({ mode: "gate" });
  const cycleOnboardingGate = useCallback(() => {
    setOnboardingGate((f) => ({ mode:
      f.mode === "gate" ? "orient" : f.mode === "orient" ? "defer"
      : f.mode === "defer" ? "returning" : f.mode === "returning" ? "defects" : "gate" }));
  }, []);
  // D888: active grid sample (mirror 715).
  // selected / deferred / awaited / fog / defects.
  const [activeGrid, setActiveGrid] = useState({ mode: "selected" });
  const cycleActiveGrid = useCallback(() => {
    setActiveGrid((f) => ({ mode:
      f.mode === "selected" ? "deferred" : f.mode === "deferred" ? "awaited"
      : f.mode === "awaited" ? "fog" : f.mode === "fog" ? "defects" : "selected" }));
  }, []);
  // D890: sealed reasons sample (mirror 716).
  // sealed / grading / ultra / biometric / defects.
  const [sealedReasons, setSealedReasons] = useState({ mode: "sealed" });
  const cycleSealedReasons = useCallback(() => {
    setSealedReasons((f) => ({ mode:
      f.mode === "sealed" ? "grading" : f.mode === "grading" ? "ultra"
      : f.mode === "ultra" ? "biometric" : f.mode === "biometric" ? "defects" : "sealed" }));
  }, []);
  // D892: names/sound/destinations sample (mirror 717).
  // isolate / sound / destinations / privacy / defects.
  const [nameSoundDest, setNameSoundDest] = useState({ mode: "isolate" });
  const cycleNameSoundDest = useCallback(() => {
    setNameSoundDest((f) => ({ mode:
      f.mode === "isolate" ? "sound" : f.mode === "sound" ? "destinations"
      : f.mode === "destinations" ? "privacy" : f.mode === "privacy" ? "defects" : "isolate" }));
  }, []);
  // D894: spoken-values sample (mirror 718).
  // finite / nonfinite / saturate / decimals / defects.
  const [spokenValues, setSpokenValues] = useState({ mode: "finite" });
  const cycleSpokenValues = useCallback(() => {
    setSpokenValues((f) => ({ mode:
      f.mode === "finite" ? "nonfinite" : f.mode === "nonfinite" ? "saturate"
      : f.mode === "saturate" ? "decimals" : f.mode === "decimals" ? "defects" : "finite" }));
  }, []);
  // D896: body-close-guard sample (mirror 719).
  // bounded / sync / close / reminder / defects.
  const [bodyCloseGuard, setBodyCloseGuard] = useState({ mode: "bounded" });
  const cycleBodyCloseGuard = useCallback(() => {
    setBodyCloseGuard((f) => ({ mode:
      f.mode === "bounded" ? "sync" : f.mode === "sync" ? "close"
      : f.mode === "close" ? "reminder" : f.mode === "reminder" ? "defects" : "bounded" }));
  }, []);
  // D898: locale-order sample (mirror 720).
  // collation / format / polarity / guide / defects.
  const [localeOrder, setLocaleOrder] = useState({ mode: "collation" });
  const cycleLocaleOrder = useCallback(() => {
    setLocaleOrder((f) => ({ mode:
      f.mode === "collation" ? "format" : f.mode === "format" ? "polarity"
      : f.mode === "polarity" ? "guide" : f.mode === "guide" ? "defects" : "collation" }));
  }, []);
  // D900: cartographic-map sample (mirror 722).
  // water / chrome / composite / badge / defects.
  const [cartoMap, setCartoMap] = useState({ mode: "water" });
  const cycleCartoMap = useCallback(() => {
    setCartoMap((f) => ({ mode:
      f.mode === "water" ? "chrome" : f.mode === "chrome" ? "composite"
      : f.mode === "composite" ? "badge" : f.mode === "badge" ? "defects" : "water" }));
  }, []);
  // D902: hud-stack sample (mirror 723).
  // stack / alpha / gates / radar / defects.
  const [hudStack, setHudStack] = useState({ mode: "stack" });
  const cycleHudStack = useCallback(() => {
    setHudStack((f) => ({ mode:
      f.mode === "stack" ? "alpha" : f.mode === "alpha" ? "gates"
      : f.mode === "gates" ? "radar" : f.mode === "radar" ? "defects" : "stack" }));
  }, []);
  // D904: notecard-draft sample (mirror 724).
  // draft / bytes / connection / dirty / defects.
  const [notecardDraft, setNotecardDraft] = useState({ mode: "draft" });
  const cycleNotecardDraft = useCallback(() => {
    setNotecardDraft((f) => ({ mode:
      f.mode === "draft" ? "bytes" : f.mode === "bytes" ? "connection"
      : f.mode === "connection" ? "dirty" : f.mode === "dirty" ? "defects" : "draft" }));
  }, []);
  // D906: dm-cap-scrim sample (mirror 725).
  // tiers / paging / scrim / stand / defects.
  const [dmCapScrim, setDmCapScrim] = useState({ mode: "tiers" });
  const cycleDmCapScrim = useCallback(() => {
    setDmCapScrim((f) => ({ mode:
      f.mode === "tiers" ? "paging" : f.mode === "paging" ? "scrim"
      : f.mode === "scrim" ? "stand" : f.mode === "stand" ? "defects" : "tiers" }));
  }, []);
  // D908: unlock-gate sample (mirror 726).
  // closed / generation / announce / ratchet / defects.
  const [unlockGate, setUnlockGate] = useState({ mode: "closed" });
  const cycleUnlockGate = useCallback(() => {
    setUnlockGate((f) => ({ mode:
      f.mode === "closed" ? "generation" : f.mode === "generation" ? "announce"
      : f.mode === "announce" ? "ratchet" : f.mode === "ratchet" ? "defects" : "closed" }));
  }, []);
  // D910: announce-once sample (mirror 728).
  // restored / repeat / unknown / restart / defects.
  const [announceOnce, setAnnounceOnce] = useState({ mode: "restored" });
  const cycleAnnounceOnce = useCallback(() => {
    setAnnounceOnce((f) => ({ mode:
      f.mode === "restored" ? "repeat" : f.mode === "repeat" ? "unknown"
      : f.mode === "unknown" ? "restart" : f.mode === "restart" ? "defects" : "restored" }));
  }, []);
  // D912: restart-evacuation sample (mirror 729).
  // name / cancel / thresholds / landmark / defects.
  const [restartEvac, setRestartEvac] = useState({ mode: "name" });
  const cycleRestartEvac = useCallback(() => {
    setRestartEvac((f) => ({ mode:
      f.mode === "name" ? "cancel" : f.mode === "cancel" ? "thresholds"
      : f.mode === "thresholds" ? "landmark" : f.mode === "landmark" ? "defects" : "name" }));
  }, []);
  // D914: name-loc-gate sample (mirror 730).
  // names / location / everywhere / queue / defects.
  const [nameLocGate, setNameLocGate] = useState({ mode: "names" });
  const cycleNameLocGate = useCallback(() => {
    setNameLocGate((f) => ({ mode:
      f.mode === "names" ? "location" : f.mode === "location" ? "everywhere"
      : f.mode === "everywhere" ? "queue" : f.mode === "queue" ? "defects" : "names" }));
  }, []);
  // D916: sender-mask sample (mirror 731).
  // mask / exempt / queue / merge / defects.
  const [senderMask, setSenderMask] = useState({ mode: "mask" });
  const cycleSenderMask = useCallback(() => {
    setSenderMask((f) => ({ mode:
      f.mode === "mask" ? "exempt" : f.mode === "exempt" ? "queue"
      : f.mode === "queue" ? "merge" : f.mode === "merge" ? "defects" : "mask" }));
  }, []);
  // D918: store-bounds sample (mirror 732).
  // bounds / reclaim / biometric / links / defects.
  const [storeBounds, setStoreBounds] = useState({ mode: "bounds" });
  const cycleStoreBounds = useCallback(() => {
    setStoreBounds((f) => ({ mode:
      f.mode === "bounds" ? "reclaim" : f.mode === "reclaim" ? "biometric"
      : f.mode === "biometric" ? "links" : f.mode === "links" ? "defects" : "bounds" }));
  }, []);
  // D920: diagnostic-gate sample (mirror 733).
  // gate / regate / isolation / live / defects.
  const [diagGate, setDiagGate] = useState({ mode: "gate" });
  const cycleDiagGate = useCallback(() => {
    setDiagGate((f) => ({ mode:
      f.mode === "gate" ? "regate" : f.mode === "regate" ? "isolation"
      : f.mode === "isolation" ? "live" : f.mode === "live" ? "defects" : "gate" }));
  }, []);
  // D922: biometric/plural/sheet sample (mirror 734).
  // biometric / plurals / sheet / dead / defects.
  const [bioPlural, setBioPlural] = useState({ mode: "biometric" });
  const cycleBioPlural = useCallback(() => {
    setBioPlural((f) => ({ mode:
      f.mode === "biometric" ? "plurals" : f.mode === "plurals" ? "sheet"
      : f.mode === "sheet" ? "dead" : f.mode === "dead" ? "defects" : "biometric" }));
  }, []);
  // D924: handoff/sound-cache/recv-banner sample (mirror 735).
  // crossback / soundcache / recvbanners / exception / defects.
  const [handoffBanner, setHandoffBanner] = useState({ mode: "crossback" });
  const cycleHandoffBanner = useCallback(() => {
    setHandoffBanner((f) => ({ mode:
      f.mode === "crossback" ? "soundcache" : f.mode === "soundcache" ? "recvbanners"
      : f.mode === "recvbanners" ? "exception" : f.mode === "exception" ? "defects" : "crossback" }));
  }, []);
  // D926: tier/link/bounded-store sample (mirror 736).
  // tierorder / userset / deeplink / bounded / defects.
  const [tierLink, setTierLink] = useState({ mode: "tierorder" });
  const cycleTierLink = useCallback(() => {
    setTierLink((f) => ({ mode:
      f.mode === "tierorder" ? "userset" : f.mode === "userset" ? "deeplink"
      : f.mode === "deeplink" ? "bounded" : f.mode === "bounded" ? "defects" : "tierorder" }));
  }, []);
  // D928: storage-contributor sample (mirror 737).
  // register / priorities / reclaim / accounting / defects.
  const [storageContributor, setStorageContributor] = useState({ mode: "register" });
  const cycleStorageContributor = useCallback(() => {
    setStorageContributor((f) => ({ mode:
      f.mode === "register" ? "priorities" : f.mode === "priorities" ? "reclaim"
      : f.mode === "reclaim" ? "accounting" : f.mode === "accounting" ? "defects" : "register" }));
  }, []);
  // D930: filamat-store sample (mirror 738).
  // lazy / atomic / lru / prune / defects.
  const [filamatStore, setFilamatStore] = useState({ mode: "lazy" });
  const cycleFilamatStore = useCallback(() => {
    setFilamatStore((f) => ({ mode:
      f.mode === "lazy" ? "atomic" : f.mode === "atomic" ? "lru"
      : f.mode === "lru" ? "prune" : f.mode === "prune" ? "defects" : "lazy" }));
  }, []);
  // D932: persisted-breadcrumbs sample (mirror 739).
  // persisted / provider / snapshot / fingerprint / defects.
  const [persistedCrumbs, setPersistedCrumbs] = useState({ mode: "persisted" });
  const cyclePersistedCrumbs = useCallback(() => {
    setPersistedCrumbs((f) => ({ mode:
      f.mode === "persisted" ? "provider" : f.mode === "provider" ? "snapshot"
      : f.mode === "snapshot" ? "fingerprint" : f.mode === "fingerprint" ? "defects" : "persisted" }));
  }, []);
  // D934: ui-sound-effects sample (mirror 740).
  // effects / synth / gate / pool / defects.
  const [uiSoundFx, setUiSoundFx] = useState({ mode: "effects" });
  const cycleUiSoundFx = useCallback(() => {
    setUiSoundFx((f) => ({ mode:
      f.mode === "effects" ? "synth" : f.mode === "synth" ? "gate"
      : f.mode === "gate" ? "pool" : f.mode === "pool" ? "defects" : "effects" }));
  }, []);
  // D936: picker-flush-host sample (mirror 741).
  // picker / flush / reporter / host / defects.
  const [pickerHost, setPickerHost] = useState({ mode: "picker" });
  const cyclePickerHost = useCallback(() => {
    setPickerHost((f) => ({ mode:
      f.mode === "picker" ? "flush" : f.mode === "flush" ? "reporter"
      : f.mode === "reporter" ? "host" : f.mode === "host" ? "defects" : "picker" }));
  }, []);
  // D938: cue-stop sample (mirror 742).
  // cues / background / inactive / cooldown / defects.
  const [cueStop, setCueStop] = useState({ mode: "cues" });
  const cycleCueStop = useCallback(() => {
    setCueStop((f) => ({ mode:
      f.mode === "cues" ? "background" : f.mode === "background" ? "inactive"
      : f.mode === "inactive" ? "cooldown" : f.mode === "cooldown" ? "defects" : "cues" }));
  }, []);
  // D941: payment-cue sample (mirror 743).
  // new / once / keys / bounded / defects.
  const [paymentCue, setPaymentCue] = useState({ mode: "new" });
  const cyclePaymentCue = useCallback(() => {
    setPaymentCue((f) => ({ mode:
      f.mode === "new" ? "once" : f.mode === "once" ? "keys"
      : f.mode === "keys" ? "bounded" : f.mode === "bounded" ? "defects" : "new" }));
  }, []);
  // D943: translation-epoch / event-cue sample (mirror 744).
  // epoch / group / snapshot / unpacked / defects.
  const [cueEpoch, setCueEpoch] = useState({ mode: "epoch" });
  const cycleCueEpoch = useCallback(() => {
    setCueEpoch((f) => ({ mode:
      f.mode === "epoch" ? "group" : f.mode === "group" ? "snapshot"
      : f.mode === "snapshot" ? "unpacked" : f.mode === "unpacked" ? "defects" : "epoch" }));
  }, []);
  // D945: queued-chat / alert-cue sample (mirror 745).
  // session / defer / flush / alert / defects.
  const [queuedChat, setQueuedChat] = useState({ mode: "session" });
  const cycleQueuedChat = useCallback(() => {
    setQueuedChat((f) => ({ mode:
      f.mode === "session" ? "defer" : f.mode === "defer" ? "flush"
      : f.mode === "flush" ? "alert" : f.mode === "alert" ? "defects" : "session" }));
  }, []);
  // D947: HTTP-deadline sample (mirror 746).
  // queue / tls / budget / retry / defects.
  const [httpDeadline, setHttpDeadline] = useState({ mode: "queue" });
  const cycleHttpDeadline = useCallback(() => {
    setHttpDeadline((f) => ({ mode:
      f.mode === "queue" ? "tls" : f.mode === "tls" ? "budget"
      : f.mode === "budget" ? "retry" : f.mode === "retry" ? "defects" : "queue" }));
  }, []);
  // D949: touch-distance sample (mirror 747).
  // known / zero / unknown / scope / defects.
  const [touchDistance, setTouchDistance] = useState({ mode: "known" });
  const cycleTouchDistance = useCallback(() => {
    setTouchDistance((f) => ({ mode:
      f.mode === "known" ? "zero" : f.mode === "zero" ? "unknown"
      : f.mode === "unknown" ? "scope" : f.mode === "scope" ? "defects" : "known" }));
  }, []);
  // D951: keyword-highlight sample (mirror 748).
  // highlight / badge / clear / scope / defects.
  const [keywordHighlight, setKeywordHighlight] = useState({ mode: "highlight" });
  const cycleKeywordHighlight = useCallback(() => {
    setKeywordHighlight((f) => ({ mode:
      f.mode === "highlight" ? "badge" : f.mode === "badge" ? "clear"
      : f.mode === "clear" ? "scope" : f.mode === "scope" ? "defects" : "highlight" }));
  }, []);
  // D953: nearby-name-identity sample (mirror 749).
  // identity / blank / link / mention / defects.
  const [nearbyNameIdentity, setNearbyNameIdentity] = useState({ mode: "identity" });
  const cycleNearbyNameIdentity = useCallback(() => {
    setNearbyNameIdentity((f) => ({ mode:
      f.mode === "identity" ? "blank" : f.mode === "blank" ? "link"
      : f.mode === "link" ? "mention" : f.mode === "mention" ? "defects" : "identity" }));
  }, []);
  // D955: poser-anim-upload sample (mirror 750).
  // validate / cost / reject / preserve / defects.
  const [poserAnimUpload, setPoserAnimUpload] = useState({ mode: "validate" });
  const cyclePoserAnimUpload = useCallback(() => {
    setPoserAnimUpload((f) => ({ mode:
      f.mode === "validate" ? "cost" : f.mode === "cost" ? "reject"
      : f.mode === "reject" ? "preserve" : f.mode === "preserve" ? "defects" : "validate" }));
  }, []);
  // D957: external-link-launch sample (mirror 751).
  // allow / confirm / consume / dedupe / defects.
  const [externalLinkLaunch, setExternalLinkLaunch] = useState({ mode: "allow" });
  const cycleExternalLinkLaunch = useCallback(() => {
    setExternalLinkLaunch((f) => ({ mode:
      f.mode === "allow" ? "confirm" : f.mode === "confirm" ? "consume"
      : f.mode === "consume" ? "dedupe" : f.mode === "dedupe" ? "defects" : "allow" }));
  }, []);
  // D960: minimap-labels sample (mirror 752).
  // zoom / kind / ring / locale / defects.
  const [minimapLabels, setMinimapLabels] = useState({ mode: "zoom" });
  const cycleMinimapLabels = useCallback(() => {
    setMinimapLabels((f) => ({ mode:
      f.mode === "zoom" ? "kind" : f.mode === "kind" ? "ring"
      : f.mode === "ring" ? "locale" : f.mode === "locale" ? "defects" : "zoom" }));
  }, []);
  // D962: hud-anchor-freeze sample (mirror 753).
  // anchor / freeze / transcript / presets / defects.
  const [hudAnchorFreeze, setHudAnchorFreeze] = useState({ mode: "anchor" });
  const cycleHudAnchorFreeze = useCallback(() => {
    setHudAnchorFreeze((f) => ({ mode:
      f.mode === "anchor" ? "freeze" : f.mode === "freeze" ? "transcript"
      : f.mode === "transcript" ? "presets" : f.mode === "presets" ? "defects" : "anchor" }));
  }, []);
  // D964: gesture-load sample (mirror 754).
  // guard / merge / touch / targets / defects.
  const [gestureLoad, setGestureLoad] = useState({ mode: "guard" });
  const cycleGestureLoad = useCallback(() => {
    setGestureLoad((f) => ({ mode:
      f.mode === "guard" ? "merge" : f.mode === "merge" ? "touch"
      : f.mode === "touch" ? "targets" : f.mode === "targets" ? "defects" : "guard" }));
  }, []);
  // D966: stream-metadata sample (mirror 756).
  // clear / reopen / search / focus / defects.
  const [streamMeta, setStreamMeta] = useState({ mode: "clear" });
  const cycleStreamMeta = useCallback(() => {
    setStreamMeta((f) => ({ mode:
      f.mode === "clear" ? "reopen" : f.mode === "reopen" ? "search"
      : f.mode === "search" ? "focus" : f.mode === "focus" ? "defects" : "clear" }));
  }, []);
  // D968: notecard-embed sample (mirror 757).
  // own / append / identity / orphan / defects.
  const [notecardEmbed, setNotecardEmbed] = useState({ mode: "own" });
  const cycleNotecardEmbed = useCallback(() => {
    setNotecardEmbed((f) => ({ mode:
      f.mode === "own" ? "append" : f.mode === "append" ? "identity"
      : f.mode === "identity" ? "orphan" : f.mode === "orphan" ? "defects" : "own" }));
  }, []);
  // D970: typing-toast sample (mirror 758).
  // typing / coalesce / fartouch / announce / defects.
  const [typingToast, setTypingToast] = useState({ mode: "typing" });
  const cycleTypingToast = useCallback(() => {
    setTypingToast((f) => ({ mode:
      f.mode === "typing" ? "coalesce" : f.mode === "coalesce" ? "fartouch"
      : f.mode === "fartouch" ? "announce" : f.mode === "announce" ? "defects" : "typing" }));
  }, []);
  // D972: quick-reply toast sample (mirror 759).
  // decide / suppress / fold / cap / defects.
  const [quickReply, setQuickReply] = useState({ mode: "decide" });
  const cycleQuickReply = useCallback(() => {
    setQuickReply((f) => ({ mode:
      f.mode === "decide" ? "suppress" : f.mode === "suppress" ? "fold"
      : f.mode === "fold" ? "cap" : f.mode === "cap" ? "defects" : "decide" }));
  }, []);
  // D975: MCP connection block sample (mirror 760).
  // ready / notready / transport / secrets / defects.
  const [mcpBlock, setMcpBlock] = useState({ mode: "ready" });
  const cycleMcpBlock = useCallback(() => {
    setMcpBlock((f) => ({ mode:
      f.mode === "ready" ? "notready" : f.mode === "notready" ? "transport"
      : f.mode === "transport" ? "secrets" : f.mode === "secrets" ? "defects" : "ready" }));
  }, []);
  // D977: local-texture preview sample (mirror 761).
  // preview / never / session / apply / defects.
  const [localTexture, setLocalTexture] = useState({ mode: "preview" });
  const cycleLocalTexture = useCallback(() => {
    setLocalTexture((f) => ({ mode:
      f.mode === "preview" ? "never" : f.mode === "never" ? "session"
      : f.mode === "session" ? "apply" : f.mode === "apply" ? "defects" : "preview" }));
  }, []);
  // D979: unknown-RLVa-reach sample (mirror 762).
  // known / zero / unknown / both / defects.
  const [rlvaReach, setRlvaReach] = useState({ mode: "known" });
  const cycleRlvaReach = useCallback(() => {
    setRlvaReach((f) => ({ mode:
      f.mode === "known" ? "zero" : f.mode === "zero" ? "unknown"
      : f.mode === "unknown" ? "both" : f.mode === "both" ? "defects" : "known" }));
  }, []);
  // D981: radar unknown-distance sample (mirror 763).
  // unknown / zero / chips / wearables / defects.
  const [radarUnknown, setRadarUnknown] = useState({ mode: "unknown" });
  const cycleRadarUnknown = useCallback(() => {
    setRadarUnknown((f) => ({ mode:
      f.mode === "unknown" ? "zero" : f.mode === "zero" ? "chips"
      : f.mode === "chips" ? "wearables" : f.mode === "wearables" ? "defects" : "unknown" }));
  }, []);
  // D983: radar bearing sample (mirror 764).
  // directions / unknown / spoken / snapshot / defects.
  const [radarBearing, setRadarBearing] = useState({ mode: "directions" });
  const cycleRadarBearing = useCallback(() => {
    setRadarBearing((f) => ({ mode:
      f.mode === "directions" ? "unknown" : f.mode === "unknown" ? "spoken"
      : f.mode === "spoken" ? "snapshot" : f.mode === "snapshot" ? "defects" : "directions" }));
  }, []);
  // D985: radar detail & relay gate sample (mirror 765).
  // sixteen / roles / relay / refusal / defects.
  const [radarDetail, setRadarDetail] = useState({ mode: "sixteen" });
  const cycleRadarDetail = useCallback(() => {
    setRadarDetail((f) => ({ mode:
      f.mode === "sixteen" ? "roles" : f.mode === "roles" ? "relay"
      : f.mode === "relay" ? "refusal" : f.mode === "refusal" ? "defects" : "sixteen" }));
  }, []);
  // D987: people fallback sample (mirror 766).
  // bare / hidden / unfriend / reuse / defects.
  const [residentFallback, setResidentFallback] = useState({ mode: "bare" });
  const cycleResidentFallback = useCallback(() => {
    setResidentFallback((f) => ({ mode:
      f.mode === "bare" ? "hidden" : f.mode === "hidden" ? "unfriend"
      : f.mode === "unfriend" ? "reuse" : f.mode === "reuse" ? "defects" : "bare" }));
  }, []);
  // D989: offline guard sample (mirror 767).
  // draft / parcel / glass / banbit / defects.
  const [noticeDraft, setNoticeDraft] = useState({ mode: "draft" });
  const cycleNoticeDraft = useCallback(() => {
    setNoticeDraft((f) => ({ mode:
      f.mode === "draft" ? "parcel" : f.mode === "parcel" ? "glass"
      : f.mode === "glass" ? "banbit" : f.mode === "banbit" ? "defects" : "draft" }));
  }, []);
  // D991: recovery-order sample (mirror 768).
  // park / publish / teardown / overlay / plurals / defects.
  const [voicePark, setVoicePark] = useState({ mode: "park" });
  const cycleVoicePark = useCallback(() => {
    setVoicePark((f) => ({ mode:
      f.mode === "park" ? "publish" : f.mode === "publish" ? "teardown"
      : f.mode === "teardown" ? "overlay" : f.mode === "overlay" ? "plurals"
      : f.mode === "plurals" ? "defects" : "park" }));
  }, []);
  // D993: reach & search guards sample (mirror 769).
  // far / parcel / pill / banbit / defects.
  const [touchGate, setTouchGate] = useState({ mode: "far" });
  const cycleTouchGate = useCallback(() => {
    setTouchGate((f) => ({ mode:
      f.mode === "far" ? "parcel" : f.mode === "parcel" ? "pill"
      : f.mode === "pill" ? "banbit" : f.mode === "banbit" ? "defects" : "far" }));
  }, []);
  // D995: texture handoff sample (mirror 770).
  // retained / placeholder / release / failure / defects.
  const [textureHandoff, setTextureHandoff] = useState({ mode: "retained" });
  const cycleTextureHandoff = useCallback(() => {
    setTextureHandoff((f) => ({ mode:
      f.mode === "retained" ? "placeholder" : f.mode === "placeholder" ? "release"
      : f.mode === "release" ? "failure" : f.mode === "failure" ? "defects" : "retained" }));
  }, []);
  // D997: radial RLVa reach sample (mirror 771).
  // slice / known / unknown / spoken / defects.
  const [radialReach, setRadialReach] = useState({ mode: "slice" });
  const cycleRadialReach = useCallback(() => {
    setRadialReach((f) => ({ mode:
      f.mode === "slice" ? "known" : f.mode === "known" ? "unknown"
      : f.mode === "unknown" ? "spoken" : f.mode === "spoken" ? "defects" : "slice" }));
  }, []);
  // D999: bearing & queued-sit sample (mirror 772).
  // same / north / queued / glgate / defects.
  const [bearingSit, setBearingSit] = useState({ mode: "same" });
  const cycleBearingSit = useCallback(() => {
    setBearingSit((f) => ({ mode:
      f.mode === "same" ? "north" : f.mode === "north" ? "queued"
      : f.mode === "queued" ? "glgate" : f.mode === "glgate" ? "defects" : "same" }));
  }, []);
  // D1001: land powers & PiP sample (mirror 773).
  // land / pip / sit / skin / defects.
  const [landPip, setLandPip] = useState({ mode: "land" });
  const cycleLandPip = useCallback(() => {
    setLandPip((f) => ({ mode:
      f.mode === "land" ? "pip" : f.mode === "pip" ? "sit"
      : f.mode === "sit" ? "skin" : f.mode === "skin" ? "defects" : "land" }));
  }, []);
  // D1003: swim posture sample (mirror 774).
  // swim / sit / pip / shadow / defects.
  const [swimPosture, setSwimPosture] = useState({ mode: "swim" });
  const cycleSwimPosture = useCallback(() => {
    setSwimPosture((f) => ({ mode:
      f.mode === "swim" ? "sit" : f.mode === "sit" ? "pip"
      : f.mode === "pip" ? "shadow" : f.mode === "shadow" ? "defects" : "swim" }));
  }, []);
  // D1005: notification count & offscreen gate sample (mirror 775).
  // derived / atomic / offscreen / instancing / defects.
  const [notifyGate, setNotifyGate] = useState({ mode: "derived" });
  const cycleNotifyGate = useCallback(() => {
    setNotifyGate((f) => ({ mode:
      f.mode === "derived" ? "atomic" : f.mode === "atomic" ? "offscreen"
      : f.mode === "offscreen" ? "instancing" : f.mode === "instancing" ? "defects" : "derived" }));
  }, []);
  // D1007: effective graphics & radar elevation sample (mirror 776).
  // effective / elevation / resident / skinning / defects.
  const [effectiveGraphics, setEffectiveGraphics] = useState({ mode: "effective" });
  const cycleEffectiveGraphics = useCallback(() => {
    setEffectiveGraphics((f) => ({ mode:
      f.mode === "effective" ? "elevation" : f.mode === "elevation" ? "resident"
      : f.mode === "resident" ? "skinning" : f.mode === "skinning" ? "defects" : "effective" }));
  }, []);
  // D1009: pending applies & embedded names sample (mirror 778).
  // surface / notecard / pending / notice / defects.
  const [pendingApply, setPendingApply] = useState({ mode: "surface" });
  const cyclePendingApply = useCallback(() => {
    setPendingApply((f) => ({ mode:
      f.mode === "surface" ? "notecard" : f.mode === "notecard" ? "pending"
      : f.mode === "pending" ? "notice" : f.mode === "notice" ? "defects" : "surface" }));
  }, []);
  // D1011: cap, cache & leave guards sample (mirror 779-780).
  // cap / gridcache / voiceleave / pacing / defects.
  const [capLeaveGuard, setCapLeaveGuard] = useState({ mode: "cap" });
  const cycleCapLeaveGuard = useCallback(() => {
    setCapLeaveGuard((f) => ({ mode:
      f.mode === "cap" ? "gridcache" : f.mode === "gridcache" ? "voiceleave"
      : f.mode === "voiceleave" ? "pacing" : f.mode === "pacing" ? "defects" : "cap" }));
  }, []);
  // D1013: cap parity, PiP & modal race sample (mirror 781).
  // parity / pip / modal / staged / defects.
  const [capPipModal, setCapPipModal] = useState({ mode: "parity" });
  const cycleCapPipModal = useCallback(() => {
    setCapPipModal((f) => ({ mode:
      f.mode === "parity" ? "pip" : f.mode === "pip" ? "modal"
      : f.mode === "modal" ? "staged" : f.mode === "staged" ? "defects" : "parity" }));
  }, []);
  // D1015: shader warmup, PiP default & resampling sample (mirror 782).
  // warmup / masks / pipdefault / resample / defects.
  const [warmupResample, setWarmupResample] = useState({ mode: "warmup" });
  const cycleWarmupResample = useCallback(() => {
    setWarmupResample((f) => ({ mode:
      f.mode === "warmup" ? "masks" : f.mode === "masks" ? "pipdefault"
      : f.mode === "pipdefault" ? "resample" : f.mode === "resample" ? "defects" : "warmup" }));
  }, []);
  // D1017: inventory callback & PiP chip sample (mirror 784).
  // allocator / guard / pipchip / staged / defects.
  const [inventoryCallback, setInventoryCallback] = useState({ mode: "allocator" });
  const cycleInventoryCallback = useCallback(() => {
    setInventoryCallback((f) => ({ mode:
      f.mode === "allocator" ? "guard" : f.mode === "guard" ? "pipchip"
      : f.mode === "pipchip" ? "staged" : f.mode === "staged" ? "defects" : "allocator" }));
  }, []);
  // D1019: version roll & MCP clipboard sample (mirror 785).
  // roll / clipboard / notice / staged / defects.
  const [versionClipboard, setVersionClipboard] = useState({ mode: "roll" });
  const cycleVersionClipboard = useCallback(() => {
    setVersionClipboard((f) => ({ mode:
      f.mode === "roll" ? "clipboard" : f.mode === "clipboard" ? "notice"
      : f.mode === "notice" ? "staged" : f.mode === "staged" ? "defects" : "roll" }));
  }, []);
  // D1021: capability eviction & software-GLES gates sample (mirror 786).
  // evict / gates / herd / staged / defects.
  const [capabilityEviction, setCapabilityEviction] = useState({ mode: "evict" });
  const cycleCapabilityEviction = useCallback(() => {
    setCapabilityEviction((f) => ({ mode:
      f.mode === "evict" ? "gates" : f.mode === "gates" ? "herd"
      : f.mode === "herd" ? "staged" : f.mode === "staged" ? "defects" : "evict" }));
  }, []);
  // D1023: appearance sync superseding sample (mirror 787).
  // supersede / epoch / empty / staged / defects.
  const [appearanceSync, setAppearanceSync] = useState({ mode: "supersede" });
  const cycleAppearanceSync = useCallback(() => {
    setAppearanceSync((f) => ({ mode:
      f.mode === "supersede" ? "epoch" : f.mode === "epoch" ? "empty"
      : f.mode === "empty" ? "staged" : f.mode === "staged" ? "defects" : "supersede" }));
  }, []);
  // D1025: EEP slider & local-region clipboard labels sample (mirror 788).
  // slider / clipboard / invite / staged / defects.
  const [eepClipboard, setEepClipboard] = useState({ mode: "slider" });
  const cycleEepClipboard = useCallback(() => {
    setEepClipboard((f) => ({ mode:
      f.mode === "slider" ? "clipboard" : f.mode === "clipboard" ? "invite"
      : f.mode === "invite" ? "staged" : f.mode === "staged" ? "defects" : "slider" }));
  }, []);
  // D1027: region-restart unnamed-landmark fallback sample (mirror 789).
  // unnamed / named / locale / staged / defects.
  const [landmarkFallback, setLandmarkFallback] = useState({ mode: "unnamed" });
  const cycleLandmarkFallback = useCallback(() => {
    setLandmarkFallback((f) => ({ mode:
      f.mode === "unnamed" ? "named" : f.mode === "named" ? "locale"
      : f.mode === "locale" ? "staged" : f.mode === "staged" ? "defects" : "unnamed" }));
  }, []);
  // D1029: shape-editor category label sample (mirror 790).
  // categories / identity / cognate / staged / defects.
  const [shapeCategoryLabels, setShapeCategoryLabels] = useState({ mode: "categories" });
  const cycleShapeCategoryLabels = useCallback(() => {
    setShapeCategoryLabels((f) => ({ mode:
      f.mode === "categories" ? "identity" : f.mode === "identity" ? "cognate"
      : f.mode === "cognate" ? "staged" : f.mode === "staged" ? "defects" : "categories" }));
  }, []);
  // D1031: movement-cluster label sample (mirror 791).
  // labels / identity / waypoint / staged / defects.
  const [movementLabels, setMovementLabels] = useState({ mode: "labels" });
  const cycleMovementLabels = useCallback(() => {
    setMovementLabels((f) => ({ mode:
      f.mode === "labels" ? "identity" : f.mode === "identity" ? "waypoint"
      : f.mode === "waypoint" ? "staged" : f.mode === "staged" ? "defects" : "labels" }));
  }, []);
  // D1033: prim-flag label sample (mirror 792).
  // labels / identity / locked / staged / defects.
  const [primFlagLabels, setPrimFlagLabels] = useState({ mode: "labels" });
  const cyclePrimFlagLabels = useCallback(() => {
    setPrimFlagLabels((f) => ({ mode:
      f.mode === "labels" ? "identity" : f.mode === "identity" ? "locked"
      : f.mode === "locked" ? "staged" : f.mode === "staged" ? "defects" : "labels" }));
  }, []);
  // D1035: bug-report notice + environment gate sample (mirror 793).
  // notices / gate / loopback / staged / defects.
  const [bugReportEep, setBugReportEep] = useState({ mode: "notices" });
  const cycleBugReportEep = useCallback(() => {
    setBugReportEep((f) => ({ mode:
      f.mode === "notices" ? "gate" : f.mode === "gate" ? "loopback"
      : f.mode === "loopback" ? "staged" : f.mode === "staged" ? "defects" : "notices" }));
  }, []);
  // D1037: canonical badge + clipboard label sample (mirror 794).
  // badge / labels / payload / staged / defects.
  const [canonicalBadge, setCanonicalBadge] = useState({ mode: "badge" });
  const cycleCanonicalBadge = useCallback(() => {
    setCanonicalBadge((f) => ({ mode:
      f.mode === "badge" ? "labels" : f.mode === "labels" ? "payload"
      : f.mode === "payload" ? "staged" : f.mode === "staged" ? "defects" : "badge" }));
  }, []);
  // D1039: outfit copy rollback sample (mirror 795).
  // typing / total / partial / staged / defects.
  const [outfitCopy, setOutfitCopy] = useState({ mode: "typing" });
  const cycleOutfitCopy = useCallback(() => {
    setOutfitCopy((f) => ({ mode:
      f.mode === "typing" ? "total" : f.mode === "total" ? "partial"
      : f.mode === "partial" ? "staged" : f.mode === "staged" ? "defects" : "typing" }));
  }, []);
  // D1041: parcel stream trust + avatar reveal sample (mirror 796).
  // public / refused / redirect / avatar / defects.
  const [parcelStream, setParcelStream] = useState({ mode: "public" });
  const cycleParcelStream = useCallback(() => {
    setParcelStream((f) => ({ mode:
      f.mode === "public" ? "refused" : f.mode === "refused" ? "redirect"
      : f.mode === "redirect" ? "avatar" : f.mode === "avatar" ? "defects" : "public" }));
  }, []);
  // D1043: composer assist sample (mirror 797).
  // history / mention / locales / privacy / defects.
  const [composerAssist, setComposerAssist] = useState({ mode: "history" });
  const cycleComposerAssist = useCallback(() => {
    setComposerAssist((f) => ({ mode:
      f.mode === "history" ? "mention" : f.mode === "mention" ? "locales"
      : f.mode === "locales" ? "privacy" : f.mode === "privacy" ? "defects" : "history" }));
  }, []);
  // D1045: BiDi isolates + recorder words sample (mirror 798).
  // isolates / direction / recorder / queued / defects.
  const [bidiRecorder, setBidiRecorder] = useState({ mode: "isolates" });
  const cycleBidiRecorder = useCallback(() => {
    setBidiRecorder((f) => ({ mode:
      f.mode === "isolates" ? "direction" : f.mode === "direction" ? "recorder"
      : f.mode === "recorder" ? "queued" : f.mode === "queued" ? "defects" : "isolates" }));
  }, []);
  // D1047: RLVa/Lovense guard labels sample (mirror 799).
  // labels / consent / override / staged / defects.
  const [guardLabels, setGuardLabels] = useState({ mode: "labels" });
  const cycleGuardLabels = useCallback(() => {
    setGuardLabels((f) => ({ mode:
      f.mode === "labels" ? "consent" : f.mode === "consent" ? "override"
      : f.mode === "override" ? "staged" : f.mode === "staged" ? "defects" : "labels" }));
  }, []);
  // D1049: estate tools labels sample (mirror 800).
  // labels / kinds / fallback / staged / defects.
  const [estateTools, setEstateTools] = useState({ mode: "labels" });
  const cycleEstateTools = useCallback(() => {
    setEstateTools((f) => ({ mode:
      f.mode === "labels" ? "kinds" : f.mode === "kinds" ? "fallback"
      : f.mode === "fallback" ? "staged" : f.mode === "staged" ? "defects" : "labels" }));
  }, []);
  // D1051: slash command + voice badge sample (mirror 801).
  // slash / voice / precedence / staged / defects.
  const [slashVoice, setSlashVoice] = useState({ mode: "slash" });
  const cycleSlashVoice = useCallback(() => {
    setSlashVoice((f) => ({ mode:
      f.mode === "slash" ? "voice" : f.mode === "voice" ? "precedence"
      : f.mode === "precedence" ? "staged" : f.mode === "staged" ? "defects" : "slash" }));
  }, []);
  // D1053: shared media + object detail sample (mirror 802).
  // media / object / source / staged / defects.
  const [sharedObject, setSharedObject] = useState({ mode: "media" });
  const cycleSharedObject = useCallback(() => {
    setSharedObject((f) => ({ mode:
      f.mode === "media" ? "object" : f.mode === "object" ? "source"
      : f.mode === "source" ? "staged" : f.mode === "staged" ? "defects" : "media" }));
  }, []);
  // D1055: geometry kind + permission mask sample (mirror 803).
  // kind / perm / source / staged / defects.
  const [geometryPerm, setGeometryPerm] = useState({ mode: "kind" });
  const cycleGeometryPerm = useCallback(() => {
    setGeometryPerm((f) => ({ mode:
      f.mode === "kind" ? "perm" : f.mode === "perm" ? "source"
      : f.mode === "source" ? "staged" : f.mode === "staged" ? "defects" : "kind" }));
  }, []);
  // D1057: experiences trust + chat-log/poser labels sample (mirror 804).
  // trust / labels / source / staged / defects.
  const [experiencesTrust, setExperiencesTrust] = useState({ mode: "trust" });
  const cycleExperiencesTrust = useCallback(() => {
    setExperiencesTrust((f) => ({ mode:
      f.mode === "trust" ? "labels" : f.mode === "labels" ? "source"
      : f.mode === "source" ? "staged" : f.mode === "staged" ? "defects" : "trust" }));
  }, []);
  // D1059: grid-splash + experiences tabs sample (mirror 805).
  // splash / tabs / source / staged / defects.
  const [gridSplashTabs, setGridSplashTabs] = useState({ mode: "splash" });
  const cycleGridSplashTabs = useCallback(() => {
    setGridSplashTabs((f) => ({ mode:
      f.mode === "splash" ? "tabs" : f.mode === "tabs" ? "source"
      : f.mode === "source" ? "staged" : f.mode === "staged" ? "defects" : "splash" }));
  }, []);
  // D1061: experiences caps-settling + parcel stream sample (mirror 806).
  // settle / parcel / source / staged / defects.
  const [experiencesSettle, setExperiencesSettle] = useState({ mode: "settle" });
  const cycleExperiencesSettle = useCallback(() => {
    setExperiencesSettle((f) => ({ mode:
      f.mode === "settle" ? "parcel" : f.mode === "parcel" ? "source"
      : f.mode === "source" ? "staged" : f.mode === "staged" ? "defects" : "settle" }));
  }, []);
  // D1063: density-token ratchet + error-fallback sample (mirror 807).
  // density / fallback / source / staged / defects.
  const [densityFallback, setDensityFallback] = useState({ mode: "density" });
  const cycleDensityFallback = useCallback(() => {
    setDensityFallback((f) => ({ mode:
      f.mode === "density" ? "fallback" : f.mode === "fallback" ? "source"
      : f.mode === "source" ? "staged" : f.mode === "staged" ? "defects" : "density" }));
  }, []);
  // D1065: buy-land validation sample (mirror 808).
  // validation / spoken / source / staged / defects.
  const [buyLandValidation, setBuyLandValidation] = useState({ mode: "validation" });
  const cycleBuyLandValidation = useCallback(() => {
    setBuyLandValidation((f) => ({ mode:
      f.mode === "validation" ? "spoken" : f.mode === "spoken" ? "source"
      : f.mode === "source" ? "staged" : f.mode === "staged" ? "defects" : "validation" }));
  }, []);
  // D1067: AO reconnect race + clipboard root sample (mirror 809).
  // race / clipboard / source / staged / defects.
  const [aoReconnect, setAoReconnect] = useState({ mode: "race" });
  const cycleAoReconnect = useCallback(() => {
    setAoReconnect((f) => ({ mode:
      f.mode === "race" ? "clipboard" : f.mode === "clipboard" ? "source"
      : f.mode === "source" ? "staged" : f.mode === "staged" ? "defects" : "race" }));
  }, []);
  // D1069: bug-report upload summaries + parcel-audio sample (mirror 810).
  // summary / plurals / parcel / staged / defects.
  const [uploadSummary, setUploadSummary] = useState({ mode: "summary" });
  const cycleUploadSummary = useCallback(() => {
    setUploadSummary((f) => ({ mode:
      f.mode === "summary" ? "plurals" : f.mode === "plurals" ? "parcel"
      : f.mode === "parcel" ? "staged" : f.mode === "staged" ? "defects" : "summary" }));
  }, []);
  // D1071: bug-report notices + voice-radar blips sample (mirror 811).
  // notices / radar / payload / staged / defects.
  const [noticeRadar, setNoticeRadar] = useState({ mode: "notices" });
  const cycleNoticeRadar = useCallback(() => {
    setNoticeRadar((f) => ({ mode:
      f.mode === "notices" ? "radar" : f.mode === "radar" ? "payload"
      : f.mode === "payload" ? "staged" : f.mode === "staged" ? "defects" : "notices" }));
  }, []);
  // D1073: bug-report titles + camera mode sample (mirror 812).
  // titles / camera / context / staged / defects.
  const [titleCamera, setTitleCamera] = useState({ mode: "titles" });
  const cycleTitleCamera = useCallback(() => {
    setTitleCamera((f) => ({ mode:
      f.mode === "titles" ? "camera" : f.mode === "camera" ? "context"
      : f.mode === "context" ? "staged" : f.mode === "staged" ? "defects" : "titles" }));
  }, []);
  // D1075: cache-operation status + plurals sample (mirror 813).
  // status / distinct / plural / staged / defects.
  const [cacheStatus, setCacheStatus] = useState({ mode: "status" });
  const cycleCacheStatus = useCallback(() => {
    setCacheStatus((f) => ({ mode:
      f.mode === "status" ? "distinct" : f.mode === "distinct" ? "plural"
      : f.mode === "plural" ? "staged" : f.mode === "staged" ? "defects" : "status" }));
  }, []);
  // D1077: login-failure + local-region sample (mirror 814).
  // login / region / recovery / staged / defects.
  const [loginRegion, setLoginRegion] = useState({ mode: "login" });
  const cycleLoginRegion = useCallback(() => {
    setLoginRegion((f) => ({ mode:
      f.mode === "login" ? "region" : f.mode === "region" ? "recovery"
      : f.mode === "recovery" ? "staged" : f.mode === "staged" ? "defects" : "login" }));
  }, []);
  // D1079: capture + mic + link sample (mirror 815).
  // capture / mic / links / staged / defects.
  const [captureMic, setCaptureMic] = useState({ mode: "capture" });
  const cycleCaptureMic = useCallback(() => {
    setCaptureMic((f) => ({ mode:
      f.mode === "capture" ? "mic" : f.mode === "mic" ? "links"
      : f.mode === "links" ? "staged" : f.mode === "staged" ? "defects" : "capture" }));
  }, []);
  // D1081: PiP announcement + plurals sample (mirror 816).
  // pip / plurals / ellipsis / staged / defects.
  const [pipAnnounce, setPipAnnounce] = useState({ mode: "pip" });
  const cyclePipAnnounce = useCallback(() => {
    setPipAnnounce((f) => ({ mode:
      f.mode === "pip" ? "plurals" : f.mode === "plurals" ? "ellipsis"
      : f.mode === "ellipsis" ? "staged" : f.mode === "staged" ? "defects" : "pip" }));
  }, []);
  // D1083: plural census + link labels sample (mirror 817).
  // census / keep / shells / links / defects.
  const [pluralCensus, setPluralCensus] = useState({ mode: "census" });
  const cyclePluralCensus = useCallback(() => {
    setPluralCensus((f) => ({ mode:
      f.mode === "census" ? "keep" : f.mode === "keep" ? "shells"
      : f.mode === "shells" ? "links" : f.mode === "links" ? "defects" : "census" }));
  }, []);
  // D1085: privacy shield redacted spoken sample (mirror 818).
  // shield / channels / shells / gate / defects.
  const [privacyShield, setPrivacyShield] = useState({ mode: "shield" });
  const cyclePrivacyShield = useCallback(() => {
    setPrivacyShield((f) => ({ mode:
      f.mode === "shield" ? "channels" : f.mode === "channels" ? "shells"
      : f.mode === "shells" ? "gate" : f.mode === "gate" ? "defects" : "shield" }));
  }, []);
  // D1087: mic progress, wardrobe picker + brand labels sample (mirror 819).
  // mic / picker / labels / shells / defects.
  const [micPickerLabels, setMicPickerLabels] = useState({ mode: "mic" });
  const cycleMicPickerLabels = useCallback(() => {
    setMicPickerLabels((f) => ({ mode:
      f.mode === "mic" ? "picker" : f.mode === "picker" ? "labels"
      : f.mode === "labels" ? "shells" : f.mode === "shells" ? "defects" : "mic" }));
  }, []);
  // D1089: timeout plurals, Traveller fallback + Linux mic sample (mirror 820).
  // plural / traveller / mic / shells / defects.
  const [timeoutTraveller, setTimeoutTraveller] = useState({ mode: "plural" });
  const cycleTimeoutTraveller = useCallback(() => {
    setTimeoutTraveller((f) => ({ mode:
      f.mode === "plural" ? "traveller" : f.mode === "traveller" ? "mic"
      : f.mode === "mic" ? "shells" : f.mode === "shells" ? "defects" : "plural" }));
  }, []);
  // D1091: SDK platform names, Traveller landed + BoM guard sample (mirror 821).
  // sdk / traveller / guard / shells / defects.
  const [sdkGuard, setSdkGuard] = useState({ mode: "sdk" });
  const cycleSdkGuard = useCallback(() => {
    setSdkGuard((f) => ({ mode:
      f.mode === "sdk" ? "traveller" : f.mode === "traveller" ? "guard"
      : f.mode === "guard" ? "shells" : f.mode === "shells" ? "defects" : "sdk" }));
  }, []);
  // D1093: planet viewport labels, AO per-slot + Filament backoff (mirror 822).
  // planet / ao / filament / shells / defects.
  const [planetAo, setPlanetAo] = useState({ mode: "planet" });
  const cyclePlanetAo = useCallback(() => {
    setPlanetAo((f) => ({ mode:
      f.mode === "planet" ? "ao" : f.mode === "ao" ? "filament"
      : f.mode === "filament" ? "shells" : f.mode === "shells" ? "defects" : "planet" }));
  }, []);
  // D1095: expandable-state labels (mirror 823).
  // state / chevron / english / shells / defects.
  const [expandState, setExpandState] = useState({ mode: "state" });
  const cycleExpandState = useCallback(() => {
    setExpandState((f) => ({ mode:
      f.mode === "state" ? "chevron" : f.mode === "chevron" ? "english"
      : f.mode === "english" ? "shells" : f.mode === "shells" ? "defects" : "state" }));
  }, []);
  // D1097: cache labels + picker fairness (mirror 824).
  // cache / picker / register / shells / defects.
  const [cachePicker, setCachePicker] = useState({ mode: "cache" });
  const cycleCachePicker = useCallback(() => {
    setCachePicker((f) => ({ mode:
      f.mode === "cache" ? "picker" : f.mode === "picker" ? "register"
      : f.mode === "register" ? "shells" : f.mode === "shells" ? "defects" : "cache" }));
  }, []);
  // D1099: AO per-slot config + sit-mode + codec (mirror 825).
  // slots / sit / codec / shells / defects.
  const [aoCodec, setAoCodec] = useState({ mode: "slots" });
  const cycleAoCodec = useCallback(() => {
    setAoCodec((f) => ({ mode:
      f.mode === "slots" ? "sit" : f.mode === "sit" ? "codec"
      : f.mode === "codec" ? "shells" : f.mode === "shells" ? "defects" : "slots" }));
  }, []);
  // D1101: cache-count CLDR plurals + canonical sit form (mirror 826).
  // plurals / zero / sit / shells / defects.
  const [cachePlural, setCachePlural] = useState({ mode: "plurals" });
  const cycleCachePlural = useCallback(() => {
    setCachePlural((f) => ({ mode:
      f.mode === "plurals" ? "zero" : f.mode === "zero" ? "sit"
      : f.mode === "sit" ? "shells" : f.mode === "shells" ? "defects" : "plurals" }));
  }, []);
  // D1103: AO controller per-slot cycling/transport/HUD yield (mirror 827).
  // cycling / transport / yield / shells / defects.
  const [aoController, setAoController] = useState({ mode: "cycling" });
  const cycleAoController = useCallback(() => {
    setAoController((f) => ({ mode:
      f.mode === "cycling" ? "transport" : f.mode === "transport" ? "yield"
      : f.mode === "yield" ? "shells" : f.mode === "shells" ? "defects" : "cycling" }));
  }, []);
  // D1105: AO drawer sit/yield/mouselook + per-slot transport (mirror 828).
  // drawer / slots / limits / shells / defects.
  const [aoDrawer, setAoDrawer] = useState({ mode: "drawer" });
  const cycleAoDrawer = useCallback(() => {
    setAoDrawer((f) => ({ mode:
      f.mode === "drawer" ? "slots" : f.mode === "slots" ? "limits"
      : f.mode === "limits" ? "shells" : f.mode === "shells" ? "defects" : "drawer" }));
  }, []);
  // D1107: AO 24-slot parity + rename/move identity (mirror 829).
  // parity / rename / codec / shells / defects.
  const [aoParity, setAoParity] = useState({ mode: "parity" });
  const cycleAoParity = useCallback(() => {
    setAoParity((f) => ({ mode:
      f.mode === "parity" ? "rename" : f.mode === "rename" ? "codec"
      : f.mode === "codec" ? "shells" : f.mode === "shells" ? "defects" : "parity" }));
  }, []);
  // D1109: locale batch 39 keys x 11 (mirror 830).
  // batch / pilot / transcript / shells / defects.
  const [localeBatch, setLocaleBatch] = useState({ mode: "batch" });
  const cycleLocaleBatch = useCallback(() => {
    setLocaleBatch((f) => ({ mode:
      f.mode === "batch" ? "pilot" : f.mode === "pilot" ? "transcript"
      : f.mode === "transcript" ? "shells" : f.mode === "shells" ? "defects" : "batch" }));
  }, []);
  // D1111: export/header/receipt words (mirror 831).
  // export / escape / header / shells / defects.
  const [exportWords, setExportWords] = useState({ mode: "export" });
  const cycleExportWords = useCallback(() => {
    setExportWords((f) => ({ mode:
      f.mode === "export" ? "escape" : f.mode === "escape" ? "header"
      : f.mode === "header" ? "shells" : f.mode === "shells" ? "defects" : "export" }));
  }, []);
  // D1113: upload decode + copy reasons (mirror 832).
  // decode / copy / whole / shells / defects.
  const [uploadWords, setUploadWords] = useState({ mode: "decode" });
  const cycleUploadWords = useCallback(() => {
    setUploadWords((f) => ({ mode:
      f.mode === "decode" ? "copy" : f.mode === "copy" ? "whole"
      : f.mode === "whole" ? "shells" : f.mode === "shells" ? "defects" : "decode" }));
  }, []);
  // D1115: counted announcement plurals (mirror 833).
  // counted / cldr / stable / shells / defects.
  const [announcePlurals, setAnnouncePlurals] = useState({ mode: "counted" });
  const cycleAnnouncePlurals = useCallback(() => {
    setAnnouncePlurals((f) => ({ mode:
      f.mode === "counted" ? "cldr" : f.mode === "cldr" ? "stable"
      : f.mode === "stable" ? "shells" : f.mode === "shells" ? "defects" : "counted" }));
  }, []);
  // D1117: AO slot precedence (mirror 834).
  // ground / crouch / names / aliases / defects.
  const [aoSlotOrder, setAoSlotOrder] = useState({ mode: "ground" });
  const cycleAoSlotOrder = useCallback(() => {
    setAoSlotOrder((f) => ({ mode:
      f.mode === "ground" ? "crouch" : f.mode === "crouch" ? "names"
      : f.mode === "names" ? "aliases" : f.mode === "aliases" ? "defects" : "ground" }));
  }, []);
  // D1119: minimap dual-stroke halos (mirror 835).
  // dual / shape / scale / overlap / defects.
  const [minimapHalos, setMinimapHalos] = useState({ mode: "dual" });
  const cycleMinimapHalos = useCallback(() => {
    setMinimapHalos((f) => ({ mode:
      f.mode === "dual" ? "shape" : f.mode === "shape" ? "scale"
      : f.mode === "scale" ? "overlap" : f.mode === "overlap" ? "defects" : "dual" }));
  }, []);
  // D1121: gesture hotkeys (mirror 836).
  // bind / chords / typing / conflicts / defects.
  const [gestureHotkeys, setGestureHotkeys] = useState({ mode: "bind" });
  const cycleGestureHotkeys = useCallback(() => {
    setGestureHotkeys((f) => ({ mode:
      f.mode === "bind" ? "chords" : f.mode === "chords" ? "typing"
      : f.mode === "typing" ? "conflicts" : f.mode === "conflicts" ? "defects" : "bind" }));
  }, []);
  // D1123: MCP relay words (mirror 837).
  // typed / hud / fallback / expand / defects.
  const [mcpRelayWords, setMcpRelayWords] = useState({ mode: "typed" });
  const cycleMcpRelayWords = useCallback(() => {
    setMcpRelayWords((f) => ({ mode:
      f.mode === "typed" ? "hud" : f.mode === "hud" ? "fallback"
      : f.mode === "fallback" ? "expand" : f.mode === "expand" ? "defects" : "typed" }));
  }, []);
  // D1126: MCP URL check (mirror 838).
  // typed / kinds / context / fix / defects.
  const [mcpUrlCheck, setMcpUrlCheck] = useState({ mode: "typed" });
  const cycleMcpUrlCheck = useCallback(() => {
    setMcpUrlCheck((f) => ({ mode:
      f.mode === "typed" ? "kinds" : f.mode === "kinds" ? "context"
      : f.mode === "context" ? "fix" : f.mode === "fix" ? "defects" : "typed" }));
  }, []);
  // D1128: upload defaults (mirror 839).
  // defaults / thumbnail / expand / shells / defects.
  const [uploadDefaults, setUploadDefaults] = useState({ mode: "defaults" });
  const cycleUploadDefaults = useCallback(() => {
    setUploadDefaults((f) => ({ mode:
      f.mode === "defaults" ? "thumbnail" : f.mode === "thumbnail" ? "expand"
      : f.mode === "expand" ? "shells" : f.mode === "shells" ? "defects" : "defaults" }));
  }, []);
  // D1130: bar gating and relay host (mirror 840).
  // bars / stay / redirect / shells / defects.
  const [barGateRelay, setBarGateRelay] = useState({ mode: "bars" });
  const cycleBarGateRelay = useCallback(() => {
    setBarGateRelay((f) => ({ mode:
      f.mode === "bars" ? "stay" : f.mode === "stay" ? "redirect"
      : f.mode === "redirect" ? "shells" : f.mode === "shells" ? "defects" : "bars" }));
  }, []);
  // D1132: script caution and EEP (mirror 841).
  // caution / eep / distance / shells / defects.
  const [scriptCautionEep, setScriptCautionEep] = useState({ mode: "caution" });
  const cycleScriptCautionEep = useCallback(() => {
    setScriptCautionEep((f) => ({ mode:
      f.mode === "caution" ? "eep" : f.mode === "eep" ? "distance"
      : f.mode === "distance" ? "shells" : f.mode === "shells" ? "defects" : "caution" }));
  }, []);
  // D1134: camera decode and prim shape (mirror 842).
  // decode / prim / quicktouch / shells / defects.
  const [cameraDecodePrim, setCameraDecodePrim] = useState({ mode: "decode" });
  const cycleCameraDecodePrim = useCallback(() => {
    setCameraDecodePrim((f) => ({ mode:
      f.mode === "decode" ? "prim" : f.mode === "prim" ? "quicktouch"
      : f.mode === "quicktouch" ? "shells" : f.mode === "shells" ? "defects" : "decode" }));
  }, []);
  // D1136: declutter and perms (mirror 843).
  // pane / collapsed / perms / shells / defects.
  const [declutterPerms, setDeclutterPerms] = useState({ mode: "pane" });
  const cycleDeclutterPerms = useCallback(() => {
    setDeclutterPerms((f) => ({ mode:
      f.mode === "pane" ? "collapsed" : f.mode === "collapsed" ? "perms"
      : f.mode === "perms" ? "shells" : f.mode === "shells" ? "defects" : "pane" }));
  }, []);
  // D1138: hollow prims and honest staging (mirror 844).
  // hollow / declutter / perms / shells / defects.
  const [hollowStaged, setHollowStaged] = useState({ mode: "hollow" });
  const cycleHollowStaged = useCallback(() => {
    setHollowStaged((f) => ({ mode:
      f.mode === "hollow" ? "declutter" : f.mode === "declutter" ? "perms"
      : f.mode === "perms" ? "shells" : f.mode === "shells" ? "defects" : "hollow" }));
  }, []);
  // D1140: mic, clip and BuildStudio wording (mirror 845).
  // mic / clip / build / shells / defects.
  const [micClipBuild, setMicClipBuild] = useState({ mode: "mic" });
  const cycleMicClipBuild = useCallback(() => {
    setMicClipBuild((f) => ({ mode:
      f.mode === "mic" ? "clip" : f.mode === "clip" ? "build"
      : f.mode === "build" ? "shells" : f.mode === "shells" ? "defects" : "mic" }));
  }, []);
  // D1142: HUD snap, deferred report and init failure (mirror 846).
  // snap / report / init / shells / defects.
  const [hudSnapReport, setHudSnapReport] = useState({ mode: "snap" });
  const cycleHudSnapReport = useCallback(() => {
    setHudSnapReport((f) => ({ mode:
      f.mode === "snap" ? "report" : f.mode === "report" ? "init"
      : f.mode === "init" ? "shells" : f.mode === "shells" ? "defects" : "snap" }));
  }, []);
  // D1144: people presence and follow (mirror 847).
  // presence / follow / surfaces / shells / defects.
  const [peoplePresence, setPeoplePresence] = useState({ mode: "presence" });
  const cyclePeoplePresence = useCallback(() => {
    setPeoplePresence((f) => ({ mode:
      f.mode === "presence" ? "follow" : f.mode === "follow" ? "surfaces"
      : f.mode === "surfaces" ? "shells" : f.mode === "shells" ? "defects" : "presence" }));
  }, []);
  // D1146: MCP full control and touch floors (mirror 848).
  // control / floors / sync / shells / defects.
  const [mcpControlFloors, setMcpControlFloors] = useState({ mode: "control" });
  const cycleMcpControlFloors = useCallback(() => {
    setMcpControlFloors((f) => ({ mode:
      f.mode === "control" ? "floors" : f.mode === "floors" ? "sync"
      : f.mode === "sync" ? "shells" : f.mode === "shells" ? "defects" : "control" }));
  }, []);
  // D1148: chat assist collapse and mic shell (mirror 849).
  // idle / recall / mic / shells / defects.
  const [chatAssistCollapse, setChatAssistCollapse] = useState({ mode: "idle" });
  const cycleChatAssistCollapse = useCallback(() => {
    setChatAssistCollapse((f) => ({ mode:
      f.mode === "idle" ? "recall" : f.mode === "recall" ? "mic"
      : f.mode === "mic" ? "shells" : f.mode === "shells" ? "defects" : "idle" }));
  }, []);
  // D1151: zen and HUD cluster visibility (mirror 850).
  // zen / restore / cluster / shells / defects.
  const [zenHudVisibility, setZenHudVisibility] = useState({ mode: "zen" });
  const cycleZenHudVisibility = useCallback(() => {
    setZenHudVisibility((f) => ({ mode:
      f.mode === "zen" ? "restore" : f.mode === "restore" ? "cluster"
      : f.mode === "cluster" ? "shells" : f.mode === "shells" ? "defects" : "zen" }));
  }, []);
  // D1153: share-picker friend presence (mirror 851).
  // online / unknown / sortvalue / shells / defects.
  const [shareFriendPresence, setShareFriendPresence] = useState({ mode: "online" });
  const cycleShareFriendPresence = useCallback(() => {
    setShareFriendPresence((f) => ({ mode:
      f.mode === "online" ? "unknown" : f.mode === "unknown" ? "sortvalue"
      : f.mode === "sortvalue" ? "shells" : f.mode === "shells" ? "defects" : "online" }));
  }, []);
  // D1155: declutter and HUD cockpit (mirror 852).
  // declutter / gestures / channel / shells / defects.
  const [declutterHudCockpit, setDeclutterHudCockpit] = useState({ mode: "declutter" });
  const cycleDeclutterHudCockpit = useCallback(() => {
    setDeclutterHudCockpit((f) => ({ mode:
      f.mode === "declutter" ? "gestures" : f.mode === "gestures" ? "channel"
      : f.mode === "channel" ? "shells" : f.mode === "shells" ? "defects" : "declutter" }));
  }, []);
  // D1157: keyboard, D-pad and HUD focus (mirror 853).
  // keys / plural / slash / shells / defects.
  const [keyboardHudFocus, setKeyboardHudFocus] = useState({ mode: "keys" });
  const cycleKeyboardHudFocus = useCallback(() => {
    setKeyboardHudFocus((f) => ({ mode:
      f.mode === "keys" ? "plural" : f.mode === "plural" ? "slash"
      : f.mode === "slash" ? "shells" : f.mode === "shells" ? "defects" : "keys" }));
  }, []);
  // D1159: phototools header, Gestures density and restore chip (mirror 854).
  // reflow / density / chip / shells / defects.
  const [lookHeaderRestore, setLookHeaderRestore] = useState({ mode: "reflow" });
  const cycleLookHeaderRestore = useCallback(() => {
    setLookHeaderRestore((f) => ({ mode:
      f.mode === "reflow" ? "density" : f.mode === "density" ? "chip"
      : f.mode === "chip" ? "shells" : f.mode === "shells" ? "defects" : "reflow" }));
  }, []);
  // D1161: Gestures quick-play labels and Mini-Map chip (mirror 855).
  // labels / fallback / chip / shells / defects.
  const [gestureLabelsMiniMap, setGestureLabelsMiniMap] = useState({ mode: "labels" });
  const cycleGestureLabelsMiniMap = useCallback(() => {
    setGestureLabelsMiniMap((f) => ({ mode:
      f.mode === "labels" ? "fallback" : f.mode === "fallback" ? "chip"
      : f.mode === "chip" ? "shells" : f.mode === "shells" ? "defects" : "labels" }));
  }, []);
  // D1163: Gestures gate, panel mount and density (mirror 856).
  // gate / panel / density / shells / defects.
  const [gestureGatePanel, setGestureGatePanel] = useState({ mode: "gate" });
  const cycleGestureGatePanel = useCallback(() => {
    setGestureGatePanel((f) => ({ mode:
      f.mode === "gate" ? "panel" : f.mode === "panel" ? "density"
      : f.mode === "density" ? "shells" : f.mode === "shells" ? "defects" : "gate" }));
  }, []);
  // D1165: Gestures manager gate and Mini-Map canvas (mirror 857).
  // manager / usable / canvas / shells / defects.
  const [gestureManagerCanvas, setGestureManagerCanvas] = useState({ mode: "manager" });
  const cycleGestureManagerCanvas = useCallback(() => {
    setGestureManagerCanvas((f) => ({ mode:
      f.mode === "manager" ? "usable" : f.mode === "usable" ? "canvas"
      : f.mode === "canvas" ? "shells" : f.mode === "shells" ? "defects" : "manager" }));
  }, []);
  // D1167: backface normals, large-index, Mini-Map canvas (mirror 858).
  // backface / index / canvas / shells / defects.
  const [backfaceIndexCanvas, setBackfaceIndexCanvas] = useState({ mode: "backface" });
  const cycleBackfaceIndexCanvas = useCallback(() => {
    setBackfaceIndexCanvas((f) => ({ mode:
      f.mode === "backface" ? "index" : f.mode === "index" ? "canvas"
      : f.mode === "canvas" ? "shells" : f.mode === "shells" ? "defects" : "backface" }));
  }, []);
  // D1169: declutter overflow, bare slash trigger (mirror 859).
  // declutter / slash / bareme / shells / defects.
  const [declutterSlash, setDeclutterSlash] = useState({ mode: "declutter" });
  const cycleDeclutterSlash = useCallback(() => {
    setDeclutterSlash((f) => ({ mode:
      f.mode === "declutter" ? "slash" : f.mode === "slash" ? "bareme"
      : f.mode === "bareme" ? "shells" : f.mode === "shells" ? "defects" : "declutter" }));
  }, []);
  // D1171: HUD clusters, chat chrome overflow (mirror 860).
  // clusters / posture / chat / shells / defects.
  const [hudClusters, setHudClusters] = useState({ mode: "clusters" });
  const cycleHudClusters = useCallback(() => {
    setHudClusters((f) => ({ mode:
      f.mode === "clusters" ? "posture" : f.mode === "posture" ? "chat"
      : f.mode === "chat" ? "shells" : f.mode === "shells" ? "defects" : "clusters" }));
  }, []);
  // D1173: declutter-5, HUD posture (mirror 861).
  // declutter / posture / hatch / shells / defects.
  const [hudPosture, setHudPosture] = useState({ mode: "declutter" });
  const cycleHudPosture = useCallback(() => {
    setHudPosture((f) => ({ mode:
      f.mode === "declutter" ? "posture" : f.mode === "posture" ? "hatch"
      : f.mode === "hatch" ? "shells" : f.mode === "shells" ? "defects" : "declutter" }));
  }, []);
  // D1175: hatch cue, HUD coverage (mirror 862).
  // hatch / coverage / catalog / shells / defects.
  const [hatchCoverage, setHatchCoverage] = useState({ mode: "hatch" });
  const cycleHatchCoverage = useCallback(() => {
    setHatchCoverage((f) => ({ mode:
      f.mode === "hatch" ? "coverage" : f.mode === "coverage" ? "catalog"
      : f.mode === "catalog" ? "shells" : f.mode === "shells" ? "defects" : "hatch" }));
  }, []);
  // D1177: hatch assert, posture catalog (mirror 863).
  // hatch / floor / catalog / gateway / defects.
  const [hatchAssert, setHatchAssert] = useState({ mode: "hatch" });
  const cycleHatchAssert = useCallback(() => {
    setHatchAssert((f) => ({ mode:
      f.mode === "hatch" ? "floor" : f.mode === "floor" ? "catalog"
      : f.mode === "catalog" ? "gateway" : f.mode === "gateway" ? "defects" : "hatch" }));
  }, []);
  // D1179: startup voice guard (mirror 864).
  // guard / clear / flush / shells / defects.
  const [voiceGuard, setVoiceGuard] = useState({ mode: "guard" });
  const cycleVoiceGuard = useCallback(() => {
    setVoiceGuard((f) => ({ mode:
      f.mode === "guard" ? "clear" : f.mode === "clear" ? "flush"
      : f.mode === "flush" ? "shells" : f.mode === "shells" ? "defects" : "guard" }));
  }, []);
  // D1181: typed kind, localized label (mirror 865).
  // typed / locales / override / shells / defects.
  const [typedLabels, setTypedLabels] = useState({ mode: "typed" });
  const cycleTypedLabels = useCallback(() => {
    setTypedLabels((f) => ({ mode:
      f.mode === "typed" ? "locales" : f.mode === "locales" ? "override"
      : f.mode === "override" ? "shells" : f.mode === "shells" ? "defects" : "typed" }));
  }, []);
  // D1183: pad labels, editor history (mirror 866).
  // buttons / actions / history / shells / defects.
  const [padLabels, setPadLabels] = useState({ mode: "buttons" });
  const cyclePadLabels = useCallback(() => {
    setPadLabels((f) => ({ mode:
      f.mode === "buttons" ? "actions" : f.mode === "actions" ? "history"
      : f.mode === "history" ? "shells" : f.mode === "shells" ? "defects" : "buttons" }));
  }, []);
  // D1185: hotspot words, sky chips (mirror 867).
  // hotspot / sky / buy / shells / defects.
  const [hotspotWords, setHotspotWords] = useState({ mode: "hotspot" });
  const cycleHotspotWords = useCallback(() => {
    setHotspotWords((f) => ({ mode:
      f.mode === "hotspot" ? "sky" : f.mode === "sky" ? "buy"
      : f.mode === "buy" ? "shells" : f.mode === "shells" ? "defects" : "hotspot" }));
  }, []);
  // D1187: software renderer (mirror 868).
  // detected / gated / prefs / shells / defects.
  const [softwareRenderer, setSoftwareRenderer] = useState({ mode: "detected" });
  const cycleSoftwareRenderer = useCallback(() => {
    setSoftwareRenderer((f) => ({ mode:
      f.mode === "detected" ? "gated" : f.mode === "gated" ? "prefs"
      : f.mode === "prefs" ? "shells" : f.mode === "shells" ? "defects" : "detected" }));
  }, []);
  const cycleCueVolume = useCallback(() => {
    setCueVolume((f) => ({ mode:
      f.mode === "tab" ? "sites" : f.mode === "sites" ? "zero"
      : f.mode === "zero" ? "commit" : f.mode === "commit" ? "defects" : "tab" }));
  }, []);
  // D673: unified-HUD sample (mirror 595 / Android PR #842).
  // native = 1m = viewport height, authored seat/scale, no
  // auto-fit; offscreen = seat kept, recover by pan/edit/scale;
  // snapshot = suppression named, no resurrection; stereo =
  // tap/grab guarded in preview.
  const [unifiedHud, setUnifiedHud] = useState({ mode: "native" });
  const cycleUnifiedHud = useCallback(() => {
    setUnifiedHud((uh) => ({ mode:
      uh.mode === "native" ? "offscreen" : uh.mode === "offscreen" ? "snapshot"
      : uh.mode === "snapshot" ? "stereo" : "native" }));
  }, []);
  // D262: the POSER panel — closed by default (FLOATING, closed per the
  // registry); its position lives in hudPos under POSER_PANEL.id, the
  // avatar starts frozen in the Stand Neutral pose.
  const [poserPanelOpen, setPoserPanelOpen] = useState(false);
  const [poserFrozen, setPoserFrozen] = useState(true);
  const [poserActivePose, setPoserActivePose] = useState("stand");
  const [poserMinimised, setPoserMinimised] = useState(false);
  // D263: the PHOTO TOOLS panel — closed by default (FLOATING, closed per
  // the registry); its position lives in hudPos under
  // PHOTO_TOOLS_PANEL.id, and every effect starts off (the core
  // PhotoSettings.DEFAULT).
  const [photoPanelOpen, setPhotoPanelOpen] = useState(false);
  const [photoTools, setPhotoTools] = useState({
    dof: false, flare: false, vignette: false, bw: false, motion: false, shadow: false,
  });
  const [photoMinimised, setPhotoMinimised] = useState(false);
  // D264: the MATERIAL EDITOR panel — closed by default (FLOATING, closed per
  // the registry); its position lives in hudPos under
  // MATERIAL_EDITOR_PANEL.id, and the factors start at the Brass sample
  // (metallic 1.00, roughness 0.35, OPAQUE, cutoff 0.50, single-sided).
  const [materialPanelOpen, setMaterialPanelOpen] = useState(false);
  const [material, setMaterial] = useState({ ...MATERIAL_BRASS });
  const [materialMinimised, setMaterialMinimised] = useState(false);
  // D623: the PRIM GEOMETRY panel — closed by default; sample sculpt starts
  // mirrored (winding reversed); seam + winding are derived, never stored.
  const [geometryPanelOpen, setGeometryPanelOpen] = useState(false);
  const [geometry, setGeometry] = useState({ ...GEOMETRY_SAMPLE });
  const [geometryMinimised, setGeometryMinimised] = useState(false);
  // D625: the PLANET HOLD PADS panel — closed by default; no pad held.
  const [holdPadsPanelOpen, setHoldPadsPanelOpen] = useState(false);
  const [holdPadsHeld, setHoldPadsHeld] = useState({});
  const [holdPadStatus, setHoldPadStatus] = useState("No pad held");
  const [holdPadsMinimised, setHoldPadsMinimised] = useState(false);
  const [holdPadGround, setHoldPadGround] = useState("grounded");
  // D266: the AREA SEARCH panel — closed by default (FLOATING, closed per
  // the registry); its position lives in hudPos under
  // AREA_SEARCH_PANEL.id; the query starts empty and the filter on "all",
  // so all 8 sample results show.
  const [areaSearchPanelOpen, setAreaSearchPanelOpen] = useState(false);
  const [areaSearchQuery, setAreaSearchQuery] = useState("");
  const [areaSearchFilter, setAreaSearchFilter] = useState("all");
  const [areaSearchSelected, setAreaSearchSelected] = useState(null);
  const [areaSearchMinimised, setAreaSearchMinimised] = useState(false);
  // D267: the BLACKLIST panel — closed by default (FLOATING, closed per
  // the registry); its position lives in hudPos under
  // BLACKLIST_PANEL.id; the filter starts on "all" and the unmuted set
  // starts empty, so all 6 sample entries show.
  const [blacklistPanelOpen, setBlacklistPanelOpen] = useState(false);
  const [blacklistFilter, setBlacklistFilter] = useState("all");
  const [blacklistUnmuted, setBlacklistUnmuted] = useState([]);
  const [blacklistMinimised, setBlacklistMinimised] = useState(false);
  // D268: the AUTOMATION panel — closed by default (FLOATING, closed per
  // the registry); its position lives in hudPos under
  // AUTOMATION_PANEL.id; the master starts on and all six rules start
  // off (auto-accept is opt-in), so the count reads "0 of 6 rules on".
  const [automationPanelOpen, setAutomationPanelOpen] = useState(false);
  const [automationEnabled, setAutomationEnabled] = useState(true);
  const [automationRules, setAutomationRules] = useState({
    teleport: false,
    inventory: false,
    groups: false,
    friends: false,
    away: false,
    autoaway: false,
  });
  const [automationMinimised, setAutomationMinimised] = useState(false);
  // D269: the TEXT MODE panel — closed by default (FLOATING, closed per
  // the registry); its position lives in hudPos under
  // TEXT_MODE_PANEL.id; the no-asset-fetch gate starts OFF (fail-safe:
  // assets fetch), the first object + first landmark start selected, the
  // status reads "Ready — 3 objects nearby." and the UUID +
  // landmark-name fields start empty. Created landmarks append to
  // textModeCreated (ids created1, created2…) and render after the two
  // samples.
  const [textModePanelOpen, setTextModePanelOpen] = useState(false);
  const [textModeNoFetch, setTextModeNoFetchState] = useState(false);
  const [textModeStatus, setTextModeStatus] = useState("Ready — 3 objects nearby.");
  const [textModeSelectedObject, setTextModeSelectedObject] = useState("lamp");
  const [textModeHeldObject, setTextModeHeldObject] = useState(null);
  const [textModeSelectedLandmark, setTextModeSelectedLandmark] = useState("home");
  const [textModeCreated, setTextModeCreated] = useState([]);
  const [textModeCreatedCount, setTextModeCreatedCount] = useState(0);
  const [textModeLandmarkName, setTextModeLandmarkName] = useState("");
  const [textModeGestureUuid, setTextModeGestureUuid] = useState("");
  const [textModeAnimUuid, setTextModeAnimUuid] = useState("");
  const [textModeMinimised, setTextModeMinimised] = useState(false);
  // D270: the CAMERA panel — closed by default (FLOATING, closed per the
  // registry); its position lives in hudPos under CAMERA_PANEL.id. The
  // camera state itself (cCam / cHdg / cPitch) already exists — the panel
  // edits it, it mints no new camera state.
  const [cameraPanelOpen, setCameraPanelOpen] = useState(false);
  const [cameraMinimised, setCameraMinimised] = useState(false);
  // D271: the VOICE panel — closed by default (FLOATING, closed per the
  // registry); its position lives in hudPos under VOICE_PANEL.id. The
  // voice state (voiceMode / voicePttHeld) is lifted here from the
  // VoiceChatBar's local useState so the bar and the panel write the
  // same state; the bar's three modes are muted / active (open mic) / ptt.
  const [voicePanelOpen, setVoicePanelOpen] = useState(false);
  const [voiceMinimised, setVoiceMinimised] = useState(false);
  const [voiceMode, setVoiceModeState] = useState("muted");
  const [voicePttHeld, setVoicePttHeldState] = useState(false);
  const [target, setTarget] = useState(null);
  const [targetPicker, setTargetPicker] = useState(false);
  // D250 (A5): the Gestures sheet — open flag + the active-gesture set
  // (ids in GESTURES_ACTIVE start on; inventory ids flip on here when
  // activated, so the Active section is exactly this map's true keys).
  const [gesturesOpen, setGesturesOpen] = useState(false);
  const [gestureActive, setGestureActive] = useState({ wave: true, bow: true });
  // D252 (P5): the confirmed L$ payment modal — Android
  // LindenPaymentModal.kt at f1b4c402. payTarget is { kind, name,
  // owner, payPrice } or null; payStep "entry" | "confirm"; payPreset
  // a chosen L$ amount or null; payCustom the digits-only custom
  // input; payNote the resident-only payment note (max 254 bytes);
  // payError the last submit error; payPriceState the simulated
  // PayPriceReply fetch — "loading" | "ready" | "failed" |
  // "notpayable". The modal never opens on the self avatar (the
  // mockup has no self target), so the self-transfer guard in
  // payEvaluate is covered by the pure-function tests.
  const [payTarget, setPayTarget] = useState(null);
  const [payStep, setPayStep] = useState("entry");
  const [payPreset, setPayPresetState] = useState(null);
  const [payCustom, setPayCustomState] = useState("");
  const [payNote, setPayNote] = useState("");
  const [payError, setPayError] = useState(null);
  const [payPriceState, setPayPriceState] = useState("ready");
  const payFetchRef = useRef(null);
  // D289 (D252 piece 2d): the session's name-keyed set of objects whose
  // first PayPrice fetch already failed — the chair fails once, then loads.
  const payFailedOnceRef = useRef({});
  // D274 (D252 piece 2b): the Balance & Payments dialog — Android
  // BalanceAndPaymentsDialog (LindenPaymentModal.kt at f1b4c402).
  // paymentNotices is the session PaymentNotice log, seeded with the
  // session's latest receipt (Transactions "LAST PAYMENT" / TX-84920412,
  // Today 14:32 SLT, Settled); confirmed payments append in
  // confirmPayment. showBalanceDialog gates the sheet.
  const [paymentNotices, setPaymentNotices] = useState([
    { id: "n-marlow-1200", time: "14:32:07", status: "RECEIVED", direction: "INCOMING", amount: 1200, targetName: "Marlowe Quill", isResident: true, ownerName: "", balanceAfter: 4250, detail: "Roof Kit" },
  ]);
  const [showBalanceDialog, setShowBalanceDialog] = useState(false);
  // D253 (M4, item 8): the app self-update popup — Android
  // UpdateUiState at 93fcd098. updateOpen gates the modal;
  // updateState "idle" | "checking" | "uptodate" | "available" |
  // "downloading" | "permission" | "failed"; updateRelease the
  // sample release (or null); updateProgress the download percent;
  // updateSkippedTag the tag the user skipped; viewerVersion the
  // installed version the mockup stands for (starts at
  // VIEWER_VERSION) — the simulated install bumps it, so a later
  // check can honestly report up to date.
  const [updateOpen, setUpdateOpen] = useState(false);
  const [updateState, setUpdateState] = useState("idle");
  const [updateRelease, setUpdateRelease] = useState(null);
  const [updateProgress, setUpdateProgress] = useState(0);
  const [updateSkippedTag, setUpdateSkippedTag] = useState(null);
  const [updateError, setUpdateError] = useState(null);
  const [viewerVersion, setViewerVersion] = useState(VIEWER_VERSION);
  const updateCheckRef = useRef(null);
  const updateDlRef = useRef(null);
  // D254 (M5 piece 1): the manual bug-report flow — Android
  // BugReportUi.kt's "Report a Bug" panel, on the C3 email transport.
  // bugOpen gates the modal; bugTitle/bugNotes are the two fields
  // (Android's 120 / 1500 caps); bugScene/bugSnap are the attach
  // toggles (both on, per Android); bugSent flips the modal to the
  // composed-email view after SEND VIA EMAIL — the mailto: anchor in
  // that view is what opens the user's mail app. Fields clear on
  // close, per Android's post-send clear.
  const [bugOpen, setBugOpen] = useState(false);
  const [bugTitle, setBugTitle] = useState("");
  const [bugNotes, setBugNotes] = useState("");
  const [bugScene, setBugScene] = useState(true);
  const [bugSnap, setBugSnap] = useState(true);
  const [bugSent, setBugSent] = useState(false);
  // D255 (M5 piece 2): the captured-reports store + the Automatic
  // Bug Reporting settings — Android BugReportUi.kt's
  // DiagnosticsAndBugReportsContent. Seeds are the shared
  // BUG_SAMPLE_REPORTS (same three as vanilla); the three auto
  // switches default to Android's shipped values (capture +
  // auto-save on, auto-upload off — the endpoint is unset until the
  // user saves one); bugLastUpload / bugLastExport are Android's
  // lastUploadSummary / lastDownloadsExport lines; bugSeverityFilter
  // is null (All) or a severity key; bugExpandedId is the one open
  // card, or null.
  const [bugReports, setBugReports] = useState(() =>
    BUG_SAMPLE_REPORTS.map((r) => ({ ...r }))
  );
  const [bugAutoCapture, setBugAutoCapture] = useState(true);
  const [bugAutoSave, setBugAutoSave] = useState(true);
  const [bugAutoUpload, setBugAutoUpload] = useState(false);
  const [bugEndpoint, setBugEndpoint] = useState("");
  const [bugEndpointDraft, setBugEndpointDraft] = useState("");
  const [bugUploading, setBugUploading] = useState(false);
  const [bugLastUpload, setBugLastUpload] = useState(null);
  const [bugLastExport, setBugLastExport] = useState(null);
  const [bugSeverityFilter, setBugSeverityFilter] = useState(null);
  const [bugExpandedId, setBugExpandedId] = useState(null);
  const bugUpRef = useRef(null);
  // D256 (M5 piece 3): CrashDetectedDialog + PostCrashLoginBanner —
  // Android BugReportUi.kt's CrashDetectedDialog + PostCrashLoginBanner,
  // driven by AutoBugReporter pendingCrashPrompt. crashOpen gates the
  // sheet; crashNotes is the dialog's "What were you doing?" field
  // (Android's 1000 cap); crashShowTrace toggles the sanitized stack
  // trace; crashSaveNotice is the inline Downloads notice in ok
  // colour; crashSent flips the sheet to the composed-email view
  // after SEND BUG REPORT, like D254's bugSent; crashPromptShown is
  // the once-per-session auto-open flag (the dialog opens the first
  // time Login is shown with a pending crash, then never again until
  // a report is reopened from Diagnostics).
  const [crashOpen, setCrashOpen] = useState(false);
  const [crashNotes, setCrashNotes] = useState("");
  const [crashShowTrace, setCrashShowTrace] = useState(false);
  const [crashSaveNotice, setCrashSaveNotice] = useState(null);
  const [crashSent, setCrashSent] = useState(false);
  const [crashPromptShown, setCrashPromptShown] = useState(false);
  // The pending crash, shared by the dialog, the Login banner and the
  // auto-open effect — the first pending fatal/native report, or null.
  const pendingCrash = useMemo(() => bugPendingCrash(bugReports), [bugReports]);
  // D259 (P4, A-list item 10): the Local Asset Upload Studio — Android
  // AssetUploadLogic.kt + AssetUploadPreviewCards.kt + MeshUploadDialog.kt
  // ("Local Asset Upload Studio"). uploadStudioOpen gates the sheet;
  // uploadKind is one of the six UPLOAD_KINDS keys; uploadFile is the
  // sample file name (the mockup stands in sample files for the device
  // picker); uploadStage is a MeshConversionStage key; uploadName /
  // uploadDesc carry Android's 63 / 127 caps; the three perm flags
  // default on with the Copy/Transfer interlock; the two conversion
  // toggles default on per ColladaToGltfOptions; uploadUploading is
  // the 900 ms simulated upload; uploadParseError is the file/convert
  // failure line, uploadError the grid failure line (kept separate,
  // like vanilla); uploadReceipts caps at 10, newest first.
  // uploadTRef is the one conversion/upload timer — the mockup has no
  // converter or grid to call, so both run on a single setTimeout.
  const [uploadStudioOpen, setUploadStudioOpen] = useState(false);
  const [uploadKind, setUploadKindState] = useState("MESH");
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadStage, setUploadStage] = useState("NO_FILE");
  const [uploadName, setUploadNameState] = useState("");
  const [uploadDesc, setUploadDescState] = useState(UPLOAD_DEFAULT_DESC);
  const [uploadPermModify, setUploadPermModify] = useState(true);
  const [uploadPermCopy, setUploadPermCopy] = useState(true);
  const [uploadPermTransfer, setUploadPermTransfer] = useState(true);
  const [uploadConvertYUp, setUploadConvertYUp] = useState(true);
  const [uploadConvertUnitScale, setUploadConvertUnitScale] = useState(true);
  const [uploadUploading, setUploadUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadParseError, setUploadParseError] = useState(null);
  const [uploadNotice, setUploadNotice] = useState(null);
  const [uploadReceipts, setUploadReceipts] = useState([]);
  const [uploadShowGltfJson, setUploadShowGltfJson] = useState(false);
  const uploadTRef = useRef(null);
  const [navPeek, setNavPeek] = useState(false);
  const [cPad, setCPad] = useState(true);
  const [cHeld, setCHeld] = useState("");
  const [cRun, setCRun] = useState(false);
  const [cCam, setCCam] = useState("ORBIT");
  const [cHdg, setCHdg] = useState(214);
  const [cPitch, setCPitch] = useState(0);
  const [cSitCam, setCSitCam] = useState("off");
  const [cSitHdg, setCSitHdg] = useState(214);
  const [cSitPitch, setCSitPitch] = useState(0);
  const [cDrag, setCDrag] = useState(false);
  const [cEdit, setCEdit] = useState(false);
  const [cFlash, setCFlash] = useState("");
  const [cReason, setCReason] = useState("");
  const [cTog, setCTog] = useState({});
  const [rMode, setRMode] = useState("AV");
  // D222 (W12 piece 2): the persistent pane's scope — "both" | "radar" |
  // "map". Cycled by the pane header's ⌘K chip and by the ⌘K shortcut.
  const [paneMode, setPaneMode] = useState("both");
  // D247 (A4 piece 2): visual controller diagram — Android
  // ControllerMappingDiagram.kt (738b1860): the 16-button bindings
  // (SL Standard defaults), the selected button for the assign panel,
  // the assign category filter, and the transient stick-demo deflection
  // (the mockup has no live hardware, so a tap previews puck travel).
  const [gamepadBindings, setGamepadBindings] = useState(() => ({
    ...GAMEPAD_PRESETS["SL Standard"].bindings,
  }));
  const [gamepadSel, setGamepadSel] = useState(null);
  const [gamepadAssignCat, setGamepadAssignCat] = useState(null);
  const [gamepadDemo, setGamepadDemo] = useState(null);
  // D248 (A4 piece 3): the 24-row action list — Android
  // InputConfig.DEFAULT_SL_KEYS as [primary, secondary] chord labels
  // per action; bindTarget is { action, slot } with slot 0 (primary),
  // 1 (secondary) or "pad"; bindConflict is { target, kind, input,
  // conflicting } while the overwrite dialog is up. A deep copy: the
  // rows are per-action arrays, and a rebind must not mutate the
  // shared default table.
  const [keyBindings, setKeyBindings] = useState(() =>
    Object.fromEntries(
      Object.entries(KEY_BINDINGS_DEFAULT).map(([k, v]) => [k, [...v]])
    )
  );
  const [bindTarget, setBindTarget] = useState(null);
  const [bindConflict, setBindConflict] = useState(null);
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
  const [loginGrid, setLoginGrid] = useState("agni");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState(null);
  // D245 (A3/M3 — Android 41e8d244): per-grid ToS acceptance, keyed by
  // grid key; switching grids shows that grid's own stored acceptance.
  const [loginTos, setLoginTosState] = useState({});
  const [customGrids, setCustomGrids] = useState([]);
  const [addGrid, setAddGrid] = useState(false);
  const [addGridName, setAddGridName] = useState("");
  const [addGridHost, setAddGridHost] = useState("");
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
  const [consoleLogs, setConsoleLogs] = useState([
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
  ]);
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

  // ---- Centralized Recovery State Machine & Async Queries ----------------
  const [recoveryState, setRecoveryState] = useState("idle"); // "idle" | "detecting" | "reconnecting" | "recovered" | "failed"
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
  // Form factor is an implementation concern in the real app. The design
  // canvas exposes a manual device picker, but the React port follows its host
  // viewport and changes navigation/layout at the same breakpoints instead.
  useEffect(() => {
    const syncDevice = () => setDevice(deviceForViewport());
    window.addEventListener("resize", syncDevice);
    return () => window.removeEventListener("resize", syncDevice);
  }, [deviceForViewport]);

  // ---- timers / drag refs (were plain `this.x` fields on the class) -----
  const eventBusRef = useRef(new EventBus());
  const cflRef = useRef(null); // console-nav tap flash timeout
  const clpRef = useRef(null); // console dock long-press-to-edit timeout
  const rlpRef = useRef(null); // radar row long-press timeout
  const lpFiredRef = useRef(false);
  const lxRef = useRef(0);
  const lyRef = useRef(0);
  const loginTimerRef = useRef(null);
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

  // D250 (A5): the Gestures sheet actions — Android WorldGesturesSheet.kt
  // at f1b4c402. Play notifies (the toast is the play acknowledgement —
  // the port has no avatar to animate); the power toggle flips the
  // active set and notifies, so the row moves sections on the next
  // render. Mirrors the vanilla mkGestureRow handlers in docs/index.html.
  const playGesture = useCallback(
    (name) => {
      notify("Playing " + name);
    },
    [notify]
  );
  const toggleGestureActive = useCallback(
    (g) => {
      const on = !gestureActive[g.id];
      setGestureActive((prev) => {
        const next = { ...prev };
        if (next[g.id]) delete next[g.id];
        else next[g.id] = true;
        return next;
      });
      notify((on ? "Activated " : "Deactivated ") + g.name);
    },
    [gestureActive, notify]
  );

  const announce = useCallback((msg) => {
    setAnnouncement(msg);
  }, []);

  const getBackoffDelay = useCallback((attempt) => {
    return Math.min(1000 * Math.pow(2, Math.max(0, attempt - 1)), 16000);
  }, []);

  const cancelRecovery = useCallback(() => {
    clearTimeout(recoveryTimerRef.current);
    setRecoveryState("idle");
    setReconnectAttempts(0);
    addDiagnosticLog(
      "INFO",
      "[RECOVERY SERVICE]",
      "Recovery sequence cancelled by resident."
    );
    notify("[Recovery] Auto-reconnection cancelled.");
    emitRecoveryEvent({ type: "RECOVERY_CANCELLED" });
  }, [addDiagnosticLog, notify, emitRecoveryEvent]);

  const resetRecovery = useCallback(() => {
    clearTimeout(recoveryTimerRef.current);
    setRecoveryState("idle");
    setReconnectAttempts(0);
    setNextRetryDelay(1000);
    emitRecoveryEvent({ type: "RECOVERY_RESET" });
  }, [emitRecoveryEvent]);

  const attemptReconnection = useCallback(
    (attemptNum) => {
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
        notify("[Recovery] Reconnected to OpenSim local grid.");
        emitRecoveryEvent({ type: "RECOVERY_SUCCESS", attempt: attemptNum });

        setTimeout(() => {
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
          notify(
            "[Recovery] Attempt #" +
              attemptNum +
              " failed. Retrying in " +
              delay / 1000 +
              "s..."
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
            "[Recovery Error] Server reconnect failed after " +
              attemptNum +
              " attempts."
          );
          emitRecoveryEvent({ type: "RECOVERY_FAILED", attempt: attemptNum });
        }
      }
    },
    [getBackoffDelay, addDiagnosticLog, notify, emitRecoveryEvent]
  );

  const triggerRecovery = useCallback(
    (reason = "Server disconnect detected") => {
      clearTimeout(recoveryTimerRef.current);
      setRecoveryState("detecting");
      addDiagnosticLog(
        "WARN",
        "[RECOVERY SERVICE]",
        reason + " - Initiating exponential backoff recovery."
      );
      notify("[Recovery] " + reason + ". Reconnecting...");
      emitRecoveryEvent({ type: "RECOVERY_STARTED", reason });

      recoveryTimerRef.current = setTimeout(() => {
        attemptReconnection(1);
      }, 500);
    },
    [addDiagnosticLog, notify, emitRecoveryEvent, attemptReconnection]
  );

  // ---- background health check poller (Requirement 2) -------------------
  useEffect(() => {
    const healthPoller = setInterval(() => {
      const isOnline = offlineRunningRef.current;
      if (!isOnline && recoveryState === "idle") {
        triggerRecovery("OpenSim endpoint unreachable");
      }
    }, 3000);
    healthCheckTimerRef.current = healthPoller;
    return () => clearInterval(healthPoller);
  }, [recoveryState, triggerRecovery]);

  // ---- Centralized Async Query Manager (Requirement 4) ------------------
  const runAsyncQuery = useCallback(
    (queryKey, queryFn, timeoutMs = 2500) => {
      // D655 (C.22): keep prior data while refreshing, flagged stale —
      // a Loading/TimedOut/Error never masks results as Empty.
      setAsyncQueryState((prev) => ({
        ...prev,
        [queryKey]: {
          status: "loading",
          loading: true,
          error: null,
          data: prev[queryKey]?.data,
          stale: prev[queryKey]?.data !== undefined,
        },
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
              data: prev[queryKey]?.data,
              stale: prev[queryKey]?.data !== undefined,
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
                  stale: false,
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
                [queryKey]: {
                  status: "error",
                  loading: false,
                  error: errStr,
                  data: prev[queryKey]?.data,
                  stale: prev[queryKey]?.data !== undefined,
                },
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
            [queryKey]: {
              status: "error",
              loading: false,
              error: errStr,
              data: prev[queryKey]?.data,
              stale: prev[queryKey]?.data !== undefined,
            },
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

  const setThemeColor = useCallback(
    (key, value) =>
      setCustomTheme((theme) => ({
        ...theme,
        active: true,
        colors: { ...theme.colors, [key]: value },
      })),
    []
  );
  const renameTheme = useCallback(
    (name) => setCustomTheme((theme) => ({ ...theme, active: true, name })),
    []
  );
  const selectPalette = useCallback((key) => {
    setPalette(key);
    setCustomTheme(themeFromPalette(PALETTES[key]));
  }, []);
  const saveTheme = useCallback(() => {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(customTheme));
    notify("Theme saved to this device.");
  }, [customTheme, notify]);
  const resetTheme = useCallback(() => {
    setCustomTheme(themeFromPalette(PALETTES[palette]));
    localStorage.removeItem(THEME_STORAGE_KEY);
    notify("Theme reset to the selected colour pack.");
  }, [palette, notify]);
  const importTheme = useCallback(
    async (json) => {
      try {
        const imported = sanitizeTheme(JSON.parse(json));
        if (!imported) throw new Error();
        setCustomTheme(imported);
        notify(`Imported “${imported.name}”.`);
        return true;
      } catch {
        notify("That file is not a valid Linkpoint theme.");
        return false;
      }
    },
    [notify]
  );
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
    const L = LAYOUTS[layout],
      P = PALETTES[palette];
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
  const toggleSetting = useCallback(
    (key) => setToggles((s) => ({ ...s, [key]: !s[key] })),
    []
  );
  // D258 (P2): preset-group toggles — Android AppearanceColourPackSection.
  const togglePresetGroup = useCallback(
    (name) =>
      setPresetExpanded((cur) =>
        cur.includes(name)
          ? cur.filter((n) => n !== name)
          : [...cur, name]
      ),
    []
  );
  const togglePresetExpandAll = useCallback(() => {
    setPresetExpanded((cur) => {
      const visible =
        presetFamily === "ALL"
          ? FAMILIES.map((f) => f.name)
          : [presetFamily];
      const all =
        visible.length > 0 && visible.every((n) => cur.includes(n));
      return all
        ? cur.filter((n) => !visible.includes(n))
        : [...new Set([...cur, ...visible])];
    });
  }, [presetFamily]);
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
    setPaneMode((m) => (m === "radar" ? "map" : m === "map" ? "both" : "radar"));
  }, []);

  // D247 (A4 piece 2): gamepad diagram actions — Android InputConfig +
  // VisualGameControllerPanel. A preset applies its bindings AND its
  // left-stick mode together; the matching preset is recomputed from the
  // live bindings, so a manual rebind drops the preset to Custom; a bind
  // moves the action off any other button; SL Default restores the
  // matching preset's binding for the selected button.
  const gamepadPresetMatch = useMemo(
    () => matchingGamepadPreset(gamepadBindings, prefs.leftStickMode),
    [gamepadBindings, prefs.leftStickMode]
  );
  const applyGamepadPreset = useCallback((v) => {
    const preset = GAMEPAD_PRESETS[v];
    if (!preset) return;
    setPrefs((s) => ({ ...s, gamepadPreset: v, leftStickMode: preset.mode }));
    setGamepadBindings({ ...preset.bindings });
  }, []);
  const clearGamepadBindings = useCallback(() => setGamepadBindings({}), []);
  const selectGamepadButton = useCallback((id) => {
    setGamepadSel(id);
    setGamepadAssignCat(null);
  }, []);
  const closeGamepadAssign = useCallback(() => {
    setGamepadSel(null);
    setGamepadAssignCat(null);
  }, []);
  const bindGamepadAction = useCallback(
    (actionKey) => {
      if (!gamepadSel) return;
      setGamepadBindings((b) => {
        const next = { ...(b || {}) };
        for (const k of Object.keys(next)) if (next[k] === actionKey) delete next[k];
        next[gamepadSel] = actionKey;
        return next;
      });
      setGamepadSel(null);
      setGamepadAssignCat(null);
    },
    [gamepadSel]
  );
  const unbindGamepadButton = useCallback(() => {
    if (!gamepadSel) return;
    setGamepadBindings((b) => {
      const next = { ...(b || {}) };
      delete next[gamepadSel];
      return next;
    });
    setGamepadSel(null);
    setGamepadAssignCat(null);
  }, [gamepadSel]);
  const resetGamepadButtonDefault = useCallback(() => {
    if (!gamepadSel) return;
    const preset = GAMEPAD_PRESETS[gamepadPresetMatch || "SL Standard"];
    setGamepadBindings((b) => {
      const next = { ...(b || {}) };
      if (preset.bindings[gamepadSel]) next[gamepadSel] = preset.bindings[gamepadSel];
      else delete next[gamepadSel];
      return next;
    });
    setGamepadSel(null);
    setGamepadAssignCat(null);
  }, [gamepadSel, gamepadPresetMatch]);
  const demoGamepadStick = useCallback((which) => {
    setGamepadDemo(
      which === "left" ? { stick: "left", x: 0.6, y: -0.45 } : { stick: "right", x: -0.5, y: 0.5 }
    );
    setTimeout(() => setGamepadDemo(null), 800);
  }, []);
  // D248 (A4 piece 3): the 24-row action list + bind dialog — Android
  // InputConfig.findKeyConflict / findGamepadConflict / withKeyBinding /
  // withGamepadBinding. A captured chord/button that another action
  // already holds opens the conflict dialog instead of applying;
  // Overwrite applies with replace, Cancel returns to the bind dialog.
  const findKeyConflict = useCallback(
    (actionKey, chord) => {
      for (const [k, chords] of Object.entries(keyBindings || {})) {
        if (k !== actionKey && (chords || []).includes(chord)) return k;
      }
      return null;
    },
    [keyBindings]
  );
  const findGamepadConflict = useCallback(
    (actionKey, buttonId) => {
      if (!buttonId) return null;
      for (const [b, a] of Object.entries(gamepadBindings || {})) {
        if (a !== actionKey && b === buttonId) return a;
      }
      return null;
    },
    [gamepadBindings]
  );
  const padButtonFor = useCallback(
    (actionKey) => {
      for (const [b, a] of Object.entries(gamepadBindings || {})) {
        if (a === actionKey) return b;
      }
      return null;
    },
    [gamepadBindings]
  );
  const openBind = useCallback((actionKey, slot) => {
    setBindTarget({ action: actionKey, slot });
    setBindConflict(null);
  }, []);
  const closeBind = useCallback(() => {
    setBindTarget(null);
    setBindConflict(null);
  }, []);
  const applyKeyChord = useCallback((t, label) => {
    // Android withKeyBinding(replaceConflict=true): the chord leaves any
    // other action first; the same action dedupes (one chord, one slot).
    setKeyBindings((kb) => {
      const next = Object.fromEntries(
        Object.entries(kb || {}).map(([k, v]) => [k, [...(v || [])]])
      );
      for (const k of Object.keys(next)) {
        if (k !== t.action) next[k] = next[k].filter((c) => c !== label);
      }
      const cur = (next[t.action] || []).filter((c) => c !== label);
      while (cur.length <= t.slot) cur.push(null);
      cur[t.slot] = label;
      next[t.action] = cur;
      return next;
    });
    setBindTarget(null);
    setBindConflict(null);
  }, []);
  const captureKeyChord = useCallback(
    (label) => {
      if (!bindTarget || bindTarget.slot === "pad" || !label) return;
      const conflicting = findKeyConflict(bindTarget.action, label);
      if (conflicting) {
        setBindConflict({
          target: bindTarget,
          kind: "key",
          input: label,
          conflicting,
        });
        return;
      }
      applyKeyChord(bindTarget, label);
    },
    [bindTarget, findKeyConflict, applyKeyChord]
  );
  const applyPadButton = useCallback((t, buttonId) => {
    setGamepadBindings((b) => {
      const next = { ...(b || {}) };
      for (const k of Object.keys(next)) if (next[k] === t.action) delete next[k];
      next[buttonId] = t.action;
      return next;
    });
    setBindTarget(null);
    setBindConflict(null);
  }, []);
  const bindPadButton = useCallback(
    (buttonId) => {
      if (!bindTarget || bindTarget.slot !== "pad") return;
      const conflicting = findGamepadConflict(bindTarget.action, buttonId);
      if (conflicting) {
        setBindConflict({
          target: bindTarget,
          kind: "pad",
          input: buttonId,
          conflicting,
        });
        return;
      }
      applyPadButton(bindTarget, buttonId);
    },
    [bindTarget, findGamepadConflict, applyPadButton]
  );
  const clearBinding = useCallback(() => {
    if (!bindTarget) return;
    if (bindTarget.slot === "pad") {
      const action = bindTarget.action;
      setGamepadBindings((b) => {
        const next = { ...(b || {}) };
        for (const k of Object.keys(next)) if (next[k] === action) delete next[k];
        return next;
      });
    } else {
      const { action, slot } = bindTarget;
      setKeyBindings((kb) => {
        const next = Object.fromEntries(
          Object.entries(kb || {}).map(([k, v]) => [k, [...(v || [])]])
        );
        const cur = next[action] || [];
        if (slot < cur.length) cur[slot] = null;
        next[action] = cur;
        return next;
      });
    }
    setBindTarget(null);
    setBindConflict(null);
  }, [bindTarget]);
  const bindEsc = useCallback(
    () => captureKeyChord("Esc"),
    [captureKeyChord]
  );
  const bindTab = useCallback(
    () => captureKeyChord("Tab"),
    [captureKeyChord]
  );
  const resolveConflict = useCallback(
    (overwrite) => {
      if (!bindConflict) return;
      if (!overwrite) {
        setBindConflict(null);
        return;
      }
      if (bindConflict.kind === "key")
        applyKeyChord(bindConflict.target, bindConflict.input);
      else applyPadButton(bindConflict.target, bindConflict.input);
    },
    [bindConflict, applyKeyChord, applyPadButton]
  );
  const resetBindings = useCallback(() => {
    // Android's Reset SL Defaults restores the WHOLE InputConfig.DEFAULT
    // (key + gamepad bindings, preset + left-stick mode, deadzone, look,
    // turn speed, inverts, keyboard/gamepad on) — not just the list.
    setKeyBindings(() =>
      Object.fromEntries(
        Object.entries(KEY_BINDINGS_DEFAULT).map(([k, v]) => [k, [...v]])
      )
    );
    setGamepadBindings({ ...GAMEPAD_PRESETS["SL Standard"].bindings });
    setPrefs((s) => ({
      ...s,
      gamepadPreset: "SL Standard",
      leftStickMode: "Twin-Stick (Move & Strafe)",
      stickDeadzone: "15%",
      lookSensitivity: "1.00×",
      turnSpeed: "2.1 rad/s",
    }));
    setToggles((s) => ({
      ...s,
      keyboardEnabled: true,
      gamepadEnabled: true,
      invertLookY: false,
      invertLookX: false,
    }));
    setBindTarget(null);
    setBindConflict(null);
  }, []);
  const setPref = useCallback(
    (key, v) => {
      if (key === "telemetryVerbosity") {
        setTelemetryVerbosity(v);
      } else {
        setPrefs((s) => ({ ...s, [key]: v }));
      }
    },
    [setTelemetryVerbosity]
  );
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
  const teleportToRegion = useCallback(
    (regionName, coords) => {
      if (loginMode === "offline") {
        notify("Cannot teleport while offline");
        return;
      }
      notify(`Teleporting to ${regionName || "region"} ${coords || ""}…`);
      setScreen("Map");
    },
    [loginMode, notify]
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
  const cycleLayout = useCallback(() => {
    const ks = Object.keys(LAYOUTS);
    setLayout((cur) => ks[(ks.indexOf(cur) + 1) % ks.length]);
  }, []);
  const cyclePalette = useCallback(() => {
    const ks = Object.keys(PALETTES);
    const next = ks[(ks.indexOf(palette) + 1) % ks.length];
    setPalette(next);
    setCustomTheme(themeFromPalette(PALETTES[next]));
  }, [palette]);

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
          setLoginGrid(match.gridKey);
        }
      }
    },
    [storedAccounts]
  );

  const saveAccountProfile = useCallback(
    (customLabel) => {
      const avatarName = (loginAvatarName || "").trim();
      const password = loginPassword || "";
      const gridKey = loginGrid || "agni";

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
      }

      notify(`Removed profile: ${targetAcc?.profileLabel || targetId}`);
    },
    [selectedAccountId, storedAccounts, notify]
  );

  // All known grids: the built-in Second Life / OpenSim presets plus
  // whatever the resident has added themselves this session.
  const allGrids = useCallback(() => GRIDS.concat(customGrids), [customGrids]);
  const setLoginMode = useCallback((m) => {
    setLoginModeState(m);
    setLoginError(null);
  }, []);
  // D245 (A3/M3 — Android 41e8d244): TPV compliance — the grid's Terms
  // of Service must be presented and explicitly accepted before login
  // may assert agree_to_tos. Acceptance is per grid and is the only
  // source of the assertion; the host-side guard refuses with the same
  // message when it is missing.
  const toggleLoginTos = useCallback(() => {
    const key = loginGrid || "agni";
    setLoginTosState((prev) => ({ ...prev, [key]: !prev[key] }));
  }, [loginGrid]);
  const connectLogin = useCallback(() => {
    if (loginMode === "grid") {
      const gridObj = allGrids().find((g) => g.key === loginGrid) || GRIDS[0];
      if (!loginTos[gridObj.key]) {
        setLoginError(
          "Please read and accept " +
            gridObj.label +
            "'s Terms of Service on the login screen before logging in."
        );
        return;
      }
    }
    setLoginBusy((busy) => {
      if (busy) return busy;
      clearTimeout(loginTimerRef.current);
      loginTimerRef.current = setTimeout(() => {
        setLoginBusy(false);
        setLoginError(
          loginMode === "grid"
            ? "Unable to reach " +
                (allGrids().find((g) => g.key === loginGrid) || GRIDS[0]).host +
                " — check your connection and try again."
            : null
        );
      }, 900);
      return true;
    });
    setLoginError(null);
  }, [loginMode, loginGrid, loginTos, allGrids]);

  // ---- login: add a custom grid ------------------------------------------
  // A resident can point the viewer at any OpenSim grid, not just the
  // built-in presets — this is the mockup's "add custom grid URI" flow.
  const openAddGrid = useCallback(() => {
    setAddGrid(true);
    setAddGridName("");
    setAddGridHost("");
  }, []);
  const cancelAddGrid = useCallback(() => setAddGrid(false), []);
  const saveCustomGrid = useCallback(() => {
    const name = addGridName.trim(),
      host = addGridHost.trim();
    if (!name || !host) {
      notify("Grid name and login URI are both required");
      return;
    }
    const key =
      "custom-" +
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 24) +
      "-" +
      (customGrids.length + 1);
    setCustomGrids((g) => g.concat([{ key, label: name, host }]));
    setLoginGrid(key);
    setAddGrid(false);
    notify("Added grid — " + name);
  }, [addGridName, addGridHost, customGrids]);

  // ---- resident search (openSearch/searchAdd) -----------------------------
  // `tab` picks which of the picker's three panes opens first: FRIENDS (the
  // contacts list, default — matches a real SL viewer's "start a conversation"
  // flow), NEARBY (radar-range residents), or SEARCH (grid-wide name lookup).
  const openSearch = useCallback((from, tab = "FRIENDS") => {
    setSearchFrom(from);
    setSearchTab(tab);
    setSearchQuery("");
    setScreen("Search");
  }, []);
  const searchAdd = useCallback((name) => {
    setSearchState((s) => ({ ...s, [name]: "sending" }));
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(
      () => setSearchState((s) => ({ ...s, [name]: "sent" })),
      700
    );
  }, []);
  // Start (or resume) an IM thread with a resident picked from Friends/Nearby.
  const startIm = useCallback((name) => {
    setTabs((s) => ({ ...s, Chat: "IM" }));
    setChip(name);
    setScreen("Chat");
  }, []);

  // D276 (B1 piece 2): the message-row ⋯ overflow menu (§4.11) — one
  // trailing 44×44 control per incoming message row, opening View
  // profile + Block/Unblock; the IM-header Block calls the same toggle
  // for the detail pane's conversation partner.
  const toggleMsgMenu = useCallback((mId) => {
    setMsgMenu((prev) => (prev === mId ? null : mId));
  }, []);
  const closeMsgMenu = useCallback(() => setMsgMenu(null), []);
  const toggleBlockSender = useCallback(
    (name) => {
      const blocked = !!blockedSenders[name];
      setBlockedSenders((prev) => {
        const next = { ...prev };
        if (next[name]) delete next[name];
        else next[name] = true;
        return next;
      });
      setMsgMenu(null);
      notify((blocked ? "Unblocked " : "Blocked ") + name);
    },
    [blockedSenders, notify]
  );
  const openMsgProfile = useCallback((name) => {
    setMsgMenu(null);
    setChip(name);
    setScreen("Profile");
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
  const flR = useCallback(
    (id) => {
      const f = FLOATERS.find((x) => x.id === id) || {
        x: 24,
        y: 24,
        w: 320,
        h: 240,
      };
      return { ...f, ...(flRect[id] || {}) };
    },
    [flRect]
  );

  // Focusing a window has to open it as well: only five floaters start open, so
  // navigating to Preferences/Groups/Notices/Teleport/Profile/Statistics on Desktop
  // used to raise and un-minimise a window that was never opened — the screen
  // simply did not change.
  const flFocus = useCallback((id) => {
    if (id !== "Inventory") {
      setInvSelectMode(false);
      setInvSelected([]);
      setInvMoveModal(false);
    }
    setFlOpen((o) => (o[id] ? o : { ...o, [id]: true }));
    setFlZ((z) => z.filter((x) => x !== id).concat(id));
    setScreen(id);
    setFlMin((m) => ({ ...m, [id]: false }));
    setMenu(null);
  }, []);

  const flDrag = useCallback(
    (id, e, mode) => {
      e.preventDefault();
      e.stopPropagation();
      const r = flR(id),
        sx = e.clientX,
        sy = e.clientY;
      const move = (ev) => {
        const dx = ev.clientX - sx,
          dy = ev.clientY - sy;
        const n =
          mode === "size"
            ? {
                x: r.x,
                y: r.y,
                w: Math.max(216, r.w + dx),
                h: Math.max(96, r.h + dy),
              }
            : {
                x: Math.max(0, r.x + dx),
                y: Math.max(0, r.y + dy),
                w: r.w,
                h: r.h,
              };
        setFlRect((st) => ({ ...st, [id]: n }));
      };
      const up = () => {
        window.removeEventListener("mousemove", move);
        window.removeEventListener("mouseup", up);
      };
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
      flFocus(id);
    },
    [flR, flFocus]
  );

  // Keyboard resize for a floater (D104): the 15x15 grip is mouse-only
  // otherwise (WCAG 2.1.1), so arrows resize 10px, Shift+arrows 1px,
  // clamped to flDrag's size mins (w >= 216, h >= 96).
  const flResize = useCallback(
    (id, e) => {
      const step = e.shiftKey ? 1 : 10;
      const d = { ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0] }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      const r = flR(id);
      setFlRect((st) => ({ ...st, [id]: { x: r.x, y: r.y, w: Math.max(216, r.w + d[0]), h: Math.max(96, r.h + d[1]) } }));
      flFocus(id);
    },
    [flR, flFocus]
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
      ? { x: Math.min(Math.max(0, x), b.maxX), y: Math.min(Math.max(0, y), b.maxY) }
      : { x, y };
  // Drag a visible HUD to reposition it, the way Lumiya 3.0.2 allows.
  // D216: clamped so the whole panel stays inside the scene.
  // D261: def is the caller's default position (the AO panel's, which is
  // not a HUDS entry); HUD panels keep the HUDS lookup.
  const hudDrag = useCallback(
    (id, e, def) => {
      const found = def || HUDS.find((h) => h.id === id) || {};
      const start = hudPos[id] || {
        x: found.x || 12,
        y: found.y || 90,
      };
      const sx = e.clientX,
        sy = e.clientY;
      const b = hudClampBounds(e.currentTarget);
      const move = (ev) =>
        setHudPos((s) => ({
          ...s,
          [id]: hudClampPos(start.x + (ev.clientX - sx), start.y + (ev.clientY - sy), b),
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
    },
    [hudPos]
  );
  // Keyboard move for a worn HUD panel (D88): drag has no keyboard path
  // otherwise (WCAG 2.1.1), so arrows nudge 10px, Shift+arrows 1px.
  // D216: clamped the same as a pointer drag, so a keyboard nudge can
  // never push a panel off-screen either.
  // D261: def0 is the caller's default position (the AO panel's).
  const hudNudge = useCallback((id, e, def0) => {
    const step = e.shiftKey ? 1 : 10;
    const d = { ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0] }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const def = def0 || HUDS.find((h) => h.id === id) || {};
    const b = hudClampBounds(e.currentTarget);
    setHudPos((s) => {
      const cur = s[id] || { x: def.x || 12, y: def.y || 90 };
      return { ...s, [id]: hudClampPos(cur.x + d[0], cur.y + d[1], b) };
    });
  }, []);
  const toggleHud = useCallback(
    (id) => setHudOn((s) => ({ ...s, [id]: !s[id] })),
    []
  );

  // D261: the AO panel — open/close (explicit value or flip), minimise,
  // and slot preview. Play notifies like the Gestures sheet (the mockup
  // has no avatar to animate) and marks the slot active; it is a no-op
  // while the AO is off.
  const toggleAoPanel = useCallback(
    (force) => setAoPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleAoMinimise = useCallback(() => setAoMinimised((s) => !s), []);
  // D651: detent host — tap cycles peek→compact→expanded→peek;
  // ArrowUp/Down step one detent; Escape collapses one detent
  // (layered: expanded→compact→peek, never a modal dismiss).
  const stepAoDetent = useCallback((delta) => {
    const order = ["peek", "compact", "expanded"];
    setAoDetent((s) =>
      order[Math.max(0, Math.min(2, order.indexOf(s) + delta))]
    );
  }, []);
  const cycleAoDetent = useCallback(() => {
    const order = ["peek", "compact", "expanded"];
    setAoDetent((s) => order[(order.indexOf(s) + 1) % 3]);
  }, []);
  const playAoSlot = useCallback(
    (sl) => {
      if (!aoEnabled) return;
      setAoActiveSlot(sl.id);
      notify("Playing " + sl.anim);
    },
    [aoEnabled, notify]
  );

  // D262: the POSER panel — open/close (explicit value or flip), minimise,
  // and pose apply. Apply notifies like the Gestures sheet (the mockup
  // has no avatar to pose) and marks the pose active; it is a no-op
  // while unfrozen.
  const togglePoserPanel = useCallback(
    (force) => setPoserPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const togglePoserMinimise = useCallback(() => setPoserMinimised((s) => !s), []);
  const applyPoserPose = useCallback(
    (p) => {
      if (!poserFrozen) return;
      setPoserActivePose(p.id);
      notify("Posing " + p.pose);
    },
    [poserFrozen, notify]
  );

  // D263: the PHOTO TOOLS panel — open/close (explicit value or flip),
  // minimise, effect toggle, and reset. Toggling is silent (the switch
  // + the row name turning pri is the feedback, the AO enable / POSER
  // freeze precedent); reset notifies, the apply precedent — the mockup
  // has no renderer to retune.
  const togglePhotoPanel = useCallback(
    (force) => setPhotoPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const togglePhotoMinimise = useCallback(() => setPhotoMinimised((s) => !s), []);
  const setPhotoTool = useCallback(
    (id, on) => setPhotoTools((s) => ({ ...s, [id]: on })),
    []
  );
  const resetPhotoTools = useCallback(() => {
    setPhotoTools({ dof: false, flare: false, vignette: false, bw: false, motion: false, shadow: false });
    notify("Photo setup reset");
  }, [notify]);

  // D264: the MATERIAL EDITOR panel — open/close (explicit value or flip),
  // minimise, factor setters, and reset. Factor changes are silent (the
  // select shows the value, the AO/POSER set-row precedent); reset restores
  // the glTF spec defaults and notifies.
  const toggleMaterialPanel = useCallback(
    (force) => setMaterialPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleMaterialMinimise = useCallback(() => setMaterialMinimised((s) => !s), []);
  const setMaterialFactor = useCallback(
    (id, v) => setMaterial((s) => ({ ...s, [id]: v })),
    []
  );
  const setMaterialDoubleSided = useCallback(
    (on) => setMaterial((s) => ({ ...s, doubleSided: on })),
    []
  );
  const resetMaterial = useCallback(() => {
    setMaterial({ ...MATERIAL_DEFAULTS });
    notify("Material reset to defaults");
  }, [notify]);

  // D623: the PRIM GEOMETRY panel — open/close, flag switches, stepped
  // factors validated at the boundary (finite + on the step list only),
  // reset to neutral. Seam + winding have no setter: derived in render.
  const toggleGeometryPanel = useCallback(
    (force) => setGeometryPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleGeometryMinimise = useCallback(() => setGeometryMinimised((s) => !s), []);
  const setGeometryFactor = useCallback((id, v) => {
    if (!GEOMETRY_STEPS[id] || !Number.isFinite(Number(v)) || !GEOMETRY_STEPS[id].includes(v)) return;
    setGeometry((s) => ({ ...s, [id]: v }));
  }, []);
  const setGeometryFlag = useCallback((id, on) => {
    if (id !== "mirror" && id !== "invert") return;
    setGeometry((s) => ({ ...s, [id]: !!on }));
  }, []);
  const resetGeometry = useCallback(() => {
    setGeometry({ ...GEOMETRY_DEFAULTS });
  }, []);

  // D625: the PLANET HOLD PADS panel — one hold/release path for pointer
  // and keyboard; closing/minimising releases everything first.
  const releaseAllHoldPads = useCallback(() => {
    setHoldPadsHeld((s) => {
      if (!Object.keys(s).length) return s;
      setHoldPadStatus("Released: all pads");
      return {};
    });
  }, []);
  const toggleHoldPadsPanel = useCallback((force) => {
    setHoldPadsPanelOpen((s) => {
      const open = force !== undefined ? force : !s;
      if (!open) {
        setHoldPadsHeld({});
        setHoldPadStatus("No pad held");
        setHoldPadGround("grounded");
      }
      return open;
    });
  }, []);
  const toggleHoldPadsMinimise = useCallback(() => {
    releaseAllHoldPads();
    setHoldPadsMinimised((s) => !s);
  }, [releaseAllHoldPads]);
  const setHoldPad = useCallback((id, on) => {
    const pad = HOLD_PADS.find((p) => p.id === id);
    if (!pad) return;
    setHoldPadsHeld((s) => {
      if (!!s[id] === !!on) return s;
      const held = { ...s };
      if (on) held[id] = true;
      else delete held[id];
      setHoldPadStatus((on ? "Held: " : "Released: ") + pad.label);
      return held;
    });
  }, []);
  // D660: Jump needs wasGrounded; Fly toggles the ground snap; Leave
  // resets to grounded. A gated press explains itself, never no-ops.
  const holdPadAction = useCallback(
    (id) => {
      const a = HOLD_PAD_ACTIONS.find((x) => x.id === id);
      if (!a) return;
      releaseAllHoldPads();
      if (id === "jump") {
        if (holdPadGround === "grounded") {
          setHoldPadGround("airborne");
          setHoldPadStatus("Jump");
        } else {
          setHoldPadStatus(
            holdPadGround === "flying"
              ? "Ground jump unavailable while flying"
              : "Jump needs ground contact"
          );
        }
      } else if (id === "fly") {
        if (holdPadGround === "flying") {
          setHoldPadGround("airborne");
          setHoldPadStatus("Fly off · falling");
        } else {
          setHoldPadGround("flying");
          setHoldPadStatus("Fly on · ground snap off");
        }
      } else {
        setHoldPadGround("grounded");
        setHoldPadStatus(a.label);
      }
    },
    [releaseAllHoldPads, holdPadGround]
  );
  // D660: descent contact — snap to terrain, radial velocity zeroed.
  const holdPadLand = useCallback(() => {
    if (holdPadGround !== "airborne") return;
    setHoldPadGround("grounded");
    setHoldPadStatus("Snapped to terrain");
  }, [holdPadGround]);

  // D266: the AREA SEARCH panel — open/close (explicit value or flip),
  // minimise, query, filter, select and teleport. Selecting only marks
  // the row; teleport notifies, the Gestures-sheet precedent — the mockup
  // has no avatar to move.
  const toggleAreaSearchPanel = useCallback(
    (force) => setAreaSearchPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleAreaSearchMinimise = useCallback(() => setAreaSearchMinimised((s) => !s), []);
  const teleportAreaSearchResult = useCallback(
    (r) => notify("Teleporting to " + r.name),
    [notify]
  );

  // D267: the BLACKLIST panel — open/close (explicit value or flip),
  // minimise, filter, and unmute. Unmuting only marks the row (it
  // leaves the panel's working copy) and notifies with the Mute List
  // screen's exact copy; the mockup has no grid mute to actually clear.
  const toggleBlacklistPanel = useCallback(
    (force) => setBlacklistPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleBlacklistMinimise = useCallback(() => setBlacklistMinimised((s) => !s), []);
  const unmuteBlacklist = useCallback(
    (r) => {
      setBlacklistUnmuted((s) => (s || []).concat([r.id]));
      notify("Unmuted " + r.name);
    },
    [notify]
  );

  // D268: the AUTOMATION panel — open/close (explicit value or flip),
  // minimise, master enable, and per-rule toggles. A rule toggle is a
  // no-op while the master is off (the AO enable precedent — the gate is
  // the validation, not the dim); toggling a rule is silent, the PHOTO
  // TOOLS precedent (the switch + the row name turning pri is the
  // feedback).
  const toggleAutomationPanel = useCallback(
    (force) => setAutomationPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleAutomationMinimise = useCallback(() => setAutomationMinimised((s) => !s), []);
  const setAutomationRule = useCallback(
    (id, on) => {
      if (!automationEnabled) return;
      setAutomationRules((s) => ({ ...s, [id]: on }));
    },
    [automationEnabled]
  );

  // D269: the TEXT MODE panel — open/close (explicit value or flip),
  // minimise, the no-asset-fetch gate, and the three verb families.
  // Every verb goes through the pure textMode*Verb functions (same
  // source as the vanilla mockup); the actions only write the returned
  // status + held/created into state. The gate flip also rewrites the
  // status line (the D60.4 reassurance: the nearby list stays live
  // with the gate on). Nudge is a no-op without a hold — the pure
  // function says so, the button stays enabled like the PC panel's.
  const toggleTextModePanel = useCallback(
    (force) => setTextModePanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleTextModeMinimise = useCallback(() => setTextModeMinimised((s) => !s), []);
  // D270: the CAMERA panel actions — all four write the mockup's existing
  // camera state (cCam / cHdg / cPitch), the same state the CAM HUD's
  // orbit grid + mode button and the movement pad's cam button write.
  // Steps + clamp are the HUD's exact numbers: heading ±15 unbounded,
  // pitch ±10 clamped -70..+70. RESET restores the full default framing
  // (ORBIT / 214 / 0) and notifies with the HUD reset's exact words.
  const toggleCameraPanel = useCallback(
    (force) => setCameraPanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleCameraMinimise = useCallback(() => setCameraMinimised((s) => !s), []);
  // D621 (Appendix C.5): sit camera layer — one transition path clears
  // the active sit framing atomically first; validate-before-clear (a
  // no-op clears nothing); cleared framing is saved for RETURN while
  // seated, discarded on stand. No direct cCam writes outside here.
  const sitClear = useCallback(() => {
    if (cSitCam === "active") { setCSitHdg(cHdg); setCSitPitch(cPitch); setCSitCam("saved"); }
  }, [cSitCam, cHdg, cPitch]);
  const setCameraMode = useCallback((mode) => { if (mode === cCam) return; sitClear(); setCCam(mode); }, [cCam, sitClear]);
  const cameraNudgeHdg = useCallback((dir) => { sitClear(); setCHdg((h) => h + dir * 15); }, [sitClear]);
  const cameraNudgePitch = useCallback((dir) => {
    const p = Math.max(-70, Math.min(70, cPitch + dir * 10));
    if (p === cPitch) return; sitClear(); setCPitch(p);
  }, [cPitch, sitClear]);
  const cameraReset = useCallback(() => {
    if (!(cCam === "ORBIT" && cHdg === 214 && cPitch === 0)) {
      sitClear(); setCCam("ORBIT"); setCHdg(214); setCPitch(0);
    }
    notify("Camera Reset");
  }, [notify, cCam, cHdg, cPitch, sitClear]);
  const sitCameraToggle = useCallback(() => {
    if (cSitCam === "active") setCSitCam("off");
    else if (cSitCam === "saved") { setCCam("ORBIT"); setCHdg(cSitHdg); setCPitch(cSitPitch); setCSitCam("active"); }
    else { setCSitHdg(cHdg); setCSitPitch(cPitch); setCSitCam("active"); }
  }, [cSitCam, cSitHdg, cSitPitch, cHdg, cPitch]);
  // D271: the VOICE panel actions — all write the mockup's voice state
  // (voiceMode / voicePttHeld), the same state the VoiceChatBar's mode
  // cycle + PTT hold write. Modes are the bar's three: "muted" |
  // "active" (open mic) | "ptt"; picking a mode clears a stale hold.
  // RESET restores the default mic state (MUTED) and notifies with the
  // bar's exact mute words.
  const toggleVoicePanel = useCallback(
    (force) => setVoicePanelOpen((s) => (force !== undefined ? force : !s)),
    []
  );
  const toggleVoiceMinimise = useCallback(() => setVoiceMinimised((s) => !s), []);
  const setVoiceMode = useCallback((mode) => {
    setVoiceModeState(mode);
    setVoicePttHeldState(false);
  }, []);
  const setVoicePttHeld = useCallback((on) => setVoicePttHeldState(on), []);
  const voiceReset = useCallback(() => {
    setVoiceModeState("muted");
    setVoicePttHeldState(false);
    notify("Microphone muted");
  }, [notify]);
  const setTextModeNoFetch = useCallback((on) => {
    setTextModeNoFetchState(on);
    setTextModeStatus(on ? "No asset fetch on — nearby list stays live." : "Assets fetch on.");
  }, []);
  // The pure verb functions speak localIds (1042/1177/1203) — the row id
  // ("lamp") is only a picker key. Resolve it here; held stays a localId.
  const textModeSelectedLocalId = useCallback(() => {
    const o = TEXT_MODE_OBJECTS.find((x) => x.id === textModeSelectedObject);
    return o ? o.localId : null;
  }, [textModeSelectedObject]);
  const textModeTouch = useCallback(() => {
    const r = textModeObjectVerb("touch", textModeHeldObject, textModeSelectedLocalId());
    setTextModeStatus(r.status);
    setTextModeHeldObject(r.held);
  }, [textModeHeldObject, textModeSelectedLocalId]);
  const textModeGrab = useCallback(() => {
    const r = textModeObjectVerb("grab", textModeHeldObject, textModeSelectedLocalId());
    setTextModeStatus(r.status);
    setTextModeHeldObject(r.held);
  }, [textModeHeldObject, textModeSelectedLocalId]);
  const textModeRelease = useCallback(() => {
    const r = textModeObjectVerb("release", textModeHeldObject, textModeSelectedLocalId());
    setTextModeStatus(r.status);
    setTextModeHeldObject(r.held);
  }, [textModeHeldObject, textModeSelectedLocalId]);
  const textModeNudge = useCallback(
    (dx, dy) => {
      const r = textModeObjectVerb("nudge", textModeHeldObject, textModeSelectedLocalId());
      setTextModeStatus(r.status);
      setTextModeHeldObject(r.held);
    },
    [textModeHeldObject, textModeSelectedLocalId]
  );
  const textModeCreateLandmark = useCallback(() => {
    const r = textModeLandmarkVerb("create", textModeLandmarkName, textModeSelectedLandmark, true);
    if (r.created) {
      const n = textModeCreatedCount + 1;
      setTextModeCreated((s) => (s || []).concat([{ id: "created" + n, name: r.created, desc: "" }]));
      setTextModeCreatedCount(n);
      setTextModeLandmarkName("");
      setTextModeSelectedLandmark("created" + n);
    }
    setTextModeStatus(r.status);
  }, [textModeLandmarkName, textModeSelectedLandmark, textModeCreatedCount]);
  const textModeTeleportLandmark = useCallback(() => {
    const all = TEXT_MODE_LANDMARKS.concat(
      textModeCreated.map((c) => ({ id: c.id, name: c.name, desc: c.desc }))
    );
    const lm = all.find((l) => l.id === textModeSelectedLandmark) || null;
    const r = textModeLandmarkVerb("teleport", "", lm ? lm.name : null, true);
    setTextModeStatus(r.status);
  }, [textModeSelectedLandmark, textModeCreated]);
  const textModePlayGesture = useCallback(
    () => setTextModeStatus(textModeUuidVerb("gesture", textModeGestureUuid)),
    [textModeGestureUuid]
  );
  const textModeStartAnim = useCallback(
    () => setTextModeStatus(textModeUuidVerb("animStart", textModeAnimUuid)),
    [textModeAnimUuid]
  );
  const textModeStopAnim = useCallback(
    () => setTextModeStatus(textModeUuidVerb("animStop", textModeAnimUuid)),
    [textModeAnimUuid]
  );
  const textModeStopAllAnims = useCallback(
    () => setTextModeStatus(textModeUuidVerb("animStopAll", textModeAnimUuid)),
    [textModeAnimUuid]
  );

  // Keyboard move for a floater (D105): the panel div is mouse-only
  // otherwise (WCAG 2.1.1), so arrows move 10px, Shift+arrows 1px,
  // clamped to flDrag's move mins (x >= 0, y >= 0) — no upper clamp,
  // same as a pointer drag (D96 design call).
  const flMove = useCallback(
    (id, e) => {
      const step = e.shiftKey ? 1 : 10;
      const d = { ArrowUp: [0, -step], ArrowDown: [0, step], ArrowLeft: [-step, 0], ArrowRight: [step, 0] }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      const r = flR(id);
      setFlRect((st) => ({ ...st, [id]: { x: Math.max(0, r.x + d[0]), y: Math.max(0, r.y + d[1]), w: r.w, h: r.h } }));
      flFocus(id);
    },
    [flR, flFocus]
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
    // D666: a locked control stays present and explains itself.
    if (k === "run" && (rlvaLocks.alwaysRun || rlvaLocks.tempRun)) {
      notify("Run is RLVA locked \u2014 see the RLVa lock audit; emergency clear stays available");
      return;
    }
    if (k === "sit" && rlvaLocks.sitGround) {
      notify("Ground sit is RLVA locked \u2014 see the RLVa lock audit; emergency clear stays available");
      return;
    }
    if (k === "run") setCRun((r) => !r);
    else if (k === "cam") setCameraMode(cCam === "ORBIT" ? "MOUSELOOK" : "ORBIT");
    else setCHeld(k);
  }, [cCam, setCameraMode, rlvaLocks, notify]);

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
    setCDrag(true);
  }, []);
  const sceneMove = useCallback(
    (e) => {
      if (!cDrag) return;
      const dx = e.clientX - lxRef.current,
        dy = e.clientY - lyRef.current;
      lxRef.current = e.clientX;
      lyRef.current = e.clientY;
      setCHdg((h) => h + dx * 0.35);
      setCPitch((p) => Math.max(-70, Math.min(70, p + dy * 0.5)));
    },
    [cDrag]
  );
  const sceneUp = useCallback(() => setCDrag((d) => (d ? false : d)), []);

  // ---- console dock hold-to-edit / radar long-press ----------------------
  const holdStart = useCallback(() => {
    clpRef.current = setTimeout(() => setCEdit(true), 480);
  }, []);
  const holdEnd = useCallback(() => clearTimeout(clpRef.current), []);
  const endEdit = useCallback(() => setCEdit(false), []);
  const togglePad = useCallback(() => setCPad((p) => !p), []);
  const toggleRun = useCallback(() => cHold("run"), [cHold]);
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

  const invProtectedReason = useCallback(() => {
    // D657 (Android PR #609): present-but-disabled with spoken reason;
    // restore wins COF∩Trash; unknown fails closed.
    const items =
      invItems ||
      INVENTORY_SOURCE.map(([name, icon, depth, parent]) => ({ name, parent }));
    const parents = invSelected.map((name) => {
      const it = items.find((x) => x.name === name);
      return it ? it.parent : null;
    });
    if (parents.includes(null))
      return "Unknown item — action blocked until it resolves";
    if (parents.includes("Trash"))
      return "In Trash — restore before use; a resolved link in Trash loses use actions";
    if (parents.includes("Current Outfit"))
      return "Current Outfit is protected — Properties / Take Off stay available";
    return "";
  }, [invSelected, invItems]);

  const invWearSelected = useCallback(() => {
    const prot = invProtectedReason();
    if (invSelected.length > 0 && prot) {
      notify(prot);
      return;
    }
    // D616 capability intersection (Android PR #356): refuse, keep the
    // selection, and say why when a non-wearable item is included.
    const items = invItems || INVENTORY_SOURCE.map(([name, icon, depth, parent, ver, tags]) => ({ name, parent }));
    const wearable = invSelected.length > 0 && invSelected.every((name) => {
      const it = items.find((x) => x.name === name);
      return it && (it.parent === "Clothing" || it.parent === "Body Parts");
    });
    if (invSelected.length > 0 && !wearable) {
      notify("WEAR needs clothing / body parts only — deselect the rest");
      return;
    }
    if (invSelected.length > 0) {
      notify("Equipped " + invSelected.length + " selected item" + (invSelected.length > 1 ? "s" : ""));
    }
    setInvSelected([]);
    setInvSelectMode(false);
  }, [notify, invSelected, invItems, invProtectedReason]);

  // D639 (Android PR #508 intake): SHARE is the single give entry; it
  // opens the recipient picker sheet instead of toast-only copy.
  const invShareSelected = useCallback(() => {
    if (invSelected.length > 0) {
      setInvGiveModal(true);
      setInvMoveModal(false);
    }
  }, [invSelected]);

  const invCloseGiveModal = useCallback(() => {
    // Cancel/Escape keeps the selection — nothing was offered yet.
    setInvGiveModal(false);
  }, []);

  const invGiveTo = useCallback(
    (name) => {
      const count = invSelected.length;
      if (count === 0) {
        setInvGiveModal(false);
        return;
      }
      setInvSelected([]);
      setInvSelectMode(false);
      setInvGiveModal(false);
      setInvGiveQuery("");
      setInvGiveUuid("");
      notify(
        "Offer sent to " + name + " — " + count + " item" + (count > 1 ? "s" : "") +
          " pending; no-copy items leave on accept, a declined offer returns them"
      );
    },
    [notify, invSelected]
  );

  const invGiveByUuid = useCallback(() => {
    const uuid = invGiveUuid.trim();
    if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(uuid)) {
      notify("That UUID is not complete — check it and try again");
      return;
    }
    invGiveTo(uuid);
  }, [notify, invGiveUuid, invGiveTo]);

  const invOpenMoveModal = useCallback(() => {
    const prot = invProtectedReason();
    if (prot) {
      notify(prot);
      return;
    }
    setInvMoveModal(true);
  }, [invProtectedReason, notify]);

  const invCloseMoveModal = useCallback(() => {
    setInvMoveModal(false);
  }, []);

  const invMoveSelected = useCallback(
    (targetFolder) => {
      setInvSelected((sel) => {
        const count = sel.length;
        if (count > 0) {
          setInvItems((items) =>
            items.map((item) =>
              sel.includes(item.name)
                ? { ...item, parent: targetFolder, depth: 2 }
                : item
            )
          );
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
    const prot = invProtectedReason();
    if (prot) {
      notify(prot);
      return;
    }
    setInvSelected((sel) => {
      const count = sel.length;
      if (count > 0) {
        setInvItems((items) =>
          items.map((item) =>
            sel.includes(item.name)
              ? { ...item, parent: "Trash", depth: 2 }
              : item
          )
        );
        notify(
          "Moved " + count + " item" + (count > 1 ? "s" : "") + " to Trash"
        );
      }
      return [];
    });
    setInvSelectMode(false);
  }, [notify, invProtectedReason]);

  const toggleOfflineGrid = useCallback(() => {
    setOfflineRunning((r) => {
      const next = !r;
      notify(
        next
          ? "Local OpenSim Grid STARTED (127.0.0.1:9000)"
          : "Local OpenSim Grid SHUTDOWN"
      );
      return next;
    });
  }, [notify]);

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

  // D259 (P4): the Local Asset Upload Studio actions — Android's
  // AssetUploadScreen state machine. openUploadStudio is the single
  // entry point (the centre ADD button and each asset row's UPLOAD TO
  // SL); the prefill picks the first sample of the kind so the
  // decision tree (detectKind) runs live on a real sample — a
  // prefilled .dae opens at COLLADA_LOADED_PENDING_CONVERSION, a
  // .glb at DIRECT_GLTF_READY, other kinds at NO_FILE with their
  // inspection card ready. Conversion (600 ms) and upload (900 ms)
  // run on the one timer each; the grid-off check at upload
  // completion reads offlineRunningRef, the same ref the chat send
  // path uses. The capability pill maps the local grid onto Android's
  // hasUploadCap: the grid either runs (cap on) or it doesn't, so the
  // middle branch — connected without NewFileAgentInventory — has no
  // mockup counterpart.
  const openUploadStudio = useCallback((prefill) => {
    const kind = (prefill && prefill.kind) || "MESH";
    const file = (prefill && prefill.file) || null;
    const sample = UPLOAD_SAMPLES.find((x) => x.file === file) || null;
    let stage = "NO_FILE";
    if (sample && sample.collada)
      stage = "COLLADA_LOADED_PENDING_CONVERSION";
    else if (sample && sample.kind === "MESH" && !sample.broken)
      stage = "DIRECT_GLTF_READY";
    if (uploadTRef.current) {
      clearTimeout(uploadTRef.current);
      uploadTRef.current = null;
    }
    setUploadKindState(kind);
    setUploadFile(file);
    setUploadStage(stage);
    setUploadNameState(
      (prefill && prefill.name) ||
        (sample ? sample.file.replace(/\.[^.]+$/, "") : "")
    );
    setUploadDescState(UPLOAD_DEFAULT_DESC);
    setUploadPermModify(true);
    setUploadPermCopy(true);
    setUploadPermTransfer(true);
    setUploadConvertYUp(true);
    setUploadConvertUnitScale(true);
    setUploadUploading(false);
    setUploadError(null);
    setUploadParseError(null);
    setUploadNotice(null);
    setUploadShowGltfJson(false);
    setUploadStudioOpen(true);
  }, []);
  const closeUploadStudio = useCallback(() => {
    if (uploadTRef.current) {
      clearTimeout(uploadTRef.current);
      uploadTRef.current = null;
    }
    setUploadStudioOpen(false);
  }, []);
  const setUploadKind = useCallback((kind) => {
    if (uploadTRef.current) {
      clearTimeout(uploadTRef.current);
      uploadTRef.current = null;
    }
    setUploadKindState(kind);
    setUploadFile(null);
    setUploadStage("NO_FILE");
    setUploadError(null);
    setUploadParseError(null);
    setUploadNotice(null);
    setUploadUploading(false);
  }, []);
  const pickUploadFile = useCallback(
    (file) => {
      const sample = UPLOAD_SAMPLES.find((x) => x.file === file) || null;
      if (uploadTRef.current) {
        clearTimeout(uploadTRef.current);
        uploadTRef.current = null;
      }
      setUploadFile(file);
      setUploadError(null);
      setUploadParseError(null);
      setUploadNotice(null);
      setUploadShowGltfJson(false);
      setUploadUploading(false);
      const kind = uploadDetectKind(
        file,
        sample ? sample.magic : "",
        uploadKind
      );
      setUploadKindState(kind);
      setUploadNameState(
        file.replace(/\.[^.]+$/, "").slice(0, UPLOAD_MAX_NAME)
      );
      if (!sample) {
        setUploadStage("NO_FILE");
        return;
      }
      if (sample.broken) {
        // Mirror vanilla: a broken .dae fails through the same
        // CONVERTING stage on the timer, not straight to Error.
        setUploadStage("CONVERTING_COLLADA_TO_GLTF");
        uploadTRef.current = setTimeout(() => {
          uploadTRef.current = null;
          setUploadStage("CONVERSION_FAILED");
          setUploadParseError("Collada (.dae) → glTF 2.0 conversion failed.");
        }, 600);
        return;
      }
      if (sample.collada) {
        setUploadStage("CONVERTING_COLLADA_TO_GLTF");
        uploadTRef.current = setTimeout(() => {
          uploadTRef.current = null;
          setUploadStage("GLTF_READY");
          setUploadNotice(
            "Converted Collada (.dae) → glTF 2.0 (.glb, " +
              uploadFormatByteSize(sample.mesh.glbBytes) +
              ") in " +
              sample.mesh.conversionMs +
              " ms."
          );
        }, 600);
        return;
      }
      if (sample.kind === "MESH") {
        setUploadStage("DIRECT_GLTF_READY");
        setUploadNotice(
          "Validated glTF 2.0 mesh (" + sample.mesh.tris + " triangles)."
        );
        return;
      }
      setUploadStage("NO_FILE");
    },
    [uploadKind]
  );
  const runUploadConversion = useCallback(() => {
    const sample = UPLOAD_SAMPLES.find((x) => x.file === uploadFile) || null;
    if (!sample || !sample.collada) return;
    if (
      uploadStage !== "COLLADA_LOADED_PENDING_CONVERSION" &&
      uploadStage !== "CONVERSION_FAILED" &&
      uploadStage !== "GLTF_READY"
    )
      return;
    if (uploadTRef.current) {
      clearTimeout(uploadTRef.current);
      uploadTRef.current = null;
    }
    setUploadParseError(null);
    setUploadStage("CONVERTING_COLLADA_TO_GLTF");
    uploadTRef.current = setTimeout(() => {
      uploadTRef.current = null;
      if (sample.broken) {
        setUploadStage("CONVERSION_FAILED");
        setUploadParseError("Collada (.dae) → glTF 2.0 conversion failed.");
      } else {
        setUploadStage("GLTF_READY");
        setUploadNotice(
          "Converted Collada (.dae) → glTF 2.0 (.glb, " +
            uploadFormatByteSize(sample.mesh.glbBytes) +
            ") in " +
            sample.mesh.conversionMs +
            " ms."
        );
      }
    }, 600);
  }, [uploadFile, uploadStage]);
  const toggleUploadConvertOpt = useCallback(
    (which) => {
      const sample =
        UPLOAD_SAMPLES.find((x) => x.file === uploadFile) || null;
      if (which === "yUp") setUploadConvertYUp((v) => !v);
      else setUploadConvertUnitScale((v) => !v);
      if (sample && sample.collada) {
        if (uploadTRef.current) {
          clearTimeout(uploadTRef.current);
          uploadTRef.current = null;
        }
        setUploadStage("COLLADA_LOADED_PENDING_CONVERSION");
        setUploadNotice(
          "Conversion options updated — tap Convert .dae → glTF 2.0 before uploading."
        );
      }
    },
    [uploadFile]
  );
  const toggleUploadPerm = useCallback(
    (which) => {
      if (which === "modify") {
        setUploadPermModify(!uploadPermModify);
        return;
      }
      if (which === "copy") {
        const next = !uploadPermCopy;
        setUploadPermCopy(next);
        if (!next && !uploadPermTransfer) setUploadPermTransfer(true);
        return;
      }
      const next = !uploadPermTransfer;
      setUploadPermTransfer(next);
      if (!next && !uploadPermCopy) setUploadPermCopy(true);
    },
    [uploadPermModify, uploadPermCopy, uploadPermTransfer]
  );
  const toggleUploadGltfJson = useCallback(() => {
    setUploadShowGltfJson((v) => !v);
  }, []);
  const saveUploadGlb = useCallback(() => {
    const sample = UPLOAD_SAMPLES.find((x) => x.file === uploadFile) || null;
    if (!sample || !sample.mesh || !sample.mesh.glbBytes) return;
    if (
      uploadStage !== "GLTF_READY" &&
      uploadStage !== "DIRECT_GLTF_READY"
    )
      return;
    setUploadNotice(
      "Saved converted glTF 2.0 binary (" +
        uploadFormatByteSize(sample.mesh.glbBytes) +
        ")."
    );
  }, [uploadFile, uploadStage]);
  const submitUpload = useCallback(() => {
    const sample = UPLOAD_SAMPLES.find((x) => x.file === uploadFile) || null;
    if (!uploadIsReady(uploadKind, uploadStage, sample)) return;
    if (uploadUploading) return;
    if (!offlineRunningRef.current) return;
    if (uploadTRef.current) {
      clearTimeout(uploadTRef.current);
      uploadTRef.current = null;
    }
    setUploadUploading(true);
    setUploadError(null);
    setUploadNotice(null);
    uploadTRef.current = setTimeout(() => {
      uploadTRef.current = null;
      setUploadUploading(false);
      if (!offlineRunningRef.current) {
        setUploadError(
          "Asset upload failed — the local grid stopped during upload."
        );
        return;
      }
      const kind =
        UPLOAD_KINDS.find((k) => k.key === uploadKind) || UPLOAD_KINDS[0];
      const uuid =
        "u" +
        Math.random().toString(16).substr(2, 8) +
        "-4000-8000-100000000000";
      const name = uploadName || (sample ? sample.file : "Untitled");
      setUploadReceipts((prev) =>
        [
          {
            name,
            kind: uploadKind,
            convertedFromCollada: !!(sample && sample.collada),
            uuid,
          },
          ...prev,
        ].slice(0, UPLOAD_MAX_RECEIPTS)
      );
      setLocalAssets((prev) => [
        {
          id: "ast-" + Date.now(),
          name,
          type: kind.shortLabel,
          size: uploadFormatByteSize(sample ? sample.size : 0),
          uuid,
        },
        ...prev,
      ]);
      setUploadNotice('Uploaded "' + name + '" to ' + kind.folderLabel + ".");
    }, 900);
  }, [uploadFile, uploadKind, uploadStage, uploadUploading, uploadName]);
  const copyUploadUuid = useCallback((uuid) => {
    setUploadNotice("Copied UUID " + uuid + " to clipboard.");
  }, []);
  const setUploadName = useCallback((v) => {
    setUploadNameState(String(v || "").slice(0, UPLOAD_MAX_NAME));
  }, []);
  const setUploadDesc = useCallback((v) => {
    setUploadDescState(String(v || "").slice(0, UPLOAD_MAX_DESC));
  }, []);

  const addLocalAsset = useCallback(() => {
    const kind = uploadKindForType(assetType);
    openUploadStudio({
      kind,
      file: uploadFirstSampleForKind(kind),
      name: assetName || "",
    });
    setAssetName("");
  }, [assetName, assetType, openUploadStudio]);

  const clearOfflineCache = useCallback(() => {
    setOfflineCacheSize(256);
    notify("Offline Asset & Region Cache Cleared.");
  }, [notify]);

  const clearConsoleLogs = useCallback(() => {
    setConsoleLogs([]);
    notify("Grid Console Logs Cleared.");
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

  // ---- confirmed L$ payment (D252, P5) -------------------------------------
  // Android LindenPaymentModal.kt at f1b4c402: two steps, ENTRY then
  // CONFIRM; MoneyTransferRequest is never sent on a single tap. The
  // object flow simulates the PayPriceReply fetch (600ms, like the
  // vanilla twin), resolved per object (D289: payFetchOutcome — the
  // lamp loads, the door reports not-payable, the chair's first fetch
  // fails and its retry loads); the failed / not-payable branches are
  // now exercised, not code-only.
  const openPayment = useCallback((target, preset) => {
    if (payFetchRef.current) clearTimeout(payFetchRef.current);
    const resolved = target || PAY_TARGETS.object;
    const isObject = resolved.kind === "object";
    setDialog(null);
    setPayTarget(resolved);
    setPayStep("entry");
    setPayPreset(typeof preset === "number" ? preset : null);
    setPayCustom("");
    setPayNote("");
    setPayError(null);
    if (isObject) {
      setPayPriceState("loading");
      payFetchRef.current = setTimeout(() => {
        const outcome = payFetchOutcome(resolved, payFailedOnceRef.current);
        if (outcome === "failed") payFailedOnceRef.current[resolved.name] = true;
        setPayPriceState(outcome);
        if (outcome === "ready" && typeof preset !== "number")
          setPayCustom(paySuggestedCustom(resolved));
      }, 600);
    } else {
      setPayPriceState("ready");
    }
  }, []);

  const closePayment = useCallback(() => {
    if (payFetchRef.current) clearTimeout(payFetchRef.current);
    setPayTarget(null);
    setPayError(null);
  }, []);

  // D274 (D252 piece 2b): the Balance & Payments dialog — Android
  // BalanceAndPaymentsDialog, opened by the top-bar L$ pill.
  const openBalanceDialog = useCallback(() => {
    setShowBalanceDialog(true);
  }, []);

  const closeBalanceDialog = useCallback(() => {
    setShowBalanceDialog(false);
  }, []);

  // D252 (P5): preset and custom are mutually exclusive, like the
  // vanilla twin — picking a chip clears the custom input, and typing
  // a custom amount clears the preset. The raw setters would leave a
  // stale "450" suggested custom behind a chip pick, so the modal
  // only ever sees these semantic ones.
  const setPayPreset = useCallback((amt) => {
    setPayPresetState(amt);
    setPayCustomState("");
    setPayError(null);
  }, []);

  const setPayCustom = useCallback((v) => {
    setPayCustomState(v);
    if (v) setPayPresetState(null);
    setPayError(null);
  }, []);

  const reviewPayment = useCallback(() => {
    if (!payTarget) return;
    const ev = payEvaluate(
      payTarget,
      payPreset,
      payCustom,
      lindenBalance,
      null
    );
    if (!ev.valid) return;
    setPayStep("confirm");
  }, [payTarget, payPreset, payCustom, lindenBalance]);

  const backToPayEntry = useCallback(() => {
    setPayStep("entry");
  }, []);

  const confirmPayment = useCallback(() => {
    if (!payTarget || payStep !== "confirm") return;
    const ev = payEvaluate(
      payTarget,
      payPreset,
      payCustom,
      lindenBalance,
      null
    );
    if (!ev.valid) return;
    // D274 (D252 piece 2b): a confirmed payment joins the session
    // PaymentNotice log the Balance & Payments dialog reads — status
    // CONFIRMED (the money moved), balance-after the new balance,
    // the resident note as the detail, HH:mm:ss session time.
    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, "0");
    const time =
      pad2(now.getHours()) +
      ":" +
      pad2(now.getMinutes()) +
      ":" +
      pad2(now.getSeconds());
    const newBalance = lindenBalance - ev.amount;
    const name = payTarget.name;
    setLindenBalance(newBalance);
    setPaymentNotices((prev) => [
      ...prev,
      {
        id: "n-" + Date.now(),
        time,
        status: "CONFIRMED",
        direction: "OUTGOING",
        amount: ev.amount,
        targetName: name,
        isResident: payTarget.kind === "resident",
        ownerName:
          payTarget.kind === "object" ? payTarget.owner || "" : "",
        balanceAfter: newBalance,
        detail: (payNote || "").trim(),
      },
    ]);
    setPayTarget(null);
    setPayError(null);
    notify("Sent L$ " + ev.amount + " to " + name);
  }, [payTarget, payStep, payPreset, payCustom, lindenBalance, payNote, notify]);

  const retryPayPrice = useCallback(() => {
    if (!payTarget || payTarget.kind !== "object") return;
    const resolved = payTarget;
    setPayPriceState("loading");
    setPayError(null);
    if (payFetchRef.current) clearTimeout(payFetchRef.current);
    payFetchRef.current = setTimeout(() => {
      // D289: the retry re-runs the same per-object fetch — the chair is
      // marked failed-once by its first fetch, so it loads here.
      setPayPriceState(payFetchOutcome(resolved, payFailedOnceRef.current));
      setPayCustom(paySuggestedCustom(resolved));
    }, 600);
  }, [payTarget]);

  // ---- app self-update (D253, M4, item 8) ----------------------------------
  // Android UpdateController + UpdateGate at 93fcd098, simulated: the
  // mockup has no GitHub fetch, so the manual check resolves after
  // ~900ms against the sample release — offline grid -> Failed with
  // Android's exact message, otherwise -> Available (manual ignores
  // the skip list). The auto-check (once per launch, 6h throttle,
  // silent on failure) is Android behaviour only — the mockup never
  // pops on its own. Downloading ticks ~7% per 100ms and lands on
  // the install-permission detour at 100%.
  const checkUpdatesManual = useCallback(() => {
    if (updateState === "checking" || updateState === "downloading") return;
    if (updateCheckRef.current) clearTimeout(updateCheckRef.current);
    // Offline mode is loginMode, not loginGrid: GRIDS has no offline
    // entry, and the check is a network call — offline mode is the
    // mockup's honest offline.
    const offline = (loginMode || "grid") === "offline";
    setUpdateState("checking");
    setUpdateOpen(false);
    setUpdateRelease(null);
    setUpdateError(null);
    updateCheckRef.current = setTimeout(() => {
      if (offline) {
        setUpdateState("failed");
        setUpdateOpen(true);
        setUpdateError(UPDATE_CHECK_FAILURE);
        return;
      }
      if (updateIsAvailable(UPDATE_SAMPLE_RELEASE, viewerVersion, null)) {
        setUpdateState("available");
        setUpdateOpen(true);
        setUpdateRelease(UPDATE_SAMPLE_RELEASE);
        setUpdateProgress(0);
      } else {
        setUpdateState("uptodate");
        setUpdateOpen(false);
        setUpdateRelease(null);
      }
    }, 900);
  }, [updateState, loginMode, viewerVersion]);

  const updateDownload = useCallback(() => {
    if (updateState !== "available" || !updateRelease) return;
    if (updateDlRef.current) clearInterval(updateDlRef.current);
    setUpdateState("downloading");
    setUpdateProgress(0);
    let pct = 0;
    updateDlRef.current = setInterval(() => {
      pct = Math.min(100, pct + 7);
      setUpdateProgress(pct);
      if (pct >= 100) {
        clearInterval(updateDlRef.current);
        setUpdateState("permission");
      }
    }, 100);
  }, [updateState, updateRelease]);

  const updateSkip = useCallback(() => {
    if (!updateRelease) return;
    const tag = updateRelease.tag;
    setUpdateOpen(false);
    setUpdateState("idle");
    setUpdateRelease(null);
    setUpdateSkippedTag(tag);
    notify("Skipped " + tag + " — it won't pop up again");
  }, [updateRelease, notify]);

  // D253: dismiss is refused while downloading — Android's download
  // dialog is not dismissible in flight. The portal's Escape and the
  // CLOSE span both funnel through here.
  const closeUpdate = useCallback(() => {
    if (updateState === "downloading") return;
    if (updateCheckRef.current) clearTimeout(updateCheckRef.current);
    if (updateDlRef.current) clearInterval(updateDlRef.current);
    setUpdateOpen(false);
    setUpdateState("idle");
    setUpdateRelease(null);
    setUpdateError(null);
  }, [updateState]);

  const updateRetry = useCallback(() => {
    checkUpdatesManual();
  }, [checkUpdatesManual]);

  const updateOpenSettings = useCallback(() => {
    notify(
      "Opening system settings — turn on “Allow from this source” for Linkpoint"
    );
  }, [notify]);

  // D253: the install hand-off — the mockup simulates it by closing
  // the modal and bumping the displayed version, so the next manual
  // check honestly reports up to date. The real installer hand-off
  // (PackageInstaller, "your settings are kept") is outside the mockup.
  const updateInstall = useCallback(() => {
    if (updateState !== "permission" || !updateRelease) return;
    const tag = updateRelease.tag;
    setUpdateOpen(false);
    setUpdateState("idle");
    setUpdateRelease(null);
    setViewerVersion(String(tag).replace(/^v/, ""));
    notify("Installing Linkpoint " + tag + " — your settings are kept");
  }, [updateState, updateRelease, notify]);

  // D254 (M5 piece 1): the manual bug-report flow — Android's
  // DiagnosticsAndBugReportsContent "Report a Bug" panel, on the C3
  // email transport. openBugReport is the single entry point (Help
  // menu, Settings ABOUT card, Diagnostics button); sendBugReportEmail
  // only flips to the composed-email view — the mailto: anchor in
  // that view is what actually opens the user's mail app. The D252
  // rule applies to the gate, not the button: SEND VIA EMAIL is
  // data-primary (sending mail is not destructive), and it stays
  // disabled until the report has words (bugReportCanSend).
  const openBugReport = useCallback(() => {
    setBugSent(false);
    setBugOpen(true);
  }, []);
  const closeBugReport = useCallback(() => {
    setBugOpen(false);
    setBugSent(false);
    setBugTitle("");
    setBugNotes("");
    setBugScene(true);
    setBugSnap(true);
  }, []);
  const sendBugReportEmail = useCallback(() => {
    if (!bugReportCanSend(bugTitle, bugNotes)) return;
    setBugSent(true);
    notify("Report ready — opening your email app to " + BUG_REPORT_EMAIL);
  }, [bugTitle, bugNotes, notify]);

  // D255 (M5 piece 2): the captured-reports store + Automatic Bug
  // Reporting settings. The modal's SAVE SNAPSHOT is Android's
  // manual-panel submit — it captures the composed report into the
  // list (it does not send mail) under Android's enable rule, then
  // closes and clears the fields like Android's post-capture clear.
  // The upload is simulated — the mockup has no endpoint to POST
  // to — so a pending/failed report flips to SENT after a 1.2 s
  // beat and the summary line records it; nothing here claims a real
  // network send. Downloads export and the share sheet are the same
  // kind of simulation: the toast names the file Android would
  // write.
  const saveBugSnapshot = useCallback(() => {
    if (!bugCanSaveSnapshot(bugTitle, bugScene, bugSnap)) return;
    const rep = bugCaptureFromCompose(
      bugTitle,
      bugNotes,
      bugScene,
      bugSnap,
      Date.now()
    );
    setBugReports((prev) => [rep, ...prev].slice(0, BUG_MAX_STORED_REPORTS));
    setBugOpen(false);
    setBugSent(false);
    setBugTitle("");
    setBugNotes("");
    setBugScene(true);
    setBugSnap(true);
    notify(
      "Bug report saved with full diagnostics (" +
        rep.sceneObjectCount.toLocaleString("en-US") +
        " scene objs" +
        (rep.hasSnapshot ? " + snapshot" : "") +
        ")."
    );
  }, [bugTitle, bugNotes, bugScene, bugSnap, notify]);
  const testBugCapture = useCallback(() => {
    const now = Date.now();
    const rep = {
      id: "bug-" + String(now),
      fingerprint: (now % 0xffffffff).toString(16).padStart(8, "0"),
      title: "Diagnostic test bug report",
      message:
        "Triggered manually from Diagnostics to verify automatic bug capture and sanitization.",
      severity: "non_fatal",
      status: "pending",
      occurrenceCount: 1,
      timestampMs: now,
      sceneObjectCount: 0,
      sceneDrawnCount: 0,
      hasScene: false,
      hasSnapshot: false,
      snapshotWidthPx: 0,
      snapshotHeightPx: 0,
      lastUploadError: null,
      userNotes: "",
      deviceModel: "Pixel 8",
      androidVersion: "15",
      abi: "arm64-v8a",
      regionName: "Da Boom",
      layoutPack: "terminal",
      paletteName: "ink",
      materialCount: 0,
      stackTrace: "",
      sceneReport: "",
      breadcrumbs: [],
    };
    setBugReports((prev) => [rep, ...prev].slice(0, BUG_MAX_STORED_REPORTS));
    notify("Captured sanitized test bug report.");
  }, [notify]);
  const saveBugEndpoint = useCallback(() => {
    const draft = String(bugEndpointDraft || "");
    if (draft.trim() !== "" && !bugIsValidEndpoint(draft)) return;
    setBugEndpoint(draft.trim());
    notify(
      draft.trim() === ""
        ? "Upload endpoint cleared."
        : "Saved bug reporting endpoint."
    );
  }, [bugEndpointDraft, notify]);
  const sendBugPending = useCallback(() => {
    const n = bugReports.filter(
      (r) => r.status === "pending" || r.status === "failed"
    ).length;
    if (bugUploading || !bugIsValidEndpoint(bugEndpoint) || n === 0) return;
    setBugUploading(true);
    notify("Sending " + n + " pending report(s) to reporting endpoint...");
    bugUpRef.current = setTimeout(() => {
      setBugReports((prev) =>
        prev.map((r) =>
          r.status === "pending" || r.status === "failed"
            ? { ...r, status: "sent", lastUploadError: null }
            : r
        )
      );
      setBugUploading(false);
      setBugLastUpload("Sent " + n + " report(s) to the reporting endpoint.");
    }, 1200);
  }, [bugReports, bugUploading, bugEndpoint, notify]);
  const uploadBugReport = useCallback(
    (id) => {
      const rep = bugReports.find((r) => r.id === id);
      if (!rep || rep.status === "sent" || !bugIsValidEndpoint(bugEndpoint))
        return;
      setBugReports((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: "sent", lastUploadError: null } : r
        )
      );
      setBugLastUpload(
        "Sent report " + rep.fingerprint + " to the reporting endpoint."
      );
      notify("Sent report " + rep.fingerprint + " to the reporting endpoint.");
    },
    [bugReports, bugEndpoint, notify]
  );
  const saveBugReport = useCallback(
    (id) => {
      const rep = bugReports.find((r) => r.id === id);
      if (!rep) return;
      const label =
        "Saved to Downloads/Linkpoint/linkpoint-bug-" +
        rep.fingerprint +
        ".md";
      setBugLastExport(label);
      notify(label);
    },
    [bugReports, notify]
  );
  const saveAllBugReports = useCallback(() => {
    if (bugReports.length === 0) return;
    const label =
      "Saved " + bugReports.length + " report(s) to Downloads/Linkpoint";
    setBugLastExport(label);
    notify(label);
  }, [bugReports, notify]);
  const copyBugReport = useCallback(
    (id) => {
      const rep = bugReports.find((r) => r.id === id);
      if (!rep) return;
      notify("Copied report " + rep.fingerprint + " to clipboard.");
    },
    [bugReports, notify]
  );
  const shareBugReport = useCallback(
    (id) => {
      const rep = bugReports.find((r) => r.id === id);
      if (!rep) return;
      notify("Sharing report " + rep.fingerprint + "…");
    },
    [bugReports, notify]
  );
  const deleteBugReport = useCallback(
    (id) => {
      const rep = bugReports.find((r) => r.id === id);
      if (!rep) return;
      setBugReports((prev) => prev.filter((r) => r.id !== id));
      notify("Deleted report " + rep.fingerprint + ".");
    },
    [bugReports, notify]
  );
  const clearBugReports = useCallback(() => {
    if (bugReports.length === 0) return;
    setBugReports([]);
    setBugSeverityFilter(null);
    setBugExpandedId(null);
    notify("Cleared all captured reports.");
  }, [bugReports, notify]);

  // D256 (M5 piece 3): CrashDetectedDialog + PostCrashLoginBanner —
  // Android BugReportUi.kt's CrashDetectedDialog + PostCrashLoginBanner
  // with AutoBugReporter dismiss/reopen semantics. The transport is
  // EMAIL (C3), so "Send bug report" composes the mailto exactly like
  // D254 and never opens a GitHub issue; the GitHub truncation notice
  // does not apply (no URL-length trim on the mailto path). Dismiss
  // (Not now / close / Escape) flips a pending report to DISMISSED,
  // per dismissCrashPrompt — the report stays in the Captured Reports
  // list; reopenCrashPrompt flips it back to pending and reopens the
  // dialog. Share / Copy / Upload save the notes into the report
  // first, like Android; plain dismiss does not. The save is the
  // Downloads simulation (same label as saveBugReport) and changes no
  // status. The sent view's OPEN IN EMAIL APP is the send: it marks
  // the report SENT and dismisses the prompt; DONE only closes (the
  // mail app may never have opened).
  const dismissCrashPrompt = useCallback(() => {
    if (!pendingCrash) return;
    const id = pendingCrash.id;
    setBugReports((prev) =>
      prev.map((r) =>
        r.id === id && r.status === "pending"
          ? { ...r, status: "dismissed" }
          : r
      )
    );
  }, [pendingCrash]);
  const openCrashDialog = useCallback(() => {
    if (!pendingCrash) return;
    setCrashOpen(true);
    setCrashSent(false);
    setCrashNotes("");
    setCrashShowTrace(false);
    setCrashSaveNotice(null);
    setCrashPromptShown(true);
  }, [pendingCrash]);
  const openCrashDialogSent = useCallback(() => {
    if (!pendingCrash) return;
    setCrashOpen(true);
    setCrashSent(true);
    setCrashNotes("");
    setCrashShowTrace(false);
    setCrashSaveNotice(null);
    setCrashPromptShown(true);
  }, [pendingCrash]);
  const closeCrashDialog = useCallback(() => {
    dismissCrashPrompt();
    setCrashOpen(false);
    setCrashSent(false);
    setCrashNotes("");
    setCrashShowTrace(false);
    setCrashSaveNotice(null);
  }, [dismissCrashPrompt]);
  // D256: the sent view's DONE only closes — the mail app may never
  // have opened, so the report stays pending (the banner keeps
  // showing it). The vanilla donePick twin.
  const closeCrashDialogNoDismiss = useCallback(() => {
    setCrashOpen(false);
    setCrashSent(false);
    setCrashNotes("");
    setCrashShowTrace(false);
    setCrashSaveNotice(null);
  }, []);
  const reopenCrashPrompt = useCallback(
    (id) => {
      const rep = bugReports.find((r) => r.id === id);
      if (!rep || (rep.severity !== "fatal_crash" && rep.severity !== "native_anr"))
        return;
      setBugReports((prev) =>
        prev.map((r) =>
          r.id === id && r.status === "dismissed"
            ? { ...r, status: "pending" }
            : r
        )
      );
      setCrashOpen(true);
      setCrashSent(false);
      setCrashNotes("");
      setCrashShowTrace(false);
      setCrashSaveNotice(null);
      setCrashPromptShown(true);
    },
    [bugReports]
  );
  const saveCrashNotes = useCallback(() => {
    if (!pendingCrash) return;
    const notes = String(crashNotes || "").trim();
    if (!notes) return;
    const id = pendingCrash.id;
    const capped = notes.slice(0, BUG_CRASH_NOTES_MAX);
    setBugReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, userNotes: capped } : r))
    );
  }, [pendingCrash, crashNotes]);
  const sendCrashReport = useCallback(() => {
    if (!pendingCrash) return;
    setCrashSent(true);
  }, [pendingCrash]);
  const sendCrashEmail = useCallback(() => {
    if (!pendingCrash) return;
    saveCrashNotes();
    const id = pendingCrash.id;
    setBugReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "sent" } : r))
    );
    setCrashOpen(false);
    setCrashSent(false);
    setCrashNotes("");
    setCrashShowTrace(false);
    setCrashSaveNotice(null);
    notify("Bug report opened in your email app.");
  }, [pendingCrash, saveCrashNotes, notify]);
  const saveCrashReport = useCallback(() => {
    if (!pendingCrash) return;
    const label =
      "Saved to Downloads/Linkpoint/linkpoint-bug-" +
      pendingCrash.fingerprint +
      ".md";
    setCrashSaveNotice(label);
    notify(label);
  }, [pendingCrash, notify]);
  const shareCrashReport = useCallback(() => {
    if (!pendingCrash) return;
    saveCrashNotes();
    dismissCrashPrompt();
    setCrashOpen(false);
    setCrashSent(false);
    setCrashNotes("");
    setCrashShowTrace(false);
    setCrashSaveNotice(null);
    notify("Sharing report " + pendingCrash.fingerprint + "…");
  }, [pendingCrash, saveCrashNotes, dismissCrashPrompt, notify]);
  const uploadCrashReport = useCallback(() => {
    if (!pendingCrash || !bugIsValidEndpoint(bugEndpoint)) return;
    saveCrashNotes();
    const id = pendingCrash.id;
    setBugReports((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: "sent", lastUploadError: null } : r
      )
    );
    setBugLastUpload(
      "Sent report " + pendingCrash.fingerprint + " to the reporting endpoint."
    );
    setCrashOpen(false);
    setCrashSent(false);
    setCrashNotes("");
    setCrashShowTrace(false);
    setCrashSaveNotice(null);
    notify(
      "Sent report " + pendingCrash.fingerprint + " to the reporting endpoint."
    );
  }, [pendingCrash, bugEndpoint, saveCrashNotes, notify]);
  const copyCrashReport = useCallback(() => {
    if (!pendingCrash) return;
    saveCrashNotes();
    dismissCrashPrompt();
    setCrashOpen(false);
    setCrashSent(false);
    setCrashNotes("");
    setCrashShowTrace(false);
    setCrashSaveNotice(null);
    notify("Copied report " + pendingCrash.fingerprint + " to clipboard.");
  }, [pendingCrash, saveCrashNotes, dismissCrashPrompt, notify]);

  // D253: clear the update timers if the app unmounts mid-check or
  // mid-download, so a late tick cannot reopen the modal. D255: the
  // bug-upload timer joins them, so a late tick cannot flip a report
  // after unmount.
  useEffect(
    () => () => {
      if (updateCheckRef.current) clearTimeout(updateCheckRef.current);
      if (updateDlRef.current) clearInterval(updateDlRef.current);
      if (bugUpRef.current) clearTimeout(bugUpRef.current);
    },
    []
  );

  const screenPick = useCallback(
    (id) => {
      if (id !== "Inventory") {
        setInvSelectMode(false);
        setInvSelected([]);
        setInvMoveModal(false);
      }
      if (navMode() === "floaters" && FLOATERS.some((f) => f.id === id)) {
        flFocus(id);
        setDialog(null);
        return;
      }
      setScreen(id);
      setDialog(null);
      // D276 (B1 piece 2): a stale ⋯ menu never survives navigation.
      setMsgMenu(null);
    },
    [navMode, flFocus]
  );

  const getEventBus = useCallback(() => eventBusRef.current, []);

  const dispatchIntent = useCallback(
    (type, payload = {}) => {
      const bus = eventBusRef.current;
      const intentEvent = bus.dispatch({ type, payload });

      if (type === "DIALOG_ACTION" || type === "DIALOG_BUTTON_CLICK") {
        setDialog(null);
        const buttonLabel = payload.label || payload.actionId || "";
        const dlgTitle = payload.title || "";
        if (dlgTitle && buttonLabel) {
          notify(
            dlgTitle.split(" ").slice(0, 4).join(" ") + " — " + buttonLabel
          );
        } else if (buttonLabel) {
          notify(buttonLabel);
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
    [flToggle, flToggleShade, flClose, notify, screenPick]
  );

  // D237 (F1 piece 3a): the flip screen stack — every screen change
  // pushes, a Back pop sets poppingRef so the pop itself is not
  // re-pushed. The first observed screen is the home, not a push.
  const screenStackRef = useRef([]);
  const prevScreenRef = useRef(screen);
  const poppingRef = useRef(false);
  useEffect(() => {
    const prev = prevScreenRef.current;
    prevScreenRef.current = screen;
    if (poppingRef.current) {
      poppingRef.current = false;
      return;
    }
    if (prev === screen) return;
    const stack = screenStackRef.current;
    if (stack[stack.length - 1] !== prev) {
      screenStackRef.current = [...stack.slice(-19), prev];
    }
  }, [screen]);

  // D256 (M5 piece 3): the crash dialog opens the first time Login is
  // shown with a pending crash (Android auto-displays it at startup).
  // The crashPromptShown flag stops it re-firing; the open-modal guard
  // keeps it from stacking over another sheet.
  useEffect(() => {
    if (screen !== "Login") return;
    if (crashPromptShown || crashOpen) return;
    if (bugOpen || updateOpen || payTarget || dialog) return;
    if (!pendingCrash) return;
    setCrashOpen(true);
    setCrashPromptShown(true);
  }, [screen, crashPromptShown, crashOpen, bugOpen, updateOpen, payTarget, dialog, pendingCrash]);

  // D237 (F1 piece 3a): Back (RSK), §4.6 rules 1/3/4 — an open overlay
  // closes first, otherwise walk the session stack, bottoming out at
  // Chat (empty stack = no-op in the mockup; handset exit lives outside
  // the app). D239 adds the text-entry cancel (§4.6 soft-key bar) and
  // rule 2 (sub-view back): Objects INSPECT returns to NEARBY via the
  // SUBVIEW_PARENT map — the D237 note's "no drill-down stack state"
  // was wrong; the drill-down is the subView state itself, and INSPECT
  // is its only drill-down value.
  const goBack = useCallback(() => {
    // D252 (P5): the payment modal is the topmost overlay — RSK cancels
    // it on either step, unless a text edit is in flight (then RSK
    // cancels the edit, the textEntry branch below).
    if (payTarget) {
      if (!textEntry) {
        closePayment();
        return;
      }
    }
    // D253 (M4): the update modal is the topmost overlay too — RSK
    // cancels it on any dismissible step. closeUpdate refuses while
    // downloading, so RSK in flight is a no-op rather than falling
    // through to the dialog below.
    if (updateOpen) {
      if (!textEntry) {
        closeUpdate();
        return;
      }
    }
    // D256 (M5 piece 3): the crash dialog is the topmost overlay too
    // — RSK dismisses it on either step, unless a text edit is in
    // flight (then RSK cancels the edit, the textEntry branch below).
    if (crashOpen) {
      if (!textEntry) {
        closeCrashDialog();
        return;
      }
    }
    // D259 (P4): the upload studio is the topmost overlay too — RSK
    // dismisses it on either step, unless a text edit is in flight
    // (then RSK cancels the edit, the textEntry branch below).
    if (uploadStudioOpen) {
      if (!textEntry) {
        closeUploadStudio();
        return;
      }
    }
    // D254 (M5 piece 1): the bug-report modal is the topmost overlay
    // too — RSK cancels it on either step, unless a text edit is in
    // flight (then RSK cancels the edit, the textEntry branch below).
    if (bugOpen) {
      if (!textEntry) {
        closeBugReport();
        return;
      }
    }
    if (dialog) {
      setDialog(null);
      return;
    }
    if (softKeyMenu) {
      setSoftKeyMenu(false);
      return;
    }
    if (offlineAccountModal) {
      setOfflineAccountModal(false);
      return;
    }
    if (hudPicker) {
      setHudPicker(false);
      return;
    }
    if (targetPicker) {
      setTargetPicker(false);
      return;
    }
    if (gesturesOpen) {
      setGesturesOpen(false);
      return;
    }
    // D276 (B1 piece 2): RSK closes the open message-row ⋯ menu before
    // the screen stack pops — the menu is transient UI, not a screen.
    if (msgMenu) {
      setMsgMenu(null);
      return;
    }
    // D239 (F1 piece 3b): RSK cancels a text edit without committing
    // (§4.6 soft-key bar) — focus leaves the field for the nearest
    // control below it (the tab bar under a composer), else above it,
    // instead of popping the screen out from under the edit.
    if (textEntry) {
      const field =
        typeof document !== "undefined" ? document.activeElement : null;
      const scope = dpadScope({ dialog, softKeyMenu });
      const cands = dpadFocusables(scope).filter(
        (el) => el !== field && dpadVisibleIn(el, scope)
      );
      const next =
        field && scope && scope.contains(field)
          ? dpadPick("down", field, cands) || dpadPick("up", field, cands)
          : null;
      if (next) next.focus();
      else if (field && typeof field.blur === "function") field.blur();
      return;
    }
    // D239 (F1 piece 3b): Back rule 2 — a drill-down sub-view returns to
    // its parent list. The only drill-down sub-view is Objects INSPECT
    // (entered from a NEARBY row action; every other segment strip is
    // peer navigation, and the split-detail pane never renders on flip).
    // Focus lands on the parent segment tab; returning focus to the exact
    // opener row needs opener tracking, queued.
    const curSub = subView({ tabs, rMode, searchTab }, screen);
    const parentSub = (SUBVIEW_PARENT[screen] || {})[curSub];
    if (parentSub) {
      setTab(screen, parentSub);
      const schedule =
        typeof requestAnimationFrame === "function"
          ? requestAnimationFrame
          : (cb) => setTimeout(cb, 0);
      schedule(() => {
        const pill = document.querySelector(
          '[aria-label="View Filters"] [aria-selected="true"]'
        );
        if (pill && typeof pill.focus === "function") pill.focus();
      });
      return;
    }
    const stack = screenStackRef.current;
    const prev = stack[stack.length - 1];
    if (!prev) return;
    screenStackRef.current = stack.slice(0, -1);
    poppingRef.current = true;
    screenPick(prev);
  }, [payTarget, closePayment, updateOpen, closeUpdate, bugOpen, closeBugReport, uploadStudioOpen, closeUploadStudio, crashOpen, closeCrashDialog, dialog, softKeyMenu, offlineAccountModal, hudPicker, targetPicker, gesturesOpen, msgMenu, screenPick, textEntry, screen, tabs, rMode, searchTab, setTab]);

  // D237 (F1 piece 3a): LSK — dialog primary, menu focused row, no-op
  // in text entry (no T9 sheet in the mockup), destination menu
  // anywhere else.
  const softKeyLeft = useCallback(() => {
    if (dialog) {
      const dlg = typeof dialog === "object" ? dialog : DIALOGS[dialog];
      const primary = dlg && (dlg.buttons || []).find((b) => b.primary);
      if (primary) {
        dispatchIntent("DIALOG_ACTION", {
          dialogKey: dialog,
          actionId: primary.label,
          label: primary.label,
          title: dlg.title,
        });
      }
      return;
    }
    if (softKeyMenu) {
      const menu = document.querySelector("[data-softkey-menu]");
      if (!menu) return;
      const ae = document.activeElement;
      if (ae && menu.contains(ae) && ae.getAttribute("data-dest")) {
        ae.click();
        return;
      }
      const first = menu.querySelector("[data-dest]");
      if (first && typeof first.focus === "function") first.focus();
      return;
    }
    // D252 (P5): LSK clicks the payment modal's data-primary — Review
    // on ENTRY, Back on CONFIRM; Confirm is never the LSK target.
    // A text edit in flight wins, as everywhere else.
    if (payTarget) {
      if (textEntry) return;
      const sheet = document.querySelector("[data-payment-modal]");
      const primary =
        sheet && sheet.querySelector('[data-primary="true"]');
      if (primary) primary.click();
      return;
    }
    // D253 (M4): LSK clicks the update modal's data-primary — Update
    // now on AVAILABLE, Open Settings on PERMISSION, Retry on FAILED.
    // Downloading has no primary, so LSK is a no-op there.
    if (updateOpen) {
      if (textEntry) return;
      const sheet = document.querySelector("[data-update-modal]");
      const primary =
        sheet && sheet.querySelector('[data-primary="true"]');
      if (primary) primary.click();
      return;
    }
    // D256 (M5 piece 3): LSK clicks the crash dialog's data-primary
    // — SEND BUG REPORT in compose, OPEN IN EMAIL APP once sent. A
    // text edit in flight wins, as everywhere else.
    if (crashOpen) {
      if (textEntry) return;
      const sheet = document.querySelector("[data-crash-modal]");
      const primary =
        sheet && sheet.querySelector('[data-primary="true"]');
      if (primary) primary.click();
      return;
    }
    // D254 (M5 piece 1): LSK clicks the bug-report modal's
    // data-primary — SEND VIA EMAIL in compose, OPEN IN EMAIL APP
    // once sent. A text edit in flight wins, as everywhere else.
    if (bugOpen) {
      if (textEntry) return;
      const sheet = document.querySelector("[data-bugreport-modal]");
      const primary =
        sheet && sheet.querySelector('[data-primary="true"]');
      if (primary) primary.click();
      return;
    }
    if (textEntry) return;
    setSoftKeyMenu(true);
  }, [dialog, softKeyMenu, payTarget, updateOpen, bugOpen, crashOpen, textEntry, dispatchIntent]);

  // D237 (F1 piece 3a): flip keypad keys — the handset's physical soft
  // keys. The mockup probe dispatches synthetic KeyboardEvents keyed
  // "SoftLeft" / "SoftRight" (no desktop key carries them); the D-pad
  // focus walk itself is F1 piece 3b.
  const keypadKeyDown = useCallback(
    (e) => {
      if (!DEVICES[device]?.keypad) return;
      if (e.key !== "SoftLeft" && e.key !== "SoftRight") return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "SoftLeft") softKeyLeft();
      else goBack();
    },
    [device, softKeyLeft, goBack]
  );
  useEffect(() => {
    window.addEventListener("keydown", keypadKeyDown, true);
    return () => window.removeEventListener("keydown", keypadKeyDown, true);
  }, [keypadKeyDown]);

  // D239 (F1 piece 3b): D-pad focus walk — bubble-phase, so element
  // handlers that own arrows (TabGroup roving, RadialPieMenu slices, HUD
  // nudge) run first and win via preventDefault/stopPropagation. Gated
  // on the keypad device; arrows keep their native meaning everywhere
  // else (desktop, touch). The geometry lives in useDpadNav.js.
  const dpadKeyDown = useCallback(
    (e) => {
      if (!DEVICES[device]?.keypad) return;
      const dir = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
      }[e.key];
      if (!dir) return;
      if (e.defaultPrevented) return;
      const el =
        typeof document !== "undefined" ? document.activeElement : null;
      if (dpadIsTextEditable(el)) return;
      if (el && el.closest && el.closest("[data-pie-menu]")) return;
      const tl = el && el.closest ? el.closest('[role="tablist"]') : null;
      if (tl) {
        const vertical = tl.getAttribute("aria-orientation") === "vertical";
        if (vertical && (dir === "up" || dir === "down")) return;
        if (!vertical && (dir === "left" || dir === "right")) return;
      }
      e.preventDefault();
      dpadMove(dir, dpadScope({ dialog, softKeyMenu }));
    },
    [device, dialog, softKeyMenu]
  );
  useEffect(() => {
    window.addEventListener("keydown", dpadKeyDown);
    return () => window.removeEventListener("keydown", dpadKeyDown);
  }, [dpadKeyDown]);

  // D237: the soft-key bar's text-entry labels track real focus — same
  // INPUT/TEXTAREA/SELECT + contentEditable test as vanilla's
  // textEntrySync.
  useEffect(() => {
    const sync = (e) => {
      const tg = e.type === "focusout" ? e.relatedTarget : e.target;
      const on = !!(
        tg &&
        (tg.tagName === "INPUT" ||
          tg.tagName === "TEXTAREA" ||
          tg.tagName === "SELECT" ||
          tg.isContentEditable)
      );
      setTextEntry((prev) => (prev === on ? prev : on));
    };
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    return () => {
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", sync);
    };
  }, []);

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

  return {
    state: {
      layout,
      palette,
      customTheme,
      device,
      screen,
      dialog,
      softKeyMenu,
      textEntry,
      dense,
      presetExpanded,
      presetFamily,
      tabs,
      chip,
      tileOk,
      invOpen,
      invSelectMode,
      invSelected,
      invMoveModal,
      invGiveModal,
      invGiveQuery,
      invGiveUuid,
      invItems,
      dismissed,
      pinned,
      lureState,
      chatSent,
      blockedSenders,
      msgMenu,
      chatTyping,
      chatTypingWho,
      toggles,
      cond,
      hudOn,
      hudPos,
      hudPicker,
      hudScale,
      hudPadPreset,
      hudPad,
      aoPanelOpen,
      aoEnabled,
      aoActiveSlot,
      aoMinimised,
      aoDetent,
      rlvaLocks,
      touchSurface,
      notecardEditor,
      renderScale,
      webStorage,
      planetBudget,
      viewportHost,
      platformBuild,
      focusProvenance,
      localization,
      worldTools,
      teleportFailure,
      profileContacts,
      stagedEngine,
      stateObservation,
      voiceIdentity,
      unpackRez,
      sessionLanguage,
      capabilityHub,
      chatLogExport,
      deadlineStorage,
      profileSlurl,
      profileOffline,
      boundedDownload,
      gridSweep,
      capVerdict,
      statusNotice,
      profileNotice,
      teleportNotice,
      loginErrorNotice,
      releaseSymbols,
      testEnvironment,
      observableStores,
      fullSuite,
      narrowPanel,
      panelConsumer,
      rendererRecovery,
      markerDurability,
      attemptGate,
      safeMode,
      deferredStaging,
      sessionRecovery,
      liveRecovery,
      capabilityHonesty,
      presenceVerbGate,
      heldIntent,
      supersedeConfirm,
      retainedGate,
      terminalOutcome,
      failureNotice,
      rearmGate,
      exhaustedSurface,
      retryBudget,
      localeDecimal,
      decimalDisplay,
      dockedReopen,
      reopenConsumer,
      fontBannerStack,
      snapshotSoundCap,
      gateSoundRetain,
      standSoundPayload,
      flexiBudget,
      pendingInert,
      uiCues,
      cueConsumer,
      snoozeCues,
      cueLifecycle,
      cueVolume,
      ikArbitration,
      placesPresets,
      editHistory,
      placesTravel,
      settingsSearch,
      sharePicker,
      dataSaver,
      textureSafety,
      outfitLink,
      spendGuard,
      plainWords,
      ledgerWords,
      shareGive,
      dmSound,
      dmSync,
      bannerOffer,
      bannerMute,
      buttonState,
      findOriginal,
      teleportRecovery,
      hudDisclosure,
      cacheClear,
      announcerExit,
      parcelDraft,
      wornMirror,
      boundedOverflow,
      paneTitle,
      commerceHold,
      dragStylus,
      englishRatchet,
      threadSwitcher,
      stateSemantics,
      rlvaGate,
      threadAnnouncer,
      inThreadStrip,
      conferenceGate,
      hoverHealth,
      kickedBanner,
      destinationHealth,
      layoutHealth,
      badgeVoice,
      onboardingGate,
      activeGrid,
      sealedReasons,
      nameSoundDest,
      spokenValues,
      bodyCloseGuard,
      localeOrder,
      cartoMap,
      hudStack,
      notecardDraft,
      dmCapScrim,
      unlockGate,
      announceOnce,
      restartEvac,
      nameLocGate,
      senderMask,
      storeBounds,
      diagGate,
      bioPlural,
      handoffBanner,
      tierLink,
      storageContributor,
      filamatStore,
      persistedCrumbs,
      uiSoundFx,
      pickerHost,
      cueStop,
      paymentCue,
      cueEpoch,
      queuedChat,
      httpDeadline,
      touchDistance,
      keywordHighlight,
      nearbyNameIdentity,
      poserAnimUpload,
      externalLinkLaunch,
      minimapLabels,
      hudAnchorFreeze,
      gestureLoad,
      streamMeta,
      notecardEmbed,
      typingToast,
      quickReply,
      mcpBlock,
      localTexture,
      rlvaReach,
      radarUnknown,
      radarBearing,
      radarDetail,
      residentFallback,
      noticeDraft,
      voicePark,
      touchGate,
      textureHandoff,
      radialReach,
      bearingSit,
      landPip,
      swimPosture,
      notifyGate,
      effectiveGraphics,
      pendingApply,
      capLeaveGuard,
      capPipModal,
      warmupResample,
      inventoryCallback,
      versionClipboard,
      capabilityEviction,
      appearanceSync,
      eepClipboard,
      landmarkFallback,
      shapeCategoryLabels,
      movementLabels,
      primFlagLabels,
      bugReportEep,
      canonicalBadge,
      outfitCopy,
      parcelStream,
      composerAssist,
      bidiRecorder,
      guardLabels,
      estateTools,
      slashVoice,
      sharedObject,
      geometryPerm,
      experiencesTrust,
      gridSplashTabs,
      experiencesSettle,
      densityFallback,
      buyLandValidation,
      aoReconnect,
      uploadSummary,
      noticeRadar,
      titleCamera,
      cacheStatus,
      loginRegion,
      captureMic,
      pipAnnounce,
      pluralCensus,
      privacyShield,
      micPickerLabels,
      timeoutTraveller,
      sdkGuard,
      planetAo,
      expandState,
      cachePicker,
      aoCodec,
      cachePlural,
      aoController,
      aoDrawer,
      aoParity,
      localeBatch,
      exportWords,
      uploadWords,
      announcePlurals,
      aoSlotOrder,
      minimapHalos,
      gestureHotkeys,
      mcpRelayWords,
      mcpUrlCheck,
      uploadDefaults,
      barGateRelay,
      scriptCautionEep,
      cameraDecodePrim,
      declutterPerms,
      hollowStaged,
      micClipBuild,
      hudSnapReport,
      peoplePresence,
      mcpControlFloors,
      chatAssistCollapse,
      zenHudVisibility,
      shareFriendPresence,
      declutterHudCockpit,
      keyboardHudFocus,
      lookHeaderRestore,
      gestureLabelsMiniMap,
      gestureGatePanel,
      gestureManagerCanvas,
      backfaceIndexCanvas,
      declutterSlash,
      hudClusters,
      hudPosture,
      hatchCoverage,
      hatchAssert,
      voiceGuard,
      typedLabels,
      padLabels,
      hotspotWords,
      softwareRenderer,
      unifiedHud,
      poserPanelOpen,
      poserFrozen,
      poserActivePose,
      poserMinimised,
      photoPanelOpen,
      photoTools,
      photoMinimised,
      materialPanelOpen,
      material,
      materialMinimised,
      geometryPanelOpen,
      geometry,
      geometryMinimised,
      holdPadsPanelOpen,
      holdPadsHeld,
      holdPadStatus,
      holdPadsMinimised,
      holdPadGround,
      areaSearchPanelOpen,
      areaSearchQuery,
      areaSearchFilter,
      areaSearchSelected,
      areaSearchMinimised,
      blacklistPanelOpen,
      blacklistFilter,
      blacklistUnmuted,
      blacklistMinimised,
      automationPanelOpen,
      automationEnabled,
      automationRules,
      automationMinimised,
      textModePanelOpen,
      textModeNoFetch,
      textModeStatus,
      textModeSelectedObject,
      textModeHeldObject,
      textModeSelectedLandmark,
      textModeCreated,
      textModeLandmarkName,
      textModeGestureUuid,
      textModeAnimUuid,
      textModeMinimised,
      cameraPanelOpen,
      cameraMinimised,
      voicePanelOpen,
      voiceMinimised,
      voiceMode,
      voicePttHeld,
      target,
      targetPicker,
      gesturesOpen,
      gestureActive,
      payTarget,
      payStep,
      payPreset,
      payCustom,
      payNote,
      payError,
      payPriceState,
      updateOpen,
      updateState,
      updateRelease,
      updateProgress,
      updateSkippedTag,
      updateError,
      viewerVersion,
      bugOpen,
      bugTitle,
      bugNotes,
      bugScene,
      bugSnap,
      bugSent,
      bugReports,
      bugAutoCapture,
      bugAutoSave,
      bugAutoUpload,
      bugEndpoint,
      bugEndpointDraft,
      bugUploading,
      bugLastUpload,
      bugLastExport,
      bugSeverityFilter,
      bugExpandedId,
      uploadStudioOpen,
      uploadKind,
      uploadFile,
      uploadStage,
      uploadName,
      uploadDesc,
      uploadPermModify,
      uploadPermCopy,
      uploadPermTransfer,
      uploadConvertYUp,
      uploadConvertUnitScale,
      uploadUploading,
      uploadError,
      uploadParseError,
      uploadNotice,
      uploadReceipts,
      uploadShowGltfJson,
      crashOpen,
      crashNotes,
      crashShowTrace,
      crashSaveNotice,
      crashSent,
      pendingCrash,
      navPeek,
      cPad,
      cHeld,
      cRun,
      cCam,
      cHdg,
      cPitch,
      cSitCam,
      cDrag,
      cEdit,
      cFlash,
      cReason,
      cTog,
      joystickVector,
      rMode,
      paneMode,
      gamepadBindings,
      gamepadSel,
      gamepadAssignCat,
      gamepadDemo,
      gamepadPresetMatch,
      keyBindings,
      bindTarget,
      bindConflict,
      rOpen,
      rMenu,
      cDock,
      flOpen,
      flMin,
      flShade,
      flRect,
      flZ,
      menu,
      storedAccounts,
      selectedAccountId,
      loginAvatarName,
      loginPassword,
      loginMode,
      loginGrid,
      loginBusy,
      loginError,
      loginTos,
      customGrids,
      addGrid,
      addGridName,
      addGridHost,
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
      cacheCleared,
      camPreset,
      lindenBalance,
      exchangeRate,
      lastSyncedAt,
      paymentNotices,
      showBalanceDialog,
      recoveryState,
      reconnectAttempts,
      nextRetryDelay,
      asyncQueryState,
      title,
      screenTitle,
    },
    actions: {
      setLayout,
      setPalette: selectPalette,
      setThemeColor,
      renameTheme,
      saveTheme,
      resetTheme,
      importTheme,
      downloadTheme,
      shareTheme,
      setDevice,
      setScreen: screenPick,
      setDialog,
      goBack,
      openSoftKeyMenu: () => setSoftKeyMenu(true),
      closeSoftKeyMenu: () => setSoftKeyMenu(false),
      setDense,
      togglePresetGroup,
      togglePresetExpandAll,
      setPresetFamily,
      allGrids,
      openAddGrid,
      cancelAddGrid,
      saveCustomGrid,
      setAddGridName,
      setAddGridHost,
      setTab,
      setChip,
      setTileOk,
      toggleInvFolder,
      toggleInvSelectMode,
      toggleInvSelectedItem,
      invLongPressItem,
      invWearSelected,
      invShareSelected,
      invCloseGiveModal,
      invGiveTo,
      invGiveByUuid,
      setInvGiveQuery,
      setInvGiveUuid,
      invOpenMoveModal,
      invCloseMoveModal,
      invMoveSelected,
      invDeleteSelected,
      dismiss,
      toggleSetting,
      pin,
      respondLure,
      sendChat,
      toggleMsgMenu,
      closeMsgMenu,
      toggleBlockSender,
      openMsgProfile,
      teleportToRegion,
      saveLandmark,
      cycleLayout,
      cyclePalette,
      setCond,
      setMenu,
      flR,
      flDrag,
      flResize,
      flMove,
      flFocus,
      flToggle,
      flToggleShade,
      flClose,
      hudDrag,
      hudNudge,
      toggleHud,
      toggleAoPanel,
      setAoEnabled,
      playAoSlot,
      toggleAoMinimise,
      stepAoDetent,
      cycleAoDetent,
      clearRlvaLocks,
      cycleTouchSurface,
      cycleNotecardEditor,
      cycleRenderScale,
      cycleWebStorage,
      cyclePlanetBudget,
      cycleViewportHost,
      cyclePlatformBuild,
      cycleFocusProvenance,
      cycleLocalization,
      cycleWorldTools,
      cycleTeleportFailure,
      cycleProfileContacts,
      cycleStagedEngine,
      cycleStateObservation,
      cycleVoiceIdentity,
      cycleUnpackRez,
      cycleSessionLanguage,
      cycleCapabilityHub,
      cycleChatLogExport,
      cycleDeadlineStorage,
      cycleProfileSlurl,
      cycleProfileOffline,
      cycleBoundedDownload,
      cycleGridSweep,
      cycleCapVerdict,
      cycleStatusNotice,
      cycleProfileNotice,
      cycleTeleportNotice,
      cycleLoginErrorNotice,
      cycleReleaseSymbols,
      cycleTestEnvironment,
      cycleObservableStores,
      cycleFullSuite,
      cycleNarrowPanel,
      cyclePanelConsumer,
      cycleRendererRecovery,
      cycleMarkerDurability,
      cycleAttemptGate,
      cycleSafeMode,
      cycleDeferredStaging,
      cycleSessionRecovery,
      cycleLiveRecovery,
      cycleCapabilityHonesty,
      cyclePresenceVerbGate,
      cycleHeldIntent,
      cycleSupersedeConfirm,
      cycleRetainedGate,
      cycleTerminalOutcome,
      cycleFailureNotice,
      cycleRearmGate,
      cycleExhaustedSurface,
      cycleRetryBudget,
      cycleLocaleDecimal,
      cycleDecimalDisplay,
      cycleDockedReopen,
      cycleReopenConsumer,
      cycleFontBannerStack,
      cycleSnapshotSoundCap,
      cycleGateSoundRetain,
      cycleStandSoundPayload,
      cycleFlexiBudget,
      cyclePendingInert,
      cycleUiCues,
      cycleCueConsumer,
      cycleSnoozeCues,
      cycleCueLifecycle,
      cycleCueVolume,
      cycleIkArbitration,
      cyclePlacesPresets,
      cycleEditHistory,
      cyclePlacesTravel,
      cycleSettingsSearch,
      cycleSharePicker,
      cycleDataSaver,
      cycleTextureSafety,
      cycleOutfitLink,
      cycleSpendGuard,
      cyclePlainWords,
      cycleLedgerWords,
      cycleShareGive,
      cycleDmSound,
      cycleDmSync,
      cycleBannerOffer,
      cycleBannerMute,
      cycleButtonState,
      cycleFindOriginal,
      cycleTeleportRecovery,
      cycleHudDisclosure,
      cycleCacheClear,
      cycleAnnouncerExit,
      cycleParcelDraft,
      cycleWornMirror,
      cycleBoundedOverflow,
      cyclePaneTitle,
      cycleCommerceHold,
      cycleDragStylus,
      cycleEnglishRatchet,
      cycleThreadSwitcher,
      cycleStateSemantics,
      cycleRlvaGate,
      cycleThreadAnnouncer,
      cycleInThreadStrip,
      cycleConferenceGate,
      cycleHoverHealth,
      cycleKickedBanner,
      cycleDestinationHealth,
      cycleLayoutHealth,
      cycleBadgeVoice,
      cycleOnboardingGate,
      cycleActiveGrid,
      cycleSealedReasons,
      cycleNameSoundDest,
      cycleSpokenValues,
      cycleBodyCloseGuard,
      cycleLocaleOrder,
      cycleCartoMap,
      cycleHudStack,
      cycleNotecardDraft,
      cycleDmCapScrim,
      cycleUnlockGate,
      cycleAnnounceOnce,
      cycleRestartEvac,
      cycleNameLocGate,
      cycleSenderMask,
      cycleStoreBounds,
      cycleDiagGate,
      cycleBioPlural,
      cycleHandoffBanner,
      cycleTierLink,
      cycleStorageContributor,
      cycleFilamatStore,
      cyclePersistedCrumbs,
      cycleUiSoundFx,
      cyclePickerHost,
      cycleCueStop,
      cyclePaymentCue,
      cycleCueEpoch,
      cycleQueuedChat,
      cycleHttpDeadline,
      cycleTouchDistance,
      cycleKeywordHighlight,
      cycleNearbyNameIdentity,
      cyclePoserAnimUpload,
      cycleExternalLinkLaunch,
      cycleMinimapLabels,
      cycleHudAnchorFreeze,
      cycleGestureLoad,
      cycleStreamMeta,
      cycleNotecardEmbed,
      cycleTypingToast,
      cycleQuickReply,
      cycleMcpBlock,
      cycleLocalTexture,
      cycleRlvaReach,
      cycleRadarUnknown,
      cycleRadarBearing,
      cycleRadarDetail,
      cycleResidentFallback,
      cycleNoticeDraft,
      cycleVoicePark,
      cycleTouchGate,
      cycleTextureHandoff,
      cycleRadialReach,
      cycleBearingSit,
      cycleLandPip,
      cycleSwimPosture,
      cycleNotifyGate,
      cycleEffectiveGraphics,
      cyclePendingApply,
      cycleCapLeaveGuard,
      cycleCapPipModal,
      cycleWarmupResample,
      cycleInventoryCallback,
      cycleVersionClipboard,
      cycleCapabilityEviction,
      cycleAppearanceSync,
      cycleEepClipboard,
      cycleLandmarkFallback,
      cycleShapeCategoryLabels,
      cycleMovementLabels,
      cyclePrimFlagLabels,
      cycleBugReportEep,
      cycleCanonicalBadge,
      cycleOutfitCopy,
      cycleParcelStream,
      cycleComposerAssist,
      cycleBidiRecorder,
      cycleGuardLabels,
      cycleEstateTools,
      cycleSlashVoice,
      cycleSharedObject,
      cycleGeometryPerm,
      cycleExperiencesTrust,
      cycleGridSplashTabs,
      cycleExperiencesSettle,
      cycleDensityFallback,
      cycleBuyLandValidation,
      cycleAoReconnect,
      cycleUploadSummary,
      cycleNoticeRadar,
      cycleTitleCamera,
      cycleCacheStatus,
      cycleLoginRegion,
      cycleCaptureMic,
      cyclePipAnnounce,
      cyclePluralCensus,
      cyclePrivacyShield,
      cycleMicPickerLabels,
      cycleTimeoutTraveller,
      cycleSdkGuard,
      cyclePlanetAo,
      cycleExpandState,
      cycleCachePicker,
      cycleAoCodec,
      cycleCachePlural,
      cycleAoController,
      cycleAoDrawer,
      cycleAoParity,
      cycleLocaleBatch,
      cycleExportWords,
      cycleUploadWords,
      cycleAnnouncePlurals,
      cycleAoSlotOrder,
      cycleMinimapHalos,
      cycleGestureHotkeys,
      cycleMcpRelayWords,
      cycleMcpUrlCheck,
      cycleUploadDefaults,
      cycleBarGateRelay,
      cycleScriptCautionEep,
      cycleCameraDecodePrim,
      cycleDeclutterPerms,
      cycleHollowStaged,
      cycleMicClipBuild,
      cycleHudSnapReport,
      cyclePeoplePresence,
      cycleMcpControlFloors,
      cycleChatAssistCollapse,
      cycleZenHudVisibility,
      cycleShareFriendPresence,
      cycleDeclutterHudCockpit,
      cycleKeyboardHudFocus,
      cycleLookHeaderRestore,
      cycleGestureLabelsMiniMap,
      cycleGestureGatePanel,
      cycleGestureManagerCanvas,
      cycleBackfaceIndexCanvas,
      cycleDeclutterSlash,
      cycleHudClusters,
      cycleHudPosture,
      cycleHatchCoverage,
      cycleHatchAssert,
      cycleVoiceGuard,
      cycleTypedLabels,
      cyclePadLabels,
      cycleHotspotWords,
      cycleSoftwareRenderer,
      cycleUnifiedHud,
      togglePoserPanel,
      setPoserFrozen,
      applyPoserPose,
      togglePoserMinimise,
      togglePhotoPanel,
      setPhotoTool,
      resetPhotoTools,
      togglePhotoMinimise,
      toggleMaterialPanel,
      setMaterialFactor,
      setMaterialDoubleSided,
      resetMaterial,
      toggleGeometryPanel,
      toggleGeometryMinimise,
      setGeometryFactor,
      setGeometryFlag,
      resetGeometry,
      toggleHoldPadsPanel,
      toggleHoldPadsMinimise,
      setHoldPad,
      releaseAllHoldPads,
      holdPadAction,
      holdPadLand,
      toggleMaterialMinimise,
      toggleAreaSearchPanel,
      setAreaSearchQuery,
      setAreaSearchFilter,
      setAreaSearchSelected,
      teleportAreaSearchResult,
      toggleAreaSearchMinimise,
      toggleBlacklistPanel,
      setBlacklistFilter,
      unmuteBlacklist,
      toggleBlacklistMinimise,
      toggleAutomationPanel,
      setAutomationEnabled,
      setAutomationRule,
      toggleAutomationMinimise,
      toggleTextModePanel,
      setTextModeNoFetch,
      setTextModeSelectedObject,
      setTextModeSelectedLandmark,
      setTextModeLandmarkName,
      setTextModeGestureUuid,
      setTextModeAnimUuid,
      toggleTextModeMinimise,
      textModeTouch,
      textModeGrab,
      textModeRelease,
      textModeNudge,
      toggleCameraPanel,
      toggleCameraMinimise,
      setCameraMode,
      cameraNudgeHdg,
      cameraNudgePitch,
      cameraReset,
      sitCameraToggle,
      toggleVoicePanel,
      toggleVoiceMinimise,
      setVoiceMode,
      setVoicePttHeld,
      voiceReset,
      textModeCreateLandmark,
      textModeTeleportLandmark,
      textModePlayGesture,
      textModeStartAnim,
      textModeStopAnim,
      textModeStopAllAnims,
      setHudPicker,
      setHudScale,
      setHudPadPreset,
      setHudPad,
      setTarget,
      setTargetPicker,
      setGesturesOpen,
      playGesture,
      toggleGestureActive,
      setNavPeek,
      cf,
      cTap,
      cHold,
      cPress,
      sceneDown,
      sceneMove,
      sceneUp,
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
      applyGamepadPreset,
      clearGamepadBindings,
      selectGamepadButton,
      closeGamepadAssign,
      setGamepadAssignCat,
      bindGamepadAction,
      unbindGamepadButton,
      resetGamepadButtonDefault,
      demoGamepadStick,
      padButtonFor,
      openBind,
      closeBind,
      captureKeyChord,
      bindPadButton,
      clearBinding,
      bindEsc,
      bindTab,
      resolveConflict,
      resetBindings,
      setLoginMode,
      setLoginGrid,
      toggleLoginTos,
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
      setTelemetryVerbosity,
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
      openUploadStudio,
      closeUploadStudio,
      setUploadKind,
      pickUploadFile,
      runUploadConversion,
      toggleUploadConvertOpt,
      toggleUploadPerm,
      toggleUploadGltfJson,
      saveUploadGlb,
      submitUpload,
      copyUploadUuid,
      setUploadName,
      setUploadDesc,
      setOfflineCacheSize,
      clearOfflineCache,
      setConsoleLevel,
      setConsoleQuery,
      setConsoleAutoscroll,
      clearConsoleLogs,
      copyConsoleLogs,
      downloadConsoleLogs,
      refreshBalance,
      setLindenBalance,
      openPayment,
      closePayment,
      openBalanceDialog,
      closeBalanceDialog,
      setPayPreset,
      setPayCustom,
      setPayNote,
      reviewPayment,
      backToPayEntry,
      confirmPayment,
      retryPayPrice,
      checkUpdatesManual,
      updateDownload,
      updateSkip,
      closeUpdate,
      updateRetry,
      updateOpenSettings,
      updateInstall,
      openBugReport,
      closeBugReport,
      sendBugReportEmail,
      saveBugSnapshot,
      testBugCapture,
      saveBugEndpoint,
      sendBugPending,
      uploadBugReport,
      saveBugReport,
      saveAllBugReports,
      copyBugReport,
      shareBugReport,
      deleteBugReport,
      clearBugReports,
      openCrashDialog,
      openCrashDialogSent,
      closeCrashDialog,
      closeCrashDialogNoDismiss,
      dismissCrashPrompt,
      reopenCrashPrompt,
      sendCrashReport,
      sendCrashEmail,
      saveCrashReport,
      shareCrashReport,
      uploadCrashReport,
      copyCrashReport,
      setCrashNotes,
      setCrashShowTrace,
      setBugTitle,
      setBugNotes,
      setBugScene,
      setBugSnap,
      setBugAutoCapture,
      setBugAutoSave,
      setBugAutoUpload,
      setBugEndpointDraft,
      setBugSeverityFilter,
      setBugExpandedId,
      setExchangeRate,
      dispatchIntent,
      getEventBus,
      triggerRecovery,
      attemptReconnection,
      cancelRecovery,
      resetRecovery,
      runAsyncQuery,
      retryAsyncQuery,
      addDiagnosticLog,
      emitRecoveryEvent,
      subscribeRecoveryEvent,
    },
    T,
    D,
    navMode,
  };
}
