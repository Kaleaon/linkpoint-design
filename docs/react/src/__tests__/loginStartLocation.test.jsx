import "@testing-library/jest-dom/vitest";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { KthemeProvider } from "@ktheme/react";
import Login from "../screens/Login.jsx";
import {
  LINKPOINT_ACCOUNTS_KEY,
  normalizeLoginStart,
  obscureToken,
} from "../hooks/useAppState.js";

function renderLogin() {
  return render(
    <AppProvider>
      <KthemeProvider themeId="navy-gold">
        <ThemeProvider>
          <Login />
        </ThemeProvider>
      </KthemeProvider>
    </AppProvider>
  );
}

describe("normalizeLoginStart", () => {
  it("normalizes last and home directly", () => {
    expect(normalizeLoginStart("last")).toEqual({ ok: true, start: "last" });
    expect(normalizeLoginStart("home")).toEqual({ ok: true, start: "home" });
    expect(normalizeLoginStart("unknown")).toEqual({ ok: true, start: "last" });
  });

  it("rejects empty or whitespace-only custom start input", () => {
    expect(normalizeLoginStart("custom", "").ok).toBe(false);
    expect(normalizeLoginStart("custom", "   ").ok).toBe(false);
  });

  it("normalizes plain region names, SLURLs, and uri: strings to LoginClient.normalizeStart format", () => {
    expect(normalizeLoginStart("custom", "Da Boom")).toEqual({
      ok: true,
      start: "uri:Da Boom&128&128&20",
    });
    expect(normalizeLoginStart("custom", "Ahern/64/96/24")).toEqual({
      ok: true,
      start: "uri:Ahern&64&96&24",
    });
    expect(
      normalizeLoginStart("custom", "secondlife://Ahern/64/96/24")
    ).toEqual({
      ok: true,
      start: "uri:Ahern&64&96&24",
    });
    expect(
      normalizeLoginStart(
        "custom",
        "https://maps.secondlife.com/secondlife/Sandbox%20Cordova/120/130/22"
      )
    ).toEqual({
      ok: true,
      start: "uri:Sandbox Cordova&120&130&22",
    });
    expect(normalizeLoginStart("custom", "uri:Da Boom&100&110&25")).toEqual({
      ok: true,
      start: "uri:Da Boom&100&110&25",
    });
  });

  it("rejects malformed SLURLs and invalid coordinates", () => {
    expect(normalizeLoginStart("custom", "secondlife://").ok).toBe(false);
    expect(normalizeLoginStart("custom", "https://example.com/nope").ok).toBe(
      false
    );
    expect(normalizeLoginStart("custom", "Ahern/notanumber/128/20").ok).toBe(
      false
    );
    expect(normalizeLoginStart("custom", "uri:Ahern&abc&128&20").ok).toBe(
      false
    );
  });
});

describe("Login Start at selector", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it("defaults to Last location and toggles custom region input when switching options", () => {
    renderLogin();

    const startSelect = screen.getByLabelText(/START AT/i);
    expect(startSelect).toBeInTheDocument();
    expect(startSelect.value).toBe("last");
    expect(
      screen.queryByLabelText(/Custom region or SLURL/i)
    ).not.toBeInTheDocument();

    fireEvent.change(startSelect, { target: { value: "home" } });
    expect(startSelect.value).toBe("home");
    expect(
      screen.queryByLabelText(/Custom region or SLURL/i)
    ).not.toBeInTheDocument();

    fireEvent.change(startSelect, { target: { value: "custom" } });
    expect(startSelect.value).toBe("custom");
    expect(
      screen.getByLabelText(/Custom region or SLURL/i)
    ).toBeInTheDocument();

    fireEvent.change(startSelect, { target: { value: "last" } });
    expect(
      screen.queryByLabelText(/Custom region or SLURL/i)
    ).not.toBeInTheDocument();
  });

  it("hides START AT and custom region input in offline mode", () => {
    renderLogin();

    const startSelect = screen.getByLabelText(/START AT/i);
    fireEvent.change(startSelect, { target: { value: "custom" } });
    expect(
      screen.getByLabelText(/Custom region or SLURL/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "OFFLINE" }));
    expect(screen.queryByLabelText(/START AT/i)).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Custom region or SLURL/i)
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "GRID LOGIN" }));
    expect(screen.getByLabelText(/START AT/i)).toBeInTheDocument();
  });

  it("rejects empty or whitespace-only custom start input immediately without connecting", () => {
    vi.useFakeTimers();
    renderLogin();

    fireEvent.change(screen.getByLabelText(/START AT/i), {
      target: { value: "custom" },
    });
    fireEvent.change(screen.getByLabelText(/Custom region or SLURL/i), {
      target: { value: "   " },
    });

    const connectBtn = screen.getByRole("button", { name: "Connect to Grid" });
    fireEvent.click(connectBtn);

    expect(
      screen.getByText(/Enter a custom region name or SLURL to start at\./i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/CONNECTING/i)).not.toBeInTheDocument();
  });

  it("starts connecting when a valid custom region or SLURL is entered", () => {
    vi.useFakeTimers();
    renderLogin();

    fireEvent.change(screen.getByLabelText(/START AT/i), {
      target: { value: "custom" },
    });
    fireEvent.change(screen.getByLabelText(/Custom region or SLURL/i), {
      target: { value: "secondlife://Ahern/128/128/24" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Connect to Grid" }));
    expect(screen.getByText(/CONNECTING/i)).toBeInTheDocument();
  });

  it("saves and restores profile start locations from localStorage and defaults legacy profiles to last", () => {
    localStorage.setItem(
      LINKPOINT_ACCOUNTS_KEY,
      JSON.stringify([
        {
          id: "acc-legacy",
          profileLabel: "Legacy Avatar (Agni)",
          avatarName: "Legacy Avatar",
          gridKey: "agni",
          token: obscureToken("secret"),
        },
        {
          id: "acc-custom",
          profileLabel: "Explorer Avatar (Agni)",
          avatarName: "Explorer Avatar",
          gridKey: "agni",
          token: obscureToken("secret2"),
          startLocation: "custom",
          customStart: "secondlife://Da%20Boom/128/128/24",
        },
      ])
    );

    const { unmount } = renderLogin();

    // First account has no startLocation key -> defaults to "last" and ""
    expect(screen.getByLabelText(/START AT/i).value).toBe("last");

    // Switching to saved profile with custom start restores both fields
    const profileSelect = screen.getByLabelText(/SAVED PROFILE/i);
    fireEvent.change(profileSelect, { target: { value: "acc-custom" } });
    expect(screen.getByLabelText(/START AT/i).value).toBe("custom");
    expect(screen.getByLabelText(/Custom region or SLURL/i).value).toBe(
      "secondlife://Da%20Boom/128/128/24"
    );

    // Switching back to legacy profile defaults to "last"
    fireEvent.change(profileSelect, { target: { value: "acc-legacy" } });
    expect(screen.getByLabelText(/START AT/i).value).toBe("last");
    expect(
      screen.queryByLabelText(/Custom region or SLURL/i)
    ).not.toBeInTheDocument();

    // Update legacy profile to "home" and save
    fireEvent.change(screen.getByLabelText(/START AT/i), {
      target: { value: "home" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Profile" }));

    const savedRaw = JSON.parse(localStorage.getItem(LINKPOINT_ACCOUNTS_KEY));
    const updatedLegacy = savedRaw.find((a) => a.id === "acc-legacy");
    expect(updatedLegacy.startLocation).toBe("home");
    expect(updatedLegacy.customStart).toBe("");

    unmount();

    // Re-mounting restores the saved "home" selection for the first profile
    renderLogin();
    expect(screen.getByLabelText(/START AT/i).value).toBe("home");
  });
});
