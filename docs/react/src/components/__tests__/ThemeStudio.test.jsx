import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useState } from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ThemeStudio from "../ThemeStudio.jsx";
import { AppContext } from "../../context/AppContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";
import {
  EDITABLE_THEME_TOKENS,
  auditCustomThemeContrast,
} from "../../theme/customTheme.js";
import {
  LAYOUTS,
  PRIMARY_LAYOUT_KEYS,
  LAYOUT_ALIASES,
} from "../../theme/layouts.js";
import { PALETTES } from "../../theme/palettes.js";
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
    renderThemeStudio();

    // Expand panel
    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    fireEvent.click(trigger);

    const fileInput = screen.getByLabelText("Import theme JSON file");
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
    renderThemeStudio();

    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    fireEvent.click(trigger);

    const fileInput = screen.getByLabelText("Import theme JSON file");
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
    const { actions } = renderThemeStudio();

    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    fireEvent.click(trigger);

    const fileInput = screen.getByLabelText("Import theme JSON file");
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
});

describe("ThemeStudio AccessibleDialogPortal integration", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  function renderWithFocusStack(ui) {
    const contextValue = {
      state: { customTheme: mockTheme },
      actions: {
        importTheme: vi.fn().mockResolvedValue(true),
        resetTheme: vi.fn(),
        saveTheme: vi.fn(),
        shareTheme: vi.fn(),
        downloadTheme: vi.fn(),
        renameTheme: vi.fn(),
        setThemeColor: vi.fn(),
      },
    };
    return render(
      <AppContext.Provider value={contextValue}>
        <FocusStackProvider>
          <div id="app-root">{ui}</div>
          <div id="modal-root" />
        </FocusStackProvider>
      </AppContext.Provider>
    );
  }

  it("mounts into #modal-root without duplicate role=dialog, marks #app-root inert, and restores focus on Escape in uncontrolled mode", () => {
    renderWithFocusStack(<ThemeStudio />);

    const appRoot = document.getElementById("app-root");
    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    trigger.focus();
    fireEvent.click(trigger);

    const dialogs = screen.getAllByRole("dialog", { name: "Theme Studio" });
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0].getAttribute("aria-modal")).toBe("true");

    const modalRoot = document.getElementById("modal-root");
    expect(modalRoot.contains(dialogs[0])).toBe(true);
    expect(
      modalRoot.querySelector(".theme-studio-dialog")?.getAttribute("role")
    ).toBeNull();
    expect(appRoot.getAttribute("aria-hidden")).toBe("true");
    expect(appRoot.hasAttribute("inert")).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });

    expect(screen.queryByRole("dialog", { name: "Theme Studio" })).toBeNull();
    expect(appRoot.hasAttribute("aria-hidden")).toBe(false);
    expect(appRoot.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("dismisses on Escape and restores focus to trigger in controlled mode", () => {
    function ControlledHost() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open Theme Studio
          </button>
          <ThemeStudio open={open} onClose={() => setOpen(false)} />
        </>
      );
    }

    renderWithFocusStack(<ControlledHost />);

    const trigger = screen.getByRole("button", { name: "Open Theme Studio" });
    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByRole("dialog", { name: "Theme Studio" })).toBeTruthy();

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });

    expect(screen.queryByRole("dialog", { name: "Theme Studio" })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("wraps focus inside the ThemeStudio dialog via focus sentinels", () => {
    renderWithFocusStack(<ThemeStudio />);

    const trigger = screen.getByRole("button", { name: /THEME STUDIO/i });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Theme Studio" });
    const startSentinel = document.querySelector('[data-sentinel="start"]');
    const endSentinel = document.querySelector('[data-sentinel="end"]');
    expect(startSentinel).not.toBeNull();
    expect(endSentinel).not.toBeNull();

    // End sentinel wraps to first focusable element inside the dialog
    act(() => {
      endSentinel.focus();
      fireEvent.focus(endSentinel);
    });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement.getAttribute("aria-label")).toBe(
      "Close Theme Studio"
    );

    // Start sentinel wraps to last focusable element inside the dialog
    act(() => {
      startSentinel.focus();
      fireEvent.focus(startSentinel);
    });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement.textContent).toBe("RESET");
  });
});

describe("ThemeStudio refactored shell, tablist, contrast audit, layouts, and hooks", () => {
  const firstPaletteKey = Object.keys(PALETTES)[0];

  function renderStudioWithState(stateOverrides = {}, actionOverrides = {}) {
    const actions = {
      importTheme: vi.fn().mockResolvedValue(true),
      resetTheme: vi.fn(),
      saveTheme: vi.fn(),
      shareTheme: vi.fn(),
      downloadTheme: vi.fn(),
      renameTheme: vi.fn(),
      setThemeColor: vi.fn(),
      setPalette: vi.fn(),
      setLayout: vi.fn(),
      ...actionOverrides,
    };
    const state = {
      customTheme: mockTheme,
      palette: firstPaletteKey,
      layout: "terminal",
      ...stateOverrides,
    };
    const result = render(
      <AppContext.Provider value={{ state, actions }}>
        <ThemeStudio open={true} onClose={vi.fn()} />
      </AppContext.Provider>
    );
    return { ...result, actions };
  }

  it("renders valid WAI-ARIA tablist, tabs, roving tabIndex, and linked tabpanel", () => {
    renderStudioWithState();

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

  it("navigates tabs with ArrowRight, ArrowLeft, Home, and End keys", () => {
    renderStudioWithState();

    const [customizeTab, palettesTab, layoutsTab] = screen.getAllByRole("tab");
    customizeTab.focus();

    fireEvent.keyDown(customizeTab, { key: "ArrowRight" });
    expect(document.activeElement).toBe(palettesTab);
    expect(palettesTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      palettesTab.getAttribute("id")
    );
    expect(screen.getByText("Colour palettes")).toBeInTheDocument();

    fireEvent.keyDown(palettesTab, { key: "End" });
    expect(document.activeElement).toBe(layoutsTab);
    expect(layoutsTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("App layouts")).toBeInTheDocument();

    // Wrap around with ArrowRight from last tab to first tab
    fireEvent.keyDown(layoutsTab, { key: "ArrowRight" });
    expect(document.activeElement).toBe(customizeTab);
    expect(customizeTab).toHaveAttribute("aria-selected", "true");

    // Wrap around with ArrowLeft from first tab to last tab
    fireEvent.keyDown(customizeTab, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(layoutsTab);
    expect(layoutsTab).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(layoutsTab, { key: "Home" });
    expect(document.activeElement).toBe(customizeTab);
    expect(customizeTab).toHaveAttribute("aria-selected", "true");
  });

  it("renders exactly 21 canonical layout cards and highlights canonical card for legacy aliases", () => {
    renderStudioWithState({ layout: "sweep" });

    fireEvent.click(screen.getByRole("tab", { name: "LAYOUTS" }));

    const layoutGrid = document.querySelector(".theme-layout-grid");
    const layoutButtons = layoutGrid.querySelectorAll("button");
    expect(layoutButtons).toHaveLength(21);
    expect(PRIMARY_LAYOUT_KEYS).toHaveLength(21);

    const activeButtons = layoutGrid.querySelectorAll(
      "button.theme-layout-active"
    );
    expect(activeButtons).toHaveLength(1);
    expect(activeButtons[0]).toHaveAttribute("aria-pressed", "true");
    expect(activeButtons[0].textContent).toContain("LCARS");
  });

  it("audits all 15 editable tokens including optional tokens resolved from fallback palette", () => {
    const highContrast = {
      pri: "#6CFF9A",
      sec: "#80D8FF",
      sec2: "#FFD180",
      bg: "#0A1112",
      surf: "#101A1C",
      surf2: "#162426",
      ink: "#E8FFF3",
      ink2: "#B8DCD0",
      muted: "#9AC2B5",
      ok: "#1B5E20",
      onok: "#FFFFFF",
      warn: "#7C4D00",
      onwarn: "#FFFFFF",
      err: "#8E0000",
      onerr: "#FFFFFF",
    };

    expect(EDITABLE_THEME_TOKENS).toHaveLength(15);
    expect(auditCustomThemeContrast(highContrast)).toEqual([]);

    // Breaking each of the 15 tokens produces a contrast warning
    const allWhite = Object.fromEntries(
      EDITABLE_THEME_TOKENS.map(([key]) => [key, "#FFFFFF"])
    );
    const warnings = auditCustomThemeContrast(allWhite);
    const auditedTokens = new Set(
      warnings.flatMap((w) => [w.foregroundKey, w.backgroundKey])
    );
    for (const [tokenKey] of EDITABLE_THEME_TOKENS) {
      expect(auditedTokens.has(tokenKey)).toBe(true);
    }

    // Optional tokens missing from colors resolve via fallbackColors
    const baseColors = {
      ...highContrast,
      onerr: "#8E0000", // same as err -> fails contrast when resolved from fallback
      onok: "#1B5E20",
      onwarn: "#7C4D00",
      muted: "#0A1112",
    };
    const legacyColors = { ...highContrast };
    delete legacyColors.onerr;
    delete legacyColors.onok;
    delete legacyColors.onwarn;
    delete legacyColors.muted;

    const fallbackWarnings = auditCustomThemeContrast(legacyColors, baseColors);
    const fallbackLabels = fallbackWarnings.map((w) => w.label);
    expect(fallbackLabels).toContain("Danger text on danger");
    expect(fallbackLabels).toContain("Success text on success");
    expect(fallbackLabels).toContain("Warning text on warning");
    expect(fallbackLabels).toContain("Timestamp text on background");
  });

  it("renders contrast warning above .theme-name and .theme-colors and places .theme-actions in a dialog footer outside .theme-studio-body", () => {
    const lowContrastTheme = {
      ...mockTheme,
      colors: {
        ...PALETTES[firstPaletteKey].c,
        bg: "#FFFFFF",
        surf: "#FFFFFF",
        surf2: "#FFFFFF",
        ink: "#FFFFFF",
      },
    };
    renderStudioWithState({ customTheme: lowContrastTheme });

    const body = document.querySelector(".theme-studio-body");
    const footer = document.querySelector("footer.theme-studio-footer");
    const actionsEl = document.querySelector(".theme-actions");
    const warning = screen.getByRole("status");
    const themeName = document.querySelector(".theme-name");
    const themeColors = document.querySelector(".theme-colors");

    expect(footer).not.toBeNull();
    expect(footer.contains(actionsEl)).toBe(true);
    expect(body.contains(actionsEl)).toBe(false);

    // Warning banner appears before .theme-name and .theme-colors in DOM order
    expect(
      warning.compareDocumentPosition(themeName) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      warning.compareDocumentPosition(themeColors) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("executes hooks unconditionally when AppContext transitions between absent and present", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const actions = {
      importTheme: vi.fn().mockResolvedValue(true),
      resetTheme: vi.fn(),
      saveTheme: vi.fn(),
      shareTheme: vi.fn(),
      downloadTheme: vi.fn(),
      renameTheme: vi.fn(),
      setThemeColor: vi.fn(),
    };
    const appValue = {
      state: {
        customTheme: mockTheme,
        palette: "terminal",
        layout: "terminal",
      },
      actions,
    };

    const { rerender } = render(
      <AppContext.Provider value={null}>
        <ThemeStudio open={true} onClose={vi.fn()} />
      </AppContext.Provider>
    );
    expect(screen.queryByRole("dialog")).toBeNull();

    rerender(
      <AppContext.Provider value={appValue}>
        <ThemeStudio open={true} onClose={vi.fn()} />
      </AppContext.Provider>
    );
    expect(
      screen.getByRole("dialog", { name: "Theme Studio" })
    ).toBeInTheDocument();

    rerender(
      <AppContext.Provider value={null}>
        <ThemeStudio open={true} onClose={vi.fn()} />
      </AppContext.Provider>
    );
    expect(screen.queryByRole("dialog")).toBeNull();

    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});

describe("ThemeStudio grouped palette families", () => {
  it("renders all four family headings and groups light and metallic palettes accurately", () => {
    const setPalette = vi.fn();
    const contextValue = {
      state: { customTheme: mockTheme, palette: "ink" },
      actions: {
        importTheme: vi.fn().mockResolvedValue(true),
        resetTheme: vi.fn(),
        saveTheme: vi.fn(),
        shareTheme: vi.fn(),
        downloadTheme: vi.fn(),
        renameTheme: vi.fn(),
        setThemeColor: vi.fn(),
        setPalette,
      },
    };

    render(
      <AppContext.Provider value={contextValue}>
        <ThemeStudio open={true} onClose={vi.fn()} />
      </AppContext.Provider>
    );

    fireEvent.click(screen.getByRole("tab", { name: "PALETTES" }));

    const familyHeadings = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(familyHeadings).toEqual([
      "TERMINAL & NEON",
      "MODERN DARK",
      "CONSOLE & AMBER",
      "METAL & JEWEL",
      "DAYLIGHT",
    ]);

    const terminalGroup = screen
      .getByRole("heading", { level: 3, name: "TERMINAL & NEON" })
      .closest(".theme-palette-family");
    expect(terminalGroup).not.toBeNull();
    expect(terminalGroup.querySelectorAll("button")).toHaveLength(12);
    expect(terminalGroup.textContent).toContain("Ink Terminal");
    expect(terminalGroup.textContent).toContain("Neo-Noir Neon");

    const modernDarkGroup = screen
      .getByRole("heading", { level: 3, name: "MODERN DARK" })
      .closest(".theme-palette-family");
    expect(modernDarkGroup).not.toBeNull();
    expect(modernDarkGroup.querySelectorAll("button")).toHaveLength(8);
    for (const expectedName of [
      "Windows Phone Metro",
      "Metro Cyan",
      "Metro Zune Orange",
      "Metro Magenta",
      "Material Design 3 Dark",
      "Liquid Glass Dark",
      "Aurora Glass Night",
      "Aero Aurora Glass",
    ]) {
      expect(modernDarkGroup.textContent).toContain(expectedName);
    }

    const consoleGroup = screen
      .getByRole("heading", { level: 3, name: "CONSOLE & AMBER" })
      .closest(".theme-palette-family");
    expect(consoleGroup).not.toBeNull();
    expect(consoleGroup.querySelectorAll("button")).toHaveLength(10);
    expect(consoleGroup.textContent).toContain("LCARS Amber");
    expect(consoleGroup.textContent).toContain("XMB Midnight Wave");

    const daylightGroup = screen
      .getByRole("heading", { level: 3, name: "DAYLIGHT" })
      .closest(".theme-palette-family");
    expect(daylightGroup).not.toBeNull();
    expect(daylightGroup.querySelectorAll("button")).toHaveLength(17);
    expect(daylightGroup.textContent).toContain("Retro OS");
    expect(daylightGroup.textContent).toContain("Cassette Futurism");

    const metalGroup = screen
      .getByRole("heading", { level: 3, name: "METAL & JEWEL" })
      .closest(".theme-palette-family");
    expect(metalGroup).not.toBeNull();
    expect(metalGroup.querySelectorAll("button")).toHaveLength(17);
    for (const expectedName of [
      "Linkpoint Cobalt",
      "Linkpoint Gold",
      "Forest Copper",
      "Midnight Amber",
      "Obsidian Crimson",
      "Royal Bronze",
      "Slate Cyan",
    ]) {
      expect(metalGroup.textContent).toContain(expectedName);
    }
    expect(metalGroup.textContent).not.toContain("Neo-Noir Neon");

    const inkBtn = screen.getByRole("button", { name: "Ink Terminal" });
    expect(inkBtn.getAttribute("aria-pressed")).toBe("true");

    const cobaltBtn = screen.getByRole("button", { name: "Linkpoint Cobalt" });
    expect(cobaltBtn.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(cobaltBtn);
    expect(setPalette).toHaveBeenCalledWith("cobalt");
  });
});

describe("ThemeStudio LAYOUTS tab", () => {
  function renderStudioOnLayoutsTab({ layout = "terminal", open } = {}) {
    const setLayout = vi.fn();
    const contextValue = {
      state: { customTheme: mockTheme, layout },
      actions: {
        importTheme: vi.fn().mockResolvedValue(true),
        resetTheme: vi.fn(),
        saveTheme: vi.fn(),
        shareTheme: vi.fn(),
        downloadTheme: vi.fn(),
        renameTheme: vi.fn(),
        setThemeColor: vi.fn(),
        setLayout,
      },
    };

    const result = render(
      <AppContext.Provider value={contextValue}>
        <ThemeStudio open={open} onClose={vi.fn()} />
      </AppContext.Provider>
    );

    if (open === undefined) {
      fireEvent.click(screen.getByRole("button", { name: /THEME STUDIO/i }));
    }
    fireEvent.click(screen.getByRole("tab", { name: "LAYOUTS" }));

    return { ...result, setLayout };
  }

  it("renders only the canonical PRIMARY_LAYOUT_KEYS buttons with no duplicate labels", () => {
    renderStudioOnLayoutsTab({ open: true });

    const grid = document.querySelector(".theme-layout-grid");
    expect(grid).not.toBeNull();
    const buttons = Array.from(grid.querySelectorAll("button"));
    expect(buttons).toHaveLength(PRIMARY_LAYOUT_KEYS.length);

    const labels = buttons.map(
      (btn) => btn.querySelector("strong")?.textContent
    );
    const expectedLabels = PRIMARY_LAYOUT_KEYS.map((k) => LAYOUTS[k].name);
    expect(labels).toEqual(expectedLabels);
    expect(new Set(labels).size).toBe(PRIMARY_LAYOUT_KEYS.length);
  });

  it("calls actions.setLayout with the canonical key when a layout button is clicked", () => {
    const { setLayout } = renderStudioOnLayoutsTab({
      layout: "terminal",
      open: true,
    });

    const metroBtn = screen.getByText(LAYOUTS.metro.name).closest("button");
    fireEvent.click(metroBtn);

    expect(setLayout).toHaveBeenCalledWith("metro");
  });

  it.each(Object.entries(LAYOUT_ALIASES))(
    "marks canonical layout active when state.layout is legacy alias %s -> %s",
    (aliasKey, canonicalKey) => {
      renderStudioOnLayoutsTab({ layout: aliasKey, open: true });

      const grid = document.querySelector(".theme-layout-grid");
      const activeButtons = Array.from(
        grid.querySelectorAll('button[aria-pressed="true"]')
      );
      expect(activeButtons).toHaveLength(1);
      expect(activeButtons[0]).toHaveClass("theme-layout-active");
      expect(activeButtons[0].querySelector("strong")?.textContent).toBe(
        LAYOUTS[canonicalKey].name
      );
    }
  );
});
