import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import React from "react";
import { AppProvider } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import GridConsole from "../GridConsole.jsx";

function renderGridConsole() {
  return render(
    <AppProvider>
      <ThemeProvider>
        <GridConsole />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("GridConsole empty states and recovery actions", () => {
  it("displays an informative empty state and restores logs when CLEAR then RESTORE LOGS are clicked", () => {
    renderGridConsole();

    expect(
      screen.getByText(/User Jane Doe authenticated via XML-RPC\./i)
    ).toBeInTheDocument();

    const clearBtn = screen.getByRole("button", { name: "Clear logs" });
    fireEvent.click(clearBtn);

    const emptyState = screen.getByTestId("console-empty-state");
    expect(emptyState).toBeInTheDocument();
    expect(emptyState.style.minHeight).toBe("320px");
    expect(emptyState).toHaveAttribute("role", "status");
    expect(emptyState).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("CONSOLE BUFFER EMPTY")).toBeInTheDocument();

    const restoreBtn = screen.getByRole("button", {
      name: "Restore console logs",
    });
    expect(restoreBtn).toBeInTheDocument();
    expect(restoreBtn.style.minHeight).toBe("44px");

    fireEvent.click(restoreBtn);

    expect(screen.queryByTestId("console-empty-state")).not.toBeInTheDocument();
    expect(
      screen.getByText(/User Jane Doe authenticated via XML-RPC\./i)
    ).toBeInTheDocument();
  });

  it("displays a no-matches state with CLEAR FILTER button when filter matches zero entries", () => {
    renderGridConsole();

    const filterInput = screen.getByLabelText("Filter console logs");
    fireEvent.change(filterInput, {
      target: { value: "nonexistent-token-xyz" },
    });

    const emptyState = screen.getByTestId("console-empty-state");
    expect(emptyState).toBeInTheDocument();
    expect(emptyState.style.minHeight).toBe("320px");
    expect(screen.getByText("NO MATCHING LOGS")).toBeInTheDocument();
    expect(screen.getByText(/nonexistent-token-xyz/)).toBeInTheDocument();

    const clearFilterBtn = screen.getByRole("button", { name: "Clear filter" });
    expect(clearFilterBtn).toBeInTheDocument();
    expect(clearFilterBtn.style.minHeight).toBe("44px");

    fireEvent.click(clearFilterBtn);

    expect(filterInput).toHaveValue("");
    expect(screen.queryByTestId("console-empty-state")).not.toBeInTheDocument();
    expect(
      screen.getByText(/User Jane Doe authenticated via XML-RPC\./i)
    ).toBeInTheDocument();
  });
});
