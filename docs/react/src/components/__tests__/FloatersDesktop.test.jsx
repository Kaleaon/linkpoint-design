import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React, { useState } from "react";
import FloatersDesktop from "../FloatersDesktop.jsx";
import { AppContext, AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeContext } from "../../context/ThemeContext.jsx";
import * as contentModule from "../../data/content.js";

vi.mock("../ScreenBody.jsx", () => ({
  default: () => <div data-testid="screen-body-mock" />,
}));

const mockThemeContext = {
  LK: { card: "box", gap: "8px" },
  V: {
    bg: "#0a1112",
    surf: "#101a1c",
    surf2: "#1b2a2d",
    pri: "#6cff9a",
    onpri: "#000000",
    sec2: "#8ad0b0",
    ink: "#ffffff",
    ink2: "#a7c8bc",
    outv: "#365047",
    sky1: "#1c4a5c",
    sky2: "#12333a",
    gnd: "#10241d",
    gnd2: "#0a1112",
    rp: "4px",
    rs: "4px",
  },
  t: {
    font: "system-ui, sans-serif",
    dfont: "monospace",
  },
  ink: (bg) => "#ffffff",
  isSweepDesk: false,
};

const initialMockState = {
  layout: "terminal",
  palette: "ink",
  screen: "Chat",
  tabs: { Friends: "ALL" },
  loginMode: "grid",
  loginGrid: "agni",
  reconnecting: false,
  flOpen: { Chat: true, Radar: true },
  flMin: {},
  flShade: {},
  flRect: {
    Chat: { x: 20, y: 24, w: 424, h: 296 },
    Radar: { x: 462, y: 24, w: 372, h: 296 },
  },
  flZ: ["Chat", "Radar"],
  cDock: ["fly", "sit"],
  cTog: {},
  invOpen: {},
  cHdg: 214,
  cPitch: 0,
  cDrag: false,
  offlineRunning: false,
  offlineUser: { firstName: "Jane", lastName: "Doe" },
  consoleLogs: [],
  dismissed: {},
  toggles: { mediaAuto: false },
  pinned: {},
  dense: false,
  prefs: { cacheLimit: 512, cacheLoc: "Internal" },
  cacheCleared: {},
};

function TestWrapper({ children, onStateController }) {
  const [state, setState] = useState(initialMockState);
  const stateRef = React.useRef(state);
  stateRef.current = state;

  const actions = React.useMemo(
    () => ({
      sceneDown: vi.fn((e) => setState((s) => ({ ...s, cDrag: true }))),
      sceneMove: vi.fn((e) =>
        setState((s) => ({ ...s, cHdg: s.cHdg + 10, cPitch: s.cPitch + 5 }))
      ),
      sceneUp: vi.fn(() => setState((s) => ({ ...s, cDrag: false }))),
      orbitCamera: vi.fn((dh, dp) =>
        setState((s) => ({
          ...s,
          cHdg: s.cHdg + (dh || 0),
          cPitch: Math.max(-70, Math.min(70, s.cPitch + (dp || 0))),
        }))
      ),
      resetCamera: vi.fn(() =>
        setState((s) => ({ ...s, cHdg: 214, cPitch: 0 }))
      ),
      flR: (id) =>
        stateRef.current.flRect[id] || { x: 0, y: 0, w: 300, h: 200 },
      flDrag: vi.fn(),
      flMove: vi.fn(),
      flFocus: vi.fn(),
      flToggle: vi.fn(),
      flToggleShade: vi.fn(),
      flClose: vi.fn(),
      dispatchIntent: vi.fn(),
      notify: vi.fn(),
      cPress: vi.fn(),
      cHold: vi.fn(),
      setScreen: vi.fn(),
      setTab: vi.fn(),
      setDialog: vi.fn(),
      setMenu: vi.fn(),
      allGrids: () => [
        { key: "agni", label: "Agni (Main)", host: "login.agni.lindenlab.com" },
      ],
    }),
    []
  );

  React.useEffect(() => {
    if (onStateController) {
      onStateController({
        updateState: (fn) => setState(fn),
        actions,
      });
    }
  }, [onStateController, actions]);

  return (
    <AppContext.Provider value={{ state, actions }}>
      <ThemeContext.Provider value={mockThemeContext}>
        {children}
      </ThemeContext.Provider>
    </AppContext.Provider>
  );
}

describe("FloatersDesktop memoization", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("memoizes buildCards across quick-chat typing, floater drags, and camera movements", () => {
    const buildCardsSpy = vi.spyOn(contentModule, "buildCards");

    let controller;
    const { container } = render(
      <TestWrapper
        onStateController={(c) => {
          controller = c;
        }}
      >
        <FloatersDesktop />
      </TestWrapper>
    );

    const initialCalls = buildCardsSpy.mock.calls.length;
    expect(initialCalls).toBe(1);

    // 1. Typing into quick-chat input bar triggers component re-render without re-executing buildCards
    const chatInput = screen.getByLabelText(/Nearby chat message/i);
    expect(chatInput).toBeDefined();

    fireEvent.change(chatInput, {
      target: { value: "Testing quick chat message" },
    });
    fireEvent.change(chatInput, { target: { value: "Second message draft" } });

    expect(buildCardsSpy.mock.calls.length).toBe(initialCalls);

    // 2. Camera orbit / dragging across the scene modifies cHdg/cPitch/cDrag without re-executing buildCards
    const scene = container.firstElementChild.firstElementChild;
    fireEvent.mouseDown(scene, { clientX: 100, clientY: 100 });
    fireEvent.mouseMove(scene, { clientX: 150, clientY: 120 });
    fireEvent.mouseMove(scene, { clientX: 200, clientY: 140 });
    fireEvent.mouseUp(scene);

    expect(buildCardsSpy.mock.calls.length).toBe(initialCalls);

    // 3. Floater repositioning/resizing (flRect) re-renders desktop without re-executing buildCards
    act(() => {
      controller.updateState((s) => ({
        ...s,
        flRect: { ...s.flRect, Chat: { x: 50, y: 50, w: 450, h: 320 } },
      }));
    });

    expect(buildCardsSpy.mock.calls.length).toBe(initialCalls);

    // 4. Updating a card-relevant dependency (layout) triggers buildCards execution
    act(() => {
      controller.updateState((s) => ({
        ...s,
        layout: "lcars",
      }));
    });

    expect(buildCardsSpy.mock.calls.length).toBe(initialCalls + 1);

    // 5. Updating palette triggers buildCards execution
    act(() => {
      controller.updateState((s) => ({
        ...s,
        palette: "metro",
      }));
    });

    expect(buildCardsSpy.mock.calls.length).toBe(initialCalls + 2);

    // 6. Updating toggles triggers buildCards execution
    act(() => {
      controller.updateState((s) => ({
        ...s,
        toggles: { ...s.toggles, mediaAuto: true },
      }));
    });

    expect(buildCardsSpy.mock.calls.length).toBe(initialCalls + 3);
  });

  it("renders floater preview lists correctly with memoized fBody", () => {
    render(
      <TestWrapper>
        <FloatersDesktop />
      </TestWrapper>
    );

    // Verify taskbar and floater preview buttons/headers exist
    expect(screen.getByText("CAM HUD")).toBeDefined();
    expect(screen.getAllByText("Local Chat").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Nearby").length).toBeGreaterThan(0);

    // Verify preview list content rendered from memoized fBody
    expect(screen.getByText("Nyx Vaher")).toBeDefined();
    expect(screen.getByText("8m")).toBeDefined();
  });

  it("exposes non-focused floater preview lists as focusable scroll regions that block arrow-key floater movement", () => {
    let controller;
    render(
      <TestWrapper
        onStateController={(c) => {
          controller = c;
        }}
      >
        <FloatersDesktop />
      </TestWrapper>
    );

    const previewRegion = screen.getByRole("region", {
      name: "Nearby preview list",
    });
    expect(previewRegion.getAttribute("tabindex")).toBe("0");
    expect(previewRegion.style.overflowY).toBe("auto");

    previewRegion.focus();
    expect(document.activeElement).toBe(previewRegion);

    for (const key of [
      "ArrowDown",
      "ArrowUp",
      "PageDown",
      "PageUp",
      "Home",
      "End",
    ]) {
      fireEvent.keyDown(previewRegion, { key });
    }
    expect(controller.actions.flMove).not.toHaveBeenCalled();
  });

  it("guards useAppState flMove so arrow keys on child elements do not move the floater", () => {
    function FlMoveHarness() {
      const { actions } = useApp();
      const rect = actions.flR("Radar");
      return (
        <div
          data-testid="floater-group"
          data-x={rect.x}
          data-y={rect.y}
          tabIndex={0}
          onKeyDown={(e) => actions.flMove("Radar", e)}
        >
          <button type="button" data-testid="floater-child">
            Child Control
          </button>
        </div>
      );
    }

    render(
      <AppProvider>
        <FlMoveHarness />
      </AppProvider>
    );

    const group = screen.getByTestId("floater-group");
    const child = screen.getByTestId("floater-child");
    const initialX = Number(group.dataset.x);
    const initialY = Number(group.dataset.y);

    // Arrow key dispatched on a child element should NOT move the floater
    fireEvent.keyDown(child, { key: "ArrowDown" });
    expect(Number(group.dataset.x)).toBe(initialX);
    expect(Number(group.dataset.y)).toBe(initialY);

    // Arrow key dispatched directly on the floater group SHOULD move the floater
    fireEvent.keyDown(group, { key: "ArrowDown" });
    expect(Number(group.dataset.x)).toBe(initialX);
    expect(Number(group.dataset.y)).toBe(initialY + 10);
  });

  it("updates camera heading and pitch immediately from Camera Controls HUD and resets view", () => {
    function CameraHarness() {
      const { state } = useApp();
      return (
        <div>
          <div data-testid="cam-state">
            {state.cHdg},{state.cPitch},{state.toast || ""}
          </div>
          <FloatersDesktop />
        </div>
      );
    }

    render(
      <AppProvider>
        <ThemeContext.Provider value={mockThemeContext}>
          <CameraHarness />
        </ThemeContext.Provider>
      </AppProvider>
    );

    expect(screen.getByText(/HDG 214° LVL/)).toBeDefined();

    fireEvent.click(screen.getByLabelText("Orbit Right"));
    expect(screen.getByText(/HDG 229° LVL/)).toBeDefined();

    fireEvent.click(screen.getByLabelText("Orbit Left"));
    fireEvent.click(screen.getByLabelText("Orbit Left"));
    expect(screen.getByText(/HDG 199° LVL/)).toBeDefined();

    fireEvent.click(screen.getByLabelText("Orbit Up"));
    expect(screen.getByText(/HDG 199° UP/)).toBeDefined();

    fireEvent.click(screen.getByLabelText("Orbit Down"));
    fireEvent.click(screen.getByLabelText("Orbit Down"));
    expect(screen.getByText(/HDG 199° DN/)).toBeDefined();

    fireEvent.click(screen.getByLabelText("Reset View"));
    expect(screen.getByText(/HDG 214° LVL/)).toBeDefined();
    expect(screen.getByTestId("cam-state").textContent).toBe(
      "214,0,Camera Reset"
    );
  });

  it("clamps pointer drag, pointer resize, and keyboard move to cfWrap bounds above the 40px taskbar", () => {
    function WorkspaceHarness() {
      const { actions } = useApp();
      const chat = actions.flR("Chat");
      return (
        <div
          data-testid="cf-wrap"
          data-cf-wrap="true"
          style={{ position: "relative", width: "800px", height: "500px" }}
        >
          <div
            data-testid="chat-frame"
            data-rect={`${chat.x},${chat.y},${chat.w},${chat.h}`}
            tabIndex={0}
            onKeyDown={(e) => actions.flMove("Chat", e)}
          >
            <div
              data-testid="chat-titlebar"
              onPointerDown={(e) => actions.flDrag("Chat", e, "move")}
            />
            <div
              data-testid="chat-resize"
              onPointerDown={(e) => actions.flDrag("Chat", e, "size")}
            />
          </div>
        </div>
      );
    }

    render(
      <AppProvider>
        <WorkspaceHarness />
      </AppProvider>
    );

    const wrap = screen.getByTestId("cf-wrap");
    Object.defineProperty(wrap, "clientWidth", {
      value: 800,
      configurable: true,
    });
    Object.defineProperty(wrap, "clientHeight", {
      value: 500,
      configurable: true,
    });

    const frame = screen.getByTestId("chat-frame");
    const titlebar = screen.getByTestId("chat-titlebar");
    const resizeGrip = screen.getByTestId("chat-resize");

    // Pointer drag far past bottom-right should clamp inside 800 x (500 - 40 = 460)
    fireEvent.pointerDown(titlebar, { clientX: 50, clientY: 50 });
    fireEvent.pointerMove(window, { clientX: 2000, clientY: 2000 });
    fireEvent.pointerUp(window);

    let [x, y, w, h] = frame.dataset.rect.split(",").map(Number);
    expect(x).toBe(800 - w);
    expect(y).toBe(460 - h);

    // Keyboard ArrowDown at bottom boundary stays clamped above taskbar
    fireEvent.keyDown(frame, { key: "ArrowDown" });
    [x, y, w, h] = frame.dataset.rect.split(",").map(Number);
    expect(y).toBe(460 - h);

    // Pointer drag past top-left clamps to (0, 0) and pointercancel cleans up listeners
    fireEvent.pointerDown(titlebar, { clientX: 400, clientY: 200 });
    fireEvent.pointerMove(window, { clientX: -500, clientY: -500 });
    fireEvent.pointerCancel(window);
    fireEvent.pointerMove(window, { clientX: 500, clientY: 500 });

    [x, y, w, h] = frame.dataset.rect.split(",").map(Number);
    expect(x).toBe(0);
    expect(y).toBe(0);

    // Pointer resize past bottom-right clamps width to 800 and height to 460
    fireEvent.pointerDown(resizeGrip, { clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { clientX: 1500, clientY: 1500 });
    fireEvent.pointerUp(window);

    [x, y, w, h] = frame.dataset.rect.split(",").map(Number);
    expect(w).toBe(800);
    expect(h).toBe(460);
  });

  it("keeps floater size and position stable when switching focus in desktop mode", () => {
    function FocusSwitchHarness() {
      const { actions } = useApp();
      React.useEffect(() => {
        actions.setDevice("desk");
      }, [actions]);
      const chat = actions.flR("Chat");
      const radar = actions.flR("Radar");
      return (
        <div>
          <div data-testid="chat-rect">
            {chat.x},{chat.y},{chat.w},{chat.h}
          </div>
          <div data-testid="radar-rect">
            {radar.x},{radar.y},{radar.w},{radar.h}
          </div>
          <button type="button" onClick={() => actions.flFocus("Radar")}>
            Focus Radar
          </button>
          <button type="button" onClick={() => actions.flFocus("Chat")}>
            Focus Chat
          </button>
        </div>
      );
    }

    render(
      <AppProvider>
        <FocusSwitchHarness />
      </AppProvider>
    );

    const initialChat = screen.getByTestId("chat-rect").textContent;
    const initialRadar = screen.getByTestId("radar-rect").textContent;

    fireEvent.click(screen.getByText("Focus Radar"));
    expect(screen.getByTestId("chat-rect").textContent).toBe(initialChat);
    expect(screen.getByTestId("radar-rect").textContent).toBe(initialRadar);

    fireEvent.click(screen.getByText("Focus Chat"));
    expect(screen.getByTestId("chat-rect").textContent).toBe(initialChat);
    expect(screen.getByTestId("radar-rect").textContent).toBe(initialRadar);
  });
});
