import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Header, { FavoritesBar } from "../Header.jsx";
import { AppContext, AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeContext, ThemeProvider } from "../../context/ThemeContext.jsx";
import { HEAD, LANDMARKS_DATA } from "../../data/content.js";

const BASE_THEME_CONTEXT = {
  V: {
    pri: "#00f0ff",
    onpri: "#000000",
    sec: "#ff9900",
    sec2: "#88ccff",
    surf: "#111827",
    surf2: "#1f2937",
    bg: "#0a0f1a",
    ink: "#ffffff",
    ink2: "#aaaaaa",
    outv: "#334155",
    ok: "#22c55e",
    rs: "4px",
    tls: "0.1em",
  },
  t: { font: "sans-serif", dfont: "monospace" },
  headLook: "stack",
  condPack: null,
  scr: "Chat",
  isConsole: false,
};

const BASE_STATE = {
  layout: "terminal",
  palette: "ink",
  device: "ios",
  screen: "Chat",
  lindenBalance: 4250,
  exchangeRate: 248.5,
  cacheCleared: {},
  prefs: { cacheLimit: 512, cacheLoc: "Internal" },
  landmarks: LANDMARKS_DATA,
};

describe("Header & HEAD Balance Formatting", () => {
  it("formats Linden balance totals and USD estimates in HEAD helper", () => {
    const headData = HEAD(
      "Terminal",
      "Ink",
      {},
      { lindenBalance: 4250, exchangeRate: 248.5 }
    );
    expect(headData.Transactions[0]).toBe("L$ TRANSACTIONS");
    expect(headData.Transactions[1]).toContain(
      "balance L$ 4,250 (~$17.10 USD)"
    );
  });

  it("renders transaction balance header in Header component", () => {
    const mockState = {
      layout: "terminal",
      palette: "ink",
      lindenBalance: 4250,
      exchangeRate: 248.5,
      cacheCleared: {},
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
    };

    const mockThemeContext = {
      V: {
        pri: "#00f0ff",
        ink: "#ffffff",
        ink2: "#aaa",
        outv: "#333",
        tls: "0.1em",
      },
      t: { font: "sans-serif", dfont: "monospace" },
      headLook: "stack",
      condPack: null,
      scr: "Transactions",
      isConsole: false,
    };

    render(
      <AppContext.Provider value={{ state: mockState, actions: {} }}>
        <ThemeContext.Provider value={mockThemeContext}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.getByText("L$ TRANSACTIONS")).toBeTruthy();
    expect(
      screen.getByText(
        "> balance L$ 4,250 (~$17.10 USD) · 14 in the last 30 days"
      )
    ).toBeTruthy();
  });

  it("renders SweepHead action buttons with at least 24x24px targets on desktop", () => {
    const mockState = {
      layout: "lcars",
      palette: "lcars",
      device: "desk",
      cacheCleared: {},
      prefs: { cacheLimit: 512, cacheLoc: "Internal" },
    };

    const mockThemeContext = {
      V: {
        pri: "#ff9900",
        onpri: "#000000",
        sec: "#cc99cc",
        onsec: "#000000",
        sec2: "#9999ff",
        bg: "#000000",
        surf2: "#222222",
        ink: "#ffffff",
        ink2: "#cccccc",
        outv: "#444444",
        tls: "0.1em",
      },
      t: { font: "sans-serif", dfont: "monospace" },
      headLook: "sweep",
      condPack: null,
      scr: "Friends",
      isConsole: false,
    };

    render(
      <AppContext.Provider
        value={{ state: mockState, actions: { openSearch: () => {} } }}
      >
        <ThemeContext.Provider value={mockThemeContext}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const buttons = [
      screen.getByRole("button", { name: "ADD FRIEND" }),
      screen.getByRole("button", { name: "SEARCH" }),
      screen.getByRole("button", { name: "Open Theme Studio" }),
    ];

    for (const btn of buttons) {
      expect(btn.style.width).toBe("24px");
      expect(btn.style.height).toBe("24px");
      expect(btn.style.minWidth).toBe("24px");
      expect(btn.style.minHeight).toBe("24px");
      expect(btn.style.display).toBe("flex");
      expect(btn.style.alignItems).toBe("center");
      expect(btn.style.justifyContent).toBe("center");
    }
  });
});

describe("Header Landmark FavoritesBar", () => {
  it.each(["stack", "sweep", "pivot", "rule", "editorial"])(
    "renders pinned landmark chips in Header (%s layout)",
    (headLook) => {
      const teleportToRegion = vi.fn();
      render(
        <AppContext.Provider
          value={{
            state: BASE_STATE,
            actions: { teleportToRegion, setScreen: vi.fn() },
          }}
        >
          <ThemeContext.Provider value={{ ...BASE_THEME_CONTEXT, headLook }}>
            <Header />
          </ThemeContext.Provider>
        </AppContext.Provider>
      );

      const bar = screen.getByTestId("header-favorites-bar");
      expect(bar).toBeTruthy();
      expect(bar.getAttribute("aria-label")).toBe("Pinned landmark favorites");

      // Only pinned landmarks should appear
      const pinned = LANDMARKS_DATA.filter((lm) => lm.pinned);
      const unpinned = LANDMARKS_DATA.filter((lm) => !lm.pinned);

      for (const lm of pinned) {
        expect(
          screen.getByRole("button", { name: `Teleport to ${lm.name}` })
        ).toBeTruthy();
      }
      for (const lm of unpinned) {
        expect(
          screen.queryByRole("button", { name: `Teleport to ${lm.name}` })
        ).toBeNull();
      }
    }
  );

  it("dispatches teleportToRegion with region and coordinates on click and keyboard activation", () => {
    const teleportToRegion = vi.fn();
    render(
      <AppContext.Provider
        value={{
          state: BASE_STATE,
          actions: { teleportToRegion },
        }}
      >
        <ThemeContext.Provider value={BASE_THEME_CONTEXT}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const homeChip = screen.getByRole("button", {
      name: "Teleport to Home — Da Boom Loft",
    });
    const hollywoodChip = screen.getByRole("button", {
      name: "Teleport to Bay City — Hollywood Boardwalk",
    });

    fireEvent.click(homeChip);
    expect(teleportToRegion).toHaveBeenCalledWith("Da Boom", "<128, 128, 26>");

    fireEvent.keyDown(hollywoodChip, { key: "Enter" });
    expect(teleportToRegion).toHaveBeenCalledWith(
      "Bay City — Hollywood",
      "<112, 44, 51>"
    );

    fireEvent.keyDown(homeChip, { key: " " });
    expect(teleportToRegion).toHaveBeenCalledTimes(3);
  });

  it("truncates long landmark names with ellipsis and preserves full name in title and aria-label", () => {
    const longName =
      "Extremely Long Second Life Mainland Botanical Conservatory & Skybox Observatory Deck";
    const longLandmarks = [
      {
        id: "lm-long",
        name: longName,
        region: "Botanical Skybox",
        coords: "<200, 150, 950>",
        pinned: true,
      },
    ];

    render(
      <AppContext.Provider
        value={{
          state: { ...BASE_STATE, landmarks: longLandmarks },
          actions: { teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={BASE_THEME_CONTEXT}>
          <FavoritesBar />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const chip = screen.getByRole("button", {
      name: `Teleport to ${longName}`,
    });
    expect(chip.getAttribute("title")).toBe(
      `${longName} (Botanical Skybox <200, 150, 950>)`
    );
    expect(chip.style.maxWidth).toBe("180px");
    expect(chip.style.overflow).toBe("hidden");

    const labelSpan = screen.getByText(longName);
    expect(labelSpan.style.overflow).toBe("hidden");
    expect(labelSpan.style.textOverflow).toBe("ellipsis");
    expect(labelSpan.style.whiteSpace).toBe("nowrap");
  });

  it("handles empty state gracefully when no landmarks are pinned", () => {
    const unpinnedOnly = LANDMARKS_DATA.map((lm) => ({ ...lm, pinned: false }));

    const { rerender } = render(
      <AppContext.Provider
        value={{
          state: { ...BASE_STATE, landmarks: unpinnedOnly },
          actions: { teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={BASE_THEME_CONTEXT}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.queryByTestId("header-favorites-bar")).toBeNull();

    rerender(
      <AppContext.Provider
        value={{
          state: { ...BASE_STATE, landmarks: [] },
          actions: { teleportToRegion: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={BASE_THEME_CONTEXT}>
          <Header />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    expect(screen.queryByTestId("header-favorites-bar")).toBeNull();
  });

  it("syncs with AppProvider state when teleporting and toggling pinned landmarks", () => {
    function Harness() {
      const { state, actions } = useApp();
      return (
        <div>
          <div data-testid="screen">{state.screen}</div>
          <div data-testid="toast">{state.toast}</div>
          <button
            type="button"
            onClick={() => actions.toggleLandmarkPin("lm-ahern")}
          >
            Pin Ahern
          </button>
          <Header />
        </div>
      );
    }

    render(
      <AppProvider>
        <ThemeProvider>
          <Harness />
        </ThemeProvider>
      </AppProvider>
    );

    // Initially Ahern is unpinned
    expect(
      screen.queryByRole("button", {
        name: "Teleport to Ahern Historic Welcome Hub",
      })
    ).toBeNull();

    // Pin Ahern and verify chip appears
    fireEvent.click(screen.getByRole("button", { name: "Pin Ahern" }));
    const ahernChip = screen.getByRole("button", {
      name: "Teleport to Ahern Historic Welcome Hub",
    });
    expect(ahernChip).toBeTruthy();

    // Click Ahern chip and verify teleportToRegion updates toast and screen
    fireEvent.click(ahernChip);
    expect(screen.getByTestId("toast").textContent).toContain(
      "Teleporting to Ahern <128, 128, 28>"
    );
    expect(screen.getByTestId("screen").textContent).toBe("Map");
  });
});
