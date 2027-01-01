import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import { useState } from "react";
import SearchCombobox, {
  SearchFilter,
  SearchCombobox as NamedSearchCombobox,
} from "../SearchCombobox.jsx";
import LiveRegionAnnouncer from "../LiveRegionAnnouncer.jsx";
import Search from "../../screens/Search.jsx";
import Inventory from "../../screens/Inventory.jsx";
import Friends from "../../screens/Friends.jsx";
import { AppProvider, AppContext } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";

describe("SearchFilter / SearchCombobox Component & WCAG Compliance", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("exports SearchFilter as default and named export, aliased as SearchCombobox", () => {
    expect(SearchCombobox).toBe(SearchFilter);
    expect(NamedSearchCombobox).toBe(SearchFilter);
  });

  it("renders a semantic <search role='search'> landmark with native searchbox input and no broken combobox attributes", () => {
    const announceMock = vi.fn();
    const mockAppContext = {
      state: {},
      actions: { announce: announceMock },
    };

    render(
      <AppContext.Provider value={mockAppContext}>
        <SearchCombobox
          id="test-search"
          controlsId="legacy-results"
          ariaLabel="Filter items"
          value=""
          resultCount={0}
          itemLabel="items"
          onChange={() => {}}
        />
      </AppContext.Provider>
    );

    const landmark = screen.getByRole("search", { name: "Search items" });
    expect(landmark).toBeDefined();
    expect(landmark.tagName).toBe("SEARCH");

    const input = within(landmark).getByRole("searchbox", {
      name: "Filter items",
    });
    expect(input).toBeDefined();
    expect(input.getAttribute("type")).toBe("search");
    expect(input.getAttribute("role")).toBeNull();
    expect(input.getAttribute("aria-autocomplete")).toBeNull();
    expect(input.getAttribute("aria-expanded")).toBeNull();
    expect(input.getAttribute("aria-controls")).toBeNull();
    expect(input.getAttribute("aria-haspopup")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("supports opt-in combobox mode with default listbox and custom popupRole via aria-haspopup", () => {
    const mockAppContext = {
      state: {},
      actions: { announce: vi.fn() },
    };

    const { rerender } = render(
      <AppContext.Provider value={mockAppContext}>
        <SearchCombobox
          id="optin-combo"
          controlsId="optin-results"
          expanded={false}
          ariaLabel="Filter items"
          value=""
          resultCount={0}
          onChange={() => {}}
        />
      </AppContext.Provider>
    );

    const input = screen.getByRole("combobox", { name: "Filter items" });
    expect(input.getAttribute("aria-haspopup")).toBe("listbox");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.getAttribute("aria-controls")).toBe("optin-results");

    rerender(
      <AppContext.Provider value={mockAppContext}>
        <SearchCombobox
          id="optin-combo"
          controlsId="tree-results"
          popupRole="tree"
          expanded={true}
          ariaLabel="Filter tree"
          value="mesh"
          resultCount={2}
          onChange={() => {}}
        />
      </AppContext.Provider>
    );

    const treeInput = screen.getByRole("combobox", { name: "Filter tree" });
    expect(treeInput.getAttribute("aria-haspopup")).toBe("tree");
    expect(treeInput.getAttribute("aria-expanded")).toBe("true");
    expect(treeInput.getAttribute("aria-controls")).toBe("tree-results");
  });

  it("supports built-in clear button and Escape key while keeping focus on the search input", () => {
    const announceMock = vi.fn();
    const mockAppContext = {
      state: {},
      actions: { announce: announceMock },
    };

    function StatefulSearchFilter() {
      const [val, setVal] = useState("");
      return (
        <SearchFilter
          ariaLabel="Filter widgets"
          clearLabel="Clear widgets filter"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onClear={() => setVal("")}
          resultCount={val ? 2 : 5}
          itemLabel="widgets"
        />
      );
    }

    render(
      <AppContext.Provider value={mockAppContext}>
        <StatefulSearchFilter />
      </AppContext.Provider>
    );

    const input = screen.getByRole("searchbox", { name: "Filter widgets" });

    // Clear button is hidden when empty
    expect(
      screen.queryByRole("button", { name: "Clear widgets filter" })
    ).toBeNull();

    // Type a query -> clear button appears
    fireEvent.change(input, { target: { value: "gear" } });
    expect(input.value).toBe("gear");

    const clearBtn = screen.getByRole("button", {
      name: "Clear widgets filter",
    });
    expect(clearBtn.tagName).toBe("BUTTON");
    expect(clearBtn.getAttribute("type")).toBe("button");

    // Click clear button -> clears query and restores focus to input
    fireEvent.click(clearBtn);
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(
      screen.queryByRole("button", { name: "Clear widgets filter" })
    ).toBeNull();

    // Type again and press Escape -> clears query and keeps focus on input
    fireEvent.change(input, { target: { value: "spring" } });
    expect(input.value).toBe("spring");
    input.focus();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("debounces announcement messages by 300ms and announces result counts and filter clearing", () => {
    const announceMock = vi.fn();
    const mockAppContext = {
      state: {},
      actions: { announce: announceMock },
    };

    function StatefulSearch() {
      const [val, setVal] = useState("");
      const [count, setCount] = useState(0);

      return (
        <div>
          <button
            type="button"
            onClick={() => {
              setVal("resident");
              setCount(5);
            }}
          >
            Search 5
          </button>
          <button
            type="button"
            onClick={() => {
              setVal("unknown");
              setCount(0);
            }}
          >
            Search 0
          </button>
          <SearchFilter
            ariaLabel="Search"
            value={val}
            resultCount={count}
            itemLabel="residents"
            onChange={(e) => setVal(e.target.value)}
            onClear={() => {
              setVal("");
              setCount(5);
            }}
          />
        </div>
      );
    }

    render(
      <AppContext.Provider value={mockAppContext}>
        <StatefulSearch />
      </AppContext.Provider>
    );

    // Initial render should not announce
    expect(announceMock).not.toHaveBeenCalled();

    // Trigger search with 5 results
    fireEvent.click(screen.getByText("Search 5"));

    // Immediately before 300ms, no announcement yet
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(announceMock).not.toHaveBeenCalled();

    // After 300ms total, announcement is made
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(announceMock).toHaveBeenCalledWith("5 matching residents found");

    // Trigger search with 0 results
    announceMock.mockClear();
    fireEvent.click(screen.getByText("Search 0"));

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(announceMock).toHaveBeenCalledWith("No matching residents found");

    // Clearing a non-empty filter announces filter cleared
    announceMock.mockClear();
    const clearBtn = screen.getByRole("button", { name: "Clear search" });
    fireEvent.click(clearBtn);

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(announceMock).toHaveBeenCalledWith("Search filter cleared");
  });
});

describe("LiveRegionAnnouncer Component & WCAG 2.2 SC 4.1.3", () => {
  it("renders status role with aria-live polite and announces dynamic messages", () => {
    const mockAppContext = {
      state: { toast: "", announcement: "4 matching residents found" },
      actions: {},
    };

    render(
      <AppContext.Provider value={mockAppContext}>
        <LiveRegionAnnouncer />
      </AppContext.Provider>
    );

    const liveRegion = screen.getByRole("status");
    expect(liveRegion).toBeDefined();
    expect(liveRegion.getAttribute("aria-live")).toBe("polite");
    expect(liveRegion.getAttribute("aria-atomic")).toBe("true");
    expect(liveRegion.textContent).toBe("4 matching residents found");
  });

  it("prioritizes toast notifications over search announcements when both exist", () => {
    const mockAppContext = {
      state: {
        toast: "Teleporting...",
        announcement: "4 matching residents found",
      },
      actions: {},
    };

    render(
      <AppContext.Provider value={mockAppContext}>
        <LiveRegionAnnouncer />
      </AppContext.Provider>
    );

    const liveRegion = screen.getByRole("status");
    expect(liveRegion.textContent).toBe("Teleporting...");
  });

  it("renders empty persistent container when neither toast nor announcement is present", () => {
    const mockAppContext = {
      state: { toast: "", announcement: "" },
      actions: {},
    };

    render(
      <AppContext.Provider value={mockAppContext}>
        <LiveRegionAnnouncer />
      </AppContext.Provider>
    );

    const liveRegion = screen.getByRole("status");
    expect(liveRegion).toBeDefined();
    expect(liveRegion.textContent).toBe("");
  });
});

describe("Screen Integration: Search.jsx, Inventory.jsx, Friends.jsx", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("Search screen exposes semantic search landmark, labeled results list, nested card buttons, and Escape/clear support", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Search />
          <LiveRegionAnnouncer />
        </ThemeProvider>
      </AppProvider>
    );

    expect(screen.queryByRole("combobox")).toBeNull();

    const searchLandmark = screen.getByRole("search");
    expect(searchLandmark.tagName).toBe("SEARCH");

    const searchbox = within(searchLandmark).getByRole("searchbox", {
      name: "Filter or search residents by name",
    });
    expect(searchbox.getAttribute("aria-expanded")).toBeNull();
    expect(searchbox.getAttribute("aria-controls")).toBeNull();

    const resultsRegion = document.getElementById("search-results-list");
    expect(resultsRegion).not.toBeNull();
    expect(resultsRegion.getAttribute("role")).toBe("region");
    expect(resultsRegion.getAttribute("aria-label")).toBe("Search results");

    const list = within(resultsRegion).getByRole("list");
    expect(within(list).getAllByRole("listitem").length).toBeGreaterThan(0);

    // Nested IM buttons inside cards remain accessible
    expect(
      within(list).getAllByRole("button", { name: /^IM / }).length
    ).toBeGreaterThan(0);

    // Type query to filter
    fireEvent.change(searchbox, { target: { value: "Nyx" } });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    const statusMsg = screen.getByRole("status");
    expect(statusMsg.textContent).toContain("matching residents found");

    // Advance past LiveRegionAnnouncer 1s queue window, then clear via Escape
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.keyDown(searchbox, { key: "Escape" });
    expect(searchbox.value).toBe("");
    expect(document.activeElement).toBe(searchbox);

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(statusMsg.textContent).toBe("Search filter cleared");
  });

  it("Inventory screen exposes semantic search landmark, labeled results list, and shared clear button", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Inventory />
          <LiveRegionAnnouncer />
        </ThemeProvider>
      </AppProvider>
    );

    expect(screen.queryByRole("combobox")).toBeNull();

    const searchLandmark = screen.getByRole("search");
    expect(searchLandmark.tagName).toBe("SEARCH");

    const searchbox = within(searchLandmark).getByRole("searchbox", {
      name: "Filter inventory",
    });
    expect(searchbox.getAttribute("placeholder")).toBe("filter inventory…");
    expect(searchbox.getAttribute("aria-expanded")).toBeNull();
    expect(searchbox.getAttribute("aria-controls")).toBeNull();

    const region = document.getElementById("inventory-results-tree");
    expect(region).not.toBeNull();
    expect(region.getAttribute("role")).toBe("region");
    expect(region.getAttribute("aria-label")).toBe("Inventory items");

    const list = within(region).getByRole("list");
    expect(within(list).getAllByRole("listitem").length).toBeGreaterThan(0);

    // Filter items with "mesh"
    fireEvent.change(searchbox, { target: { value: "mesh" } });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    const statusMsg = screen.getByRole("status");
    expect(statusMsg.textContent).toContain("matching inventory items found");

    // Clear via shared clear button and verify focus retention + announcement
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const clearBtn = within(searchLandmark).getByRole("button", {
      name: "Clear search",
    });
    fireEvent.click(clearBtn);
    expect(searchbox.value).toBe("");
    expect(document.activeElement).toBe(searchbox);

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(statusMsg.textContent).toBe("Search filter cleared");
  });

  it("Friends screen exposes semantic search landmark, labeled friends list, nested permission buttons, and Escape/clear support", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Friends />
          <LiveRegionAnnouncer />
        </ThemeProvider>
      </AppProvider>
    );

    expect(screen.queryByRole("combobox")).toBeNull();

    const searchLandmark = screen.getByRole("search");
    expect(searchLandmark.tagName).toBe("SEARCH");

    const searchbox = within(searchLandmark).getByRole("searchbox", {
      name: "Search friends",
    });
    expect(searchbox.getAttribute("aria-expanded")).toBeNull();
    expect(searchbox.getAttribute("aria-controls")).toBeNull();

    const region = document.getElementById("friends-results-list");
    expect(region).not.toBeNull();
    expect(region.getAttribute("role")).toBe("region");
    expect(region.getAttribute("aria-label")).toBe("Friends list");

    const list = within(region).getByRole("list");
    expect(within(list).getAllByRole("listitem").length).toBeGreaterThan(0);

    // Primary IM button in card header and nested permission toggle buttons remain accessible
    expect(
      within(list).getAllByRole("button", { name: /^Instant Message / }).length
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getByTestId("friend-card-toggle-fr-1"));
    expect(
      within(list).getAllByRole("button", { name: "Toggle see online right" })
        .length
    ).toBeGreaterThan(0);

    // Filter friends with query
    fireEvent.change(searchbox, { target: { value: "Nyx" } });
    act(() => {
      vi.advanceTimersByTime(300);
    });

    const statusMsg = screen.getByRole("status");
    expect(statusMsg.textContent).toBe("1 matching friends found");

    // Clear via shared clear button
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const clearBtn = within(searchLandmark).getByRole("button", {
      name: "Clear filter",
    });
    fireEvent.click(clearBtn);
    expect(searchbox.value).toBe("");
    expect(document.activeElement).toBe(searchbox);

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(statusMsg.textContent).toBe("Search filter cleared");
  });
});
