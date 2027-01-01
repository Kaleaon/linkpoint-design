import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import ToggleGroup, { ToggleButton } from "./ToggleGroup.jsx";

describe("ToggleGroup & ToggleButton Components", () => {
  it("renders native button elements with explicit aria-pressed state and non-color active indicator", () => {
    const onSelect = vi.fn();

    render(
      <ToggleGroup label="Login mode">
        <ToggleButton
          active={true}
          label="GRID LOGIN"
          onClick={() => onSelect("grid")}
        >
          GRID LOGIN
        </ToggleButton>
        <ToggleButton
          active={false}
          label="OFFLINE"
          onClick={() => onSelect("offline")}
        >
          OFFLINE
        </ToggleButton>
      </ToggleGroup>
    );

    const group = screen.getByRole("group", { name: "Login mode" });
    expect(group).toBeInTheDocument();

    const gridBtn = screen.getByRole("button", { name: "GRID LOGIN" });
    const offlineBtn = screen.getByRole("button", { name: "OFFLINE" });

    expect(gridBtn.tagName.toLowerCase()).toBe("button");
    expect(gridBtn.getAttribute("type")).toBe("button");
    expect(gridBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      gridBtn.querySelector('[data-toggle-indicator="check"]')
    ).not.toBeNull();

    expect(offlineBtn.tagName.toLowerCase()).toBe("button");
    expect(offlineBtn.getAttribute("type")).toBe("button");
    expect(offlineBtn.getAttribute("aria-pressed")).toBe("false");
    expect(
      offlineBtn.querySelector('[data-toggle-indicator="check"]')
    ).toBeNull();

    fireEvent.click(offlineBtn);
    expect(onSelect).toHaveBeenCalledWith("offline");
  });
});
