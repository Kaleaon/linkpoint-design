import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import * as kthemeReact from "@ktheme/react";
import { flushCssVariables, KthemeProvider } from "@ktheme/react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import ThemeStudio from "../components/ThemeStudio.jsx";
import { computeThemeTokens } from "../theme/computeTheme.js";
import { PALETTES } from "../theme/palettes.js";
import { LAYOUTS } from "../theme/layouts.js";
import {
  THEME_STORAGE_KEY,
  encodeSharedTheme,
  themeFromPalette,
} from "../theme/customTheme.js";

function readRootVar(name) {
  return document.documentElement.style.getPropertyValue(name).trim();
}

function ThemeDriver({ onReady }) {
  const { state, actions } = useApp();
  onReady({ state, actions });
  return null;
}

describe("ThemeProvider :root CSS variable synchronization", () => {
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

  it("writes the full --ktheme-* and --md-sys-color-* variable set to :root on initial mount", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <div />
        </ThemeProvider>
      </AppProvider>
    );

    const expected = computeThemeTokens({
      layout: "terminal",
      palette: "ink",
      customTheme: null,
      dense: false,
    });

    expect(readRootVar("--ktheme-bg")).toBe(expected.V.bg);
    expect(readRootVar("--ktheme-surf")).toBe(expected.V.surf);
    expect(readRootVar("--ktheme-surf2")).toBe(expected.V.surf2);
    expect(readRootVar("--ktheme-ink")).toBe(expected.V.ink);
    expect(readRootVar("--ktheme-ink2")).toBe(expected.V.ink2);
    expect(readRootVar("--ktheme-pri")).toBe(expected.V.pri);
    expect(readRootVar("--ktheme-onpri")).toBe(expected.V.onpri);
    expect(readRootVar("--ktheme-priC")).toBe(expected.V.priC);
    expect(readRootVar("--ktheme-onpriC")).toBe(expected.V.onpriC);
    expect(readRootVar("--ktheme-outv")).toBe(expected.V.outv);
    expect(readRootVar("--ktheme-ok")).toBe(expected.V.ok);
    expect(readRootVar("--ktheme-warn")).toBe(expected.V.warn);
    expect(readRootVar("--ktheme-err")).toBe(expected.V.err);
    expect(readRootVar("--ktheme-onerr")).toBe(expected.V.onerr);
    expect(readRootVar("--ktheme-rs")).toBe(expected.V.rs);
    expect(readRootVar("--ktheme-rp")).toBe(expected.V.rp);
    expect(readRootVar("--ktheme-font")).toBe(expected.t.font);
    expect(readRootVar("--ktheme-font-family")).toBe(expected.t.font);
    expect(readRootVar("--ktheme-display-font")).toBe(expected.t.dfont);
    expect(readRootVar("--ktheme-mono-font")).toBe(expected.t.mfont);
    expect(readRootVar("--ktheme-sky1")).toBe(expected.V.sky1);
    expect(readRootVar("--ktheme-sky2")).toBe(expected.V.sky2);
    expect(readRootVar("--ktheme-gnd1")).toBe(expected.V.gnd);
    expect(readRootVar("--ktheme-gnd2")).toBe(expected.V.gnd2);
    expect(readRootVar("--md-sys-color-surface")).toBe(expected.V.surf);
    expect(readRootVar("--md-sys-color-surface-variant")).toBe(
      expected.V.surf2
    );
    expect(readRootVar("--md-sys-color-background")).toBe(expected.V.bg);
    expect(document.documentElement.getAttribute("data-layout")).toBe(
      "terminal"
    );
  });

  it("synchronizes :root CSS variables across all 64 palettes without Navy Gold bleed", () => {
    let ctx;
    render(
      <AppProvider>
        <ThemeProvider>
          <ThemeDriver onReady={(v) => (ctx = v)} />
        </ThemeProvider>
      </AppProvider>
    );

    const paletteKeys = Object.keys(PALETTES);
    expect(paletteKeys.length).toBe(64);

    for (const key of paletteKeys) {
      act(() => {
        ctx.actions.setPalette(key);
      });
      flushCssVariables();

      const expected = computeThemeTokens({
        layout: ctx.state.layout,
        palette: key,
        customTheme: null,
        dense: ctx.state.dense,
      });

      expect(readRootVar("--ktheme-bg")).toBe(expected.V.bg);
      expect(readRootVar("--ktheme-surf")).toBe(expected.V.surf);
      expect(readRootVar("--ktheme-surf2")).toBe(expected.V.surf2);
      expect(readRootVar("--ktheme-pri")).toBe(expected.V.pri);
      expect(readRootVar("--ktheme-ink")).toBe(expected.V.ink);
      expect(readRootVar("--ktheme-sky1")).toBe(expected.V.sky1);
      expect(readRootVar("--ktheme-sky2")).toBe(expected.V.sky2);
      expect(readRootVar("--ktheme-gnd1")).toBe(expected.V.gnd);
      expect(readRootVar("--ktheme-gnd2")).toBe(expected.V.gnd2);
      expect(readRootVar("--md-sys-color-surface")).toBe(expected.V.surf);
      expect(readRootVar("--md-sys-color-surface-variant")).toBe(
        expected.V.surf2
      );
      expect(readRootVar("--md-sys-color-background")).toBe(expected.V.bg);
    }

    // Explicitly verify a light Daylight palette has zero Navy Gold values
    act(() => {
      ctx.actions.setPalette("paper");
    });
    flushCssVariables();
    expect(readRootVar("--ktheme-bg")).toBe(PALETTES.paper.c.bg);
    expect(readRootVar("--ktheme-bg")).not.toBe("#0A1630");
    expect(readRootVar("--ktheme-surf")).not.toBe("#1A2645");
    expect(readRootVar("--ktheme-pri")).not.toBe("#D4AF37");
  });

  it("syncs custom color edits and preserves contrast-adjusted text roles from ensureTextContrast", () => {
    let ctx;
    render(
      <AppProvider>
        <ThemeProvider>
          <ThemeDriver onReady={(v) => (ctx = v)} />
        </ThemeProvider>
      </AppProvider>
    );

    act(() => {
      ctx.actions.setThemeColor("bg", "#FFFFFF");
      ctx.actions.setThemeColor("ink", "#FAFAFA");
      ctx.actions.setThemeColor("pri", "#1E40AF");
    });
    flushCssVariables();

    expect(readRootVar("--ktheme-bg")).toBe("#FFFFFF");
    expect(readRootVar("--md-sys-color-background")).toBe("#FFFFFF");
    expect(readRootVar("--ktheme-pri")).toBe("#1E40AF");
    // #FAFAFA on #FFFFFF fails 4.5:1 contrast, so ensureTextContrast adjusts V.ink to #000000
    expect(readRootVar("--ktheme-ink")).toBe("#000000");
  });

  it("loads a shared ?theme= URL parameter and writes its variables on initial mount", () => {
    const shared = themeFromPalette(PALETTES.aero);
    shared.active = true;
    shared.name = "Shared Daylight";
    shared.colors.bg = "#F4FAFF";
    shared.colors.pri = "#0077CC";
    window.history.replaceState(
      {},
      "",
      `/?theme=${encodeURIComponent(encodeSharedTheme(shared))}`
    );

    render(
      <AppProvider>
        <ThemeProvider>
          <div />
        </ThemeProvider>
      </AppProvider>
    );

    expect(readRootVar("--ktheme-bg")).toBe("#F4FAFF");
    expect(readRootVar("--ktheme-pri")).toBe("#0077CC");
    expect(readRootVar("--md-sys-color-background")).toBe("#F4FAFF");
  });

  it("loads a saved custom theme from localStorage and writes its variables on initial mount", () => {
    const saved = themeFromPalette(PALETTES.paper);
    saved.active = true;
    saved.name = "Saved Paper";
    saved.colors.surf = "#FDFCF8";
    saved.colors.pri = "#2B59C3";
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(saved));

    render(
      <AppProvider>
        <ThemeProvider>
          <div />
        </ThemeProvider>
      </AppProvider>
    );

    expect(readRootVar("--ktheme-surf")).toBe("#FDFCF8");
    expect(readRootVar("--md-sys-color-surface")).toBe("#FDFCF8");
    expect(readRootVar("--ktheme-pri")).toBe("#2B59C3");
  });

  it("updates typography, corner radii, and data-layout when switching layouts", () => {
    let ctx;
    render(
      <AppProvider>
        <ThemeProvider>
          <ThemeDriver onReady={(v) => (ctx = v)} />
        </ThemeProvider>
      </AppProvider>
    );

    act(() => {
      ctx.actions.setLayout("swiss");
    });
    flushCssVariables();

    expect(document.documentElement.getAttribute("data-layout")).toBe("swiss");
    expect(readRootVar("--ktheme-font")).toBe(LAYOUTS.swiss.font);
    expect(readRootVar("--ktheme-font-family")).toBe(LAYOUTS.swiss.font);
    expect(readRootVar("--ktheme-display-font")).toBe(LAYOUTS.swiss.dfont);
    expect(readRootVar("--ktheme-mono-font")).toBe(
      '"JetBrains Mono", monospace'
    );
    expect(readRootVar("--ktheme-rs")).toBe(LAYOUTS.swiss.s.rs);
    expect(readRootVar("--ktheme-rp")).toBe(LAYOUTS.swiss.s.rp);

    for (const layoutKey of ["press", "lcars", "brutalist"]) {
      act(() => {
        ctx.actions.setLayout(layoutKey);
      });
      flushCssVariables();

      expect(document.documentElement.getAttribute("data-layout")).toBe(
        layoutKey
      );
      expect(readRootVar("--ktheme-font")).toBe(LAYOUTS[layoutKey].font);
      expect(readRootVar("--ktheme-font-family")).toBe(LAYOUTS[layoutKey].font);
      expect(readRootVar("--ktheme-display-font")).toBe(
        LAYOUTS[layoutKey].dfont
      );
      expect(readRootVar("--ktheme-mono-font")).toBe(
        LAYOUTS[layoutKey].mfont || '"JetBrains Mono", monospace'
      );
      expect(readRootVar("--ktheme-font-family")).not.toBe(
        readRootVar("--ktheme-display-font")
      );
    }

    for (const monoLayoutKey of ["pipboy", "brutalist", "terminal", "winamp"]) {
      act(() => {
        ctx.actions.setLayout(monoLayoutKey);
      });
      flushCssVariables();

      expect(readRootVar("--ktheme-mono-font")).toBe(
        LAYOUTS[monoLayoutKey].mfont
      );
    }
  });

  it("does not re-run CSS variable synchronization on screen or device runtime changes", () => {
    const batchSpy = vi.spyOn(kthemeReact, "batchSetCssVariables");
    let ctx;
    render(
      <AppProvider>
        <ThemeProvider>
          <ThemeDriver onReady={(v) => (ctx = v)} />
        </ThemeProvider>
      </AppProvider>
    );

    const callsAfterMount = batchSpy.mock.calls.length;
    expect(callsAfterMount).toBeGreaterThanOrEqual(1);

    act(() => {
      ctx.actions.setScreen("Map");
      ctx.actions.setDevice("desk");
    });

    expect(batchSpy.mock.calls.length).toBe(callsAfterMount);
  });

  it("renders the unified AppContext-backed ThemeStudio for uncontrolled callers even if KthemeProvider is present", () => {
    const { getByRole, getByLabelText } = render(
      <AppProvider>
        <KthemeProvider themeId="navy-gold">
          <ThemeProvider>
            <ThemeStudio />
          </ThemeProvider>
        </KthemeProvider>
      </AppProvider>
    );

    const trigger = getByRole("button", { name: /theme studio/i });
    fireEvent.click(trigger);

    const primaryInput = getByLabelText("Primary color");
    act(() => {
      fireEvent.change(primaryInput, { target: { value: "#33AA77" } });
    });
    flushCssVariables();

    expect(readRootVar("--ktheme-pri")).toBe("#33aa77");
  });
});
