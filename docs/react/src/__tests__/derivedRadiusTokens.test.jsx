import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, act } from "@testing-library/react";
import { flushCssVariables } from "@ktheme/react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import {
  ThemeProvider,
  ThemeContext,
  buildRootCssVariables,
} from "../context/ThemeContext.jsx";
import {
  computeThemeTokens,
  deriveRadiusTokens,
} from "../theme/computeTheme.js";
import { LAYOUTS, PRIMARY_LAYOUT_KEYS } from "../theme/layouts.js";
import { resolveChromeProfile } from "../theme/look.js";
import FormSwitch from "../components/FormSwitch.jsx";
import SegmentedTabs from "../components/SegmentedTabs.jsx";
import BottomTabs from "../components/BottomTabs.jsx";
import ChipRow from "../components/ChipRow.jsx";
import StateBlock, { GlobalErrorBoundary } from "../components/StateBlock.jsx";
import ElevationBadge from "../components/ElevationBadge.jsx";
import BlockKeypad from "../components/BlockKeypad.jsx";
import TileNav from "../components/TileNav.jsx";
import XmbNav from "../components/XmbNav.jsx";
import PivotHeader from "../components/PivotHeader.jsx";

const STRICT_ZERO_LAYOUTS = [
  "metro",
  "retro_os",
  "swiss",
  "brutalist",
  "art_deco",
  "cyberpunk",
];

const MICRO_SHARP_LAYOUTS = {
  winamp: {
    rs: "0px",
    rControl: "0px",
    rBadge: "0px",
    rIndicator: "0px",
    rSwitchTrack: "0px",
    rSwitchThumb: "0px",
  },
  pipboy: {
    rs: "2px",
    rControl: "2px",
    rBadge: "2px",
    rIndicator: "2px",
    rSwitchTrack: "2px",
    rSwitchThumb: "2px",
  },
  press: {
    rs: "2px",
    rControl: "2px",
    rBadge: "2px",
    rIndicator: "2px",
    rSwitchTrack: "2px",
    rSwitchThumb: "2px",
  },
  terminal: {
    rs: "4px",
    rControl: "4px",
    rBadge: "4px",
    rIndicator: "4px",
    rSwitchTrack: "4px",
    rSwitchThumb: "4px",
  },
  stargate: {
    rs: "4px",
    rControl: "4px",
    rBadge: "4px",
    rIndicator: "4px",
    rSwitchTrack: "4px",
    rSwitchThumb: "4px",
  },
};

function readRootVar(name) {
  return document.documentElement.style.getPropertyValue(name).trim();
}

function StateDriver({ layout, screen = "Chat", tab, device = "and" }) {
  const { actions } = useApp();
  return (
    <button
      type="button"
      data-testid="apply-state"
      onClick={() => {
        if (layout) actions.setLayout(layout);
        if (device) actions.setDevice(device);
        if (screen) actions.setScreen(screen);
        if (tab && screen) actions.setTab(screen, tab);
      }}
    >
      Apply
    </button>
  );
}

function renderWithAppTheme(
  ui,
  { layout = "terminal", screen = "Chat", tab, device = "and" } = {}
) {
  const result = render(
    <AppProvider>
      <ThemeProvider>
        <StateDriver
          layout={layout}
          screen={screen}
          tab={tab}
          device={device}
        />
        {ui}
      </ThemeProvider>
    </AppProvider>
  );
  act(() => {
    result.getByTestId("apply-state").click();
  });
  flushCssVariables();
  return result;
}

describe("Derived radius tokens in theme layer", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("style");
    document.documentElement.removeAttribute("data-layout");
    localStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    flushCssVariables();
    localStorage.clear();
    window.history.replaceState({}, "", "/");
    vi.restoreAllMocks();
  });

  it("derives 0px across all tokens for all 6 strict 0px layouts", () => {
    for (const layoutId of STRICT_ZERO_LAYOUTS) {
      const { V } = computeThemeTokens({ layout: layoutId, palette: "ink" });
      expect(V.rs, `${layoutId} rs`).toBe("0px");
      expect(V.navr, `${layoutId} navr`).toBe("0px");
      expect(V.rControl, `${layoutId} rControl`).toBe("0px");
      expect(V.rBadge, `${layoutId} rBadge`).toBe("0px");
      expect(V.rIndicator, `${layoutId} rIndicator`).toBe("0px");
      expect(V.rSwitchTrack, `${layoutId} rSwitchTrack`).toBe("0px");
      expect(V.rSwitchThumb, `${layoutId} rSwitchThumb`).toBe("0px");
    }
  });

  it("derives bounded radii matching layout tokens for all 5 micro-radii SHARP layouts", () => {
    for (const [layoutId, expected] of Object.entries(MICRO_SHARP_LAYOUTS)) {
      const { V } = computeThemeTokens({ layout: layoutId, palette: "ink" });
      expect(V.rs, `${layoutId} rs`).toBe(expected.rs);
      expect(V.rControl, `${layoutId} rControl`).toBe(expected.rControl);
      expect(V.rBadge, `${layoutId} rBadge`).toBe(expected.rBadge);
      expect(V.rIndicator, `${layoutId} rIndicator`).toBe(expected.rIndicator);
      expect(V.rSwitchTrack, `${layoutId} rSwitchTrack`).toBe(
        expected.rSwitchTrack
      );
      expect(V.rSwitchThumb, `${layoutId} rSwitchThumb`).toBe(
        expected.rSwitchThumb
      );
    }
  });

  it("derives 8px control/badge/switch radii for psp_xmb and clamps 999px cleanly for lcars", () => {
    const psp = computeThemeTokens({ layout: "psp_xmb", palette: "ink" }).V;
    expect(psp.rs).toBe("8px");
    expect(psp.navr).toBe("8px");
    expect(psp.rControl).toBe("8px");
    expect(psp.rBadge).toBe("8px");
    expect(psp.rIndicator).toBe("4px");
    expect(psp.rSwitchTrack).toBe("8px");
    expect(psp.rSwitchThumb).toBe("8px");

    const lcars = computeThemeTokens({ layout: "lcars", palette: "ink" }).V;
    expect(lcars.rs).toBe("999px");
    expect(lcars.navr).toBe("0 999px 999px 0");
    expect(lcars.rControl).toBe("8px");
    expect(lcars.rBadge).toBe("9px");
    expect(lcars.rIndicator).toBe("4px");
    expect(lcars.rSwitchTrack).toBe("12px");
    expect(lcars.rSwitchThumb).toBe("9px");
  });

  it("derives valid bounded pixel tokens across all 21 canonical layouts", () => {
    expect(PRIMARY_LAYOUT_KEYS.length).toBe(21);
    for (const layoutId of PRIMARY_LAYOUT_KEYS) {
      const layout = LAYOUTS[layoutId];
      const { V } = computeThemeTokens({ layout: layoutId, palette: "ink" });
      // Preserve base layout tokens untouched
      expect(V.rs).toBe(layout.s.rs);
      expect(V.rp).toBe(layout.s.rp);
      expect(V.rl).toBe(layout.s.rl);
      expect(V.navr).toBe(layout.s.navr);

      const bounds = [
        ["rControl", 8],
        ["rBadge", 9],
        ["rIndicator", 4],
        ["rSwitchTrack", 12],
        ["rSwitchThumb", 9],
      ];
      for (const [token, maxPx] of bounds) {
        const val = V[token];
        expect(val, `${layoutId}.${token}`).toMatch(/^\d+(?:\.\d+)?px$/);
        const numeric = parseFloat(val);
        expect(numeric).toBeGreaterThanOrEqual(0);
        expect(numeric).toBeLessThanOrEqual(maxPx);
        if (layout.s.rs === "0px") {
          expect(val, `${layoutId}.${token} must be 0px`).toBe("0px");
        }
      }
    }
  });

  it("handles edge-case inputs in deriveRadiusTokens safely", () => {
    expect(deriveRadiusTokens("0px", "0px", "0px")).toMatchObject({
      rControl: "0px",
      rBadge: "0px",
      rIndicator: "0px",
      rSwitchTrack: "0px",
      rSwitchThumb: "0px",
    });
    expect(deriveRadiusTokens(undefined, undefined, undefined)).toMatchObject({
      rControl: "0px",
      rBadge: "0px",
      rIndicator: "0px",
      rSwitchTrack: "0px",
      rSwitchThumb: "0px",
    });
  });

  it("exports --ktheme-navr and derived radius CSS variables in buildRootCssVariables and syncs to :root", () => {
    const sampleLayouts = [
      "metro",
      "retro_os",
      "terminal",
      "winamp",
      "psp_xmb",
      "lcars",
    ];
    for (const layoutId of sampleLayouts) {
      const tokens = computeThemeTokens({ layout: layoutId, palette: "ink" });
      const vars = buildRootCssVariables(tokens);
      expect(vars["--ktheme-navr"]).toBe(tokens.V.navr);
      expect(vars["--ktheme-r-control"]).toBe(tokens.V.rControl);
      expect(vars["--ktheme-r-badge"]).toBe(tokens.V.rBadge);
      expect(vars["--ktheme-r-indicator"]).toBe(tokens.V.rIndicator);
      expect(vars["--ktheme-r-switch-track"]).toBe(tokens.V.rSwitchTrack);
      expect(vars["--ktheme-r-switch-thumb"]).toBe(tokens.V.rSwitchThumb);
    }

    // Verify ThemeProvider writes them to :root on mount and layout switch
    let ctx;
    function Driver() {
      ctx = useApp();
      return null;
    }
    render(
      <AppProvider>
        <ThemeProvider>
          <Driver />
        </ThemeProvider>
      </AppProvider>
    );
    flushCssVariables();
    expect(readRootVar("--ktheme-navr")).toBe(LAYOUTS.terminal.s.navr);
    expect(readRootVar("--ktheme-r-control")).toBe("4px");
    expect(readRootVar("--ktheme-r-switch-track")).toBe("4px");

    for (const layoutId of sampleLayouts) {
      act(() => {
        ctx.actions.setLayout(layoutId);
      });
      flushCssVariables();
      const expected = computeThemeTokens({
        layout: layoutId,
        palette: ctx.state.palette,
      }).V;
      expect(readRootVar("--ktheme-navr")).toBe(expected.navr);
      expect(readRootVar("--ktheme-r-control")).toBe(expected.rControl);
      expect(readRootVar("--ktheme-r-badge")).toBe(expected.rBadge);
      expect(readRootVar("--ktheme-r-indicator")).toBe(expected.rIndicator);
      expect(readRootVar("--ktheme-r-switch-track")).toBe(
        expected.rSwitchTrack
      );
      expect(readRootVar("--ktheme-r-switch-thumb")).toBe(
        expected.rSwitchThumb
      );
    }
  });
});

describe("Shared primitives radius layout matrix", () => {
  beforeEach(() => {
    document.documentElement.removeAttribute("style");
    localStorage.clear();
  });

  afterEach(() => {
    flushCssVariables();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("FormSwitch binds track and thumb radii across all 21 layouts and remains safe outside ThemeProvider", () => {
    for (const layoutId of PRIMARY_LAYOUT_KEYS) {
      const expected = computeThemeTokens({
        layout: layoutId,
        palette: "ink",
      }).V;
      const { getByRole, unmount } = renderWithAppTheme(
        <FormSwitch checked={true} onChange={() => {}} aria-label="Toggle" />,
        { layout: layoutId }
      );
      const track = getByRole("switch");
      const thumb = track.firstElementChild;
      if (layoutId === "stargate") {
        expect(track.style.borderRadius, `${layoutId} switch track`).toBe(
          "0px"
        );
        expect(
          track.style.clipPath,
          `${layoutId} switch track clipPath`
        ).toContain("polygon(");
        expect(thumb.style.borderRadius, `${layoutId} switch thumb`).toBe(
          "0px"
        );
        expect(
          thumb.style.clipPath,
          `${layoutId} switch thumb clipPath`
        ).toContain("polygon(");
      } else {
        expect(track.style.borderRadius, `${layoutId} switch track`).toBe(
          expected.rSwitchTrack
        );
        expect(thumb.style.borderRadius, `${layoutId} switch thumb`).toBe(
          expected.rSwitchThumb
        );
      }
      unmount();
    }

    // Standalone outside ThemeProvider uses CSS custom property with fallback
    const { getByRole } = render(
      <FormSwitch checked={false} onChange={() => {}} aria-label="Standalone" />
    );
    const standaloneTrack = getByRole("switch");
    expect(standaloneTrack.style.borderRadius).toBe(
      "var(--ktheme-r-switch-track, 12px)"
    );
    expect(standaloneTrack.firstElementChild.style.borderRadius).toBe(
      "var(--ktheme-r-switch-thumb, 9px)"
    );
  });

  it("SegmentedTabs unread badges follow V.rBadge across strict sharp, micro-radii, psp_xmb, and lcars", () => {
    for (const layoutId of [
      "metro",
      "retro_os",
      "terminal",
      "winamp",
      "psp_xmb",
      "lcars",
    ]) {
      const expected = computeThemeTokens({
        layout: layoutId,
        palette: "ink",
      }).V;
      const { getByText, unmount } = renderWithAppTheme(<SegmentedTabs />, {
        layout: layoutId,
        screen: "Chat",
      });
      const imBadge = getByText("3");
      expect(
        imBadge.style.borderRadius,
        `${layoutId} SegmentedTabs badge`
      ).toBe(expected.rBadge);
      unmount();
    }
  });

  it("BottomTabs unread badge follows V.rBadge across tab-nav layouts", () => {
    for (const layoutId of [
      "retro_os",
      "terminal",
      "winamp",
      "frutiger_aero",
    ]) {
      const expected = computeThemeTokens({
        layout: layoutId,
        palette: "ink",
      }).V;
      const { container, unmount } = renderWithAppTheme(<BottomTabs />, {
        layout: layoutId,
        screen: "Chat",
        device: "and",
      });
      const badges = Array.from(container.querySelectorAll("span")).filter(
        (el) => el.style.position === "absolute" && el.textContent.trim() !== ""
      );
      expect(badges.length).toBeGreaterThan(0);
      for (const badge of badges) {
        expect(badge.style.borderRadius, `${layoutId} BottomTabs badge`).toBe(
          expected.rBadge
        );
      }
      unmount();
    }
  });

  it("ChipRow presence dots and unread badges follow V.rIndicator and V.rBadge", () => {
    for (const layoutId of ["retro_os", "terminal", "winamp", "lcars"]) {
      const expected = computeThemeTokens({
        layout: layoutId,
        palette: "ink",
      }).V;
      const { getByText, container, unmount } = renderWithAppTheme(
        <ChipRow />,
        {
          layout: layoutId,
          screen: "Chat",
          tab: "IM",
        }
      );
      const unreadBadge = getByText("2");
      expect(unreadBadge.style.borderRadius, `${layoutId} ChipRow badge`).toBe(
        expected.rBadge
      );
      const dots = Array.from(container.querySelectorAll("span")).filter(
        (el) => el.style.width === "8px" && el.style.height === "8px"
      );
      expect(dots.length).toBeGreaterThan(0);
      for (const dot of dots) {
        expect(dot.style.borderRadius, `${layoutId} ChipRow dot`).toBe(
          expected.rIndicator
        );
      }
      unmount();
    }
  });

  it("StateBlock progress bar uses V.rIndicator and GlobalErrorBoundary uses synced CSS radius vars safely", () => {
    for (const layoutId of [
      "metro",
      "retro_os",
      "terminal",
      "winamp",
      "psp_xmb",
      "lcars",
    ]) {
      const tokens = computeThemeTokens({ layout: layoutId, palette: "ink" });
      const { container, unmount } = render(
        <AppProvider>
          <ThemeContext.Provider
            value={{
              ...tokens,
              stateBlockActive: true,
              condPack: {
                icon: "loader",
                title: "SYNCING",
                body: "Waiting on simulator.",
                bar: 0.5,
              },
            }}
          >
            <StateBlock />
          </ThemeContext.Provider>
        </AppProvider>
      );
      const progressTrack = Array.from(container.querySelectorAll("div")).find(
        (el) => el.style.width === "216px" && el.style.height === "4px"
      );
      expect(progressTrack).toBeTruthy();
      expect(
        progressTrack.style.borderRadius,
        `${layoutId} StateBlock progress track`
      ).toBe(tokens.V.rIndicator);
      unmount();
    }

    // GlobalErrorBoundary works outside ThemeProvider and binds to CSS custom properties
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    function Bomb() {
      throw new Error("Boom");
    }
    const { getByRole, container } = render(
      <GlobalErrorBoundary>
        <Bomb />
      </GlobalErrorBoundary>
    );
    const iconBox = Array.from(container.querySelectorAll("div")).find(
      (el) => el.style.width === "62px" && el.style.height === "62px"
    );
    const retryBtn = getByRole("button", { name: "Retry component" });
    expect(iconBox.style.borderRadius).toBe("var(--ktheme-rp, 12px)");
    expect(retryBtn.style.borderRadius).toBe("var(--ktheme-r-control, 8px)");
    consoleSpy.mockRestore();
  });

  it("ElevationBadge reads synced :root CSS radius variables with safe fallbacks", () => {
    const { container: compactContainer } = render(
      <ElevationBadge zDelta={12} compact />
    );
    const compactBadge = compactContainer.firstElementChild;
    expect(compactBadge.style.borderRadius).toBe(
      "var(--ktheme-r-indicator, 3px)"
    );

    const { container: regularContainer } = render(
      <ElevationBadge zDelta={-5} />
    );
    const regularBadge = regularContainer.firstElementChild;
    expect(regularBadge.style.borderRadius).toBe("var(--ktheme-r-badge, 4px)");
  });

  it("BlockKeypad uses V.rControl for wells, keys, and presets while preserving LCARS flush seams and outer pill end cap", () => {
    for (const layoutId of [
      "metro",
      "retro_os",
      "terminal",
      "winamp",
      "psp_xmb",
      "lcars",
      "stargate",
    ]) {
      const { V, LK } = computeThemeTokens({
        layout: layoutId,
        palette: "ink",
      });
      const chromeProfile = resolveChromeProfile(layoutId, LK, V);
      const isLcars = chromeProfile === "LCARS_SPLIT_FRAME";
      const isStargate = chromeProfile === "STARGATE_COMMAND";
      const expectedInnerRadius = isLcars || isStargate ? "0px" : V.rControl;

      const { getByRole, getByText, baseElement, unmount } = renderWithAppTheme(
        <BlockKeypad
          initialValue="100"
          onConfirm={() => {}}
          onCancel={() => {}}
        />,
        { layout: layoutId }
      );

      const readoutWell = Array.from(baseElement.querySelectorAll("div")).find(
        (el) => el.style.borderLeft && el.style.borderLeft.includes("4px solid")
      );
      expect(readoutWell).toBeTruthy();
      expect(
        readoutWell.style.borderRadius,
        `${layoutId} BlockKeypad readout well`
      ).toBe(expectedInnerRadius);

      const modalShell = readoutWell.parentElement;
      expect(modalShell).toBeTruthy();
      if (isLcars) {
        expect(modalShell.style.borderLeft).toContain("6px solid");
      } else {
        expect(modalShell.style.borderLeft).not.toContain("6px solid");
      }

      const presetBtn = getByText("+100").closest("button");
      expect(
        presetBtn.style.borderRadius,
        `${layoutId} BlockKeypad preset button`
      ).toBe(expectedInnerRadius);

      const digitBtn = getByRole("button", { name: "7" });
      expect(
        digitBtn.style.borderRadius,
        `${layoutId} BlockKeypad digit button`
      ).toBe(expectedInnerRadius);

      const cancelBtn = getByRole("button", { name: "CANCEL" });
      const confirmBtn = getByRole("button", { name: "CONFIRM" });
      if (isLcars) {
        expect(confirmBtn.style.borderRadius).toBe("0 22px 22px 0");
      } else if (isStargate) {
        expect(confirmBtn.style.borderRadius).toBe("0px");
      } else {
        expect(confirmBtn.style.borderRadius).toBe(V.rs);
      }

      if (isStargate) {
        expect(modalShell.style.clipPath).toContain("polygon(");
        expect(readoutWell.style.clipPath).toContain("polygon(");
        expect(presetBtn.style.clipPath).toContain("polygon(");
        expect(digitBtn.style.clipPath).toContain("polygon(");
        expect(cancelBtn.style.clipPath).toContain("polygon(");
        expect(confirmBtn.style.clipPath).toContain("polygon(");
      } else {
        expect(modalShell.style.clipPath).toBe("");
        expect(confirmBtn.style.clipPath).toBe("");
      }

      unmount();
    }
  });

  it("TileNav renders 0px in metro and XmbNav renders 8px tiles/badges in psp_xmb", () => {
    const cases = [
      {
        layout: "metro",
        Component: TileNav,
        tileRadius: "0px",
        badgeRadius: "0px",
        dotRadius: "0px",
        findDot: (container) =>
          Array.from(container.querySelectorAll("span")).find(
            (el) => el.style.width === "6px" && el.style.height === "6px"
          ),
      },
      {
        layout: "psp_xmb",
        Component: XmbNav,
        tileRadius: "8px",
        badgeRadius: "8px",
        dotRadius: "4px",
        findDot: (container) =>
          container.querySelector('[data-testid="psp-xmb-dot-axis"] span'),
      },
    ];

    for (const c of cases) {
      const NavComponent = c.Component;
      const { container, unmount } = renderWithAppTheme(<NavComponent />, {
        layout: c.layout,
        screen: "3D View",
        device: "and",
      });
      const buttons = container.querySelectorAll("nav button");
      expect(buttons.length).toBeGreaterThan(0);
      for (const btn of buttons) {
        expect(btn.style.borderRadius, `${c.layout} nav button`).toBe(
          c.tileRadius
        );
      }
      const badge = Array.from(container.querySelectorAll("span")).find(
        (el) => el.style.minWidth === "16px" && el.style.height === "16px"
      );
      expect(badge).toBeTruthy();
      expect(badge.style.borderRadius, `${c.layout} nav badge`).toBe(
        c.badgeRadius
      );

      const activeDot = c.findDot(container);
      expect(activeDot).toBeTruthy();
      expect(activeDot.style.borderRadius, `${c.layout} nav dot`).toBe(
        c.dotRadius
      );
      unmount();
    }
  });

  it("PivotHeader action buttons render 8px in psp_xmb and 0px in metro", () => {
    for (const [layoutId, expectedRadius] of [
      ["metro", "0px"],
      ["psp_xmb", "8px"],
    ]) {
      const { getByTestId, getByRole, unmount } = renderWithAppTheme(
        <PivotHeader
          subScreenBack={{
            onBack: () => {},
            label: "Back to More",
            returnTab: "3D View",
            onReturnTab: () => {},
          }}
        />,
        { layout: layoutId, screen: "Map", device: "and" }
      );
      expect(
        getByTestId("more_back_button").style.borderRadius,
        `${layoutId} PivotHeader back button`
      ).toBe(expectedRadius);
      expect(
        getByTestId("more_return_tab_chip").style.borderRadius,
        `${layoutId} PivotHeader return chip`
      ).toBe(expectedRadius);
      expect(
        getByRole("button", { name: "Open Theme Studio" }).style.borderRadius,
        `${layoutId} PivotHeader Theme Studio button`
      ).toBe(expectedRadius);
      unmount();
    }
  });

  it("enforces zero hardcoded 2px-12px radii across all nine target components and zero hardcoded 0px in TileNav/PivotHeader", () => {
    const componentsDir = path.resolve(import.meta.dirname, "../components");
    const targetFiles = [
      "FormSwitch.jsx",
      "SegmentedTabs.jsx",
      "BottomTabs.jsx",
      "ChipRow.jsx",
      "StateBlock.jsx",
      "ElevationBadge.jsx",
      "BlockKeypad.jsx",
      "TileNav.jsx",
      "PivotHeader.jsx",
    ];
    const hardcodedSmallRadius =
      /borderRadius\s*:\s*["']\s*(?:[2-9]|1[0-2])px\s*["']/g;
    for (const file of targetFiles) {
      const src = fs.readFileSync(path.join(componentsDir, file), "utf8");
      const matches = src.match(hardcodedSmallRadius) || [];
      expect(
        matches,
        `${file} should not hardcode 2px-12px borderRadius`
      ).toEqual([]);
    }

    const hardcodedZero = /borderRadius\s*:\s*["']\s*0px\s*["']/g;
    for (const file of ["TileNav.jsx", "PivotHeader.jsx"]) {
      const src = fs.readFileSync(path.join(componentsDir, file), "utf8");
      const matches = src.match(hardcodedZero) || [];
      expect(matches, `${file} should not hardcode 0px borderRadius`).toEqual(
        []
      );
    }
  });
});
