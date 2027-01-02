import { useEffect } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DirectionalPad from "../DirectionalPad.jsx";
import FloatersDesktop from "../FloatersDesktop.jsx";
import ConsoleFrame from "../ConsoleFrame.jsx";
import MapScreen from "../../screens/Map.jsx";
import World3D from "../../screens/World3D.jsx";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeContext, ThemeProvider } from "../../context/ThemeContext.jsx";
import { computeThemeTokens } from "../../theme/computeTheme.js";
import { STARGATE_CHAMFER_CLIPS } from "../../theme/look.js";

vi.mock("../ScreenBody.jsx", () => ({
  default: () => <div data-testid="screen-body-mock" />,
}));

function renderWithProviders(ui) {
  return render(
    <AppProvider>
      <ThemeProvider>{ui}</ThemeProvider>
    </AppProvider>
  );
}

describe("DirectionalPad shared primitive", () => {
  it("renders four directional KInteractive buttons and optional center reset with accessible names and >=24px targets", () => {
    const onUp = vi.fn();
    const onDown = vi.fn();
    const onLeft = vi.fn();
    const onRight = vi.fn();
    const onReset = vi.fn();
    const parentPointerDown = vi.fn();

    renderWithProviders(
      <div onPointerDown={parentPointerDown}>
        <DirectionalPad
          groupLabel="Test pad"
          onUp={onUp}
          onDown={onDown}
          onLeft={onLeft}
          onRight={onRight}
          onReset={onReset}
          labels={{
            up: "Step up",
            down: "Step down",
            left: "Step left",
            right: "Step right",
            reset: "Reset step",
          }}
        />
      </div>
    );

    expect(screen.getByRole("group", { name: "Test pad" })).toBeInTheDocument();

    const up = screen.getByRole("button", { name: "Step up" });
    const down = screen.getByRole("button", { name: "Step down" });
    const left = screen.getByRole("button", { name: "Step left" });
    const right = screen.getByRole("button", { name: "Step right" });
    const reset = screen.getByRole("button", { name: "Reset step" });

    for (const btn of [up, down, left, right, reset]) {
      expect(btn.tagName).toBe("BUTTON");
      expect(btn.classList.contains("k-interactive")).toBe(true);
      expect(btn.style.minWidth).toMatch(/24px/);
      expect(btn.style.minHeight).toMatch(/24px/);
    }

    fireEvent.pointerDown(up);
    expect(parentPointerDown).not.toHaveBeenCalled();

    fireEvent.click(up);
    fireEvent.click(down);
    fireEvent.click(left);
    fireEvent.click(right);
    fireEvent.click(reset);

    expect(onUp).toHaveBeenCalledTimes(1);
    expect(onDown).toHaveBeenCalledTimes(1);
    expect(onLeft).toHaveBeenCalledTimes(1);
    expect(onRight).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("renders 44x44px ActionButton controls when useActionButton is enabled and omits center reset when onReset is not provided", () => {
    renderWithProviders(
      <DirectionalPad
        useActionButton
        buttonSize="44px"
        groupLabel="Touch pad"
        onUp={vi.fn()}
        onDown={vi.fn()}
        onLeft={vi.fn()}
        onRight={vi.fn()}
        labels={{
          up: "North",
          down: "South",
          left: "West",
          right: "East",
        }}
      />
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(4);
    for (const btn of buttons) {
      expect(btn).toHaveAttribute("data-action-button", "true");
      expect(btn.style.width).toBe("44px");
      expect(btn.style.height).toBe("44px");
    }
  });

  it("applies symmetric 4px Stargate chamfers with 0px borderRadius on both KInteractive and ActionButton paths without caller props", () => {
    const sgTokens = computeThemeTokens({
      layout: "stargate",
      palette: "stargate_sg1",
      device: "desk",
      dense: false,
    });

    const { unmount } = render(
      <ThemeContext.Provider value={sgTokens}>
        <DirectionalPad
          groupLabel="Stargate KInteractive pad"
          onUp={vi.fn()}
          onDown={vi.fn()}
          onLeft={vi.fn()}
          onRight={vi.fn()}
          onReset={vi.fn()}
        />
      </ThemeContext.Provider>
    );

    for (const btn of screen.getAllByRole("button")) {
      expect(btn.style.borderRadius).toBe("0px");
      expect(btn.style.clipPath).toBe(STARGATE_CHAMFER_CLIPS.compact);
    }
    unmount();

    render(
      <ThemeContext.Provider value={sgTokens}>
        <DirectionalPad
          useActionButton
          groupLabel="Stargate ActionButton pad"
          onUp={vi.fn()}
          onDown={vi.fn()}
          onLeft={vi.fn()}
          onRight={vi.fn()}
        />
      </ThemeContext.Provider>
    );

    for (const btn of screen.getAllByRole("button")) {
      expect(btn).toHaveAttribute("data-action-button", "true");
      expect(btn.style.borderRadius).toBe("0px");
      expect(btn.style.clipPath).toBe(STARGATE_CHAMFER_CLIPS.compact);
    }
  });
});

describe("FloaterWindow single-pointer move and resize popover (WCAG 2.5.7)", () => {
  it("moves, resizes, clamps within workspace bounds, resets, and restores focus on Escape", async () => {
    function DesktopHarness() {
      const { state, actions } = useApp();
      const chat = actions.flR("Chat");
      return (
        <div>
          <div data-testid="chat-rect">
            {chat.x},{chat.y},{chat.w},{chat.h}
          </div>
          <div data-testid="announcement">{state.announcement || ""}</div>
          <FloatersDesktop />
        </div>
      );
    }

    renderWithProviders(<DesktopHarness />);

    const toggle = screen.getByTestId("floater-controls-toggle-Chat");
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    const initialRect = screen.getByTestId("chat-rect").textContent;
    const [ix, iy, iw, ih] = initialRect.split(",").map(Number);

    // Open popover
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const popover = screen.getByTestId("floater-controls-popover-Chat");
    expect(popover).toBeInTheDocument();

    // Single-click move right and down
    fireEvent.click(screen.getByTestId("floater-move-Chat-right"));
    fireEvent.click(screen.getByTestId("floater-move-Chat-down"));
    const [mx, my] = screen
      .getByTestId("chat-rect")
      .textContent.split(",")
      .map(Number);
    expect(mx).toBe(ix + 24);
    expect(my).toBe(iy + 24);

    // Clamp at left/top workspace edge (0, 0)
    const moveLeftBtn = screen.getByTestId("floater-move-Chat-left");
    const moveUpBtn = screen.getByTestId("floater-move-Chat-up");
    for (let i = 0; i < 10; i++) {
      fireEvent.click(moveLeftBtn);
      fireEvent.click(moveUpBtn);
    }
    const [cx, cy] = screen
      .getByTestId("chat-rect")
      .textContent.split(",")
      .map(Number);
    expect(cx).toBe(0);
    expect(cy).toBe(0);

    // Single-click resize wider and taller
    fireEvent.click(screen.getByTestId("floater-resize-Chat-right"));
    fireEvent.click(screen.getByTestId("floater-resize-Chat-down"));
    const [, , rw, rh] = screen
      .getByTestId("chat-rect")
      .textContent.split(",")
      .map(Number);
    expect(rw).toBe(iw + 24);
    expect(rh).toBe(ih + 24);

    // Reset returns to default rect
    fireEvent.click(screen.getByTestId("floater-move-Chat-reset"));
    expect(screen.getByTestId("chat-rect").textContent).toBe(initialRect);

    // Escape closes popover and restores focus to toggle button
    fireEvent.keyDown(popover, { key: "Escape" });
    expect(
      screen.queryByTestId("floater-controls-popover-Chat")
    ).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => {
      expect(document.activeElement).toBe(toggle);
    });
  });
});

describe("World3D worn HUD single-pointer DirectionalPad popover (WCAG 2.5.7)", () => {
  it("opens HUD move popover, nudges within clamped scene bounds, resets, and returns focus on Escape", async () => {
    function WorldHarness() {
      const { state } = useApp();
      return (
        <div>
          <div data-testid="hud-pos">{JSON.stringify(state.hudPos)}</div>
          <World3D />
        </div>
      );
    }

    renderWithProviders(<WorldHarness />);

    const toggle = screen.getByTestId("hud-move-toggle-ao");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    const popover = screen.getByTestId("hud-move-popover-ao");
    expect(popover).toBeInTheDocument();

    // Mock scene bounds on the HUD panel so clamping is deterministic in jsdom
    const hudPanel = document.querySelector('[data-hud-panel="ao"]');
    const sceneParent = hudPanel.parentElement;
    Object.defineProperty(sceneParent, "clientWidth", {
      configurable: true,
      value: 300,
    });
    Object.defineProperty(sceneParent, "clientHeight", {
      configurable: true,
      value: 400,
    });
    Object.defineProperty(hudPanel, "offsetParent", {
      configurable: true,
      value: sceneParent,
    });
    Object.defineProperty(hudPanel, "offsetWidth", {
      configurable: true,
      value: 160,
    });
    Object.defineProperty(hudPanel, "offsetHeight", {
      configurable: true,
      value: 80,
    });

    const moveRight = screen.getByTestId("hud-pad-ao-right");
    const moveDown = screen.getByTestId("hud-pad-ao-down");
    expect(moveRight.getAttribute("aria-label")).toMatch(/Move .* right/i);
    expect(moveDown.getAttribute("aria-label")).toMatch(/Move .* down/i);
    for (let i = 0; i < 20; i++) {
      fireEvent.click(moveRight);
      fireEvent.click(moveDown);
    }

    const clamped = JSON.parse(screen.getByTestId("hud-pos").textContent).ao;
    expect(clamped.x).toBe(140); // 300 - 160
    expect(clamped.y).toBe(320); // 400 - 80

    fireEvent.click(screen.getByTestId("hud-pad-ao-reset"));
    const resetPos = JSON.parse(screen.getByTestId("hud-pos").textContent).ao;
    expect(resetPos.x).toBeLessThan(140);

    fireEvent.keyDown(popover, { key: "Escape" });
    expect(screen.queryByTestId("hud-move-popover-ao")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).toBe(toggle);
    });
  });
});

describe("Map visible 44x44px DirectionalPad pan controls (WCAG 2.5.7 / 2.5.8)", () => {
  it("renders visible 44x44px ActionButton pan controls inside .map-control-overlay and pans in all directions", () => {
    function MapHarness() {
      const { state } = useApp();
      return (
        <div>
          <div data-testid="toast">{state.toast || ""}</div>
          <MapScreen />
        </div>
      );
    }

    renderWithProviders(<MapHarness />);

    const panOverlay = screen.getByTestId("map-pan-pad");
    expect(panOverlay.classList.contains("map-control-overlay")).toBe(true);

    const north = screen.getByRole("button", { name: "Pan map north" });
    const south = screen.getByRole("button", { name: "Pan map south" });
    const west = screen.getByRole("button", { name: "Pan map west" });
    const east = screen.getByRole("button", { name: "Pan map east" });
    const reset = screen.getByRole("button", { name: "Reset map pan" });

    for (const btn of [north, south, west, east, reset]) {
      expect(btn).toHaveAttribute("data-action-button", "true");
      expect(btn.style.width).toBe("44px");
      expect(btn.style.height).toBe("44px");
    }

    fireEvent.click(north);
    expect(screen.getByTestId("toast").textContent).toBe("Panned map north");

    fireEvent.click(east);
    expect(screen.getByTestId("toast").textContent).toBe("Panned map east");

    fireEvent.click(south);
    expect(screen.getByTestId("toast").textContent).toBe("Panned map south");

    fireEvent.click(west);
    expect(screen.getByTestId("toast").textContent).toBe("Panned map west");

    fireEvent.click(reset);
    expect(screen.getByTestId("toast").textContent).toBe(
      "Reset map pan offset"
    );
  });
});

describe("ConsoleFrame visible camera DirectionalPad (WCAG 2.5.7)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("orbits and resets the console camera with single clicks without starting a scene drag", () => {
    function ConsoleHarness() {
      const { state, actions } = useApp();
      useEffect(() => {
        actions.setLayout("lcars");
        actions.setScreen("3D View");
      }, [actions]);
      return (
        <div>
          <div data-testid="console-cam">
            {state.cHdg},{state.cPitch},{String(state.cDrag)}
          </div>
          <ConsoleFrame />
        </div>
      );
    }

    renderWithProviders(<ConsoleHarness />);

    expect(screen.getByTestId("console-cam").textContent).toBe("214,0,false");

    const orbitRight = screen.getByRole("button", {
      name: "Orbit camera right",
    });
    fireEvent.mouseDown(orbitRight);
    expect(screen.getByTestId("console-cam").textContent).toBe("214,0,false");

    fireEvent.click(orbitRight);
    expect(screen.getByTestId("console-cam").textContent).toBe("229,0,false");

    fireEvent.click(screen.getByRole("button", { name: "Orbit camera up" }));
    expect(screen.getByTestId("console-cam").textContent).toBe("229,-10,false");

    fireEvent.click(screen.getByRole("button", { name: "Orbit camera left" }));
    expect(screen.getByTestId("console-cam").textContent).toBe("214,-10,false");

    fireEvent.click(screen.getByRole("button", { name: "Orbit camera down" }));
    expect(screen.getByTestId("console-cam").textContent).toBe("214,0,false");

    fireEvent.click(screen.getByRole("button", { name: "Orbit camera right" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset camera" }));
    expect(screen.getByTestId("console-cam").textContent).toBe("214,0,false");
  });
});
