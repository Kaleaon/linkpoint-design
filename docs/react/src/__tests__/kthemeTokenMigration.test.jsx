import { describe, it, expect, vi, afterEach } from "vitest";
import { render, act, cleanup, fireEvent } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { flushCssVariables } from "@ktheme/react";
import { AppContext, AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import CrystalLoader from "../components/CrystalLoader.jsx";
import ElevationBadge from "../components/ElevationBadge.jsx";
import { GlobalErrorBoundary } from "../components/StateBlock.jsx";
import Settings from "../screens/Settings.jsx";
import GridConsole from "../screens/GridConsole.jsx";
import Inventory from "../screens/Inventory.jsx";
import {
  computeThemeTokens,
  createTypographyStyle,
} from "../theme/computeTheme.js";
import { PALETTES } from "../theme/palettes.js";
import { ratio } from "../theme/color.js";

const UNPREFIXED_PALETTE_VARS = [
  "--bg",
  "--err",
  "--ink",
  "--ink2",
  "--ok",
  "--onerr",
  "--onwarn",
  "--outv",
  "--pri",
  "--priC",
  "--sec",
  "--sec2",
  "--surf",
  "--surf2",
  "--warn",
];

const LIGHT_PALETTE_KEYS = Object.entries(PALETTES)
  .filter(([, p]) => p.light)
  .map(([k]) => k);

const ALL_PALETTE_KEYS = Object.keys(PALETTES);

function readRootVar(name) {
  return document.documentElement.style.getPropertyValue(name).trim();
}

function collectSourceFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      results.push(...collectSourceFiles(full));
    } else if (
      /\.(js|jsx|ts|tsx|css)$/.test(entry.name) &&
      !/\.test\.(js|jsx|ts|tsx)$/.test(entry.name)
    ) {
      results.push(full);
    }
  }
  return results;
}

function ThrowingChild() {
  throw new Error("Simulated viewer exception");
}

afterEach(() => {
  cleanup();
  flushCssVariables();
  vi.restoreAllMocks();
});

describe("Canonical --ktheme-* token migration & contrast regression suite", () => {
  it("contains zero references to the 15 unprefixed palette CSS custom properties across docs/react/src/", () => {
    const srcRoot = path.resolve(__dirname, "..");
    const files = collectSourceFiles(srcRoot);
    expect(files.length).toBeGreaterThan(20);

    const varRe = /var\(\s*(--[a-zA-Z0-9_-]+)/g;
    const forbidden = new Set(UNPREFIXED_PALETTE_VARS);
    const hits = [];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      let match;
      while ((match = varRe.exec(content)) !== null) {
        if (forbidden.has(match[1])) {
          hits.push(`${path.relative(srcRoot, file)}: ${match[1]}`);
        }
      }
    }

    expect(hits).toEqual([]);
  });

  it("CrystalLoader binds all 13 SVG stops and strokes to canonical --ktheme-* tokens and updates across all palettes and custom themes", () => {
    let actionsRef;
    function Harness() {
      const { actions } = useApp();
      actionsRef = actions;
      return <CrystalLoader />;
    }

    const { container } = render(
      <AppProvider>
        <ThemeProvider>
          <Harness />
        </ThemeProvider>
      </AppProvider>
    );

    const stops = Array.from(container.querySelectorAll("svg stop"));
    const strokedEls = Array.from(container.querySelectorAll("svg [stroke]"));

    expect(stops.length).toBe(7);
    expect(strokedEls.length).toBe(6);

    const stopColors = stops.map((el) => el.getAttribute("stop-color"));
    const strokes = strokedEls.map((el) => el.getAttribute("stroke"));

    expect(stopColors).toEqual([
      "var(--ktheme-pri, #6CFF9A)",
      "var(--ktheme-priC, #123B27)",
      "var(--ktheme-sec2, #8AD0B0)",
      "var(--ktheme-sec, #365047)",
      "var(--ktheme-ink, #ffffff)",
      "var(--ktheme-pri, #6CFF9A)",
      "var(--ktheme-pri, #6CFF9A)",
    ]);
    expect(strokes).toEqual([
      "var(--ktheme-pri, #6CFF9A)",
      "var(--ktheme-outv, #365047)",
      "var(--ktheme-outv, #365047)",
      "var(--ktheme-outv, #365047)",
      "var(--ktheme-outv, #365047)",
      "var(--ktheme-pri, #6CFF9A)",
    ]);

    for (const key of ALL_PALETTE_KEYS) {
      act(() => {
        actionsRef.setPalette(key);
      });
      flushCssVariables();

      const { V } = computeThemeTokens({
        layout: "terminal",
        palette: key,
        dense: false,
      });
      expect(readRootVar("--ktheme-pri")).toBe(V.pri);
      expect(readRootVar("--ktheme-priC")).toBe(V.priC);
      expect(readRootVar("--ktheme-sec2")).toBe(V.sec2);
      expect(readRootVar("--ktheme-sec")).toBe(V.sec);
      expect(readRootVar("--ktheme-ink")).toBe(V.ink);
      expect(readRootVar("--ktheme-outv")).toBe(V.outv);
    }

    // Custom ThemeStudio color override on a light palette propagates into root --ktheme-* tokens
    act(() => {
      actionsRef.setPalette("paper");
      actionsRef.setThemeColor("pri", "#1D4ED8");
      actionsRef.setThemeColor("sec2", "#0F766E");
    });
    flushCssVariables();
    expect(readRootVar("--ktheme-pri")).toBe("#1D4ED8");
    expect(readRootVar("--ktheme-sec2")).toBe("#0F766E");
  });

  it("ElevationBadge uses canonical --ktheme-* tokens and color-mix() fills with no hardcoded colored rgba() literals", () => {
    const { container } = render(
      <div>
        <ElevationBadge zDelta={14} />
        <ElevationBadge zDelta={-9} />
        <ElevationBadge zDelta={0} />
        <ElevationBadge zDelta={5} compact />
      </div>
    );

    const badges = Array.from(container.querySelectorAll("span[title]"));
    expect(badges.length).toBe(4);

    const [up, down, level, compact] = badges;
    expect(up.style.color).toBe("var(--ktheme-sec2, #38bdf8)");
    expect(down.style.color).toBe("var(--ktheme-warn, #fb923c)");
    expect(level.style.color).toBe("var(--ktheme-ink2, #94a3b8)");

    // React renders color-mix() in the style attribute (jsdom may omit unknown CSS functions from .style)
    expect(up.getAttribute("style")).toContain(
      "color-mix(in srgb, var(--ktheme-sec2, #38bdf8) 15%, transparent)"
    );
    expect(up.getAttribute("style")).toContain(
      "color-mix(in srgb, var(--ktheme-sec2, #38bdf8) 35%, transparent)"
    );
    expect(down.getAttribute("style")).toContain(
      "color-mix(in srgb, var(--ktheme-warn, #fb923c) 15%, transparent)"
    );
    expect(down.getAttribute("style")).toContain(
      "color-mix(in srgb, var(--ktheme-warn, #fb923c) 35%, transparent)"
    );
    expect(level.getAttribute("style")).toContain(
      "color-mix(in srgb, var(--ktheme-ink2, #94a3b8) 15%, transparent)"
    );
    expect(level.getAttribute("style")).toContain(
      "color-mix(in srgb, var(--ktheme-ink2, #94a3b8) 25%, transparent)"
    );

    // Compact badge preserves its neutral black drop shadow
    expect(compact.getAttribute("style")).toContain("rgba(0,0,0,0.4)");
  });

  it("GlobalErrorBoundary reads canonical --ktheme-* error and ink2 tokens even without ink2 prop or ThemeProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    // 1. Inside ThemeProvider without passing ink2 prop (as mounted in App.jsx:L14)
    let actionsRef;
    function Harness() {
      const { actions } = useApp();
      actionsRef = actions;
      return (
        <GlobalErrorBoundary>
          <ThrowingChild />
        </GlobalErrorBoundary>
      );
    }

    const { container, getByRole, getByText } = render(
      <AppProvider>
        <ThemeProvider>
          <Harness />
        </ThemeProvider>
      </AppProvider>
    );

    const heading = getByText("SCREEN EXECUTION EXCEPTION");
    const message = getByText("Simulated viewer exception");
    const retryBtn = getByRole("button", { name: "Retry component" });
    const iconBox = container.querySelector('div[style*="62px"]');

    expect(heading.style.color).toBe("var(--ktheme-err, #FF6C6C)");
    expect(message.style.color).toBe("var(--ktheme-ink2, #A7C8BC)");
    expect(retryBtn.style.background).toBe("var(--ktheme-err, #FF6C6C)");
    expect(retryBtn.style.color).toBe("var(--ktheme-onerr, #FFFFFF)");
    expect(iconBox.getAttribute("style")).toContain(
      "var(--ktheme-err, #FF6C6C)"
    );

    act(() => {
      actionsRef.setPalette("paper");
    });
    flushCssVariables();
    const paperTokens = computeThemeTokens({
      layout: "terminal",
      palette: "paper",
      dense: false,
    });
    expect(readRootVar("--ktheme-err")).toBe(paperTokens.V.err);
    expect(readRootVar("--ktheme-onerr")).toBe(paperTokens.V.onerr);
    expect(readRootVar("--ktheme-ink2")).toBe(paperTokens.V.ink2);

    cleanup();

    // 2. Standalone without ThemeProvider (class component guardrail)
    const standalone = render(
      <GlobalErrorBoundary>
        <ThrowingChild />
      </GlobalErrorBoundary>
    );
    expect(standalone.getByText("SCREEN EXECUTION EXCEPTION")).toBeTruthy();
    expect(standalone.getByText("Simulated viewer exception")).toBeTruthy();
  });

  it("meets WCAG 2.2 AA contrast across all light palettes for CrystalLoader, ElevationBadge, and GlobalErrorBoundary tokens", () => {
    expect(LIGHT_PALETTE_KEYS.length).toBeGreaterThanOrEqual(11);

    let actionsRef;
    function Harness() {
      const { actions } = useApp();
      actionsRef = actions;
      return (
        <div>
          <CrystalLoader />
          <ElevationBadge zDelta={10} />
          <ElevationBadge zDelta={-10} />
          <ElevationBadge zDelta={0} />
        </div>
      );
    }

    render(
      <AppProvider>
        <ThemeProvider>
          <Harness />
        </ThemeProvider>
      </AppProvider>
    );

    for (const key of LIGHT_PALETTE_KEYS) {
      act(() => {
        actionsRef.setPalette(key);
      });
      flushCssVariables();

      const bg = readRootVar("--ktheme-bg");
      const surf = readRootVar("--ktheme-surf");
      const surf2 = readRootVar("--ktheme-surf2");
      const pri = readRootVar("--ktheme-pri");
      const ink = readRootVar("--ktheme-ink");
      const ink2 = readRootVar("--ktheme-ink2");
      const sec2 = readRootVar("--ktheme-sec2");
      const warn = readRootVar("--ktheme-warn");
      const err = readRootVar("--ktheme-err");
      const onerr = readRootVar("--ktheme-onerr");

      // CrystalLoader primary/ink/sec2 contrast
      expect(ratio(pri, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(pri, surf)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(ink, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(ink, surf)).toBeGreaterThanOrEqual(4.5);

      // ElevationBadge text & indicator contrast
      expect(ratio(sec2, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(sec2, surf)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(ink2, bg)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(ink2, surf)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(warn, surf)).toBeGreaterThanOrEqual(3.0);
      expect(ratio(warn, surf2)).toBeGreaterThanOrEqual(4.5);

      // GlobalErrorBoundary error heading, message, and retry button contrast
      expect(ratio(err, surf)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(onerr, err)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("scripts/ktheme-style-lint.py passes on migrated React files and rejects undefined CSS vars and colored rgba() fills", () => {
    const repoRoot = path.resolve(__dirname, "../../../..");
    const lintScript = path.join(repoRoot, "scripts", "ktheme-style-lint.py");
    const migratedFiles = [
      "docs/react/src/components/CrystalLoader.jsx",
      "docs/react/src/components/ElevationBadge.jsx",
      "docs/react/src/components/StateBlock.jsx",
      "docs/react/src/components/Skeletons.jsx",
      "docs/react/src/components/VoiceChatBar.jsx",
      "docs/react/src/components/BlockKeypad.jsx",
      "docs/react/src/screens/GridConsole.jsx",
      "docs/react/src/screens/Inventory.jsx",
      "docs/react/src/screens/OfflineGrid.jsx",
      "docs/react/src/screens/Profile.jsx",
      "docs/react/src/screens/Settings.jsx",
      "docs/react/src/screens/Chat.jsx",
      "docs/react/src/screens/Map.jsx",
    ].map((rel) => path.join(repoRoot, rel));

    // Must exit 0 on all migrated files
    expect(() =>
      execFileSync("python3", [lintScript, ...migratedFiles], {
        encoding: "utf8",
      })
    ).not.toThrow();

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ktheme-lint-test-"));
    try {
      // Fixture 1: undefined unprefixed var(--pri)
      const badVarFile = path.join(tmpDir, "BadVar.jsx");
      fs.writeFileSync(
        badVarFile,
        'export const s = { color: "var(--pri, #6CFF9A)" };\n'
      );
      let varError = null;
      try {
        execFileSync("python3", [lintScript, badVarFile], {
          encoding: "utf8",
          stdio: "pipe",
        });
      } catch (err) {
        varError = err;
      }
      expect(varError).not.toBeNull();
      expect(varError.status).not.toBe(0);
      expect(varError.stdout).toContain("--pri");
      expect(varError.stdout).toContain("--ktheme-pri");

      // Fixture 2: hardcoded colored rgba() fill
      const badRgbaFile = path.join(tmpDir, "BadRgba.jsx");
      fs.writeFileSync(
        badRgbaFile,
        'export const s = { background: "rgba(56, 189, 248, 0.15)" };\n'
      );
      let rgbaError = null;
      try {
        execFileSync("python3", [lintScript, badRgbaFile], {
          encoding: "utf8",
          stdio: "pipe",
        });
      } catch (err) {
        rgbaError = err;
      }
      expect(rgbaError).not.toBeNull();
      expect(rgbaError.status).not.toBe(0);
      expect(rgbaError.stdout).toContain("rgba(56, 189, 248, 0.15)");

      // Fixture 3: benign neutral black drop shadow, canonical typography call, and explicit ktheme-ignore opt-out pass
      const goodFile = path.join(tmpDir, "Good.jsx");
      fs.writeFileSync(
        goodFile,
        [
          'export const a = { boxShadow: "0 1px 2px rgba(0,0,0,0.4)" };',
          'export const b = { background: "rgba(56, 189, 248, 0.15)" }; // ktheme-ignore',
          'export const c = { color: "var(--ktheme-sec2, #38bdf8)" };',
          'export const d = createTypographyStyle({ weight: 600, size: "var(--ktheme-font-size-small, 12px)", lineHeight: 1.3 });',
          "export const e = createTypographyStyle();",
        ].join("\n") + "\n"
      );
      expect(() =>
        execFileSync("python3", [lintScript, goodFile], {
          encoding: "utf8",
          stdio: "pipe",
        })
      ).not.toThrow();

      // Fixture 4: undefined --ktheme-font-size-{2xs,xs,sm} tokens must be rejected
      for (const badToken of [
        "--ktheme-font-size-2xs",
        "--ktheme-font-size-xs",
        "--ktheme-font-size-sm",
      ]) {
        const badFontVarFile = path.join(
          tmpDir,
          `Bad_${badToken.replace(/[^a-z0-9]/gi, "_")}.jsx`
        );
        fs.writeFileSync(
          badFontVarFile,
          `export const s = { fontSize: "var(${badToken})" };\n`
        );
        let fontVarError = null;
        try {
          execFileSync("python3", [lintScript, badFontVarFile], {
            encoding: "utf8",
            stdio: "pipe",
          });
        } catch (err) {
          fontVarError = err;
        }
        expect(fontVarError).not.toBeNull();
        expect(fontVarError.status).not.toBe(0);
        expect(fontVarError.stdout).toContain(badToken);
      }

      // Fixture 5: positional and non-object createTypographyStyle(...) calls must be rejected
      const badPositionalFile = path.join(tmpDir, "BadPositional.jsx");
      fs.writeFileSync(
        badPositionalFile,
        [
          'export const a = createTypographyStyle(600, "var(--ktheme-font-size-small, 12px)");',
          "export const b = createTypographyStyle(",
          "  400,",
          '  "var(--ktheme-font-size-micro, 10px)",',
          "  1.5",
          ");",
          "export const c = createTypographyStyle(500);",
        ].join("\n") + "\n"
      );
      let posError = null;
      try {
        execFileSync("python3", [lintScript, badPositionalFile], {
          encoding: "utf8",
          stdio: "pipe",
        });
      } catch (err) {
        posError = err;
      }
      expect(posError).not.toBeNull();
      expect(posError.status).not.toBe(0);
      expect(posError.stdout).toContain("createTypographyStyle");
      expect(posError.stdout).toContain("Found 3 style violation(s)");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("createTypographyStyle throws loudly on positional or non-object arguments and succeeds on options objects", () => {
    expect(() =>
      createTypographyStyle(600, "var(--ktheme-font-size-small)")
    ).toThrow(TypeError);
    expect(() => createTypographyStyle(600)).toThrow(TypeError);
    expect(() => createTypographyStyle("small")).toThrow(TypeError);
    expect(() => createTypographyStyle(null)).toThrow(TypeError);
    expect(() => createTypographyStyle(["600"])).toThrow(TypeError);
    expect(() =>
      createTypographyStyle(
        { size: "var(--ktheme-font-size-small, 12px)" },
        "extra"
      )
    ).toThrow(TypeError);

    expect(createTypographyStyle()).toMatchObject({
      lineHeight: "1",
    });
    expect(
      createTypographyStyle({
        weight: 600,
        size: "var(--ktheme-font-size-small, 12px)",
        lineHeight: 1.3,
      })
    ).toMatchObject({
      fontSize: "var(--ktheme-font-size-small, 12px)",
      fontWeight: "600",
      lineHeight: "1.3",
    });
  });

  it("scales Settings save-error alert, GridConsole log rows, and Inventory grid-view names and versions when Large Type is toggled", () => {
    let actionsRef;

    function SettingsHarness() {
      const { actions } = useApp();
      actionsRef = actions;
      return <Settings />;
    }

    // 1. Settings save-error alert
    const settingsRender = render(
      <AppProvider>
        <ThemeProvider>
          <SettingsHarness />
        </ThemeProvider>
      </AppProvider>
    );
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    fireEvent.click(
      settingsRender.getByRole("button", { name: "Save preferences" })
    );
    setItemSpy.mockRestore();

    const alertEl = settingsRender.getByRole("alert");
    expect(alertEl.style.fontSize).toBe("var(--ktheme-font-size-small, 12px)");
    expect(alertEl.style.fontWeight).toBe("600");
    expect(alertEl.style.lineHeight).toBe("1.3");
    expect(readRootVar("--ktheme-font-size-small")).toBe("12px");

    act(() => {
      actionsRef.toggleSetting("largeType");
    });
    flushCssVariables();
    expect(readRootVar("--ktheme-font-size-small")).toBe("15px");
    expect(alertEl.style.fontSize).toBe("var(--ktheme-font-size-small, 12px)");
    cleanup();
    localStorage.clear();

    // 2. GridConsole log rows
    function ConsoleHarness() {
      const { actions } = useApp();
      actionsRef = actions;
      return <GridConsole />;
    }

    const consoleRender = render(
      <AppProvider>
        <ThemeProvider>
          <ConsoleHarness />
        </ThemeProvider>
      </AppProvider>
    );
    const infoBadges = consoleRender.getAllByText("INFO");
    expect(infoBadges.length).toBeGreaterThan(0);
    const logRow = infoBadges[0].parentElement;
    expect(logRow.style.fontSize).toBe("var(--ktheme-font-size-small, 12px)");
    expect(logRow.style.fontWeight).toBe("400");
    expect(logRow.style.lineHeight).toBe("1.5");
    expect(readRootVar("--ktheme-font-size-small")).toBe("12px");

    act(() => {
      actionsRef.toggleSetting("largeType");
    });
    flushCssVariables();
    expect(readRootVar("--ktheme-font-size-small")).toBe("15px");
    expect(logRow.style.fontSize).toBe("var(--ktheme-font-size-small, 12px)");
    cleanup();
    localStorage.clear();

    // 3. Inventory grid-view item name and version metadata
    function InventoryWithVersionedItem() {
      const baseCtx = useApp();
      actionsRef = baseCtx.actions;
      const customCtx = {
        ...baseCtx,
        state: {
          ...baseCtx.state,
          invItems: [
            {
              name: "Inventory",
              icon: "folder-root",
              depth: 0,
              parent: null,
              ver: "v42",
              tags: [],
              isFolder: true,
            },
            {
              name: "Aurora HUD",
              icon: "box",
              depth: 1,
              parent: "Inventory",
              ver: "v3.2",
              tags: ["recent"],
              isFolder: false,
            },
          ],
        },
      };
      return (
        <AppContext.Provider value={customCtx}>
          <Inventory />
        </AppContext.Provider>
      );
    }

    const invRender = render(
      <AppProvider>
        <ThemeProvider>
          <InventoryWithVersionedItem />
        </ThemeProvider>
      </AppProvider>
    );

    fireEvent.click(
      invRender.getByRole("button", { name: "Switch to grid view" })
    );

    const versionSpan = invRender.getByText("v3.2");
    const nameSpan = invRender.getByText("Aurora HUD");

    expect(versionSpan.style.fontSize).toBe(
      "var(--ktheme-font-size-micro, 10px)"
    );
    expect(versionSpan.style.fontWeight).toBe("400");
    expect(versionSpan.style.lineHeight).toBe("1");

    expect(nameSpan.style.fontSize).toBe("var(--ktheme-font-size-small, 12px)");
    expect(nameSpan.style.fontWeight).toBe("500");
    expect(nameSpan.style.lineHeight).toBe("1.25");

    expect(readRootVar("--ktheme-font-size-micro")).toBe("10px");
    expect(readRootVar("--ktheme-font-size-small")).toBe("12px");

    act(() => {
      actionsRef.toggleSetting("largeType");
    });
    flushCssVariables();
    expect(readRootVar("--ktheme-font-size-micro")).toBe("14px");
    expect(readRootVar("--ktheme-font-size-small")).toBe("15px");
    expect(versionSpan.style.fontSize).toBe(
      "var(--ktheme-font-size-micro, 10px)"
    );
    expect(nameSpan.style.fontSize).toBe("var(--ktheme-font-size-small, 12px)");
  });
});
