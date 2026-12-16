import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import SystemDialog, { validateCustomPaymentAmount } from "../SystemDialog.jsx";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";

function PayDialogTestHarness() {
  const { state, actions } = useApp();
  const logs = actions.getEventBus().getLogs();

  return (
    <div id="app-root">
      <div data-testid="dialog-state">{state.dialog || "NONE"}</div>
      <div data-testid="screen-state">{state.screen}</div>
      <div data-testid="toast-state">{state.toast}</div>
      <div data-testid="balance-state">{state.lindenBalance}</div>
      <div data-testid="last-intent">
        {logs.length > 0 ? JSON.stringify(logs[logs.length - 1]) : "NONE"}
      </div>
      <button
        data-testid="open-pay-dialog"
        onClick={() => actions.setDialog("Pay L$")}
      >
        Open Pay L$
      </button>
      <SystemDialog />
    </div>
  );
}

function renderHarness() {
  return render(
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>
          <PayDialogTestHarness />
        </ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

describe("validateCustomPaymentAmount", () => {
  it("rejects empty, non-numeric, decimal, zero, negative, and excessive amounts", () => {
    expect(validateCustomPaymentAmount("", 4250).valid).toBe(false);
    expect(validateCustomPaymentAmount("   ", 4250).valid).toBe(false);
    expect(validateCustomPaymentAmount("abc", 4250)).toMatchObject({
      valid: false,
      exceedsBalance: false,
    });
    expect(validateCustomPaymentAmount("12.5", 4250)).toMatchObject({
      valid: false,
      exceedsBalance: false,
    });
    expect(validateCustomPaymentAmount("-50", 4250)).toMatchObject({
      valid: false,
      exceedsBalance: false,
      error: "Amount must be a positive number.",
    });
    expect(validateCustomPaymentAmount("0", 4250)).toMatchObject({
      valid: false,
      exceedsBalance: false,
      error: "Amount must be greater than L$ 0.",
    });
    expect(validateCustomPaymentAmount("5000", 4250)).toMatchObject({
      valid: false,
      exceedsBalance: true,
    });
  });

  it("accepts valid positive whole amounts within available balance", () => {
    expect(validateCustomPaymentAmount("250", 4250)).toEqual({
      valid: true,
      amount: 250,
      exceedsBalance: false,
      error: "",
    });
    expect(validateCustomPaymentAmount(" 4250 ", 4250)).toEqual({
      valid: true,
      amount: 4250,
      exceedsBalance: false,
      error: "",
    });
  });
});

describe("SystemDialog Pay L$ Custom Payment Input", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="modal-root"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("preserves standard preset payment button behavior without opening custom input", () => {
    const { getByTestId, getByText, queryByTestId } = renderHarness();

    fireEvent.click(getByTestId("open-pay-dialog"));
    expect(getByTestId("dialog-state").textContent).toBe("Pay L$");
    expect(queryByTestId("custom-payment-section")).toBeNull();

    fireEvent.click(getByText("L$ 450"));

    expect(getByTestId("dialog-state").textContent).toBe("NONE");
    expect(getByTestId("toast-state").textContent).toContain("L$ 450");
    const lastIntent = JSON.parse(getByTestId("last-intent").textContent);
    expect(lastIntent.type).toBe("DIALOG_ACTION");
    expect(lastIntent.payload.actionId).toBe("L$ 450");
  });

  it("reveals inline numeric FormInput when OTHER AMOUNT is clicked without closing dialog", () => {
    const { getByTestId, getByText, getByLabelText } = renderHarness();

    fireEvent.click(getByTestId("open-pay-dialog"));
    fireEvent.click(getByText("OTHER AMOUNT"));

    expect(getByTestId("dialog-state").textContent).toBe("Pay L$");
    expect(getByTestId("custom-payment-section")).toBeTruthy();

    const input = getByLabelText("CUSTOM AMOUNT (L$)");
    expect(input).toBeTruthy();
    expect(input.getAttribute("inputmode")).toBe("numeric");
    expect(getByTestId("custom-payment-topup")).toBeTruthy();
  });

  it("validates non-numeric, negative, zero, and balance-exceeding custom amounts", () => {
    const { getByTestId, getByText, getByLabelText } = renderHarness();

    fireEvent.click(getByTestId("open-pay-dialog"));
    fireEvent.click(getByText("OTHER AMOUNT"));

    const input = getByLabelText("CUSTOM AMOUNT (L$)");
    const submitBtn = getByTestId("custom-payment-submit");

    // Empty submission
    fireEvent.click(submitBtn);
    expect(getByText(/Enter a payment amount in L\$\./)).toBeTruthy();
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(getByTestId("dialog-state").textContent).toBe("Pay L$");

    // Non-numeric input
    fireEvent.change(input, { target: { value: "abc" } });
    fireEvent.click(submitBtn);
    expect(getByText(/Enter a valid whole number in L\$\./)).toBeTruthy();
    expect(getByTestId("dialog-state").textContent).toBe("Pay L$");

    // Negative input
    fireEvent.change(input, { target: { value: "-75" } });
    fireEvent.click(submitBtn);
    expect(getByText(/Amount must be a positive number\./)).toBeTruthy();
    expect(getByTestId("dialog-state").textContent).toBe("Pay L$");

    // Zero input
    fireEvent.change(input, { target: { value: "0" } });
    fireEvent.click(submitBtn);
    expect(getByText(/Amount must be greater than L\$ 0\./)).toBeTruthy();
    expect(getByTestId("dialog-state").textContent).toBe("Pay L$");

    // Exceeds available balance (default 4250)
    fireEvent.change(input, { target: { value: "9999" } });
    fireEvent.click(submitBtn);
    expect(getByText(/Exceeds available balance \(L\$ 4,250\)\./)).toBeTruthy();
    expect(getByTestId("dialog-state").textContent).toBe("Pay L$");
  });

  it("dispatches DIALOG_ACTION with numeric amount and updates balance on valid custom payment", () => {
    const { getByTestId, getByText, getByLabelText } = renderHarness();

    fireEvent.click(getByTestId("open-pay-dialog"));
    fireEvent.click(getByText("OTHER AMOUNT"));

    const input = getByLabelText("CUSTOM AMOUNT (L$)");
    fireEvent.change(input, { target: { value: "750" } });

    const submitBtn = getByTestId("custom-payment-submit");
    expect(submitBtn.textContent).toBe("PAY L$ 750");

    fireEvent.click(submitBtn);

    expect(getByTestId("dialog-state").textContent).toBe("NONE");
    expect(getByTestId("balance-state").textContent).toBe("3500");
    expect(getByTestId("toast-state").textContent).toBe(
      "Pay Sunset Lamp v3 — L$ 750"
    );

    const lastIntent = JSON.parse(getByTestId("last-intent").textContent);
    expect(lastIntent.type).toBe("DIALOG_ACTION");
    expect(lastIntent.payload).toMatchObject({
      dialogKey: "Pay L$",
      actionId: "CUSTOM_PAYMENT",
      label: "L$ 750",
      title: "Pay Sunset Lamp v3",
      amount: 750,
    });
  });

  it("submits valid custom payment on Enter key press", () => {
    const { getByTestId, getByText, getByLabelText } = renderHarness();

    fireEvent.click(getByTestId("open-pay-dialog"));
    fireEvent.click(getByText("OTHER AMOUNT"));

    const input = getByLabelText("CUSTOM AMOUNT (L$)");
    fireEvent.change(input, { target: { value: "125" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(getByTestId("dialog-state").textContent).toBe("NONE");
    expect(getByTestId("balance-state").textContent).toBe("4125");
    const lastIntent = JSON.parse(getByTestId("last-intent").textContent);
    expect(lastIntent.type).toBe("DIALOG_ACTION");
    expect(lastIntent.payload.amount).toBe(125);
  });

  it("navigates to Transactions when TOP UP L$ currency top-up action is clicked", () => {
    const { getByTestId, getByText } = renderHarness();

    fireEvent.click(getByTestId("open-pay-dialog"));
    fireEvent.click(getByText("OTHER AMOUNT"));
    fireEvent.click(getByTestId("custom-payment-topup"));

    expect(getByTestId("dialog-state").textContent).toBe("NONE");
    expect(getByTestId("screen-state").textContent).toBe("Transactions");
    expect(getByTestId("toast-state").textContent).toContain("Top up L$");

    const lastIntent = JSON.parse(getByTestId("last-intent").textContent);
    expect(lastIntent.type).toBe("DIALOG_ACTION");
    expect(lastIntent.payload.actionId).toBe("TOP_UP_LINDEN");
  });
});
