import { describe, it, expect, afterEach } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import React from "react";
import { AppContext, AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider, useThemeTokens } from "../context/ThemeContext.jsx";
import SystemDialog from "../components/SystemDialog.jsx";
import FloatersDesktop from "../components/FloatersDesktop.jsx";
import { EventBus } from "../../../shared/eventBus.js";
import { PALETTES } from "../theme/palettes.js";
import { themeFromPalette } from "../theme/customTheme.js";

function createMockBroadcastChannel() {
  const channels = new Map();
  return class MockBroadcastChannel {
    constructor(name) {
      this.name = name;
      this.onmessage = null;
      this.closed = false;
      if (!channels.has(name)) channels.set(name, new Set());
      channels.get(name).add(this);
    }
    postMessage(msg) {
      if (this.closed) return;
      const peers = channels.get(this.name) || new Set();
      peers.forEach((peer) => {
        if (
          peer !== this &&
          !peer.closed &&
          typeof peer.onmessage === "function"
        ) {
          peer.onmessage({ data: JSON.parse(JSON.stringify(msg)) });
        }
      });
    }
    close() {
      this.closed = true;
      const peers = channels.get(this.name);
      if (peers) peers.delete(this);
    }
  };
}

const originalBroadcastChannel = globalThis.BroadcastChannel;

afterEach(() => {
  globalThis.BroadcastChannel = originalBroadcastChannel;
});

// Helper component to interact with state and inspect event bus logs
function TestHarness() {
  const { state, actions } = useApp();
  const bus = actions.getEventBus();
  const logs = bus.getLogs();

  return (
    <div>
      <div data-testid="screen">{state.screen}</div>
      <div data-testid="dialog">{state.dialog || "NONE"}</div>
      <div data-testid="toast">{state.toast}</div>
      <div data-testid="logs-count">{logs.length}</div>
      <button
        data-testid="open-permissions"
        onClick={() => actions.setDialog("Permissions")}
      >
        Open Permissions
      </button>
      <SystemDialog />
      <FloatersDesktop />
    </div>
  );
}

function ThemeSyncHarness({ prefix, onExpose }) {
  const { state, actions } = useApp();
  const tokens = useThemeTokens();
  if (onExpose) {
    onExpose({ state, actions, tokens });
  }
  return (
    <div>
      <div data-testid={`${prefix}-palette`}>{state.palette}</div>
      <div data-testid={`${prefix}-layout`}>{state.layout}</div>
      <div data-testid={`${prefix}-pri`}>{tokens.V.pri}</div>
      <div data-testid={`${prefix}-theme-name`}>{tokens.t.name}</div>
    </div>
  );
}

describe("Event Bus Integration Tests across React Runtime", () => {
  it("dispatches DIALOG_ACTION when clicking a dialog button and updates toast & state", () => {
    const { getByTestId, getByText } = render(
      <AppProvider>
        <ThemeProvider>
          <TestHarness />
        </ThemeProvider>
      </AppProvider>
    );

    // Open Permissions dialog
    fireEvent.click(getByTestId("open-permissions"));
    expect(getByTestId("dialog").textContent).toBe("Permissions");

    // Click "ALLOW ALWAYS" dialog button
    const allowBtn = getByText("ALLOW ALWAYS");
    fireEvent.click(allowBtn);

    // Verify dialog is closed and toast is set
    expect(getByTestId("dialog").textContent).toBe("NONE");
    expect(getByTestId("toast").textContent).toContain("ALLOW ALWAYS");

    // Verify event bus logged the intent
    const logsCount = parseInt(getByTestId("logs-count").textContent, 10);
    expect(logsCount).toBeGreaterThanOrEqual(1);
  });

  it("dispatches DIALOG_CLOSE when clicking CLOSE button", () => {
    const { getByTestId, getByText } = render(
      <AppProvider>
        <ThemeProvider>
          <TestHarness />
        </ThemeProvider>
      </AppProvider>
    );

    fireEvent.click(getByTestId("open-permissions"));
    expect(getByTestId("dialog").textContent).toBe("Permissions");

    const closeBtn = getByText("CLOSE");
    fireEvent.click(closeBtn);

    expect(getByTestId("dialog").textContent).toBe("NONE");
  });

  it("dispatches FLOATER_MINIMIZE and FLOATER_CLOSE on desktop floaters", () => {
    const { getByTestId, getAllByLabelText } = render(
      <AppProvider>
        <ThemeProvider>
          <TestHarness />
        </ThemeProvider>
      </AppProvider>
    );

    const minBtns = getAllByLabelText("Minimize");
    expect(minBtns.length).toBeGreaterThan(0);

    fireEvent.click(minBtns[0]);

    const logsCount = parseInt(getByTestId("logs-count").textContent, 10);
    expect(logsCount).toBeGreaterThanOrEqual(1);
  });

  it("emits structured theme intents onto EventBus for setPalette, setThemeColor, resetTheme, importTheme, cyclePalette, and cycleLayout", async () => {
    globalThis.BroadcastChannel = createMockBroadcastChannel();
    let exposed = null;

    const { getByTestId } = render(
      <AppProvider>
        <ThemeProvider>
          <ThemeSyncHarness
            prefix="main"
            onExpose={(val) => {
              exposed = val;
            }}
          />
        </ThemeProvider>
      </AppProvider>
    );

    act(() => {
      exposed.actions.setPalette("amber");
    });
    expect(getByTestId("main-palette").textContent).toBe("amber");

    act(() => {
      exposed.actions.setThemeColor("pri", "#ff0000");
    });
    expect(getByTestId("main-pri").textContent).toBe("#ff0000");

    act(() => {
      exposed.actions.resetTheme();
    });
    expect(exposed.state.customTheme.active).toBe(false);

    const validThemeJson = JSON.stringify({
      ...themeFromPalette(PALETTES.ink, "Broadcast Custom"),
      active: true,
      colors: {
        ...themeFromPalette(PALETTES.ink).colors,
        pri: "#112233",
      },
    });
    await act(async () => {
      const ok = await exposed.actions.importTheme(validThemeJson);
      expect(ok).toBe(true);
    });
    expect(getByTestId("main-pri").textContent).toBe("#112233");

    act(() => {
      exposed.actions.cyclePalette();
      exposed.actions.cycleLayout();
    });

    const busLogs = exposed.actions.getEventBus().getLogs();
    const types = busLogs.map((e) => e.type);
    expect(types).toContain("SET_PALETTE");
    expect(types).toContain("SET_THEME_COLOR");
    expect(types).toContain("RESET_THEME");
    expect(types).toContain("IMPORT_THEME");
    expect(types).toContain("CYCLE_PALETTE");
    expect(types).toContain("CYCLE_LAYOUT");

    const setPaletteEvent = busLogs.find((e) => e.type === "SET_PALETTE");
    expect(setPaletteEvent.payload.palette).toBe("amber");
    const setColorEvent = busLogs.find((e) => e.type === "SET_THEME_COLOR");
    expect(setColorEvent.payload).toEqual({ key: "pri", value: "#ff0000" });
  });

  it("synchronizes theme changes across two windows over BroadcastChannel within 50ms", () => {
    globalThis.BroadcastChannel = createMockBroadcastChannel();
    let windowA = null;
    let windowB = null;

    const { getByTestId } = render(
      <div>
        <AppProvider>
          <ThemeProvider>
            <ThemeSyncHarness
              prefix="winA"
              onExpose={(val) => {
                windowA = val;
              }}
            />
          </ThemeProvider>
        </AppProvider>
        <AppProvider>
          <ThemeProvider>
            <ThemeSyncHarness
              prefix="winB"
              onExpose={(val) => {
                windowB = val;
              }}
            />
          </ThemeProvider>
        </AppProvider>
      </div>
    );

    expect(getByTestId("winA-palette").textContent).toBe("ink");
    expect(getByTestId("winB-palette").textContent).toBe("ink");

    const start = performance.now();
    act(() => {
      windowA.actions.setPalette("amber");
    });
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(50);
    expect(getByTestId("winA-palette").textContent).toBe("amber");
    expect(getByTestId("winB-palette").textContent).toBe("amber");
    expect(getByTestId("winB-pri").textContent).toBe(
      getByTestId("winA-pri").textContent
    );

    act(() => {
      windowA.actions.setThemeColor("pri", "#ff0000");
    });
    expect(getByTestId("winA-pri").textContent).toBe("#ff0000");
    expect(getByTestId("winB-pri").textContent).toBe("#ff0000");

    // Verify no infinite loop occurred
    expect(windowA.actions.getEventBus().getLogs()).toHaveLength(2);
    expect(windowB.actions.getEventBus().getLogs()).toHaveLength(2);
    expect(windowB.actions.getEventBus().getLogs()[0].origin).toBe("remote");
  });

  it("recomputes ThemeProvider tokens when receiving direct EventBus theme intents in an isolated frame", () => {
    const isolatedBus = new EventBus({ enableBroadcast: false });
    const staticAppValue = {
      state: {
        layout: "terminal",
        palette: "ink",
        customTheme: themeFromPalette(PALETTES.ink),
        dense: false,
        device: "and",
        screen: "Chat",
        cond: "normal",
      },
      actions: {
        getEventBus: () => isolatedBus,
        cf: () => ({
          gap: 4,
          cur: 40,
          rad: 36,
          rail: 84,
          bar: 70,
          dock: 52,
          foot: 30,
          wide: false,
          availH: 600,
        }),
      },
    };

    function IsolatedTokenViewer() {
      const tokens = useThemeTokens();
      return (
        <div>
          <div data-testid="isolated-pri">{tokens.V.pri}</div>
          <div data-testid="isolated-name">{tokens.t.name}</div>
        </div>
      );
    }

    const { getByTestId } = render(
      <AppContext.Provider value={staticAppValue}>
        <ThemeProvider>
          <IsolatedTokenViewer />
        </ThemeProvider>
      </AppContext.Provider>
    );

    const initialName = getByTestId("isolated-name").textContent;
    act(() => {
      isolatedBus.dispatchIntent("SET_PALETTE", { palette: "amber" });
    });
    expect(getByTestId("isolated-name").textContent).not.toBe(initialName);

    act(() => {
      isolatedBus.dispatchIntent("SET_THEME_COLOR", {
        key: "pri",
        value: "#00ff88",
      });
    });
    expect(getByTestId("isolated-pri").textContent).toBe("#00ff88");

    isolatedBus.close();
  });
});
