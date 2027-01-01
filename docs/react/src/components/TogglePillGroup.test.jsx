import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { useEffect } from "react";
import ActionButton from "./ActionButton.jsx";
import KInteractive from "./KInteractive.jsx";
import TogglePillGroup from "./TogglePillGroup.jsx";
import { ThemeContext, ThemeProvider } from "../context/ThemeContext.jsx";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { setSub } from "../theme/constants.js";
import Settings from "../screens/Settings.jsx";
import Objects from "../screens/Objects.jsx";
import Teleport from "../screens/Teleport.jsx";
import Parcel from "../screens/Parcel.jsx";
import World3D, { World3DActionBar } from "../screens/World3D.jsx";

const defaultTheme = {
  V: {
    pri: "#00f0ff",
    onpri: "#000000",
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
  LK: { card: "box", gap: "8px" },
};

const retroTheme = {
  ...defaultTheme,
  V: { ...defaultTheme.V, rs: "0px" },
  LK: { card: "bevel", head: "titlebar", gap: "6px" },
};

function renderWithTheme(ui, theme = defaultTheme) {
  return render(
    <ThemeContext.Provider value={theme}>{ui}</ThemeContext.Provider>
  );
}

function AppWrapper({ screenId, subViewId, layoutId, children }) {
  function Initializer({ inner }) {
    const { actions } = useApp();
    useEffect(() => {
      if (layoutId) actions.setLayout(layoutId);
      if (screenId) actions.setScreen(screenId);
      if (screenId && subViewId) setSub(actions, screenId, subViewId);
    }, [actions]);
    return inner;
  }

  return (
    <AppProvider>
      <Initializer inner={<ThemeProvider>{children}</ThemeProvider>} />
    </AppProvider>
  );
}

describe("ActionButton pressed state", () => {
  it("omits aria-pressed and active indicator when pressed is undefined", () => {
    renderWithTheme(<ActionButton>Save</ActionButton>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn.hasAttribute("aria-pressed")).toBe(false);
    expect(btn.hasAttribute("data-pressed")).toBe(false);
    expect(btn.querySelector('[data-active-indicator="true"]')).toBeNull();
  });

  it("sets aria-pressed and renders a non-color active indicator when pressed is boolean", () => {
    const { rerender } = renderWithTheme(
      <ActionButton pressed={false}>Filter</ActionButton>
    );
    const btn = screen.getByRole("button", { name: "Filter" });
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(btn.getAttribute("data-pressed")).toBe("false");
    expect(btn.getAttribute("data-variant")).toBe("default");
    expect(btn.querySelector('[data-active-indicator="true"]')).toBeNull();

    rerender(
      <ThemeContext.Provider value={defaultTheme}>
        <ActionButton pressed={true}>Filter</ActionButton>
      </ThemeContext.Provider>
    );
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.getAttribute("data-pressed")).toBe("true");
    expect(btn.getAttribute("data-variant")).toBe("primary");
    expect(btn.querySelector('[data-active-indicator="true"]')).not.toBeNull();
  });

  it("renders positioned active indicator for column layout and inset bevel for retro theme", () => {
    renderWithTheme(
      <ActionButton pressed={true} style={{ flexDirection: "column" }}>
        <span>VOICE</span>
      </ActionButton>,
      retroTheme
    );
    const btn = screen.getByRole("button", { name: "VOICE" });
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.classList.contains("retro-bevel-btn")).toBe(true);
    expect(btn.querySelector('[data-active-indicator="true"]')).not.toBeNull();
  });
});

describe("KInteractive current prop", () => {
  it("maps current to aria-current and data-current and omits when undefined", () => {
    const { rerender } = render(
      <KInteractive label="World">World</KInteractive>
    );
    const btn = screen.getByRole("button", { name: "World" });
    expect(btn.hasAttribute("aria-current")).toBe(false);
    expect(btn.hasAttribute("data-current")).toBe(false);

    rerender(
      <KInteractive label="World" current="page">
        World
      </KInteractive>
    );
    expect(btn.getAttribute("aria-current")).toBe("page");
    expect(btn.getAttribute("data-current")).toBe("page");
  });
});

describe("TogglePillGroup", () => {
  it("renders role=group with aria-label, updates aria-pressed on click and Enter/Space", () => {
    const onChange = vi.fn();
    const options = ["ALL", "SCRIPTED", "MINE"];
    const { rerender } = renderWithTheme(
      <TogglePillGroup
        ariaLabel="Filter items"
        options={options}
        value="ALL"
        onChange={onChange}
      />
    );

    const group = screen.getByRole("group", { name: "Filter items" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(3);
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
    expect(
      buttons[0].querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();
    expect(buttons[1].getAttribute("aria-pressed")).toBe("false");
    expect(
      buttons[1].querySelector('[data-active-indicator="true"]')
    ).toBeNull();

    fireEvent.click(buttons[1]);
    expect(onChange).toHaveBeenCalledWith("SCRIPTED", {
      value: "SCRIPTED",
      label: "SCRIPTED",
    });

    fireEvent.keyDown(buttons[2], { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("MINE", {
      value: "MINE",
      label: "MINE",
    });

    fireEvent.keyDown(buttons[0], { key: " " });
    expect(onChange).toHaveBeenCalledWith("ALL", {
      value: "ALL",
      label: "ALL",
    });

    rerender(
      <ThemeContext.Provider value={defaultTheme}>
        <TogglePillGroup
          ariaLabel="Filter items"
          options={options}
          value="SCRIPTED"
          onChange={onChange}
        />
      </ThemeContext.Provider>
    );
    expect(buttons[0].getAttribute("aria-pressed")).toBe("false");
    expect(buttons[1].getAttribute("aria-pressed")).toBe("true");
    expect(
      buttons[1].querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();
  });
});

describe("Migrated screens ARIA state contracts", () => {
  it("Settings category pills expose group role, aria-pressed, and active indicator", () => {
    render(
      <AppWrapper screenId="Settings">
        <Settings />
      </AppWrapper>
    );
    const group = screen.getByRole("group", { name: "Preference categories" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.length).toBeGreaterThanOrEqual(6);
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
    expect(
      buttons[0].querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();

    const graphicsBtn = within(group).getByRole("button", { name: "GRAPHICS" });
    expect(graphicsBtn.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(graphicsBtn);
    expect(graphicsBtn.getAttribute("aria-pressed")).toBe("true");
    expect(buttons[0].getAttribute("aria-pressed")).toBe("false");
  });

  it("Objects filter chips expose group role, aria-pressed, and active indicator", () => {
    render(
      <AppWrapper screenId="Objects" subViewId="NEARBY">
        <Objects />
      </AppWrapper>
    );
    const group = screen.getByRole("group", { name: "Filter nearby objects" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(6);
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");

    const scriptedBtn = within(group).getByRole("button", { name: "SCRIPTED" });
    fireEvent.click(scriptedBtn);
    expect(scriptedBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      scriptedBtn.querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();
    expect(buttons[0].getAttribute("aria-pressed")).toBe("false");
  });

  it("Teleport landmark category pills expose group role, aria-pressed, and active indicator", () => {
    render(
      <AppWrapper screenId="Teleport" subViewId="LANDMARK">
        <Teleport />
      </AppWrapper>
    );
    const group = screen.getByRole("group", { name: "Landmark categories" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(6);
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");

    const clubsBtn = within(group).getByRole("button", { name: "CLUBS" });
    fireEvent.click(clubsBtn);
    expect(clubsBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      clubsBtn.querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();
  });

  it("Parcel audio volume presets expose group role, aria-pressed, and active indicator", () => {
    render(
      <AppWrapper screenId="Parcel" subViewId="MEDIA">
        <Parcel />
      </AppWrapper>
    );
    const group = screen.getByRole("group", { name: "Audio stream volume" });
    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(5);

    const vol25 = within(group).getByRole("button", { name: "Volume 25%" });
    fireEvent.click(vol25);
    expect(vol25.getAttribute("aria-pressed")).toBe("true");
    expect(
      vol25.querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();
  });

  it("World3D exposes aria-current on navPeek items, aria-pressed on camera presets and VOICE, and aria-expanded on World Tools trigger", () => {
    render(
      <AppWrapper screenId="3D View">
        <World3D />
        <World3DActionBar />
      </AppWrapper>
    );

    // World Tools trigger starts collapsed
    const toolsTrigger = screen.getByTestId("world-tools-trigger");
    expect(toolsTrigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toolsTrigger);
    expect(toolsTrigger.getAttribute("aria-expanded")).toBe("true");
    expect(
      toolsTrigger.querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();
    fireEvent.click(screen.getByTestId("world-tools-menu-close"));
    expect(toolsTrigger.getAttribute("aria-expanded")).toBe("false");

    // VOICE action bar toggle (last VOICE button is the bottom action bar ActionButton)
    const voiceButtons = screen.getAllByRole("button", { name: "VOICE" });
    const voiceBtn = voiceButtons[voiceButtons.length - 1];
    expect(voiceBtn.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(voiceBtn);
    expect(voiceBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      voiceBtn.querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();

    // Non-toggle action bar buttons do not emit aria-pressed
    const sitBtn = screen.getByRole("button", { name: "SIT" });
    expect(sitBtn.hasAttribute("aria-pressed")).toBe(false);

    // Camera presets inside CAM/GFX strip
    fireEvent.click(screen.getByTestId("world-cam-gfx-toggle"));
    const camGroup = screen.getByRole("group", { name: "Camera presets" });
    const camButtons = within(camGroup).getAllByRole("button");
    expect(camButtons).toHaveLength(3);
    const mouselookBtn = within(camGroup).getByRole("button", {
      name: "Camera MOUSELOOK",
    });
    expect(mouselookBtn.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(mouselookBtn);
    expect(mouselookBtn.getAttribute("aria-pressed")).toBe("true");
    expect(
      mouselookBtn.querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();

    // navPeek drawer items expose aria-current="page" on active item
    fireEvent.click(screen.getByRole("button", { name: /navigation/i }));
    const activeNavItems = document.querySelectorAll('[aria-current="page"]');
    expect(activeNavItems).toHaveLength(1);
    const activeNavItem = activeNavItems[0];
    expect(activeNavItem.getAttribute("data-current")).toBe("page");
    expect(
      activeNavItem.querySelector('[data-active-indicator="true"]')
    ).not.toBeNull();
    const inactiveNavItem = screen.getByRole("button", { name: "CHAT" });
    expect(inactiveNavItem.hasAttribute("aria-current")).toBe(false);
  });
});
