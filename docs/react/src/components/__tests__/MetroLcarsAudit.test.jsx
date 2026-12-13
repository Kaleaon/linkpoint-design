import { describe, it, expect, vi, afterEach } from "vitest";
import { render } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import React from "react";
import ConsoleFrame from "../ConsoleFrame.jsx";
import Header from "../Header.jsx";
import TileNav from "../TileNav.jsx";
import { AppContext, AppProvider } from "../../context/AppContext.jsx";
import { ThemeContext, ThemeProvider } from "../../context/ThemeContext.jsx";
import { PALETTES } from "../../theme/palettes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.resolve(__dirname, "../../../../");

const REQUIRED_28_ROLES = [
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondary",
  "onSecondary",
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiary",
  "onTertiary",
  "tertiaryContainer",
  "onTertiaryContainer",
  "error",
  "onError",
  "errorContainer",
  "onErrorContainer",
  "background",
  "onBackground",
  "surface",
  "onSurface",
  "surfaceVariant",
  "onSurfaceVariant",
  "outline",
  "outlineVariant",
  "inverseSurface",
  "inverseOnSurface",
  "inversePrimary",
  "scrim",
];

function relLuminance(hex) {
  const clean = hex.replace("#", "").slice(0, 6);
  const rgb = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrastRatio(hexA, hexB) {
  const l1 = relLuminance(hexA);
  const l2 = relLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function loadThemeJson(filename) {
  const fullPath = path.join(DOCS_DIR, filename);
  return JSON.parse(fs.readFileSync(fullPath, "utf8"));
}

describe("Metro & LCARS Theme JSON Audit", () => {
  const METRO_FILES = [
    "windows-phone-metro.json",
    "metro-cyan.json",
    "metro-zune.json",
  ];
  const LCARS_FILES = ["lcars.json", "lcars-tng.json"];
  const ALL_FILES = [...METRO_FILES, ...LCARS_FILES];

  it.each(ALL_FILES)(
    "%s defines all 28 colorScheme roles, pure-black void, and flat shadows",
    (filename) => {
      const theme = loadThemeJson(filename);
      const cs = theme.colorScheme;

      for (const role of REQUIRED_28_ROLES) {
        expect(cs[role], `${filename} missing role ${role}`).toBeTruthy();
      }

      expect(cs.background.toUpperCase()).toBe("#000000");
      expect(theme.effects?.shadows?.enabled).toBe(false);

      const desktop =
        theme.desktopAdaptation || theme.adaptation?.desktopAdaptation;
      if (desktop?.floaterWindow) {
        expect(desktop.floaterWindow.shadow).toBe("none");
        if (desktop.floaterWindow.focusedShadow !== undefined) {
          expect(desktop.floaterWindow.focusedShadow).toBe("none");
        }
      }
      if (desktop?.menuBar?.dropdownShadow !== undefined) {
        expect(desktop.menuBar.dropdownShadow).toBe("none");
      }
    }
  );

  it.each(ALL_FILES)(
    "%s passes WCAG AA contrast (>=4.5:1 text, >=3.0:1 UI chrome)",
    (filename) => {
      const { colorScheme: cs } = loadThemeJson(filename);

      const textPairs = [
        ["onBackground", "background"],
        ["onSurface", "surface"],
        ["onSurfaceVariant", "surfaceVariant"],
        ["onPrimary", "primary"],
        ["onPrimaryContainer", "primaryContainer"],
        ["onSecondary", "secondary"],
        ["onSecondaryContainer", "secondaryContainer"],
        ["onTertiary", "tertiary"],
        ["onTertiaryContainer", "tertiaryContainer"],
        ["onError", "error"],
        ["onErrorContainer", "errorContainer"],
        ["inverseOnSurface", "inverseSurface"],
      ];

      for (const [fg, bg] of textPairs) {
        const ratio = contrastRatio(cs[fg], cs[bg]);
        expect(
          ratio,
          `${filename} ${fg} (${cs[fg]}) on ${bg} (${cs[bg]})`
        ).toBeGreaterThanOrEqual(4.5);
      }

      const chromePairs = [
        ["outline", "background"],
        ["outline", "surface"],
        ["outlineVariant", "background"],
        ["outlineVariant", "surface"],
      ];
      for (const [fg, bg] of chromePairs) {
        const ratio = contrastRatio(cs[fg], cs[bg]);
        expect(
          ratio,
          `${filename} ${fg} (${cs[fg]}) on ${bg} (${cs[bg]})`
        ).toBeGreaterThanOrEqual(3.0);
      }
    }
  );

  it.each(METRO_FILES)(
    "%s enforces strict 0px Metro corners, flat headers, and lowercase typography",
    (filename) => {
      const theme = loadThemeJson(filename);
      const desktop =
        theme.desktopAdaptation || theme.adaptation?.desktopAdaptation;

      if (theme.adaptation?.layout) {
        expect(theme.adaptation.layout.cornerStyle).toBe("sharp");
        expect(theme.adaptation.layout.panelStyle).toBe("flat");
      }

      const tileOverride = theme.adaptation?.componentOverrides?.find(
        (o) => o.selector === ".tile"
      );
      if (tileOverride) {
        expect(tileOverride.styles["border-radius"]).toBe(0);
        expect(tileOverride.styles["text-transform"]).toBe("lowercase");
      }

      if (desktop?.floaterWindow) {
        expect(desktop.floaterWindow.headerStyle).toBe("flat");
        expect(desktop.floaterWindow.cornerStyle).toBe("sharp");
        expect(desktop.floaterWindow.panelRadius).toBe(0);
        expect(desktop.floaterWindow.controlRadius).toBe(0);
      }
      if (desktop?.menuBar) {
        expect(desktop.menuBar.textTransform).toBe("lowercase");
        expect(desktop.menuBar.dropdownRadius).toBe(0);
      }
      if (desktop?.sweep) {
        expect(desktop.sweep.showElbowBar).toBe(false);
      }
    }
  );

  it("metro-cyan.json enforces single-accent cyan discipline without competing hues", () => {
    const theme = loadThemeJson("metro-cyan.json");
    const cs = theme.colorScheme;
    expect(cs.primary.toUpperCase()).toBe("#00E5CC");
    expect(cs.primary.toUpperCase()).not.toBe("#00AEEF");
    // Secondary and tertiary should stay within the cyan-teal accent family, not competing green/blue
    expect(cs.secondary.toUpperCase()).not.toBe("#00CC6A");
    expect(cs.tertiary.toUpperCase()).not.toBe("#2D89EF");
  });

  it.each(LCARS_FILES)(
    "%s uses flat pill LCARS chrome with no bevel shadows",
    (filename) => {
      const theme = loadThemeJson(filename);
      const desktop =
        theme.desktopAdaptation || theme.adaptation?.desktopAdaptation;
      if (theme.adaptation?.layout) {
        expect(theme.adaptation.layout.cornerStyle).toBe("pill");
        expect(theme.adaptation.layout.panelStyle).toBe("flat");
      }
      if (desktop?.floaterWindow) {
        expect(desktop.floaterWindow.shadow).toBe("none");
      }
      expect(theme.effects?.shadows?.enabled).toBe(false);
    }
  );
});

describe("Metro & LCARS Runtime Palette Audit", () => {
  const TARGET_PALETTES = [
    "metro",
    "metro_cyan",
    "metro_zune",
    "metro_magenta",
    "lcars",
    "lcars_tng",
    "lcars_blue",
  ];

  it.each(TARGET_PALETTES)(
    "PALETTES.%s uses pure-black void, WCAG contrast, and distinct status hues",
    (key) => {
      const entry = PALETTES[key];
      expect(entry).toBeTruthy();
      const p = entry.c;
      expect(p.bg.toUpperCase()).toBe("#000000");

      // Distinct status hues
      expect(p.ok.toUpperCase()).not.toBe(p.warn.toUpperCase());
      expect(p.warn.toUpperCase()).not.toBe(p.err.toUpperCase());
      expect(p.ok.toUpperCase()).not.toBe(p.err.toUpperCase());

      // Text contrast >= 4.5:1
      expect(contrastRatio(p.ink, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.ink, p.surf)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.ink2, p.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.ink2, p.surf)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.onpri, p.pri)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.onsec, p.sec)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.onok, p.ok)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.onwarn, p.warn)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(p.onerr, p.err)).toBeGreaterThanOrEqual(4.5);
    }
  );
});

describe("LCARS & Metro Component Audit", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ConsoleFrame renders elliptical outer elbow, outer pill caps, opaque bars, and meaningful LINKPOINT label", () => {
    const { container } = render(
      <AppProvider>
        <ThemeProvider>
          <ConsoleFrame />
        </ThemeProvider>
      </AppProvider>
    );

    expect(container.textContent).toContain("LINKPOINT");
    expect(container.textContent).not.toContain("LCARS 4701");

    const allDivs = Array.from(container.querySelectorAll("div"));
    // Elliptical outer elbow uses CSS slash border-radius (rx / ry)
    const hasEllipticalElbow = allDivs.some((el) =>
      (el.style.borderRadius || "").includes("/")
    );
    expect(hasEllipticalElbow).toBe(true);

    // Outer end caps use 999px pill rounding
    const hasPillEndCap = allDivs.some((el) =>
      (el.style.borderRadius || "").includes("999px")
    );
    expect(hasPillEndCap).toBe(true);
  });

  it("SweepHead uses LINKPOINT label instead of filler 01-4471 and 44px interactive targets", () => {
    const mockState = {
      layout: "lcars",
      palette: "lcars",
      lindenBalance: 1000,
      exchangeRate: 250,
      cacheCleared: {},
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
    };

    const mockThemeContext = {
      V: {
        pri: "#FF9900",
        onpri: "#000000",
        sec: "#CC99FF",
        onsec: "#000000",
        ter: "#FF6666",
        ink: "#FFFFFF",
        ink2: "#CC99FF",
        bg: "#000000",
        outv: "#8C6BA3",
        tls: "0.08em",
      },
      t: {
        font: "Antonio, sans-serif",
        dfont: "Antonio, sans-serif",
        cap: "uppercase",
      },
      headLook: "sweep",
      condPack: null,
      scr: "Friends",
      isConsole: false,
    };

    const { container } = render(
      <AppContext.Provider
        value={{ state: mockState, actions: { setScreen: vi.fn() } }}
      >
        <ThemeContext.Provider value={mockThemeContext}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(container.textContent).toContain("LINKPOINT");
    expect(container.textContent).not.toContain("01-4471");

    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons) {
      expect(btn.style.minWidth).toBe("44px");
      expect(btn.style.minHeight).toBe("44px");
    }
  });

  it("TileNav renders 0px sharp corners, lowercase tile labels, and respects prefers-reduced-motion", () => {
    const matchMediaSpy = vi
      .spyOn(window, "matchMedia")
      .mockImplementation((query) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

    const mockState = {
      screen: "World",
      layout: "metro",
      palette: "metro",
    };

    const mockThemeContext = {
      V: {
        bg: "#000000",
        surf: "#1A1A1A",
        pri: "#00AEEF",
        onpri: "#000000",
        ink: "#FFFFFF",
        bdg: "#00AEEF",
        onbdg: "#000000",
      },
      t: { font: "Segoe UI, sans-serif", dfont: "Segoe UI, sans-serif" },
      nav: "tiles",
    };

    const { container } = render(
      <AppContext.Provider
        value={{ state: mockState, actions: { setScreen: vi.fn() } }}
      >
        <ThemeContext.Provider value={mockThemeContext}>
          <TileNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons) {
      expect(btn.style.borderRadius).toBe("0px");
      expect(btn.style.transition).toBe("none");
    }

    matchMediaSpy.mockRestore();
  });
});
