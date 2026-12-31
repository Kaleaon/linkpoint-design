import { describe, it, expect, vi, afterEach } from "vitest";
import {
  EventBus,
  intentReducer,
  EVENT_BUS_CHANNEL_NAME,
  normalizeLayoutKey,
  normalizePaletteKey,
} from "../../../shared/eventBus.js";

function createMockBroadcastChannelRegistry() {
  const channelsByName = new Map();

  class MockBroadcastChannel {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      this.closed = false;
      this.postedMessages = [];
      if (!channelsByName.has(name)) {
        channelsByName.set(name, new Set());
      }
      channelsByName.get(name).add(this);
    }

    postMessage(message) {
      if (this.closed) {
        throw new Error("Channel is closed");
      }
      this.postedMessages.push(message);
      const peers = channelsByName.get(this.name) || new Set();
      peers.forEach((peer) => {
        if (
          peer !== this &&
          !peer.closed &&
          typeof peer.onmessage === "function"
        ) {
          peer.onmessage({ data: JSON.parse(JSON.stringify(message)) });
        }
      });
    }

    close() {
      this.closed = true;
      const peers = channelsByName.get(this.name);
      if (peers) peers.delete(this);
    }
  }

  return { MockBroadcastChannel, channelsByName };
}

const originalBroadcastChannel = globalThis.BroadcastChannel;

afterEach(() => {
  globalThis.BroadcastChannel = originalBroadcastChannel;
});

describe("EventBus Unit Tests", () => {
  it("subscribes and receives dispatched intent events", () => {
    const bus = new EventBus({ enableBroadcast: false });
    const listener = vi.fn();
    const unsubscribe = bus.subscribe(listener);

    const intent = {
      type: "DIALOG_ACTION",
      payload: { actionId: "confirm", label: "ALLOW" },
    };
    bus.dispatch(intent);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "DIALOG_ACTION",
        payload: { actionId: "confirm", label: "ALLOW" },
        timestamp: expect.any(String),
        origin: "local",
      })
    );

    unsubscribe();
    bus.dispatch(intent);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("serializes payloads and logs history", () => {
    const bus = new EventBus({ enableBroadcast: false });
    bus.dispatchIntent("FLOATER_TOGGLE", {
      id: "Chat",
      domNode: { fake: true },
    });

    const logs = bus.getLogs();
    expect(logs).toHaveLength(1);
    expect(logs[0].type).toEqual("FLOATER_TOGGLE");
    expect(logs[0].payload).toEqual({ id: "Chat", domNode: { fake: true } });

    bus.clearLogs();
    expect(bus.getLogs()).toHaveLength(0);
  });

  it("handles non-serializable payload safely without throwing", () => {
    const bus = new EventBus({ enableBroadcast: false });
    const circularObj = {};
    circularObj.self = circularObj;

    expect(() => {
      bus.dispatchIntent("TEST_EVENT", { circular: circularObj });
    }).not.toThrow();

    const logs = bus.getLogs();
    expect(logs[0].payload).toEqual({});
  });

  it("initializes BroadcastChannel('linkpoint_event_bus') and propagates intents across frames", () => {
    const { MockBroadcastChannel } = createMockBroadcastChannelRegistry();
    globalThis.BroadcastChannel = MockBroadcastChannel;

    const busA = new EventBus();
    const busB = new EventBus();
    const listenerB = vi.fn();
    busB.subscribe(listenerB);

    expect(busA.channel).toBeInstanceOf(MockBroadcastChannel);
    expect(busA.channel.name).toBe(EVENT_BUS_CHANNEL_NAME);
    expect(busA.channel.name).toBe("linkpoint_event_bus");

    const start = performance.now();
    busA.dispatchIntent("SET_PALETTE", { palette: "amber" });
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(50);
    expect(listenerB).toHaveBeenCalledTimes(1);
    expect(listenerB).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "SET_PALETTE",
        payload: { palette: "amber" },
        origin: "remote",
        sourceId: busA.instanceId,
      })
    );

    busA.close();
    busB.close();
  });

  it("prevents recursive message loops via origin and sourceId guards", () => {
    const { MockBroadcastChannel } = createMockBroadcastChannelRegistry();
    globalThis.BroadcastChannel = MockBroadcastChannel;

    const busA = new EventBus();
    const busB = new EventBus();
    const listenerA = vi.fn();
    const listenerB = vi.fn();
    busA.subscribe(listenerA);
    busB.subscribe(listenerB);

    busA.dispatchIntent("SET_THEME_COLOR", { key: "pri", value: "#ff0000" });

    // busA receives only its local dispatch; busB receives once and does NOT re-broadcast
    expect(listenerA).toHaveBeenCalledTimes(1);
    expect(listenerB).toHaveBeenCalledTimes(1);
    expect(busA.channel.postedMessages).toHaveLength(1);
    expect(busB.channel.postedMessages).toHaveLength(0);

    // Manually feeding a message with matching sourceId or remote origin is ignored
    busA._handleBroadcastMessage({
      data: {
        type: "SET_PALETTE",
        payload: { palette: "amber" },
        origin: "local",
        sourceId: busA.instanceId,
      },
    });
    busB._handleBroadcastMessage({
      data: {
        type: "SET_PALETTE",
        payload: { palette: "amber" },
        origin: "remote",
        sourceId: "other-instance",
      },
    });
    expect(listenerA).toHaveBeenCalledTimes(1);
    expect(listenerB).toHaveBeenCalledTimes(1);

    busA.close();
    busB.close();
  });

  it("degrades gracefully to local dispatch when BroadcastChannel is unavailable", () => {
    globalThis.BroadcastChannel = undefined;

    const bus = new EventBus();
    const listener = vi.fn();
    bus.subscribe(listener);

    expect(bus.channel).toBeNull();
    expect(() => {
      bus.dispatchIntent("SET_PALETTE", { palette: "amber" });
    }).not.toThrow();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "SET_PALETTE",
        payload: { palette: "amber" },
        origin: "local",
      })
    );
  });
});

describe("intentReducer Unit Tests", () => {
  const initialState = {
    dialog: "Permissions",
    toast: "",
    flOpen: { Chat: true, Radar: true },
    flMin: { Chat: false, Radar: false },
    flZ: ["Radar", "Chat"],
    screen: "Chat",
    layout: "terminal",
    palette: "ink",
    customTheme: {
      version: 1,
      active: false,
      name: "My Linkpoint theme",
      colors: { pri: "#6CFF9A", bg: "#0A1112" },
    },
  };

  it("handles DIALOG_ACTION and DIALOG_BUTTON_CLICK", () => {
    const intent = {
      type: "DIALOG_ACTION",
      payload: {
        dialogKey: "Permissions",
        actionId: "ALLOW ALWAYS",
        label: "ALLOW ALWAYS",
        title: "“Aurora Dance HUD” wants to animate",
      },
    };

    const nextState = intentReducer(initialState, intent);
    expect(nextState.dialog).toBeNull();
    expect(nextState.toast).toBe("“Aurora Dance HUD” wants — ALLOW ALWAYS");
  });

  it("handles DIALOG_ACTION with custom payment amount and TOP_UP_LINDEN", () => {
    const payState = { ...initialState, dialog: "Pay L$", lindenBalance: 4250 };
    const paidState = intentReducer(payState, {
      type: "DIALOG_ACTION",
      payload: {
        dialogKey: "Pay L$",
        actionId: "CUSTOM_PAYMENT",
        label: "L$ 350",
        title: "Pay Sunset Lamp v3",
        amount: 350,
      },
    });
    expect(paidState.dialog).toBeNull();
    expect(paidState.lindenBalance).toBe(3900);
    expect(paidState.toast).toBe("Pay Sunset Lamp v3 — L$ 350");

    const topUpState = intentReducer(payState, {
      type: "DIALOG_ACTION",
      payload: {
        dialogKey: "Pay L$",
        actionId: "TOP_UP_LINDEN",
        label: "TOP UP L$",
        title: "Pay Sunset Lamp v3",
      },
    });
    expect(topUpState.dialog).toBeNull();
    expect(topUpState.screen).toBe("Transactions");
    expect(topUpState.toast).toBe("Transactions — Top up L$");
  });

  it("skips generic toast on DIALOG_ACTION when suppressToast is true", () => {
    const startState = {
      ...initialState,
      dialog: "CUSTOM",
      toast: "Previous toast",
    };
    const nextState = intentReducer(startState, {
      type: "DIALOG_ACTION",
      payload: {
        dialogKey: "LINDEX EXCHANGE",
        actionId: "CUSTOM AMOUNT (KEYPAD)...",
        label: "CUSTOM AMOUNT (KEYPAD)...",
        title: "Buy Linden Dollars (L$)",
        suppressToast: true,
      },
    });
    expect(nextState.dialog).toBeNull();
    expect(nextState.toast).toBe("Previous toast");
  });

  it("handles DIALOG_CLOSE and DIALOG_DISMISS", () => {
    const intent = {
      type: "DIALOG_CLOSE",
      payload: { dialogKey: "Permissions" },
    };
    const nextState = intentReducer(initialState, intent);
    expect(nextState.dialog).toBeNull();
  });

  it("handles FLOATER_MINIMIZE and FLOATER_TOGGLE", () => {
    const intentMin = { type: "FLOATER_MINIMIZE", payload: { id: "Chat" } };
    const stateMin = intentReducer(initialState, intentMin);
    expect(stateMin.flMin.Chat).toBe(true);

    const intentRestore = { type: "FLOATER_TOGGLE", payload: { id: "Chat" } };
    const stateRestore = intentReducer(stateMin, intentRestore);
    expect(stateRestore.flMin.Chat).toBe(false);
    expect(stateRestore.screen).toBe("Chat");
  });

  it("handles FLOATER_CLOSE", () => {
    const intent = { type: "FLOATER_CLOSE", payload: { id: "Chat" } };
    const nextState = intentReducer(initialState, intent);
    expect(nextState.flOpen.Chat).toBe(false);
  });

  it("handles QUICK_CHAT_SUBMIT", () => {
    const intent = {
      type: "QUICK_CHAT_SUBMIT",
      payload: { message: "Hello Grid!" },
    };
    const nextState = intentReducer(initialState, intent);
    expect(nextState.toast).toBe("Local Chat (Hello Grid!)");
  });

  it("handles SET_PALETTE intent", () => {
    const nextState = intentReducer(initialState, {
      type: "SET_PALETTE",
      payload: { palette: "amber" },
    });
    expect(nextState.palette).toBe("amber");
    expect(nextState.customTheme.active).toBe(false);
  });

  it("handles SET_THEME_COLOR intent", () => {
    const nextState = intentReducer(initialState, {
      type: "SET_THEME_COLOR",
      payload: { key: "pri", value: "#ff0000" },
    });
    expect(nextState.customTheme.active).toBe(true);
    expect(nextState.customTheme.colors.pri).toBe("#ff0000");
    expect(nextState.customTheme.colors.bg).toBe("#0A1112");
  });

  it("handles RESET_THEME intent", () => {
    const modifiedState = intentReducer(initialState, {
      type: "SET_THEME_COLOR",
      payload: { key: "pri", value: "#ff0000" },
    });
    expect(modifiedState.customTheme.active).toBe(true);

    const resetState = intentReducer(modifiedState, {
      type: "RESET_THEME",
      payload: {
        palette: "ink",
        customTheme: {
          version: 1,
          active: false,
          name: "My Linkpoint theme",
          colors: { pri: "#6CFF9A", bg: "#0A1112" },
        },
      },
    });
    expect(resetState.customTheme.active).toBe(false);
    expect(resetState.customTheme.colors.pri).toBe("#6CFF9A");
  });

  it("handles IMPORT_THEME intent and rejects malformed payloads", () => {
    const importedTheme = {
      version: 1,
      active: true,
      name: "Imported Neon",
      colors: { pri: "#00FFAA", bg: "#050505" },
    };
    const nextState = intentReducer(initialState, {
      type: "IMPORT_THEME",
      payload: { theme: importedTheme },
    });
    expect(nextState.customTheme.name).toBe("Imported Neon");
    expect(nextState.customTheme.active).toBe(true);
    expect(nextState.customTheme.colors.pri).toBe("#00FFAA");

    // Rejects invalid version or missing colors
    const badState = intentReducer(initialState, {
      type: "IMPORT_THEME",
      payload: { theme: { version: 2, colors: {} } },
    });
    expect(badState).toBe(initialState);
  });

  it("handles CYCLE_PALETTE intent", () => {
    const nextState = intentReducer(initialState, {
      type: "CYCLE_PALETTE",
      payload: { palettes: ["ink", "amber", "slate"] },
    });
    expect(nextState.palette).toBe("amber");
  });

  it("handles CYCLE_LAYOUT intent", () => {
    const nextState = intentReducer(initialState, {
      type: "CYCLE_LAYOUT",
      payload: { layouts: ["terminal", "pipboy", "retro_os"] },
    });
    expect(nextState.layout).toBe("pipboy");
  });

  it("normalizes hyphenated Ktheme IDs and legacy aliases in themeRegistry helpers", () => {
    expect(normalizeLayoutKey("retro-os")).toBe("retro_os");
    expect(normalizeLayoutKey("frutiger-aero")).toBe("frutiger_aero");
    expect(normalizeLayoutKey("art-deco")).toBe("art_deco");
    expect(normalizeLayoutKey("modern-glass")).toBe("modern_glass");
    expect(normalizeLayoutKey("sweep")).toBe("lcars");
    expect(normalizeLayoutKey("tiles")).toBe("metro");
    expect(normalizeLayoutKey("nonexistent_theme")).toBeNull();
    expect(normalizeLayoutKey("toString")).toBeNull();
    expect(normalizeLayoutKey("__proto__")).toBeNull();
    expect(normalizeLayoutKey(null)).toBeNull();

    expect(normalizePaletteKey("pipboy-amber")).toBe("pipboy_amber");
    expect(normalizePaletteKey("retro-os")).toBe("retro_os");
    expect(normalizePaletteKey("ink-terminal-modern")).toBe("ink");
    expect(normalizePaletteKey("midnight-amber")).toBe("amber");
    expect(normalizePaletteKey("liquid-glass-dark")).toBe("liquid_glass_dark");
    expect(normalizePaletteKey("nonexistent_theme")).toBeNull();
    expect(normalizePaletteKey("constructor")).toBeNull();
    expect(normalizePaletteKey("")).toBeNull();
  });

  it("normalizes hyphenated Ktheme IDs in intentReducer for SET_LAYOUT and SET_PALETTE", () => {
    const layoutState = intentReducer(initialState, {
      type: "SET_LAYOUT",
      payload: { layout: "retro-os" },
    });
    expect(layoutState.layout).toBe("retro_os");

    const paletteState = intentReducer(layoutState, {
      type: "SET_PALETTE",
      payload: { palette: "pipboy-amber" },
    });
    expect(paletteState.palette).toBe("pipboy_amber");
    expect(paletteState.customTheme.active).toBe(false);
  });

  it("rejects unknown or malformed layout and palette keys and returns unchanged state", () => {
    const badLayout = intentReducer(initialState, {
      type: "SET_LAYOUT",
      payload: { layout: "nonexistent_theme" },
    });
    expect(badLayout).toBe(initialState);

    const badPalette = intentReducer(initialState, {
      type: "SET_PALETTE",
      payload: { palette: "nonexistent_theme" },
    });
    expect(badPalette).toBe(initialState);

    const badCycleLayout = intentReducer(initialState, {
      type: "CYCLE_LAYOUT",
      payload: { layout: "nonexistent_theme" },
    });
    expect(badCycleLayout).toBe(initialState);

    const badCyclePalette = intentReducer(initialState, {
      type: "CYCLE_PALETTE",
      payload: { palette: "nonexistent_theme" },
    });
    expect(badCyclePalette).toBe(initialState);

    const badCycleList = intentReducer(initialState, {
      type: "CYCLE_PALETTE",
      payload: { palettes: ["bad_one", "bad_two"] },
    });
    expect(badCycleList).toBe(initialState);

    const badReset = intentReducer(initialState, {
      type: "RESET_THEME",
      payload: { palette: "nonexistent_theme" },
    });
    expect(badReset).toBe(initialState);
  });
});
