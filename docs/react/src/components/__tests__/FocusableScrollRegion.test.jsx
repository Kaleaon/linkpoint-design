import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import FocusableScrollRegion from "../FocusableScrollRegion.jsx";

describe("FocusableScrollRegion", () => {
  it("renders a focusable region with aria-label and overflowY auto", () => {
    render(
      <FocusableScrollRegion ariaLabel="Nearby preview list">
        <div>Row 1</div>
      </FocusableScrollRegion>
    );

    const region = screen.getByRole("region", { name: "Nearby preview list" });
    expect(region.getAttribute("tabindex")).toBe("0");
    expect(region.style.overflowY).toBe("auto");
  });

  it("stops propagation of vertical scroll keys while allowing other keys to bubble", () => {
    const parentKeyDown = vi.fn();
    render(
      <div onKeyDown={parentKeyDown}>
        <FocusableScrollRegion ariaLabel="Scrollable items">
          <div>Item 1</div>
        </FocusableScrollRegion>
      </div>
    );

    const region = screen.getByRole("region", { name: "Scrollable items" });
    for (const key of [
      "ArrowUp",
      "ArrowDown",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ]) {
      fireEvent.keyDown(region, { key });
    }
    expect(parentKeyDown).not.toHaveBeenCalled();

    fireEvent.keyDown(region, { key: "Escape" });
    expect(parentKeyDown).toHaveBeenCalledTimes(1);
  });
});
