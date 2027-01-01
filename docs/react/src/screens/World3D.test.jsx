import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import World3D from "./World3D.jsx";
import { AppContext } from "../context/AppContext.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import { useAppState } from "../hooks/useAppState.js";

function TestWrapper({ children }) {
  const appState = useAppState();
  const mockThemeContext = {
    V: {
      pri: "#00f0ff",
      onpri: "#000000",
      priC: "#00f0ff",
      onpriC: "#000000",
      surf: "#111111",
      surf2: "#222222",
      outv: "#333333",
      ink: "#ffffff",
      ink2: "#aaaaaa",
      bg: "#000000",
      rs: "4px",
      rl: "8px",
      bdg: "#ff0000",
      onbdg: "#ffffff",
      sec: "#ff00ff",
      sec2: "#880088",
      touchTargetMinDesktop: "24px",
      z: {
        overlay: 100,
        modal: 500,
      },
    },
    t: { font: "sans-serif", dfont: "monospace" },
    ink: (bg, candidates) => (candidates && candidates[0]) || "#000000",
  };

  return (
    <FocusStackProvider>
      <AppContext.Provider value={appState}>
        <ThemeContext.Provider value={mockThemeContext}>
          <div id="app-root">{children}</div>
          <div id="modal-root" />
        </ThemeContext.Provider>
      </AppContext.Provider>
    </FocusStackProvider>
  );
}

describe("World3D - Interactive Touch Joystick Overlay", () => {
  let mockSetPointerCapture;
  let mockReleasePointerCapture;

  beforeEach(() => {
    mockSetPointerCapture = vi.fn();
    mockReleasePointerCapture = vi.fn();

    if (!Element.prototype.setPointerCapture) {
      Element.prototype.setPointerCapture = mockSetPointerCapture;
    }
    if (!Element.prototype.releasePointerCapture) {
      Element.prototype.releasePointerCapture = mockReleasePointerCapture;
    }
  });

  it("renders virtual joystick container and knob in initial center position", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    const joystick = screen.getByTestId("virtual-joystick");
    const knob = screen.getByTestId("joystick-knob");

    expect(joystick).toBeTruthy();
    expect(knob).toBeTruthy();
    expect(knob.style.transform).toBe("translate(0px, 0px)");
  });

  it("updates knob position and avatar movement state on pointer press and drag", () => {
    let appStateRef;

    function StateInspector() {
      const { state, actions } = useAppState();
      appStateRef = state;
      const mockThemeContext = {
        V: {
          pri: "#00f0ff",
          onpri: "#000",
          surf: "#111",
          outv: "#333",
          ink: "#fff",
          ink2: "#aaa",
          rs: "4px",
        },
        t: { font: "sans-serif", dfont: "monospace" },
        ink: (bg, candidates) => (candidates && candidates[0]) || "#000000",
      };
      return (
        <AppContext.Provider value={{ state, actions }}>
          <ThemeContext.Provider value={mockThemeContext}>
            <World3D />
          </ThemeContext.Provider>
        </AppContext.Provider>
      );
    }

    render(<StateInspector />);

    const joystick = screen.getByTestId("virtual-joystick");
    const knob = screen.getByTestId("joystick-knob");

    // Mock getBoundingClientRect: center at (150, 150)
    joystick.getBoundingClientRect = () => ({
      left: 100,
      top: 100,
      width: 100,
      height: 100,
      right: 200,
      bottom: 200,
      x: 100,
      y: 100,
      toJSON: () => {},
    });

    // Initial state
    expect(appStateRef.cHeld).toBe("");
    expect(appStateRef.joystickVector).toEqual({ x: 0, y: 0 });

    // Pointer down drag forward (dy = -30)
    act(() => {
      fireEvent.pointerDown(joystick, {
        clientX: 150,
        clientY: 120,
        pointerId: 1,
      });
    });

    expect(knob.style.transform).toBe("translate(0px, -30px)");
    expect(appStateRef.cHeld).toBe("fwd");
    expect(appStateRef.joystickVector.y).toBeLessThan(0);

    // Pointer move drag right (dx = 30, dy = 0)
    act(() => {
      fireEvent.pointerMove(joystick, {
        clientX: 180,
        clientY: 150,
        pointerId: 1,
      });
    });

    expect(knob.style.transform).toBe("translate(30px, 0px)");
    expect(appStateRef.cHeld).toBe("rgt");
    expect(appStateRef.joystickVector.x).toBeGreaterThan(0);
  });

  it("resets joystick knob to center and clears movement state on pointer release or cancel", () => {
    let appStateRef;

    function StateInspector() {
      const { state, actions } = useAppState();
      appStateRef = state;
      const mockThemeContext = {
        V: {
          pri: "#00f0ff",
          onpri: "#000",
          surf: "#111",
          outv: "#333",
          ink: "#fff",
          ink2: "#aaa",
          rs: "4px",
        },
        t: { font: "sans-serif", dfont: "monospace" },
        ink: (bg, candidates) => (candidates && candidates[0]) || "#000000",
      };
      return (
        <AppContext.Provider value={{ state, actions }}>
          <ThemeContext.Provider value={mockThemeContext}>
            <World3D />
          </ThemeContext.Provider>
        </AppContext.Provider>
      );
    }

    render(<StateInspector />);

    const joystick = screen.getByTestId("virtual-joystick");
    const knob = screen.getByTestId("joystick-knob");

    joystick.getBoundingClientRect = () => ({
      left: 100,
      top: 100,
      width: 100,
      height: 100,
      right: 200,
      bottom: 200,
      x: 100,
      y: 100,
      toJSON: () => {},
    });

    // Press and drag
    act(() => {
      fireEvent.pointerDown(joystick, {
        clientX: 150,
        clientY: 120,
        pointerId: 1,
      });
    });
    expect(appStateRef.cHeld).toBe("fwd");

    // Pointer up / release
    act(() => {
      fireEvent.pointerUp(joystick, { pointerId: 1 });
    });

    expect(knob.style.transform).toBe("translate(0px, 0px)");
    expect(appStateRef.cHeld).toBe("");
    expect(appStateRef.joystickVector).toEqual({ x: 0, y: 0 });
  });
});

describe("World3D - Progressive Disclosure HUD Integration", () => {
  it("escalates from RadialPieMenu More Actions pill to WorldActionSheet", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    fireEvent.click(screen.getByLabelText("Open pie menu for Sunset Lamp v3"));
    expect(screen.getByTestId("radial-pie-menu")).toBeTruthy();

    fireEvent.click(screen.getByTestId("radial-pie-more-actions"));
    expect(screen.queryByTestId("radial-pie-menu")).toBeNull();
    expect(screen.getByTestId("world-action-sheet")).toBeTruthy();
  });

  it("opens grouped WorldToolsMenu and launches HUD drawers with shared shell", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    fireEvent.click(screen.getByTestId("world-tools-trigger"));
    expect(screen.getByTestId("world-tools-menu")).toBeTruthy();

    fireEvent.click(screen.getByTestId("tool-phototools"));
    expect(screen.queryByTestId("world-tools-menu")).toBeNull();
    expect(screen.getByTestId("hud-drawer-Phototools")).toBeTruthy();
  });

  it("opens structured WornHudPanel with visibility toggle, Adjust, and Detach controls", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    fireEvent.click(screen.getByLabelText("Open HUD picker"));
    expect(screen.getByTestId("worn-hud-panel")).toBeTruthy();
    expect(screen.getByTestId("worn-hud-visibility-ao")).toBeTruthy();
    expect(screen.getByTestId("worn-hud-adjust-ao")).toBeTruthy();
    expect(screen.getByTestId("worn-hud-detach-ao")).toBeTruthy();
  });
});

describe("World3D - Opt-in Collapsible CAM/GFX Strip", () => {
  it("hides the inline CAM/GFX strip by default and reveals it via the CAM/GFX toggle button", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    const toggle = screen.getByTestId("world-cam-gfx-toggle");
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    expect(screen.queryByLabelText("Camera ORBIT")).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();
    expect(screen.getByLabelText("Camera ORBIT")).toBeTruthy();

    fireEvent.click(screen.getByLabelText("GFX"));
    expect(screen.getByText("SHADOWS")).toBeTruthy();

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
  });

  it("opens the CAM strip from tool-camera-presets in WorldToolsMenu", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();

    fireEvent.click(screen.getByTestId("world-tools-trigger"));
    expect(screen.getByTestId("world-tools-menu")).toBeTruthy();

    // Camera Presets lives in the collapsed Camera & Photo accordion.
    fireEvent.click(screen.getByTestId("tools-accordion-toggle-camera_photo"));
    fireEvent.click(screen.getByTestId("tool-camera-presets"));
    expect(screen.queryByTestId("world-tools-menu")).toBeNull();
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();
    expect(screen.getByLabelText("Camera FRONT")).toBeTruthy();
    expect(
      screen.getByTestId("world-cam-gfx-toggle").getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("collapses the strip via the Hide button on click and keyboard activation", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    const toggle = screen.getByTestId("world-cam-gfx-toggle");
    fireEvent.click(toggle);

    const hideBtn = screen.getByTestId("world-cam-gfx-hide");
    expect(hideBtn.style.minHeight).toBe("24px");

    fireEvent.click(hideBtn);
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    // Re-open and dismiss with Enter key
    fireEvent.click(toggle);
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();
    fireEvent.keyDown(screen.getByTestId("world-cam-gfx-hide"), {
      key: "Enter",
    });
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    // Re-open and dismiss with Space key
    fireEvent.click(toggle);
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();
    fireEvent.keyDown(screen.getByTestId("world-cam-gfx-hide"), {
      key: " ",
    });
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
  });

  it("hides the strip while blocking overlays are open and restores it when they close", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    // Reveal the strip
    fireEvent.click(screen.getByTestId("world-cam-gfx-toggle"));
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();

    // 1. HUD picker
    fireEvent.click(screen.getByLabelText("Open HUD picker"));
    expect(screen.getByTestId("worn-hud-panel")).toBeTruthy();
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    fireEvent.click(screen.getByTestId("worn-hud-panel-done"));
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();

    // 2. Target picker
    fireEvent.click(screen.getByLabelText("Open target picker"));
    expect(screen.getByLabelText("Close target picker")).toBeTruthy();
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    fireEvent.click(screen.getByLabelText("Close target picker"));
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();

    // 3. WorldToolsMenu + activeDrawer
    fireEvent.click(screen.getByTestId("world-tools-trigger"));
    expect(screen.getByTestId("world-tools-menu")).toBeTruthy();
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    fireEvent.click(screen.getByTestId("tool-phototools"));
    expect(screen.getByTestId("hud-drawer-Phototools")).toBeTruthy();
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    fireEvent.click(screen.getByTestId("hud-drawer-close-Phototools"));
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();

    // 4. RadialPieMenu + WorldActionSheet
    fireEvent.click(screen.getByLabelText("Open pie menu for Sunset Lamp v3"));
    expect(screen.getByTestId("radial-pie-menu")).toBeTruthy();
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    fireEvent.click(screen.getByTestId("radial-pie-more-actions"));
    expect(screen.getByTestId("world-action-sheet")).toBeTruthy();
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    fireEvent.click(screen.getByLabelText("Close action sheet"));
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();

    // 5. Navigation peek drawer
    fireEvent.click(screen.getByLabelText("Open navigation menu"));
    expect(screen.getByLabelText("Close navigation menu")).toBeTruthy();
    expect(screen.queryByTestId("world-cam-gfx-strip")).toBeNull();
    fireEvent.click(screen.getByLabelText("Close navigation menu"));
    expect(screen.getByTestId("world-cam-gfx-strip")).toBeTruthy();
  });

  it("mounts navPeek and targetPicker in #modal-root with native button close controls, Escape dismissal, and focus restoration", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    const appRoot = document.getElementById("app-root");
    const modalRoot = document.getElementById("modal-root");

    // 1. navPeek
    const navTrigger = screen.getByLabelText("Open navigation menu");
    navTrigger.focus();
    fireEvent.click(navTrigger);

    const navDialog = modalRoot.querySelector('[role="dialog"]');
    expect(navDialog).toBeTruthy();
    expect(navDialog.getAttribute("aria-modal")).toBe("true");
    expect(navDialog.getAttribute("aria-label")).toBe("Navigation menu");
    expect(screen.getByTestId("nav-peek-backdrop").style.position).toBe(
      "fixed"
    );
    expect(screen.getByLabelText("Close navigation menu").tagName).toBe(
      "BUTTON"
    );
    expect(appRoot.hasAttribute("inert")).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.queryByTestId("nav-peek-drawer")).toBeNull();
    expect(appRoot.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(navTrigger);

    // 2. targetPicker
    const targetTrigger = screen.getByLabelText("Open target picker");
    targetTrigger.focus();
    fireEvent.click(targetTrigger);

    const targetDialog = modalRoot.querySelector('[role="dialog"]');
    expect(targetDialog).toBeTruthy();
    expect(targetDialog.getAttribute("aria-modal")).toBe("true");
    expect(targetDialog.getAttribute("aria-label")).toBe("Pick a target");
    expect(screen.getByTestId("target-picker-backdrop").style.position).toBe(
      "fixed"
    );
    expect(screen.getByLabelText("Close target picker").tagName).toBe("BUTTON");
    expect(appRoot.hasAttribute("inert")).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.queryByTestId("target-picker-sheet")).toBeNull();
    expect(appRoot.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(targetTrigger);
  });

  it("portals targetPicker and stacks modal Escape above an open WorldHudDrawerShell", () => {
    render(
      <TestWrapper>
        <World3D />
      </TestWrapper>
    );

    const modalRoot = document.getElementById("modal-root");
    const appRoot = document.getElementById("app-root");

    // 1. Open Phototools drawer (non-modal portal at V.z.overlay = 100)
    fireEvent.click(screen.getByTestId("world-tools-trigger"));
    fireEvent.click(screen.getByTestId("tool-phototools"));
    const drawerPortal = screen.getByTestId("hud-drawer-portal-Phototools");
    expect(modalRoot.contains(drawerPortal)).toBe(true);
    expect(drawerPortal.style.zIndex).toBe("100");
    expect(appRoot.hasAttribute("inert")).toBe(false);

    // 2. Open targetPicker modal over the open Phototools drawer
    const targetTrigger = screen.getByLabelText("Open target picker");
    targetTrigger.focus();
    fireEvent.click(targetTrigger);

    const targetBackdrop = screen.getByTestId("target-picker-backdrop");
    expect(modalRoot.contains(targetBackdrop)).toBe(true);
    expect(targetBackdrop.style.zIndex).toBe("500");
    expect(screen.getByRole("dialog", { name: "Pick a target" })).toBeTruthy();
    expect(appRoot.hasAttribute("inert")).toBe(true);

    // First Escape closes ONLY the topmost targetPicker modal and restores focus to trigger
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("target-picker-backdrop")).toBeNull();
    expect(screen.getByTestId("hud-drawer-Phototools")).toBeTruthy();
    expect(appRoot.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(targetTrigger);

    // Second Escape closes the Phototools drawer
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("hud-drawer-Phototools")).toBeNull();
  });
});
