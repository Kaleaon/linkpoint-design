import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { useState } from "react";
import WorldToolsMenu, {
  MAX_PRIMARY_ACTIONS,
  TOOLS_MENU_CATEGORIES,
} from "./WorldToolsMenu.jsx";
import WornHudPanel from "./WornHudPanel.jsx";
import {
  WORLD_HUD_DRAWER_CONTRACT,
  WORLD_HUD_DRAWERS,
  QUICK_PREFS_SECONDARY_SECTIONS,
  HudDrawerSection,
  QuickPrefsDrawer,
  PlacesDrawer,
  PhototoolsDrawer,
  PoserDrawer,
  WorldAoDrawer,
} from "./WorldHudDrawerShell.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";

const mockTheme = {
  V: {
    pri: "#00f0ff",
    onpri: "#000000",
    surf: "#111111",
    surf2: "#222222",
    outv: "#333333",
    ink: "#ffffff",
    ink2: "#aaaaaa",
    bg: "#000000",
    err: "#ff5566",
    rs: "4px",
    rl: "8px",
  },
  t: { font: "sans-serif", dfont: "monospace" },
};

function renderWithTheme(ui) {
  return render(
    <ThemeContext.Provider value={mockTheme}>{ui}</ThemeContext.Provider>
  );
}

describe("WorldToolsMenu", () => {
  it("caps Quick Tools at 6 actions, collapses all 4 workflow categories by default, and opens Teleport History sub-panel", () => {
    expect(TOOLS_MENU_CATEGORIES).toHaveLength(4);
    expect(TOOLS_MENU_CATEGORIES.map((c) => c.label)).toEqual([
      "Camera & Photo",
      "Avatar & Appearance",
      "Navigation & World",
      "Diagnostics",
    ]);
    const totalTools = TOOLS_MENU_CATEGORIES.reduce(
      (sum, c) => sum + c.tools.length,
      0
    );
    expect(totalTools).toBe(12);

    const onSelectTool = vi.fn();
    const onTeleport = vi.fn();
    const { rerender } = renderWithTheme(
      <WorldToolsMenu
        activeDrawer="Phototools"
        onSelectTool={onSelectTool}
        onTeleport={onTeleport}
      />
    );

    const quickToolsSection = screen.getByTestId("world-tools-quick-tools");
    const quickButtons = within(quickToolsSection).getAllByRole("button");
    expect(quickButtons.length).toBeLessThanOrEqual(MAX_PRIMARY_ACTIONS);
    expect(quickButtons.length).toBe(6);

    expect(screen.getByTestId("tools-category-camera_photo")).toBeTruthy();
    expect(screen.getByTestId("tools-category-avatar_appearance")).toBeTruthy();
    expect(screen.getByTestId("tools-category-navigation_world")).toBeTruthy();
    expect(screen.queryByTestId("tools-category-diagnostics")).toBeNull();

    // Enabling Developer Mode reveals the Diagnostics category
    rerender(
      <ThemeContext.Provider value={mockTheme}>
        <WorldToolsMenu
          activeDrawer="Phototools"
          onSelectTool={onSelectTool}
          onTeleport={onTeleport}
          developerMode={true}
        />
      </ThemeContext.Provider>
    );
    expect(screen.getByTestId("tools-category-diagnostics")).toBeTruthy();

    // All 4 category accordions start collapsed with accurate counts
    for (const category of TOOLS_MENU_CATEGORIES) {
      const toggle = screen.getByTestId(
        `tools-accordion-toggle-${category.id}`
      );
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      expect(toggle.style.minHeight).toBe("44px");
      expect(
        screen.getByTestId(`tools-accordion-count-${category.id}`).textContent
      ).toBe(String(category.tools.length));
    }

    // Active drawer category shows active-override badge while collapsed
    expect(
      screen.getByTestId("tools-accordion-active-camera_photo")
    ).toBeTruthy();
    expect(
      screen.queryByTestId("tools-accordion-active-diagnostics")
    ).toBeNull();

    // Quick Tools Phototools button works immediately without expanding accordion
    fireEvent.click(screen.getByTestId("tool-phototools"));
    expect(onSelectTool).toHaveBeenCalledWith(
      expect.objectContaining({ id: "phototools", drawerId: "Phototools" })
    );

    // Teleport History is hidden until Navigation & World is expanded
    expect(screen.queryByTestId("tool-teleport-history")).toBeNull();
    fireEvent.click(
      screen.getByTestId("tools-accordion-toggle-navigation_world")
    );
    expect(
      screen
        .getByTestId("tools-accordion-toggle-navigation_world")
        .getAttribute("aria-expanded")
    ).toBe("true");

    fireEvent.click(screen.getByTestId("tool-teleport-history"));
    expect(screen.getByTestId("tools-teleport-history-panel")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Teleport to Heliotrope"));
    expect(onTeleport).toHaveBeenCalledWith(
      expect.objectContaining({ region: "Heliotrope" })
    );
  });
});

describe("WornHudPanel", () => {
  const sampleHuds = [
    { id: "ao", name: "Vista AO", attach: "top left", w: 120, h: 40 },
    { id: "meter", name: "Combat Meter", attach: "top right", w: 124, h: 40 },
  ];

  it("renders structured HUD rows with visibility switch, Adjust, and Detach actions >= 44px", () => {
    const onToggleVisibility = vi.fn();
    const onAdjust = vi.fn();
    const onDetach = vi.fn();

    renderWithTheme(
      <WornHudPanel
        huds={sampleHuds}
        hudOn={{ ao: true, meter: false }}
        onToggleVisibility={onToggleVisibility}
        onAdjust={onAdjust}
        onDetach={onDetach}
      />
    );

    const visToggle = screen.getByTestId("worn-hud-visibility-ao");
    const adjustBtn = screen.getByTestId("worn-hud-adjust-ao");
    const detachBtn = screen.getByTestId("worn-hud-detach-ao");

    expect(visToggle.getAttribute("role")).toBe("switch");
    expect(visToggle.getAttribute("aria-checked")).toBe("true");
    expect(visToggle.style.minHeight).toBe("44px");
    expect(adjustBtn.style.minHeight).toBe("44px");
    expect(detachBtn.style.minHeight).toBe("44px");

    fireEvent.click(visToggle);
    expect(onToggleVisibility).toHaveBeenCalledWith("ao");

    fireEvent.click(adjustBtn);
    expect(onAdjust).toHaveBeenCalledWith(sampleHuds[0]);

    fireEvent.click(detachBtn);
    expect(onDetach).toHaveBeenCalledWith(sampleHuds[0]);
  });
});

describe("WorldHudDrawerShell & all 5 World HUD drawers", () => {
  const drawerCases = [
    ["QuickPrefs", QuickPrefsDrawer],
    ["Places", PlacesDrawer],
    ["Phototools", PhototoolsDrawer],
    ["Poser", PoserDrawer],
    ["WorldAo", WorldAoDrawer],
  ];

  it("registers all 5 canonical World HUD drawers", () => {
    expect(Object.keys(WORLD_HUD_DRAWERS)).toEqual([
      "QuickPrefs",
      "Places",
      "Phototools",
      "Poser",
      "WorldAo",
    ]);
  });

  it.each(drawerCases)(
    "%s drawer adopts shared header height, viewport height cap, and collapse toggle",
    (drawerId, DrawerComponent) => {
      const onClose = vi.fn();
      renderWithTheme(<DrawerComponent onClose={onClose} />);

      const shell = screen.getByTestId(`hud-drawer-${drawerId}`);
      const header = screen.getByTestId(`hud-drawer-header-${drawerId}`);
      const collapseBtn = screen.getByTestId(`hud-drawer-collapse-${drawerId}`);
      const closeBtn = screen.getByTestId(`hud-drawer-close-${drawerId}`);

      expect(shell.getAttribute("data-drawer-shell")).toBe("true");
      expect(shell.style.maxHeight).toBe(
        WORLD_HUD_DRAWER_CONTRACT.viewportHeightCap
      );
      expect(header.style.minHeight).toBe(
        WORLD_HUD_DRAWER_CONTRACT.headerHeight
      );
      expect(collapseBtn.getAttribute("aria-expanded")).toBe("true");
      expect(collapseBtn.style.minHeight).toBe("44px");
      expect(closeBtn.style.minHeight).toBe("44px");
      expect(screen.getByTestId(`hud-drawer-body-${drawerId}`)).toBeTruthy();

      fireEvent.click(collapseBtn);
      expect(collapseBtn.getAttribute("aria-expanded")).toBe("false");
      expect(shell.style.maxHeight).toBe(
        WORLD_HUD_DRAWER_CONTRACT.headerHeight
      );
      expect(screen.queryByTestId(`hud-drawer-body-${drawerId}`)).toBeNull();

      fireEvent.click(closeBtn);
      expect(onClose).toHaveBeenCalledTimes(1);
    }
  );

  it("supports collapsible HudDrawerSection accordions with aria-expanded, aria-controls, and 44px touch targets", () => {
    const onToggle = vi.fn();
    renderWithTheme(
      <HudDrawerSection
        title="LookAt Privacy"
        sectionId="lookat-test"
        summary="Standard broadcast"
        collapsible
        defaultExpanded={false}
        onToggle={onToggle}
      >
        <div data-testid="lookat-test-body">LookAt controls</div>
      </HudDrawerSection>
    );

    const toggleBtn = screen.getByTestId(
      "hud-drawer-section-toggle-lookat-test"
    );
    expect(toggleBtn.getAttribute("aria-expanded")).toBe("false");
    expect(toggleBtn.getAttribute("aria-controls")).toBe(
      "hud-drawer-section-body-lookat-test"
    );
    expect(toggleBtn.style.minHeight).toBe("44px");
    expect(screen.queryByTestId("lookat-test-body")).toBeNull();

    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute("aria-expanded")).toBe("true");
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(screen.getByTestId("lookat-test-body")).toBeTruthy();
  });

  it("pins QuickPrefsDrawer essentials open and collapses secondary groups by default", () => {
    const onToggle = vi.fn();
    const onOpenHudLayout = vi.fn();
    renderWithTheme(
      <QuickPrefsDrawer onToggle={onToggle} onOpenHudLayout={onOpenHudLayout} />
    );

    // Pinned essentials and HUD layout row are immediately visible
    expect(screen.getByLabelText("Toggle Privacy Shield")).toBeTruthy();
    expect(screen.getByLabelText("Toggle Master Mute")).toBeTruthy();
    expect(screen.getByLabelText("Draw distance 96 m")).toBeTruthy();
    expect(screen.getByTestId("quick-prefs-hud-layout-row")).toBeTruthy();

    // All secondary sections start collapsed with 44px headers
    for (const id of QUICK_PREFS_SECONDARY_SECTIONS) {
      const toggle = screen.getByTestId(`hud-drawer-section-toggle-${id}`);
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      expect(toggle.style.minHeight).toBe("44px");
      expect(screen.queryByTestId(`hud-drawer-section-body-${id}`)).toBeNull();
    }

    // Expanding LookAt Privacy reveals its controls and wires callbacks
    fireEvent.click(
      screen.getByTestId("hud-drawer-section-toggle-lookat-privacy")
    );
    const hideLookAtBtn = screen.getByLabelText("Hide LookAt from others");
    fireEvent.click(hideLookAtBtn);
    expect(onToggle).toHaveBeenCalledWith("hideLookAt");

    // HUD Layout row triggers callback
    fireEvent.click(screen.getByTestId("quick-prefs-hud-layout-row"));
    expect(onOpenHudLayout).toHaveBeenCalledTimes(1);
  });

  it("PhototoolsDrawer folds advanced groups into collapsed-by-default accordions with active-override indicators", () => {
    const onAction = vi.fn();
    renderWithTheme(<PhototoolsDrawer onAction={onAction} />);

    // Primary controls remain visible on initial open
    expect(screen.getByLabelText("Sky preset Sunset")).toBeTruthy();
    expect(screen.getByLabelText("Capture Snapshot")).toBeTruthy();

    // Advanced accordions start collapsed with no active-override indicator
    const atmosphereToggle = screen.getByTestId(
      "phototools-accordion-toggle-atmosphere"
    );
    const gradingToggle = screen.getByTestId(
      "phototools-accordion-toggle-grading"
    );
    expect(atmosphereToggle.getAttribute("aria-expanded")).toBe("false");
    expect(gradingToggle.getAttribute("aria-expanded")).toBe("false");
    expect(atmosphereToggle.style.minHeight).toBe("44px");
    expect(gradingToggle.style.minHeight).toBe("44px");
    expect(screen.queryByTestId("phototools-weather-rain")).toBeNull();
    expect(
      screen.queryByTestId("phototools-accordion-active-atmosphere")
    ).toBeNull();

    // Expand Atmosphere & Weather, pick non-default Rain, collapse, and verify active badge
    fireEvent.click(atmosphereToggle);
    expect(atmosphereToggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByTestId("phototools-weather-rain"));
    expect(onAction).toHaveBeenCalledWith("Weather set to Rain");

    fireEvent.click(atmosphereToggle);
    expect(atmosphereToggle.getAttribute("aria-expanded")).toBe("false");
    expect(
      screen.getByTestId("phototools-accordion-active-atmosphere")
    ).toBeTruthy();
  });

  it("mounts WornHudPanel and WorldToolsMenu in #modal-root with Escape dismissal and sub-panel focus management", () => {
    function ModalHarness() {
      const [mode, setMode] = useState(null);
      return (
        <FocusStackProvider>
          <ThemeContext.Provider value={mockTheme}>
            <div id="app-root">
              <button
                type="button"
                data-testid="open-worn-huds"
                onClick={() => setMode("huds")}
              >
                Worn HUDs
              </button>
              <button
                type="button"
                data-testid="open-tools-menu"
                onClick={() => setMode("tools")}
              >
                World Tools
              </button>
            </div>
            <div id="modal-root" />
            {mode === "huds" ? (
              <WornHudPanel
                huds={[
                  {
                    id: "ao",
                    name: "Vista AO",
                    attach: "top left",
                    w: 120,
                    h: 40,
                  },
                ]}
                hudOn={{ ao: true }}
                onClose={() => setMode(null)}
              />
            ) : null}
            {mode === "tools" ? (
              <WorldToolsMenu onClose={() => setMode(null)} />
            ) : null}
          </ThemeContext.Provider>
        </FocusStackProvider>
      );
    }

    render(<ModalHarness />);
    const modalRoot = document.getElementById("modal-root");
    const appRoot = document.getElementById("app-root");

    // 1. WornHudPanel modal dialog
    const hudsTrigger = screen.getByTestId("open-worn-huds");
    hudsTrigger.focus();
    fireEvent.click(hudsTrigger);

    const hudsDialogs = within(modalRoot).getAllByRole("dialog");
    expect(hudsDialogs).toHaveLength(1);
    expect(hudsDialogs[0].getAttribute("aria-modal")).toBe("true");
    expect(hudsDialogs[0].getAttribute("aria-label")).toBe("Worn HUDs");
    expect(screen.getByTestId("worn-hud-panel-backdrop").style.position).toBe(
      "fixed"
    );
    expect(appRoot.hasAttribute("inert")).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.queryByTestId("worn-hud-panel")).toBeNull();
    expect(appRoot.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(hudsTrigger);

    // 2. WorldToolsMenu modal dialog + Teleport History layered Escape & focus
    const toolsTrigger = screen.getByTestId("open-tools-menu");
    toolsTrigger.focus();
    fireEvent.click(toolsTrigger);

    const toolsDialogs = within(modalRoot).getAllByRole("dialog");
    expect(toolsDialogs).toHaveLength(1);
    expect(toolsDialogs[0].getAttribute("aria-modal")).toBe("true");
    expect(screen.getByTestId("world-tools-menu-backdrop").style.position).toBe(
      "fixed"
    );

    fireEvent.click(
      screen.getByTestId("tools-accordion-toggle-navigation_world")
    );
    fireEvent.click(screen.getByTestId("tool-teleport-history"));
    expect(screen.getByTestId("tools-teleport-history-panel")).toBeTruthy();
    expect(document.activeElement).toBe(
      screen.getByTestId("tools-subpanel-back")
    );

    // First Escape returns from Teleport History to main tools list without closing sheet
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.queryByTestId("tools-teleport-history-panel")).toBeNull();
    expect(screen.getByTestId("world-tools-menu")).toBeTruthy();

    // Second Escape closes WorldToolsMenu and restores focus to trigger
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.queryByTestId("world-tools-menu")).toBeNull();
    expect(document.activeElement).toBe(toolsTrigger);
  });

  it.each(drawerCases)(
    "%s drawer mounts in #modal-root as non-modal (keeping #app-root interactive), closes on Escape, and restores trigger focus",
    (drawerId, DrawerComponent) => {
      function DrawerHarness() {
        const [open, setOpen] = useState(false);
        return (
          <FocusStackProvider>
            <ThemeContext.Provider value={mockTheme}>
              <div id="app-root">
                <button
                  type="button"
                  data-testid={`open-${drawerId}`}
                  onClick={() => setOpen(true)}
                >
                  Open {drawerId}
                </button>
              </div>
              <div id="modal-root" />
              {open ? <DrawerComponent onClose={() => setOpen(false)} /> : null}
            </ThemeContext.Provider>
          </FocusStackProvider>
        );
      }

      render(<DrawerHarness />);
      const trigger = screen.getByTestId(`open-${drawerId}`);
      const appRoot = document.getElementById("app-root");
      const modalRoot = document.getElementById("modal-root");

      trigger.focus();
      fireEvent.click(trigger);

      expect(
        within(modalRoot).getByTestId(`hud-drawer-${drawerId}`)
      ).toBeTruthy();
      expect(appRoot.hasAttribute("inert")).toBe(false);
      expect(appRoot.hasAttribute("aria-hidden")).toBe(false);
      expect(
        modalRoot.querySelectorAll('[data-sentinel="start"]')
      ).toHaveLength(0);

      act(() => {
        fireEvent.keyDown(window, { key: "Escape" });
      });
      expect(screen.queryByTestId(`hud-drawer-${drawerId}`)).toBeNull();
      expect(document.activeElement).toBe(trigger);
    }
  );
});
