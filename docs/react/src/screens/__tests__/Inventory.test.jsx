import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import Inventory from "../Inventory.jsx";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { INVENTORY_FOLDERS } from "../../data/content.js";
import {
  getTrashDescendantNames,
  isSystemInventoryFolder,
} from "../../hooks/useAppState.js";

function renderInventory() {
  return render(
    <AppProvider>
      <ThemeProvider>
        <Inventory />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("Inventory - Search Input & Node Filtering", () => {
  it("renders search input element with correct placeholder and aria-label", () => {
    renderInventory();
    const input = screen.getByPlaceholderText("filter inventory…");
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-label", "Filter inventory");
  });

  it("updates local input state when typing in search query", () => {
    renderInventory();
    const input = screen.getByPlaceholderText("filter inventory…");
    fireEvent.change(input, { target: { value: "Jacket" } });
    expect(input.value).toBe("Jacket");
  });

  it("filters inventory items case-insensitively based on search query", () => {
    renderInventory();
    const input = screen.getByPlaceholderText("filter inventory…");

    // Initially "Objects" and "Clothing" are visible
    expect(screen.getByText("Objects")).toBeInTheDocument();
    expect(screen.getByText("Clothing")).toBeInTheDocument();

    // Type "jacket"
    fireEvent.change(input, { target: { value: "jacket" } });

    // Matching item "Urban Jacket" should be shown
    expect(screen.getByText("Urban Jacket")).toBeInTheDocument();

    // Non-matching folder "Objects" should not be shown
    expect(screen.queryByText("Objects")).not.toBeInTheDocument();
  });

  it("handles case-insensitivity and whitespace trimming", () => {
    renderInventory();
    const input = screen.getByPlaceholderText("filter inventory…");

    // Type uppercase with surrounding spaces
    fireEvent.change(input, { target: { value: "   SUNSET LAMP   " } });

    expect(screen.getAllByText("Sunset Lamp v3").length).toBeGreaterThan(0);
    expect(screen.queryByText("Clothing")).not.toBeInTheDocument();
  });

  it("displays clear button when search query is non-empty and resets on click", () => {
    renderInventory();
    const input = screen.getByPlaceholderText("filter inventory…");

    // Clear button should not exist initially
    expect(screen.queryByLabelText("Clear search")).not.toBeInTheDocument();

    // Type query
    fireEvent.change(input, { target: { value: "Landmark" } });

    // Clear button appears
    const clearBtn = screen.getByLabelText("Clear search");
    expect(clearBtn).toBeInTheDocument();

    // Click clear button
    fireEvent.click(clearBtn);

    // Input resets and clear button disappears
    expect(input.value).toBe("");
    expect(screen.queryByLabelText("Clear search")).not.toBeInTheDocument();

    // Default items return
    expect(screen.getByText("Objects")).toBeInTheDocument();
  });

  it("restores all initial inventory items when search query is cleared via input change", () => {
    renderInventory();
    const input = screen.getByPlaceholderText("filter inventory…");

    fireEvent.change(input, { target: { value: "lamp" } });
    expect(screen.queryByText("Clothing")).not.toBeInTheDocument();

    // Clear input
    fireEvent.change(input, { target: { value: "" } });

    // Initial items/folders restored
    expect(screen.getByText("Objects")).toBeInTheDocument();
    expect(screen.getByText("Clothing")).toBeInTheDocument();
  });

  it("displays empty state message when no items match search query", () => {
    renderInventory();
    const input = screen.getByPlaceholderText("filter inventory…");

    fireEvent.change(input, { target: { value: "nonexistentxyz123" } });

    expect(
      screen.getByText("No inventory items match 'nonexistentxyz123'")
    ).toBeInTheDocument();
    expect(screen.queryByText("Objects")).not.toBeInTheDocument();
    expect(screen.queryByText("Clothing")).not.toBeInTheDocument();
  });

  it("resets local search query on unmount and remount", () => {
    const { unmount } = renderInventory();
    const input = screen.getByPlaceholderText("filter inventory…");

    fireEvent.change(input, { target: { value: "shirt" } });
    expect(input.value).toBe("shirt");

    unmount();

    // Remounting resets component state
    renderInventory();
    const newInput = screen.getByPlaceholderText("filter inventory…");
    expect(newInput.value).toBe("");
  });
});

describe("Inventory - Trash Purging", () => {
  it("renders disabled EMPTY TRASH button when selecting an empty Trash folder", () => {
    renderInventory();

    // Initially EMPTY TRASH bar is hidden when Trash is empty and not active
    expect(screen.queryByLabelText("Empty Trash")).not.toBeInTheDocument();

    // Click the Trash folder row to select/view Trash
    const trashRow = screen.getByRole("button", { name: "Trash" });
    fireEvent.click(trashRow);

    const emptyTrashBtn = screen.getByLabelText("Empty Trash");
    expect(emptyTrashBtn).toBeInTheDocument();
    expect(emptyTrashBtn).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Trash is empty")).toBeInTheDocument();
  });

  it("moves items to Trash, cancels purge without deleting, and clears items on purge confirmation", () => {
    renderInventory();

    // Enable selection mode and select two items
    fireEvent.click(screen.getByLabelText("Toggle selection mode"));
    fireEvent.click(screen.getByRole("button", { name: "Urban Jacket" }));
    fireEvent.click(screen.getByRole("button", { name: "Dark Jeans" }));

    // Delete selected items (moves them to Trash)
    fireEvent.click(screen.getByLabelText("Delete selected items"));

    // Trash bar appears with item count and enabled EMPTY TRASH button
    expect(screen.getByText("2 items in Trash")).toBeInTheDocument();
    const emptyTrashBtn = screen.getByLabelText("Empty Trash");
    expect(emptyTrashBtn).toBeInTheDocument();
    expect(emptyTrashBtn).not.toHaveAttribute("aria-disabled", "true");

    // Open confirmation dialog and cancel
    fireEvent.click(emptyTrashBtn);
    const alertDialog = screen.getByRole("alertdialog");
    expect(alertDialog).toBeInTheDocument();
    expect(within(alertDialog).getByText("EMPTY TRASH?")).toBeInTheDocument();

    fireEvent.click(within(alertDialog).getByLabelText("Cancel purge trash"));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    // Items are still present after cancel
    expect(screen.getByText("Urban Jacket")).toBeInTheDocument();
    expect(screen.getByText("Dark Jeans")).toBeInTheDocument();
    expect(screen.getByText("2 items in Trash")).toBeInTheDocument();

    // Open confirmation dialog and confirm purge
    fireEvent.click(screen.getByLabelText("Empty Trash"));
    const confirmDialog = screen.getByRole("alertdialog");
    fireEvent.click(
      within(confirmDialog).getByLabelText("Confirm purge trash")
    );

    // Dialog closes and purged items are permanently removed
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(screen.queryByText("Urban Jacket")).not.toBeInTheDocument();
    expect(screen.queryByText("Dark Jeans")).not.toBeInTheDocument();

    // All system folders remain intact after purge
    for (const sysFolder of INVENTORY_FOLDERS) {
      expect(
        screen.getByRole("button", { name: sysFolder })
      ).toBeInTheDocument();
    }
  });

  it("never marks system folders for deletion during purge operations", () => {
    for (const sysFolder of INVENTORY_FOLDERS) {
      expect(isSystemInventoryFolder(sysFolder)).toBe(true);
    }
    expect(isSystemInventoryFolder("My Custom Folder")).toBe(false);

    const syntheticItems = [
      { name: "Trash", parent: "Inventory", depth: 1, isFolder: true },
      { name: "Landmarks", parent: "Trash", depth: 2, isFolder: true },
      { name: "Clothing", parent: "Trash", depth: 2, isFolder: true },
      { name: "Temp Folder", parent: "Trash", depth: 2, isFolder: true },
      { name: "Old Prim", parent: "Temp Folder", depth: 3, isFolder: false },
      { name: "Broken Script", parent: "Trash", depth: 2, isFolder: false },
      { name: "Keep Me", parent: "Objects", depth: 2, isFolder: false },
    ];

    const purgeSet = getTrashDescendantNames(syntheticItems);
    expect(purgeSet.has("Old Prim")).toBe(true);
    expect(purgeSet.has("Temp Folder")).toBe(true);
    expect(purgeSet.has("Broken Script")).toBe(true);
    expect(purgeSet.has("Keep Me")).toBe(false);
    expect(purgeSet.has("Trash")).toBe(false);
    expect(purgeSet.has("Landmarks")).toBe(false);
    expect(purgeSet.has("Clothing")).toBe(false);
  });
});

describe("Inventory - Custom Folder Creation", () => {
  it("opens New Folder dialog from toolbar and appends custom folder to current location", () => {
    renderInventory();

    // Click NEW FOLDER button in toolbar
    const newFolderBtn = screen.getByLabelText("New folder");
    expect(newFolderBtn).toBeInTheDocument();
    fireEvent.click(newFolderBtn);

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("NEW FOLDER")).toBeInTheDocument();

    const input = within(dialog).getByLabelText("Folder name");
    fireEvent.change(input, { target: { value: "Skyboxes" } });
    fireEvent.click(within(dialog).getByLabelText("Create folder"));

    // Dialog closes and custom folder appears in tree
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Skyboxes" })
    ).toBeInTheDocument();
  });

  it("validates empty and duplicate folder names", () => {
    renderInventory();

    fireEvent.click(screen.getByLabelText("New folder"));
    const dialog = screen.getByRole("dialog");

    // Empty name
    fireEvent.click(within(dialog).getByLabelText("Create folder"));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Folder name cannot be empty."
    );

    // Duplicate of existing system folder (case-insensitive)
    const input = within(dialog).getByLabelText("Folder name");
    fireEvent.change(input, { target: { value: "objects" } });
    fireEvent.click(within(dialog).getByLabelText("Create folder"));
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      /already exists/i
    );

    // Close dialog
    fireEvent.click(within(dialog).getByLabelText("Cancel new folder"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("creates custom folder inside the currently active folder and exposes it in Move modal", () => {
    renderInventory();

    // Click Objects folder to make it the active folder
    fireEvent.click(screen.getByRole("button", { name: "Objects" }));

    fireEvent.click(screen.getByLabelText("New folder"));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Objects");

    fireEvent.change(within(dialog).getByLabelText("Folder name"), {
      target: { value: "Vehicles" },
    });
    fireEvent.click(within(dialog).getByLabelText("Create folder"));

    // Vehicles folder is created and visible
    expect(
      screen.getByRole("button", { name: "Vehicles" })
    ).toBeInTheDocument();

    // Select an item and open Move to Folder modal — Vehicles should be a target
    fireEvent.click(screen.getByLabelText("Toggle selection mode"));
    fireEvent.click(screen.getByRole("button", { name: "Urban Jacket" }));
    fireEvent.click(screen.getByLabelText("Move selected items to folder"));

    expect(screen.getByLabelText("Move to Vehicles")).toBeInTheDocument();
  });
});

describe("Inventory - Batch Wear", () => {
  function InventoryWithSubViewControls() {
    const { actions } = useApp();
    return (
      <>
        <div>
          <button
            type="button"
            onClick={() => actions.setTab("Inventory", "ALL")}
          >
            SUB_ALL
          </button>
          <button
            type="button"
            onClick={() => actions.setTab("Inventory", "WORN")}
          >
            SUB_WORN
          </button>
          <button
            type="button"
            onClick={() => actions.setTab("Inventory", "RECENT")}
          >
            SUB_RECENT
          </button>
        </div>
        <Inventory />
      </>
    );
  }

  function renderInventoryWithSubViews() {
    return render(
      <AppProvider>
        <ThemeProvider>
          <InventoryWithSubViewControls />
        </ThemeProvider>
      </AppProvider>
    );
  }

  it("shows newly equipped items in WORN subview and keeps them in RECENT", () => {
    renderInventoryWithSubViews();

    // Initially Sunset Lamp v3 is not in the WORN subview
    fireEvent.click(screen.getByText("SUB_WORN"));
    expect(
      screen.queryByRole("button", { name: "Sunset Lamp v3" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Urban Jacket" })
    ).toBeInTheDocument();

    // Return to ALL, select Sunset Lamp v3, and click WEAR
    fireEvent.click(screen.getByText("SUB_ALL"));
    fireEvent.click(screen.getByLabelText("Toggle selection mode"));
    fireEvent.click(screen.getByRole("button", { name: "Sunset Lamp v3" }));
    fireEvent.click(screen.getByLabelText("Wear selected items"));

    // Switch to WORN and verify Sunset Lamp v3 now appears alongside existing worn items
    fireEvent.click(screen.getByText("SUB_WORN"));
    expect(
      screen.getByRole("button", { name: "Sunset Lamp v3" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Urban Jacket" })
    ).toBeInTheDocument();

    // Verify existing "recent" tag was preserved
    fireEvent.click(screen.getByText("SUB_RECENT"));
    expect(
      screen.getByRole("button", { name: "Sunset Lamp v3" })
    ).toBeInTheDocument();
  });

  it("filters inventory by multi-select asset-type chips and combines with search query", () => {
    renderInventoryWithSubViews();

    const objectsChip = screen.getByRole("button", { name: /filter objects/i });
    const scriptsChip = screen.getByRole("button", { name: /filter scripts/i });
    expect(objectsChip).toHaveAttribute("aria-pressed", "false");

    // Select Objects chip
    fireEvent.click(objectsChip);
    expect(objectsChip).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Sunset Lamp v3" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Roof Kit (unpacked)" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Urban Jacket" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Door Controller v2" })
    ).not.toBeInTheDocument();

    // Multi-select Scripts chip alongside Objects
    fireEvent.click(scriptsChip);
    expect(scriptsChip).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Door Controller v2" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sunset Lamp v3" })
    ).toBeInTheDocument();

    // Combine with search query
    const input = screen.getByPlaceholderText("filter inventory…");
    fireEvent.change(input, { target: { value: "door" } });
    expect(
      screen.getByRole("button", { name: "Door Controller v2" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Sunset Lamp v3" })
    ).not.toBeInTheDocument();

    // Clear search and clear asset filters
    fireEvent.change(input, { target: { value: "" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Clear asset type filters" })
    );
    expect(objectsChip).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("button", { name: "Urban Jacket" })
    ).toBeInTheDocument();
  });

  it("filters RECENT tab by configurable time window and combines with asset-type chips", () => {
    renderInventoryWithSubViews();

    fireEvent.click(screen.getByText("SUB_RECENT"));

    // Default "Since login" window (<= 6h): Sunset Lamp v3 (2h) and Work Boots (4h)
    const sinceLogin = screen.getByRole("radio", {
      name: "Recent window Since login",
    });
    expect(sinceLogin).toHaveAttribute("aria-checked", "true");
    expect(
      screen.getByRole("button", { name: "Sunset Lamp v3" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Work Boots" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Roof Kit (unpacked)" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Bay City — Hollywood" })
    ).not.toBeInTheDocument();

    // Switch to 24h window: adds Roof Kit (unpacked) (18h) and Door Controller v2 (12h)
    fireEvent.click(screen.getByRole("radio", { name: "Recent window 24h" }));
    expect(
      screen.getByRole("button", { name: "Roof Kit (unpacked)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Door Controller v2" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Bay City — Hollywood" })
    ).not.toBeInTheDocument();

    // Switch to 7d window: adds Bay City — Hollywood (72h), still excludes Brass Panel 512 (240h)
    fireEvent.click(screen.getByRole("radio", { name: "Recent window 7d" }));
    expect(
      screen.getByRole("button", { name: "Bay City — Hollywood" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Brass Panel 512" })
    ).not.toBeInTheDocument();

    // Switch to 30d window: adds Brass Panel 512 (240h)
    fireEvent.click(screen.getByRole("radio", { name: "Recent window 30d" }));
    expect(
      screen.getByRole("button", { name: "Brass Panel 512" })
    ).toBeInTheDocument();

    // Combine with Objects chip
    fireEvent.click(screen.getByRole("button", { name: /filter objects/i }));
    expect(
      screen.getByRole("button", { name: "Sunset Lamp v3" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Roof Kit (unpacked)" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Brass Panel 512" })
    ).not.toBeInTheDocument();
  });

  it("opens accessible item action sheet on item tap with Wear, Add, Rename, Move, Share, and Delete", () => {
    renderInventoryWithSubViews();

    // Tap Sunset Lamp v3 to open action sheet
    fireEvent.click(screen.getByRole("button", { name: "Sunset Lamp v3" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Sunset Lamp v3")).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Wear Sunset Lamp v3")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Add Sunset Lamp v3")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Rename Sunset Lamp v3")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Move Sunset Lamp v3")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Share Sunset Lamp v3")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText("Delete Sunset Lamp v3")
    ).toBeInTheDocument();

    // Add stacks the item without removing other worn items
    fireEvent.click(within(dialog).getByLabelText("Add Sunset Lamp v3"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("SUB_WORN"));
    expect(
      screen.getByRole("button", { name: "Sunset Lamp v3" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Urban Jacket" })
    ).toBeInTheDocument();

    // Rename Roof Kit (unpacked) via action sheet
    fireEvent.click(screen.getByText("SUB_ALL"));
    fireEvent.click(
      screen.getByRole("button", { name: "Roof Kit (unpacked)" })
    );
    const renameDialog = screen.getByRole("dialog");
    fireEvent.click(
      within(renameDialog).getByLabelText("Rename Roof Kit (unpacked)")
    );
    const renameInput = within(renameDialog).getByLabelText("New item name");
    fireEvent.change(renameInput, { target: { value: "Roof Kit v2" } });
    fireEvent.click(within(renameDialog).getByLabelText("Save item name"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Roof Kit v2" })
    ).toBeInTheDocument();

    // Move Roof Kit v2 to Clothing via action sheet
    fireEvent.click(screen.getByRole("button", { name: "Roof Kit v2" }));
    const moveDialog = screen.getByRole("dialog");
    fireEvent.click(within(moveDialog).getByLabelText("Move Roof Kit v2"));
    fireEvent.click(within(moveDialog).getByLabelText("Move item to Clothing"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Delete Roof Kit v2 moves it to Trash
    fireEvent.click(screen.getByRole("button", { name: "Roof Kit v2" }));
    const deleteDialog = screen.getByRole("dialog");
    fireEvent.click(within(deleteDialog).getByLabelText("Delete Roof Kit v2"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("1 item in Trash")).toBeInTheDocument();
  });

  it("exposes both Wear and Add in multi-select bar and Add stacks without removing worn items", () => {
    renderInventoryWithSubViews();

    fireEvent.click(screen.getByLabelText("Toggle selection mode"));
    fireEvent.click(screen.getByRole("button", { name: "Sunset Lamp v3" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Roof Kit (unpacked)" })
    );

    expect(screen.getByLabelText("Wear selected items")).toBeInTheDocument();
    const addBtn = screen.getByLabelText("Add selected items");
    expect(addBtn).toBeInTheDocument();

    fireEvent.click(addBtn);

    fireEvent.click(screen.getByText("SUB_WORN"));
    expect(
      screen.getByRole("button", { name: "Sunset Lamp v3" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Roof Kit (unpacked)" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Urban Jacket" })
    ).toBeInTheDocument();
  });
});
