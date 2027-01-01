import { describe, it, expect, vi, afterEach } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider, useThemeTokens } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import SystemDialog from "../components/SystemDialog.jsx";
import FloatersDesktop from "../components/FloatersDesktop.jsx";
import MenuBar from "../components/MenuBar.jsx";
import ScreenBody from "../components/ScreenBody.jsx";
import Transactions from "../screens/Transactions.jsx";
import Parcel from "../screens/Parcel.jsx";
import Friends from "../screens/Friends.jsx";
import Objects from "../screens/Objects.jsx";
import MuteList from "../screens/MuteList.jsx";
import ContactsScreen from "../screens/ContactsScreen.jsx";
import { GlobalErrorBoundary } from "../components/StateBlock.jsx";
import { EventBus, EVENT_BUS_CHANNEL_NAME } from "../../../shared/eventBus.js";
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

  it("recomputes ThemeProvider tokens via single-owner AppProvider when receiving direct EventBus theme intents", () => {
    globalThis.BroadcastChannel = createMockBroadcastChannel();
    let exposed = null;

    function DirectTokenViewer() {
      const { actions } = useApp();
      const tokens = useThemeTokens();
      exposed = { actions, tokens };
      return (
        <div>
          <div data-testid="isolated-pri">{tokens.V.pri}</div>
          <div data-testid="isolated-name">{tokens.t.name}</div>
        </div>
      );
    }

    const { getByTestId } = render(
      <AppProvider>
        <ThemeProvider>
          <DirectTokenViewer />
        </ThemeProvider>
      </AppProvider>
    );

    const bus = exposed.actions.getEventBus();
    const initialName = getByTestId("isolated-name").textContent;
    act(() => {
      bus.dispatchIntent("SET_PALETTE", { palette: "amber" });
    });
    expect(getByTestId("isolated-name").textContent).not.toBe(initialName);

    act(() => {
      bus.dispatchIntent("SET_THEME_COLOR", {
        key: "pri",
        value: "#00ff88",
      });
    });
    expect(getByTestId("isolated-pri").textContent).toBe("#00ff88");
  });

  it("normalizes hyphenated Ktheme IDs and rejects unknown remote theme intents over BroadcastChannel in mobile and desktop views", () => {
    const MockChannel = createMockBroadcastChannel();
    globalThis.BroadcastChannel = MockChannel;
    let mobileTab = null;
    let desktopTab = null;

    function MobileAndDesktopView({ prefix, isDesktop, onExpose }) {
      const { state, actions } = useApp();
      const tokens = useThemeTokens();
      if (onExpose) onExpose({ state, actions, tokens });
      return (
        <div>
          <div data-testid={`${prefix}-layout`}>{state.layout}</div>
          <div data-testid={`${prefix}-palette`}>{state.palette}</div>
          {isDesktop ? <FloatersDesktop /> : <ScreenBody />}
        </div>
      );
    }

    const { getByTestId } = render(
      <div>
        <AppProvider>
          <FocusStackProvider>
            <ThemeProvider>
              <MobileAndDesktopView
                prefix="mobile"
                isDesktop={false}
                onExpose={(v) => {
                  mobileTab = v;
                }}
              />
            </ThemeProvider>
          </FocusStackProvider>
        </AppProvider>
        <AppProvider>
          <FocusStackProvider>
            <ThemeProvider>
              <MobileAndDesktopView
                prefix="desktop"
                isDesktop={true}
                onExpose={(v) => {
                  desktopTab = v;
                }}
              />
            </ThemeProvider>
          </FocusStackProvider>
        </AppProvider>
      </div>
    );

    const externalChannel = new MockChannel(EVENT_BUS_CHANNEL_NAME);

    // Hyphenated Ktheme IDs normalize to canonical snake_case in both mobile & desktop
    act(() => {
      externalChannel.postMessage({
        type: "SET_LAYOUT",
        payload: { layout: "retro-os" },
        origin: "local",
        sourceId: "external-frame",
      });
      externalChannel.postMessage({
        type: "SET_PALETTE",
        payload: { palette: "pipboy-amber" },
        origin: "local",
        sourceId: "external-frame",
      });
    });

    expect(getByTestId("mobile-layout").textContent).toBe("retro_os");
    expect(getByTestId("mobile-palette").textContent).toBe("pipboy_amber");
    expect(getByTestId("desktop-layout").textContent).toBe("retro_os");
    expect(getByTestId("desktop-palette").textContent).toBe("pipboy_amber");

    // Unknown remote theme keys leave state unchanged with zero uncaught errors
    act(() => {
      externalChannel.postMessage({
        type: "SET_LAYOUT",
        payload: { layout: "nonexistent_theme" },
        origin: "local",
        sourceId: "external-frame",
      });
      externalChannel.postMessage({
        type: "SET_PALETTE",
        payload: { palette: "nonexistent_theme" },
        origin: "local",
        sourceId: "external-frame",
      });
    });

    expect(getByTestId("mobile-layout").textContent).toBe("retro_os");
    expect(getByTestId("mobile-palette").textContent).toBe("pipboy_amber");
    expect(getByTestId("desktop-layout").textContent).toBe("retro_os");
    expect(getByTestId("desktop-palette").textContent).toBe("pipboy_amber");
    expect(mobileTab.state.layout).toBe("retro_os");
    expect(desktopTab.state.palette).toBe("pipboy_amber");

    externalChannel.close();
  });

  it("does not re-subscribe or unsubscribe EventBus listeners during React state re-renders", () => {
    globalThis.BroadcastChannel = createMockBroadcastChannel();
    const subscribeSpy = vi.spyOn(EventBus.prototype, "subscribe");
    const unsubscribeSpy = vi.spyOn(EventBus.prototype, "unsubscribe");
    let exposed = null;

    const { unmount } = render(
      <AppProvider>
        <ThemeProvider>
          <ThemeSyncHarness
            prefix="stable"
            onExpose={(val) => {
              exposed = val;
            }}
          />
        </ThemeProvider>
      </AppProvider>
    );

    expect(subscribeSpy).toHaveBeenCalledTimes(1);
    expect(unsubscribeSpy).toHaveBeenCalledTimes(0);

    // Trigger multiple state updates and re-renders
    act(() => {
      exposed.actions.setScreen("Radar");
      exposed.actions.setDense(true);
      exposed.actions.setPalette("amber");
      exposed.actions.setLayout("retro-os");
      exposed.actions.notify("State updated");
    });

    expect(subscribeSpy).toHaveBeenCalledTimes(1);
    expect(unsubscribeSpy).toHaveBeenCalledTimes(0);

    unmount();
    expect(unsubscribeSpy).toHaveBeenCalledTimes(1);

    subscribeSpy.mockRestore();
    unsubscribeSpy.mockRestore();
  });

  it("renders GlobalErrorBoundary recovery UI instead of a blank screen on unexpected render errors", () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    function CrashingView() {
      throw new Error("Simulated DeviceFrame crash");
    }

    const { getByText } = render(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <GlobalErrorBoundary>
              <CrashingView />
            </GlobalErrorBoundary>
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    expect(getByText("SCREEN EXECUTION EXCEPTION")).toBeTruthy();
    expect(getByText("Simulated DeviceFrame crash")).toBeTruthy();
    expect(getByText("RETRY SCREEN EXECUTION")).toBeTruthy();

    consoleErrorSpy.mockRestore();
  });

  it("executes SystemDialog button pick callbacks on click, Enter, and Space with toast suppression, error safety, and follow-up dialogs", () => {
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const clickPick = vi.fn();
    const enterPick = vi.fn();
    const spacePick = vi.fn();
    let exposed = null;

    function CustomDialogHarness() {
      const { state, actions } = useApp();
      exposed = { state, actions };
      return (
        <div>
          <div data-testid="dlg-open">{state.dialog ? "OPEN" : "NONE"}</div>
          <div data-testid="dlg-toast">{state.toast}</div>
          <SystemDialog />
        </div>
      );
    }

    const { getByTestId, getByText } = render(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <CustomDialogHarness />
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    // 1. Click activation with follow-up dialog & toast suppression
    act(() => {
      exposed.actions.setDialog({
        icon: "banknote",
        kind: "CUSTOM FLOW",
        title: "Step One",
        body: "First step dialog",
        buttons: [
          {
            label: "NEXT STEP",
            primary: true,
            pick: () => {
              clickPick();
              exposed.actions.setDialog({
                icon: "check",
                kind: "FOLLOW UP",
                title: "Step Two",
                body: "Follow-up dialog opened by pick",
                buttons: [{ label: "DONE", primary: true }],
              });
            },
          },
        ],
      });
    });

    fireEvent.click(getByText("NEXT STEP"));
    expect(clickPick).toHaveBeenCalledTimes(1);
    expect(getByTestId("dlg-open").textContent).toBe("OPEN");
    expect(getByText("Step Two")).toBeTruthy();
    expect(getByTestId("dlg-toast").textContent).toBe("");

    const logs = exposed.actions.getEventBus().getLogs();
    const lastAction = logs[logs.length - 1];
    expect(lastAction.type).toBe("DIALOG_ACTION");
    expect(lastAction.payload.suppressToast).toBe(true);
    expect(typeof lastAction.payload.dialogKey).toBe("string");

    // 2. Enter key activation
    act(() => {
      exposed.actions.setDialog({
        icon: "send",
        kind: "KEYBOARD TEST",
        title: "Enter Dialog",
        body: "Trigger with Enter",
        buttons: [
          {
            label: "RUN ENTER",
            pick: () => {
              enterPick();
              exposed.actions.notify("Enter callback ran");
            },
          },
        ],
      });
    });
    fireEvent.keyDown(getByText("RUN ENTER"), { key: "Enter" });
    expect(enterPick).toHaveBeenCalledTimes(1);
    expect(getByTestId("dlg-open").textContent).toBe("NONE");
    expect(getByTestId("dlg-toast").textContent).toBe("Enter callback ran");

    // 3. Space key activation
    act(() => {
      exposed.actions.setDialog({
        icon: "send",
        kind: "KEYBOARD TEST",
        title: "Space Dialog",
        body: "Trigger with Space",
        buttons: [
          {
            label: "RUN SPACE",
            pick: () => {
              spacePick();
              exposed.actions.notify("Space callback ran");
            },
          },
        ],
      });
    });
    fireEvent.keyDown(getByText("RUN SPACE"), { key: " " });
    expect(spacePick).toHaveBeenCalledTimes(1);
    expect(getByTestId("dlg-open").textContent).toBe("NONE");
    expect(getByTestId("dlg-toast").textContent).toBe("Space callback ran");

    // 4. Failing pick callback still closes dialog cleanly without crashing
    act(() => {
      exposed.actions.setDialog({
        icon: "shield-alert",
        kind: "ERROR TEST",
        title: "Throwing Dialog",
        body: "Callback throws",
        buttons: [
          {
            label: "THROW ERROR",
            pick: () => {
              throw new Error("Simulated callback failure");
            },
          },
        ],
      });
    });
    fireEvent.click(getByText("THROW ERROR"));
    expect(getByTestId("dlg-open").textContent).toBe("NONE");
    expect(consoleErrorSpy).toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  it("opens BlockKeypad for buy and send flows in Transactions and synchronizes shared balance with MenuBar", () => {
    let exposed = null;

    function BalanceSyncHarness() {
      const { state, actions } = useApp();
      exposed = { state, actions };
      return (
        <div>
          <div data-testid="shared-balance">{state.lindenBalance}</div>
          <div data-testid="shared-toast">{state.toast}</div>
          <MenuBar />
          <Transactions />
          <SystemDialog />
        </div>
      );
    }

    const { getByTestId, getByText, getByLabelText } = render(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <BalanceSyncHarness />
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    act(() => {
      exposed.actions.setDevice("desk");
    });

    // Initial balance is unified across MenuBar and Transactions
    expect(getByTestId("shared-balance").textContent).toBe("4250");
    expect(getByText(/L\$ 4,250\s+·\s+Heliotrope/)).toBeTruthy();

    // Buy flow opens official LindeX web portal handoff (no mock rate/card or fake local minting)
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    fireEvent.click(getByLabelText("Buy Linden Dollars"));
    expect(getByText("Buy Linden Dollars via LindeX")).toBeTruthy();
    expect(
      getByText(/https:\/\/secondlife\.com\/my\/lindex\/buy\.php/)
    ).toBeTruthy();
    fireEvent.click(getByText("OPEN LINDEX PORTAL"));
    expect(openSpy).toHaveBeenCalledWith(
      "https://secondlife.com/my/lindex/buy.php",
      "_blank",
      "noopener,noreferrer"
    );
    expect(getByTestId("shared-balance").textContent).toBe("4250");
    expect(getByTestId("shared-toast").textContent).toBe(
      "Opened official LindeX web portal"
    );

    // Web transaction history handoff
    fireEvent.click(getByLabelText("Open web transaction history"));
    expect(getByText("Second Life Web Transaction History")).toBeTruthy();
    fireEvent.click(getByText("OPEN WEB HISTORY"));
    expect(openSpy).toHaveBeenCalledWith(
      "https://accounts.secondlife.com/transaction_history",
      "_blank",
      "noopener,noreferrer"
    );
    openSpy.mockRestore();

    // Send flow via BlockKeypad
    fireEvent.click(getByLabelText("Send Linden Dollars"));
    fireEvent.click(getByText("CUSTOM AMOUNT (KEYPAD)..."));
    expect(getByText("SEND LINDEN DOLLARS")).toBeTruthy();

    fireEvent.click(getByText("CONFIRM"));
    expect(getByTestId("shared-balance").textContent).toBe("4150");
    expect(getByText(/L\$ 4,150\s+·\s+Heliotrope/)).toBeTruthy();
    expect(getByTestId("shared-toast").textContent).toBe(
      "Sent L$ 100 to recipient"
    );
  });

  it("supports dynamic Parcel sale status, Buy Land, and Buy Pass flows with balance checks", () => {
    let exposed = null;

    function ParcelCommerceHarness() {
      const { state, actions } = useApp();
      exposed = { state, actions };
      return (
        <div>
          <div data-testid="parcel-balance">{state.lindenBalance}</div>
          <div data-testid="parcel-toast">{state.toast}</div>
          <Parcel />
          <SystemDialog />
        </div>
      );
    }

    const { getByTestId, getByText, getByLabelText } = render(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <ParcelCommerceHarness />
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    // Expand collapsed Ownership & Access accordion first
    fireEvent.click(
      getByTestId("parcel-section-toggle-parcel_ownership_access")
    );

    // Default For Sale state exposes Buy Land
    expect(getByText("For sale · L$ 2,500")).toBeTruthy();
    fireEvent.click(getByLabelText("Buy Land"));
    fireEvent.click(getByText("CONFIRM BUY LAND (L$ 2,500)"));
    expect(getByTestId("parcel-balance").textContent).toBe("1750");
    expect(getByText("Owned by you")).toBeTruthy();

    // Switch to Access Pass state and buy a pass
    fireEvent.click(getByLabelText("Preview access pass state"));
    fireEvent.click(getByLabelText("Buy Parcel Pass"));
    fireEvent.click(getByText("CONFIRM BUY PASS (L$ 150)"));
    expect(getByTestId("parcel-balance").textContent).toBe("1600");
    expect(getByTestId("parcel-toast").textContent).toBe(
      "Parcel pass purchased (L$ 150 for 2h)"
    );
    expect(exposed.state.lindenBalance).toBe(1600);
  });

  it("executes payment, mute, and contact pick callbacks and checks insufficient funds", () => {
    let exposed = null;

    function MultiScreenHarness() {
      const { state, actions } = useApp();
      exposed = { state, actions };
      return (
        <div>
          <div data-testid="multi-balance">{state.lindenBalance}</div>
          <div data-testid="multi-toast">{state.toast}</div>
          <Friends />
          <Objects />
          <MuteList />
          <ContactsScreen />
          <SystemDialog />
        </div>
      );
    }

    const { getByTestId, getByText, getByLabelText, getAllByLabelText } =
      render(
        <AppProvider>
          <FocusStackProvider>
            <ThemeProvider>
              <MultiScreenHarness />
            </ThemeProvider>
          </FocusStackProvider>
        </AppProvider>
      );

    // Friends payment deducts shared balance (expand collapsed card disclosure first)
    fireEvent.click(getByTestId("friend-card-toggle-fr-1"));
    const payFriendBtn = getAllByLabelText(/^Pay /)[0];
    fireEvent.click(payFriendBtn);
    fireEvent.click(getByText("PAY L$ 100"));
    expect(getByTestId("multi-balance").textContent).toBe("4150");
    expect(getByTestId("multi-toast").textContent).toMatch(/^Paid L\$ 100 to /);

    // Insufficient funds check
    act(() => {
      exposed.actions.setLindenBalance(25);
    });
    fireEvent.click(payFriendBtn);
    fireEvent.click(getByText("PAY L$ 50"));
    expect(getByTestId("multi-balance").textContent).toBe("25");
    expect(getByTestId("multi-toast").textContent).toBe(
      "Insufficient L$ balance"
    );

    // MuteList BLOCK BY NAME callback executes
    fireEvent.click(getByLabelText("Add new block rule"));
    fireEvent.click(getByText("BLOCK BY NAME..."));
    expect(getByTestId("multi-toast").textContent).toBe("Added new block rule");

    // ContactsScreen SAVE SAMPLE CONTACT callback executes
    fireEvent.click(getByLabelText("Add on-device contact"));
    fireEvent.click(getByText("SAVE SAMPLE CONTACT"));
    expect(getByTestId("multi-toast").textContent).toBe(
      "Saved on-device contact: Ari Solis"
    );
  });
});
