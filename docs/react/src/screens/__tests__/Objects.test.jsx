import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";
import Objects, {
  PAY_PRICE_DEFAULT,
  PAY_PRICE_HIDE,
  resolveObjectPayPrices,
} from "../Objects.jsx";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";

function ObjectsTestHarness() {
  const { state } = useApp();
  return (
    <div id="app-root">
      <div data-testid="balance-state">{state.lindenBalance}</div>
      <div data-testid="toast-state">{state.toast}</div>
      <Objects />
    </div>
  );
}

function renderObjects() {
  return render(
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>
          <ObjectsTestHarness />
        </ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

describe("resolveObjectPayPrices", () => {
  it("applies Firestorm PAY_HIDE and PAY_DEFAULT rules", () => {
    expect(
      resolveObjectPayPrices({
        defaultPayPrice: PAY_PRICE_HIDE,
        buttons: [25, PAY_PRICE_DEFAULT, 100, PAY_PRICE_HIDE],
      })
    ).toEqual({
      allowCustomAmount: false,
      suggestedCustomAmount: null,
      fastPayButtons: [25, 5, 100],
    });

    expect(
      resolveObjectPayPrices({
        defaultPayPrice: 50,
        buttons: [10, 20, 30, 40],
      })
    ).toEqual({
      allowCustomAmount: true,
      suggestedCustomAmount: 50,
      fastPayButtons: [10, 20, 30, 40],
    });
  });
});

describe("Objects commerce flows", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="modal-root"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders dynamic scripted fast-pay buttons and custom L$ input in PAY OBJECT modal", () => {
    renderObjects();

    // Open Sunset Lamp v3 in INSPECT subview
    fireEvent.click(screen.getByLabelText("Inspect Sunset Lamp v3"));
    fireEvent.click(screen.getByTestId("objects-pay-trigger"));

    expect(screen.getByTestId("object-pay-modal")).toBeTruthy();
    // Scripted fast-pay buttons for Sunset Lamp v3: 25, 75, 150, 500 (not hardcoded 10/50)
    expect(screen.getByTestId("object-fast-pay-25")).toBeTruthy();
    expect(screen.getByTestId("object-fast-pay-75")).toBeTruthy();
    expect(screen.getByTestId("object-fast-pay-150")).toBeTruthy();
    expect(screen.getByTestId("object-fast-pay-500")).toBeTruthy();
    expect(screen.queryByText("PAY L$ 10")).toBeNull();
    expect(screen.queryByText("PAY L$ 50")).toBeNull();

    // Custom input is pre-filled with suggested amount (25) and accepts custom values
    const customInput = screen.getByTestId("object-custom-pay-input");
    expect(customInput.value).toBe("25");

    fireEvent.change(customInput, { target: { value: "0" } });
    fireEvent.click(screen.getByTestId("object-custom-pay-submit"));
    expect(screen.getByTestId("object-custom-pay-error")).toBeTruthy();

    fireEvent.change(customInput, { target: { value: "120" } });
    fireEvent.click(screen.getByTestId("object-custom-pay-submit"));

    expect(screen.queryByTestId("object-pay-modal")).toBeNull();
    expect(screen.getByTestId("balance-state").textContent).toBe("4130");
    expect(screen.getByTestId("toast-state").textContent).toContain("L$ 120");
  });

  it("opens BUY OBJECT confirmation modal with permissions, price, and deducts balance on confirm", () => {
    renderObjects();

    fireEvent.click(screen.getByLabelText("Inspect Sunset Lamp v3"));
    fireEvent.click(screen.getByTestId("objects-buy-trigger"));

    const modal = screen.getByTestId("object-buy-modal");
    expect(modal).toBeTruthy();
    expect(modal.textContent).toContain("Confirm In-World Object Purchase");
    expect(modal.textContent).toContain("Copy");
    expect(modal.textContent).toContain("Mod / Copy / No-Trans");
    expect(modal.textContent).toContain("L$ 150");

    fireEvent.click(screen.getByTestId("object-buy-confirm"));

    expect(screen.queryByTestId("object-buy-modal")).toBeNull();
    expect(screen.getByTestId("balance-state").textContent).toBe("4100");
    expect(screen.getByTestId("toast-state").textContent).toContain(
      "Purchased Sunset Lamp v3"
    );
  });
});
