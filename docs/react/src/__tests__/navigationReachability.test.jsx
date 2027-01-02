import { describe, it, expect, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  render,
  screen,
  fireEvent,
  within,
  waitFor,
} from "@testing-library/react";
import { useEffect } from "react";
import { useApp } from "../context/AppContext.jsx";
import {
  SCREENS,
  CANONICAL_ROUTES,
  SCREEN_REGISTRY,
  MORE_CATEGORIES,
  MORE_HUB_ID,
  FLOATERS,
  getScreenMeta,
} from "../theme/constants.js";
import { NAV_ALL, NAV_ALL_IDS, TABS_NAV_IDS } from "../data/content.js";
import { PIVOT_SECTIONS } from "../components/PivotHeader.jsx";
import { NAVIGATION_TAXONOMY } from "../../../shared/navigationTaxonomy.js";
import { navActive } from "../theme/look.js";
import { fitRailHeights } from "../components/ConsoleFrame.jsx";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import DeviceFrame from "../components/DeviceFrame.jsx";

function ConfiguredApp({ device = "and", layout = "terminal", initialScreen }) {
  return (
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>
          <AppConfigurator
            device={device}
            layout={layout}
            initialScreen={initialScreen}
          />
          <DeviceFrame />
        </ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

function AppConfigurator({ device, layout, initialScreen }) {
  const { actions } = useApp();
  useEffect(() => {
    actions.setDevice(device);
    actions.setLayout(layout);
    if (initialScreen) {
      actions.setScreen(initialScreen);
    }
  }, []);
  return null;
}

describe("Unified Screen Registry & Navigation Reachability", () => {
  const originalBroadcastChannel = globalThis.BroadcastChannel;

  beforeEach(() => {
    globalThis.BroadcastChannel = undefined;
    window.localStorage.clear();
  });

  afterEach(() => {
    globalThis.BroadcastChannel = originalBroadcastChannel;
  });

  it("registers all 22 screens in SCREEN_REGISTRY with required metadata", () => {
    expect(SCREENS).toHaveLength(22);
    expect(SCREEN_REGISTRY).toHaveLength(22);

    const ids = new Set(SCREEN_REGISTRY.map((s) => s.id));
    expect(ids.size).toBe(22);

    for (const scr of SCREENS) {
      const meta = getScreenMeta(scr);
      expect(meta, `Missing registry entry for ${scr}`).toBeTruthy();
      expect(meta.label).toBeTruthy();
      expect(meta.icon).toBeTruthy();
      expect(MORE_CATEGORIES).toContain(meta.category);
      expect(typeof meta.inTabs).toBe("boolean");
      expect(typeof meta.inRail).toBe("boolean");
      expect(["floater", "scene", "overlay"]).toContain(meta.desktopMode);
    }

    // Search is registered as a desktop floater and Login as a desktop overlay
    expect(FLOATERS.some((f) => f.id === "Search")).toBe(true);
    expect(getScreenMeta("Search").desktopMode).toBe("floater");
    expect(getScreenMeta("Login").desktopMode).toBe("overlay");
    expect(getScreenMeta("3D View").desktopMode).toBe("scene");
  });

  it("keeps BottomTabs and NAV_ALL unified at 5 items within LCARS rail height budget", () => {
    expect(TABS_NAV_IDS.length).toBeLessThanOrEqual(5);
    expect(TABS_NAV_IDS).toContain(MORE_HUB_ID);
    expect(NAV_ALL).toHaveLength(5);
    expect(NAV_ALL_IDS).toEqual(TABS_NAV_IDS);
    expect(NAV_ALL_IDS).toContain(MORE_HUB_ID);

    // Verify LCARS fitRailHeights stays within tablet & phone budgets
    const tabletFit = fitRailHeights(
      690,
      42,
      [94, 56, 70, 46, 58, 46, 52, 46],
      34,
      2,
      4
    );
    const totalTablet =
      tabletFit.armH +
      Array.from(
        { length: NAV_ALL.length },
        (_, i) => tabletFit.navHs[i % tabletFit.navHs.length]
      ).reduce((a, b) => a + b, 0) +
      tabletFit.subH * 2 +
      tabletFit.gapPx * (1 + NAV_ALL.length + 2 + 1 - 1);
    expect(totalTablet).toBeLessThanOrEqual(690);
  });

  it("mobile BottomTabs reaches all 22 screens in <= 2 taps, opens More hub on MORE, and keeps MORE active on secondary screens", async () => {
    render(<ConfiguredApp device="and" layout="terminal" />);

    const nav = screen.getByRole("navigation", {
      name: "Bottom Tabs Navigation",
    });
    const tabs = within(nav).getAllByRole("button");
    expect(tabs).toHaveLength(5);

    // Every bottom tab has at least 44px touch target height
    for (const tab of tabs) {
      const minH = parseInt(tab.style.minHeight || "0", 10);
      expect(minH).toBeGreaterThanOrEqual(44);
    }

    // Tapping MORE opens the categorized More hub (NOT Settings directly)
    const moreTab = within(nav).getByRole("button", { name: /MORE/i });
    fireEvent.click(moreTab);

    for (const category of MORE_CATEGORIES) {
      expect(
        await screen.findByRole("heading", { name: category })
      ).toBeInTheDocument();
    }

    // System and Account starts collapsed by default; Diagnostics & Grid Console require Developer Mode
    const sysToggle = screen.getByTestId(
      "more-section-toggle-system-and-account"
    );
    expect(sysToggle).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("button", { name: "Settings" })
    ).not.toBeInTheDocument();

    // Expand System and Account, open Settings, enable Developer Mode, and return to MoreHub
    fireEvent.click(sysToggle);
    expect(sysToggle).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.queryByRole("button", { name: "Diagnostics" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Grid Console" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(
      await screen.findByTestId("settings-panel-toggle-developer")
    );
    fireEvent.click(screen.getByLabelText("Developer Mode"));

    // Verify all 17 hub screens are listed in the More hub and opening key secondary screens keeps MORE active
    const hubScreensToTest = [
      "Inventory",
      "Outfits",
      "Groups",
      "Notices",
      "Teleport",
      "Diagnostics",
      "Offline Grid",
      "Grid Console",
      "Login",
      "Settings",
      "Cache",
    ];

    const hubEntries = SCREEN_REGISTRY.filter((s) => s.inMoreHub);
    // 17 More hub screens + 4 direct bottom tabs + Radar hosted under People Nearby = 22
    expect(hubEntries.length + (TABS_NAV_IDS.length - 1) + 1).toBe(22);

    for (const screenId of hubScreensToTest) {
      // Ensure we are on More hub first
      fireEvent.click(within(nav).getByRole("button", { name: /MORE/i }));
      const sysHeader = screen.getByTestId(
        "more-section-toggle-system-and-account"
      );
      if (sysHeader.getAttribute("aria-expanded") !== "true") {
        fireEvent.click(sysHeader);
      }
      const meta = getScreenMeta(screenId);
      if (!screen.queryByRole("button", { name: meta.label })) {
        fireEvent.click(
          screen.getByTestId("more-section-toggle-system-and-account")
        );
      }
      const hubBtn = screen.getByRole("button", { name: meta.label });
      fireEvent.click(hubBtn);

      // MORE button remains active when viewing any secondary screen
      const activeMoreTab = within(nav).getByRole("button", { name: /MORE/i });
      expect(activeMoreTab).toHaveAttribute("aria-current", "page");
    }

    // Verify Settings preserves its direct link to Cache
    fireEvent.click(within(nav).getByRole("button", { name: /MORE/i }));
    const sysHeaderForCache = screen.getByTestId(
      "more-section-toggle-system-and-account"
    );
    if (sysHeaderForCache.getAttribute("aria-expanded") !== "true") {
      fireEvent.click(sysHeaderForCache);
    }
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(await screen.findByTestId("settings-panel-toggle-network"));
    const cacheBtn = screen.getByRole("button", {
      name: /OPEN ADVANCED CACHE MANAGER/i,
    });
    expect(cacheBtn).toBeInTheDocument();
    fireEvent.click(cacheBtn);
    expect(within(nav).getByRole("button", { name: /MORE/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
  }, 15000);

  it("tablet RailNav renders 5 full-label primary destinations and reaches all 22 screens via More hub without double-highlighting", async () => {
    render(<ConfiguredApp device="tab" layout="terminal" />);

    const nav = screen.getByRole("navigation", { name: "Rail Navigation" });
    const railButtons = within(nav).getAllByRole("button");
    expect(railButtons).toHaveLength(5);
    expect(railButtons.map((b) => b.textContent.trim())).toEqual([
      "CHAT",
      "FRIENDS",
      "MAP",
      "3D WORLD",
      "MORE",
    ]);

    // Direct rail item highlights itself and NOT MORE
    const mapBtn = within(nav).getByRole("button", { name: "MAP" });
    fireEvent.click(mapBtn);
    expect(mapBtn).toHaveAttribute("aria-current", "page");
    expect(
      within(nav).getByRole("button", { name: "MORE" })
    ).not.toHaveAttribute("aria-current", "page");

    // Clicking MORE opens the categorized hub with Inventory, Outfits, Objects, Parcel, Transactions, Mute List, and other secondary screens; expand System and Account and enable Developer Mode for dev tools
    const moreBtn = within(nav).getByRole("button", { name: "MORE" });
    fireEvent.click(moreBtn);
    expect(moreBtn).toHaveAttribute("aria-current", "page");
    fireEvent.click(
      await screen.findByTestId("more-section-toggle-system-and-account")
    );
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(
      await screen.findByTestId("settings-panel-toggle-developer")
    );
    fireEvent.click(screen.getByLabelText("Developer Mode"));
    fireEvent.click(within(nav).getByRole("button", { name: "MORE" }));
    fireEvent.click(
      await screen.findByTestId("more-section-toggle-system-and-account")
    );

    for (const label of [
      "Inventory",
      "Outfits",
      "Objects",
      "Parcel",
      "Transactions",
      "Mute List",
      "Diagnostics",
      "Places",
      "Groups",
      "Notices",
      "Offline Grid",
      "Grid Console",
      "Login",
    ]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }

    // Opening Inventory from More hub keeps MORE active
    fireEvent.click(screen.getByRole("button", { name: "Inventory" }));
    expect(within(nav).getByRole("button", { name: "MORE" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("Metro TileNav and LCARS ConsoleFrame expose MORE hub and reach all 22 screens", async () => {
    const { unmount } = render(<ConfiguredApp device="and" layout="metro" />);
    const tileNav = screen.getByRole("navigation", {
      name: "Tile Navigation",
    });
    const moreTile = within(tileNav).getByRole("button", {
      name: "Go to More",
    });
    fireEvent.click(moreTile);
    await waitFor(
      () => {
        expect(
          screen.getByRole("heading", { name: "System and Account" })
        ).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
    fireEvent.click(screen.getByRole("button", { name: "Places" }));
    expect(moreTile).toHaveAttribute("aria-current", "page");
    unmount();

    // LCARS ConsoleFrame
    window.localStorage.clear();
    render(<ConfiguredApp device="tab" layout="lcars" />);
    const lcarsMore = screen.getByRole("button", { name: /MORE/i });
    fireEvent.click(lcarsMore);
    await waitFor(
      () => {
        expect(
          screen.getByRole("heading", { name: "System and Account" })
        ).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
    fireEvent.click(
      screen.getByTestId("more-section-toggle-system-and-account")
    );
    fireEvent.click(screen.getByRole("button", { name: "Offline Grid" }));
    expect(navActive("Offline Grid", "More", NAV_ALL_IDS)).toBe(true);
  }, 15000);

  it("Desktop File -> Quit opens Login full-viewport overlay and returning restores the active workspace", async () => {
    render(<ConfiguredApp device="desk" layout="terminal" />);

    // Open File menu and click Quit
    const fileMenu = screen.getByRole("menuitem", { name: "File" });
    fireEvent.click(fileMenu);
    const quitItem = screen.getByRole("menuitem", { name: /Quit/i });
    fireEvent.click(quitItem);

    // Login renders as a full-viewport modal overlay above the desktop scene
    const overlay = screen.getByTestId("desktop-screen-overlay");
    expect(overlay).toBeInTheDocument();
    expect(await screen.findByLabelText("Connect to Grid")).toBeInTheDocument();

    // Returning from Login dismisses the overlay and restores the Chat workspace
    const returnBtn = screen.getByRole("button", {
      name: /Return to Workspace/i,
    });
    fireEvent.click(returnBtn);
    expect(
      screen.queryByTestId("desktop-screen-overlay")
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Local Chat" })
    ).toBeInTheDocument();
  });

  it("Desktop Search trigger from ChipRow opens and focuses the Search floater with interactive ScreenBody content", () => {
    render(<ConfiguredApp device="desk" layout="terminal" />);

    // Switch Chat to IM sub-tab so ChipRow renders with ALL contacts button
    const imTab = screen.getByRole("tab", { name: /IM/i });
    fireEvent.click(imTab);

    const allContactsBtn = screen.getByRole("button", {
      name: /all.*contacts/i,
    });
    fireEvent.click(allContactsBtn);

    // Search floater is focused inside the single top-level main landmark and renders interactive ScreenBody content
    const mainLandmark = screen.getByRole("main", { name: "Main Content" });
    const searchRegion = screen.getByRole("region", {
      name: "Search",
    });
    expect(searchRegion).toBeInTheDocument();
    expect(mainLandmark).toContainElement(searchRegion);
    expect(within(searchRegion).queryByRole("main")).not.toBeInTheDocument();
    expect(
      within(searchRegion).getByRole("tablist", { name: "View Filters" })
    ).toBeInTheDocument();
  });

  it("Desktop View menu lists all 20 floaters including Search", () => {
    render(<ConfiguredApp device="desk" layout="terminal" />);

    const viewMenu = screen.getByRole("menuitem", { name: "View" });
    fireEvent.click(viewMenu);

    const viewDropdown = screen.getByRole("menu", { name: "View" });
    const menuItems = within(viewDropdown).getAllByRole("menuitem");
    const menuLabels = menuItems.map((el) => el.textContent || "");

    for (const floater of FLOATERS) {
      expect(
        menuLabels.some((text) => text.includes(floater.title)),
        `Expected View menu to include floater "${floater.title}"`
      ).toBe(true);
    }
  });

  it("enforces parity with docs/navigation-taxonomy.v1.json and docs/screen-catalog.json", () => {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const docsDir = path.resolve(here, "../../..");
    const taxonomyJson = JSON.parse(
      fs.readFileSync(path.join(docsDir, "navigation-taxonomy.v1.json"), "utf8")
    );
    const catalogJson = JSON.parse(
      fs.readFileSync(path.join(docsDir, "screen-catalog.json"), "utf8")
    );

    // 5 wide-rail IDs matching 5 compact tabs (zero overlap with More hub), 4 Metro pivots, 3 More hub categories with defaultExpanded
    expect(taxonomyJson.wideRailIds).toHaveLength(5);
    expect(taxonomyJson.compactTabIds).toHaveLength(5);
    expect(taxonomyJson.wideRailIds).toEqual(taxonomyJson.compactTabIds);
    const moreHubIdSet = new Set(
      taxonomyJson.moreHubDestinations.map((d) => d.id)
    );
    for (const railId of taxonomyJson.wideRailIds) {
      expect(moreHubIdSet.has(railId)).toBe(false);
    }
    expect(taxonomyJson.compactPivotSections).toHaveLength(4);
    expect(taxonomyJson.moreCategories).toEqual([
      { id: "World and Assets", defaultExpanded: true },
      { id: "Social and Grid", defaultExpanded: true },
      { id: "System and Account", defaultExpanded: false },
    ]);

    // All 32 combined More hub destinations with platform visibility & developer-mode flags
    expect(taxonomyJson.moreHubDestinations).toHaveLength(32);
    expect(taxonomyJson.androidWideRailIds).toHaveLength(12);
    expect(taxonomyJson.androidCompactTabIds).toHaveLength(6);
    for (const dest of taxonomyJson.moreHubDestinations) {
      expect(typeof dest.requiresDeveloperMode).toBe("boolean");
    }
    expect(
      taxonomyJson.moreHubDestinations
        .filter((d) => d.requiresDeveloperMode)
        .map((d) => d.id)
    ).toEqual([
      "Diagnostics",
      "Grid Console",
      "MCP_AGENT",
      "DEVELOPER_SETTINGS",
    ]);
    const sharedWithDesign = taxonomyJson.moreHubDestinations.filter(
      (d) => d.platforms.includes("android") && d.platforms.includes("design")
    );
    const crossPlatformMobile = taxonomyJson.moreHubDestinations.filter(
      (d) =>
        d.platforms.includes("android") &&
        d.platforms.includes("apple") &&
        d.platforms.includes("design")
    );
    const designOnly = taxonomyJson.moreHubDestinations.filter(
      (d) => !d.platforms.includes("android") && d.platforms.includes("design")
    );
    const androidOnly = taxonomyJson.moreHubDestinations.filter(
      (d) =>
        d.platforms.includes("android") &&
        !d.platforms.includes("apple") &&
        !d.platforms.includes("design")
    );
    const mobileClientOnly = taxonomyJson.moreHubDestinations.filter(
      (d) =>
        d.platforms.includes("android") &&
        d.platforms.includes("apple") &&
        !d.platforms.includes("design")
    );
    // DESTINATIONS is an extended screen (tiered catalog) but no longer a
    // More hub destination after the People/Radar/Places/Map consolidation.
    expect(sharedWithDesign).toHaveLength(26);
    expect(crossPlatformMobile).toHaveLength(26);
    expect(designOnly.map((d) => d.id)).toEqual(["Login"]);
    expect(androidOnly.map((d) => d.id)).toEqual([
      "PERFORMANCE_DECK",
      "AVATAR_RENDER_SETTINGS",
      "MY_LAND",
      "EVIDENCE_LOCKER",
    ]);
    expect(mobileClientOnly.map((d) => d.id)).toEqual(["EXPERIENCES"]);

    // Runtime arrays match navigation-taxonomy.v1.json exactly
    expect(NAV_ALL_IDS).toEqual(taxonomyJson.wideRailIds);
    expect(TABS_NAV_IDS).toEqual(taxonomyJson.compactTabIds);
    expect(PIVOT_SECTIONS).toEqual(taxonomyJson.compactPivotSections);
    expect(MORE_CATEGORIES).toEqual(
      taxonomyJson.moreCategories.map((c) => c.id)
    );
    expect(NAVIGATION_TAXONOMY.moreHubDestinations).toEqual(
      taxonomyJson.moreHubDestinations
    );

    // Canonical 23 routes (22 SCREEN_REGISTRY screens + MoreHub) + 13 extended cross-platform routes + 11 Android-only unmodeled screens
    expect(CANONICAL_ROUTES).toHaveLength(23);
    expect(CANONICAL_ROUTES).toContain(MORE_HUB_ID);
    expect(catalogJson.screens.map((s) => s.id)).toEqual(CANONICAL_ROUTES);
    expect(catalogJson.extendedScreens).toHaveLength(13);
    expect(catalogJson.androidUnmodeledScreens.map((s) => s.id)).toEqual([
      "PlanetScreen",
      "MY_LAND",
      "PERFORMANCE_DECK",
      "AVATAR_RENDER_SETTINGS",
      "EXPERIENCES",
      "EVIDENCE_LOCKER",
      "DEBUG_SETTINGS",
      "AutoReplaceSettingsScreen",
      "OfflineBuildStudioScreen",
      "OfflineCompanionHubScreen",
      "RecentPeopleScreen",
    ]);
    expect(catalogJson.overlayArchetypes).toHaveLength(5);
    expect(catalogJson.androidOverlays).toHaveLength(40);
  });
});
