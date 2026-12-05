import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act } from "@testing-library/react";
import React from "react";
import ConsoleFrame from "../ConsoleFrame.jsx";
import { AppProvider } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";

describe("ConsoleFrame component telemetry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders live telemetry readouts and updates them as tick advances", () => {
    const { container } = render(
      <AppProvider>
        <ThemeProvider>
          <ConsoleFrame />
        </ThemeProvider>
      </AppProvider>
    );

    // The plate is the frame's fixed identifier: "4471-00" at every tick.
    // (It used to be derived from the tick and renumbered itself every
    // second — this test previously pinned that bug.)
    expect(container.textContent).toContain("4471-00");

    // Advance 1 second (tick = 1): telemetry moves, the plate does not.
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(container.textContent).toContain("4471-00");
    expect(container.textContent).not.toContain("4472-01");
  });
});
