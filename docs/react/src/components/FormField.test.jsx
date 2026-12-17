import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import FormField from "./FormField.jsx";
import FormInput from "./FormInput.jsx";
import FormSelect from "./FormSelect.jsx";
import FormSwitch from "./FormSwitch.jsx";

describe("Linkpoint React FormField & Controls", () => {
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
    const errorMsg = screen.getByText("> Grid name already exists");

    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(errorMsg.id).toBeTruthy();
    expect(input.getAttribute("aria-errormessage")).toBe(errorMsg.id);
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
    const errorMsg = screen.getByText("> Test err");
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
    const err = screen.getByText("> Selection required");

    expect(select.id).toBe(label.getAttribute("for"));
    expect(select.getAttribute("aria-invalid")).toBe("true");
    expect(select.getAttribute("aria-errormessage")).toBe(err.id);
    expect(select.getAttribute("aria-describedby")).toContain(desc.id);
    expect(select.getAttribute("aria-describedby")).toContain(err.id);
    expect(select.getAttribute("data-form-select")).toBe("true");
  });
});
