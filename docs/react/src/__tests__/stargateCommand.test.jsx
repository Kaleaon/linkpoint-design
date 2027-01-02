import { describe, it, expect, vi, afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { AppContext } from "../context/AppContext.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";
import DeviceFrame from "../components/DeviceFrame.jsx";
import StargateChevronStrip from "../components/StargateChevronStrip.jsx";
import StargateChevronLockBar from "../components/StargateChevronLockBar.jsx";
import SegmentedTabs from "../components/SegmentedTabs.jsx";
import ChipRow from "../components/ChipRow.jsx";
import ToggleGroup, { ToggleButton } from "../components/ToggleGroup.jsx";
import Login from "../screens/Login.jsx";
import RadarScope from "../components/RadarScope.jsx";
import FormInput from "../components/FormInput.jsx";
import FormSelect from "../components/FormSelect.jsx";
import RadialPieMenu, { PIE_SLICES } from "../components/RadialPieMenu.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import FloaterWindow from "../components/FloaterWindow.jsx";
import FormSwitch from "../components/FormSwitch.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";
import CrystalLoader from "../components/CrystalLoader.jsx";
import {
  WorldHudDrawerShell,
  HudDrawerSection,
  WORLD_HUD_DRAWER_CONTRACT,
} from "../components/WorldHudDrawerShell.jsx";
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
  resolveStargateRadialChevronColors,
  resolveStargateTacticalFrameColors,
  stargateChamferStyle,
  stargateSwitchStyle,
  stargateDialogStyle,
  stargateToastStyle,
  stargateTaskbarControlStyle,
  stargateDesktopControlStyle,
  stargateMenuTriggerStyle,
  stargatePopoverStyle,
  stargateSegmentedBarStyle,
  stargateHeaderChromeStyle,
  stargateChipStyle,
  stargateToggleStyle,
} from "../theme/look.js";
import {
  LAYOUTS,
  STARGATE_PERIMETER_ANGLES,
  STARGATE_TELEMETRY,
  getStargatePerimeterAngles,
} from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import layoutVariations from "../../../layout-variations.json";
import * as sharedLook from "../../../shared/look.js";
import { ratio } from "../theme/color.js";
import { NAV_ALL } from "../data/content.js";
import {
  DEVICES,
  CBTN,
  SCREEN_REGISTRY,
  MORE_HUB_ID,
  EXTENDED_SCREEN_IDS,
} from "../theme/constants.js";
import layoutVariationsJson from "../../../layout-variations.json";
import {
  STARGATE_CHEVRON_SECTORS,
  STARGATE_HEADER_CHEVRON_MODE,
  resolveActiveStargateDesktopTarget,
  resolveDesktopMenuStargateTelemetryLayout,
  resolveStargateChevronPreferredGapPx,
  resolveStargateChevronSector,
  resolveStargateChevronStates,
  resolveStargateChevronTipPx,
  resolveStargateHeaderAvailableWidth,
  resolveStargateHeaderChevronLayout,
} from "../../../shared/stargateTelemetry.js";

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
      "mounts StargateCommandFrame instead of ConsoleFrame on %s with 7 trapezoid chevrons, chamfered frames, and responsive tactical navigation",
      (device) => {
        const setScreen = vi.fn();
        const isWide = device === "tab";
        const { container } = renderDeviceFrame(
          { layout: "stargate", device, screen: "3D View" },
          { setScreen }
        );

        expect(
          screen.getByTestId("stargate-command-frame")
        ).toBeInTheDocument();
        expect(screen.queryByText("4471-00")).not.toBeInTheDocument();
        expect(screen.queryByText(/LCARS/i)).not.toBeInTheDocument();

        // 7-chevron telemetry strip locks GATE ROOM (chevron 4) for 3D View with engaged, active, and idle states
        const strip = screen.getByTestId("stargate-chevron-strip");
        expect(strip).toHaveAttribute("data-active-chevron", "4");
        expect(strip).toHaveAttribute("data-active-sector", "GATE ROOM");
        const chevrons = strip.querySelectorAll("[data-chevron-index]");
        expect(chevrons).toHaveLength(7);
        const states = Array.from(chevrons).map((el) =>
          el.getAttribute("data-chevron-state")
        );
        expect(states).toEqual([
          "engaged",
          "engaged",
          "engaged",
          "active",
          "idle",
          "idle",
          "idle",
        ]);
        const engagements = Array.from(chevrons).map((el) =>
          el.getAttribute("data-chevron-engagement")
        );
        expect(engagements).toEqual([
          "0.65",
          "0.65",
          "0.65",
          "1.00",
          "0.00",
          "0.00",
          "0.00",
        ]);

        // 8-vertex symmetric chamfered frames and items on header, plate, Theme Studio, viewport, nav, and status;
        // 4-vertex trapezoid geometry on chevron segments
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
        const navTestId = isWide
          ? "stargate-tactical-rail"
          : "stargate-tactical-dock";
        const navContainer = screen.getByTestId(navTestId);
        expectEightVertexSymmetricChamfer(navContainer.style.clipPath, "10px");
        for (const el of chevrons) {
          expect(countPolygonVertices(el.style.clipPath)).toBe(4);
          expect(el.style.borderRadius).toBe("0px");
        }
        expectEightVertexSymmetricChamfer(
          screen.getByTestId("stargate-chevron-status").style.clipPath,
          "4px"
        );
        expect(screen.getByTestId("stargate-chevron-status")).toHaveTextContent(
          "CHV-04 · GATE ROOM"
        );

        // All primary navigation targets reachable in tactical nav
        const navButtons = navContainer.querySelectorAll("[data-dock-item]");
        expect(navButtons).toHaveLength(NAV_ALL.length);
        for (const btn of navButtons) {
          expectEightVertexSymmetricChamfer(btn.style.clipPath, "6px");
        }

        fireEvent.click(navButtons[navButtons.length - 1]);
        expect(setScreen).toHaveBeenCalledWith(NAV_ALL[NAV_ALL.length - 1].id);

        // Keyboard arrow navigation across nav buttons (ArrowRight on dock, ArrowDown on rail)
        navButtons[0].focus();
        fireEvent.keyDown(navButtons[0], {
          key: isWide ? "ArrowDown" : "ArrowRight",
        });
        expect(document.activeElement).toBe(navButtons[1]);

        // Zero LCARS pills or quarter-ellipse elbows
        expect(collectPillOrElbowViolations(container)).toEqual([]);
      }
    );

    it("renders 3D View inside the chamfered viewport with sim status and keeps chevron locked to GATE ROOM across timer ticks", () => {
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
        vi.advanceTimersByTime(2000);
      });

      const afterStates = Array.from(
        strip.querySelectorAll("[data-chevron-index]")
      ).map((el) => el.getAttribute("data-chevron-state"));

      expect(afterStates).toEqual(beforeStates);
      expect(strip).toHaveAttribute("data-active-chevron", "4");
      expect(strip).toHaveAttribute("data-active-sector", "GATE ROOM");
    });

    it("snaps directly to the active destination chevron without animation when prefers-reduced-motion is enabled", () => {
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
            <StargateChevronStrip screen="3D View" />
          </ThemeContext.Provider>
        );
        const strip = container.querySelector(
          '[data-testid="stargate-chevron-strip"]'
        );
        expect(strip.getAttribute("data-reduced-motion")).toBe("true");
        expect(strip.getAttribute("data-active-chevron")).toBe("4");
        expect(strip.getAttribute("data-active-sector")).toBe("GATE ROOM");
        const chevrons = strip.querySelectorAll("[data-chevron-index]");
        expect(chevrons).toHaveLength(7);
        expect(chevrons[3].getAttribute("data-chevron-state")).toBe("active");
        expect(chevrons[6].getAttribute("data-chevron-state")).toBe("idle");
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

      // Compact 7-chevron status strip in MenuBar uses 4-vertex trapezoid chevrons and locks focused floater (Chat -> COMMS)
      const compactStrip = screen.getByTestId("stargate-chevron-strip-compact");
      expect(compactStrip).toHaveAttribute("data-active-chevron", "1");
      expect(compactStrip).toHaveAttribute("data-active-sector", "COMMS");
      expect(compactStrip).toHaveAttribute("data-strip-width", "96");
      const compactChevrons = compactStrip.querySelectorAll(
        "[data-chevron-index]"
      );
      expect(compactChevrons).toHaveLength(7);
      for (const el of compactChevrons) {
        expect(countPolygonVertices(el.style.clipPath)).toBe(4);
        expect(el.style.borderRadius).toBe("0px");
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
      expect(stargateSegmentedBarStyle).toBe(
        sharedLook.stargateSegmentedBarStyle
      );
      expect(stargateHeaderChromeStyle).toBe(
        sharedLook.stargateHeaderChromeStyle
      );
      expect(stargateChipStyle).toBe(sharedLook.stargateChipStyle);
      expect(stargateToggleStyle).toBe(sharedLook.stargateToggleStyle);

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

      const seg = stargateSegmentedBarStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
      });
      expect(seg.active).toBe(true);
      expect(seg.container.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(seg.container.clipPath, "6px");
      expectEightVertexSymmetricChamfer(seg.tab.clipPath, "4px");
      expectEightVertexSymmetricChamfer(seg.activeTab.clipPath, "4px");
      expectEightVertexSymmetricChamfer(seg.badge.clipPath, "4px");
      expect(
        stargateSegmentedBarStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        })
      ).toEqual({
        active: false,
        container: {},
        tab: {},
        activeTab: {},
        badge: {},
        lockBar: {},
      });

      const hdr = stargateHeaderChromeStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
      });
      expect(hdr.active).toBe(true);
      expectEightVertexSymmetricChamfer(hdr.backButton.clipPath, "6px");
      expectEightVertexSymmetricChamfer(hdr.returnChip.clipPath, "6px");
      expectEightVertexSymmetricChamfer(hdr.iconButton.clipPath, "6px");
      expectEightVertexSymmetricChamfer(hdr.primaryIconButton.clipPath, "6px");
      expectEightVertexSymmetricChamfer(hdr.linkPill.clipPath, "4px");
      expectEightVertexSymmetricChamfer(hdr.popoverMenu.clipPath, "8px");
      expectEightVertexSymmetricChamfer(hdr.menuItem.clipPath, "4px");
      expect(
        stargateHeaderChromeStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        }).active
      ).toBe(false);

      const chip = stargateChipStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
        active: true,
      });
      expect(chip.active).toBe(true);
      expectEightVertexSymmetricChamfer(chip.chip.clipPath, "6px");
      expectEightVertexSymmetricChamfer(chip.indicator.clipPath, "4px");
      expectEightVertexSymmetricChamfer(chip.badge.clipPath, "4px");
      expect(
        stargateChipStyle(termTokens.V, {
          layoutId: "terminal",
          LK: termTokens.LK,
        })
      ).toEqual({
        active: false,
        chip: {},
        indicator: {},
        badge: {},
      });

      const toggleChip = stargateToggleStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
        active: true,
        variant: "chip",
      });
      expect(toggleChip.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(toggleChip.clipPath, "6px");
      const toggleSeg = stargateToggleStyle(sgTokens.V, {
        layoutId: "stargate",
        LK: sgTokens.LK,
        active: false,
        variant: "segmented",
      });
      expect(toggleSeg.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(toggleSeg.clipPath, "4px");
      expect(
        stargateToggleStyle(termTokens.V, {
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

    it("emits STARGATE_CHAMFER slider thumb discriminator in FormInput and defines 8-vertex WebKit/Firefox CSS rules while keeping Cyberpunk 6-vertex rules", () => {
      const { unmount } = renderWithProviders(
        <FormInput
          type="range"
          min={0}
          max={100}
          defaultValue={50}
          aria-label="Iris power"
        />,
        { layout: "stargate" }
      );
      const sgSlider = screen.getByRole("slider", { name: "Iris power" });
      expect(sgSlider).toHaveAttribute("data-slider-track-style", "CHAMFERED");
      expect(sgSlider).toHaveAttribute(
        "data-slider-thumb-style",
        "STARGATE_CHAMFER"
      );
      unmount();

      renderWithProviders(
        <FormInput
          type="range"
          min={0}
          max={100}
          defaultValue={50}
          aria-label="Cyber volume"
        />,
        { layout: "cyberpunk", palette: "ink" }
      );
      const cyberSlider = screen.getByRole("slider", { name: "Cyber volume" });
      expect(cyberSlider).toHaveAttribute(
        "data-slider-track-style",
        "CHAMFERED"
      );
      expect(cyberSlider).not.toHaveAttribute("data-slider-thumb-style");

      const testDir = path.dirname(fileURLToPath(import.meta.url));
      const indexCss = fs.readFileSync(
        path.resolve(testDir, "../index.css"),
        "utf8"
      );
      // Cyberpunk 6-vertex bevel on both WebKit and Firefox
      expect(indexCss).toMatch(
        /\.lp-range-slider\[data-slider-track-style="CHAMFERED"\]::-webkit-slider-thumb\s*\{[^}]*polygon\(25% 0%, 100% 0%, 100% 75%, 75% 100%, 0% 100%, 0% 25%\)/
      );
      expect(indexCss).toMatch(
        /\.lp-range-slider\[data-slider-track-style="CHAMFERED"\]::-moz-range-thumb\s*\{[^}]*polygon\(25% 0%, 100% 0%, 100% 75%, 75% 100%, 0% 100%, 0% 25%\)/
      );
      // Stargate 8-vertex symmetric chamfer (14px x 20px) on both WebKit and Firefox
      for (const pseudo of ["::-webkit-slider-thumb", "::-moz-range-thumb"]) {
        const ruleRe = new RegExp(
          `\\.lp-range-slider\\[data-slider-thumb-style="STARGATE_CHAMFER"\\]${pseudo}\\s*\\{([^}]*)\\}`
        );
        const match = indexCss.match(ruleRe);
        expect(match).toBeTruthy();
        const body = match[1];
        expect(body).toContain("width: 14px;");
        expect(body).toContain("height: 20px;");
        expect(body).toContain("border-radius: 0px;");
        const polyMatch = body.match(/clip-path:\s*(polygon\([^;]+\))/);
        expect(polyMatch).toBeTruthy();
        expect(countPolygonVertices(polyMatch[1].replace(/\s+/g, " "))).toBe(8);
      }
    });

    it("renders 7 trapezoidal chevron segments in SegmentedMeter under Stargate Command with threshold colors and reverts to 20 blocks in non-Stargate layouts", () => {
      const { container, unmount, tokens } = renderWithProviders(
        <SegmentedMeter
          value={100}
          max={100}
          label="Gate power"
          showReadout={true}
          systemCode="CHV-PWR"
          warnThreshold={0.7}
          dangerThreshold={0.9}
        />,
        { layout: "stargate" }
      );

      const meter = screen.getByRole("meter", { name: "Gate power" });
      expect(meter).toHaveAttribute("aria-valuenow", "100");
      expect(meter).toHaveAttribute("aria-valuemin", "0");
      expect(meter).toHaveAttribute("aria-valuemax", "100");
      expect(meter).toHaveAttribute("data-stargate-chevrons", "true");
      expect(screen.getByText("CHV-PWR")).toBeInTheDocument();
      expect(screen.getByText("100 / 100 (100%)")).toBeInTheDocument();

      const segments = container.querySelectorAll("[data-chevron-segment]");
      expect(segments).toHaveLength(7);
      for (const seg of segments) {
        expect(seg.style.borderRadius).toBe("0px");
        expect(seg.style.clipPath).toBe(
          STARGATE_CHAMFER_CLIPS.trapezoidChevron
        );
        expect(seg).toHaveAttribute("data-chevron-active", "true");
      }

      // Nominal (1/7 < 0.7), warn (5/7 >= 0.7), danger (7/7 >= 0.9) all distinct threshold hues
      expect(segments[0].style.background).not.toBe(
        segments[4].style.background
      );
      expect(segments[4].style.background).not.toBe(
        segments[6].style.background
      );
      expect(tokens.V.pri).toBeTruthy();
      unmount();

      // Non-Stargate layout renders default 20 blocks without chevron clip-paths
      const nonSg = renderWithProviders(
        <SegmentedMeter value={50} max={100} label="Sim load" />,
        { layout: "polished", palette: "emerald" }
      );
      const nonSgMeter = screen.getByRole("meter", { name: "Sim load" });
      expect(nonSgMeter).not.toHaveAttribute("data-stargate-chevrons");
      expect(nonSgMeter.children).toHaveLength(20);
      expect(
        nonSg.container.querySelectorAll("[data-chevron-segment]")
      ).toHaveLength(0);
    });

    it("renders 7-chevron gate-ring SVG in CrystalLoader under Stargate Command with --ktheme-* tokens and reduced-motion support, while preserving octahedron outside Stargate", () => {
      const { container, unmount } = renderWithProviders(
        <CrystalLoader size={72} />,
        { layout: "stargate" }
      );

      const wrapper = screen.getByRole("img", { name: "Loading" });
      expect(wrapper).toHaveAttribute(
        "data-loader-variant",
        "stargate-gate-ring"
      );
      expect(wrapper).toHaveAttribute("data-reduced-motion", "false");

      const ticks = container.querySelectorAll("[data-gate-chevron-tick]");
      expect(ticks).toHaveLength(7);
      expect(ticks[0]).toHaveAttribute("data-primary-tick", "true");
      expect(Number(ticks[0].getAttribute("stroke-width"))).toBeGreaterThan(
        Number(ticks[1].getAttribute("stroke-width"))
      );

      const activeArc = container.querySelector(
        '[data-gate-active-arc="true"]'
      );
      expect(activeArc).toBeTruthy();
      expect(activeArc).toHaveClass("lpld-stargate-arc");
      expect(activeArc.style.animation).not.toBe("none");

      // Every stroked element uses canonical --ktheme-* custom properties
      const strokedEls = Array.from(container.querySelectorAll("svg [stroke]"));
      expect(strokedEls.length).toBe(9);
      for (const el of strokedEls) {
        expect(el.getAttribute("stroke")).toMatch(/^var\(--ktheme-/);
      }
      unmount();

      // Reduced motion pauses spin animation and shows static arc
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
        const reduced = renderWithProviders(<CrystalLoader />, {
          layout: "stargate",
        });
        const reducedWrapper = screen.getByRole("img", { name: "Loading" });
        expect(reducedWrapper).toHaveAttribute("data-reduced-motion", "true");
        const reducedArc = reduced.container.querySelector(
          '[data-gate-active-arc="true"]'
        );
        expect(reducedArc.style.animation).toBe("none");
        reduced.unmount();
      } finally {
        window.matchMedia = originalMatchMedia;
      }

      // Non-Stargate layout keeps octahedron crystal SVG
      const nonSg = renderWithProviders(<CrystalLoader />, {
        layout: "polished",
        palette: "emerald",
      });
      expect(nonSg.container.querySelector(".lpld-top")).toBeTruthy();
      expect(
        nonSg.container.querySelector("[data-gate-chevron-tick]")
      ).toBeNull();
      nonSg.unmount();

      // Provider-free render safely falls back to octahedron crystal SVG
      const standalone = render(<CrystalLoader />);
      expect(standalone.container.querySelector(".lpld-top")).toBeTruthy();
      expect(
        standalone.container.querySelector("[data-gate-chevron-tick]")
      ).toBeNull();
    });

    it("applies compact Stargate chamfer to FormSelect while keeping 36px minHeight and aria-invalid error border", () => {
      const { unmount } = renderWithProviders(
        <FormSelect aria-label="Dialing preset" aria-invalid={true}>
          <option value="p3x">P3X-888</option>
        </FormSelect>,
        { layout: "stargate" }
      );

      const select = screen.getByRole("combobox", { name: "Dialing preset" });
      expect(select.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(select.style.clipPath, "4px");
      expect(select.style.minHeight).toBe("36px");
      expect(select).toHaveAttribute("aria-invalid", "true");
      expect(select.style.border).toMatch(/^1px solid /);
      unmount();

      // Non-Stargate reverts to theme radius without clipPath
      renderWithProviders(
        <FormSelect aria-label="Region preset">
          <option value="agni">Agni</option>
        </FormSelect>,
        { layout: "polished", palette: "emerald" }
      );
      const nonSgSelect = screen.getByRole("combobox", {
        name: "Region preset",
      });
      expect(nonSgSelect.style.clipPath).toBe("");
      expect(nonSgSelect.style.borderRadius).not.toBe("0px");
      expect(nonSgSelect.style.minHeight).toBe("36px");
    });

    it("applies Stargate chamfers to WorldHudDrawerShell collapse/close buttons and HudDrawerSection collapsible toggle buttons while keeping 44px touch targets", () => {
      const { unmount } = renderWithProviders(
        <WorldHudDrawerShell
          isOpen={true}
          inline={true}
          drawerId="StargateTest"
          title="GATE CONTROLS"
          onClose={vi.fn()}
        >
          <HudDrawerSection
            title="Iris & Shield"
            sectionId="iris-shield"
            summary="Sealed"
            collapsible={true}
          >
            <div>Body</div>
          </HudDrawerSection>
        </WorldHudDrawerShell>,
        { layout: "stargate" }
      );

      const collapseBtn = screen.getByTestId(
        "hud-drawer-collapse-StargateTest"
      );
      const closeBtn = screen.getByTestId("hud-drawer-close-StargateTest");
      const sectionToggle = screen.getByTestId(
        "hud-drawer-section-toggle-iris-shield"
      );

      for (const btn of [collapseBtn, closeBtn]) {
        expect(btn.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(btn.style.clipPath, "4px");
        expect(btn.style.minWidth).toBe(
          WORLD_HUD_DRAWER_CONTRACT.minTouchTarget
        );
        expect(btn.style.minHeight).toBe(
          WORLD_HUD_DRAWER_CONTRACT.minTouchTarget
        );
      }
      expect(sectionToggle.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(sectionToggle.style.clipPath, "4px");
      expect(sectionToggle.style.minHeight).toBe(
        WORLD_HUD_DRAWER_CONTRACT.minTouchTarget
      );
      unmount();

      // Non-Stargate layout omits chamfer clipPath on drawer trigger buttons
      renderWithProviders(
        <WorldHudDrawerShell
          isOpen={true}
          inline={true}
          drawerId="PolishedTest"
          title="QUICK PREFS"
          onClose={vi.fn()}
        >
          <HudDrawerSection
            title="Sky Presets"
            sectionId="sky-presets"
            collapsible={true}
          >
            <div>Body</div>
          </HudDrawerSection>
        </WorldHudDrawerShell>,
        { layout: "polished", palette: "emerald" }
      );
      expect(
        screen.getByTestId("hud-drawer-collapse-PolishedTest").style.clipPath
      ).toBe("");
      expect(
        screen.getByTestId("hud-drawer-close-PolishedTest").style.clipPath
      ).toBe("");
      expect(
        screen.getByTestId("hud-drawer-section-toggle-sky-presets").style
          .clipPath
      ).toBe("");
    });

    it("renders StargateChevronLockBar with active/inactive widths, chamfer clip-path, and reduced-motion support", () => {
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
        const { unmount } = renderWithProviders(
          <div>
            <StargateChevronLockBar active={true} testId="lock-active" />
            <StargateChevronLockBar active={false} testId="lock-inactive" />
          </div>,
          { layout: "stargate" }
        );

        const activeBar = screen.getByTestId("lock-active");
        const inactiveBar = screen.getByTestId("lock-inactive");

        expect(activeBar).toHaveAttribute("data-lock-state", "active");
        expect(activeBar).toHaveAttribute("data-reduced-motion", "true");
        expect(activeBar.style.width).toBe("18px");
        expect(activeBar.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(activeBar.style.clipPath, "4px");
        expect(activeBar.style.transition).toBe("none");

        expect(inactiveBar).toHaveAttribute("data-lock-state", "inactive");
        expect(inactiveBar.style.width).toBe("8px");
        expect(inactiveBar.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(inactiveBar.style.clipPath, "4px");
        expect(inactiveBar.style.transition).toBe("none");
        unmount();
      } finally {
        window.matchMedia = originalMatchMedia;
      }
    });

    it("applies Stargate console margins, chamfered chrome, and StargateChevronLockBar in SegmentedTabs.jsx", () => {
      const { container, unmount } = renderWithProviders(<SegmentedTabs />, {
        layout: "stargate",
        device: "and",
        screen: "Chat",
        tabs: { Chat: "LOCAL" },
      });

      const tabList = screen.getByRole("tablist", { name: "View Filters" });
      expect(tabList.style.margin).toBe("12px 12px 10px 16px");
      expect(tabList.style.overflowX).toBe("auto");
      expect(tabList.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(tabList.style.clipPath, "6px");

      const tabs = screen.getAllByRole("tab");
      expect(tabs).toHaveLength(3);
      for (const tab of tabs) {
        expect(tab.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(tab.style.clipPath, "4px");
        const lockBar = tab.querySelector(
          '[data-stargate-chevron-lock-bar="true"]'
        );
        expect(lockBar).toBeTruthy();
        expectEightVertexSymmetricChamfer(lockBar.style.clipPath, "4px");
      }

      const activeLock = tabs[0].querySelector(
        '[data-stargate-chevron-lock-bar="true"]'
      );
      const inactiveLock = tabs[1].querySelector(
        '[data-stargate-chevron-lock-bar="true"]'
      );
      expect(activeLock).toHaveAttribute("data-lock-state", "active");
      expect(inactiveLock).toHaveAttribute("data-lock-state", "inactive");

      // Unread badges on IM and GROUP tabs use chamfered 0px geometry
      const imBadge = tabs[1].querySelector("span > span > span:last-child");
      expect(imBadge).toHaveTextContent("3");
      expect(imBadge.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(imBadge.style.clipPath, "4px");
      expect(collectPillOrElbowViolations(container)).toEqual([]);
      unmount();

      // Trailing slot row container also uses Stargate console margin
      const withTrailing = renderWithProviders(
        <SegmentedTabs trailingSlot={<button type="button">Filter</button>} />,
        {
          layout: "stargate",
          device: "and",
          screen: "Chat",
          tabs: { Chat: "IM" },
        }
      );
      const row = screen.getByTestId("segmented-tabs-row");
      expect(row.style.margin).toBe("12px 12px 10px 16px");
      withTrailing.unmount();

      // Non-Stargate layout omits chevron lock bars and chamfer clip-paths
      const nonSg = renderWithProviders(<SegmentedTabs />, {
        layout: "polished",
        palette: "emerald",
        device: "and",
        screen: "Chat",
        tabs: { Chat: "LOCAL" },
      });
      const nonSgList = screen.getByRole("tablist", { name: "View Filters" });
      expect(nonSgList.style.clipPath).toBe("");
      expect(nonSgList.style.margin).toBe("2px 16px 10px");
      expect(
        nonSg.container.querySelectorAll(
          '[data-stargate-chevron-lock-bar="true"]'
        )
      ).toHaveLength(0);
      nonSg.unmount();
    });

    it("applies chamfered Stargate chrome to ChipRow.jsx thread chips, unread badges, and ALL (n) control", () => {
      const { container, unmount } = renderWithProviders(<ChipRow />, {
        layout: "stargate",
        device: "and",
        screen: "Chat",
        tabs: { Chat: "IM" },
        chip: "Nyx Vaher",
      });

      const scrollWrap = container.firstElementChild;
      expect(scrollWrap.style.overflowX).toBe("auto");

      const threadTabs = screen.getAllByRole("tab");
      expect(threadTabs.length).toBeGreaterThan(0);
      for (const tab of threadTabs) {
        expect(tab.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(tab.style.clipPath, "6px");
        const dot = tab.firstElementChild;
        expect(dot.style.borderRadius).toBe("0px");
        expectEightVertexSymmetricChamfer(dot.style.clipPath, "4px");
      }

      // Kit Sandalwood unread badge uses chamfered 0px geometry
      const kitTab = screen.getByRole("tab", {
        name: "Chat with Kit Sandalwood",
      });
      const kitBadge = kitTab.lastElementChild;
      expect(kitBadge).toHaveTextContent("2");
      expect(kitBadge.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(kitBadge.style.clipPath, "4px");

      // Dashed ALL (n) button uses chamfered 0px geometry and dashed border
      const allBtn = screen.getByRole("button", {
        name: /View all \d+ contacts/i,
      });
      expect(allBtn.style.borderRadius).toBe("0px");
      expect(allBtn.style.borderStyle).toBe("dashed");
      expectEightVertexSymmetricChamfer(allBtn.style.clipPath, "6px");
      expect(collectPillOrElbowViolations(container)).toEqual([]);
      unmount();

      // Non-Stargate layout preserves V.rs without chamfer clip-path
      renderWithProviders(<ChipRow />, {
        layout: "polished",
        palette: "emerald",
        device: "and",
        screen: "Chat",
        tabs: { Chat: "IM" },
        chip: "Nyx Vaher",
      });
      const nonSgTab = screen.getByRole("tab", {
        name: "Chat with Nyx Vaher",
      });
      expect(nonSgTab.style.clipPath).toBe("");
      expect(nonSgTab.style.borderRadius).not.toBe("0px");
    });

    it("applies chamfered Stargate chrome to ToggleGroup.jsx chip and segmented buttons while preserving a11y indicators", () => {
      const { unmount } = renderWithProviders(
        <div>
          <ToggleGroup label="Chip filters">
            <ToggleButton variant="chip" active={true} label="ONLINE">
              ONLINE
            </ToggleButton>
            <ToggleButton variant="chip" active={false} label="NEARBY">
              NEARBY
            </ToggleButton>
          </ToggleGroup>
          <ToggleGroup label="Mode selector">
            <ToggleButton variant="segmented" active={true} label="GRID">
              GRID
            </ToggleButton>
            <ToggleButton variant="segmented" active={false} label="OFFLINE">
              OFFLINE
            </ToggleButton>
          </ToggleGroup>
        </div>,
        { layout: "stargate" }
      );

      const chipActive = screen.getByRole("button", { name: "ONLINE" });
      const chipInactive = screen.getByRole("button", { name: "NEARBY" });
      const segActive = screen.getByRole("button", { name: "GRID" });
      const segInactive = screen.getByRole("button", { name: "OFFLINE" });

      expect(chipActive).toHaveAttribute("aria-pressed", "true");
      expect(
        chipActive.querySelector('[data-toggle-indicator="check"]')
      ).toBeTruthy();
      expect(chipActive.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(chipActive.style.clipPath, "6px");
      expect(chipInactive.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(chipInactive.style.clipPath, "6px");

      expect(segActive).toHaveAttribute("aria-pressed", "true");
      expect(
        segActive.querySelector('[data-toggle-indicator="check"]')
      ).toBeTruthy();
      expect(segActive.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(segActive.style.clipPath, "4px");
      expect(segInactive.style.borderRadius).toBe("0px");
      expectEightVertexSymmetricChamfer(segInactive.style.clipPath, "4px");
      unmount();

      // Non-Stargate layout omits chamfer clip-path
      renderWithProviders(
        <ToggleGroup label="Chip filters">
          <ToggleButton variant="chip" active={true} label="ONLINE">
            ONLINE
          </ToggleButton>
        </ToggleGroup>,
        { layout: "polished", palette: "emerald" }
      );
      const nonSgChip = screen.getByRole("button", { name: "ONLINE" });
      expect(nonSgChip.style.clipPath).toBe("");
      expect(nonSgChip.style.borderRadius).not.toBe("0px");
    });
  });

  describe("Token-driven Stargate SVG chrome primitives & contrast resolvers", () => {
    function renderWithStargateTheme(
      ui,
      stateOverrides = {},
      actionOverrides = {}
    ) {
      const state = buildTestState({
        rMode: "AV",
        rOpen: null,
        rMenu: null,
        ...stateOverrides,
      });
      const actions = buildTestActions({
        radarBlipPick: vi.fn(),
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
      const result = render(
        <AppContext.Provider value={{ state, actions }}>
          <ThemeContext.Provider value={themeValue}>{ui}</ThemeContext.Provider>
        </AppContext.Provider>
      );
      return { ...result, state, actions, tokens, runtime, themeValue };
    }

    it("exports canonical stargateTelemetry in sync with layout-variations.json and declares STARGATE_TACTICAL_FRAME / STARGATE_CHEVRONS contracts", () => {
      const jsonStargate = layoutVariations.layouts.find(
        (entry) => entry.id === "stargate"
      );
      expect(jsonStargate).toBeTruthy();
      expect(STARGATE_TELEMETRY).toEqual(jsonStargate.stargateTelemetry);
      expect(LAYOUTS.stargate.stargateTelemetry).toBe(STARGATE_TELEMETRY);
      expect(LAYOUTS.stargate.look.surfaceCornerFrame).toBe(
        "STARGATE_TACTICAL_FRAME"
      );
      expect(LAYOUTS.stargate.look.radarPerimeterStyle).toBe(
        "STARGATE_CHEVRONS"
      );

      expect(STARGATE_TELEMETRY.chevronCount).toBe(7);
      expect(STARGATE_TELEMETRY.notchCount).toBe(3);
      expect(STARGATE_TELEMETRY.notchMinSurfaceWidthDp).toBe(64);
      expect(STARGATE_TELEMETRY.notchMinSurfaceHeightDp).toBe(20);
      expect(STARGATE_TELEMETRY.notchWidthDp).toBe(8);
      expect(STARGATE_TELEMETRY.notchHeightDp).toBe(2.5);
      expect(STARGATE_TELEMETRY.notchGapDp).toBe(4);
      expect(STARGATE_TELEMETRY.notchTipInsetDp).toBe(2);

      const expectedAngles = Array.from(
        { length: 7 },
        (_, idx) => -90 + (idx * 360) / 7
      );
      expect(STARGATE_PERIMETER_ANGLES).toEqual(expectedAngles);
      expect(getStargatePerimeterAngles()).toEqual(expectedAngles);
    });

    it("renders dual-ring perimeter, 7 halo-backed chevron ticks from -90 deg, and active-slice inward lock chevron in RadialPieMenu", () => {
      const { unmount } = renderWithStargateTheme(
        <RadialPieMenu
          target={{ name: "DHD Console", type: "object" }}
          x={220}
          y={220}
          bounds={{ width: 600, height: 600 }}
        />,
        { layout: "stargate", palette: "stargate_sg1" }
      );

      const menu = screen.getByTestId("radial-pie-menu");
      expect(menu).toHaveAttribute("data-stargate-radial", "true");

      const reticle = screen.getByTestId("radial-stargate-reticle");
      expect(reticle).toHaveAttribute("aria-hidden", "true");
      expect(reticle).toHaveAttribute("focusable", "false");
      expect(reticle.style.pointerEvents).toBe("none");

      // Dual-ring outer gate-ring perimeter
      expect(
        reticle.querySelector('[data-stargate-ring="halo"]')
      ).toBeInTheDocument();
      expect(
        reticle.querySelector('[data-stargate-ring="rim"]')
      ).toBeInTheDocument();

      // 7 halo-backed chevron ticks starting at -90 degrees
      const chevrons = reticle.querySelectorAll("[data-stargate-chevron]");
      const halos = reticle.querySelectorAll("[data-stargate-chevron-halo]");
      expect(chevrons).toHaveLength(7);
      expect(halos).toHaveLength(7);
      const renderedAngles = Array.from(chevrons).map((el) =>
        Number(el.getAttribute("data-chevron-angle"))
      );
      expect(renderedAngles).toEqual(STARGATE_PERIMETER_ANGLES);
      expect(renderedAngles[0]).toBe(-90);

      // No lock chevron until a slice is hovered or focused
      expect(
        screen.queryByTestId("radial-stargate-lock-chevron")
      ).not.toBeInTheDocument();

      // Hovering a slice renders the inward lock chevron at that slice's angle
      const paySlice = screen.getByTestId("radial-slice-pay");
      fireEvent.mouseEnter(paySlice);
      const lockOnHover = screen.getByTestId("radial-stargate-lock-chevron");
      expect(lockOnHover).toHaveAttribute(
        "data-lock-angle",
        String(PIE_SLICES.find((s) => s.id === "pay").angle)
      );
      expect(
        lockOnHover.querySelector('[data-stargate-lock="halo"]')
      ).toBeInTheDocument();
      expect(
        lockOnHover.querySelector('[data-stargate-lock="accent"]')
      ).toBeInTheDocument();

      // Focusing another slice moves the lock chevron to the focused slice's angle
      const inspectSlice = screen.getByTestId("radial-slice-inspect");
      fireEvent.focus(inspectSlice);
      expect(
        screen.getByTestId("radial-stargate-lock-chevron")
      ).toHaveAttribute(
        "data-lock-angle",
        String(PIE_SLICES.find((s) => s.id === "inspect").angle)
      );
      unmount();

      // Non-Stargate layout omits the Stargate radial reticle
      renderWithStargateTheme(
        <RadialPieMenu
          target={{ name: "DHD Console", type: "object" }}
          x={220}
          y={220}
          bounds={{ width: 600, height: 600 }}
        />,
        { layout: "terminal", palette: "emerald" }
      );
      expect(
        screen.queryByTestId("radial-stargate-reticle")
      ).not.toBeInTheDocument();
    });

    it("disables radial chevron highlight transitions under prefers-reduced-motion and shares 7-chevron angles with RadarScope", () => {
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
        const radial = renderWithStargateTheme(
          <RadialPieMenu
            target={{ name: "DHD Console", type: "object" }}
            x={220}
            y={220}
            bounds={{ width: 600, height: 600 }}
          />,
          { layout: "stargate", palette: "stargate_atlantis" }
        );
        const reticle = screen.getByTestId("radial-stargate-reticle");
        expect(reticle).toHaveAttribute("data-reduced-motion", "true");
        const radialChevrons = reticle.querySelectorAll(
          "[data-stargate-chevron]"
        );
        for (const el of radialChevrons) {
          expect(el.style.transition).toBe("none");
        }
        fireEvent.mouseEnter(screen.getByTestId("radial-slice-touch"));
        const lockChevron = screen.getByTestId("radial-stargate-lock-chevron");
        expect(lockChevron.style.transition).toBe("none");
        const radialAngles = Array.from(radialChevrons).map((el) =>
          Number(el.getAttribute("data-chevron-angle"))
        );
        radial.unmount();

        renderWithStargateTheme(<RadarScope />, {
          layout: "stargate",
          palette: "stargate_atlantis",
          screen: "Radar",
        });
        const radarChevrons = screen
          .getByTestId("radar-stargate-chevrons")
          .querySelectorAll("[data-radar-chevron]");
        const radarAngles = Array.from(radarChevrons).map((el) =>
          Number(el.getAttribute("data-chevron-angle"))
        );
        expect(radarAngles).toEqual(STARGATE_PERIMETER_ANGLES);
        expect(radarAngles).toEqual(radialAngles);
      } finally {
        window.matchMedia = originalMatchMedia;
      }
    });

    it("mounts StargateTacticalFrameOverlay in SurfacePanel with 4 corner brackets, 64x20 notch gating, and High Contrast 2px stroke + full-contrast side notches", () => {
      // Default SurfacePanel (>= 64x20 fallback in JSDOM): renders 4 corner brackets + 3 notches
      const normal = renderWithStargateTheme(
        <SurfacePanel>
          <span>Gate Telemetry</span>
        </SurfacePanel>,
        { layout: "stargate", palette: "stargate_sg1" }
      );
      const panel = normal.container.querySelector(
        '[data-surface-panel="true"]'
      );
      expect(panel).toHaveAttribute("data-chrome-profile", "STARGATE_COMMAND");
      const overlay = panel.querySelector(
        '[data-stargate-tactical-frame="true"]'
      );
      expect(overlay).toBeInTheDocument();
      expect(overlay).toHaveAttribute("aria-hidden", "true");
      expect(overlay).toHaveAttribute("focusable", "false");
      expect(overlay.style.pointerEvents).toBe("none");
      expect(overlay.querySelectorAll("[data-stargate-corner]")).toHaveLength(
        4
      );
      expect(overlay).toHaveAttribute("data-notches-visible", "true");
      expect(overlay.querySelectorAll("[data-stargate-notch]")).toHaveLength(3);
      normal.unmount();

      // Small measured SurfacePanel (< 64px wide or < 20px tall): hides 3 top-center notches
      const rectSpy = vi
        .spyOn(SVGElement.prototype, "getBoundingClientRect")
        .mockReturnValue({
          width: 48,
          height: 32,
          top: 0,
          left: 0,
          right: 48,
          bottom: 32,
          x: 0,
          y: 0,
          toJSON: () => {},
        });
      const narrow = renderWithStargateTheme(
        <SurfacePanel>
          <span>Narrow</span>
        </SurfacePanel>,
        { layout: "stargate", palette: "stargate_sg1" }
      );
      const narrowOverlay = narrow.container.querySelector(
        '[data-stargate-tactical-frame="true"]'
      );
      expect(
        narrowOverlay.querySelectorAll("[data-stargate-corner]")
      ).toHaveLength(4);
      expect(narrowOverlay).toHaveAttribute("data-notches-visible", "false");
      expect(
        narrowOverlay.querySelectorAll("[data-stargate-notch]")
      ).toHaveLength(0);
      narrow.unmount();

      rectSpy.mockReturnValue({
        width: 120,
        height: 16,
        top: 0,
        left: 0,
        right: 120,
        bottom: 16,
        x: 0,
        y: 0,
        toJSON: () => {},
      });
      const shortPanel = renderWithStargateTheme(
        <SurfacePanel>
          <span>Short</span>
        </SurfacePanel>,
        { layout: "stargate", palette: "stargate_sg1" }
      );
      const shortOverlay = shortPanel.container.querySelector(
        '[data-stargate-tactical-frame="true"]'
      );
      expect(shortOverlay).toHaveAttribute("data-notches-visible", "false");
      expect(
        shortOverlay.querySelectorAll("[data-stargate-notch]")
      ).toHaveLength(0);
      shortPanel.unmount();
      rectSpy.mockRestore();

      // High Contrast mode enforces 2px stroke floor and full-contrast side notch color
      const hc = renderWithStargateTheme(
        <SurfacePanel highContrast={true}>
          <span>HC Telemetry</span>
        </SurfacePanel>,
        { layout: "stargate", palette: "stargate_sg1" }
      );
      const hcOverlay = hc.container.querySelector(
        '[data-stargate-tactical-frame="true"]'
      );
      expect(hcOverlay).toHaveAttribute("data-high-contrast", "true");
      expect(hcOverlay).toHaveAttribute("data-stroke-width", "2");
      expect(hcOverlay.getAttribute("data-side-chevron-color")).toBe(
        hcOverlay.getAttribute("data-chevron-color")
      );
      hc.unmount();

      // useDefaultBorder={false} omits the Stargate tactical overlay
      const borderless = renderWithStargateTheme(
        <SurfacePanel useDefaultBorder={false}>
          <span>Borderless</span>
        </SurfacePanel>,
        { layout: "stargate", palette: "stargate_sg1" }
      );
      expect(
        borderless.container.querySelector(
          '[data-stargate-tactical-frame="true"]'
        )
      ).not.toBeInTheDocument();
    });

    it("mounts StargateTacticalFrameOverlay in FloaterWindow with 6px open / 4px shaded chamfers and hides notches when shaded or narrower than 240px", () => {
      const tokens = computeThemeTokens(
        buildTestState({
          layout: "stargate",
          palette: "stargate_sg1",
          device: "desk",
        })
      );
      const actions = buildTestActions();
      const baseProps = {
        floater: { id: "Chat", title: "CHAT" },
        isActive: true,
        isTopZ: true,
        zIndexOffset: 2,
        rows: ["Incoming wormhole"],
        titleBarHeight: 30,
        isSweepDesk: false,
        isStargateDesk: true,
        layoutId: "stargate",
        V: tokens.V,
        t: tokens.t,
        LK: tokens.LK,
        ink: tokens.ink,
        actions,
      };

      // Open & wide (>= 240px): 6px chamfer + 3 notches visible
      const openWide = render(
        <FloaterWindow
          {...baseProps}
          rect={{ x: 20, y: 20, w: 320, h: 240 }}
          isShaded={false}
        />
      );
      const openOverlay = openWide.container.querySelector(
        '[data-stargate-tactical-frame="true"]'
      );
      expect(openOverlay).toBeInTheDocument();
      expect(openOverlay).toHaveAttribute("aria-hidden", "true");
      expect(openOverlay.style.pointerEvents).toBe("none");
      expect(openOverlay).toHaveAttribute("data-chamfer-size", "6");
      expect(openOverlay).toHaveAttribute("data-notches-visible", "true");
      expect(
        openOverlay.querySelectorAll("[data-stargate-notch]")
      ).toHaveLength(3);
      openWide.unmount();

      // Open & narrow (< 240px): 6px chamfer + notches hidden
      const openNarrow = render(
        <FloaterWindow
          {...baseProps}
          rect={{ x: 20, y: 20, w: 220, h: 240 }}
          isShaded={false}
        />
      );
      const narrowOverlay = openNarrow.container.querySelector(
        '[data-stargate-tactical-frame="true"]'
      );
      expect(narrowOverlay).toHaveAttribute("data-chamfer-size", "6");
      expect(narrowOverlay).toHaveAttribute("data-notches-visible", "false");
      expect(
        narrowOverlay.querySelectorAll("[data-stargate-notch]")
      ).toHaveLength(0);
      openNarrow.unmount();

      // Shaded (even when wide >= 240px): 4px chamfer + notches hidden
      const shadedWide = render(
        <FloaterWindow
          {...baseProps}
          rect={{ x: 20, y: 20, w: 320, h: 240 }}
          isShaded={true}
        />
      );
      const shadedOverlay = shadedWide.container.querySelector(
        '[data-stargate-tactical-frame="true"]'
      );
      expect(shadedOverlay).toHaveAttribute("data-chamfer-size", "4");
      expect(shadedOverlay).toHaveAttribute("data-notches-visible", "false");
      expect(
        shadedOverlay.querySelectorAll("[data-stargate-notch]")
      ).toHaveLength(0);
    });

    it("passes WCAG 2.2 AA (>= 3.0:1) and High Contrast (>= 4.5:1) guardrails for tactical frames and radial chevrons across all 64 palettes", () => {
      const paletteKeys = Object.keys(PALETTES);
      expect(paletteKeys).toHaveLength(64);
      const failures = [];

      for (const palette of paletteKeys) {
        for (const highContrast of [false, true]) {
          const floor = highContrast ? 4.5 : 3.0;
          const modeLabel = highContrast ? "HC" : "STD";
          const { V } = computeThemeTokens(
            buildTestState({
              layout: "stargate",
              palette,
              cond: highContrast ? "hc" : "normal",
            })
          );

          // 1. Stargate tactical frame colors (surface + distinct header titlebar)
          const frame = resolveStargateTacticalFrameColors({
            accentColor: V.pri,
            containerColor: V.surf,
            fallbackSurface: V.bg,
            topSurfaceColor: V.surf2,
            highContrast,
          });
          if (ratio(frame.bottomBorderColor, V.surf) < floor) {
            failures.push(
              `${palette}[${modeLabel}] frame.bottomBorderColor vs surf: ${ratio(
                frame.bottomBorderColor,
                V.surf
              ).toFixed(2)}:1 < ${floor}:1`
            );
          }
          if (ratio(frame.topBorderColor, V.surf2) < floor) {
            failures.push(
              `${palette}[${modeLabel}] frame.topBorderColor vs surf2: ${ratio(
                frame.topBorderColor,
                V.surf2
              ).toFixed(2)}:1 < ${floor}:1`
            );
          }
          if (ratio(frame.chevronColor, V.surf2) < floor) {
            failures.push(
              `${palette}[${modeLabel}] frame.chevronColor vs surf2: ${ratio(
                frame.chevronColor,
                V.surf2
              ).toFixed(2)}:1 < ${floor}:1`
            );
          }
          if (ratio(frame.sideChevronColor, V.surf2) < floor) {
            failures.push(
              `${palette}[${modeLabel}] frame.sideChevronColor vs surf2: ${ratio(
                frame.sideChevronColor,
                V.surf2
              ).toFixed(2)}:1 < ${floor}:1`
            );
          }
          if (highContrast && frame.sideChevronColor !== frame.chevronColor) {
            failures.push(
              `${palette}[${modeLabel}] HC sideChevronColor must equal full-contrast chevronColor`
            );
          }

          // 2. Stargate 7-chevron radial reticle colors (idle & runDetent + dual-layer black/white backdrop check)
          for (const isRunDetent of [false, true]) {
            const stateLabel = isRunDetent ? "runDetent" : "idle";
            const radial = resolveStargateRadialChevronColors({
              primary: V.pri,
              secondary: V.sec || V.outv || V.pri,
              tertiary: V.ter || V.ok || V.pri,
              reticleHalo: V.bg || V.surf,
              isRunDetent,
              highContrast,
            });
            const pairs = [
              ["primaryChevron", radial.primaryChevron, radial.chevronHalo],
              ["secondaryChevron", radial.secondaryChevron, radial.chevronHalo],
              ["lockAccent", radial.lockAccent, radial.lockHalo],
            ];
            for (const [name, fg, halo] of pairs) {
              const pairRatio = ratio(fg, halo);
              if (pairRatio < floor) {
                failures.push(
                  `${palette}[${modeLabel}/${stateLabel}] ${name} vs halo: ${pairRatio.toFixed(
                    2
                  )}:1 < ${floor}:1`
                );
              }
              for (const [bgName, backdrop] of [
                ["black", "#000000"],
                ["white", "#FFFFFF"],
              ]) {
                const best = Math.max(
                  ratio(fg, backdrop),
                  ratio(halo, backdrop)
                );
                if (best < floor) {
                  failures.push(
                    `${palette}[${modeLabel}/${stateLabel}] ${name} over ${bgName}: max(fg,halo) ${best.toFixed(
                      2
                    )}:1 < ${floor}:1`
                  );
                }
              }
            }
          }
        }
      }

      expect(failures).toEqual([]);
    });
  });

  describe("Shared Canonical Telemetry Contract & Responsive Stargate Shell", () => {
    it("exposes all 38 stargateTelemetry tokens on LAYOUTS.stargate with exact parity to layout-variations.json", () => {
      const jsonStargate = layoutVariationsJson.layouts.find(
        (l) => l.id === "stargate"
      );
      expect(jsonStargate?.stargateTelemetry).toBeDefined();
      const expectedKeys = Object.keys(jsonStargate.stargateTelemetry).sort();
      expect(expectedKeys).toHaveLength(38);

      const runtimeTelemetry = LAYOUTS.stargate.stargateTelemetry;
      expect(runtimeTelemetry).toBeDefined();
      expect(Object.keys(runtimeTelemetry).sort()).toEqual(expectedKeys);
      for (const key of expectedKeys) {
        expect(runtimeTelemetry[key]).toBe(jsonStargate.stargateTelemetry[key]);
      }
      expect(STARGATE_TELEMETRY).toEqual(jsonStargate.stargateTelemetry);
    });

    it("maps all 7 SGC sectors and every SCREEN_REGISTRY, More, and extended route deterministically", () => {
      const canonicalCases = [
        ["Chat", 0, 1, "COMMS"],
        ["Friends", 1, 2, "CONTACTS"],
        ["Radar", 1, 2, "CONTACTS"],
        ["Groups", 1, 2, "CONTACTS"],
        ["Map", 2, 3, "CARTOGRAPHY"],
        ["Parcel", 2, 3, "CARTOGRAPHY"],
        ["3D View", 3, 4, "GATE ROOM"],
        ["Inventory", 4, 5, "ARMORY"],
        ["Outfits", 4, 5, "ARMORY"],
        ["Objects", 5, 6, "OPERATIONS"],
        ["Transactions", 5, 6, "OPERATIONS"],
        ["Mute List", 6, 7, "COMMAND"],
        ["More", 6, 7, "COMMAND"],
        ["Settings", 6, 7, "COMMAND"],
      ];

      for (const [screenId, idx, num, label] of canonicalCases) {
        const sector = resolveStargateChevronSector(screenId);
        expect(sector.chevronIndex).toBe(idx);
        expect(sector.chevronNumber).toBe(num);
        expect(sector.label).toBe(label);
      }

      // Every screen in SCREEN_REGISTRY, More, and EXTENDED_SCREEN_IDS resolves to a valid sector
      const validIds = new Set(STARGATE_CHEVRON_SECTORS.map((s) => s.id));
      for (const id of [
        ...SCREEN_REGISTRY.map((s) => s.id),
        MORE_HUB_ID,
        ...EXTENDED_SCREEN_IDS,
      ]) {
        const sector = resolveStargateChevronSector(id);
        expect(validIds.has(sector.id)).toBe(true);
      }

      // Unbound callers default deterministically to COMMAND (chevron 7)
      expect(resolveStargateChevronSector(undefined).id).toBe("COMMAND");
      expect(resolveStargateChevronSector(null).id).toBe("COMMAND");
    });

    it("locks the matching SGC sector in StargateCommandFrame as the active screen changes", () => {
      const destinations = [
        ["Chat", "1", "COMMS"],
        ["Friends", "2", "CONTACTS"],
        ["Map", "3", "CARTOGRAPHY"],
        ["3D View", "4", "GATE ROOM"],
        ["Inventory", "5", "ARMORY"],
        ["Objects", "6", "OPERATIONS"],
        ["Settings", "7", "COMMAND"],
      ];

      for (const [screenId, expectedNum, expectedLabel] of destinations) {
        const { unmount } = renderDeviceFrame({
          layout: "stargate",
          device: "and",
          screen: screenId,
        });
        const strip = screen.getByTestId("stargate-chevron-strip");
        expect(strip).toHaveAttribute("data-active-chevron", expectedNum);
        expect(strip).toHaveAttribute("data-active-sector", expectedLabel);
        expect(screen.getByTestId("stargate-chevron-status")).toHaveTextContent(
          `CHV-0${expectedNum} · ${expectedLabel}`
        );
        unmount();
      }
    });

    it("renders left tactical rail with SGC header, chevron lock bars, and vertical keyboard nav on tab and fold", () => {
      for (const device of ["tab", "fold"]) {
        const { container, unmount } = renderDeviceFrame({
          layout: "stargate",
          device,
          screen: "Map",
        });

        const rail = screen.getByTestId("stargate-tactical-rail");
        expect(rail).toBeInTheDocument();
        expect(
          screen.queryByTestId("stargate-tactical-dock")
        ).not.toBeInTheDocument();
        expect(screen.getByTestId("stargate-rail-header")).toHaveTextContent(
          "SGC"
        );

        const activeLock = screen.getByTestId("stargate-chevron-lock-Map");
        expect(activeLock).toHaveAttribute("data-lock-active", "true");
        const inactiveLock = screen.getByTestId("stargate-chevron-lock-Chat");
        expect(inactiveLock).toHaveAttribute("data-lock-active", "false");

        const buttons = rail.querySelectorAll("[data-dock-item]");
        buttons[0].focus();
        fireEvent.keyDown(buttons[0], { key: "ArrowDown" });
        expect(document.activeElement).toBe(buttons[1]);
        fireEvent.keyDown(buttons[1], { key: "ArrowUp" });
        expect(document.activeElement).toBe(buttons[0]);

        expect(collectPillOrElbowViolations(container)).toEqual([]);
        unmount();
      }
    });

    it("renders bottom tactical dock on and and ios with horizontal keyboard nav", () => {
      for (const device of ["and", "ios"]) {
        const { unmount } = renderDeviceFrame({
          layout: "stargate",
          device,
          screen: "Chat",
        });

        const dock = screen.getByTestId("stargate-tactical-dock");
        expect(dock).toBeInTheDocument();
        expect(
          screen.queryByTestId("stargate-tactical-rail")
        ).not.toBeInTheDocument();

        const buttons = dock.querySelectorAll("[data-dock-item]");
        buttons[0].focus();
        fireEvent.keyDown(buttons[0], { key: "ArrowRight" });
        expect(document.activeElement).toBe(buttons[1]);
        fireEvent.keyDown(buttons[1], { key: "ArrowLeft" });
        expect(document.activeElement).toBe(buttons[0]);

        unmount();
      }
    });

    it("degrades StargateCommandFrame header across FULL_ROW, COMPACT_INLINE, and COMPACT_HAIRLINE by width and largeType", () => {
      // FULL_ROW on standard phone
      const r1 = renderDeviceFrame({
        layout: "stargate",
        device: "and",
        screen: "Inventory",
        largeType: false,
      });
      expect(screen.getByTestId("stargate-telemetry-header")).toHaveAttribute(
        "data-header-chevron-mode",
        STARGATE_HEADER_CHEVRON_MODE.FULL_ROW
      );
      expect(screen.getByTestId("stargate-chevron-strip")).toHaveAttribute(
        "data-strip-width",
        String(STARGATE_TELEMETRY.headerFullStripMaxWidthDp)
      );
      r1.unmount();

      // COMPACT_INLINE (wide 112px) on tablet with largeType
      const r2 = renderDeviceFrame({
        layout: "stargate",
        device: "tab",
        screen: "Inventory",
        largeType: true,
      });
      expect(screen.getByTestId("stargate-telemetry-header")).toHaveAttribute(
        "data-header-chevron-mode",
        STARGATE_HEADER_CHEVRON_MODE.COMPACT_INLINE
      );
      expect(screen.getByTestId("stargate-chevron-strip")).toHaveAttribute(
        "data-strip-width",
        String(STARGATE_TELEMETRY.headerCompactInlineStripWideWidthDp)
      );
      expect(screen.getByTestId("stargate-chevron-status")).toHaveTextContent(
        "CHV-05"
      );
      r2.unmount();

      // COMPACT_INLINE (compact 92px) on foldable with largeType
      const r3 = renderDeviceFrame({
        layout: "stargate",
        device: "fold",
        screen: "Inventory",
        largeType: true,
      });
      expect(screen.getByTestId("stargate-telemetry-header")).toHaveAttribute(
        "data-header-chevron-mode",
        STARGATE_HEADER_CHEVRON_MODE.COMPACT_INLINE
      );
      expect(screen.getByTestId("stargate-chevron-strip")).toHaveAttribute(
        "data-strip-width",
        String(STARGATE_TELEMETRY.headerCompactInlineStripCompactWidthDp)
      );
      r3.unmount();

      // COMPACT_HAIRLINE (6px height) on narrow phone with largeType
      const r4 = renderDeviceFrame({
        layout: "stargate",
        device: "ios",
        screen: "Inventory",
        largeType: true,
      });
      expect(screen.getByTestId("stargate-telemetry-header")).toHaveAttribute(
        "data-header-chevron-mode",
        STARGATE_HEADER_CHEVRON_MODE.COMPACT_HAIRLINE
      );
      expect(screen.getByTestId("stargate-chevron-strip")).toHaveAttribute(
        "data-strip-height",
        String(STARGATE_TELEMETRY.headerCompactHairlineStripHeightDp)
      );
      r4.unmount();
    });

    it("locks MenuBar compact chevron strip to focused floater and adapts to desktop telemetry breakpoints", () => {
      // Focused floater Radar -> CONTACTS (chevron 2), full desktop width -> 96px + readout
      const r1 = renderDeviceFrame({
        layout: "stargate",
        device: "desk",
        screen: "Chat",
        flOpen: { Chat: true, Radar: true },
        flMin: { Chat: false, Radar: false },
        flZ: ["Chat", "Radar"],
      });
      const strip = screen.getByTestId("stargate-chevron-strip-compact");
      expect(strip).toHaveAttribute("data-active-chevron", "2");
      expect(strip).toHaveAttribute("data-active-sector", "CONTACTS");
      expect(strip).toHaveAttribute("data-strip-width", "96");
      expect(screen.getByTestId("stargate-chevron-status")).toHaveTextContent(
        "CHV-02 · CONTACTS"
      );
      r1.unmount();

      // Pure desktop breakpoint resolver checks
      expect(
        resolveDesktopMenuStargateTelemetryLayout({
          menuBarWidth: 1024,
          fontScale: 1.0,
        })
      ).toEqual({
        showChevronStrip: true,
        showReadout: true,
        stripWidth: 96,
        readoutMaxWidth: 224,
      });
      expect(
        resolveDesktopMenuStargateTelemetryLayout({
          menuBarWidth: 840,
          fontScale: 1.0,
        })
      ).toEqual({
        showChevronStrip: true,
        showReadout: false,
        stripWidth: 76,
        readoutMaxWidth: 0,
      });
      expect(
        resolveDesktopMenuStargateTelemetryLayout({
          menuBarWidth: 600,
          fontScale: 1.0,
        })
      ).toEqual({
        showChevronStrip: true,
        showReadout: false,
        stripWidth: 64,
        readoutMaxWidth: 0,
      });
      expect(
        resolveDesktopMenuStargateTelemetryLayout({
          menuBarWidth: 500,
          fontScale: 1.0,
        })
      ).toEqual({
        showChevronStrip: false,
        showReadout: false,
        stripWidth: 0,
        readoutMaxWidth: 0,
      });
    });

    it("computes adaptive chevron gap, trapezoid tip inset, available header width, and desktop target accurately", () => {
      expect(resolveStargateChevronPreferredGapPx(168)).toBe(6);
      expect(resolveStargateChevronPreferredGapPx(140)).toBe(6);
      expect(resolveStargateChevronPreferredGapPx(70)).toBe(2);
      expect(resolveStargateChevronPreferredGapPx(120)).toBeCloseTo(
        (120 / 140) * 3,
        4
      );

      expect(resolveStargateChevronTipPx(20, 10)).toBe(4);
      expect(resolveStargateChevronTipPx(10, 10)).toBeCloseTo(2.2, 4);
      expect(resolveStargateChevronTipPx(20, 6)).toBeCloseTo(2.4, 4);

      expect(
        resolveStargateHeaderAvailableWidth({
          viewportWidth: 1194,
          useStartRail: true,
          railWidth: 88,
          dividerThickness: 2,
          fontScale: 1,
        })
      ).toBe(1104);

      expect(
        resolveStargateHeaderChevronLayout({
          collapseHeaderToSingleLine: false,
          availableWidth: 412,
          fontScale: 1,
        }).mode
      ).toBe(STARGATE_HEADER_CHEVRON_MODE.FULL_ROW);

      expect(
        resolveStargateChevronStates("GATE_ROOM").map((c) => c.engagement)
      ).toEqual([0.65, 0.65, 0.65, 1, 0, 0, 0]);

      expect(
        resolveActiveStargateDesktopTarget({
          screen: "Inventory",
          flOpen: { Chat: true, Radar: true },
          flMin: { Chat: false, Radar: true },
          flZ: ["Chat", "Radar"],
        })
      ).toBe("Chat");
      expect(
        resolveActiveStargateDesktopTarget({
          screen: "Login",
          flOpen: { Chat: true },
          flMin: { Chat: false },
          flZ: ["Chat"],
        })
      ).toBe("Login");
    });
  });
});
