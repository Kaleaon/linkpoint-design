import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import FloatersDesktop from "../FloatersDesktop.jsx";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { KthemeProvider } from "@ktheme/react";
import { useEffect, useRef } from "react";

function FloatersDesktopHarness() {
  const { actions } = useApp();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    // Open chat floater by default
    actions.flFocus("Chat");
  }, []);

  return (
    <div id="app-root">
      <FloatersDesktop />
    </div>
  );
}

function renderDesktop() {
  return render(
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
}

describe("FloatersDesktop Inline FloaterWindow Accessibility", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="modal-root"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renders active desktop floater inline inside #app-root without #modal-root portal or focus sentinels", () => {
    renderDesktop();

    const modalRoot = document.getElementById("modal-root");
    const appRoot = document.getElementById("app-root");
    expect(modalRoot).not.toBeNull();
    expect(modalRoot.querySelector(".accessible-dialog-portal")).toBeNull();
    expect(document.querySelector('[data-sentinel="start"]')).toBeNull();
    expect(document.querySelector('[data-sentinel="end"]')).toBeNull();

    const chatFloater = screen.getByRole("region", { name: "Local Chat" });
    expect(appRoot.contains(chatFloater)).toBe(true);
    expect(chatFloater.getAttribute("aria-modal")).toBeNull();
    const chatBody = chatFloater.querySelector(".floater-window-body");
    expect(chatBody).not.toBeNull();
    expect(chatBody.style.minWidth).toBe("0px");
    expect(chatBody.style.minHeight).toBe("0px");
    expect(chatBody.style.overflow).toBe("hidden");
    const mainLandmark = screen.getByRole("main", { name: "Main Content" });
    expect(mainLandmark.getAttribute("id")).toBe("main-content");
    expect(mainLandmark.contains(chatFloater)).toBe(true);
    expect(chatFloater.querySelector("main")).toBeNull();
    expect(chatFloater.querySelector("#main-content")).toBeNull();
    expect(chatBody.style.scrollPaddingBottom).toBe("40px");
  });

  it("keeps desktop floaters open when Escape is pressed", () => {
    renderDesktop();

    const chatFloater = screen.getByRole("region", { name: "Local Chat" });
    chatFloater.focus();

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });

    expect(screen.getByRole("region", { name: "Local Chat" })).not.toBeNull();
  });

  it("raises a background floater in stacking order on keyboard focus and preserves focus", () => {
    renderDesktop();

    const chatFloater = screen.getByRole("region", { name: "Local Chat" });
    const mapFloater = screen.getByRole("region", { name: "World Map" });
    const nearbyPreview = screen.getByRole("region", {
      name: "Nearby preview list",
    });
    expect(nearbyPreview.style.scrollPaddingBottom).toBe("40px");

    const getZOffset = (el) => {
      const match = el.style.zIndex.match(/\+\s*(\d+)\)/);
      return match ? Number(match[1]) : -1;
    };

    expect(getZOffset(chatFloater)).toBeGreaterThan(getZOffset(mapFloater));

    act(() => {
      mapFloater.focus();
      fireEvent.focus(mapFloater);
    });

    expect(document.activeElement).toBe(mapFloater);
    expect(getZOffset(mapFloater)).toBeGreaterThan(getZOffset(chatFloater));
    expect(mapFloater.querySelector(".floater-window-body")).not.toBeNull();
  });

  it("uses footer landmark for taskbar, promotes active floater to h1 and inactive to h2 with aria-labelledby, and renders fallback sr-only h1 when all floaters are minimized", () => {
    renderDesktop();

    const taskbar = screen.getByRole("contentinfo", {
      name: "Desktop Taskbar",
    });
    expect(taskbar.tagName).toBe("FOOTER");

    const chatFloater = screen.getByRole("region", { name: "Local Chat" });
    const headingId = chatFloater.getAttribute("aria-labelledby");
    expect(headingId).toBeTruthy();
    const activeHeading = document.getElementById(headingId);
    expect(activeHeading.tagName).toBe("H1");
    expect(activeHeading.textContent).toBe("Local Chat");

    const h2Headings = screen.getAllByRole("heading", { level: 2 });
    expect(h2Headings.some((h) => h.textContent === "World Map")).toBe(true);

    // Minimize all open floaters -> fallback visually-hidden h1 keeps heading count >= 1
    const minimizeButtons = screen.getAllByRole("button", { name: "Minimize" });
    for (const btn of minimizeButtons) {
      fireEvent.click(btn);
    }

    const fallbackH1 = screen.getByRole("heading", { level: 1 });
    expect(fallbackH1.className).toContain("sr-only");
    expect(
      screen.getByRole("main", { name: "Main Content" }).contains(fallbackH1)
    ).toBe(true);
  });
});
