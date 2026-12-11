import { describe, it, expect } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import StateBlock from "../components/StateBlock.jsx";
import FloatersDesktop from "../components/FloatersDesktop.jsx";
import PivotHeader from "../components/PivotHeader.jsx";
import Search from "../screens/Search.jsx";
import Map from "../screens/Map.jsx";
import Chat from "../screens/Chat.jsx";
import Inventory from "../screens/Inventory.jsx";
import Friends from "../screens/Friends.jsx";
import MuteList from "../screens/MuteList.jsx";
import Objects from "../screens/Objects.jsx";
import Transactions from "../screens/Transactions.jsx";
import Teleport from "../screens/Teleport.jsx";
import Login from "../screens/Login.jsx";
import Settings from "../screens/Settings.jsx";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider, useThemeTokens } from "../context/ThemeContext.jsx";
import { computeThemeTokens } from "../theme/computeTheme.js";
import { PALETTES } from "../theme/palettes.js";
import { LINKPOINT_ACCOUNTS_KEY } from "../hooks/useAppState.js";
import fs from "fs";
import path from "path";

function getLuminance(hex) {
  if (!hex || typeof hex !== "string") return 0;
  const cleanHex = hex.replace("#", "");
  const fullHex =
    cleanHex.length === 3
      ? cleanHex
          .split("")
          .map((c) => c + c)
          .join("")
      : cleanHex;
  const num = parseInt(fullHex, 16);
  if (isNaN(num)) return 0;
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  const a = [r, g, b].map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  );
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function getContrastRatio(hex1, hex2) {
  const l1 = getLuminance(hex1);
  const l2 = getLuminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

describe("Theme-Aware Focus Rings & Accessibility", () => {
  it("computes contrast-compliant focus ring colors for all palettes (>= 3:1 WCAG SC 1.4.11)", () => {
    for (const paletteKey of Object.keys(PALETTES)) {
      const state = { layout: "terminal", palette: paletteKey, dense: false };
      const tokens = computeThemeTokens(state);
      expect(tokens.V.focusRing).toBeDefined();
      expect(tokens.V.focusRingShadow).toBeDefined();

      const contrast = getContrastRatio(tokens.V.focusRing, tokens.V.bg);
      expect(contrast).toBeGreaterThanOrEqual(3.0);
    }
  });

  it("sets --k-focus-ring and --k-focus-ring-shadow CSS variables on document.documentElement", () => {
    function TestConsumer() {
      const tokens = useThemeTokens();
      return <div data-testid="consumer">{tokens.V.focusRing}</div>;
    }

    render(
      <AppProvider>
        <ThemeProvider>
          <TestConsumer />
        </ThemeProvider>
      </AppProvider>
    );

    const rootFocusRing =
      document.documentElement.style.getPropertyValue("--k-focus-ring");
    const rootFocusRingShadow = document.documentElement.style.getPropertyValue(
      "--k-focus-ring-shadow"
    );

    expect(rootFocusRing).toBeTruthy();
    expect(rootFocusRingShadow).toBeTruthy();
  });

  it("does not apply inline outline: none on StateBlock action button", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <StateBlock />
        </ThemeProvider>
      </AppProvider>
    );

    // Default stateBlockActive is true in error/empty/loading conditions
    // Render error state:
    const button = screen.queryByRole("button");
    if (button) {
      expect(button.style.outline).not.toBe("none");
    }
  });

  it("does not apply inline outline: none on quick-chat input in FloatersDesktop", () => {
    const mockState = {
      layout: "terminal",
      palette: "ink",
      device: "desk",
      screen: "Chat",
      flOpen: { Chat: true },
      flMin: {},
      flZ: ["Chat"],
    };

    render(
      <AppProvider initialState={mockState}>
        <ThemeProvider>
          <FloatersDesktop />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByPlaceholderText("Nearby Chat...");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on search input in Search screen", () => {
    const mockState = {
      layout: "terminal",
      palette: "ink",
      device: "and",
      screen: "Search",
      searchQuery: "",
    };

    render(
      <AppProvider initialState={mockState}>
        <ThemeProvider>
          <Search />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByLabelText("Filter or search residents by name");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  // D128: the global :focus-visible rule only paints when no inline style
  // suppresses it, so every focusable control D128 de-suppressed gets its
  // own render case below. Each renders under the bare default state (the
  // same shape MapSearchZoomPan.test.jsx proves for Map); the two gated
  // controls carry their gate in the case -- Login seeds a saved account,
  // Settings sits on its default GRAPHICS category. The two Parcel MEDIA
  // inputs have no in-screen switch to their sub-view (SegmentedTabs owns
  // it), so they are covered by the static file guard at the end, not here.
  it("does not apply inline outline: none on Map search input", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Map />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByLabelText("Search map region or coordinates");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on Chat composer input", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Chat />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByLabelText("Chat message");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on Inventory filter input", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Inventory />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByLabelText("Filter inventory");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on Friends filter input", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Friends />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByPlaceholderText("Filter friends by name...");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on MuteList filter input", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <MuteList />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByLabelText("Search blocked entities");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on Objects filter input", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Objects />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByLabelText("Filter objects");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on Transactions filter input", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Transactions />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByLabelText("Search transactions");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on Teleport SLURL input", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Teleport />
        </ThemeProvider>
      </AppProvider>
    );

    const input = screen.getByLabelText("SLURL input");
    expect(input).toBeDefined();
    expect(input.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on Login saved-profile select", () => {
    // The select renders only when a saved account exists (LoginProfiles
    // proves the same seed); useAppState loads it at provider init, so the
    // seed goes in before render.
    localStorage.setItem(
      LINKPOINT_ACCOUNTS_KEY,
      JSON.stringify([
        {
          id: "acc-focus-1",
          profileLabel: "Focus Resident (Agni)",
          avatarName: "Focus Resident",
          gridKey: "agni",
          token: "seed-token",
        },
      ])
    );

    render(
      <AppProvider>
        <ThemeProvider>
          <Login />
        </ThemeProvider>
      </AppProvider>
    );

    const select = screen.getByLabelText("SAVED PROFILE");
    expect(select).toBeDefined();
    expect(select.style.outline).not.toBe("none");
    localStorage.clear();
  });

  it("does not apply inline outline: none on Settings Draw Distance select", () => {
    // GRAPHICS is the default category, so its four selects render with no
    // interaction; Draw Distance stands in for the shared selectStyle.
    render(
      <AppProvider>
        <ThemeProvider>
          <Settings />
        </ThemeProvider>
      </AppProvider>
    );

    const select = screen.getByLabelText("Draw Distance");
    expect(select).toBeDefined();
    expect(select.style.outline).not.toBe("none");
  });

  it("does not apply inline outline: none on PivotHeader sections viewport", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <PivotHeader />
        </ThemeProvider>
      </AppProvider>
    );

    const viewport = screen.getByRole("region");
    expect(viewport).toBeDefined();
    expect(viewport.style.outline).not.toBe("none");
  });

  it("keeps inline outline: none off every D128-fixed control file", () => {
    // Backstop for the controls no render case can reach (the Parcel MEDIA
    // inputs -- their sub-view switch lives in SegmentedTabs, not the
    // screen) and for any future inline suppression in these files. The
    // one intentional outline: none left in the app -- the dialog portal
    // container at tabIndex -1 -- lives in AccessibleDialogPortal.jsx,
    // which is deliberately not in this list.
    const fixedFiles = [
      "../screens/Chat.jsx",
      "../screens/Friends.jsx",
      "../screens/Inventory.jsx",
      "../screens/Login.jsx",
      "../screens/Map.jsx",
      "../screens/MuteList.jsx",
      "../screens/Objects.jsx",
      "../screens/Parcel.jsx",
      "../screens/Settings.jsx",
      "../screens/Teleport.jsx",
      "../screens/Transactions.jsx",
      "../components/PivotHeader.jsx",
    ];
    for (const rel of fixedFiles) {
      const content = fs.readFileSync(path.resolve(__dirname, rel), "utf-8");
      expect(content).not.toContain('outline: "none"');
    }
  });

  it("verifies global index.css contains dynamic focus ring rules", () => {
    const cssPath = path.resolve(__dirname, "../index.css");
    const cssContent = fs.readFileSync(cssPath, "utf-8");

    expect(cssContent).toContain("var(--k-focus-ring");
    expect(cssContent).toContain("var(--k-focus-ring-shadow");
    expect(cssContent).not.toContain("outline: 2px solid #6cff9a;");
    expect(cssContent).toContain("a:focus-visible");
    expect(cssContent).toContain("textarea:focus-visible");
    // D128: the rule must cover the two roles that were missing from it --
    // the TabGroup tabpanel and the PivotHeader sections viewport.
    expect(cssContent).toContain('[role="tabpanel"]:focus-visible');
    expect(cssContent).toContain('[role="region"]:focus-visible');
  });

  it("verifies docs/index.html keeps focus-visible selector parity with index.css", () => {
    const htmlPath = path.resolve(__dirname, "../../../index.html");
    const htmlContent = fs.readFileSync(htmlPath, "utf-8");

    expect(htmlContent).toContain("var(--k-focus-ring");
    expect(htmlContent).toContain("var(--k-focus-ring-shadow");
    expect(htmlContent).toContain("a:focus-visible");
    expect(htmlContent).toContain('[role="tab"]:focus-visible');
    expect(htmlContent).toContain('[role="tabpanel"]:focus-visible');
    expect(htmlContent).toContain('[role="region"]:focus-visible');
    expect(htmlContent).toContain("textarea:focus-visible");
  });

  it("verifies dark-surface static pages define high-contrast two-color focus-visible rules", () => {
    for (const filename of ["privacy.html", "404.html"]) {
      const htmlPath = path.resolve(__dirname, `../../../${filename}`);
      const htmlContent = fs.readFileSync(htmlPath, "utf-8");

      expect(htmlContent).toContain("a:focus-visible");
      expect(htmlContent).toContain("button:focus-visible");
      expect(htmlContent).toMatch(/outline:\s*2px solid #6CFF9A/i);
      expect(htmlContent).toMatch(/outline-offset:\s*2px/);
      expect(htmlContent).toMatch(
        /box-shadow:\s*0 0 0 1px rgba\(\s*0,\s*0,\s*0,\s*0\.6\s*\)/
      );
    }
  });
});
