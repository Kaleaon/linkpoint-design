import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useAppState,
  TELEMETRY_PAUSED_STORAGE_KEY,
  LINKPOINT_PREFS_KEY,
} from "../useAppState.js";
import { PRIMARY_LAYOUT_KEYS } from "../../theme/layouts.js";

describe("useAppState hook - Balance Polling & Sync", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("initializes balance state with default values", () => {
    const { result } = renderHook(() => useAppState());
    expect(result.current.state.lindenBalance).toBe(4250);
    expect(result.current.state.exchangeRate).toBe(248.5);
    expect(result.current.state.lastSyncedAt).toBeInstanceOf(Date);
  });

  it("updates lastSyncedAt during 30-second background polling interval", () => {
    const { result } = renderHook(() => useAppState());
    const initialSyncedAt = result.current.state.lastSyncedAt;

    act(() => {
      vi.advanceTimersByTime(30000);
    });

    expect(result.current.state.lastSyncedAt.getTime()).toBeGreaterThanOrEqual(
      initialSyncedAt.getTime()
    );
  });

  it("cleans up background polling interval timer on unmount", () => {
    const clearIntervalSpy = vi.spyOn(globalThis, "clearInterval");
    const { unmount } = renderHook(() => useAppState());

    unmount();

    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it("manually syncs balance when refreshBalance action is called", () => {
    const { result } = renderHook(() => useAppState());
    const initialTime = result.current.state.lastSyncedAt;

    act(() => {
      vi.advanceTimersByTime(5000);
      result.current.actions.refreshBalance();
    });

    expect(result.current.state.lastSyncedAt.getTime()).toBeGreaterThan(
      initialTime.getTime()
    );
    expect(result.current.state.toast).toContain("Balance synced: L$ 4,250");
  });
});

describe("useAppState hook - Centralized Recovery State Machine & Auto-Reconnection", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("initializes recovery state machine properties with default values", () => {
    const { result } = renderHook(() => useAppState());
    expect(result.current.state.recoveryState).toBe("idle");
    expect(result.current.state.reconnectAttempts).toBe(0);
    expect(result.current.state.nextRetryDelay).toBe(1000);
    expect(result.current.state.asyncQueryState).toBeDefined();
    expect(result.current.state.asyncQueryState.search).toEqual({
      status: "idle",
      loading: false,
      error: null,
    });
    expect(result.current.state.asyncQueryState.inventory).toEqual({
      status: "idle",
      loading: false,
      error: null,
    });
  });

  it("triggers recovery and executes exponential backoff reconnect attempts when server drops", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.triggerRecovery("Test server disconnect");
    });

    expect(result.current.state.recoveryState).toBe("detecting");
    expect(result.current.state.toast).toContain("Test server disconnect");

    // Advance 500ms to trigger first reconnect attempt
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current.state.recoveryState).toBe("recovered");
    expect(result.current.state.reconnectAttempts).toBe(0);
    expect(result.current.state.toast).toContain(
      "Reconnected to OpenSim local grid"
    );
  });

  it("handles reconnection failure and transitions to failed state after max retries when offline without per-attempt toasts", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.toggleOfflineGrid(); // Set offlineRunning = false
    });

    // Let the initial stop toast expire so we can observe intermediate retry attempts
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(result.current.state.toast).toBe("");

    act(() => {
      result.current.actions.attemptReconnection(1);
    });

    expect(result.current.state.recoveryState).toBe("reconnecting");
    expect(result.current.state.reconnectAttempts).toBe(1);
    expect(result.current.state.toast).toBe("");

    // Advance timers for backoff retries 1->2->3->4 (no per-attempt global toasts)
    const backoffDelays = [1000, 2000, 4000];
    backoffDelays.forEach((delay, idx) => {
      act(() => {
        vi.advanceTimersByTime(delay);
      });
      expect(result.current.state.recoveryState).toBe("reconnecting");
      expect(result.current.state.reconnectAttempts).toBe(idx + 2);
      expect(result.current.state.toast).toBe("");
    });

    // Attempt 4 -> Attempt 5 (final failure emits a plain-language milestone toast)
    act(() => {
      vi.advanceTimersByTime(8000);
    });

    expect(result.current.state.recoveryState).toBe("failed");
    expect(result.current.state.reconnectAttempts).toBe(5);
    expect(result.current.state.toast).toContain("5 attempts");
    expect(result.current.state.toast).not.toContain("[Recovery");
    expect(
      result.current.state.consoleLogs.some((l) =>
        l.msg.includes("Max reconnection attempts")
      )
    ).toBe(true);
    for (let attempt = 1; attempt <= 5; attempt++) {
      expect(
        result.current.state.consoleLogs.some((l) =>
          l.msg.includes(`Auto-reconnect attempt #${attempt}`)
        )
      ).toBe(true);
    }
  });

  it("records user shutdown intent in toggleOfflineGrid and keeps health checks paused past 3000ms", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.toggleOfflineGrid();
    });

    expect(result.current.state.offlineRunning).toBe(false);
    expect(result.current.state.recoveryState).toBe("stopped");
    expect(result.current.state.toast).toContain("stopped");
    expect(result.current.state.toast).not.toContain("[Recovery");

    // Advance past toast clear (2200ms) and multiple 3000ms health check intervals
    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(result.current.state.offlineRunning).toBe(false);
    expect(result.current.state.recoveryState).toBe("stopped");
    expect(result.current.state.reconnectAttempts).toBe(0);
    expect(result.current.state.toast).toBe("");
  });

  it("cancels recovery sequence to cancelled state and keeps polling paused past multiple 3000ms intervals", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.toggleOfflineGrid();
    });

    act(() => {
      result.current.actions.triggerRecovery("Testing cancellation");
    });
    expect(result.current.state.toast).toContain("Testing cancellation");
    expect(result.current.state.toast).not.toContain("[Recovery");

    act(() => {
      result.current.actions.cancelRecovery();
    });

    expect(result.current.state.recoveryState).toBe("cancelled");
    expect(result.current.state.reconnectAttempts).toBe(0);
    expect(result.current.state.toast).toContain("Auto-reconnection cancelled");
    expect(result.current.state.toast).not.toContain("[Recovery");

    // Advance past toast clear and multiple 3000ms polling intervals
    act(() => {
      vi.advanceTimersByTime(10000);
    });

    expect(result.current.state.recoveryState).toBe("cancelled");
    expect(result.current.state.reconnectAttempts).toBe(0);
    expect(result.current.state.toast).toBe("");
  });

  it("supports atomic manual retry from stopped state and succeeds on attempt 1 without false failures", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.toggleOfflineGrid();
    });
    expect(result.current.state.offlineRunning).toBe(false);
    expect(result.current.state.recoveryState).toBe("stopped");

    const logCountBeforeRetry = result.current.state.consoleLogs.length;

    act(() => {
      result.current.actions.retryReconnection();
    });

    expect(result.current.state.offlineRunning).toBe(true);
    expect(result.current.state.recoveryState).toBe("recovered");
    expect(result.current.state.reconnectAttempts).toBe(0);
    expect(result.current.state.toast).toContain(
      "Reconnected to OpenSim local grid"
    );
    expect(result.current.state.toast).not.toContain("[Recovery");

    const retryLogs =
      result.current.state.consoleLogs.slice(logCountBeforeRetry);
    expect(retryLogs.some((l) => l.msg.includes("failed"))).toBe(false);
    expect(
      retryLogs.some((l) =>
        l.msg.includes("Reconnection successful on attempt #1")
      )
    ).toBe(true);

    // Post-recovery reset timer transitions back to idle after 2000ms
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.state.recoveryState).toBe("idle");
  });

  it("cancels the post-recovery reset timeout safely when stopped or cancelled within 2000ms", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.attemptReconnection(1);
    });
    expect(result.current.state.recoveryState).toBe("recovered");

    // Stop server before the 2000ms post-recovery reset timer fires
    act(() => {
      vi.advanceTimersByTime(1000);
      result.current.actions.toggleOfflineGrid();
    });
    expect(result.current.state.recoveryState).toBe("stopped");

    // Advance past the original 2000ms timer and 3000ms poller interval
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.state.recoveryState).toBe("stopped");
    expect(result.current.state.offlineRunning).toBe(false);
  });

  it("emits events to subscribers through event bus when recovery events occur", () => {
    const { result } = renderHook(() => useAppState());
    const eventHandler = vi.fn();

    act(() => {
      result.current.actions.subscribeRecoveryEvent(eventHandler);
    });

    act(() => {
      result.current.actions.triggerRecovery("Event bus test");
    });

    expect(eventHandler).toHaveBeenCalled();
    const lastEvent = eventHandler.mock.calls[0][0];
    expect(lastEvent.type).toBe("RECOVERY_STARTED");
    expect(lastEvent.reason).toBe("Event bus test");
  });

  it("manages async query timeout and injects recovery fallback state", async () => {
    const { result } = renderHook(() => useAppState());

    let queryPromise;
    act(() => {
      queryPromise = result.current.actions.runAsyncQuery(
        "search",
        () => new Promise((resolve) => setTimeout(resolve, 5000)),
        2000
      );
    });

    expect(result.current.state.asyncQueryState.search.status).toBe("loading");

    // Advance timer past timeout limit (2000ms)
    act(() => {
      vi.advanceTimersByTime(2500);
    });

    await expect(queryPromise).rejects.toThrow("Query timed out");
    expect(result.current.state.asyncQueryState.search.status).toBe("timeout");
    expect(result.current.state.toast).toContain("query timed out");
  });
});

describe("useAppState hook - cycleLayout canonical keys", () => {
  it("cycles through PRIMARY_LAYOUT_KEYS in order and wraps without legacy aliases", () => {
    const { result } = renderHook(() => useAppState());
    expect(result.current.state.layout).toBe(PRIMARY_LAYOUT_KEYS[0]);

    const visited = [result.current.state.layout];
    for (let i = 1; i < PRIMARY_LAYOUT_KEYS.length; i++) {
      act(() => {
        result.current.actions.cycleLayout();
      });
      visited.push(result.current.state.layout);
    }

    expect(visited).toEqual(PRIMARY_LAYOUT_KEYS);

    // Next cycle wraps back to the first canonical layout
    act(() => {
      result.current.actions.cycleLayout();
    });
    expect(result.current.state.layout).toBe(PRIMARY_LAYOUT_KEYS[0]);
  });

  it("normalizes legacy aliases on setLayout and advances to the next canonical layout", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.setLayout("sweep");
    });
    expect(result.current.state.layout).toBe("lcars");

    act(() => {
      result.current.actions.cycleLayout();
    });
    expect(result.current.state.layout).toBe("metro");
  });

  it("rejects unknown layout keys on setLayout and continues cycling canonical layouts", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.setLayout("unknown_layout_key");
    });
    expect(result.current.state.layout).toBe(PRIMARY_LAYOUT_KEYS[0]);

    act(() => {
      result.current.actions.cycleLayout();
    });
    expect(result.current.state.layout).toBe(PRIMARY_LAYOUT_KEYS[1]);
  });
});

describe("useAppState hook - telemetryPaused preference & reduced-motion default", () => {
  const originalMatchMedia = window.matchMedia;

  const mockReducedMotion = (matches) => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  };

  beforeEach(() => {
    localStorage.clear();
    mockReducedMotion(false);
  });

  afterEach(() => {
    localStorage.clear();
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it("defaults telemetryPaused to false when reduced motion is off and no override is saved", () => {
    const { result } = renderHook(() => useAppState());
    expect(result.current.state.telemetryPaused).toBe(false);
    expect(result.current.state.toggles.telemetryPaused).toBe(false);
  });

  it("defaults telemetryPaused to true when prefers-reduced-motion: reduce matches and no override is saved", () => {
    mockReducedMotion(true);
    const { result } = renderHook(() => useAppState());
    expect(result.current.state.telemetryPaused).toBe(true);
    expect(result.current.state.toggles.telemetryPaused).toBe(true);
  });

  it("honors an explicit saved localStorage override even when prefers-reduced-motion: reduce matches", () => {
    mockReducedMotion(true);
    localStorage.setItem(TELEMETRY_PAUSED_STORAGE_KEY, "false");
    const { result } = renderHook(() => useAppState());
    expect(result.current.state.telemetryPaused).toBe(false);
    expect(result.current.state.toggles.telemetryPaused).toBe(false);
  });

  it("honors an explicit saved toggle inside LINKPOINT_PREFS_KEY", () => {
    mockReducedMotion(false);
    localStorage.setItem(
      LINKPOINT_PREFS_KEY,
      JSON.stringify({ toggles: { telemetryPaused: true } })
    );
    const { result } = renderHook(() => useAppState());
    expect(result.current.state.telemetryPaused).toBe(true);
  });

  it("persists telemetryPaused and announces state changes when toggled", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.toggleTelemetryPaused();
    });

    expect(result.current.state.telemetryPaused).toBe(true);
    expect(result.current.state.toggles.telemetryPaused).toBe(true);
    expect(localStorage.getItem(TELEMETRY_PAUSED_STORAGE_KEY)).toBe("true");
    expect(result.current.state.announcement).toBe("Live telemetry paused");

    act(() => {
      result.current.actions.toggleSetting("telemetryPaused");
    });

    expect(result.current.state.telemetryPaused).toBe(false);
    expect(result.current.state.toggles.telemetryPaused).toBe(false);
    expect(localStorage.getItem(TELEMETRY_PAUSED_STORAGE_KEY)).toBe("false");
    expect(result.current.state.announcement).toBe("Live telemetry resumed");
  });
});

describe("useAppState hook - invWearSelected", () => {
  it("adds 'worn' to selected items while preserving existing tags, resets selection, and shows toast", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.toggleInvSelectedItem("Sunset Lamp v3");
      result.current.actions.toggleInvSelectedItem("Brass Panel 512");
    });

    expect(result.current.state.invSelectMode).toBe(true);
    expect(result.current.state.invSelected).toEqual([
      "Sunset Lamp v3",
      "Brass Panel 512",
    ]);

    act(() => {
      result.current.actions.invWearSelected();
    });

    const sunsetLamp = result.current.state.invItems.find(
      (item) => item.name === "Sunset Lamp v3"
    );
    const brassPanel = result.current.state.invItems.find(
      (item) => item.name === "Brass Panel 512"
    );
    const roofKit = result.current.state.invItems.find(
      (item) => item.name === "Roof Kit (unpacked)"
    );

    expect(sunsetLamp.tags).toEqual(["recent", "worn"]);
    expect(brassPanel.tags).toEqual(["recent", "worn"]);
    expect(roofKit.tags).toEqual(["recent"]);
    expect(result.current.state.invSelected).toEqual([]);
    expect(result.current.state.invSelectMode).toBe(false);
    expect(result.current.state.toast).toBe("Equipped 2 selected items");
  });

  it("does not duplicate 'worn' tag on already-worn items", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.toggleInvSelectedItem("Urban Jacket");
      result.current.actions.toggleInvSelectedItem("Work Boots");
    });

    act(() => {
      result.current.actions.invWearSelected();
    });

    const jacket = result.current.state.invItems.find(
      (item) => item.name === "Urban Jacket"
    );
    const boots = result.current.state.invItems.find(
      (item) => item.name === "Work Boots"
    );

    expect(jacket.tags).toEqual(["worn"]);
    expect(boots.tags).toEqual(["worn", "recent"]);
    expect(jacket.tags.filter((t) => t === "worn")).toHaveLength(1);
    expect(boots.tags.filter((t) => t === "worn")).toHaveLength(1);
  });

  it("skips system folders and custom folders even if passed to invSelected", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.invCreateFolder("My Outfits", "Inventory");
    });

    act(() => {
      result.current.actions.toggleInvSelectedItem("Objects");
      result.current.actions.toggleInvSelectedItem("My Outfits");
      result.current.actions.toggleInvSelectedItem("Sunset Lamp v3");
    });

    act(() => {
      result.current.actions.invWearSelected();
    });

    const objectsFolder = result.current.state.invItems.find(
      (item) => item.name === "Objects"
    );
    const customFolder = result.current.state.invItems.find(
      (item) => item.name === "My Outfits"
    );
    const sunsetLamp = result.current.state.invItems.find(
      (item) => item.name === "Sunset Lamp v3"
    );

    expect(objectsFolder.tags).toEqual([]);
    expect(customFolder.tags).toEqual([]);
    expect(sunsetLamp.tags).toContain("worn");
  });

  it("treats empty selection as a no-op", () => {
    const { result } = renderHook(() => useAppState());
    const initialTags = result.current.state.invItems.map((item) => ({
      name: item.name,
      tags: [...item.tags],
    }));

    act(() => {
      result.current.actions.invWearSelected();
    });

    const afterTags = result.current.state.invItems.map((item) => ({
      name: item.name,
      tags: [...item.tags],
    }));

    expect(afterTags).toEqual(initialTags);
    expect(result.current.state.invSelected).toEqual([]);
    expect(result.current.state.invSelectMode).toBe(false);
    expect(result.current.state.toast || "").not.toContain("Equipped");
  });
});

describe("useAppState hook - invAddSelected and Wear vs Add semantics", () => {
  it("invAddSelected stacks worn state without removing other worn items in the same category", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.invWearItem("Sunset Lamp v3");
    });

    // Sunset Lamp v3 (objects) is now worn; Add Roof Kit (unpacked) (objects) via multi-select
    act(() => {
      result.current.actions.toggleInvSelectedItem("Roof Kit (unpacked)");
    });
    act(() => {
      result.current.actions.invAddSelected();
    });

    const lamp = result.current.state.invItems.find(
      (i) => i.name === "Sunset Lamp v3"
    );
    const roofKit = result.current.state.invItems.find(
      (i) => i.name === "Roof Kit (unpacked)"
    );
    expect(lamp.tags).toContain("worn");
    expect(roofKit.tags).toContain("worn");
    expect(result.current.state.toast).toBe("Added 1 selected item");
  });

  it("invWearItem replaces worn items in the same asset category while preserving other categories", () => {
    const { result } = renderHook(() => useAppState());

    act(() => {
      result.current.actions.invWearItem("Work Boots");
    });

    const boots = result.current.state.invItems.find(
      (i) => i.name === "Work Boots"
    );
    const jacket = result.current.state.invItems.find(
      (i) => i.name === "Urban Jacket"
    );
    const mesh = result.current.state.invItems.find(
      (i) => i.name === "Ruth Classic Mesh"
    );
    expect(boots.tags).toContain("worn");
    expect(jacket.tags).not.toContain("worn");
    expect(mesh.tags).toContain("worn");
  });
});
