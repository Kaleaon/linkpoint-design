import { describe, it, expect, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import MoreHub from "../screens/MoreHub.jsx";
import Settings from "../screens/Settings.jsx";

function wrap(ui) {
  return (
    <AppProvider>
      <ThemeProvider>{ui}</ThemeProvider>
    </AppProvider>
  );
}

describe("Progressive Disclosure & Developer Mode", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("MoreHub collapses System and Account by default with >= 48px toggle headers and hides developer destinations until enabled", () => {
    render(
      wrap(
        <>
          <MoreHub />
          <Settings />
        </>
      )
    );

    const worldToggle = screen.getByTestId(
      "more-section-toggle-world-and-assets"
    );
    const socialToggle = screen.getByTestId(
      "more-section-toggle-social-and-grid"
    );
    const sysToggle = screen.getByTestId(
      "more-section-toggle-system-and-account"
    );

    expect(worldToggle).toHaveAttribute("aria-expanded", "true");
    expect(socialToggle).toHaveAttribute("aria-expanded", "true");
    expect(sysToggle).toHaveAttribute("aria-expanded", "false");

    for (const toggle of [worldToggle, socialToggle, sysToggle]) {
      expect(
        parseInt(toggle.style.minHeight || "0", 10)
      ).toBeGreaterThanOrEqual(48);
    }

    // Item count badge reflects non-developer count (4: Offline Grid, Login, Settings, Cache)
    expect(
      screen.getByTestId("more-section-count-system-and-account").textContent
    ).toBe("4");
    expect(
      screen.queryByRole("button", { name: "Settings" })
    ).not.toBeInTheDocument();

    // Expanding System and Account shows user-facing items, still hiding Diagnostics and Grid Console
    fireEvent.click(sysToggle);
    expect(sysToggle).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("button", { name: "Settings" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Diagnostics" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Grid Console" })
    ).not.toBeInTheDocument();

    // Enabling Developer Mode in Settings reveals Diagnostics and Grid Console in MoreHub
    fireEvent.click(screen.getByTestId("settings-panel-toggle-developer"));
    fireEvent.click(screen.getByLabelText("Developer Mode"));
    expect(
      screen.getByTestId("more-section-count-system-and-account").textContent
    ).toBe("6");
    expect(
      screen.getByRole("button", { name: "Diagnostics" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Grid Console" })
    ).toBeInTheDocument();
  });

  it("Settings starts with Appearance expanded and all other panels collapsed with >= 48px accordion headers", () => {
    render(wrap(<Settings />));

    const appearanceToggle = screen.getByTestId(
      "settings-panel-toggle-appearance"
    );
    const graphicsToggle = screen.getByTestId("settings-panel-toggle-graphics");
    const networkToggle = screen.getByTestId("settings-panel-toggle-network");
    const audioToggle = screen.getByTestId("settings-panel-toggle-audio");
    const uiToggle = screen.getByTestId("settings-panel-toggle-ui_density");
    const devToggle = screen.getByTestId("settings-panel-toggle-developer");

    expect(appearanceToggle).toHaveAttribute("aria-expanded", "true");
    for (const collapsed of [
      graphicsToggle,
      networkToggle,
      audioToggle,
      uiToggle,
      devToggle,
    ]) {
      expect(collapsed).toHaveAttribute("aria-expanded", "false");
    }

    for (const toggle of [
      appearanceToggle,
      graphicsToggle,
      networkToggle,
      audioToggle,
      uiToggle,
      devToggle,
    ]) {
      expect(
        parseInt(toggle.style.minHeight || "0", 10)
      ).toBeGreaterThanOrEqual(48);
    }

    // Graphics controls are not mounted until expanded
    expect(screen.queryByLabelText("Draw Distance")).not.toBeInTheDocument();
    fireEvent.click(graphicsToggle);
    expect(graphicsToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText("Draw Distance")).toBeInTheDocument();
  });
});
