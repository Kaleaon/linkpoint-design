import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, fireEvent, screen, act } from "@testing-library/react";
import { AppProvider } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import Login from "../Login.jsx";
import {
  normalizeGridUri,
  lookupGridInfoFixture,
} from "../../utils/gridDiscovery.js";

function LoginHarness() {
  return (
    <AppProvider>
      <ThemeProvider>
        <Login />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("Custom Grid /get_grid_info Discovery UI", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("normalizes login URIs and rejects unsafe schemes", () => {
    const ok = normalizeGridUri("grid.kitely.com:8002");
    expect(ok.ok).toBe(true);
    expect(ok.normalizedUri).toBe("https://grid.kitely.com:8002/");
    expect(ok.fallbackName).toBe("grid.kitely.com:8002");
    expect(ok.infoUrl).toBe("https://grid.kitely.com:8002/get_grid_info");

    expect(normalizeGridUri("javascript:alert(1)").ok).toBe(false);
    expect(normalizeGridUri("https://user:pass@example.org/").ok).toBe(false);
    expect(normalizeGridUri("").ok).toBe(false);

    const fixture = lookupGridInfoFixture("login.wolfterritories.org:8002");
    expect(fixture.status).toBe("success");
    expect(fixture.gridInfo.gridName).toBe("Wolf Territories Grid");
  });

  it("places LOGIN URI before GRID NAME and auto-populates metadata on FETCH INFO", () => {
    render(<LoginHarness />);

    fireEvent.click(screen.getByLabelText("Add custom grid"));

    const uriInput = screen.getByPlaceholderText(
      "login URI (e.g. grid.kitely.com:8002)"
    );
    const nameInput = screen.getByPlaceholderText(
      "optional — defaults to host name"
    );

    // LOGIN URI appears before GRID NAME in DOM order
    expect(
      uriInput.compareDocumentPosition(nameInput) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    fireEvent.change(uriInput, {
      target: { value: "login.wolfterritories.org:8002" },
    });

    const fetchBtn = screen.getByLabelText("Fetch grid info");
    fireEvent.click(fetchBtn);

    // Loading state is shown immediately
    expect(screen.getByText("FETCHING…")).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(250);
    });

    // Grid name and metadata preview populate
    expect(nameInput.value).toBe("Wolf Territories Grid");
    expect(screen.getByText(/NICK: wolfterritories/i)).toBeTruthy();
    expect(screen.getByText(/REGISTER:/i)).toBeTruthy();

    // Saving adds the custom grid chip
    fireEvent.click(screen.getByLabelText("Save custom grid"));
    expect(
      screen.getByLabelText("Select grid Wolf Territories Grid")
    ).toBeTruthy();
  });

  it("shows fallback notice for unknown URI and allows saving with blank grid name", () => {
    render(<LoginHarness />);

    fireEvent.click(screen.getByLabelText("Add custom grid"));

    const uriInput = screen.getByPlaceholderText(
      "login URI (e.g. grid.kitely.com:8002)"
    );
    fireEvent.change(uriInput, {
      target: { value: "private.opensim.example:8002" },
    });

    fireEvent.click(screen.getByLabelText("Fetch grid info"));
    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(screen.getByText(/No \/get_grid_info metadata found/i)).toBeTruthy();

    // Save without typing any Grid Name — should derive host:port label
    fireEvent.click(screen.getByLabelText("Save custom grid"));
    expect(
      screen.getByLabelText("Select grid private.opensim.example:8002")
    ).toBeTruthy();
  });

  it("reports an error and blocks saving when login URI is invalid", () => {
    render(<LoginHarness />);

    fireEvent.click(screen.getByLabelText("Add custom grid"));

    const uriInput = screen.getByPlaceholderText(
      "login URI (e.g. grid.kitely.com:8002)"
    );
    fireEvent.change(uriInput, { target: { value: "javascript:alert(1)" } });

    fireEvent.click(screen.getByLabelText("Save custom grid"));
    expect(screen.getByRole("alert").textContent).toMatch(
      /Only http:\/\/ and https:\/\/ login URIs are supported/i
    );
    // Form stays open
    expect(screen.getByText("ADD CUSTOM GRID")).toBeTruthy();
  });
});
