import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import RadialPieMenu, {
  RADIAL_PIE_GEOMETRY,
  PIE_SLICES,
} from "./RadialPieMenu.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";

const mockTheme = {
  V: {
    pri: "#00f0ff",
    onpri: "#000000",
    surf: "#111111",
    surf2: "#222222",
    outv: "#333333",
    ink: "#ffffff",
    ink2: "#aaaaaa",
    bg: "#000000",
    rs: "4px",
    rl: "8px",
  },
  t: { font: "sans-serif", dfont: "monospace" },
  ink: (bg, candidates) => (candidates && candidates[0]) || "#000000",
};

function renderWithTheme(ui) {
  return render(
    <ThemeContext.Provider value={mockTheme}>{ui}</ThemeContext.Provider>
  );
}

describe("RadialPieMenu", () => {
  it("matches Android geometry constants (108px outer, 46px inner, 115px safe margin)", () => {
    expect(RADIAL_PIE_GEOMETRY).toEqual({
      outerRadius: 108,
      innerRadius: 46,
      safeMargin: 115,
    });

    renderWithTheme(
      <RadialPieMenu
        target={{ name: "Sunset Lamp v3", type: "object" }}
        x={20}
        y={20}
        bounds={{ width: 400, height: 600 }}
      />
    );

    const menu = screen.getByTestId("radial-pie-menu");
    expect(menu.getAttribute("data-outer-radius")).toBe("108");
    expect(menu.getAttribute("data-inner-radius")).toBe("46");
    expect(menu.getAttribute("data-safe-margin")).toBe("115");
    // Clamped to safeMargin (115px)
    expect(menu.style.left).toBe("115px");
    expect(menu.style.top).toBe("115px");
    expect(PIE_SLICES).toHaveLength(8);
  });

  it("enforces disabled slice states and blocks selection via click and keyboard", () => {
    const onSelect = vi.fn();
    renderWithTheme(
      <RadialPieMenu
        target={{ name: "Nyx Vaher", type: "avatar" }}
        disabledSlices={["pay"]}
        onSelect={onSelect}
      />
    );

    const takeSlice = screen.getByTestId("radial-slice-take");
    const paySlice = screen.getByTestId("radial-slice-pay");
    const profileSlice = screen.getByTestId("radial-slice-profile");

    expect(takeSlice.getAttribute("aria-disabled")).toBe("true");
    expect(takeSlice.getAttribute("data-disabled")).toBe("true");
    expect(paySlice.getAttribute("aria-disabled")).toBe("true");
    expect(profileSlice.getAttribute("aria-disabled")).toBeNull();

    fireEvent.click(takeSlice);
    fireEvent.click(paySlice);
    fireEvent.keyDown(paySlice, { key: "Enter" });
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.click(profileSlice);
    expect(onSelect).toHaveBeenCalledWith("profile", {
      name: "Nyx Vaher",
      type: "avatar",
    });
  });

  it("renders More Actions escalation pill with >=44px target height and triggers onMoreActions", () => {
    const onMoreActions = vi.fn();
    const target = { name: "Sunset Lamp v3", type: "object" };

    renderWithTheme(
      <RadialPieMenu target={target} onMoreActions={onMoreActions} />
    );

    const pill = screen.getByTestId("radial-pie-more-actions");
    expect(pill).toBeTruthy();
    expect(pill.style.minHeight).toBe("44px");

    fireEvent.click(pill);
    expect(onMoreActions).toHaveBeenCalledWith(target);
  });

  it("clamps vertical bounds so neither the circle nor More Actions pill clips at top or bottom edges", () => {
    const { rerender } = renderWithTheme(
      <RadialPieMenu
        target={{ name: "Sunset Lamp v3", type: "object" }}
        x={10}
        y={10}
        bounds={{ width: 400, height: 600 }}
      />
    );

    const menu = screen.getByTestId("radial-pie-menu");
    const pill = screen.getByTestId("radial-pie-more-actions");
    // Circle height is fixed to 230px so translate(-50%, -50%) centers the circle only
    expect(menu.style.height).toBe("230px");
    expect(menu.style.top).toBe("115px");
    // Pill is anchored below the circle (230 + 8 = 238px)
    expect(pill.style.position).toBe("absolute");
    expect(pill.style.top).toBe("238px");

    // Near bottom edge: y=590 must leave room for circle radius (115) + pill gap/height (52) = 167px
    rerender(
      <ThemeContext.Provider value={mockTheme}>
        <RadialPieMenu
          target={{ name: "Sunset Lamp v3", type: "object" }}
          x={390}
          y={590}
          bounds={{ width: 400, height: 600 }}
        />
      </ThemeContext.Provider>
    );

    expect(menu.style.left).toBe("285px");
    expect(menu.style.top).toBe("433px");
  });
});
