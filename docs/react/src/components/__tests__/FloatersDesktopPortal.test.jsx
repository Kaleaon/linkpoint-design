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
    expect(chatFloater.querySelector("#main-content")).not.toBeNull();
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
});
