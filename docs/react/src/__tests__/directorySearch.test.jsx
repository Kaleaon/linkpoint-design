import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppContext, AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import Search from "../screens/Search.jsx";

function OverrideApp({ statePatch = {}, actionPatch = {}, children }) {
  const { state, actions } = useApp();
  return (
    <AppContext.Provider
      value={{
        state: { ...state, ...statePatch },
        actions: { ...actions, ...actionPatch },
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

function renderSearch(initialState = {}) {
  return render(
    <AppProvider
      initialState={{
        layout: "terminal",
        palette: "ink",
        device: "and",
        screen: "Search",
        ...initialState,
      }}
    >
      <ThemeProvider>
        <Search />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("Firestorm 6-tab Directory Search", () => {
  it("renders all six Firestorm directory tabs and nests FRIENDS/NEARBY/GRID under PEOPLE", () => {
    renderSearch();

    for (const label of [
      "PLACES",
      "PEOPLE",
      "EVENTS",
      "GROUPS",
      "LAND SALES",
      "CLASSIFIEDS",
    ]) {
      expect(screen.getByRole("tab", { name: label })).toBeDefined();
    }
    expect(screen.queryByRole("tab", { name: /websearch/i })).toBeNull();

    expect(
      screen.getByRole("tab", { name: "PEOPLE" }).getAttribute("aria-selected")
    ).toBe("true");
    expect(
      screen
        .getByRole("button", { name: "FRIENDS" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    expect(screen.getByRole("button", { name: "NEARBY" })).toBeDefined();
    expect(screen.getByRole("button", { name: "GRID" })).toBeDefined();
  });

  it("filters Places by maturity rating chips, category, sort, and paginates results", () => {
    renderSearch();
    fireEvent.click(screen.getByRole("tab", { name: "PLACES" }));

    expect(screen.getByText(/PAGE 1 OF 2/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByText(/PAGE 2 OF 2/i)).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
    expect(screen.getByText(/PAGE 1 OF 2/i)).toBeDefined();

    const adultChip = screen.getByRole("button", { name: "ADULT" });
    fireEvent.click(adultChip);
    expect(adultChip.getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByText("Velvet Horizon Afterhours")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "EDUCATION" }));
    expect(screen.getByText("Da Boom Sky Loft & Sandbox")).toBeDefined();

    const sortBtn = screen.getByRole("button", { name: /Sort places/i });
    fireEvent.click(sortBtn);
    expect(
      screen.getByRole("button", { name: /Sort places: NAME A–Z/i })
    ).toBeDefined();
  });

  it("opens detail drawer with contextual actions across Places, Groups, Land Sales, Events, and Classifieds", () => {
    renderSearch();
    fireEvent.click(screen.getByRole("tab", { name: "PLACES" }));

    fireEvent.click(screen.getByText("Bay City — Hollywood Boardwalk"));
    const placeDrawer = screen.getByRole("region", {
      name: "Details for Bay City — Hollywood Boardwalk",
    });
    expect(placeDrawer).toBeDefined();
    expect(
      screen.getByRole("button", { name: "Teleport to Bay City — Hollywood" })
    ).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: "GROUPS" }));
    fireEvent.click(screen.getByText("Bay City Builders"));
    const joinBtn = screen.getByRole("button", {
      name: "Join Group Bay City Builders",
    });
    fireEvent.click(joinBtn);
    expect(
      screen.getByRole("button", { name: "Leave Group Bay City Builders" })
    ).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: "LAND SALES" }));
    expect(screen.getByText("Bay City Canalfront Corner")).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: "EVENTS" }));
    expect(screen.getByText("Synthwave Rooftop Live Set")).toBeDefined();

    fireEvent.click(screen.getByRole("tab", { name: "CLASSIFIEDS" }));
    expect(
      screen.getByText("Cyberpunk Mesh Outfitters — 40% Weekend Sale")
    ).toBeDefined();
  });

  it("preserves loading skeleton and timeout error recovery states", () => {
    const runAsyncQuery = vi.fn();
    const { unmount } = render(
      <AppProvider
        initialState={{
          layout: "terminal",
          palette: "ink",
          device: "and",
          screen: "Search",
        }}
      >
        <OverrideApp statePatch={{ searchTab: "PLACES", cond: "loading" }}>
          <ThemeProvider>
            <Search />
          </ThemeProvider>
        </OverrideApp>
      </AppProvider>
    );
    expect(screen.queryByText("Bay City — Hollywood Boardwalk")).toBeNull();
    unmount();

    render(
      <AppProvider
        initialState={{
          layout: "terminal",
          palette: "ink",
          device: "and",
          screen: "Search",
        }}
      >
        <OverrideApp
          statePatch={{
            searchTab: "PLACES",
            asyncQueryState: { search: { status: "timeout" } },
          }}
          actionPatch={{ runAsyncQuery }}
        >
          <ThemeProvider>
            <Search />
          </ThemeProvider>
        </OverrideApp>
      </AppProvider>
    );
    expect(screen.getByText("SEARCH QUERY TIMEOUT")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Retry Search" }));
    expect(runAsyncQuery).toHaveBeenCalledWith("search", expect.any(Function));
  });
});
