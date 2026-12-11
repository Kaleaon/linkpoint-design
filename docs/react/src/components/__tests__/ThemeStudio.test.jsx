import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ThemeStudio from "../ThemeStudio.jsx";
import { AppContext } from "../../context/AppContext.jsx";
import "@testing-library/jest-dom";

const mockTheme = {
  version: 1,
  active: true,
  name: "Default Test Theme",
  colors: {
    pri: "#112233",
    sec: "#223344",
    sec2: "#334455",
    bg: "#445566",
    surf: "#556677",
    surf2: "#667788",
    ink: "#778899",
    ink2: "#8899AA",
    ok: "#99AABB",
    warn: "#AABBCC",
    err: "#BBCCDD",
  },
};

function renderThemeStudio(customActions = {}) {
  const actions = {
    importTheme: vi.fn().mockResolvedValue(true),
    resetTheme: vi.fn(),
    saveTheme: vi.fn(),
    shareTheme: vi.fn(),
    downloadTheme: vi.fn(),
    renameTheme: vi.fn(),
    setThemeColor: vi.fn(),
    ...customActions,
  };

  const contextValue = {
    state: { customTheme: mockTheme },
    actions,
  };

  const renderResult = render(
    <AppContext.Provider value={contextValue}>
      <ThemeStudio />
    </AppContext.Provider>
  );

  return { ...renderResult, actions };
}

describe("ThemeStudio Component with Schema Validation Alert Banner", () => {
  it("renders trigger and expands ThemeStudio body on click", () => {
    renderThemeStudio();

    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    expect(trigger).toBeTruthy();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByDisplayValue("Default Test Theme")).toBeTruthy();
  });

  it("displays inline diagnostic alert banner on invalid file upload", async () => {
    const user = userEvent.setup();
    const { container } = renderThemeStudio();

    // Expand panel
    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    fireEvent.click(trigger);

    const fileInput = container.querySelector('input[type="file"]');
    expect(fileInput).toBeTruthy();

    const invalidFile = new File(
      ['{"version": 1, "colors": { "pri": "not-a-color" }}'],
      "invalid-theme.json",
      {
        type: "application/json",
      }
    );

    await user.upload(fileInput, invalidFile);

    const alertBanner = await screen.findByRole("alert");
    expect(alertBanner).toBeTruthy();
    expect(alertBanner.textContent).toContain("Invalid hex color format");

    // File input value is reset
    expect(fileInput.value).toBe("");
  });

  it("dismisses inline diagnostic alert banner when dismiss button is clicked", async () => {
    const user = userEvent.setup();
    const { container } = renderThemeStudio();

    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    fireEvent.click(trigger);

    const fileInput = container.querySelector('input[type="file"]');
    const invalidFile = new File(["not valid json"], "bad.json", {
      type: "application/json",
    });

    await user.upload(fileInput, invalidFile);

    const alertBanner = await screen.findByRole("alert");
    expect(alertBanner).toBeTruthy();

    const dismissBtn = screen.getByRole("button", { name: /dismiss error/i });
    fireEvent.click(dismissBtn);

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows low-contrast text warnings for custom theme colors", () => {
    const lowContrastTheme = {
      ...mockTheme,
      colors: {
        ...mockTheme.colors,
        bg: "#FFFFFF",
        surf: "#FFFFFF",
        ink: "#FFFFFF",
        ink2: "#FFFFFF",
        pri: "#FFFFFF",
      },
    };
    const actions = {
      resetTheme: vi.fn(),
      saveTheme: vi.fn(),
      shareTheme: vi.fn(),
      downloadTheme: vi.fn(),
      renameTheme: vi.fn(),
      setThemeColor: vi.fn(),
      importTheme: vi.fn().mockResolvedValue(true),
    };
    render(
      <AppContext.Provider
        value={{ state: { customTheme: lowContrastTheme }, actions }}
      >
        <ThemeStudio />
      </AppContext.Provider>
    );

    fireEvent.click(screen.getByRole("button", { name: /THEME STUDIO/i }));
    expect(screen.getByRole("status").textContent).toContain("Low contrast");
  });

  it("successfully imports valid theme file and calls actions.importTheme", async () => {
    const user = userEvent.setup();
    const { actions, container } = renderThemeStudio();

    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    fireEvent.click(trigger);

    const fileInput = container.querySelector('input[type="file"]');
    const validJsonString = JSON.stringify(mockTheme);
    const validFile = new File([validJsonString], "valid-theme.json", {
      type: "application/json",
    });

    await user.upload(fileInput, validFile);

    await waitFor(() => {
      expect(actions.importTheme).toHaveBeenCalledWith(validJsonString);
    });

    expect(screen.queryByRole("alert")).toBeNull();
    expect(fileInput.value).toBe("");
  });

  it("renders WAI-ARIA tablist, tabs, and linked tabpanel with roving tabIndex", () => {
    renderThemeStudio();

    fireEvent.click(screen.getByRole("button", { name: /THEME STUDIO/i }));

    const tablist = screen.getByRole("tablist", {
      name: "Theme Studio sections",
    });
    expect(tablist).toBeInTheDocument();

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs.map((t) => t.textContent)).toEqual([
      "CUSTOMIZE",
      "PALETTES",
      "LAYOUTS",
    ]);

    tabs.forEach((tab) => {
      expect(tab.tagName).toBe("BUTTON");
      expect(tab).toHaveAttribute("type", "button");
      expect(tab).toHaveAttribute("aria-controls");
    });

    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[0]).toHaveAttribute("tabindex", "0");
    expect(tabs[1]).toHaveAttribute("aria-selected", "false");
    expect(tabs[1]).toHaveAttribute("tabindex", "-1");
    expect(tabs[2]).toHaveAttribute("aria-selected", "false");
    expect(tabs[2]).toHaveAttribute("tabindex", "-1");

    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("id", tabs[0].getAttribute("aria-controls"));
    expect(panel).toHaveAttribute(
      "aria-labelledby",
      tabs[0].getAttribute("id")
    );
  });

  it("navigates Theme Studio sections with ArrowRight, ArrowLeft, End, and Home keys", () => {
    renderThemeStudio();

    fireEvent.click(screen.getByRole("button", { name: /THEME STUDIO/i }));

    const customizeTab = screen.getByRole("tab", { name: "CUSTOMIZE" });
    const palettesTab = screen.getByRole("tab", { name: "PALETTES" });
    const layoutsTab = screen.getByRole("tab", { name: "LAYOUTS" });

    customizeTab.focus();
    expect(document.activeElement).toBe(customizeTab);

    fireEvent.keyDown(customizeTab, { key: "ArrowRight" });
    expect(palettesTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(palettesTab);
    expect(
      screen.getByRole("heading", { name: "Colour palettes" })
    ).toBeInTheDocument();
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      palettesTab.getAttribute("id")
    );

    fireEvent.keyDown(palettesTab, { key: "ArrowRight" });
    expect(layoutsTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(layoutsTab);
    expect(
      screen.getByRole("heading", { name: "App layouts" })
    ).toBeInTheDocument();
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      layoutsTab.getAttribute("id")
    );

    fireEvent.keyDown(layoutsTab, { key: "ArrowLeft" });
    expect(palettesTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(palettesTab);

    fireEvent.keyDown(palettesTab, { key: "End" });
    expect(layoutsTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(layoutsTab);

    fireEvent.keyDown(layoutsTab, { key: "Home" });
    expect(customizeTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(customizeTab);
    expect(screen.getByDisplayValue("Default Test Theme")).toBeInTheDocument();
  });
});
