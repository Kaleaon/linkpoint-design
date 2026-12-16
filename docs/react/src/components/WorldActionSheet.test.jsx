import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import WorldActionSheet, { MAX_PRIMARY_ACTIONS } from "./WorldActionSheet.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";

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
  },
  t: { font: "sans-serif", dfont: "monospace" },
};

function renderWithTheme(ui) {
  return render(
    <ThemeContext.Provider value={mockTheme}>{ui}</ThemeContext.Provider>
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
      <ThemeContext.Provider value={mockTheme}>
        <WorldActionSheet
          target={{ name: "Sunset Lamp v3", type: "object" }}
          rlvRestricted={true}
          onAction={onAction}
        />
      </ThemeContext.Provider>
    );

    const touchBtn = screen.getByTestId("action-touch");
    expect(touchBtn.disabled).toBe(true);
    fireEvent.click(touchBtn);
    expect(onAction).not.toHaveBeenCalled();
  });
});
