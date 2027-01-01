import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act, fireEvent } from "@testing-library/react";
import Diagnostics from "../Diagnostics.jsx";
import { AppProvider } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";

describe("Diagnostics telemetry pause controls", () => {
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

  it("renders inline pause/resume ActionButton next to COPY TELEMETRY and stops updates when paused", () => {
    const { container, getByRole } = render(
      <AppProvider>
        <ThemeProvider>
          <Diagnostics />
        </ThemeProvider>
      </AppProvider>
    );

    const pauseBtn = getByRole("button", { name: "Pause live telemetry" });
    const copyBtn = getByRole("button", { name: "Dump logs" });
    expect(copyBtn).toBeTruthy();
    expect(pauseBtn.getAttribute("aria-pressed")).toBe("false");

    // Initial baseline values at tick = 0
    expect(container.textContent).toContain("44.8");
    expect(container.textContent).toContain("48 ms");

    // Advance 2500ms: telemetry updates
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    const afterFirstTick = container.textContent;
    expect(afterFirstTick).not.toContain("44.8 / 45.0");

    // Pause live telemetry
    fireEvent.click(pauseBtn);
    expect(pauseBtn.getAttribute("aria-pressed")).toBe("true");
    expect(pauseBtn.getAttribute("aria-label")).toBe("Resume live telemetry");

    const frozenText = container.textContent;
    act(() => {
      vi.advanceTimersByTime(7500);
    });
    expect(container.textContent).toBe(frozenText);

    // Resume live telemetry
    fireEvent.click(pauseBtn);
    expect(pauseBtn.getAttribute("aria-pressed")).toBe("false");

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(container.textContent).not.toBe(frozenText);
  });

  it("starts paused with zero updates when prefers-reduced-motion: reduce is active", () => {
    mockReducedMotion(true);

    const { container, getByRole } = render(
      <AppProvider>
        <ThemeProvider>
          <Diagnostics />
        </ThemeProvider>
      </AppProvider>
    );

    const resumeBtn = getByRole("button", { name: "Resume live telemetry" });
    expect(resumeBtn.getAttribute("aria-pressed")).toBe("true");

    const initialText = container.textContent;
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(container.textContent).toBe(initialText);
  });
});
