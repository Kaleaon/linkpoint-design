import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen } from "@testing-library/react";
import { LAYOUTS } from "../theme/layouts.js";
import { LAYOUTS as SHARED_LAYOUTS } from "../../../shared/layouts.js";
import { computeThemeTokens } from "../theme/computeTheme.js";
import { PALETTES } from "../theme/palettes.js";
import { actionButtonStyle, segLooks } from "../theme/look.js";
import { ratio } from "../theme/color.js";
import Header from "../components/Header.jsx";
import { AppContext } from "../context/AppContext.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.resolve(__dirname, "../../..");

const REMAINING_LAYOUTS = [
  "frutiger_aero",
  "art_deco",
  "terminal",
  "modern_glass",
  "material3",
  "cyberpunk",
  "press",
  "swiss",
  "brutalist",
  "skeuomorph",
  "polished",
  "orbital",
  "compact",
  "stargate",
  "winamp",
  "psp_xmb",
  "mac_aqua",
];

const EXCLUDED_JSON_FILES = new Set([
  "lcars.json",
  "lcars-tng.json",
  "metro-cyan.json",
  "metro-zune.json",
  "windows-phone-metro.json",
  "pipboy.json",
  "pipboy-amber.json",
  "retro-os.json",
  "icon-registry.v1.json",
  "skin-contracts.v1.json",
  "skin-contracts.v2.json",
  "declutter-contracts.v1.json",
  "motion-contracts.v1.json",
  "guardrail-contracts.v1.json",
  "form-factor-tokens.v1.json",
  "wearable-component-states.v1.json",
  "wearable-ergonomics.v1.json",
  "wear-companion-tokens.v1.json",
  "screen-catalog.json",
  "android-overlay-allowlist.json",
  "navigation-taxonomy.v1.json",
]);

const EXCLUDED_PALETTE_KEYS = new Set([
  "lcars",
  "lcars_tng",
  "lcars_blue",
  "metro",
  "metro_cyan",
  "metro_zune",
  "metro_magenta",
  "pipboy",
  "pipboy_amber",
  "retro_os",
]);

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
  "scrim",
  "inverseSurface",
  "inverseOnSurface",
  "inversePrimary",
];

describe("Remaining Layout Variations & Cross-Cutting Standards Audit", () => {
  it("keeps 3-way structural parity across layout-variations.json, React layouts.js, and shared docs/shared/layouts.js", () => {
    const lv = JSON.parse(
      fs.readFileSync(path.join(DOCS_DIR, "layout-variations.json"), "utf8")
    );

    for (const id of REMAINING_LAYOUTS) {
      const jsonDef = lv.layouts.find((item) => item.id === id);
      const reactDef = LAYOUTS[id];
      const sharedDef = SHARED_LAYOUTS[id];

      expect(jsonDef, `Missing ${id} in layout-variations.json`).toBeDefined();
      expect(reactDef, `Missing ${id} in React LAYOUTS`).toBeDefined();
      expect(sharedDef, `Missing ${id} in shared LAYOUTS`).toBeDefined();

      expect(jsonDef.name).toBe(reactDef.name);
      expect(jsonDef.navModel).toBe(reactDef.nav);
      expect(jsonDef.cardLook).toBe(reactDef.look.card);
      expect(jsonDef.headLook).toBe(reactDef.look.head);
      expect(jsonDef.segLook).toBe(reactDef.look.seg);
      expect(sharedDef.s).toEqual(reactDef.s);
      expect(sharedDef.look).toEqual(reactDef.look);
      expect(sharedDef.note).toBe(reactDef.note);
      expect(sharedDef.id).toBe(id);

      if (id === "stargate") {
        expect(sharedDef.desktopAdaptation).toEqual(jsonDef.desktopAdaptation);
        expect(reactDef.desktopAdaptation).toEqual(jsonDef.desktopAdaptation);
        const tokens = computeThemeTokens({
          layout: "stargate",
          palette: "stargate_sg1",
          device: "desk",
          dense: false,
        });
        expect(tokens.desktopAdaptation?.menuBar?.height).toBe(
          jsonDef.desktopAdaptation.menuBar.height
        );
        expect(tokens.desktopAdaptation?.menuBar?.letterSpacing).toBe(
          jsonDef.desktopAdaptation.menuBar.letterSpacing
        );
        expect(tokens.desktopAdaptation?.menuBar?.textTransform).toBe(
          jsonDef.desktopAdaptation.menuBar.textTransform
        );
        expect(tokens.V.desktopMenuBarHeight).toBe(
          `${jsonDef.desktopAdaptation.menuBar.height}px`
        );
      }
    }
  });

  it("enforces complete 28-role colorScheme coverage and WCAG 2.2 contrast on layout-variations.json and all non-excluded palette JSONs", () => {
    const files = fs
      .readdirSync(DOCS_DIR)
      .filter(
        (f) =>
          f.endsWith(".json") &&
          !f.includes("schema") &&
          !EXCLUDED_JSON_FILES.has(f)
      );

    expect(files).toContain("layout-variations.json");

    for (const file of files) {
      const data = JSON.parse(
        fs.readFileSync(path.join(DOCS_DIR, file), "utf8")
      );
      const cs = data.colorScheme;
      expect(cs, `${file} missing colorScheme`).toBeDefined();

      for (const role of REQUIRED_28_ROLES) {
        expect(cs[role], `${file} missing role ${role}`).toMatch(
          /^#[0-9A-Fa-f]{6}$/
        );
      }

      // Text pairs >= 4.5:1
      const textPairs = [
        ["onBackground/background", cs.onBackground, cs.background],
        ["onSurface/surface", cs.onSurface, cs.surface],
        ["onSurfaceVariant/surface", cs.onSurfaceVariant, cs.surface],
        [
          "onSurfaceVariant/surfaceVariant",
          cs.onSurfaceVariant,
          cs.surfaceVariant,
        ],
        ["onPrimary/primary", cs.onPrimary, cs.primary],
        [
          "onPrimaryContainer/primaryContainer",
          cs.onPrimaryContainer,
          cs.primaryContainer,
        ],
        ["onSecondary/secondary", cs.onSecondary, cs.secondary],
        [
          "onSecondaryContainer/secondaryContainer",
          cs.onSecondaryContainer,
          cs.secondaryContainer,
        ],
        ["onTertiary/tertiary", cs.onTertiary, cs.tertiary],
        [
          "onTertiaryContainer/tertiaryContainer",
          cs.onTertiaryContainer,
          cs.tertiaryContainer,
        ],
        ["onError/error", cs.onError, cs.error],
        [
          "onErrorContainer/errorContainer",
          cs.onErrorContainer,
          cs.errorContainer,
        ],
        [
          "inverseOnSurface/inverseSurface",
          cs.inverseOnSurface,
          cs.inverseSurface,
        ],
      ];

      for (const [label, fg, bg] of textPairs) {
        expect(
          ratio(fg, bg),
          `${file} ${label} (${fg} on ${bg}) below 4.5:1`
        ).toBeGreaterThanOrEqual(4.5);
      }

      // UI chrome / non-text pairs >= 3.0:1
      const chromePairs = [
        ["primary/background", cs.primary, cs.background],
        ["primary/surface", cs.primary, cs.surface],
        ["error/surface", cs.error, cs.surface],
        ["outline/surface", cs.outline, cs.surface],
        ["outline/surfaceVariant", cs.outline, cs.surfaceVariant],
        ["inversePrimary/inverseSurface", cs.inversePrimary, cs.inverseSurface],
      ];

      for (const [label, fg, bg] of chromePairs) {
        expect(
          ratio(fg, bg),
          `${file} ${label} (${fg} on ${bg}) below 3.0:1`
        ).toBeGreaterThanOrEqual(3.0);
      }
    }
  });

  it("enforces status hue contrast (>= 4.5:1) across all non-excluded React PALETTES", () => {
    for (const [key, pal] of Object.entries(PALETTES)) {
      if (EXCLUDED_PALETTE_KEYS.has(key)) continue;
      const c = pal.c;
      for (const tok of ["ok", "err", "warn", "info"]) {
        expect(
          ratio(c[tok], c.bg),
          `Palette ${key} ${tok}/bg below 4.5:1`
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          ratio(c[tok], c.surf),
          `Palette ${key} ${tok}/surf below 4.5:1`
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("preserves 1px borders on sharp non-flat action buttons and enforces 44px minHeight on fill/text segmented tabs", () => {
    const V = {
      rs: "0px",
      outv: "#365047",
      ink: "#D7F5E6",
      ink2: "#A7C8BC",
      pri: "#6CFF9A",
      onpri: "#03240F",
      err: "#D37283",
      surf: "#101A1C",
      surf2: "#1B2A2D",
    };

    const brutalistBtn = actionButtonStyle(V, "Arial", {}, "box");
    expect(brutalistBtn.borderWidth).toBe("1px");
    expect(brutalistBtn.borderStyle).toBe("solid");

    const cyberpunkBtn = actionButtonStyle(V, "monospace", {}, "chamfer");
    expect(cyberpunkBtn.borderWidth).toBe("1px");
    expect(cyberpunkBtn.borderStyle).toBe("solid");

    const metroBtn = actionButtonStyle(V, "Segoe UI", {}, "flat");
    expect(metroBtn.borderWidth).toBe(0);
    expect(metroBtn.borderStyle).toBe("none");

    const segs = segLooks(V, "monospace");
    expect(segs.fill.minHeight).toBe("44px");
    expect(segs.text.minHeight).toBe("44px");
  });

  it("renders accessible 44x44px button targets in SweepHead (Cyberpunk), RuleHead (Art Deco), and EditorialHead (Press)", () => {
    const mockState = {
      layout: "cyberpunk",
      palette: "ink",
      lindenBalance: 4250,
      exchangeRate: 248.5,
      cacheCleared: {},
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
    };
    const mockActions = { openSearch: vi.fn(), notify: vi.fn() };
    const baseV = {
      pri: "#6CFF9A",
      sec: "#536373",
      sec2: "#8AD0B0",
      ink: "#D7F5E6",
      ink2: "#A7C8BC",
      outv: "#365047",
      surf: "#101A1C",
      surf2: "#1B2A2D",
      bg: "#0A1112",
      ok: "#6CFF9A",
      onok: "#1F1F1F",
      rs: "0px",
      tls: "0.2em",
    };

    for (const headLook of ["sweep", "rule", "editorial"]) {
      const { unmount } = render(
        <AppContext.Provider value={{ state: mockState, actions: mockActions }}>
          <ThemeContext.Provider
            value={{
              V: baseV,
              t: { font: "monospace", dfont: "monospace" },
              headLook,
              condPack: null,
              scr: "Friends",
              isConsole: false,
            }}
          >
            <Header />
          </ThemeContext.Provider>
        </AppContext.Provider>
      );

      const addBtn = screen.getByRole("button", { name: "ADD FRIEND" });
      expect(addBtn.tagName).toBe("BUTTON");
      expect(addBtn.style.width).toBe("44px");
      expect(addBtn.style.height).toBe("44px");
      unmount();
    }
  });

  it("enforces global prefers-reduced-motion and focus-visible rules in canonical React CSS served by docs/index.html", () => {
    const reactCss = fs.readFileSync(
      path.resolve(__dirname, "../index.css"),
      "utf8"
    );
    const hostedHtml = fs.readFileSync(
      path.join(DOCS_DIR, "index.html"),
      "utf8"
    );

    expect(reactCss).toContain("@media (prefers-reduced-motion: reduce)");
    expect(reactCss).toContain("animation: none !important;");
    expect(reactCss).toContain("transition: none !important;");
    expect(reactCss).toContain('[role="tab"]:focus-visible');
    expect(reactCss).toContain('[role="tabpanel"]:focus-visible');
    expect(reactCss).toContain('[role="region"]:focus-visible');

    expect(hostedHtml).not.toMatch(/<x-dc[\s>]/i);
    expect(hostedHtml).toContain("./app/assets/index.css");
  });
});
