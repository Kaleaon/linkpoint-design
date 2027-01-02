import { describe, it, expect, vi, afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { AppContext } from "../context/AppContext.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";
import DeviceFrame from "../components/DeviceFrame.jsx";
import StargateChevronStrip from "../components/StargateChevronStrip.jsx";
import Login from "../screens/Login.jsx";
import RadarScope from "../components/RadarScope.jsx";
import FormSwitch from "../components/FormSwitch.jsx";
import SystemDialog from "../components/SystemDialog.jsx";
import Toast from "../components/Toast.jsx";
import { ShellContext } from "../context/ShellContext.jsx";
import {
  computeThemeTokens,
  computeThemeRuntime,
} from "../theme/computeTheme.js";
import {
  CHAMFER_MODES,
  STARGATE_CHAMFER_CLIPS,
  actionButtonStyle,
  cardLooks,
  chamferClipPath,
  floaterWindowChromeStyle,
  isStargateChrome,
  stargateChamferStyle,
  stargateSwitchStyle,
  stargateDialogStyle,
  stargateToastStyle,
  stargateTaskbarControlStyle,
  stargateDesktopControlStyle,
  stargateMenuTriggerStyle,
  stargatePopoverStyle,
} from "../theme/look.js";
import * as sharedLook from "../../../shared/look.js";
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

  describe("Centralized Stargate chamfer helpers & six preview surfaces", () => {
    function renderWithProviders(
      ui,
      stateOverrides = {},
      actionOverrides = {}
    ) {
      const state = buildTestState({
        loginMode: "grid",
        loginGrid: "sl",
        loginAvatarName: "Ruth Resident",
        loginPassword: "secret",
        storedAccounts: [],
        rMode: "AV",
        rOpen: null,
        rMenu: null,
        dialog: null,
        toast: "",
        ...stateOverrides,
      });
      const actions = buildTestActions({
        radarBlipPick: vi.fn(),
        setLoginMode: vi.fn(),
        setLoginGrid: vi.fn(),
        setLoginAvatarName: vi.fn(),
        setLoginPassword: vi.fn(),
        connectLogin: vi.fn(),
        openAddGrid: vi.fn(),
        ...actionOverrides,
      });
      const tokens = computeThemeTokens(state);
      const d = DEVICES[state.device] || DEVICES.and;
      const runtime = computeThemeRuntime(
        state,
        () => ({ ...STUB_CF(), wide: d.w >= 700 }),
        tokens
      );
      const themeValue = { ...tokens, ...runtime };
      const shellValue = {
        openThemeStudio: vi.fn(),
        closeThemeStudio: vi.fn(),
        themeStudioOpen: false,
      };
      const result = render(
        <AppContext.Provider value={{ state, actions }}>
          <ShellContext.Provider value={shellValue}>
            <ThemeContext.Provider value={themeValue}>
              {ui}
            </ThemeContext.Provider>
          </ShellContext.Provider>
        </AppContext.Provider>
      );
      return { ...result, state, actions, tokens, runtime };
    }

    it("exports shared Stargate chrome helpers from docs/shared/look.js with 1:1 re-export parity", () => {
      expect(STARGATE_CHAMFER_CLIPS).toBe(sharedLook.STARGATE_CHAMFER_CLIPS);
      expect(isStargateChrome).toBe(sharedLook.isStargateChrome);
      expect(stargateChamferStyle).toBe(sharedLook.stargateChamferStyle);
      expect(stargateSwitchStyle).toBe(sharedLook.stargateSwitchStyle);
      expect(stargateDialogStyle).toBe(sharedLook.stargateDialogStyle);
      expect(stargateToastStyle).toBe(sharedLook.stargateToastStyle);
      expect(stargateTaskbarControlStyle).toBe(
        sharedLook.stargateTaskbarControlStyle
      );
      expect(stargateDesktopControlStyle).toBe(
        sharedLook.stargateDesktopControlStyle
      );
      expect(stargateMenuTriggerStyle).toBe(
        sharedLook.stargateMenuTriggerStyle
      );
      expect(stargatePopoverStyle).toBe(sharedLook.stargatePopoverStyle);

      const sgTokens = computeThemeTokens(
        buildTestState({ layout: "stargate" })
      );
      const termTokens = computeThemeTokens(
        buildTestState({ layout: "terminal", palette: "emerald" })
      );

      expect(isStargateChrome("stargate", sgTokens.LK, sgTokens.V)).toBe(true);
      expect(isStargateChrome("terminal", termTokens.LK, termTokens.V)).toBe(
        false
      );

      const chamfer = stargateChamferStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
        variant: "frame",
      });
      expect(chamfer.borderRadius).toBe("0px");
      expect(chamfer.clipPath).toContain("polygon(");
      expect(
        stargateChamferStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        })
      ).toEqual({});

      const sw = stargateSwitchStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
        isOn: true,
      });
      expect(sw.active).toBe(true);
      expect(sw.track.borderRadius).toBe("0px");
      expect(sw.track.clipPath).toContain("polygon(");
      expect(sw.thumb.borderRadius).toBe("0px");
      expect(sw.thumb.clipPath).toContain("polygon(");
      expect(
        stargateSwitchStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        }).active
      ).toBe(false);

      const dlg = stargateDialogStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
      });
      expect(dlg.active).toBe(true);
      expect(dlg.sheet.borderRadius).toBe("0px");
      expect(dlg.sheet.clipPath).toContain("polygon(");
      expect(dlg.button.borderRadius).toBe("0px");
      expect(dlg.button.clipPath).toContain("polygon(");

      const toast = stargateToastStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
      });
      expect(toast.borderRadius).toBe("0px");
      expect(toast.clipPath).toContain("polygon(");
      expect(
        stargateToastStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        })
      ).toEqual({});

      const taskbar = stargateTaskbarControlStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
      });
      expect(taskbar.borderRadius).toBe("0px");
      expect(taskbar.clipPath).toContain("polygon(");
      expect(
        stargateTaskbarControlStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        })
      ).toEqual({});

      const desktopCtrl = stargateDesktopControlStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
      });
      expect(desktopCtrl.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(desktopCtrl.clipPath, "4px");
      expect(
        stargateDesktopControlStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        })
      ).toEqual({});

      const menuTrigger = stargateMenuTriggerStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
        open: true,
      });
      expect(menuTrigger.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(menuTrigger.clipPath, "4px");
      expect(menuTrigger.border).toContain(sgTokens.V.pri);
      expect(
        stargateMenuTriggerStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        })
      ).toEqual({});

      const popover = stargatePopoverStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
      });
      expect(popover.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(popover.clipPath, "8px");
      expect(popover.border).toContain(sgTokens.V.pri);
      expect(
        stargatePopoverStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        })
      ).toEqual({});
    });

    it("renders StargateChevronStrip in Login.jsx when Stargate mode is active and omits striped banner", () => {
      const { container, unmount } = renderWithProviders(<Login />, {
        layout: "stargate",
        screen: "Login",
      });

      const header = screen.getByTestId("login-header-chrome");
      expect(header).toHaveAttribute(
        "data-login-header-style",
        "STARGATE_CHEVRONS"
      );
      expect(header.style.borderRadius).toBe("0px");
      expect(header.style.clipPath).toContain("polygon(");

      const strip = screen.getByTestId("stargate-chevron-strip");
      expect(strip.querySelectorAll("[data-chevron-index]")).toHaveLength(7);

      // No diagonal repeating-linear-gradient striped banner
      const html = container.innerHTML;
      expect(html).not.toContain("repeating-linear-gradient(-45deg");
      unmount();

      // Non-Stargate layout does not render StargateChevronStrip
      renderWithProviders(<Login />, {
        layout: "terminal",
        palette: "emerald",
        screen: "Login",
      });
      expect(
        screen.queryByTestId("stargate-chevron-strip")
      ).not.toBeInTheDocument();
    });

    it("renders 7 perimeter chevrons, crosshair reticle, and angular legend in RadarScope.jsx while keeping blips interactive", () => {
      const radarBlipPick = vi.fn();
      const { container, unmount } = renderWithProviders(
        <RadarScope />,
        { layout: "stargate", screen: "Radar" },
        { radarBlipPick }
      );

      const reticle = screen.getByTestId("radar-stargate-reticle");
      expect(
        reticle.querySelector('[data-reticle-axis="horizontal"]')
      ).toBeInTheDocument();
      expect(
        reticle.querySelector('[data-reticle-axis="vertical"]')
      ).toBeInTheDocument();

      const chevrons = screen.getByTestId("radar-stargate-chevrons");
      const markers = chevrons.querySelectorAll("[data-radar-chevron]");
      expect(markers).toHaveLength(7);
      for (const m of markers) {
        expect(m.style.borderRadius).toBe("0px");
        expect(m.style.clipPath).toContain("polygon(");
      }

      const legendIndicators = container.querySelectorAll(
        '[data-radar-legend-indicator="stargate"]'
      );
      expect(legendIndicators).toHaveLength(3);
      for (const ind of legendIndicators) {
        expect(ind.style.borderRadius).toBe("0px");
        expect(ind.style.clipPath).toContain("polygon(");
      }

      // Blip click handler remains intact
      const blips = container.querySelectorAll('[aria-label^="Radar blip "]');
      expect(blips.length).toBeGreaterThan(0);
      fireEvent.click(blips[0]);
      expect(radarBlipPick).toHaveBeenCalledTimes(1);
      unmount();

      // Non-Stargate layout omits Stargate overlay and keeps circular legend indicators
      const nonSg = renderWithProviders(<RadarScope />, {
        layout: "terminal",
        palette: "emerald",
        screen: "Radar",
      });
      expect(
        screen.queryByTestId("radar-stargate-reticle")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("radar-stargate-chevrons")
      ).not.toBeInTheDocument();
      const stdIndicators = nonSg.container.querySelectorAll(
        '[data-radar-legend-indicator="standard"]'
      );
      expect(stdIndicators).toHaveLength(3);
      for (const ind of stdIndicators) {
        expect(ind.style.borderRadius).toBe("50%");
      }
    });

    it("applies chamfered track and thumb geometry to FormSwitch.jsx in Stargate mode while preserving ARIA and keyboard semantics", () => {
      const onChange = vi.fn();
      const { unmount } = renderWithProviders(
        <FormSwitch
          checked={false}
          onChange={onChange}
          aria-label="Iris shield"
        />,
        { layout: "stargate" }
      );

      const sw = screen.getByRole("switch", { name: "Iris shield" });
      expect(sw).toHaveAttribute("aria-checked", "false");
      expect(sw.style.borderRadius).toBe("0px");
      expect(sw.style.clipPath).toContain("polygon(");

      const thumb = sw.querySelector('[data-switch-thumb="true"]');
      expect(thumb.style.borderRadius).toBe("0px");
      expect(thumb.style.clipPath).toContain("polygon(");

      fireEvent.keyDown(sw, { key: " " });
      expect(onChange).toHaveBeenCalledWith(true);
      unmount();

      // Non-Stargate keeps rounded radius without chamfer clipPath
      renderWithProviders(
        <FormSwitch checked={true} onChange={vi.fn()} aria-label="Sound" />,
        { layout: "polished", palette: "emerald" }
      );
      const nonSgSw = screen.getByRole("switch", { name: "Sound" });
      expect(nonSgSw.style.clipPath).toBe("");
      expect(nonSgSw.style.borderRadius).not.toBe("0px");
    });

    it("applies Stargate chamfered sheet, metadata, input, and button styles in SystemDialog.jsx", () => {
      const { unmount } = renderWithProviders(<SystemDialog />, {
        layout: "stargate",
        dialog: "Pay L$",
      });

      const sheet = screen.getByTestId("system-dialog-sheet");
      expect(sheet.style.borderRadius).toBe("0px");
      expect(sheet.style.clipPath).toContain("polygon(");

      const meta = screen.getByTestId("system-dialog-meta");
      expect(meta.style.borderRadius).toBe("0px");
      expect(meta.style.clipPath).toContain("polygon(");

      const otherBtn = screen.getByRole("button", { name: /OTHER AMOUNT/i });
      expect(otherBtn.style.borderRadius).toBe("0px");
      expect(otherBtn.style.clipPath).toContain("polygon(");

      // Open custom payment input and verify chamfered input & submit button
      fireEvent.click(otherBtn);
      const customSection = screen.getByTestId("custom-payment-section");
      expect(customSection.style.borderRadius).toBe("0px");
      expect(customSection.style.clipPath).toContain("polygon(");

      const input = screen.getByPlaceholderText("Enter L$ amount");
      expect(input.style.borderRadius).toBe("0px");
      expect(input.style.clipPath).toContain("polygon(");

      const submitBtn = screen.getByTestId("custom-payment-submit");
      expect(submitBtn.style.borderRadius).toBe("0px");
      expect(submitBtn.style.clipPath).toContain("polygon(");
      unmount();

      // Non-Stargate layout preserves rounded sheet without chamfer clipPath
      renderWithProviders(<SystemDialog />, {
        layout: "polished",
        palette: "emerald",
        dialog: "Pay L$",
      });
      const nonSgSheet = screen.getByTestId("system-dialog-sheet");
      expect(nonSgSheet.style.clipPath).toBe("");
      expect(nonSgSheet.style.borderRadius).not.toBe("0px");
    });

    it("applies Stargate chamfered chrome to Toast.jsx in Stargate mode", () => {
      const { unmount } = renderWithProviders(<Toast />, {
        layout: "stargate",
        toast: "Chevron 7 locked",
      });

      const toast = screen.getByRole("status");
      expect(toast).toHaveTextContent("Chevron 7 locked");
      expect(toast.style.borderRadius).toBe("0px");
      expect(toast.style.clipPath).toContain("polygon(");
      unmount();

      renderWithProviders(<Toast />, {
        layout: "polished",
        palette: "emerald",
        toast: "Saved",
      });
      const nonSgToast = screen.getByRole("status");
      expect(nonSgToast.style.clipPath).toBe("");
      expect(nonSgToast.style.borderRadius).not.toBe("0px");
    });

    it("applies shared Stargate chamfer styles to FloatersDesktop footer quick-chat, SAY, floater tabs, CAM HUD, and dock buttons", () => {
      const { container } = renderDeviceFrame({
        layout: "stargate",
        device: "desk",
        screen: "Chat",
      });

      const footer = screen.getByLabelText("Desktop Taskbar");
      const quickChatInput = screen.getByLabelText("Nearby chat message");
      expect(quickChatInput.style.borderRadius).toBe("0px");
      expect(quickChatInput.style.clipPath).toContain("polygon(");

      const sayBtn = screen.getByRole("button", { name: "SAY" });
      expect(sayBtn.style.borderRadius).toBe("0px");
      expect(sayBtn.style.clipPath).toContain("polygon(");

      const chatTab = container.querySelector("#taskbar-btn-Chat");
      expect(chatTab.style.borderRadius).toBe("0px");
      expect(chatTab.style.clipPath).toContain("polygon(");

      const camHudBtn = screen.getByRole("button", { name: /CAM HUD/i });
      expect(camHudBtn.style.borderRadius).toBe("0px");
      expect(camHudBtn.style.clipPath).toContain("polygon(");

      const firstDockKey = Object.keys(CBTN)[0];
      const dockBtn = footer.querySelector(
        `button[aria-label="${CBTN[firstDockKey].label}"]`
      );
      expect(dockBtn).toBeTruthy();
      expect(dockBtn.style.borderRadius).toBe("0px");
      expect(dockBtn.style.clipPath).toContain("polygon(");
    });

    it("unifies Stargate desktop MenuBar height (28px), dropdown offset, triggers, THEME button, FloaterWindow 2-chevron badge/divider/popover, and FloatersDesktop HUD controls", () => {
      const { container, unmount } = renderDeviceFrame({
        layout: "stargate",
        device: "desk",
        screen: "Chat",
        menu: "File",
      });

      // MenuBar uses canonical 28px height token and aligns dropdown top to 28px
      const header = screen.getByRole("banner", { name: "Desktop Menu Bar" });
      expect(header.style.height).toBe("28px");
      const dropdown = screen.getByRole("menu", { name: "File" });
      expect(dropdown.style.top).toBe("28px");

      // Menu triggers and THEME button use symmetric 4px Stargate chamfers
      const fileTrigger = screen.getByRole("menuitem", { name: "File" });
      expect(fileTrigger.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(fileTrigger.style.clipPath, "4px");
      expect(fileTrigger.style.letterSpacing).toBe("0.08em");
      expect(fileTrigger.style.textTransform).toBe("uppercase");

      const themeBtn = screen.getByRole("button", {
        name: "Open Theme Studio",
      });
      expect(themeBtn.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(themeBtn.style.clipPath, "4px");

      // FloaterWindow 2-chevron badge (filled when active, outlined when inactive)
      const activeBadge = screen.getByTestId(
        "floater-stargate-chevron-badge-Chat"
      );
      const activeSegments = activeBadge.querySelectorAll(
        "[data-chevron-badge-segment]"
      );
      expect(activeSegments).toHaveLength(2);
      for (const seg of activeSegments) {
        expect(seg.getAttribute("fill")).toBe("currentColor");
      }

      const inactiveBadge = screen.getByTestId(
        "floater-stargate-chevron-badge-Radar"
      );
      const inactiveSegments = inactiveBadge.querySelectorAll(
        "[data-chevron-badge-segment]"
      );
      expect(inactiveSegments).toHaveLength(2);
      for (const seg of inactiveSegments) {
        expect(seg.getAttribute("fill")).toBe("none");
      }

      // Expanded floater renders tactical 7-chevron telemetry header divider
      const headerDivider = screen.getByTestId(
        "floater-stargate-header-divider-Chat"
      );
      expect(headerDivider).toBeInTheDocument();
      expect(
        headerDivider.querySelectorAll("[data-header-chevron-index]")
      ).toHaveLength(7);
      expect(
        screen.getByTestId("floater-stargate-divider-Chat")
      ).toBeInTheDocument();

      // Move & Resize toggle, popover, close button, and embedded DirectionalPads use symmetric chamfers
      const moveToggle = screen.getByTestId("floater-controls-toggle-Chat");
      expect(moveToggle.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(moveToggle.style.clipPath, "4px");

      fireEvent.click(moveToggle);
      const popover = screen.getByTestId("floater-controls-popover-Chat");
      expect(popover.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(popover.style.clipPath, "8px");

      const popoverClose = screen.getByRole("button", {
        name: /Close .* position controls/i,
      });
      expect(popoverClose.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(popoverClose.style.clipPath, "4px");

      for (const padTestId of [
        "floater-move-Chat-up",
        "floater-move-Chat-reset",
        "floater-resize-Chat-right",
      ]) {
        const padBtn = screen.getByTestId(padTestId);
        expect(padBtn.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(padBtn.style.clipPath, "4px");
      }

      // FloatersDesktop scene context trigger, Camera HUD close button, and Camera HUD DirectionalPad
      const sceneTrigger = screen.getByTestId("desktop-scene-context-trigger");
      expect(sceneTrigger.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(sceneTrigger.style.clipPath, "4px");

      const camClose = screen.getByRole("button", { name: "Close Camera HUD" });
      expect(camClose.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(camClose.style.clipPath, "4px");

      for (const camPadId of [
        "desktop-camera-pad-up",
        "desktop-camera-pad-down",
        "desktop-camera-pad-left",
        "desktop-camera-pad-right",
        "desktop-camera-pad-reset",
      ]) {
        const camBtn = screen.getByTestId(camPadId);
        expect(camBtn.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(camBtn.style.clipPath, "4px");
      }

      // Zero 999px pill controls across entire desktop chrome including open popover
      expect(collectPillOrElbowViolations(container)).toEqual([]);
      unmount();

      // Shaded floater omits the expanded telemetry header divider
      renderDeviceFrame({
        layout: "stargate",
        device: "desk",
        screen: "Chat",
        flShade: { Chat: true, Radar: false },
      });
      expect(
        screen.queryByTestId("floater-stargate-header-divider-Chat")
      ).not.toBeInTheDocument();
      expect(
        screen.getByTestId("floater-stargate-header-divider-Radar")
      ).toBeInTheDocument();
    });
  });
});
