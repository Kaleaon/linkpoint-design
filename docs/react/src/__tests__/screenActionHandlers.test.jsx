import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import React, { useRef } from "react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { LINKPOINT_PREFS_KEY } from "../hooks/useAppState.js";
import { HEAD } from "../data/content.js";
import Cache from "../screens/Cache.jsx";
import VoiceChatBar from "../components/VoiceChatBar.jsx";
import Radar from "../screens/Radar.jsx";
import Settings from "../screens/Settings.jsx";
import Inventory from "../screens/Inventory.jsx";
import Profile from "../screens/Profile.jsx";

function wrap(ui) {
  return (
    <AppProvider>
      <ThemeProvider>{ui}</ThemeProvider>
    </AppProvider>
  );
}

function CacheHarness() {
  const { state } = useApp();
  const [, cacheSubtitle] = HEAD("Terminal", "Ink", {
    cleared: state.cacheCleared,
    limit: state.prefs.cacheLimit,
    loc: state.prefs.cacheLoc,
  }).Cache;
  return (
    <div>
      <div data-testid="head-cache">{cacheSubtitle}</div>
      <div data-testid="toast">{state.toast}</div>
      <Cache />
    </div>
  );
}

function VoiceHarness() {
  const { state } = useApp();
  return (
    <div>
      <div data-testid="toast">{state.toast}</div>
      <VoiceChatBar channelName="Spatial Voice" />
    </div>
  );
}

function RadarHarness({ offline = false, openItem = "Nyx Vaher" }) {
  const { state, actions } = useApp();
  const didInit = useRef(false);
  React.useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    actions.setScreen("Radar");
    if (offline) actions.setLoginMode("offline");
    if (openItem) actions.radarTap(openItem);
  }, []);
  return (
    <div>
      <div data-testid="screen">{state.screen}</div>
      <div data-testid="chip">{state.chip}</div>
      <div data-testid="toast">{state.toast}</div>
      <Radar />
    </div>
  );
}

function SettingsHarness() {
  const { state } = useApp();
  return (
    <div>
      <div data-testid="toast">{state.toast}</div>
      <div data-testid="pref-draw">{state.prefs.draw}</div>
      <div data-testid="toggle-shadows">{String(state.toggles.shadows)}</div>
      <div data-testid="dense">{String(state.dense)}</div>
      <Settings />
    </div>
  );
}

function InventoryHarness() {
  const { state } = useApp();
  return (
    <div>
      <div data-testid="toast">{state.toast}</div>
      <Inventory />
    </div>
  );
}

function ProfileHarness({ residentName }) {
  const { state, actions } = useApp();
  const didInit = useRef(false);
  React.useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    if (residentName) actions.setChip(residentName);
  }, []);
  return (
    <div>
      <div data-testid="toast">{state.toast}</div>
      <Profile />
    </div>
  );
}

describe("Screen Action Handlers & Unified Shared State", () => {
  beforeEach(() => {
    localStorage.removeItem(LINKPOINT_PREFS_KEY);
    localStorage.removeItem("telemetryVerbosity");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem(LINKPOINT_PREFS_KEY);
    localStorage.removeItem("telemetryVerbosity");
  });

  describe("Cache.jsx", () => {
    it("matches HEAD.Cache 485 MB total initially and syncs single-section clear and full purge", () => {
      render(wrap(<CacheHarness />));

      expect(screen.getByText("485 MB used")).toBeInTheDocument();
      expect(screen.getByTestId("head-cache").textContent).toContain(
        "485 MB of 512 MB"
      );

      // Clear individual Texture cache (318 MB) -> 167 MB remaining
      fireEvent.click(screen.getByLabelText("Clear Texture cache"));
      expect(screen.getByText("167 MB used")).toBeInTheDocument();
      expect(screen.getByText("0 MB occupied")).toBeInTheDocument();
      expect(screen.getByTestId("head-cache").textContent).toContain(
        "167 MB of 512 MB"
      );

      // Purge entire cache -> 0 MB with zero runtime errors
      fireEvent.click(screen.getByLabelText("Purge entire disk cache"));
      expect(screen.getByText("0 MB used")).toBeInTheDocument();
      expect(screen.getByText("512 MB free")).toBeInTheDocument();
      expect(screen.getByTestId("head-cache").textContent).toContain(
        "0 MB of 512 MB"
      );
      expect(screen.getByTestId("toast").textContent).toContain(
        "All caches cleared"
      );
    });
  });

  describe("VoiceChatBar.jsx", () => {
    it("switches directly between active and muted on single MUTE/UNMUTE click while preserving left mode cycle", () => {
      render(wrap(<VoiceHarness />));

      expect(screen.getByText("MUTED")).toBeInTheDocument();

      // Right-side UNMUTE switches directly to active (SPEAKING)
      fireEvent.click(
        screen.getByRole("button", { name: "Unmute microphone" })
      );
      expect(screen.getByText("SPEAKING")).toBeInTheDocument();

      // Right-side MUTE switches directly to muted (MUTED) in one click
      fireEvent.click(screen.getByRole("button", { name: "Mute microphone" }));
      expect(screen.getByText("MUTED")).toBeInTheDocument();

      // Left-side mode toggle still cycles muted -> active -> ptt
      const modeBtn = screen.getByRole("button", {
        name: /Toggle voice mode/i,
      });
      fireEvent.click(modeBtn);
      expect(screen.getByText("SPEAKING")).toBeInTheDocument();
      fireEvent.click(modeBtn);
      expect(screen.getByText("PTT READY")).toBeInTheDocument();
    });
  });

  describe("Radar.jsx", () => {
    it("routes PROFILE to Profile screen and TELEPORT TO to avatar teleport action", () => {
      render(wrap(<RadarHarness openItem="Kit Sandalwood" />));

      fireEvent.click(screen.getByLabelText("TELEPORT TO"));
      expect(screen.getByTestId("toast").textContent).toContain(
        "Teleporting to avatar Kit Sandalwood"
      );
      expect(screen.getByTestId("screen").textContent).toBe("Radar");

      fireEvent.click(screen.getByLabelText("PROFILE"));
      expect(screen.getByTestId("screen").textContent).toBe("Profile");
      expect(screen.getByTestId("chip").textContent).toBe("Kit Sandalwood");
    });

    it("blocks avatar teleport with offline notice when offline", () => {
      render(wrap(<RadarHarness offline={true} openItem="Nyx Vaher" />));

      fireEvent.click(screen.getByLabelText("TELEPORT TO"));
      expect(screen.getByTestId("toast").textContent).toContain(
        "Cannot teleport to avatar while offline"
      );
    });
  });

  describe("Settings.jsx & useAppState preference persistence", () => {
    it("persists prefs, toggles, and dense to localStorage and hydrates them on remount", () => {
      const { unmount } = render(wrap(<SettingsHarness />));

      // Expand GRAPHICS panel (collapsed by default per declutter-contracts.v1.json) and change draw distance pref & toggle shadows
      fireEvent.click(screen.getByTestId("settings-panel-toggle-graphics"));
      fireEvent.change(screen.getByLabelText("Draw Distance"), {
        target: { value: "256 m" },
      });
      // Toggle shadows
      fireEvent.click(screen.getByLabelText("Real-Time Atmospheric Shadows"));
      // Expand UI & DENSITY panel and enable dense
      fireEvent.click(screen.getByTestId("settings-panel-toggle-ui_density"));
      fireEvent.click(
        screen.getByLabelText("Compact Density Mode (Tighter Margins)")
      );

      // Save changes
      fireEvent.click(screen.getByLabelText("Save preferences"));
      expect(screen.getByTestId("toast").textContent).toContain(
        "Preferences saved to local storage"
      );
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();

      unmount();

      // Remount (simulating full page reload)
      render(wrap(<SettingsHarness />));
      expect(screen.getByTestId("pref-draw").textContent).toBe("256 m");
      expect(screen.getByTestId("toggle-shadows").textContent).toBe("true");
      expect(screen.getByTestId("dense").textContent).toBe("true");
    });

    it("surfaces a failure notice without crashing when localStorage throws", () => {
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });

      render(wrap(<SettingsHarness />));
      fireEvent.click(screen.getByLabelText("Save preferences"));

      expect(screen.getByRole("alert")).toHaveTextContent(
        /Unable to save preferences/i
      );
      expect(screen.getByTestId("toast").textContent).toContain(
        "Unable to save preferences"
      );
    });
  });

  describe("Inventory.jsx", () => {
    it("toggles between list and grid views via click and Enter key", () => {
      render(wrap(<InventoryHarness />));

      const tree = document.getElementById("inventory-results-tree");
      expect(tree).toHaveAttribute("data-view-mode", "list");

      const gridToggle = screen.getByRole("button", {
        name: "Switch to grid view",
      });
      expect(gridToggle).toHaveAttribute("aria-pressed", "false");

      fireEvent.click(gridToggle);
      expect(tree).toHaveAttribute("data-view-mode", "grid");
      expect(
        screen.getByRole("button", { name: "Switch to list view" })
      ).toHaveAttribute("aria-pressed", "true");

      // Toggle back via Enter key
      fireEvent.keyDown(
        screen.getByRole("button", { name: "Switch to list view" }),
        { key: "Enter" }
      );
      expect(tree).toHaveAttribute("data-view-mode", "list");
    });

    it("makes every INVENTORY_RECENTS tile interactive and filters/opens its item", () => {
      render(wrap(<InventoryHarness />));

      const recentBtn = screen.getByRole("button", {
        name: "Open recent item Roof Kit",
      });
      fireEvent.click(recentBtn);

      const searchInput = screen.getByPlaceholderText("filter inventory…");
      expect(searchInput.value).toBe("Roof Kit (unpacked)");
      expect(screen.getByTestId("toast").textContent).toBe(
        "Roof Kit (unpacked) — OPEN"
      );
    });
  });

  describe("Profile.jsx", () => {
    it("opens an accessible More options menu with working Mute, Copy Name, and Report actions", () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText },
        configurable: true,
      });

      render(wrap(<ProfileHarness residentName="Nyx Vaher" />));

      const moreBtn = screen.getByRole("button", { name: "More options" });
      expect(moreBtn).toHaveAttribute("aria-haspopup", "menu");
      expect(moreBtn).toHaveAttribute("aria-expanded", "false");

      fireEvent.click(moreBtn);
      expect(moreBtn).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("menu")).toBeInTheDocument();

      // Copy Name
      fireEvent.click(screen.getByRole("menuitem", { name: "Copy Name" }));
      expect(writeText).toHaveBeenCalledWith("Nyx Vaher");
      expect(screen.getByTestId("toast").textContent).toBe(
        "Copied name: Nyx Vaher"
      );
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();

      // Mute Resident
      fireEvent.click(moreBtn);
      fireEvent.click(screen.getByRole("menuitem", { name: "Mute Resident" }));
      expect(screen.getByTestId("toast").textContent).toBe(
        "Muted resident: Nyx Vaher"
      );

      // Escape closes menu
      fireEvent.click(moreBtn);
      expect(screen.getByRole("menu")).toBeInTheDocument();
      fireEvent.keyDown(document, { key: "Escape" });
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();

      // Report Resident
      fireEvent.click(moreBtn);
      fireEvent.click(
        screen.getByRole("menuitem", { name: "Report Resident" })
      );
      expect(screen.getByTestId("toast").textContent).toBe(
        "Reported resident: Nyx Vaher"
      );
    });
  });
});
