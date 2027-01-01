import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import "@testing-library/jest-dom";
import { render, fireEvent, screen, act } from "@testing-library/react";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import Login from "../Login.jsx";
import {
  LINKPOINT_ACCOUNTS_KEY,
  obscureToken,
  unobscureToken,
} from "../../hooks/useAppState.js";

function LoginStateProbe({ initialDevice }) {
  const { state, actions } = useApp();
  return (
    <div>
      <span data-testid="probe-screen">{state.screen}</span>
      <span data-testid="probe-busy">{String(state.loginBusy)}</span>
      <span data-testid="probe-error">{state.loginError ?? ""}</span>
      <span data-testid="probe-toast">{state.toast ?? ""}</span>
      <span data-testid="probe-fl-top">
        {state.flZ?.[state.flZ.length - 1] ?? ""}
      </span>
      <button
        type="button"
        data-testid="probe-go-login"
        onClick={() => actions.setScreen("Login")}
      >
        go-login
      </button>
      {initialDevice ? (
        <button
          type="button"
          data-testid="probe-set-device"
          onClick={() => actions.setDevice(initialDevice)}
        >
          set-device
        </button>
      ) : null}
    </div>
  );
}

function LoginHarness({ initialDevice } = {}) {
  return (
    <AppProvider>
      <ThemeProvider>
        <LoginStateProbe initialDevice={initialDevice} />
        <Login />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("LocalStorage Account Manager & Login Profile Selector", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("stores and unobscures credentials correctly with obscureToken / unobscureToken", () => {
    const plain = "SecretPassword123!";
    const token = obscureToken(plain);
    expect(token).not.toBe(plain);
    expect(unobscureToken(token)).toBe(plain);
  });

  it("renders profile selector dropdown when saved accounts exist in LocalStorage", () => {
    const testAccounts = [
      {
        id: "acc-alt-1",
        profileLabel: "Alt Resident (OSGrid)",
        avatarName: "Alt Resident",
        gridKey: "osgrid",
        token: obscureToken("altpass123"),
      },
    ];
    localStorage.setItem(LINKPOINT_ACCOUNTS_KEY, JSON.stringify(testAccounts));

    render(<LoginHarness />);

    const selectEl = screen.getByLabelText("SAVED PROFILE");
    expect(selectEl).toBeTruthy();
    expect(screen.getByText("Alt Resident (OSGrid)")).toBeTruthy();
  });

  it("populates avatar name, password, and target grid state when selecting a saved profile", () => {
    const testAccounts = [
      {
        id: "acc-main",
        profileLabel: "Main Avatar (Agni)",
        avatarName: "Main Avatar",
        gridKey: "agni",
        token: obscureToken("mainpass"),
      },
      {
        id: "acc-alt",
        profileLabel: "Alt Avatar (OSGrid)",
        avatarName: "Alt Avatar",
        gridKey: "osgrid",
        token: obscureToken("altpass"),
      },
    ];
    localStorage.setItem(LINKPOINT_ACCOUNTS_KEY, JSON.stringify(testAccounts));

    render(<LoginHarness />);

    const selectEl = screen.getByLabelText("SAVED PROFILE");
    const avatarInput = screen.getByLabelText("Avatar Name");
    const passwordInput = screen.getByLabelText("Password");

    // Select Alt Avatar from dropdown
    fireEvent.change(selectEl, { target: { value: "acc-alt" } });

    expect(avatarInput.value).toBe("Alt Avatar");
    expect(passwordInput.value).toBe("altpass");
  });

  it("persists new credentials to LocalStorage when clicking 'Save Profile'", () => {
    render(<LoginHarness />);

    const avatarInput = screen.getByLabelText("Avatar Name");
    const passwordInput = screen.getByLabelText("Password");
    const saveBtn = screen.getByLabelText("Save Profile");

    fireEvent.change(avatarInput, { target: { value: "New Avatar" } });
    fireEvent.change(passwordInput, { target: { value: "newsecret123" } });
    fireEvent.click(saveBtn);

    const storedRaw = localStorage.getItem(LINKPOINT_ACCOUNTS_KEY);
    expect(storedRaw).toBeTruthy();

    const storedAccounts = JSON.parse(storedRaw);
    const saved = storedAccounts.find((a) => a.avatarName === "New Avatar");

    expect(saved).toBeDefined();
    expect(saved.avatarName).toBe("New Avatar");
    expect(unobscureToken(saved.token)).toBe("newsecret123");
  });

  it("deletes selected entry from LocalStorage and resets fields when clicking 'Remove Profile'", () => {
    const testAccounts = [
      {
        id: "acc-to-delete",
        profileLabel: "Delete Me (Agni)",
        avatarName: "Delete Me",
        gridKey: "agni",
        token: obscureToken("delpass"),
      },
    ];
    localStorage.setItem(LINKPOINT_ACCOUNTS_KEY, JSON.stringify(testAccounts));

    render(<LoginHarness />);

    const removeBtn = screen.getByLabelText("Remove Profile");
    fireEvent.click(removeBtn);

    const storedRaw = localStorage.getItem(LINKPOINT_ACCOUNTS_KEY);
    const storedAccounts = JSON.parse(storedRaw || "[]");
    expect(
      storedAccounts.find((a) => a.id === "acc-to-delete")
    ).toBeUndefined();

    const avatarInput = screen.getByLabelText("Avatar Name");
    expect(avatarInput.value).toBe("");
  });

  it("degrades gracefully if LocalStorage throws an exception when setting item", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    render(<LoginHarness />);

    const avatarInput = screen.getByLabelText("Avatar Name");
    const saveBtn = screen.getByLabelText("Save Profile");

    fireEvent.change(avatarInput, { target: { value: "Graceful Test" } });

    expect(() => fireEvent.click(saveBtn)).not.toThrow();
  });

  it("retains saved accounts in LocalStorage when switching between grid and offline mode", () => {
    const testAccounts = [
      {
        id: "acc-persist",
        profileLabel: "Persist Avatar (Agni)",
        avatarName: "Persist Avatar",
        gridKey: "agni",
        token: obscureToken("persistpass"),
      },
    ];
    localStorage.setItem(LINKPOINT_ACCOUNTS_KEY, JSON.stringify(testAccounts));

    render(<LoginHarness />);

    const offlineTab = screen.getByLabelText("OFFLINE");
    fireEvent.click(offlineTab);

    const storedRaw = localStorage.getItem(LINKPOINT_ACCOUNTS_KEY);
    expect(storedRaw).toBeTruthy();
    expect(JSON.parse(storedRaw).length).toBe(1);
  });
});

describe("Login connection flows (offline & grid)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("routes ENTER OFFLINE to Chat, clears loginBusy and loginError, and shows a local-mode toast", () => {
    render(<LoginHarness />);

    fireEvent.click(screen.getByTestId("probe-go-login"));
    expect(screen.getByTestId("probe-screen")).toHaveTextContent("Login");

    fireEvent.click(screen.getByLabelText("OFFLINE"));
    fireEvent.click(screen.getByLabelText("Enter Offline"));

    expect(screen.getByTestId("probe-busy")).toHaveTextContent("true");

    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(screen.getByTestId("probe-busy")).toHaveTextContent("false");
    expect(screen.getByTestId("probe-error")).toHaveTextContent("");
    expect(screen.getByTestId("probe-screen")).toHaveTextContent("Chat");
    expect(screen.getByTestId("probe-toast").textContent).toMatch(
      /offline.*chat stays local/i
    );
  });

  it("focuses the Chat floater via screenPick when activating ENTER OFFLINE on desktop", () => {
    render(<LoginHarness initialDevice="desk" />);

    fireEvent.click(screen.getByTestId("probe-set-device"));
    fireEvent.click(screen.getByTestId("probe-go-login"));
    expect(screen.getByTestId("probe-screen")).toHaveTextContent("Login");

    fireEvent.click(screen.getByLabelText("OFFLINE"));
    fireEvent.click(screen.getByLabelText("Enter Offline"));

    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(screen.getByTestId("probe-busy")).toHaveTextContent("false");
    expect(screen.getByTestId("probe-error")).toHaveTextContent("");
    expect(screen.getByTestId("probe-screen")).toHaveTextContent("Chat");
    expect(screen.getByTestId("probe-fl-top")).toHaveTextContent("Chat");
    expect(screen.getByTestId("probe-toast").textContent).toMatch(
      /offline.*chat stays local/i
    );
  });

  it("preserves grid unreachable error after 900 ms when activating CONNECT TO GRID", () => {
    render(<LoginHarness />);

    fireEvent.click(screen.getByTestId("probe-go-login"));
    expect(screen.getByTestId("probe-screen")).toHaveTextContent("Login");

    fireEvent.click(screen.getByLabelText("Connect to Grid"));
    expect(screen.getByTestId("probe-busy")).toHaveTextContent("true");

    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(screen.getByTestId("probe-busy")).toHaveTextContent("false");
    expect(screen.getByTestId("probe-screen")).toHaveTextContent("Login");
    expect(screen.getByTestId("probe-error").textContent).toMatch(
      /Unable to reach .*check your connection and try again\./i
    );
  });
});
