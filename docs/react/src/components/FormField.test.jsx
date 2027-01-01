import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FormField from "./FormField.jsx";
import FormInput from "./FormInput.jsx";
import FormSelect from "./FormSelect.jsx";
import FormSwitch from "./FormSwitch.jsx";
import { isValidAutoComplete } from "./autocompleteValidation.js";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import Login from "../screens/Login.jsx";
import OfflineGrid from "../screens/OfflineGrid.jsx";

describe("Linkpoint React FormField & Controls", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("binds label htmlFor to input id automatically", () => {
    render(
      <FormField label="AVATAR NAME">
        <FormInput placeholder="Avatar Name" />
      </FormField>
    );

    const label = screen.getByText("AVATAR NAME");
    const input = screen.getByPlaceholderText("Avatar Name");

    expect(label.getAttribute("for")).toBeTruthy();
    expect(input.id).toBe(label.getAttribute("for"));
  });

  it("links description to input via aria-describedby", () => {
    render(
      <FormField label="LOGIN URI" description="e.g. login.example.com:8002">
        <FormInput placeholder="URI" />
      </FormField>
    );

    const input = screen.getByPlaceholderText("URI");
    const desc = screen.getByText("e.g. login.example.com:8002");

    expect(desc.id).toBeTruthy();
    expect(input.getAttribute("aria-describedby")).toBe(desc.id);
  });

  it("links error message via aria-errormessage and aria-describedby", () => {
    render(
      <FormField label="GRID NAME" error="Grid name already exists">
        <FormInput placeholder="Grid Name" />
      </FormField>
    );

    const input = screen.getByPlaceholderText("Grid Name");
    const errorMsg = screen.getByText("Error: Grid name already exists");

    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(errorMsg.id).toBeTruthy();
    expect(errorMsg.getAttribute("role")).toBe("alert");
    expect(errorMsg.getAttribute("aria-atomic")).toBe("true");
    expect(input.getAttribute("aria-errormessage")).toBe(errorMsg.id);
    expect(input.getAttribute("aria-describedby")).toContain(errorMsg.id);
  });

  it("keeps a persistent empty assertive live-region mounted before an error appears and exposes role='alert' on error", () => {
    const { rerender } = render(
      <FormField id="avatar-field" label="AVATAR NAME">
        <FormInput placeholder="Avatar Name" />
      </FormField>
    );

    const liveRegion = document.getElementById("avatar-field-error");
    expect(liveRegion).not.toBeNull();
    expect(liveRegion.getAttribute("aria-live")).toBe("assertive");
    expect(liveRegion.getAttribute("aria-atomic")).toBe("true");
    expect(liveRegion.getAttribute("role")).toBeNull();
    expect(liveRegion.textContent).toBe("");

    rerender(
      <FormField
        id="avatar-field"
        label="AVATAR NAME"
        error="Avatar name is required."
      >
        <FormInput placeholder="Avatar Name" />
      </FormField>
    );

    expect(liveRegion.getAttribute("role")).toBe("alert");
    expect(screen.getByRole("alert")).toBe(liveRegion);
    expect(liveRegion.textContent).toBe("Error: Avatar name is required.");
    const input = screen.getByPlaceholderText("Avatar Name");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("avatar-field-error");
  });

  it("merges FormField aria-describedby with an explicit child aria-describedby", () => {
    render(
      <FormField
        id="pwd-field"
        label="PASSWORD"
        description="Enter your grid password"
        error="Password is required."
      >
        <FormInput
          placeholder="Password"
          aria-describedby="login-error-banner"
        />
      </FormField>
    );

    const input = screen.getByPlaceholderText("Password");
    const describedBy = input.getAttribute("aria-describedby").split(/\s+/);
    expect(describedBy).toContain("pwd-field-desc");
    expect(describedBy).toContain("pwd-field-error");
    expect(describedBy).toContain("login-error-banner");
  });

  it("renders FormSwitch with role='switch' and correct aria-checked", () => {
    render(
      <FormField label="ANIMATED LOGO">
        <FormSwitch checked={true} />
      </FormField>
    );

    const switchEl = screen.getByRole("switch");
    expect(switchEl.getAttribute("aria-checked")).toBe("true");
  });

  it("uses default PALETTES.ink.c theme fallback tokens when rendered outside ThemeProvider", () => {
    render(
      <FormField label="TEST FIELD" description="Test desc" error="Test err">
        <FormSwitch checked={true} />
      </FormField>
    );

    const label = screen.getByText("TEST FIELD");
    const desc = screen.getByText("Test desc");
    const errorMsg = screen.getByText("Error: Test err");
    const switchEl = screen.getByRole("switch");

    // Standard PALETTES.ink.c tokens: pri=#6CFF9A, ink2=#A7C8BC, err=#CF6679
    expect(label.style.color).toBe("rgb(108, 255, 154)");
    expect(desc.style.color).toBe("rgb(167, 200, 188)");
    expect(errorMsg.style.color).toBe("rgb(207, 102, 121)");
    expect(switchEl.style.backgroundColor).toBe("rgb(31, 102, 64)");
  });

  it("binds FormSelect to FormFieldContext label, description, error state, and tokens", () => {
    render(
      <FormField
        label="GRID SELECTOR"
        description="Choose a Second Life or OpenSim grid"
        error="Selection required"
      >
        <FormSelect aria-label="Grid selector" defaultValue="agni">
          <option value="agni">Agni (Main)</option>
          <option value="aditi">Aditi (Beta)</option>
        </FormSelect>
      </FormField>
    );

    const label = screen.getByText("GRID SELECTOR");
    const select = screen.getByRole("combobox", { name: "Grid selector" });
    const desc = screen.getByText("Choose a Second Life or OpenSim grid");
    const err = screen.getByText("Error: Selection required");

    expect(select.id).toBe(label.getAttribute("for"));
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(select.getAttribute("aria-errormessage")).toBe(err.id);
    expect(select.getAttribute("aria-describedby")).toContain(desc.id);
    expect(select.getAttribute("aria-describedby")).toContain(err.id);
    expect(select.getAttribute("data-form-select")).toBe("true");
  });

  it("forwards autoComplete from FormField to FormInput via FormFieldContext without leaking onto wrapper", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(
      <FormField label="AVATAR NAME" autoComplete="username">
        <FormInput placeholder="Avatar Name" />
      </FormField>
    );

    const input = screen.getByPlaceholderText("Avatar Name");
    const wrapper = container.querySelector(".form-field");

    expect(input.getAttribute("autocomplete")).toBe("username");
    expect(wrapper.getAttribute("autocomplete")).toBeNull();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("gives direct FormInput autoComplete prop precedence over FormFieldContext", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <FormField label="FIRST NAME" autoComplete="username">
        <FormInput placeholder="First Name" autoComplete="given-name" />
      </FormField>
    );

    const input = screen.getByPlaceholderText("First Name");
    expect(input.getAttribute("autocomplete")).toBe("given-name");
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("forwards autoComplete from FormField to native input children", () => {
    render(
      <FormField label="NATIVE FIELD" autoComplete="family-name">
        <input placeholder="Native Last Name" />
      </FormField>
    );

    const input = screen.getByPlaceholderText("Native Last Name");
    expect(input.getAttribute("autocomplete")).toBe("family-name");
  });

  it("warns in dev/test when invalid WHATWG autoComplete tokens are passed to FormField or FormInput", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    render(
      <FormField label="BAD FIELD" autoComplete="avatar-name">
        <FormInput placeholder="From Context" />
      </FormField>
    );
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0][0]).toContain("[FormField]");
    expect(warnSpy.mock.calls[0][0]).toContain("avatar-name");

    warnSpy.mockClear();

    render(
      <FormField label="BAD DIRECT">
        <FormInput placeholder="Direct Bad" autoComplete="not-a-valid-token" />
      </FormField>
    );
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy.mock.calls[0][0]).toContain("[FormInput]");
    expect(warnSpy.mock.calls[0][0]).toContain("not-a-valid-token");
  });

  it("validates standard simple and compound WHATWG autocomplete tokens accurately", () => {
    expect(isValidAutoComplete("on")).toBe(true);
    expect(isValidAutoComplete("off")).toBe(true);
    expect(isValidAutoComplete("username")).toBe(true);
    expect(isValidAutoComplete("current-password")).toBe(true);
    expect(isValidAutoComplete("new-password")).toBe(true);
    expect(isValidAutoComplete("given-name")).toBe(true);
    expect(isValidAutoComplete("family-name")).toBe(true);
    expect(isValidAutoComplete("section-login username")).toBe(true);
    expect(isValidAutoComplete("shipping given-name")).toBe(true);
    expect(isValidAutoComplete("home email")).toBe(true);
    expect(isValidAutoComplete("username webauthn")).toBe(true);

    expect(isValidAutoComplete("")).toBe(false);
    expect(isValidAutoComplete("   ")).toBe(false);
    expect(isValidAutoComplete("avatar-name")).toBe(false);
    expect(isValidAutoComplete("on username")).toBe(false);
    expect(isValidAutoComplete("home given-name")).toBe(false);
    expect(isValidAutoComplete("section- username")).toBe(false);
  });

  it("renders standard autocomplete tokens on Login personal inputs without scoping server config inputs or blocking paste", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <AppProvider>
        <ThemeProvider>
          <Login />
        </ThemeProvider>
      </AppProvider>
    );

    const avatarInput = screen.getByLabelText("Avatar Name");
    const passwordInput = screen.getByLabelText("Password");

    expect(avatarInput.getAttribute("autocomplete")).toBe("username");
    expect(passwordInput.getAttribute("autocomplete")).toBe("current-password");

    // Copy and paste remain unblocked (WCAG 2.2 SC 3.3.8)
    const pasteEvent = new Event("paste", { bubbles: true, cancelable: true });
    passwordInput.dispatchEvent(pasteEvent);
    expect(pasteEvent.defaultPrevented).toBe(false);

    // Open custom grid form and verify server config fields omit personal tokens
    fireEvent.click(screen.getByText("+ CUSTOM"));
    const gridNameInput = screen.getByPlaceholderText(
      "optional — defaults to host name"
    );
    const loginUriInput = screen.getByPlaceholderText(
      "login URI (e.g. grid.kitely.com:8002)"
    );
    expect(gridNameInput.getAttribute("autocomplete")).toBeNull();
    expect(loginUriInput.getAttribute("autocomplete")).toBeNull();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it("renders given-name, family-name, and new-password autocomplete tokens on OfflineGrid account setup inputs", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <AppProvider>
        <ThemeProvider>
          <OfflineGrid />
        </ThemeProvider>
      </AppProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Account setup" }));

    const firstNameInput = screen.getByLabelText("FIRST NAME");
    const lastNameInput = screen.getByLabelText("LAST NAME");
    const localPasswordInput = screen.getByLabelText("LOCAL PASSWORD");

    expect(firstNameInput.getAttribute("autocomplete")).toBe("given-name");
    expect(lastNameInput.getAttribute("autocomplete")).toBe("family-name");
    expect(localPasswordInput.getAttribute("autocomplete")).toBe(
      "new-password"
    );
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
