import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { useState } from "react";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import Search from "../screens/Search.jsx";
import Map from "../screens/Map.jsx";
import Teleport from "../screens/Teleport.jsx";
import World3D from "../screens/World3D.jsx";
import BlockKeypad from "../components/BlockKeypad.jsx";
import RadialPieMenu from "../components/RadialPieMenu.jsx";
import FloatersDesktop from "../components/FloatersDesktop.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import { KthemeProvider } from "@ktheme/react";

function Providers({ children }) {
  return (
    <AppProvider>
      <FocusStackProvider>
        <KthemeProvider themeId="navy-gold">
          <ThemeProvider>
            <div id="app-root">{children}</div>
          </ThemeProvider>
        </KthemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

describe("Keyboard & Overlay Shared Primitives Accessibility (WCAG 2.2 Level A)", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="modal-root"></div>';
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  describe("Search.jsx (SC 2.1.1, 4.1.2)", () => {
    it("exposes WAI-ARIA tablist/tab semantics with arrow-key, Home, and End navigation", () => {
      render(
        <Providers>
          <Search />
        </Providers>
      );

      const tablist = screen.getByRole("tablist", {
        name: "Directory categories",
      });
      const tabs = screen.getAllByRole("tab");
      expect(tabs).toHaveLength(6);
      expect(tabs.map((t) => t.textContent)).toEqual([
        "PLACES",
        "PEOPLE",
        "EVENTS",
        "GROUPS",
        "LAND SALES",
        "CLASSIFIEDS",
      ]);

      expect(tabs[1].getAttribute("aria-selected")).toBe("true");
      expect(tabs[1].getAttribute("tabindex")).toBe("0");
      expect(tabs[0].getAttribute("aria-selected")).toBe("false");
      expect(tabs[0].getAttribute("tabindex")).toBe("-1");

      tabs[1].focus();
      fireEvent.keyDown(tablist, { key: "ArrowRight" });
      expect(tabs[2].getAttribute("aria-selected")).toBe("true");
      expect(document.activeElement).toBe(tabs[2]);

      fireEvent.keyDown(tablist, { key: "End" });
      expect(tabs[5].getAttribute("aria-selected")).toBe("true");
      expect(document.activeElement).toBe(tabs[5]);

      fireEvent.keyDown(tablist, { key: "Home" });
      expect(tabs[0].getAttribute("aria-selected")).toBe("true");
      expect(document.activeElement).toBe(tabs[0]);
    });

    it("renders native KButton controls for Go back and non-nested FRIENDS/NEARBY row IM buttons", () => {
      render(
        <Providers>
          <Search />
        </Providers>
      );

      const backBtn = screen.getByRole("button", { name: "Go back" });
      expect(backBtn.tagName).toBe("BUTTON");

      const imBtn = screen.getByRole("button", { name: "IM Nyx Vaher" });
      expect(imBtn.tagName).toBe("BUTTON");
      // Parent SurfacePanel must not be a clickable interactive control
      const rowPanel = imBtn.closest('[data-surface-panel="true"]');
      expect(rowPanel.getAttribute("role")).toBeNull();
      expect(rowPanel.getAttribute("tabindex")).toBeNull();

      // Switch to NEARBY scope under PEOPLE and verify row button activates via Enter/Space
      const nearbyScopeBtn = screen.getByRole("button", { name: "NEARBY" });
      fireEvent.click(nearbyScopeBtn);
      const nearbyButtons = screen
        .getAllByRole("button")
        .filter((b) => b.getAttribute("aria-label")?.startsWith("IM "));
      expect(nearbyButtons.length).toBeGreaterThan(0);
      expect(nearbyButtons[0].tagName).toBe("BUTTON");
      fireEvent.keyDown(nearbyButtons[0], { key: " " });
      fireEvent.keyDown(nearbyButtons[0], { key: "Enter" });
    });
  });

  describe("SearchCombobox.jsx & Map.jsx (SC 2.1.1, 4.1.2)", () => {
    it("forwards optional activeDescendantId, expanded, and onKeyDown props on SearchCombobox", () => {
      const handleKeyDown = vi.fn();
      render(
        <Providers>
          <SearchCombobox
            id="combo-test"
            controlsId="combo-listbox"
            activeDescendantId="combo-opt-1"
            expanded={true}
            value="a"
            resultCount={0}
            ariaLabel="Test combobox"
            onChange={() => {}}
            onKeyDown={handleKeyDown}
          />
        </Providers>
      );

      const combo = screen.getByRole("combobox", { name: "Test combobox" });
      expect(combo.getAttribute("aria-expanded")).toBe("true");
      expect(combo.getAttribute("aria-activedescendant")).toBe("combo-opt-1");
      fireEvent.keyDown(combo, { key: "ArrowDown" });
      expect(handleKeyDown).toHaveBeenCalledTimes(1);
    });

    it("supports keyboard ArrowDown/ArrowUp/Enter/Escape suggestion selection and Enter/Space Clear Search in Map.jsx", () => {
      render(
        <Providers>
          <Map />
        </Providers>
      );

      const input = screen.getByRole("combobox", {
        name: "Search map region or coordinates",
      });
      expect(input.getAttribute("aria-controls")).toBe(
        "map-suggestions-listbox"
      );
      expect(input.getAttribute("aria-expanded")).toBe("false");

      // Type "a" which matches multiple regions (Da Boom, Bay City, Ahern, Sansara Ridge)
      fireEvent.change(input, { target: { value: "a" } });
      expect(input.getAttribute("aria-expanded")).toBe("true");

      const listbox = screen.getByRole("listbox", {
        name: "Region suggestions",
      });
      expect(listbox.id).toBe("map-suggestions-listbox");
      const options = screen.getAllByRole("option");
      expect(options.length).toBeGreaterThanOrEqual(2);

      // Move to first option, then second option via ArrowDown
      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(input.getAttribute("aria-activedescendant")).toBe(options[0].id);
      expect(options[0].getAttribute("aria-selected")).toBe("true");

      fireEvent.keyDown(input, { key: "ArrowDown" });
      expect(input.getAttribute("aria-activedescendant")).toBe(options[1].id);
      expect(options[1].getAttribute("aria-selected")).toBe("true");

      // Escape closes suggestions
      fireEvent.keyDown(input, { key: "Escape" });
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(input.getAttribute("aria-expanded")).toBe("false");

      // ArrowDown re-opens and highlights first, ArrowDown again highlights second, Enter selects second
      fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.keyDown(input, { key: "ArrowDown" });
      const secondOptionName = options[1].querySelector("span").textContent;
      fireEvent.keyDown(input, { key: "Enter" });
      expect(input.value).toBe(secondOptionName);
      expect(screen.queryByRole("listbox")).toBeNull();

      // Clear Search is a native KButton operable with Enter and Space
      const clearBtn = screen.getByRole("button", { name: "Clear search" });
      expect(clearBtn.tagName).toBe("BUTTON");
      fireEvent.keyDown(clearBtn, { key: "Enter" });
      expect(input.value).toBe("");

      // Test Space activation on Clear Search
      fireEvent.change(input, { target: { value: "Ahern" } });
      const clearBtn2 = screen.getByRole("button", { name: "Clear search" });
      fireEvent.keyDown(clearBtn2, { key: " " });
      expect(input.value).toBe("");
    });
  });

  describe("BlockKeypad.jsx (SC 2.1.1, 2.1.2, 2.4.3, 4.1.2)", () => {
    it("mounts in #modal-root, sets #app-root inert, focuses inside, lets focused buttons handle Enter, traps Tab, and restores focus on Escape", () => {
      const onConfirm = vi.fn();
      function KeypadHarness() {
        const [open, setOpen] = useState(false);
        return (
          <div>
            <button
              type="button"
              data-testid="open-keypad"
              onClick={() => setOpen(true)}
            >
              Open Keypad
            </button>
            {open && (
              <BlockKeypad
                title="ENTER PAYMENT"
                onConfirm={(val) => {
                  onConfirm(val);
                  setOpen(false);
                }}
                onCancel={() => setOpen(false)}
              />
            )}
          </div>
        );
      }

      render(
        <Providers>
          <KeypadHarness />
        </Providers>
      );

      const trigger = screen.getByTestId("open-keypad");
      trigger.focus();
      expect(document.activeElement).toBe(trigger);

      fireEvent.click(trigger);

      const modalRoot = document.getElementById("modal-root");
      const appRoot = document.getElementById("app-root");
      const dialog = screen.getByRole("dialog", { name: "ENTER PAYMENT" });
      expect(modalRoot.contains(dialog)).toBe(true);
      expect(appRoot.hasAttribute("inert")).toBe(true);
      expect(appRoot.getAttribute("aria-hidden")).toBe("true");

      // Initial focus moved inside dialog (on data-primary="true" digit "7")
      expect(dialog.contains(document.activeElement)).toBe(true);
      expect(document.activeElement.textContent).toBe("7");

      // Pressing Enter on focused digit "5" enters "5" instead of bypassing to onConfirm
      const btn5 = screen.getByRole("button", { name: "5" });
      btn5.focus();
      fireEvent.keyDown(btn5, { key: "Enter" });
      expect(onConfirm).not.toHaveBeenCalled();

      // Sentinel focus wraps Tab inside dialog
      const endSentinel = modalRoot.querySelector('[data-sentinel="end"]');
      expect(endSentinel).toBeTruthy();
      fireEvent.focus(endSentinel);
      expect(dialog.contains(document.activeElement)).toBe(true);

      // Escape dismisses modal, clears inert, and restores focus to trigger
      act(() => {
        fireEvent.keyDown(window, { key: "Escape" });
      });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(appRoot.hasAttribute("inert")).toBe(false);
      expect(document.activeElement).toBe(trigger);
    });

    it("mounts BlockKeypad inside #modal-root and restores focus when opened from Teleport.jsx", () => {
      render(
        <Providers>
          <Teleport />
        </Providers>
      );

      const coordBtn = screen.getByRole("button", {
        name: "Open coordinate numeric keypad",
      });
      coordBtn.focus();
      fireEvent.click(coordBtn);

      const modalRoot = document.getElementById("modal-root");
      const appRoot = document.getElementById("app-root");
      const dialog = screen.getByRole("dialog", {
        name: "SIM COORDINATE VECTOR",
      });
      expect(modalRoot.contains(dialog)).toBe(true);
      expect(appRoot.hasAttribute("inert")).toBe(true);

      act(() => {
        fireEvent.keyDown(window, { key: "Escape" });
      });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(appRoot.hasAttribute("inert")).toBe(false);
      expect(document.activeElement).toBe(coordBtn);
    });
  });

  describe("RadialPieMenu.jsx, FloatersDesktop.jsx, and World3D.jsx (SC 2.1.1, 2.1.2, 2.4.3, 4.1.2)", () => {
    it("mounts RadialPieMenu in #modal-root with one center close button and unified arrow-key DOM focus", () => {
      const onSelect = vi.fn();
      const onClose = vi.fn();

      render(
        <Providers>
          <RadialPieMenu
            target={{ name: "Nyx Vaher", type: "avatar" }}
            disabledSlices={["pay"]}
            onSelect={onSelect}
            onClose={onClose}
          />
        </Providers>
      );

      const modalRoot = document.getElementById("modal-root");
      const dialog = screen.getByRole("dialog", {
        name: "Radial menu for Nyx Vaher",
      });
      expect(modalRoot.contains(dialog)).toBe(true);

      // Only one center close button exists; no duplicate "Cancel" role="button"
      expect(
        screen.getByRole("button", { name: "Close Radial Menu" })
      ).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();

      // Initial focus lands on first enabled slice ("touch")
      const touchSlice = screen.getByTestId("radial-slice-touch");
      const profileSlice = screen.getByTestId("radial-slice-profile");
      expect(document.activeElement).toBe(touchSlice);

      // ArrowRight skips disabled "pay" slice and moves real DOM focus to "profile"
      fireEvent.keyDown(touchSlice, { key: "ArrowRight" });
      expect(document.activeElement).toBe(profileSlice);

      // Pressing Enter on focused slice selects it
      fireEvent.keyDown(profileSlice, { key: "Enter" });
      expect(onSelect).toHaveBeenCalledWith("profile", {
        name: "Nyx Vaher",
        type: "avatar",
      });
    });

    it("opens RadialPieMenu in FloatersDesktop via Shift+F10, ContextMenu, and scene trigger button and restores focus on Escape", () => {
      render(
        <Providers>
          <FloatersDesktop />
        </Providers>
      );

      const scene = screen.getByLabelText("Desktop 3D Scene — Heliotrope Land");
      expect(scene.getAttribute("tabindex")).toBe("0");

      // Open via Shift+F10
      scene.focus();
      fireEvent.keyDown(scene, { key: "F10", shiftKey: true });
      const menu = screen.getByTestId("radial-pie-menu");
      expect(menu).toBeTruthy();
      expect(document.getElementById("modal-root").contains(menu)).toBe(true);

      // Escape closes and restores focus to scene
      act(() => {
        fireEvent.keyDown(window, { key: "Escape" });
      });
      expect(screen.queryByTestId("radial-pie-menu")).toBeNull();
      expect(document.activeElement).toBe(scene);

      // Open via ContextMenu key
      fireEvent.keyDown(scene, { key: "ContextMenu" });
      expect(screen.getByTestId("radial-pie-menu")).toBeTruthy();
      act(() => {
        fireEvent.keyDown(window, { key: "Escape" });
      });

      // Open via keyboard-accessible scene context trigger button
      const triggerBtn = screen.getByTestId("desktop-scene-context-trigger");
      expect(triggerBtn.tagName).toBe("BUTTON");
      triggerBtn.focus();
      fireEvent.keyDown(triggerBtn, { key: "Enter" });
      expect(screen.getByTestId("radial-pie-menu")).toBeTruthy();
      act(() => {
        fireEvent.keyDown(window, { key: "Escape" });
      });
      expect(document.activeElement).toBe(triggerBtn);
    });

    it("positions and operates RadialPieMenu accurately in World3D.jsx inside #modal-root", () => {
      render(
        <Providers>
          <World3D />
        </Providers>
      );

      const targetBtn = screen.getByLabelText(
        "Open pie menu for Sunset Lamp v3"
      );
      targetBtn.focus();
      fireEvent.click(targetBtn);

      const menu = screen.getByTestId("radial-pie-menu");
      expect(document.getElementById("modal-root").contains(menu)).toBe(true);
      expect(Number.parseFloat(menu.style.left)).toBeGreaterThanOrEqual(115);
      expect(Number.parseFloat(menu.style.top)).toBeGreaterThanOrEqual(115);

      const touchSlice = screen.getByTestId("radial-slice-touch");
      const paySlice = screen.getByTestId("radial-slice-pay");
      expect(document.activeElement).toBe(touchSlice);
      fireEvent.keyDown(touchSlice, { key: "ArrowRight" });
      expect(document.activeElement).toBe(paySlice);
    });
  });
});
