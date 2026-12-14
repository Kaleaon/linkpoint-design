import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import KInteractive, { KButton } from "../KInteractive.jsx";
import RailNav from "../RailNav.jsx";
import MenuBar from "../MenuBar.jsx";
import FloatersDesktop from "../FloatersDesktop.jsx";
import { AppContext, AppProvider } from "../../context/AppContext.jsx";
import { ThemeContext } from "../../context/ThemeContext.jsx";

describe("KInteractive & Standard Button Controls Accessibility", () => {
  it("renders native button by default with type='button'", () => {
    render(<KInteractive label="Test Button">Click Me</KInteractive>);
    const btn = screen.getByRole("button", { name: "Test Button" });
    expect(btn.tagName).toBe("BUTTON");
    expect(btn.getAttribute("type")).toBe("button");
    expect(btn.getAttribute("aria-label")).toBe("Test Button");
  });

  it("handles Enter and Space keydown events on non-button KInteractive", async () => {
    const handleClick = vi.fn();
    render(
      <KInteractive as="div" label="Div Button" onClick={handleClick}>
        Custom Div Button
      </KInteractive>
    );

    const control = screen.getByRole("button", { name: "Div Button" });
    expect(control.tagName).toBe("DIV");

    control.focus();
    expect(document.activeElement).toBe(control);

    fireEvent.keyDown(control, { key: "Enter", code: "Enter" });
    expect(handleClick).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(control, { key: " ", code: "Space" });
    expect(handleClick).toHaveBeenCalledTimes(2);
  });

  it("renders KButton as native button element", () => {
    render(<KButton label="KButton Action">Press</KButton>);
    const btn = screen.getByRole("button", { name: "KButton Action" });
    expect(btn.tagName).toBe("BUTTON");
  });

  it("renders RailNav controls as native buttons", () => {
    const mockState = { screen: "Chat" };
    const setScreen = vi.fn();
    const mockTheme = {
      V: {
        surf: "#111",
        outv: "#222",
        navr: "4px",
        onpriC: "#fff",
        ink2: "#888",
        priC: "#333",
      },
      t: { font: "sans-serif", dfont: "monospace" },
      nav: "rail",
      immersive: false,
    };

    render(
      <AppContext.Provider value={{ state: mockState, actions: { setScreen } }}>
        <ThemeContext.Provider value={mockTheme}>
          <RailNav />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThan(0);
    buttons.forEach((btn) => {
      expect(btn.tagName).toBe("BUTTON");
      expect(btn.getAttribute("aria-label")).toBeTruthy();
    });

    const chatBtn = screen.getByRole("button", { name: /chat/i });
    fireEvent.click(chatBtn);
    expect(setScreen).toHaveBeenCalledWith("Chat");
  });

  it("renders MenuBar controls with proper aria-expanded and menuitem roles", () => {
    const mockState = { menu: "File", flOpen: { Chat: true }, flMin: {} };
    const setMenu = vi.fn();
    const mockTheme = {
      V: {
        surf: "#111",
        outv: "#222",
        pri: "#00f",
        bg: "#000",
        onpri: "#fff",
        ink: "#fff",
        ink2: "#888",
        rs: "4px",
        rp: "8px",
      },
      t: { font: "sans-serif", dfont: "monospace" },
      ink: (bg, arr) => arr[0],
      isFloat: true,
      isSweepDesk: false,
    };

    render(
      <AppContext.Provider value={{ state: mockState, actions: { setMenu } }}>
        <ThemeContext.Provider value={mockTheme}>
          <MenuBar />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const fileMenuBtn =
      screen.queryByRole("menuitem", { name: /File/i }) ||
      screen.getByRole("button", { name: /File/i });
    expect(fileMenuBtn.tagName).toBe("BUTTON");
    expect(fileMenuBtn.getAttribute("aria-expanded")).toBe("true");

    const menuItems = screen.getAllByRole("menuitem");
    expect(menuItems.length).toBeGreaterThan(0);
    menuItems.forEach((item) => {
      expect(item.tagName).toBe("BUTTON");
      expect(item.getAttribute("aria-label")).toBeTruthy();
    });
  });

  it("renders FloatersDesktop taskbar and dock controls as native buttons", () => {
    const mockTheme = {
      V: {
        bg: "#000",
        sky1: "#111",
        sky2: "#222",
        gnd: "#333",
        gnd2: "#444",
        outv: "#555",
        surf: "#666",
        surf2: "#777",
        sec2: "#888",
        pri: "#999",
        rp: "8px",
        rs: "4px",
        ink: "#fff",
        ink2: "#aaa",
      },
      t: { font: "sans-serif", dfont: "monospace" },
      d: { split: false },
      ink: (bg, arr) => arr[0],
      isSweepDesk: false,
    };

    render(
      <AppProvider>
        <ThemeContext.Provider value={mockTheme}>
          <FloatersDesktop />
        </ThemeContext.Provider>
      </AppProvider>
    );

    const camHudClose = screen.getByRole("button", {
      name: /Close (Camera )?HUD/i,
    });
    expect(camHudClose.tagName).toBe("BUTTON");

    const camHudToggle = screen.getByRole("button", { name: /CAM HUD/i });
    expect(camHudToggle.tagName).toBe("BUTTON");

    const orbitUp = screen.getByRole("button", { name: "Orbit Up" });
    expect(orbitUp.tagName).toBe("BUTTON");
  });
});

describe("KInteractive press-and-hold support", () => {
  it("triggers onPressStart and onPressEnd for Enter, Space, and Spacebar keys", () => {
    const onPressStart = vi.fn();
    const onPressEnd = vi.fn();

    render(
      <KInteractive
        label="Hold Control"
        onPressStart={onPressStart}
        onPressEnd={onPressEnd}
      >
        Hold
      </KInteractive>
    );

    const btn = screen.getByRole("button", { name: "Hold Control" });

    ["Enter", " ", "Spacebar"].forEach((key, index) => {
      fireEvent.keyDown(btn, { key });
      expect(onPressStart).toHaveBeenCalledTimes(index + 1);
      expect(onPressEnd).toHaveBeenCalledTimes(index);

      fireEvent.keyUp(btn, { key });
      expect(onPressEnd).toHaveBeenCalledTimes(index + 1);
    });
  });

  it("ignores repeated keydown events while key is held", () => {
    const onPressStart = vi.fn();
    const onPressEnd = vi.fn();

    render(
      <KInteractive
        label="Hold Repeat"
        onPressStart={onPressStart}
        onPressEnd={onPressEnd}
      >
        Hold
      </KInteractive>
    );

    const btn = screen.getByRole("button", { name: "Hold Repeat" });

    fireEvent.keyDown(btn, { key: " ", repeat: false });
    fireEvent.keyDown(btn, { key: " ", repeat: true });
    fireEvent.keyDown(btn, { key: " ", repeat: true });
    expect(onPressStart).toHaveBeenCalledTimes(1);

    fireEvent.keyUp(btn, { key: " " });
    expect(onPressEnd).toHaveBeenCalledTimes(1);
  });

  it("calls onPressEnd on blur only when currently pressed", () => {
    const onPressStart = vi.fn();
    const onPressEnd = vi.fn();

    render(
      <KInteractive
        label="Hold Blur"
        onPressStart={onPressStart}
        onPressEnd={onPressEnd}
      >
        Hold
      </KInteractive>
    );

    const btn = screen.getByRole("button", { name: "Hold Blur" });

    fireEvent.blur(btn);
    expect(onPressEnd).not.toHaveBeenCalled();

    fireEvent.keyDown(btn, { key: "Enter" });
    expect(onPressStart).toHaveBeenCalledTimes(1);

    fireEvent.blur(btn);
    expect(onPressEnd).toHaveBeenCalledTimes(1);

    fireEvent.keyUp(btn, { key: "Enter" });
    expect(onPressEnd).toHaveBeenCalledTimes(1);
  });

  it("handles mouse and touch press/release including mouseLeave and touchCancel", () => {
    const onPressStart = vi.fn();
    const onPressEnd = vi.fn();

    render(
      <KInteractive
        label="Hold Pointer"
        onPressStart={onPressStart}
        onPressEnd={onPressEnd}
      >
        Hold
      </KInteractive>
    );

    const btn = screen.getByRole("button", { name: "Hold Pointer" });

    // Hover leave without pressing should not fire onPressEnd
    fireEvent.mouseLeave(btn);
    expect(onPressEnd).not.toHaveBeenCalled();

    // Mouse down -> up
    fireEvent.mouseDown(btn);
    expect(onPressStart).toHaveBeenCalledTimes(1);
    fireEvent.mouseUp(btn);
    expect(onPressEnd).toHaveBeenCalledTimes(1);

    // Mouse down -> leave
    fireEvent.mouseDown(btn);
    expect(onPressStart).toHaveBeenCalledTimes(2);
    fireEvent.mouseLeave(btn);
    expect(onPressEnd).toHaveBeenCalledTimes(2);

    // Touch start -> end
    fireEvent.touchStart(btn);
    expect(onPressStart).toHaveBeenCalledTimes(3);
    fireEvent.touchEnd(btn);
    expect(onPressEnd).toHaveBeenCalledTimes(3);

    // Touch start -> cancel
    fireEvent.touchStart(btn);
    expect(onPressStart).toHaveBeenCalledTimes(4);
    fireEvent.touchCancel(btn);
    expect(onPressEnd).toHaveBeenCalledTimes(4);
  });

  it("pulses synthetic assistive technology click and suppresses duplicate click after pointer press", () => {
    const onPressStart = vi.fn();
    const onPressEnd = vi.fn();

    render(
      <KInteractive
        label="Hold Click"
        onPressStart={onPressStart}
        onPressEnd={onPressEnd}
      >
        Hold
      </KInteractive>
    );

    const btn = screen.getByRole("button", { name: "Hold Click" });

    // Standalone synthetic AT click triggers a press/release pulse
    fireEvent.click(btn);
    expect(onPressStart).toHaveBeenCalledTimes(1);
    expect(onPressEnd).toHaveBeenCalledTimes(1);

    // Mouse press/release followed immediately by browser click must not double-fire
    fireEvent.mouseDown(btn);
    fireEvent.mouseUp(btn);
    fireEvent.click(btn);
    expect(onPressStart).toHaveBeenCalledTimes(2);
    expect(onPressEnd).toHaveBeenCalledTimes(2);
  });

  it("does not invoke hold callbacks when disabled", () => {
    const onPressStart = vi.fn();
    const onPressEnd = vi.fn();

    render(
      <KInteractive
        label="Disabled Hold"
        disabled
        onPressStart={onPressStart}
        onPressEnd={onPressEnd}
      >
        Disabled
      </KInteractive>
    );

    const btn = screen.getByRole("button", { name: "Disabled Hold" });

    fireEvent.keyDown(btn, { key: "Enter" });
    fireEvent.keyUp(btn, { key: "Enter" });
    fireEvent.mouseDown(btn);
    fireEvent.mouseUp(btn);
    fireEvent.touchStart(btn);
    fireEvent.touchEnd(btn);
    fireEvent.click(btn);

    expect(onPressStart).not.toHaveBeenCalled();
    expect(onPressEnd).not.toHaveBeenCalled();
  });
});
