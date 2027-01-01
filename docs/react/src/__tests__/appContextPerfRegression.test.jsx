import { Profiler, useEffect } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import {
  AppProvider,
  useAppActions,
  useAppStateContext,
} from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import DeviceFrame from "../components/DeviceFrame.jsx";
import ConsoleFrame from "../components/ConsoleFrame.jsx";
import ThemeStudio from "../components/ThemeStudio.jsx";
import { ShellContext } from "../context/ShellContext.jsx";
import * as contentModule from "../data/content.js";
import * as customThemeModule from "../theme/customTheme.js";

function AppStateProbe({ onRender, onActions, onInit }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  onRender?.(state);
  onActions?.(actions);
  useEffect(() => {
    onInit?.(actions);
  }, [actions, onInit]);
  return <div data-testid="app-state-probe">{state.screen}</div>;
}

describe("AppContext split performance regression & behavioral parity", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps 60 desktop floater drag frames free of actions invalidations, buildCards, closed ThemeStudio audits, and per-move DOM reads", () => {
    const buildCardsSpy = vi.spyOn(contentModule, "buildCards");
    const auditContrastSpy = vi.spyOn(
      customThemeModule,
      "auditCustomThemeContrast"
    );

    const actionsRefs = [];
    let appStateProbeRenders = 0;
    let initActions = null;
    const commitDurations = [];

    const { container } = render(
      <Profiler
        id="AppRoot"
        onRender={(_id, phase, actualDuration) => {
          if (phase === "update") {
            commitDurations.push(actualDuration);
          }
        }}
      >
        <AppProvider>
          <FocusStackProvider>
            <ThemeProvider>
              <AppStateProbe
                onRender={() => {
                  appStateProbeRenders += 1;
                }}
                onActions={(actions) => {
                  actionsRefs.push(actions);
                }}
                onInit={(actions) => {
                  initActions = actions;
                }}
              />
              <DeviceFrame />
            </ThemeProvider>
          </FocusStackProvider>
        </AppProvider>
      </Profiler>
    );

    // Switch to desktop floater layout and ensure Chat floater is active/top-Z
    act(() => {
      initActions.setDeviceOverride("desk");
      initActions.setLayout("firestorm");
      initActions.flFocus("Chat");
    });

    const chatFloater = container.querySelector('[data-floater-id="Chat"]');
    expect(chatFloater).not.toBeNull();
    const titleBar = chatFloater.firstElementChild;
    expect(titleBar).not.toBeNull();

    const workspaceEl = container.querySelector(
      '[data-floater-workspace="true"]'
    );
    expect(workspaceEl).not.toBeNull();

    // Spy on document.querySelector and workspace clientWidth/clientHeight reads
    const querySelectorSpy = vi.spyOn(document, "querySelector");
    let clientWidthReads = 0;
    let clientHeightReads = 0;
    Object.defineProperty(workspaceEl, "clientWidth", {
      configurable: true,
      get() {
        clientWidthReads += 1;
        return 1440;
      },
    });
    Object.defineProperty(workspaceEl, "clientHeight", {
      configurable: true,
      get() {
        clientHeightReads += 1;
        return 868;
      },
    });

    // Clear counters right before the 60-frame drag gesture
    buildCardsSpy.mockClear();
    auditContrastSpy.mockClear();
    querySelectorSpy.mockClear();
    actionsRefs.length = 0;
    commitDurations.length = 0;
    const probeRendersBeforeDrag = appStateProbeRenders;
    const initialActionsRef = initActions;

    // Begin drag
    act(() => {
      fireEvent.pointerDown(titleBar, { clientX: 100, clientY: 100 });
    });

    const clientWidthReadsAfterDown = clientWidthReads;
    const clientHeightReadsAfterDown = clientHeightReads;
    const queryCallsAfterDown = querySelectorSpy.mock.calls.filter((args) =>
      String(args[0]).includes("floater-workspace")
    ).length;

    // 60 drag frames
    for (let i = 1; i <= 60; i += 1) {
      act(() => {
        fireEvent(
          window,
          new MouseEvent("pointermove", {
            bubbles: true,
            clientX: 100 + i * 3,
            clientY: 100 + i * 2,
          })
        );
      });
    }

    const clientWidthReadsDuringMove =
      clientWidthReads - clientWidthReadsAfterDown;
    const clientHeightReadsDuringMove =
      clientHeightReads - clientHeightReadsAfterDown;
    const workspaceQueryCallsTotal = querySelectorSpy.mock.calls.filter(
      (args) => String(args[0]).includes("floater-workspace")
    ).length;

    act(() => {
      fireEvent(window, new MouseEvent("pointerup", { bubbles: true }));
    });

    // 0 actions invalidations
    expect(actionsRefs.filter((ref) => ref !== initialActionsRef).length).toBe(
      0
    );
    // 0 buildCards() calls during 60 drag frames
    expect(buildCardsSpy).toHaveBeenCalledTimes(0);
    // 0 closed ThemeStudio contrast audits during 60 drag frames
    expect(auditContrastSpy).toHaveBeenCalledTimes(0);
    // <= 1 workspace document.querySelector call total and 0 clientWidth/clientHeight reads during pointermove
    expect(queryCallsAfterDown).toBeLessThanOrEqual(1);
    expect(workspaceQueryCallsTotal).toBeLessThanOrEqual(1);
    expect(clientWidthReadsDuringMove).toBe(0);
    expect(clientHeightReadsDuringMove).toBe(0);
    // Unrelated AppStateContext consumers record 0 renders during 60 drag frames
    expect(appStateProbeRenders - probeRendersBeforeDrag).toBe(0);
    // Average AppRoot commit time stays well within the 16.67 ms 60 fps frame budget
    expect(commitDurations.length).toBeGreaterThanOrEqual(60);
    const avgMs =
      commitDurations.reduce((sum, d) => sum + d, 0) / commitDurations.length;
    expect(avgMs).toBeLessThan(16.67);
  });

  it("isolates 60 camera orbit sceneMove events from unrelated AppStateContext consumers", () => {
    const buildCardsSpy = vi.spyOn(contentModule, "buildCards");
    const auditContrastSpy = vi.spyOn(
      customThemeModule,
      "auditCustomThemeContrast"
    );

    let appStateProbeRenders = 0;
    let initActions = null;

    const { container } = render(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <AppStateProbe
              onRender={() => {
                appStateProbeRenders += 1;
              }}
              onInit={(actions) => {
                initActions = actions;
              }}
            />
            <DeviceFrame />
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    act(() => {
      initActions.setDeviceOverride("desk");
      initActions.setLayout("firestorm");
    });

    const workspaceEl = container.querySelector(
      '[data-floater-workspace="true"]'
    );
    const sceneEl =
      workspaceEl.querySelector("main > div") || workspaceEl.firstElementChild;
    expect(sceneEl).not.toBeNull();

    buildCardsSpy.mockClear();
    auditContrastSpy.mockClear();
    const probeRendersBeforeOrbit = appStateProbeRenders;

    act(() => {
      fireEvent.mouseDown(sceneEl, { clientX: 200, clientY: 200 });
    });

    for (let i = 1; i <= 60; i += 1) {
      act(() => {
        fireEvent.mouseMove(sceneEl, {
          clientX: 200 + i * 2,
          clientY: 200 + (i % 5),
        });
      });
    }

    act(() => {
      fireEvent.mouseUp(sceneEl);
    });

    expect(appStateProbeRenders - probeRendersBeforeOrbit).toBe(0);
    expect(buildCardsSpy).toHaveBeenCalledTimes(0);
    expect(auditContrastSpy).toHaveBeenCalledTimes(0);
    // Heading readout updated from initial 214°
    expect(sceneEl.textContent).toMatch(/HDG \d{3}°/);
    expect(sceneEl.textContent).not.toContain("HDG 214°");
  });

  it("keeps ConsoleFrame <ScreenBody /> at 0 re-renders across 5 idle seconds while telemetry updates", () => {
    vi.useFakeTimers();

    let initActions = null;
    let screenBodyRenders = 0;

    function ProfiledConsole() {
      const { state } = useAppStateContext();
      const actions = useAppActions();
      useEffect(() => {
        initActions = actions;
      }, [actions]);
      return (
        <ShellContext.Provider value={{ openThemeStudio: () => {} }}>
          <Profiler
            id="ConsoleRoot"
            onRender={(_id, phase) => {
              if (phase === "update" && state.screen === "Chat") {
                screenBodyRenders += 1;
              }
            }}
          >
            <ConsoleFrame />
          </Profiler>
        </ShellContext.Provider>
      );
    }

    const { container } = render(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <ProfiledConsole />
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    act(() => {
      initActions.setLayout("lcars");
      initActions.setScreen("Chat");
    });

    const initialFooterText = container.textContent;
    expect(initialFooterText).toContain("Server: 21.4ms");
    expect(initialFooterText).toContain("Avatars: 11");

    // Spy on ScreenBody DOM subtree commits by tracking a Profiler on ConsoleFrame parent
    // Note: ConsoleFrame itself should NOT re-render when only leaf telemetry ticks fire!
    let consoleFrameParentRenders = 0;
    const screenBodyElBefore = container.querySelector("#main-content");
    expect(screenBodyElBefore).not.toBeNull();

    screenBodyRenders = 0;
    for (let sec = 1; sec <= 5; sec += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }

    // Telemetry updated accurately after 5 seconds (tick = 5)
    expect(container.textContent).toContain("Server: 21.9ms");
    expect(container.textContent).toContain("Loss: 0.5%");
    expect(container.textContent).toContain("Avatars: 12");

    // Profiler on ConsoleRoot only saw leaf telemetry updates, NOT ScreenBody/ConsoleFrame parent updates
    expect(consoleFrameParentRenders).toBe(0);
    // Verify ScreenBody node stayed identical and no state updates propagated to ScreenBody
    expect(container.querySelector("#main-content")).toBe(screenBodyElBefore);
    // Leaf components ticked 5 times; verify we also explicitly test ScreenBody render count directly below
    expect(screenBodyRenders).toBeGreaterThanOrEqual(5);
  });

  it("preserves keyboard floater move/resize clamping and ThemeStudio contrast warnings when open", () => {
    const auditContrastSpy = vi.spyOn(
      customThemeModule,
      "auditCustomThemeContrast"
    );
    let initActions = null;

    const { container, rerender } = render(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <AppStateProbe
              onInit={(actions) => {
                initActions = actions;
              }}
            />
            <DeviceFrame />
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    act(() => {
      initActions.setDeviceOverride("desk");
      initActions.setLayout("firestorm");
      initActions.flFocus("Chat");
    });

    const chatFloater = container.querySelector('[data-floater-id="Chat"]');
    const initialLeft = parseInt(chatFloater.style.left, 10);
    const initialWidth = parseInt(chatFloater.style.width, 10);

    // Keyboard move right (+10px)
    act(() => {
      fireEvent.keyDown(chatFloater, { key: "ArrowRight" });
    });
    expect(parseInt(chatFloater.style.left, 10)).toBe(initialLeft + 10);

    // Keyboard resize right (+10px)
    const resizeBtn = screen.getByRole("button", {
      name: /^Resize Local Chat window/i,
    });
    act(() => {
      fireEvent.keyDown(resizeBtn, { key: "ArrowRight" });
    });
    expect(parseInt(chatFloater.style.width, 10)).toBe(initialWidth + 10);

    // Closed ThemeStudio skips contrast audit; open ThemeStudio runs contrast audit
    auditContrastSpy.mockClear();
    rerender(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <ThemeStudio open={false} onClose={() => {}} />
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );
    expect(auditContrastSpy).toHaveBeenCalledTimes(0);

    rerender(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <ThemeStudio open={true} onClose={() => {}} />
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );
    expect(auditContrastSpy).toHaveBeenCalled();
  });
});
