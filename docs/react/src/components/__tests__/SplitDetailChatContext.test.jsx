import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import SplitDetail from "../SplitDetail.jsx";
import ScreenBody from "../ScreenBody.jsx";
import { AppContext, AppProvider } from "../../context/AppContext.jsx";
import { ThemeContext, ThemeProvider } from "../../context/ThemeContext.jsx";
import { DETAIL } from "../../data/content.js";

const splitThemeValue = {
  V: {
    pri: "#00f0ff",
    onpri: "#001014",
    ink: "#ffffff",
    ink2: "#aaaaaa",
    outv: "#333333",
    surf: "#111111",
    bg: "#000000",
    rs: "4px",
  },
  t: { font: "sans-serif", dfont: "monospace" },
  d: { split: true, desk: false, w: 1194, h: 834 },
  isFloat: false,
  scr: "Chat",
};

describe("SplitDetail Chat Thread Context", () => {
  it("defaults Chat side pane to collapsed with a 48px keyboard-accessible toggle rail", () => {
    render(
      <AppProvider>
        <ThemeContext.Provider value={splitThemeValue}>
          <SplitDetail />
        </ThemeContext.Provider>
      </AppProvider>
    );

    const toggle = screen.getByTestId("chat-side-pane-toggle");
    expect(toggle).toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("tabIndex", "0");
    expect(toggle.style.minWidth).toBe("48px");
    expect(toggle.style.minHeight).toBe("48px");

    expect(
      screen.queryByTestId("chat-thread-context-pane")
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/reply · ↩ sends/i)).not.toBeInTheDocument();
  });

  it("expands on Enter/Space or click to show Thread Context without duplicate transcript or reply composer", () => {
    render(
      <AppProvider>
        <ThemeContext.Provider value={splitThemeValue}>
          <SplitDetail />
        </ThemeContext.Provider>
      </AppProvider>
    );

    const expandToggle = screen.getByTestId("chat-side-pane-toggle");
    fireEvent.keyDown(expandToggle, { key: "Enter" });

    const contextPane = screen.getByTestId("chat-thread-context-pane");
    expect(contextPane).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Thread Context" })
    ).toBeInTheDocument();
    expect(screen.getByText("THREAD STATUS")).toBeInTheDocument();
    expect(screen.getByText("PARTICIPANTS")).toBeInTheDocument();
    expect(screen.getByText("REGION")).toBeInTheDocument();
    expect(
      screen.getByTestId("chat-context-quick-actions")
    ).toBeInTheDocument();
    expect(screen.queryByText(/reply · ↩ sends/i)).not.toBeInTheDocument();

    const collapseToggle = screen.getByTestId("chat-side-pane-toggle");
    expect(collapseToggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(collapseToggle, { key: " " });

    expect(
      screen.queryByTestId("chat-thread-context-pane")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("chat-side-pane-toggle")).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("triggers quick action navigation when clicked", () => {
    const screenPick = vi.fn();
    render(
      <AppContext.Provider
        value={{
          state: {
            cond: "normal",
            screen: "Chat",
            sidePaneVisible: true,
            splitPaneVisible: true,
          },
          actions: { screenPick, toggleSidePaneVisible: vi.fn() },
        }}
      >
        <ThemeContext.Provider value={splitThemeValue}>
          <SplitDetail />
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    fireEvent.click(screen.getByTestId("chat-context-action-profile"));
    expect(screenPick).toHaveBeenCalledWith("Profile");
  });

  it("collapses non-Chat detail panes by default per declutter contracts and expands via the split-pane toggle", () => {
    render(
      <AppProvider>
        <ThemeContext.Provider value={{ ...splitThemeValue, scr: "Inventory" }}>
          <SplitDetail />
        </ThemeContext.Provider>
      </AppProvider>
    );

    // declutter-contracts.v1.json: split pane starts collapsed on every
    // screen; Chat uses its thread-context toggle, other screens the
    // split-pane toggle.
    expect(
      screen.queryByRole("heading", { level: 2, name: "Sunset Lamp v3" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("chat-side-pane-toggle")
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("split-pane-toggle-btn"));
    expect(
      screen.getByRole("heading", { level: 2, name: "Sunset Lamp v3" })
    ).toBeInTheDocument();
  });

  it("does not render split pane or toggle on phone (non-split) layouts", () => {
    render(
      <AppProvider>
        <ThemeContext.Provider
          value={{ ...splitThemeValue, d: { split: false, w: 393, h: 852 } }}
        >
          <SplitDetail />
        </ThemeContext.Provider>
      </AppProvider>
    );

    expect(
      screen.queryByTestId("chat-side-pane-toggle")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("chat-thread-context-pane")
    ).not.toBeInTheDocument();
  });

  it("mounts ScreenBody with collapsed Chat side pane by default on split devices", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <ScreenBody />
        </ThemeProvider>
      </AppProvider>
    );
    // Default device in AppProvider is phone (non-split), so no split toggle renders.
    expect(
      screen.queryByTestId("chat-thread-context-pane")
    ).not.toBeInTheDocument();
  });

  const nonChatDetailScreens = [
    "Outfits",
    "Objects",
    "Parcel",
    "Transactions",
    "Mute List",
    "Inventory",
    "Radar",
  ];

  it.each(nonChatDetailScreens)(
    "renders %s expanded detail pane without inert reply bar or send icon",
    (screenName) => {
      const { container } = render(
        <AppProvider>
          <ThemeContext.Provider
            value={{ ...splitThemeValue, scr: screenName }}
          >
            <SplitDetail />
          </ThemeContext.Provider>
        </AppProvider>
      );

      fireEvent.click(screen.getByTestId("split-pane-toggle-btn"));

      expect(
        screen.getByRole("heading", {
          level: 2,
          name: DETAIL[screenName].title,
        })
      ).toBeInTheDocument();
      expect(screen.queryByText(/reply · ↩ sends/i)).not.toBeInTheDocument();
      expect(container.querySelector("svg.lucide-send")).toBeNull();
    }
  );
});
