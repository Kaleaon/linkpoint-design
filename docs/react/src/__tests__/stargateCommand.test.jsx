import { describe, it, expect, vi, afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { AppContext } from "../context/AppContext.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";
import DeviceFrame from "../components/DeviceFrame.jsx";
import StargateChevronStrip from "../components/StargateChevronStrip.jsx";
import {
  computeThemeTokens,
  computeThemeRuntime,
} from "../theme/computeTheme.js";
import {
  CHAMFER_MODES,
  actionButtonStyle,
  cardLooks,
  chamferClipPath,
  floaterWindowChromeStyle,
} from "../theme/look.js";
import { ratio } from "../theme/color.js";
import { NAV_ALL } from "../data/content.js";
import { DEVICES, CBTN } from "../theme/constants.js";

vi.mock("../components/ScreenBody.jsx", () => ({
  default: () => <div data-testid="screen-body-mock">SCREEN BODY</div>,
}));

const STUB_CF = () => ({
  bar: 56,
  rail: 108,
  cur: 26,
  gap: 4,
  foot: 22,
  dock: 58,
  rad: 22,
  wide: false,
  availH: 700,
});

function buildTestState(overrides = {}) {
  return {
    layout: "stargate",
    palette: "stargate_sg1",
    screen: "Chat",
    device: "and",
    cond: "normal",
    dense: false,
    largeType: false,
    menu: null,
    cHdg: 214,
    cPitch: 0,
    cDrag: false,
    cCam: "ORBIT",
    cDock: Object.keys(CBTN).slice(0, 2),
    cTog: {},
    cEdit: false,
    cPad: true,
    cHeld: "",
    cRun: false,
    cFlash: "",
    cReason: "",
    cacheCleared: false,
    dismissed: {},
    toggles: {},
    pinned: {},
    invOpen: {},
    tabs: {},
    prefs: {
      telemetryVerbosity: "simple",
      cacheLimit: "512 MB",
      cacheLoc: "Internal",
      draw: "128m",
      quality: "High",
      fps: "60 FPS",
    },
    flOpen: { Chat: true, Radar: true, Friends: false, Inventory: false },
    flMin: { Chat: false, Radar: false },
    flShade: { Chat: false, Radar: false },
    flZ: ["Radar", "Chat"],
    ...overrides,
  };
}

function buildTestActions(overrides = {}) {
  return {
    setScreen: vi.fn(),
    setMenu: vi.fn(),
    notify: vi.fn(),
    setDialog: vi.fn(),
    setTab: vi.fn(),
    cTap: vi.fn(),
    cPress: vi.fn(),
    cHold: vi.fn(),
    holdStart: vi.fn(),
    holdEnd: vi.fn(),
    addSlot: vi.fn(),
    removeDockSlot: vi.fn(),
    endEdit: vi.fn(),
    sceneDown: vi.fn(),
    sceneMove: vi.fn(),
    sceneUp: vi.fn(),
    orbitCamera: vi.fn(),
    resetCamera: vi.fn(),
    flFocus: vi.fn(),
    flMove: vi.fn(),
    flDrag: vi.fn(),
    flResize: vi.fn(),
    flToggle: vi.fn(),
    flR: (id) =>
      id === "Chat"
        ? { x: 20, y: 24, w: 424, h: 296 }
        : { x: 462, y: 24, w: 372, h: 296 },
    allGrids: () => [{ key: "sl", label: "Second Life" }],
    dispatchIntent: vi.fn(),
    ...overrides,
  };
}

function renderDeviceFrame(stateOverrides = {}, actionOverrides = {}) {
  const state = buildTestState(stateOverrides);
  const actions = buildTestActions(actionOverrides);
  const tokens = computeThemeTokens(state);
  const d = DEVICES[state.device] || DEVICES.and;
  const runtime = computeThemeRuntime(
    state,
    () => ({ ...STUB_CF(), wide: d.w >= 700 }),
    tokens
  );
  const themeValue = { ...tokens, ...runtime };

  const result = render(
    <AppContext.Provider value={{ state, actions }}>
      <ThemeContext.Provider value={themeValue}>
        <DeviceFrame />
      </ThemeContext.Provider>
    </AppContext.Provider>
  );

  return { ...result, state, actions, tokens, runtime };
}

function countPolygonVertices(clipPath) {
  const match =
    typeof clipPath === "string" && clipPath.match(/^polygon\((.+)\)$/);
  if (!match) return 0;
  return match[1].split(",").filter((v) => v.trim().length > 0).length;
}

function expectEightVertexSymmetricChamfer(clipPath, expectedCut) {
  expect(countPolygonVertices(clipPath)).toBe(8);
  if (expectedCut) {
    expect(clipPath).toBe(
      chamferClipPath(expectedCut, CHAMFER_MODES.SYMMETRIC_FOUR_CORNER)
    );
  }
}

function collectPillOrElbowViolations(root) {
  const violations = [];
  const all = [root, ...root.querySelectorAll("*")];
  for (const el of all) {
    const br = el.style?.borderRadius || "";
    if (br.includes("999px")) {
      violations.push(`999px borderRadius on <${el.tagName}>: ${br}`);
    }
    if (br.includes("/")) {
      violations.push(`quarter-ellipse borderRadius on <${el.tagName}>: ${br}`);
    }
  }
  return violations;
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Stargate Command Shell & Desktop Tactical Chrome", () => {
  describe("Requirement 1: Runtime flag separation in computeThemeRuntime", () => {
    it("separates Stargate flags from LCARS flags across phone, tablet, and desktop", () => {
      for (const device of ["and", "tab"]) {
        const state = buildTestState({ layout: "stargate", device });
        const tokens = computeThemeTokens(state);
        const runtime = computeThemeRuntime(state, STUB_CF, tokens);

        expect(runtime.isStargate).toBe(true);
        expect(runtime.isStargateConsole).toBe(true);
        expect(runtime.isStargateDesk).toBe(false);
        expect(runtime.isConsole).toBe(false);
        expect(runtime.isSweepDesk).toBe(false);
        expect(runtime.bleed).toBe(true);
      }

      const deskState = buildTestState({ layout: "stargate", device: "desk" });
      const deskTokens = computeThemeTokens(deskState);
      const deskRuntime = computeThemeRuntime(deskState, STUB_CF, deskTokens);
      expect(deskRuntime.isStargate).toBe(true);
      expect(deskRuntime.isStargateDesk).toBe(true);
      expect(deskRuntime.isStargateConsole).toBe(false);
      expect(deskRuntime.isConsole).toBe(false);
      expect(deskRuntime.isSweepDesk).toBe(false);
      expect(deskRuntime.isFloat).toBe(true);
    });

    it("preserves LCARS and Sweep runtime flags without activating Stargate flags", () => {
      for (const layout of ["lcars", "sweep"]) {
        const mobileState = buildTestState({ layout, device: "and" });
        const mobileTokens = computeThemeTokens(mobileState);
        const mobileRuntime = computeThemeRuntime(
          mobileState,
          STUB_CF,
          mobileTokens
        );
        expect(mobileRuntime.isConsole).toBe(true);
        expect(mobileRuntime.isStargate).toBe(false);
        expect(mobileRuntime.isStargateConsole).toBe(false);

        const deskState = buildTestState({ layout, device: "desk" });
        const deskTokens = computeThemeTokens(deskState);
        const deskRuntime = computeThemeRuntime(deskState, STUB_CF, deskTokens);
        expect(deskRuntime.isSweepDesk).toBe(true);
        expect(deskRuntime.isStargate).toBe(false);
        expect(deskRuntime.isStargateDesk).toBe(false);
      }
    });
  });

  describe("Requirement 5: Shared floaterWindowChromeStyle chamfered frames", () => {
    it("applies chamfered frame styling for stargate instead of 22px rounded LCARS corners", () => {
      const tokens = computeThemeTokens(
        buildTestState({ layout: "stargate", device: "desk" })
      );
      const expanded = floaterWindowChromeStyle(tokens.V, tokens.LK, {
        isActive: true,
        isShaded: false,
        isSweepDesk: false,
        isStargateDesk: true,
        layoutId: "stargate",
      });
      expect(expanded.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(expanded.clipPath, "12px");

      const shaded = floaterWindowChromeStyle(tokens.V, tokens.LK, {
        isActive: false,
        isShaded: true,
        isSweepDesk: false,
        isStargateDesk: true,
        layoutId: "stargate",
      });
      expect(shaded.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(shaded.clipPath, "6px");

      // Shared cardLooks and actionButtonStyle emit 8-vertex symmetric cuts for Stargate
      // and preserve 6-vertex asymmetric cuts for Cyberpunk.
      const stargateCards = cardLooks(
        tokens.V,
        tokens.pad,
        "stargate",
        tokens.LK
      );
      expectEightVertexSymmetricChamfer(stargateCards.chamfer.clipPath, "10px");

      const stargateBtn = actionButtonStyle(
        tokens.V,
        tokens.t.font,
        { label: "Engage" },
        "chamfer",
        "stargate"
      );
      expectEightVertexSymmetricChamfer(stargateBtn.clipPath, "6px");

      const cyberTokens = computeThemeTokens(
        buildTestState({ layout: "cyberpunk", palette: "ink", device: "desk" })
      );
      const cyberCards = cardLooks(
        cyberTokens.V,
        cyberTokens.pad,
        "cyberpunk",
        cyberTokens.LK
      );
      expect(countPolygonVertices(cyberCards.chamfer.clipPath)).toBe(6);
      expect(cyberCards.chamfer.clipPath).toBe(
        chamferClipPath("8px", CHAMFER_MODES.ASYMMETRIC_TWO_CORNER)
      );
      const cyberFloater = floaterWindowChromeStyle(
        cyberTokens.V,
        cyberTokens.LK,
        {
          isActive: true,
          isShaded: false,
          layoutId: "cyberpunk",
        }
      );
      expect(countPolygonVertices(cyberFloater.clipPath)).toBe(6);
      expect(cyberFloater.clipPath).toBe(
        chamferClipPath("8px", CHAMFER_MODES.ASYMMETRIC_TWO_CORNER)
      );
    });

    it("keeps 22px rounded LCARS corners intact when isSweepDesk is true", () => {
      const tokens = computeThemeTokens(
        buildTestState({ layout: "lcars", palette: "lcars", device: "desk" })
      );
      const expanded = floaterWindowChromeStyle(tokens.V, tokens.LK, {
        isActive: true,
        isShaded: false,
        isSweepDesk: true,
        layoutId: "lcars",
      });
      expect(expanded.borderRadius).toBe("22px 22px 14px 14px");

      const shaded = floaterWindowChromeStyle(tokens.V, tokens.LK, {
        isActive: true,
        isShaded: true,
        isSweepDesk: true,
        layoutId: "lcars",
      });
      expect(shaded.borderRadius).toBe("22px");
    });
  });

  describe("Requirements 2, 3, 4: Mobile & Tablet StargateCommandFrame", () => {
    it.each(["and", "tab"])(
      "mounts StargateCommandFrame instead of ConsoleFrame on %s with 7 chevrons, chamfered frames, and tactical sweep dock",
      (device) => {
        const setScreen = vi.fn();
        const { container } = renderDeviceFrame(
          { layout: "stargate", device, screen: "Chat" },
          { setScreen }
        );

        expect(
          screen.getByTestId("stargate-command-frame")
        ).toBeInTheDocument();
        expect(screen.queryByText("4471-00")).not.toBeInTheDocument();
        expect(screen.queryByText(/LCARS/i)).not.toBeInTheDocument();

        // 7-chevron telemetry strip with distinct locked and active states
        const strip = screen.getByTestId("stargate-chevron-strip");
        const chevrons = strip.querySelectorAll("[data-chevron-index]");
        expect(chevrons).toHaveLength(7);
        const states = Array.from(chevrons).map((el) =>
          el.getAttribute("data-chevron-state")
        );
        expect(states).toContain("locked");
        expect(states).toContain("active");

        // 8-vertex symmetric chamfered frames and items on header, plate, Theme Studio, viewport, dock, chevrons, and status
        expectEightVertexSymmetricChamfer(
          screen.getByTestId("stargate-telemetry-header").style.clipPath,
          "10px"
        );
        expectEightVertexSymmetricChamfer(
          screen.getByTestId("stargate-plate").style.clipPath,
          "6px"
        );
        expectEightVertexSymmetricChamfer(
          screen.getByRole("button", { name: "Open Theme Studio" }).style
            .clipPath,
          "6px"
        );
        expectEightVertexSymmetricChamfer(
          screen.getByTestId("stargate-viewport").style.clipPath,
          "10px"
        );
        expectEightVertexSymmetricChamfer(
          screen.getByTestId("stargate-tactical-dock").style.clipPath,
          "10px"
        );
        for (const el of chevrons) {
          expectEightVertexSymmetricChamfer(el.style.clipPath, "4px");
        }
        expectEightVertexSymmetricChamfer(
          screen.getByTestId("stargate-chevron-status").style.clipPath,
          "4px"
        );

        // All primary navigation targets reachable in tactical sweep dock
        const dock = screen.getByTestId("stargate-tactical-dock");
        const dockButtons = dock.querySelectorAll("[data-dock-item]");
        expect(dockButtons).toHaveLength(NAV_ALL.length);
        for (const btn of dockButtons) {
          expectEightVertexSymmetricChamfer(btn.style.clipPath, "6px");
        }

        fireEvent.click(dockButtons[dockButtons.length - 1]);
        expect(setScreen).toHaveBeenCalledWith(NAV_ALL[NAV_ALL.length - 1].id);

        // Keyboard arrow navigation across dock buttons
        dockButtons[0].focus();
        fireEvent.keyDown(dockButtons[0], { key: "ArrowRight" });
        expect(document.activeElement).toBe(dockButtons[1]);

        // Zero LCARS pills or quarter-ellipse elbows
        expect(collectPillOrElbowViolations(container)).toEqual([]);
      }
    );

    it("renders 3D View inside the chamfered viewport with sim status and advances telemetry on tick", () => {
      vi.useFakeTimers();
      renderDeviceFrame({
        layout: "stargate",
        device: "and",
        screen: "3D View",
      });

      expect(screen.getByTestId("stargate-screen-title")).toHaveTextContent(
        "Heliotrope"
      );
      expect(screen.getByTestId("screen-body-mock")).toBeInTheDocument();

      const strip = screen.getByTestId("stargate-chevron-strip");
      const beforeStates = Array.from(
        strip.querySelectorAll("[data-chevron-index]")
      ).map((el) => el.getAttribute("data-chevron-state"));

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      const afterStates = Array.from(
        strip.querySelectorAll("[data-chevron-index]")
      ).map((el) => el.getAttribute("data-chevron-state"));

      expect(afterStates).not.toEqual(beforeStates);
    });

    it("freezes chevron transitions when prefers-reduced-motion is enabled", () => {
      const originalMatchMedia = window.matchMedia;
      window.matchMedia = vi.fn().mockImplementation((query) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      }));

      try {
        const tokens = computeThemeTokens(
          buildTestState({ layout: "stargate", device: "and" })
        );
        const { container } = render(
          <ThemeContext.Provider value={tokens}>
            <StargateChevronStrip tick={0} />
          </ThemeContext.Provider>
        );
        const strip = container.querySelector(
          '[data-testid="stargate-chevron-strip"]'
        );
        expect(strip.getAttribute("data-reduced-motion")).toBe("true");
        const chevrons = strip.querySelectorAll("[data-chevron-index]");
        expect(chevrons).toHaveLength(7);
        for (const el of chevrons) {
          expect(el.style.transition).toBe("none");
        }
      } finally {
        window.matchMedia = originalMatchMedia;
      }
    });
  });

  describe("Requirements 6 & 7: Desktop Stargate Tactical Chrome", () => {
    it("renders chamfered floaters, SGC/CHEV badges, compact 7-chevron strip, and zero LCARS badges or 999px pills", () => {
      const { container } = renderDeviceFrame({
        layout: "stargate",
        device: "desk",
        screen: "Chat",
      });

      // No LCARS text anywhere on desktop Stargate
      expect(screen.queryByText(/LCARS/i)).not.toBeInTheDocument();

      // Active floater shows SGC, inactive floater shows CHEV
      const badges = screen.getAllByTestId("stargate-floater-badge");
      expect(badges.map((b) => b.textContent)).toEqual(
        expect.arrayContaining(["SGC", "CHEV"])
      );

      // Floaters use 8-vertex symmetric chamfered polygon clip-path and 0px border-radius
      const chatFloater = container.querySelector('[data-floater-id="Chat"]');
      expect(chatFloater.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(chatFloater.style.clipPath, "12px");

      // Floater titlebar control buttons use 8-vertex symmetric 4px chamfers
      const shadeBtn = chatFloater.querySelector(
        'button[aria-label="Shade (Rollup)"]'
      );
      const minBtn = chatFloater.querySelector('button[aria-label="Minimize"]');
      const closeBtn = chatFloater.querySelector('button[aria-label="Close"]');
      expect(shadeBtn).toBeTruthy();
      expect(minBtn).toBeTruthy();
      expect(closeBtn).toBeTruthy();
      for (const btn of [shadeBtn, minBtn, closeBtn]) {
        expect(btn.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(btn.style.clipPath, "4px");
      }

      // Compact 7-chevron status strip in MenuBar uses 8-vertex 4px chamfers
      const compactStrip = screen.getByTestId("stargate-chevron-strip-compact");
      const compactChevrons = compactStrip.querySelectorAll(
        "[data-chevron-index]"
      );
      expect(compactChevrons).toHaveLength(7);
      for (const el of compactChevrons) {
        expectEightVertexSymmetricChamfer(el.style.clipPath, "4px");
      }

      // Zero 999px pill controls or quarter-ellipse elbows across entire desktop chrome
      expect(collectPillOrElbowViolations(container)).toEqual([]);
    });

    it("renders 8-vertex symmetric chamfers on Stargate desktop MenuBar dropdown, Camera HUD, and modal", () => {
      const { unmount } = renderDeviceFrame({
        layout: "stargate",
        device: "desk",
        screen: "Login",
        menu: "File",
      });

      // MenuBar dropdown
      const dropdown = screen.getByRole("menu", { name: "File" });
      expect(dropdown.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(dropdown.style.clipPath, "8px");

      // Desktop modal for overlay screen ("Login")
      const overlayBackdrop = screen.getByTestId("desktop-screen-overlay");
      const modalSurface = overlayBackdrop.firstElementChild;
      expect(modalSurface.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(modalSurface.style.clipPath, "10px");

      // Camera & Orbit HUD (open by default on desktop)
      const camLabel = screen.getByText("CAMERA CONTROLS");
      const camHud = camLabel.parentElement.parentElement;
      expect(camHud.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(camHud.style.clipPath, "8px");
      unmount();
    });

    it("preserves LCARS ConsoleFrame on mobile and LCARS badge + 999px pills on desktop", () => {
      const mobile = renderDeviceFrame({
        layout: "lcars",
        palette: "lcars",
        device: "and",
        screen: "Chat",
      });
      expect(
        screen.queryByTestId("stargate-command-frame")
      ).not.toBeInTheDocument();
      expect(screen.getByLabelText("Console Navigation")).toBeInTheDocument();
      mobile.unmount();

      renderDeviceFrame({
        layout: "lcars",
        palette: "lcars",
        device: "desk",
        screen: "Chat",
      });
      expect(screen.getByText("LCARS")).toBeInTheDocument();
      expect(screen.getByText("SYS")).toBeInTheDocument();
      expect(
        screen.queryByTestId("stargate-chevron-strip-compact")
      ).not.toBeInTheDocument();
    });
  });

  describe("Guardrail: Palette contrast across compatible Stargate palettes", () => {
    it.each([
      "stargate_sg1",
      "stargate_atlantis",
      "stargate_destiny",
      "ink",
      "paper",
    ])(
      "maintains >= 4.5:1 contrast for chevron and tactical ink on %s",
      (palette) => {
        const { V, ink } = computeThemeTokens(
          buildTestState({ layout: "stargate", palette, device: "and" })
        );
        const activeFg = ink(V.pri, [V.onpri, V.bg, V.ink]);
        const lockedFg = ink(V.sec, [V.onsec, V.bg, V.ink]);
        const standbyFg = ink(V.surf2, [V.ink, V.ink2, V.bg]);

        expect(ratio(activeFg, V.pri)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(lockedFg, V.sec)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(standbyFg, V.surf2)).toBeGreaterThanOrEqual(4.5);
      }
    );
  });
});
