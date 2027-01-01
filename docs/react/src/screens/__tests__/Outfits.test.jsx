import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import Outfits from "../Outfits.jsx";
import SystemDialog from "../../components/SystemDialog.jsx";
import { AppContext } from "../../context/AppContext.jsx";
import {
  ThemeContext,
  ThemeTokensContext,
} from "../../context/ThemeContext.jsx";

const mockThemeContext = {
  V: {
    surf: "#181a1f",
    surf2: "#22262e",
    pri: "#6cff9a",
    priC: "rgba(108, 255, 154, 0.15)",
    onpri: "#000000",
    onpriC: "#6cff9a",
    sec2: "#3b82f6",
    secText: "#60a5fa",
    onsec: "#ffffff",
    err: "#f87171",
    bg: "#0d0e11",
    ink: "#ffffff",
    ink2: "#8b949e",
    outv: "#30363d",
    rs: "4px",
    rp: "6px",
    rl: "12px",
  },
  t: {
    font: "Inter, sans-serif",
    dfont: "JetBrains Mono, monospace",
  },
  bleed: false,
  LK: { gap: "8px", card: "box" },
  pad: "12px",
};

function OutfitsHarness({ initialSub = "WORN", customActions = {} }) {
  const [dialog, setDialog] = useState(null);
  const state = {
    tabs: { Outfits: initialSub },
    dialog,
  };
  const actions = {
    notify: customActions.notify || vi.fn(),
    announce: customActions.announce || vi.fn(),
    setDialog: vi.fn((next) => {
      setDialog(next);
      if (customActions.setDialog) customActions.setDialog(next);
    }),
    dispatchIntent: vi.fn((type) => {
      if (type === "DIALOG_ACTION" || type === "DIALOG_CLOSE") {
        setDialog(null);
      }
    }),
  };

  return (
    <AppContext.Provider value={{ state, actions }}>
      <ThemeContext.Provider value={mockThemeContext}>
        <ThemeTokensContext.Provider value={mockThemeContext}>
          <Outfits />
          <SystemDialog />
        </ThemeTokensContext.Provider>
      </ThemeContext.Provider>
    </AppContext.Provider>
  );
}

describe("Outfits Screen — Rebake, Search, and Delete Confirmation", () => {
  it("triggers avatar texture rebake notification from Active Outfit header", () => {
    const notify = vi.fn();
    render(<OutfitsHarness initialSub="WORN" customActions={{ notify }} />);

    const rebakeBtn = screen.getByRole("button", {
      name: "Force avatar texture rebake",
    });
    expect(rebakeBtn).toHaveTextContent("REBAKE");
    fireEvent.click(rebakeBtn);

    expect(notify).toHaveBeenCalledWith("Requested avatar texture rebake");
  });

  it("filters WORN items via SearchCombobox and shows empty-search message when nothing matches", () => {
    render(<OutfitsHarness initialSub="WORN" />);

    const search = screen.getByRole("searchbox", {
      name: "Filter outfits and worn items",
    });
    expect(screen.getByText("Ruth Classic Shape v4")).toBeInTheDocument();
    expect(
      screen.getByText("Distressed Leather Biker Jacket")
    ).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "biker" } });
    expect(
      screen.getByText("Distressed Leather Biker Jacket")
    ).toBeInTheDocument();
    expect(screen.queryByText("Ruth Classic Shape v4")).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "zzz-nonexistent" } });
    expect(
      screen.getByText(/No worn items matching.*zzz-nonexistent/i)
    ).toBeInTheDocument();

    const clearBtn = screen.getByRole("button", {
      name: "Clear outfit search",
    });
    fireEvent.click(clearBtn);
    expect(screen.getByText("Ruth Classic Shape v4")).toBeInTheDocument();
  });

  it("filters SAVED outfits by name and summary via SearchCombobox", () => {
    render(<OutfitsHarness initialSub="SAVED" />);

    const search = screen.getByRole("searchbox", {
      name: "Filter outfits and worn items",
    });
    expect(screen.getByText("Cyberpunk Tactical")).toBeInTheDocument();
    expect(screen.getByText("Formal Eveningwear")).toBeInTheDocument();

    // Filter by summary keyword
    fireEvent.change(search, { target: { value: "brass goggles" } });
    expect(screen.getByText("Steampunk Airship Pilot")).toBeInTheDocument();
    expect(screen.queryByText("Cyberpunk Tactical")).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "no-match-term" } });
    expect(
      screen.getByText('No saved outfits matching "no-match-term"')
    ).toBeInTheDocument();
  });

  it("requires SystemDialog confirmation before deleting a saved outfit", () => {
    const notify = vi.fn();
    render(<OutfitsHarness initialSub="SAVED" customActions={{ notify }} />);

    expect(screen.getByText("Cyberpunk Tactical")).toBeInTheDocument();

    // Clicking DELETE opens SystemDialog without removing outfit immediately
    fireEvent.click(
      screen.getByRole("button", { name: "Delete Cyberpunk Tactical" })
    );
    expect(
      screen.getByText('Delete "Cyberpunk Tactical"?')
    ).toBeInTheDocument();
    expect(screen.getByText("Cyberpunk Tactical")).toBeInTheDocument();

    // Cancelling leaves the outfit intact
    fireEvent.click(screen.getByRole("button", { name: "CANCEL" }));
    expect(
      screen.queryByText('Delete "Cyberpunk Tactical"?')
    ).not.toBeInTheDocument();
    expect(screen.getByText("Cyberpunk Tactical")).toBeInTheDocument();

    // Confirming removes the outfit and notifies the resident
    fireEvent.click(
      screen.getByRole("button", { name: "Delete Cyberpunk Tactical" })
    );
    fireEvent.click(screen.getByRole("button", { name: "DELETE OUTFIT" }));
    expect(screen.queryByText("Cyberpunk Tactical")).not.toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith("Deleted outfit: Cyberpunk Tactical");
  });
});
