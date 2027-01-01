import { describe, it, expect } from "vitest";
import React, { useEffect } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import fs from "fs";
import path from "path";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import DeviceFrame from "../components/DeviceFrame.jsx";
import BottomTabs from "../components/BottomTabs.jsx";
import Header from "../components/Header.jsx";
import FloatersDesktop from "../components/FloatersDesktop.jsx";
import MenuBar from "../components/MenuBar.jsx";
import { LAYOUTS, PRIMARY_LAYOUT_KEYS } from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import { computeThemeTokens } from "../theme/computeTheme.js";
import { ratio } from "../theme/color.js";
import {
  retroBevelRaised,
  retroBevelInset,
  menuDropdownChromeStyle,
} from "../theme/look.js";

const DOCS_DIR = path.resolve(__dirname, "../../..");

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

function darkenHex(hex, alpha) {
  const clean = hex.replace("#", "");
  const ch = [0, 2, 4].map((i) =>
    Math.round(parseInt(clean.slice(i, i + 2), 16) * (1 - alpha))
  );
  return "#" + ch.map((v) => v.toString(16).padStart(2, "0")).join("");
}

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(DOCS_DIR, relPath), "utf-8"));
}

function TestSetup({ layout, palette, device, screen: screenName, children }) {
  const { actions } = useApp();
  const initialized = React.useRef(false);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    if (layout) actions.setLayout(layout);
    if (palette) actions.setPalette(palette);
    if (device) actions.setDevice(device);
    if (screenName) actions.setScreen(screenName);
  }, []);
  return children;
}

describe("Pip-Boy (pipboy, pipboy-amber) and Retro OS (retro-os) Standards", () => {
  describe("28-role colorScheme coverage, contrast, and status hue hygiene", () => {
    it.each(["pipboy.json", "pipboy-amber.json", "retro-os.json"])(
      "%s has complete 28-role colorScheme coverage and passes WCAG text (>=4.5:1) & UI chrome (>=3.0:1) contrast",
      (file) => {
        const preset = readJson(file);
        const cs = preset.colorScheme;
        expect(Object.keys(cs)).toHaveLength(28);
        for (const role of REQUIRED_28_ROLES) {
          expect(cs[role]).toMatch(/^#[0-9A-Fa-f]{6}$/);
        }

        // Core text pairs >= 4.5:1
        expect(ratio(cs.onBackground, cs.background)).toBeGreaterThanOrEqual(
          4.5
        );
        expect(ratio(cs.onSurface, cs.surface)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(cs.onSurfaceVariant, cs.surface)).toBeGreaterThanOrEqual(
          4.5
        );
        expect(
          ratio(cs.onSurfaceVariant, cs.surfaceVariant)
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          ratio(cs.onSurfaceVariant, cs.background)
        ).toBeGreaterThanOrEqual(4.5);
        expect(ratio(cs.onPrimary, cs.primary)).toBeGreaterThanOrEqual(4.5);
        expect(
          ratio(cs.onPrimaryContainer, cs.primaryContainer)
        ).toBeGreaterThanOrEqual(4.5);
        expect(ratio(cs.onSecondary, cs.secondary)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(cs.onError, cs.error)).toBeGreaterThanOrEqual(4.5);

        // UI chrome borders >= 3.0:1 against surface
        expect(ratio(cs.outline, cs.surface)).toBeGreaterThanOrEqual(3.0);
        expect(ratio(cs.outlineVariant, cs.surface)).toBeGreaterThanOrEqual(
          3.0
        );
      }
    );

    it("enforces status hue hygiene and >=4.5:1 muted/secondary labels in React PALETTES", () => {
      for (const key of ["pipboy", "pipboy_amber", "retro_os"]) {
        const pal = PALETTES[key].c;
        // Distinct ok, warn, err hues
        expect(pal.ok.toLowerCase()).not.toBe(pal.err.toLowerCase());
        expect(pal.ok.toLowerCase()).not.toBe(pal.warn.toLowerCase());
        expect(pal.warn.toLowerCase()).not.toBe(pal.err.toLowerCase());
        // Pip-Boy Amber ok hue is distinct from amber primary
        if (key === "pipboy_amber") {
          expect(pal.ok.toLowerCase()).not.toBe(pal.pri.toLowerCase());
        }
        // Status on-* contrast >= 4.5:1
        expect(ratio(pal.onok, pal.ok)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(pal.onwarn, pal.warn)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(pal.onerr, pal.err)).toBeGreaterThanOrEqual(4.5);
        // Secondary and muted (disabled-adjacent) labels >= 4.5:1
        expect(ratio(pal.ink2, pal.bg)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(pal.ink2, pal.surf)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(pal.muted, pal.bg)).toBeGreaterThanOrEqual(4.5);
        expect(ratio(pal.muted, pal.surf)).toBeGreaterThanOrEqual(4.5);
        // UI chrome outlineVariant >= 3.0:1
        expect(ratio(pal.outv, pal.surf)).toBeGreaterThanOrEqual(3.0);
      }
    });
  });

  describe("Pip-Boy layout requirements", () => {
    it("enforces 2px corner radius, crt cardLook, and monospaced typography across layouts.js and JSON presets", () => {
      const pip = LAYOUTS.pipboy;
      expect(pip.s.rs).toBe("2px");
      expect(pip.s.rl).toBe("2px");
      expect(pip.s.rp).toBe("2px");
      expect(pip.s.navr).toBe("2px");
      expect(pip.look.card).toBe("crt");
      expect(pip.look.head).toBe("stack");
      expect(pip.font).toContain("monospace");
      expect(pip.dfont).toContain("monospace");

      const variations = readJson("layout-variations.json");
      const pipEntry = variations.layouts.find((l) => l.id === "pipboy");
      expect(pipEntry.cardLook).toBe("crt");
      expect(pipEntry.headLook).toBe("stack");

      for (const file of ["pipboy.json", "pipboy-amber.json"]) {
        const json = readJson(file);
        const da = json.adaptation.desktopAdaptation;
        expect(da.windowChrome.panelRadius).toBe(2);
        expect(da.windowChrome.controlRadius).toBe(2);
        expect(da.menuBar.dropdownRadius).toBe(2);
        expect(da.taskbar.buttonRadius).toBe(2);
        expect(da.cameraHud.panelRadius).toBe(2);
        expect(da.cameraHud.buttonRadius).toBe(2);
        expect(json.typography.fontFamily).toContain("monospace");
      }
    });

    it("maintains >=4.5:1 contrast under worst-case CRT scanline (8%) + edge vignette (22%)", () => {
      const worstCaseDarken = 1 - (1 - 0.08) * (1 - 0.22);
      for (const key of ["pipboy", "pipboy_amber"]) {
        const pal = PALETTES[key].c;
        expect(
          ratio(
            darkenHex(pal.ink, worstCaseDarken),
            darkenHex(pal.bg, worstCaseDarken)
          )
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          ratio(
            darkenHex(pal.ink2, worstCaseDarken),
            darkenHex(pal.surf2, worstCaseDarken)
          )
        ).toBeGreaterThanOrEqual(4.5);
      }
    });

    it("renders recessed CRT overlay with subtle scanlines and chunky lit active bottom selector keys", () => {
      render(
        <AppProvider>
          <TestSetup
            layout="pipboy"
            palette="pipboy"
            device="and"
            screen="Chat"
          >
            <ThemeProvider>
              <DeviceFrame />
            </ThemeProvider>
          </TestSetup>
        </AppProvider>
      );

      const overlay = screen.getByTestId("pipboy-crt-overlay");
      expect(overlay.style.backgroundImage).toContain("rgba(0, 0, 0, 0.08)");
      expect(overlay.style.pointerEvents).toBe("none");
      const deviceFrame = document.querySelector(".device-frame");
      expect(deviceFrame.getAttribute("data-card-look")).toBe("crt");
      expect(deviceFrame.getAttribute("data-head-look")).toBe("stack");

      const bottomNav = screen.getByRole("navigation", {
        name: "Bottom Tabs Navigation",
      });
      const tabs = Array.from(bottomNav.querySelectorAll("button"));
      const activeTab = tabs.find(
        (el) =>
          el.getAttribute("aria-current") === "page" &&
          el.style.minHeight === "64px"
      );
      expect(activeTab).toBeDefined();
      expect(activeTab.style.borderRadius).toBe("2px");
      expect(activeTab.style.boxShadow).toContain("inset 0 5px 0");
    });
  });

  describe("Windows 98 / Retro OS layout requirements", () => {
    it("registers retro_os in layout-variations.json and PRIMARY_LAYOUT_KEYS", () => {
      const variations = readJson("layout-variations.json");
      const retroEntry = variations.layouts.find((l) => l.id === "retro_os");
      expect(retroEntry).toBeDefined();
      expect(retroEntry.cornerProfile).toBe("SHARP");
      expect(retroEntry.navModel).toBe("TABS");
      expect(retroEntry.cardLook).toBe("bevel");
      expect(retroEntry.headLook).toBe("titlebar");
      expect(PRIMARY_LAYOUT_KEYS).toContain("retro_os");
      expect(LAYOUTS.retro_os.s.rs).toBe("0px");
      expect(LAYOUTS.retro_os.s.rp).toBe("0px");
      expect(LAYOUTS.retro_os.look.card).toBe("bevel");
      expect(LAYOUTS.retro_os.look.head).toBe("titlebar");
    });

    it("produces authentic directional 3D bevels (raised light top/left vs inverted inset active)", () => {
      const raised = retroBevelRaised();
      const inset = retroBevelInset();
      expect(raised.borderTopColor).toContain("255, 255, 255");
      expect(raised.borderLeftColor).toContain("255, 255, 255");
      expect(raised.borderRightColor).toContain("0, 0, 0");
      expect(raised.borderBottomColor).toContain("0, 0, 0");

      expect(inset.borderTopColor).toContain("0, 0, 0");
      expect(inset.borderLeftColor).toContain("0, 0, 0");
      expect(inset.borderRightColor).toContain("255, 255, 255");
      expect(inset.borderBottomColor).toContain("255, 255, 255");
    });

    it("renders classic navy title bar (#000080 / #FFFFFF) and bevelled bottom tabs with ergonomic targets", () => {
      render(
        <AppProvider>
          <TestSetup
            layout="retro_os"
            palette="retro_os"
            device="and"
            screen="Chat"
          >
            <ThemeProvider>
              <Header />
              <BottomTabs />
            </ThemeProvider>
          </TestSetup>
        </AppProvider>
      );

      const titlebar = screen.getByTestId("retro-os-titlebar");
      expect(titlebar.style.background).toBe("rgb(0, 0, 128)");
      expect(titlebar.style.color).toBe("rgb(255, 255, 255)");
      expect(titlebar.style.minHeight).toBe("44px");

      const bottomNav = screen.getByRole("navigation", {
        name: "Bottom Tabs Navigation",
      });
      const tabs = Array.from(bottomNav.querySelectorAll("button"));
      const activeTab = tabs.find(
        (el) => el.getAttribute("aria-current") === "page"
      );
      const inactiveTab = tabs.find(
        (el) => el.getAttribute("aria-current") !== "page"
      );
      expect(activeTab.style.minHeight).toBe("64px");
      expect(activeTab.style.borderTopColor).toContain("0, 0, 0");
      expect(inactiveTab.style.borderTopColor).toContain("255, 255, 255");
    });

    it("renders modernized 28px bevelled window controls on Retro OS desktop floaters", () => {
      render(
        <AppProvider>
          <TestSetup
            layout="retro_os"
            palette="retro_os"
            device="desk"
            screen="Chat"
          >
            <ThemeProvider>
              <FloatersDesktop />
            </ThemeProvider>
          </TestSetup>
        </AppProvider>
      );

      const closeBtns = screen.getAllByRole("button", { name: "Close" });
      expect(closeBtns.length).toBeGreaterThan(0);
      expect(closeBtns[0].style.width).toBe("28px");
      expect(closeBtns[0].style.height).toBe("28px");
      expect(closeBtns[0].style.borderRadius).toBe("0px");
    });

    it("renders raised 3D bevel borders and zero-blur shadow for retro_os MenuBar dropdowns", () => {
      render(
        <AppProvider>
          <TestSetup
            layout="retro_os"
            palette="retro_os"
            device="desk"
            screen="Chat"
          >
            <ThemeProvider>
              <MenuBar />
            </ThemeProvider>
          </TestSetup>
        </AppProvider>
      );

      const fileTrigger = screen.getByRole("menuitem", { name: "File" });
      fireEvent.click(fileTrigger);

      const dropdown = screen.getByRole("menu", { name: "File" });
      expect(dropdown.style.borderRadius).toBe("0px");
      expect(dropdown.style.borderTopWidth).toBe("2px");
      expect(dropdown.style.borderLeftWidth).toBe("2px");
      expect(dropdown.style.borderRightWidth).toBe("2px");
      expect(dropdown.style.borderBottomWidth).toBe("2px");
      expect(dropdown.style.borderTopColor).toContain("255, 255, 255");
      expect(dropdown.style.borderLeftColor).toContain("255, 255, 255");
      expect(dropdown.style.borderRightColor).toContain("0, 0, 0");
      expect(dropdown.style.borderBottomColor).toContain("0, 0, 0");
      expect(dropdown.style.boxShadow).toContain(
        "2px 2px 0 rgba(0, 0, 0, 0.45)"
      );
      expect(dropdown.style.boxShadow).not.toContain("34px");
    });

    it("preserves elevated, none, and stargate dropdown styling via menuDropdownChromeStyle", () => {
      const polishedTokens = computeThemeTokens({
        layout: "polished",
        palette: "liquid_sky",
        dense: false,
      });
      const polishedDropdown = menuDropdownChromeStyle(
        polishedTokens.V,
        polishedTokens.LK,
        { layoutId: "polished" }
      );
      expect(polishedDropdown.boxShadow).toBe("0 14px 34px rgba(0,0,0,.55)");
      expect(polishedDropdown.border).toBe("1px solid " + polishedTokens.V.pri);

      const metroTokens = computeThemeTokens({
        layout: "metro",
        palette: "metro",
        dense: false,
      });
      const metroDropdown = menuDropdownChromeStyle(
        metroTokens.V,
        metroTokens.LK,
        { layoutId: "metro" }
      );
      expect(metroDropdown.boxShadow).toBe("none");

      const sweepDropdown = menuDropdownChromeStyle(
        polishedTokens.V,
        polishedTokens.LK,
        { isSweepDesk: true, layoutId: "lcars" }
      );
      expect(sweepDropdown.boxShadow).toBe("none");

      const stargateTokens = computeThemeTokens({
        layout: "stargate",
        palette: "stargate_destiny",
        dense: false,
      });
      const stargateDropdown = menuDropdownChromeStyle(
        stargateTokens.V,
        stargateTokens.LK,
        { isStargateDesk: true, layoutId: "stargate" }
      );
      expect(stargateDropdown.borderRadius).toBe("0px");
      expect(stargateDropdown.clipPath).toContain("polygon(");
      expect(stargateDropdown.boxShadow).toBe("0 14px 34px rgba(0,0,0,.55)");
    });

    it("provides crisp dotted focus rings and prefers-reduced-motion rules in index.css", () => {
      const css = fs.readFileSync(
        path.resolve(__dirname, "../index.css"),
        "utf-8"
      );
      expect(css).toContain(
        '[data-card-look="bevel"][data-head-look="titlebar"] button:focus-visible'
      );
      expect(css).toContain("outline: 2px dotted var(--k-focus-ring");
      expect(css).toContain("@media (prefers-reduced-motion: reduce)");
      expect(css).toContain('[data-card-look="crt"] h1');
    });
  });

  describe("Decoupled structure vs. palette", () => {
    it("allows Pip-Boy and Retro OS layouts to pair cleanly with any other palette", () => {
      const pipWithPaper = computeThemeTokens({
        layout: "pipboy",
        palette: "paper",
        dense: false,
      });
      expect(pipWithPaper.V.rs).toBe("2px");
      expect(pipWithPaper.V.bg).toBe(PALETTES.paper.c.bg);

      const retroWithInk = computeThemeTokens({
        layout: "retro_os",
        palette: "ink",
        dense: false,
      });
      expect(retroWithInk.V.rs).toBe("0px");
      expect(retroWithInk.V.bg).toBe(PALETTES.ink.c.bg);
    });
  });
});
