import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, fireEvent, screen, act } from "@testing-library/react";
import { AppProvider } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";
import Login from "../Login.jsx";
import {
  JOIN_FLOW_URLS,
  buildJoinHandoffUrl,
  filterMfaCode,
  isAccountCreationAvailable,
  isForgotPasswordAvailable,
  parseJoinFlowUrl,
} from "../loginAuthHelpers.js";
import { LINKPOINT_ACCOUNTS_KEY } from "../../hooks/useAppState.js";

function LoginHarness() {
  return (
    <FocusStackProvider>
      <AppProvider>
        <ThemeProvider>
          <Login />
        </ThemeProvider>
      </AppProvider>
    </FocusStackProvider>
  );
}

describe("loginAuthHelpers unit contracts", () => {
  it("filters MFA codes to letters, digits, spaces, and hyphens up to 32 characters", () => {
    expect(filterMfaCode("123-456!@#")).toBe("123-456");
    expect(filterMfaCode("AB cd-90_$%^&*()")).toBe("AB cd-90");
    expect(filterMfaCode("A".repeat(45))).toBe("A".repeat(32));
  });

  it("gates signup and password recovery on Linden system grids or explicit endpoints", () => {
    expect(
      isAccountCreationAvailable(
        { key: "agni", host: "login.agni.lindenlab.com" },
        "grid"
      )
    ).toBe(true);
    expect(
      isAccountCreationAvailable(
        { key: "aditi", host: "login.aditi.lindenlab.com" },
        "grid"
      )
    ).toBe(true);
    expect(
      isAccountCreationAvailable(
        {
          key: "custom-ll",
          host: "https://custom.lindenlab.com/cgi-bin/login",
        },
        "grid"
      )
    ).toBe(true);
    expect(
      isAccountCreationAvailable(
        { key: "osgrid", host: "login.osgrid.org" },
        "grid"
      )
    ).toBe(false);
    expect(
      isAccountCreationAvailable(
        { key: "kitely", host: "login.kitely.com" },
        "grid"
      )
    ).toBe(false);
    expect(
      isAccountCreationAvailable(
        { key: "agni", host: "login.agni.lindenlab.com" },
        "offline"
      )
    ).toBe(false);
    expect(
      isAccountCreationAvailable(
        {
          key: "custom-os",
          host: "login.example.org:8002",
          registerUrl: "https://example.org/register",
        },
        "grid"
      )
    ).toBe(true);
    expect(
      isForgotPasswordAvailable(
        {
          key: "custom-os",
          host: "login.example.org:8002",
          passwordUrl: "https://example.org/forgot",
        },
        "grid"
      )
    ).toBe(true);
  });

  it("parses secondlife:///app/floaterjoin/ actions and redacts password in toString()", () => {
    expect(parseJoinFlowUrl("secondlife:///app/floaterjoin/close")).toEqual({
      action: "close",
    });
    expect(parseJoinFlowUrl("secondlife:///app/floaterjoin/tos")).toEqual({
      action: "tos",
    });
    expect(parseJoinFlowUrl("secondlife:///app/floaterjoin/tc")).toEqual({
      action: "tc",
    });
    expect(parseJoinFlowUrl("secondlife:///app/floaterjoin/privacy")).toEqual({
      action: "privacy",
    });

    const uri = buildJoinHandoffUrl("Nova Resident", "P@ss+Word%99");
    const parsed = parseJoinFlowUrl(uri);
    expect(parsed).not.toBeNull();
    expect(parsed.action).toBe("join");
    expect(parsed.username).toBe("Nova Resident");
    expect(parsed.password).toBe("P@ss+Word%99");
    expect(String(parsed)).not.toContain("P@ss+Word%99");

    // Reject blank username, empty password, or malformed escape
    expect(
      parseJoinFlowUrl("secondlife:///app/floaterjoin/join/%20/pass")
    ).toBeNull();
    expect(
      parseJoinFlowUrl("secondlife:///app/floaterjoin/join/Nova/")
    ).toBeNull();
    expect(
      parseJoinFlowUrl("secondlife:///app/floaterjoin/join/Nova/%ZZ")
    ).toBeNull();
    expect(parseJoinFlowUrl("https://join.secondlife.com/")).toBeNull();
  });
});

describe("Login MFA, Modal Join Sheet, and External Recovery flows", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("shows Create Account and Forgot Password on Agni/Aditi and hides them on OSgrid, Kitely, and Offline mode", () => {
    render(<LoginHarness />);

    // Default grid is Agni
    expect(screen.getByLabelText("Create Account")).toBeTruthy();
    expect(screen.getByLabelText("Forgot Password")).toBeTruthy();

    // Switch to Aditi -> still shown
    fireEvent.click(screen.getByLabelText("Select grid Aditi (Beta)"));
    expect(screen.getByLabelText("Create Account")).toBeTruthy();
    expect(screen.getByLabelText("Forgot Password")).toBeTruthy();

    // Switch to OSgrid -> hidden immediately
    fireEvent.click(screen.getByLabelText("Select grid OSgrid"));
    expect(screen.queryByLabelText("Create Account")).toBeNull();
    expect(screen.queryByLabelText("Forgot Password")).toBeNull();

    // Switch to Kitely -> hidden immediately
    fireEvent.click(screen.getByLabelText("Select grid Kitely"));
    expect(screen.queryByLabelText("Create Account")).toBeNull();
    expect(screen.queryByLabelText("Forgot Password")).toBeNull();

    // Switch back to Agni -> shown again
    fireEvent.click(screen.getByLabelText("Select grid Agni (Main)"));
    expect(screen.getByLabelText("Create Account")).toBeTruthy();
    expect(screen.getByLabelText("Forgot Password")).toBeTruthy();

    // Switch to Offline mode -> hidden immediately
    fireEvent.click(screen.getByLabelText("OFFLINE"));
    expect(screen.queryByLabelText("Create Account")).toBeNull();
    expect(screen.queryByLabelText("Forgot Password")).toBeNull();
  });

  it("handles MFA challenge with polite status banner, filtered one-time-code input, blank blocking, retry without clearing password, CrystalLoader, and device trust", () => {
    render(<LoginHarness />);

    const avatarInput = screen.getByLabelText("Avatar Name");
    const passwordInput = screen.getByLabelText("Password");
    fireEvent.change(avatarInput, { target: { value: "Mfa Resident" } });
    fireEvent.change(passwordInput, { target: { value: "KeepMyPass!9" } });

    const connectBtn = screen.getByLabelText("Connect to Grid");
    fireEvent.click(connectBtn);

    // While loginBusy is true: CrystalLoader renders inside primary button, grid & account controls are disabled
    expect(screen.getByRole("img", { name: "Loading" })).toBeTruthy();
    expect(screen.getByLabelText("Create Account").disabled).toBe(true);
    expect(screen.getByLabelText("Forgot Password").disabled).toBe(true);
    expect(
      screen.getByLabelText("Select grid OSgrid").getAttribute("aria-disabled")
    ).toBe("true");

    act(() => {
      vi.advanceTimersByTime(950);
    });

    // MFA challenge revealed
    const statusBanner = screen.getByRole("status");
    expect(statusBanner.getAttribute("aria-live")).toBe("polite");

    const codeInput = screen.getByLabelText("Authenticator Code");
    expect(codeInput.getAttribute("autocomplete")).toBe("one-time-code");

    const trustSwitch = screen.getByRole("switch", {
      name: /trust this device/i,
    });
    expect(trustSwitch.getAttribute("aria-checked")).toBe("false");

    // Submitting a blank code is blocked with clear feedback
    fireEvent.click(screen.getByLabelText("Verify Authenticator Code"));
    expect(
      screen.getByText(/Enter your authenticator code to continue/i)
    ).toBeTruthy();

    // Input filtering strips unsupported characters and caps at 32 chars
    fireEvent.change(codeInput, {
      target: { value: "000-000!@#$%" },
    });
    expect(codeInput.value).toBe("000-000");

    // Submit invalid MFA code -> mfa_failed without clearing password
    fireEvent.click(screen.getByLabelText("Verify Authenticator Code"));
    expect(screen.getByRole("img", { name: "Loading" })).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(950);
    });

    expect(screen.getByText(/Authenticator code was rejected/i)).toBeTruthy();
    expect(screen.getByLabelText("Password").value).toBe("KeepMyPass!9");

    // Toggle device trust and submit valid code
    fireEvent.click(trustSwitch);
    expect(trustSwitch.getAttribute("aria-checked")).toBe("true");
    fireEvent.change(codeInput, { target: { value: "123 456" } });
    fireEvent.click(screen.getByLabelText("Verify Authenticator Code"));
    act(() => {
      vi.advanceTimersByTime(950);
    });

    expect(screen.queryByLabelText("Authenticator Code")).toBeNull();
    expect(screen.getByText(/device trusted/i)).toBeTruthy();
  });

  it("opens modal join sheet via AccessibleDialogPortal, handles legal links, prefills credentials without localStorage writes, and restores focus", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    render(<LoginHarness />);

    const createBtn = screen.getByLabelText("Create Account");
    createBtn.focus();
    fireEvent.click(createBtn);

    // Modal portal is open
    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");

    // Legal actions open external tabs with noopener,noreferrer
    fireEvent.click(screen.getByLabelText("Open Terms of Service"));
    expect(openSpy).toHaveBeenCalledWith(
      JOIN_FLOW_URLS.TERMS_OF_SERVICE_URL,
      "_blank",
      "noopener,noreferrer"
    );
    fireEvent.click(screen.getByLabelText("Open Terms and Conditions"));
    expect(openSpy).toHaveBeenCalledWith(
      JOIN_FLOW_URLS.TERMS_AND_CONDITIONS_URL,
      "_blank",
      "noopener,noreferrer"
    );
    fireEvent.click(screen.getByLabelText("Open Privacy Policy"));
    expect(openSpy).toHaveBeenCalledWith(
      JOIN_FLOW_URLS.PRIVACY_POLICY_URL,
      "_blank",
      "noopener,noreferrer"
    );

    // Fill join credentials and submit simulated join handoff
    fireEvent.change(screen.getByLabelText("New Avatar Name"), {
      target: { value: "Nova Resident" },
    });
    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "JoinSecret#2026" },
    });
    fireEvent.click(screen.getByLabelText("Complete Signup and Prefill Login"));

    // Dialog closes, focus returns to Create Account button
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(createBtn);

    // Credentials are prefilled on the login card
    expect(screen.getByLabelText("Avatar Name").value).toBe("Nova Resident");
    expect(screen.getByLabelText("Password").value).toBe("JoinSecret#2026");

    // Plaintext password is never written to localStorage or logged
    expect(localStorage.getItem(LINKPOINT_ACCOUNTS_KEY)).toBeNull();
    const allLogs = logSpy.mock.calls.flat().join(" ");
    expect(allLogs).not.toContain("JoinSecret#2026");
  });

  it("opens Forgot Password externally and renders inline Reset Password and Help on bad_credentials for supported grids", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);

    render(<LoginHarness />);

    // Forgot Password button on login card opens externally without a modal
    fireEvent.click(screen.getByLabelText("Forgot Password"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(openSpy).toHaveBeenCalledWith(
      JOIN_FLOW_URLS.FORGOT_PASSWORD_URL,
      "_blank",
      "noopener,noreferrer"
    );

    openSpy.mockClear();

    // Trigger bad_credentials by submitting wrong password
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrong" },
    });
    fireEvent.click(screen.getByLabelText("Connect to Grid"));
    act(() => {
      vi.advanceTimersByTime(950);
    });

    const resetBtn = screen.getByLabelText("Reset Password");
    const helpBtn = screen.getByLabelText("Help");
    expect(resetBtn).toBeTruthy();
    expect(helpBtn).toBeTruthy();

    fireEvent.click(resetBtn);
    expect(openSpy).toHaveBeenCalledWith(
      JOIN_FLOW_URLS.FORGOT_PASSWORD_URL,
      "_blank",
      "noopener,noreferrer"
    );

    fireEvent.click(helpBtn);
    expect(openSpy).toHaveBeenCalledWith(
      JOIN_FLOW_URLS.HELP_URL,
      "_blank",
      "noopener,noreferrer"
    );
  });
});
