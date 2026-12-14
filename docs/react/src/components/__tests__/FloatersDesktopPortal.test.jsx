import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import FloatersDesktop from "../FloatersDesktop.jsx";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { KthemeProvider } from "@ktheme/react";
import { useEffect } from "react";

function FloatersDesktopHarness() {
  const { actions } = useApp();

  useEffect(() => {
    // Open chat floater by default
    actions.flFocus("Chat");
  }, []);

  return (
    <div id="app-root">
      <FloatersDesktop />
    </div>
  );
}

describe("FloatersDesktop Inline Region & Focus Management", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="modal-root"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders active desktop floater inline inside #app-root instead of #modal-root", () => {
    render(
      <AppProvider>
        <FocusStackProvider>
          <KthemeProvider themeId="navy-gold">
            <ThemeProvider>
              <FloatersDesktopHarness />
            </ThemeProvider>
          </KthemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    const modalRoot = document.getElementById("modal-root");
    expect(modalRoot).not.toBeNull();
    expect(modalRoot.querySelector(".accessible-dialog-portal")).toBeNull();
    expect(document.querySelector('[data-sentinel="start"]')).toBeNull();
    expect(document.querySelector('[data-sentinel="end"]')).toBeNull();

    const appRoot = document.getElementById("app-root");
    const region = screen.getByRole("region", { name: "Local Chat Floater" });
    expect(appRoot.contains(region)).toBe(true);
    expect(region.style.minWidth).toBe("0px");
    expect(region.style.minHeight).toBe("0px");
    expect(region.style.overflow).toBe("hidden");
  });

  it("moves focus to the active floater region on activation and closes it on Escape", () => {
    render(
      <AppProvider>
        <FocusStackProvider>
          <KthemeProvider themeId="navy-gold">
            <ThemeProvider>
              <FloatersDesktopHarness />
            </ThemeProvider>
          </KthemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    const region = screen.getByRole("region", { name: "Local Chat Floater" });
    expect(document.activeElement).toBe(region);

    fireEvent.keyDown(region, { key: "Escape" });
    expect(
      screen.queryByRole("region", { name: "Local Chat Floater" })
    ).toBeNull();
  });
});
