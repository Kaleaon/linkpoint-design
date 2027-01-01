import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { useState } from "react";
import WorldActionSheet, { MAX_PRIMARY_ACTIONS } from "./WorldActionSheet.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";

const mockTheme = {
  V: {
    pri: "#00f0ff",
    onpri: "#000000",
    priC: "#00f0ff",
    onpriC: "#000000",
    surf: "#111111",
    surf2: "#222222",
    outv: "#333333",
    ink: "#ffffff",
    ink2: "#aaaaaa",
    bg: "#000000",
    err: "#ff5566",
    rs: "4px",
    rl: "8px",
    z: {
      overlay: 100,
      modal: 500,
    },
  },
  t: { font: "sans-serif", dfont: "monospace" },
};

function renderWithTheme(ui) {
  return render(
    <div id="app-root">
      <FocusStackProvider>
        <ThemeContext.Provider value={mockTheme}>{ui}</ThemeContext.Provider>
      </FocusStackProvider>
    </div>
  );
}

describe("WorldActionSheet progressive disclosure", () => {
  it("shows at most 6 top-level primary actions for object targets and keeps secondary accordions collapsed", () => {
    renderWithTheme(
      <WorldActionSheet target={{ name: "Sunset Lamp v3", type: "object" }} />
    );

    const primaryGrid = screen.getByTestId("world-action-sheet-primary");
    const primaryButtons = within(primaryGrid).getAllByRole("button");
    expect(primaryButtons.length).toBeLessThanOrEqual(MAX_PRIMARY_ACTIONS);
    expect(primaryButtons.length).toBe(6);

    for (const btn of primaryButtons) {
      expect(btn.style.minHeight).toBe("44px");
    }

    const buildToggle = screen.getByTestId(
      "action-accordion-toggle-build_inventory"
    );
    const dangerToggle = screen.getByTestId(
      "action-accordion-toggle-danger_moderation"
    );
    const detailsToggle = screen.getByTestId("action-accordion-toggle-details");

    expect(buildToggle.getAttribute("aria-expanded")).toBe("false");
    expect(dangerToggle.getAttribute("aria-expanded")).toBe("false");
    expect(detailsToggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("action-delete")).toBeNull();
  });

  it("shows at most 6 top-level primary actions for avatar targets with Moderation and ARC accordions collapsed", () => {
    const onAction = vi.fn();
    renderWithTheme(
      <WorldActionSheet
        target={{ name: "Nyx Vaher", type: "avatar" }}
        onAction={onAction}
      />
    );

    const primaryGrid = screen.getByTestId("world-action-sheet-primary");
    const primaryButtons = within(primaryGrid).getAllByRole("button");
    expect(primaryButtons.length).toBeLessThanOrEqual(6);

    const arcToggle = screen.getByTestId("action-accordion-toggle-arc");
    expect(arcToggle.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(arcToggle);
    expect(arcToggle.getAttribute("aria-expanded")).toBe("true");
    const alwaysRenderBtn = screen.getByTestId("arc-always");
    fireEvent.click(alwaysRenderBtn);
    expect(onAction).toHaveBeenCalledWith("arc_always", {
      name: "Nyx Vaher",
      type: "avatar",
    });
  });

  it("preserves destructive confirmation flows inside collapsed Danger & Moderation section", () => {
    const onAction = vi.fn();
    renderWithTheme(
      <WorldActionSheet
        target={{ name: "Sunset Lamp v3", type: "object" }}
        onAction={onAction}
      />
    );

    fireEvent.click(
      screen.getByTestId("action-accordion-toggle-danger_moderation")
    );
    const deleteBtn = screen.getByTestId("action-delete");
    fireEvent.click(deleteBtn);

    // Must not execute immediately; shows confirmation dialog first
    expect(onAction).not.toHaveBeenCalled();
    expect(screen.getByTestId("world-action-destructive-confirm")).toBeTruthy();

    fireEvent.click(screen.getByTestId("world-action-destructive-confirm-btn"));
    expect(onAction).toHaveBeenCalledWith(
      "delete_object",
      { name: "Sunset Lamp v3", type: "object" },
      { confirmed: true }
    );
  });

  it("supports ObjectBuySheet purchase flow and RLVa restriction checks", () => {
    const onAction = vi.fn();
    const { rerender } = renderWithTheme(
      <WorldActionSheet
        target={{ name: "Sunset Lamp v3", type: "object" }}
        forSale={true}
        salePrice={250}
        onAction={onAction}
      />
    );

    fireEvent.click(screen.getByTestId("action-buy"));
    expect(screen.getByTestId("object-buy-sheet")).toBeTruthy();
    fireEvent.click(screen.getByTestId("object-buy-confirm-btn"));
    expect(onAction).toHaveBeenCalledWith(
      "buy_confirm",
      { name: "Sunset Lamp v3", type: "object" },
      { price: 250 }
    );

    onAction.mockClear();
    rerender(
      <div id="app-root">
        <FocusStackProvider>
          <ThemeContext.Provider value={mockTheme}>
            <WorldActionSheet
              target={{ name: "Sunset Lamp v3", type: "object" }}
              rlvRestricted={true}
              onAction={onAction}
            />
          </ThemeContext.Provider>
        </FocusStackProvider>
      </div>
    );

    const touchBtn = screen.getByTestId("action-touch");
    expect(touchBtn.disabled).toBe(true);
    fireEvent.click(touchBtn);
    expect(onAction).not.toHaveBeenCalled();
  });

  it("mounts in #modal-root via AccessibleDialogPortal with single role='dialog', traps focus, and layers Escape for destructive alertdialog", () => {
    function ActionSheetHarness() {
      const [open, setOpen] = useState(false);
      return (
        <FocusStackProvider>
          <ThemeContext.Provider value={mockTheme}>
            <div id="app-root">
              <button
                type="button"
                data-testid="open-action-sheet"
                onClick={() => setOpen(true)}
              >
                Open Sheet
              </button>
            </div>
            <div id="modal-root" />
            {open ? (
              <WorldActionSheet
                target={{ name: "Sunset Lamp v3", type: "object" }}
                onClose={() => setOpen(false)}
              />
            ) : null}
          </ThemeContext.Provider>
        </FocusStackProvider>
      );
    }

    render(<ActionSheetHarness />);

    const trigger = screen.getByTestId("open-action-sheet");
    trigger.focus();
    fireEvent.click(trigger);

    const modalRoot = document.getElementById("modal-root");
    const appRoot = document.getElementById("app-root");
    const dialogs = within(modalRoot).getAllByRole("dialog");
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0].getAttribute("aria-modal")).toBe("true");
    expect(dialogs[0].getAttribute("aria-label")).toBe(
      "Actions for Sunset Lamp v3"
    );
    expect(
      screen.getByTestId("world-action-sheet-backdrop").style.position
    ).toBe("fixed");
    expect(appRoot.hasAttribute("inert")).toBe(true);
    expect(appRoot.getAttribute("aria-hidden")).toBe("true");
    expect(modalRoot.querySelectorAll('[data-sentinel="start"]')).toHaveLength(
      1
    );

    // Open destructive confirmation nested alertdialog
    fireEvent.click(
      screen.getByTestId("action-accordion-toggle-danger_moderation")
    );
    const deleteBtn = screen.getByTestId("action-delete");
    deleteBtn.focus();
    fireEvent.click(deleteBtn);

    const alertDialog = within(modalRoot).getByRole("alertdialog", {
      name: "Confirm Delete",
    });
    expect(alertDialog.getAttribute("aria-modal")).toBe("true");
    expect(
      screen.getByTestId("world-action-destructive-backdrop").style.position
    ).toBe("fixed");

    // First Escape closes only the alertdialog and restores focus to Delete button
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByTestId("world-action-sheet")).toBeTruthy();
    expect(document.activeElement).toBe(deleteBtn);

    // Second Escape closes the action sheet and restores focus to original trigger
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(screen.queryByTestId("world-action-sheet")).toBeNull();
    expect(appRoot.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("portals at V.z.modal (500) and dismisses destructive alertdialog before parent sheet on Escape", () => {
    const onClose = vi.fn();
    renderWithTheme(
      <WorldActionSheet
        target={{ name: "Sunset Lamp v3", type: "object" }}
        onClose={onClose}
      />
    );

    const modalRoot = document.getElementById("modal-root");
    const backdrop = screen.getByTestId("world-action-sheet-backdrop");
    expect(modalRoot.contains(backdrop)).toBe(true);
    expect(backdrop.style.zIndex).toBe("500");
    expect(document.getElementById("app-root").hasAttribute("inert")).toBe(
      true
    );

    // Open destructive confirmation alertdialog
    fireEvent.click(
      screen.getByTestId("action-accordion-toggle-danger_moderation")
    );
    fireEvent.click(screen.getByTestId("action-delete"));
    expect(
      screen.getByRole("alertdialog", { name: "Confirm Delete" })
    ).toBeTruthy();

    // First Escape closes only the confirmation alertdialog
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("world-action-destructive-confirm")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    // Second Escape closes the parent action sheet
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
