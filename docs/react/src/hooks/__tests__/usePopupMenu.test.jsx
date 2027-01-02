import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import {
  usePopupMenu,
  getFirstEnabledIndex,
  getLastEnabledIndex,
  getNextEnabledIndex,
} from "../usePopupMenu.js";
import AccessibleDialogPortal from "../../components/AccessibleDialogPortal.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";

const SAMPLE_ITEMS = [
  { id: "mute", label: "Mute Member", disabled: false },
  { id: "kick", label: "Kick Member", disabled: true },
  { id: "profile", label: "View Profile", disabled: false },
];

function TestPopupMenu({ items = SAMPLE_ITEMS, onSelect, onOpenChange }) {
  const { isOpen, getTriggerProps, getMenuProps, getItemProps } = usePopupMenu({
    items,
    onSelect,
    onOpenChange,
    ariaLabelledby: "popup-heading",
  });

  return (
    <div>
      <button type="button" data-testid="trigger" {...getTriggerProps()}>
        Member Actions
      </button>
      {isOpen && (
        <div>
          <div id="popup-heading">MODERATION CONTROLS</div>
          <div data-testid="menu" {...getMenuProps()}>
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                data-testid={`item-${item.id}`}
                {...getItemProps(idx, item)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

describe("usePopupMenu helpers", () => {
  it("computes first, last, and next enabled indices while skipping disabled items", () => {
    expect(getFirstEnabledIndex(SAMPLE_ITEMS)).toBe(0);
    expect(getLastEnabledIndex(SAMPLE_ITEMS)).toBe(2);
    expect(getNextEnabledIndex(SAMPLE_ITEMS, 0, 1)).toBe(2);
    expect(getNextEnabledIndex(SAMPLE_ITEMS, 2, 1)).toBe(0);
    expect(getNextEnabledIndex(SAMPLE_ITEMS, 0, -1)).toBe(2);

    const allDisabled = [{ disabled: true }, { disabled: true }];
    expect(getFirstEnabledIndex(allDisabled)).toBe(-1);
    expect(getLastEnabledIndex(allDisabled)).toBe(-1);
    expect(getNextEnabledIndex(allDisabled, 0, 1)).toBe(-1);
  });
});

describe("usePopupMenu hook", () => {
  it("wires trigger and menu ARIA attributes and focuses first enabled item on open", () => {
    render(<TestPopupMenu />);

    const trigger = screen.getByTestId("trigger");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    const controlsId = trigger.getAttribute("aria-controls");
    expect(controlsId).toBeTruthy();

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByTestId("menu");
    expect(menu).toHaveAttribute("role", "menu");
    expect(menu).toHaveAttribute("id", controlsId);
    expect(menu).toHaveAttribute("aria-labelledby", "popup-heading");
    expect(document.activeElement).toBe(screen.getByTestId("item-mute"));
  });

  it("navigates enabled items with ArrowDown, ArrowUp, Home, and End, skipping disabled items", () => {
    render(<TestPopupMenu />);

    const trigger = screen.getByTestId("trigger");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });

    const muteItem = screen.getByTestId("item-mute");
    const kickItem = screen.getByTestId("item-kick");
    const profileItem = screen.getByTestId("item-profile");

    expect(kickItem).toBeDisabled();
    expect(document.activeElement).toBe(muteItem);

    // ArrowDown skips disabled kickItem -> lands on profileItem
    fireEvent.keyDown(muteItem, { key: "ArrowDown" });
    expect(document.activeElement).toBe(profileItem);

    // ArrowDown wraps to muteItem
    fireEvent.keyDown(profileItem, { key: "ArrowDown" });
    expect(document.activeElement).toBe(muteItem);

    // ArrowUp wraps to profileItem
    fireEvent.keyDown(muteItem, { key: "ArrowUp" });
    expect(document.activeElement).toBe(profileItem);

    // Home focuses first enabled item
    fireEvent.keyDown(profileItem, { key: "Home" });
    expect(document.activeElement).toBe(muteItem);

    // End focuses last enabled item
    fireEvent.keyDown(muteItem, { key: "End" });
    expect(document.activeElement).toBe(profileItem);
  });

  it("opens on ArrowUp with focus on the last enabled item and selects on Enter", () => {
    const onSelect = vi.fn();
    render(<TestPopupMenu onSelect={onSelect} />);

    const trigger = screen.getByTestId("trigger");
    fireEvent.keyDown(trigger, { key: "ArrowUp" });

    const profileItem = screen.getByTestId("item-profile");
    expect(document.activeElement).toBe(profileItem);

    fireEvent.keyDown(profileItem, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(SAMPLE_ITEMS[2], 2);
    expect(screen.queryByTestId("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("dismisses on Escape, stops propagation, and restores focus to trigger", () => {
    const parentKeyDown = vi.fn();
    render(
      <div onKeyDown={parentKeyDown}>
        <TestPopupMenu />
      </div>
    );

    const trigger = screen.getByTestId("trigger");
    fireEvent.click(trigger);

    const muteItem = screen.getByTestId("item-mute");
    expect(document.activeElement).toBe(muteItem);

    fireEvent.keyDown(muteItem, { key: "Escape" });

    expect(screen.queryByTestId("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(parentKeyDown).not.toHaveBeenCalled();
  });

  it("dismisses on outside pointer or mouse down without stealing focus from clicked target", () => {
    render(
      <div>
        <TestPopupMenu />
        <button type="button" data-testid="outside-target">
          Outside Target
        </button>
      </div>
    );

    const trigger = screen.getByTestId("trigger");
    const outsideTarget = screen.getByTestId("outside-target");

    fireEvent.click(trigger);
    expect(screen.getByTestId("menu")).toBeInTheDocument();

    // Pointer down inside menu should not dismiss
    fireEvent.pointerDown(screen.getByTestId("item-mute"));
    expect(screen.getByTestId("menu")).toBeInTheDocument();

    // Outside pointer down closes menu and preserves focus on outside target
    outsideTarget.focus();
    fireEvent.pointerDown(outsideTarget);
    expect(screen.queryByTestId("menu")).toBeNull();
    expect(document.activeElement).toBe(outsideTarget);

    // Outside mouse down also closes menu without stealing focus
    fireEvent.click(trigger);
    expect(screen.getByTestId("menu")).toBeInTheDocument();
    outsideTarget.focus();
    fireEvent.mouseDown(outsideTarget);
    expect(screen.queryByTestId("menu")).toBeNull();
    expect(document.activeElement).toBe(outsideTarget);
  });

  it("closes only the popup menu on first Escape inside AccessibleDialogPortal and closes the dialog on second Escape", () => {
    const onDialogClose = vi.fn();

    function DialogWithPopupMenu() {
      const [dialogOpen, setDialogOpen] = useState(true);
      return (
        <FocusStackProvider>
          <div id="app-root" />
          <div id="modal-root" />
          <AccessibleDialogPortal
            isOpen={dialogOpen}
            isModal={true}
            closeOnEscape={true}
            onClose={() => {
              onDialogClose();
              setDialogOpen(false);
            }}
            ariaLabel="Test Modal"
          >
            <TestPopupMenu />
          </AccessibleDialogPortal>
        </FocusStackProvider>
      );
    }

    render(<DialogWithPopupMenu />);

    const trigger = screen.getByTestId("trigger");
    fireEvent.click(trigger);
    expect(screen.getByTestId("menu")).toBeInTheDocument();

    // First Escape closes only the popup menu and restores focus to trigger
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("menu")).toBeNull();
    expect(onDialogClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "Test Modal" })).toBeTruthy();
    expect(document.activeElement).toBe(trigger);

    // Second Escape closes the dialog portal
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onDialogClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog", { name: "Test Modal" })).toBeNull();
  });
});
