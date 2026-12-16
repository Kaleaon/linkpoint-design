import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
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

describe("GridConsole severity filtering and scroll freeze", () => {
  it("toggles INFO, WARN, and ERROR severity filters to filter visible log entries", () => {
    renderGridConsole();

    const infoBtn = screen.getByRole("button", { name: /Filter INFO logs/i });
    const warnBtn = screen.getByRole("button", { name: /Filter WARN logs/i });
    const errorBtn = screen.getByRole("button", { name: /Filter ERROR logs/i });

    expect(infoBtn).toHaveAttribute("aria-pressed", "true");
    expect(warnBtn).toHaveAttribute("aria-pressed", "true");
    expect(errorBtn).toHaveAttribute("aria-pressed", "true");

    // Initially all three severity types are visible
    expect(
      screen.getByText(/User Jane Doe authenticated via XML-RPC\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Texture 89a2f1\.\.\. fetch took > 1500ms\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Unable to resolve remote grid link/i)
    ).toBeInTheDocument();

    // Disable INFO -> INFO entries hidden, WARN and ERROR remain visible
    fireEvent.click(infoBtn);
    expect(infoBtn).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.queryByText(/User Jane Doe authenticated via XML-RPC\./i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Texture 89a2f1\.\.\. fetch took > 1500ms\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Unable to resolve remote grid link/i)
    ).toBeInTheDocument();

    // Disable WARN -> only ERROR remains visible
    fireEvent.click(warnBtn);
    expect(warnBtn).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.queryByText(/Texture 89a2f1\.\.\. fetch took > 1500ms\./i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Unable to resolve remote grid link/i)
    ).toBeInTheDocument();

    // Re-enable INFO -> INFO and ERROR visible, WARN still hidden
    fireEvent.click(infoBtn);
    expect(infoBtn).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByText(/User Jane Doe authenticated via XML-RPC\./i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Texture 89a2f1\.\.\. fetch took > 1500ms\./i)
    ).not.toBeInTheDocument();
  });

  it("shows empty state when all severity toggles are disabled and resets them via CLEAR FILTER", () => {
    renderGridConsole();

    const infoBtn = screen.getByRole("button", { name: /Filter INFO logs/i });
    const warnBtn = screen.getByRole("button", { name: /Filter WARN logs/i });
    const errorBtn = screen.getByRole("button", { name: /Filter ERROR logs/i });

    fireEvent.click(infoBtn);
    fireEvent.click(warnBtn);
    fireEvent.click(errorBtn);

    expect(screen.getByTestId("console-empty-state")).toBeInTheDocument();
    expect(screen.getByText("NO MATCHING LOGS")).toBeInTheDocument();
    expect(
      screen.getByText(
        /All severity filters \(INFO, WARN, ERROR\) are turned off/i
      )
    ).toBeInTheDocument();

    const clearFilterBtn = screen.getByRole("button", { name: "Clear filter" });
    fireEvent.click(clearFilterBtn);

    expect(infoBtn).toHaveAttribute("aria-pressed", "true");
    expect(warnBtn).toHaveAttribute("aria-pressed", "true");
    expect(errorBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByTestId("console-empty-state")).not.toBeInTheDocument();
    expect(
      screen.getByText(/User Jane Doe authenticated via XML-RPC\./i)
    ).toBeInTheDocument();
  });

  it("combines severity filters with text search query", () => {
    renderGridConsole();

    const filterInput = screen.getByLabelText("Filter console logs");
    fireEvent.change(filterInput, { target: { value: "grid" } });

    // Both ERROR ([HYPERGRID]) and INFO ([LOCAL GRID]) match "grid"
    expect(
      screen.getByText(/Unable to resolve remote grid link/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Grid listener active on 127\.0\.0\.1:9000\./i)
    ).toBeInTheDocument();

    const errorBtn = screen.getByRole("button", { name: /Filter ERROR logs/i });
    fireEvent.click(errorBtn);

    expect(
      screen.queryByText(/Unable to resolve remote grid link/i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Grid listener active on 127\.0\.0\.1:9000\./i)
    ).toBeInTheDocument();
  });

  it("toggles PAUSE / RESUME and halts auto-scroll while paused", () => {
    renderGridConsole();

    const logStream = screen.getByTestId("console-log-stream");
    Object.defineProperty(logStream, "scrollHeight", {
      configurable: true,
      value: 500,
    });

    const pauseBtn = screen.getByRole("button", { name: "Pause log stream" });
    expect(pauseBtn).toHaveTextContent("PAUSE");
    expect(pauseBtn).toHaveAttribute("aria-pressed", "false");
    expect(logStream).toHaveAttribute("data-scroll-paused", "false");

    // Pause scroll freeze
    fireEvent.click(pauseBtn);
    const resumeBtn = screen.getByRole("button", { name: "Resume log stream" });
    expect(resumeBtn).toHaveTextContent("RESUME");
    expect(resumeBtn).toHaveAttribute("aria-pressed", "true");
    expect(logStream).toHaveAttribute("data-scroll-paused", "true");

    // Simulate user scrolling up and log list changing while paused
    logStream.scrollTop = 120;
    const warnBtn = screen.getByRole("button", { name: /Filter WARN logs/i });
    fireEvent.click(warnBtn);
    expect(logStream.scrollTop).toBe(120);

    // Resume auto-scroll -> jumps back to scrollHeight
    fireEvent.click(resumeBtn);
    expect(logStream).toHaveAttribute("data-scroll-paused", "false");
    expect(logStream.scrollTop).toBe(500);
  });
});
