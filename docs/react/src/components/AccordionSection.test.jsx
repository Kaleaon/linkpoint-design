import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AccordionSection from "./AccordionSection.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";

const mockTheme = {
  V: {
    pri: "#00f0ff",
    onpri: "#000000",
    priC: "#00f0ff",
    onpriC: "#000000",
    surf: "#111111",
    surf2: "#222222",
    outv: "#333333",
    ink: "#ffffff",
    ink2: "#aaaaaa",
    bg: "#000000",
    err: "#ff5566",
    rs: "4px",
    rl: "8px",
  },
  t: { font: "sans-serif", dfont: "monospace" },
};

function renderWithTheme(ui) {
  return render(
    <ThemeContext.Provider value={mockTheme}>{ui}</ThemeContext.Provider>
  );
}

describe("AccordionSection", () => {
  it("exposes aria-expanded, aria-controls, 44px touch target, count badge, and active-override indicator", () => {
    const onToggle = vi.fn();
    const { rerender } = renderWithTheme(
      <AccordionSection
        id="sample"
        title="Advanced Controls"
        icon="sliders"
        expanded={false}
        onToggle={onToggle}
        count={4}
        hasActiveOverride={true}
      >
        <div data-testid="inner-content">Inner</div>
      </AccordionSection>
    );

    const toggle = screen.getByTestId("accordion-toggle-sample");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-controls")).toBe("accordion-panel-sample");
    expect(toggle.style.minHeight).toBe("44px");
    expect(screen.getByTestId("accordion-count-sample").textContent).toBe("4");
    expect(screen.getByTestId("accordion-active-sample").textContent).toBe(
      "Active"
    );
    expect(screen.queryByTestId("inner-content")).toBeNull();

    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(
      <ThemeContext.Provider value={mockTheme}>
        <AccordionSection
          id="sample"
          title="Advanced Controls"
          icon="sliders"
          expanded={true}
          onToggle={onToggle}
          count={4}
          hasActiveOverride={false}
        >
          <div data-testid="inner-content">Inner</div>
        </AccordionSection>
      </ThemeContext.Provider>
    );

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.queryByTestId("accordion-active-sample")).toBeNull();
    expect(screen.getByTestId("inner-content")).toBeTruthy();
  });
});
