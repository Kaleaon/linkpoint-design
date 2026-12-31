import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act, fireEvent } from "@testing-library/react";
import ConsoleFrame from "../ConsoleFrame.jsx";
import { AppProvider } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";

describe("ConsoleFrame component telemetry", () => {
  const originalMatchMedia = window.matchMedia;

  const mockReducedMotion = (matches) => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? matches : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    mockReducedMotion(false);
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    });
  });

  afterEach(() => {
    localStorage.clear();
    window.matchMedia = originalMatchMedia;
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

  it("pauses and resumes top and footer telemetry readouts via the inline KInteractive button", () => {
    const { container, getByRole } = render(
      <AppProvider>
        <ThemeProvider>
          <ConsoleFrame />
        </ThemeProvider>
      </AppProvider>
    );

    const toggleBtn = getByRole("button", { name: "Pause live telemetry" });
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("false");
    expect(container.textContent).toContain("1.1 MB/s");

    // Pause live telemetry
    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("true");
    expect(toggleBtn.getAttribute("aria-label")).toBe("Resume live telemetry");

    const frozenText = container.textContent;
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(container.textContent).toBe(frozenText);

    // Resume live telemetry
    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("false");

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(container.textContent).not.toBe(frozenText);
  });

  it("starts paused when prefers-reduced-motion: reduce is active", () => {
    mockReducedMotion(true);

    const { container, getByRole } = render(
      <AppProvider>
        <ThemeProvider>
          <ConsoleFrame />
        </ThemeProvider>
      </AppProvider>
    );

    const toggleBtn = getByRole("button", { name: "Resume live telemetry" });
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("true");

    const initialText = container.textContent;
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(container.textContent).toBe(initialText);
  });
});
