import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AppContext, AppProvider } from "../../context/AppContext.jsx";
import { ThemeContext, ThemeProvider } from "../../context/ThemeContext.jsx";
import Login from "../Login.jsx";
import OfflineGrid from "../OfflineGrid.jsx";
import Search from "../Search.jsx";
import Inventory from "../Inventory.jsx";

const MOCK_THEME = {
  V: {
    bg: "#0b1416",
    surf: "#101a1c",
    surf2: "#16241f",
    pri: "#6CFF9A",
    priC: "#1F6640",
    onpri: "#0b1416",
    onpriC: "#E7FFF2",
    sec2: "#88E0D0",
    ink: "#E7FFF2",
    ink2: "#A7C8BC",
    outv: "#2B463B",
    err: "#CF6679",
    onerr: "#FFFFFF",
    warn: "#FFC107",
    onwarn: "#1F1F1F",
    ok: "#6CFF9A",
    rs: "4px",
    rp: "8px",
  },
  t: { font: "sans-serif", dfont: "sans-serif" },
  LK: { card: "box", gap: "8px" },
  C: { gap: 8 },
  pad: "12px",
  bleed: false,
  headLook: "bar",
  isFloat: false,
  isConsole: false,
};

function wrap(ui) {
  return (
    <AppProvider>
      <ThemeProvider>{ui}</ThemeProvider>
    </AppProvider>
  );
}

describe("Login, OfflineGrid, Search, and Inventory accessibility regressions", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it("Login renders mode and grid selectors as native buttons with aria-pressed and non-color active indicator", () => {
    render(wrap(<Login />));

    const gridBtn = screen.getByRole("button", { name: "GRID LOGIN" });
    const offlineBtn = screen.getByRole("button", { name: "OFFLINE" });
    expect(gridBtn.tagName.toLowerCase()).toBe("button");
    expect(gridBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      gridBtn.querySelector('[data-toggle-indicator="check"]')
    ).not.toBeNull();
    expect(offlineBtn.tagName.toLowerCase()).toBe("button");
    expect(offlineBtn.getAttribute("aria-pressed")).toBe("false");
    expect(
      offlineBtn.querySelector('[data-toggle-indicator="check"]')
    ).toBeNull();

    const agniBtn = screen.getByRole("button", {
      name: "Select grid Agni (Main)",
    });
    const aditiBtn = screen.getByRole("button", {
      name: "Select grid Aditi (Beta)",
    });
    expect(agniBtn.tagName.toLowerCase()).toBe("button");
    expect(agniBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      agniBtn.querySelector('[data-toggle-indicator="check"]')
    ).not.toBeNull();
    expect(aditiBtn.tagName.toLowerCase()).toBe("button");
    expect(aditiBtn.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(aditiBtn);
    expect(aditiBtn.getAttribute("aria-pressed")).toBe("true");
    expect(agniBtn.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(offlineBtn);
    expect(offlineBtn.getAttribute("aria-pressed")).toBe("true");
    expect(gridBtn.getAttribute("aria-pressed")).toBe("false");
  });

  it("Login validates empty required fields via FormField role=alert and aria-invalid", () => {
    render(wrap(<Login />));

    const avatarInput = screen.getByLabelText("Avatar Name");
    const passwordInput = screen.getByLabelText("Password");
    const connectBtn = screen.getByRole("button", { name: "Connect to Grid" });

    fireEvent.change(avatarInput, { target: { value: "" } });
    fireEvent.change(passwordInput, { target: { value: "" } });
    fireEvent.click(connectBtn);

    expect(avatarInput.getAttribute("aria-invalid")).toBe("true");
    expect(passwordInput.getAttribute("aria-invalid")).toBe("true");
    expect(
      screen.getByText("Error: Avatar name is required.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Error: Password is required.")
    ).toBeInTheDocument();
  });

  it("Login announces loginError in a pre-mounted role=alert banner and links Avatar Name and Password inputs", () => {
    vi.useFakeTimers();
    render(wrap(<Login />));

    const avatarInput = screen.getByLabelText("Avatar Name");
    const passwordInput = screen.getByLabelText("Password");
    const connectBtn = screen.getByRole("button", { name: "Connect to Grid" });

    const preMountedBanner = document.getElementById("login-error-banner");
    expect(preMountedBanner).not.toBeNull();
    expect(preMountedBanner.getAttribute("aria-live")).toBe("assertive");
    expect(preMountedBanner.getAttribute("aria-atomic")).toBe("true");
    expect(preMountedBanner.textContent).toBe("");

    fireEvent.click(connectBtn);
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(preMountedBanner.getAttribute("role")).toBe("alert");
    expect(preMountedBanner.textContent).toContain("Error: Unable to reach");
    expect(avatarInput.getAttribute("aria-invalid")).toBe("true");
    expect(passwordInput.getAttribute("aria-invalid")).toBe("true");
    expect(avatarInput.getAttribute("aria-describedby")).toContain(
      "login-error-banner"
    );
    expect(passwordInput.getAttribute("aria-describedby")).toContain(
      "login-error-banner"
    );
  });

  it("OfflineGrid validates empty First-Time Account Setup fields and announces recovery failure via role=alert", () => {
    const mockContext = {
      state: {
        offlineRunning: false,
        recoveryState: "failed",
        reconnectAttempts: 5,
        offlineAccountModal: true,
        offlineAccountFirstName: "",
        offlineAccountLastName: "",
        offlineAccountPassword: "",
        offlineCacheSize: 1024,
        localAssets: [],
      },
      actions: {
        toggleOfflineGrid: vi.fn(),
        attemptReconnection: vi.fn(),
        retryReconnection: vi.fn(),
        cancelRecovery: vi.fn(),
        setOfflineAccountModal: vi.fn(),
        setOfflineAccountFirstName: vi.fn(),
        setOfflineAccountLastName: vi.fn(),
        setOfflineAccountPassword: vi.fn(),
        saveOfflineAccount: vi.fn(),
        importOarBackup: vi.fn(),
        setAssetName: vi.fn(),
        setAssetType: vi.fn(),
        addLocalAsset: vi.fn(),
        setOfflineCacheSize: vi.fn(),
        clearOfflineCache: vi.fn(),
        notify: vi.fn(),
      },
    };

    render(
      <AppContext.Provider value={mockContext}>
        <ThemeContext.Provider value={MOCK_THEME}>
          <OfflineGrid />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const recoveryBanner = document.getElementById("offline-recovery-banner");
    expect(recoveryBanner).not.toBeNull();
    expect(recoveryBanner.getAttribute("role")).toBe("alert");
    expect(recoveryBanner.textContent).toContain(
      "Error: Unable to reconnect after 5 attempts."
    );

    const saveBtn = screen.getByRole("button", { name: "Save account" });
    fireEvent.click(saveBtn);

    expect(
      screen.getByText("Error: First name is required.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Error: Last name is required.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Error: Local password is required.")
    ).toBeInTheDocument();
    expect(mockContext.actions.saveOfflineAccount).not.toHaveBeenCalled();
  });

  it("Search announces timeout error state via StatusBanner with role=alert and Error: cue", () => {
    const mockContext = {
      state: {
        searchTab: "FRIENDS",
        searchQuery: "",
        searchState: {},
        asyncQueryState: { search: { status: "timeout" } },
      },
      actions: {
        setScreen: vi.fn(),
        setSearchTab: vi.fn(),
        setSearchQuery: vi.fn(),
        startIm: vi.fn(),
        searchAdd: vi.fn(),
        runAsyncQuery: vi.fn(),
      },
    };

    render(
      <AppContext.Provider value={mockContext}>
        <ThemeContext.Provider value={MOCK_THEME}>
          <Search />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const banner = document.getElementById("search-error-banner");
    expect(banner).not.toBeNull();
    expect(banner.getAttribute("role")).toBe("alert");
    expect(banner.getAttribute("aria-atomic")).toBe("true");
    expect(banner.textContent).toContain("SEARCH QUERY TIMEOUT");
    expect(banner.textContent).toContain("Error: High grid server load");
  });

  it("Inventory announces timeout error state via StatusBanner with role=alert and Error: cue", () => {
    const mockContext = {
      state: {
        invOpen: {},
        invSelected: [],
        invFilterQuery: "",
        tabs: { Inventory: "ALL" },
        asyncQueryState: { inventory: { status: "timeout" } },
      },
      actions: {
        setInvFilterQuery: vi.fn(),
        toggleInvSelectMode: vi.fn(),
        invOpenNewFolderModal: vi.fn(),
        invCloseNewFolderModal: vi.fn(),
        invOpenPurgeModal: vi.fn(),
        runAsyncQuery: vi.fn(),
        notify: vi.fn(),
      },
    };

    render(
      <AppContext.Provider value={mockContext}>
        <ThemeContext.Provider value={MOCK_THEME}>
          <Inventory />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const banner = document.getElementById("inventory-error-banner");
    expect(banner).not.toBeNull();
    expect(banner.getAttribute("role")).toBe("alert");
    expect(banner.getAttribute("aria-atomic")).toBe("true");
    expect(banner.textContent).toContain("INVENTORY FETCH TIMEOUT");
    expect(banner.textContent).toContain("Error: Asset server timeout");
  });
});
