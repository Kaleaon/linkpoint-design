/**
 * Shared Event Bus and Intent Reducer for Linkpoint
 * Centralized dispatch pipeline for user interaction events with
 * BroadcastChannel cross-frame synchronization.
 */

import {
  DEFAULT_LAYOUT_KEY,
  DEFAULT_PALETTE_KEY,
  CANONICAL_LAYOUT_KEYS,
  CANONICAL_PALETTE_KEYS,
  LAYOUT_ALIASES,
  PALETTE_ALIASES,
  normalizeLayoutKey,
  normalizePaletteKey,
  isValidLayoutKey,
  isValidPaletteKey,
} from "./themeRegistry.js";

export {
  DEFAULT_LAYOUT_KEY,
  DEFAULT_PALETTE_KEY,
  CANONICAL_LAYOUT_KEYS,
  CANONICAL_PALETTE_KEYS,
  LAYOUT_ALIASES,
  PALETTE_ALIASES,
  normalizeLayoutKey,
  normalizePaletteKey,
  isValidLayoutKey,
  isValidPaletteKey,
};

export const EVENT_BUS_CHANNEL_NAME = "linkpoint_event_bus";

export const THEME_INTENT_TYPES = new Set([
  "SET_PALETTE",
  "SET_THEME_COLOR",
  "RESET_THEME",
  "IMPORT_THEME",
  "CYCLE_PALETTE",
  "CYCLE_LAYOUT",
  "SET_LAYOUT",
  "RENAME_THEME",
]);

function generateInstanceId() {
  if (
    typeof globalThis !== "undefined" &&
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `lp_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function serializePayload(payload) {
  if (payload === undefined) return {};
  try {
    const serialized = JSON.stringify(payload);
    if (serialized === undefined) return {};
    return JSON.parse(serialized);
  } catch (err) {
    console.warn("EventBus: payload contains non-serializable data", err);
    return {};
  }
}

export class EventBus {
  constructor(options = {}) {
    this.listeners = new Set();
    this.logs = [];
    this.channelName = options.channelName || EVENT_BUS_CHANNEL_NAME;
    this.instanceId = options.instanceId || generateInstanceId();
    this.channel = null;
    this._enableBroadcast = options.enableBroadcast !== false;

    if (this._enableBroadcast) {
      this.connect();
    }
  }

  connect() {
    if (this.channel || !this._enableBroadcast) {
      return this.channel;
    }
    const BroadcastChannelCtor =
      typeof globalThis !== "undefined" ? globalThis.BroadcastChannel : null;
    if (typeof BroadcastChannelCtor !== "function") {
      return null;
    }
    try {
      this.channel = new BroadcastChannelCtor(this.channelName);
      this.channel.onmessage = (event) => this._handleBroadcastMessage(event);
    } catch (err) {
      console.warn(
        "EventBus: BroadcastChannel unavailable, degrading to local dispatch",
        err
      );
      this.channel = null;
    }
    return this.channel;
  }

  close() {
    if (!this.channel) return;
    try {
      this.channel.onmessage = null;
      if (typeof this.channel.close === "function") {
        this.channel.close();
      }
    } catch {
      // ignore close errors
    }
    this.channel = null;
  }

  _handleBroadcastMessage(event) {
    const data = event && event.data;
    if (!data || typeof data !== "object" || typeof data.type !== "string") {
      return;
    }
    // Guard against recursive message loops by checking origin and sourceId
    if (data.sourceId && data.sourceId === this.instanceId) {
      return;
    }
    if (data.origin === "remote") {
      return;
    }

    const serializablePayload = serializePayload(data.payload);
    const remoteEvent = {
      type: data.type,
      payload: serializablePayload,
      timestamp:
        typeof data.timestamp === "string"
          ? data.timestamp
          : new Date().toISOString(),
      origin: "remote",
      sourceId: typeof data.sourceId === "string" ? data.sourceId : "external",
    };

    this.logs.push(remoteEvent);
    this._notifyListeners(remoteEvent);
  }

  _notifyListeners(intentEvent) {
    this.listeners.forEach((listener) => {
      try {
        listener(intentEvent);
      } catch (err) {
        console.error("EventBus: error in listener handler", err);
      }
    });
  }

  subscribe(listener) {
    if (typeof listener !== "function") {
      throw new Error("EventBus listener must be a function");
    }
    this.listeners.add(listener);
    return () => this.unsubscribe(listener);
  }

  unsubscribe(listener) {
    this.listeners.delete(listener);
  }

  dispatch(intent, options = {}) {
    if (!intent || typeof intent !== "object" || !intent.type) {
      throw new Error("Intent event must be an object with a 'type' property");
    }

    // Ensure payload is JSON serializable (strips non-serializable data)
    const serializablePayload = serializePayload(intent.payload);
    const origin = intent.origin === "remote" ? "remote" : "local";
    const sourceId =
      typeof intent.sourceId === "string" ? intent.sourceId : this.instanceId;

    const intentEvent = {
      type: intent.type,
      payload: serializablePayload,
      timestamp: new Date().toISOString(),
      origin,
      sourceId,
    };

    this.logs.push(intentEvent);
    this._notifyListeners(intentEvent);

    if (this.channel && origin === "local" && options.broadcast !== false) {
      try {
        const wireEvent = JSON.parse(JSON.stringify(intentEvent));
        this.channel.postMessage(wireEvent);
      } catch (err) {
        console.warn("EventBus: failed to broadcast intent", err);
      }
    }

    return intentEvent;
  }

  dispatchIntent(type, payload = {}, options = {}) {
    return this.dispatch({ type, payload }, options);
  }

  getLogs() {
    return [...this.logs];
  }

  clearLogs() {
    this.logs = [];
  }
}

export function intentReducer(state, intent) {
  if (!state || !intent || !intent.type) return state;

  const { type, payload = {} } = intent;

  switch (type) {
    case "DIALOG_BUTTON_CLICK":
    case "DIALOG_ACTION": {
      const { actionId, label, title, amount, suppressToast } = payload;
      const hasCustomAmount =
        typeof amount === "number" && Number.isFinite(amount) && amount > 0;
      const buttonLabel =
        label ||
        (hasCustomAmount ? `L$ ${amount.toLocaleString("en-US")}` : "") ||
        actionId ||
        "";
      const dlgTitle = title || "";
      let toastMsg = "";

      if (!suppressToast) {
        if (actionId === "TOP_UP_LINDEN") {
          toastMsg = "Transactions — Top up L$";
        } else if (dlgTitle && buttonLabel) {
          toastMsg =
            dlgTitle.split(" ").slice(0, 4).join(" ") + " — " + buttonLabel;
        } else if (buttonLabel) {
          toastMsg = buttonLabel;
        }
      }

      const nextBalance =
        hasCustomAmount && typeof state.lindenBalance === "number"
          ? Math.max(0, state.lindenBalance - amount)
          : undefined;

      return {
        ...state,
        dialog: null,
        ...(actionId === "TOP_UP_LINDEN" ? { screen: "Transactions" } : {}),
        ...(nextBalance !== undefined ? { lindenBalance: nextBalance } : {}),
        ...(toastMsg ? { toast: toastMsg } : {}),
      };
    }

    case "DIALOG_CLOSE":
    case "DIALOG_DISMISS": {
      return {
        ...state,
        dialog: null,
      };
    }

    case "FLOATER_MINIMIZE":
    case "FLOATER_TOGGLE": {
      const { id } = payload;
      if (!id) return state;
      const flOpen = state.flOpen || {};
      const flMin = state.flMin || {};
      const flZ = state.flZ || [];

      const isMin = flOpen[id] && !flMin[id];
      if (isMin) {
        return {
          ...state,
          flMin: { ...flMin, [id]: true },
          menu: null,
        };
      } else {
        return {
          ...state,
          flOpen: { ...flOpen, [id]: true },
          flMin: { ...flMin, [id]: false },
          flZ: flZ.filter((x) => x !== id).concat(id),
          screen: id,
          menu: null,
        };
      }
    }

    case "FLOATER_CLOSE": {
      const { id } = payload;
      if (!id) return state;
      const flOpen = state.flOpen || {};
      return {
        ...state,
        flOpen: { ...flOpen, [id]: false },
        menu: null,
      };
    }

    case "NAVIGATE_SCREEN": {
      const { screen } = payload;
      if (!screen) return state;
      return {
        ...state,
        screen,
        dialog: null,
      };
    }

    case "QUICK_CHAT_SUBMIT": {
      const { message } = payload;
      if (!message) return state;
      return {
        ...state,
        toast: `Local Chat (${message})`,
      };
    }

    case "GROUP_MODERATION_ACTION":
    case "GROUP_MEMBER_MUTE":
    case "GROUP_MEMBER_KICK":
    case "GROUP_MEMBER_EJECT": {
      const { action, target, member, group } = payload;
      const targetName = target || member || "member";
      const grpName = group || "group";
      const act =
        action ||
        (type.includes("MUTE")
          ? "mute"
          : type.includes("KICK") || type.includes("EJECT")
            ? "kick"
            : "profile");
      let msg = "";
      if (act === "mute") {
        msg = `Muted ${targetName} in ${grpName}`;
      } else if (act === "kick" || act === "eject") {
        msg = `Ejected ${targetName} from ${grpName}`;
      } else if (act === "profile") {
        msg = `View Profile — ${targetName}`;
      }
      return {
        ...state,
        ...(act === "profile" ? { screen: "Profile" } : {}),
        toast: msg,
      };
    }

    case "SET_PALETTE": {
      const nextPalette = normalizePaletteKey(payload.palette || payload.key);
      if (!nextPalette) return state;
      const nextCustomTheme =
        payload.customTheme &&
        typeof payload.customTheme === "object" &&
        !Array.isArray(payload.customTheme)
          ? payload.customTheme
          : state.customTheme && typeof state.customTheme === "object"
            ? { ...state.customTheme, active: false }
            : state.customTheme;
      return {
        ...state,
        palette: nextPalette,
        ...(nextCustomTheme !== undefined
          ? { customTheme: nextCustomTheme }
          : {}),
      };
    }

    case "SET_THEME_COLOR": {
      const key = payload.key || payload.token;
      const value = payload.value !== undefined ? payload.value : payload.color;
      if (!key || typeof key !== "string" || typeof value !== "string") {
        return state;
      }
      const baseTheme =
        state.customTheme && typeof state.customTheme === "object"
          ? state.customTheme
          : {
              version: 1,
              active: true,
              name: "My Linkpoint theme",
              colors: {},
            };
      return {
        ...state,
        customTheme: {
          ...baseTheme,
          active: true,
          colors: {
            ...(baseTheme.colors || {}),
            [key]: value,
          },
        },
      };
    }

    case "RENAME_THEME": {
      const { name } = payload;
      if (typeof name !== "string") return state;
      const baseTheme =
        state.customTheme && typeof state.customTheme === "object"
          ? state.customTheme
          : {
              version: 1,
              active: true,
              name,
              colors: {},
            };
      return {
        ...state,
        customTheme: {
          ...baseTheme,
          active: true,
          name,
        },
      };
    }

    case "RESET_THEME": {
      let nextPalette = state.palette;
      if (
        payload.palette !== undefined &&
        payload.palette !== null &&
        payload.palette !== ""
      ) {
        const normalized = normalizePaletteKey(payload.palette);
        if (!normalized) return state;
        nextPalette = normalized;
      }
      const nextCustomTheme =
        payload.customTheme &&
        typeof payload.customTheme === "object" &&
        !Array.isArray(payload.customTheme)
          ? payload.customTheme
          : state.customTheme && typeof state.customTheme === "object"
            ? { ...state.customTheme, active: false }
            : null;
      return {
        ...state,
        ...(nextPalette !== undefined ? { palette: nextPalette } : {}),
        customTheme: nextCustomTheme,
      };
    }

    case "IMPORT_THEME": {
      const incoming = payload.theme || payload.customTheme;
      if (
        !incoming ||
        typeof incoming !== "object" ||
        Array.isArray(incoming) ||
        !incoming.colors ||
        typeof incoming.colors !== "object" ||
        Array.isArray(incoming.colors) ||
        (incoming.version !== undefined && incoming.version !== 1)
      ) {
        return state;
      }
      return {
        ...state,
        customTheme: {
          ...incoming,
          version: 1,
          active: true,
          colors: { ...incoming.colors },
        },
      };
    }

    case "CYCLE_PALETTE": {
      let nextPalette = null;
      if (
        payload.palette !== undefined &&
        payload.palette !== null &&
        payload.palette !== ""
      ) {
        nextPalette = normalizePaletteKey(payload.palette);
        if (!nextPalette) return state;
      } else if (
        Array.isArray(payload.palettes) &&
        payload.palettes.length > 0
      ) {
        const validPalettes = payload.palettes
          .map(normalizePaletteKey)
          .filter(Boolean);
        if (validPalettes.length === 0) return state;
        const currentPalette = normalizePaletteKey(state.palette);
        const idx = validPalettes.indexOf(currentPalette);
        nextPalette = validPalettes[(idx + 1) % validPalettes.length];
      }
      if (!nextPalette) return state;
      const nextCustomTheme =
        payload.customTheme &&
        typeof payload.customTheme === "object" &&
        !Array.isArray(payload.customTheme)
          ? payload.customTheme
          : state.customTheme && typeof state.customTheme === "object"
            ? { ...state.customTheme, active: false }
            : state.customTheme;
      return {
        ...state,
        palette: nextPalette,
        ...(nextCustomTheme !== undefined
          ? { customTheme: nextCustomTheme }
          : {}),
      };
    }

    case "CYCLE_LAYOUT": {
      let nextLayout = null;
      if (
        payload.layout !== undefined &&
        payload.layout !== null &&
        payload.layout !== ""
      ) {
        nextLayout = normalizeLayoutKey(payload.layout);
        if (!nextLayout) return state;
      } else if (Array.isArray(payload.layouts) && payload.layouts.length > 0) {
        const validLayouts = payload.layouts
          .map(normalizeLayoutKey)
          .filter(Boolean);
        if (validLayouts.length === 0) return state;
        const currentLayout = normalizeLayoutKey(state.layout);
        const idx = validLayouts.indexOf(currentLayout);
        nextLayout = validLayouts[(idx + 1) % validLayouts.length];
      }
      if (!nextLayout) return state;
      return {
        ...state,
        layout: nextLayout,
      };
    }

    case "SET_LAYOUT": {
      const nextLayout = normalizeLayoutKey(payload.layout || payload.key);
      if (!nextLayout) return state;
      return {
        ...state,
        layout: nextLayout,
      };
    }

    default:
      return state;
  }
}

// Attach to globalThis for traditional browser script tag inclusion
if (typeof globalThis !== "undefined") {
  globalThis.LinkpointEventBus = {
    EventBus,
    intentReducer,
    EVENT_BUS_CHANNEL_NAME,
    THEME_INTENT_TYPES,
    DEFAULT_LAYOUT_KEY,
    DEFAULT_PALETTE_KEY,
    CANONICAL_LAYOUT_KEYS,
    CANONICAL_PALETTE_KEYS,
    LAYOUT_ALIASES,
    PALETTE_ALIASES,
    normalizeLayoutKey,
    normalizePaletteKey,
    isValidLayoutKey,
    isValidPaletteKey,
  };
  if (typeof window !== "undefined") {
    window.EventBus = EventBus;
    window.intentReducer = intentReducer;
    window.LinkpointEventBus = globalThis.LinkpointEventBus;
    if (
      typeof window.dispatchEvent === "function" &&
      typeof CustomEvent === "function"
    ) {
      window.dispatchEvent(new CustomEvent("linkpoint-eventbus-ready"));
    }
  }
}
