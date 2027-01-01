import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import React from "react";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import ScreenBody from "../ScreenBody.jsx";
import { computeThemeRuntime } from "../../theme/computeTheme.js";

const TWELVE_SHELL_SKELETON_SCREENS = [
  "Outfits",
  "Parcel",
  "Objects",
  "Transactions",
  "Mute List",
  "Teleport",
  "Friends",
  "Groups",
  "Notices",
  "Settings",
  "Cache",
  "Diagnostics",
];

function Harness({ initialScreen, initialCond }) {
  const { actions } = useApp();
  React.useLayoutEffect(() => {
    actions.setScreen(initialScreen);
    actions.setCond(initialCond);
  }, [initialScreen, initialCond]);

  return <ScreenBody />;
}

function renderScreenBody(initialScreen, initialCond) {
  return render(
    <AppProvider>
      <ThemeProvider>
        <Harness initialScreen={initialScreen} initialCond={initialCond} />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("ScreenBody shell skeleton fallbacks & Search error gating", () => {
  it.each(TWELVE_SHELL_SKELETON_SCREENS)(
    "renders SkeletonCardList with reserved height and status semantics on %s during loading",
    (screenName) => {
      renderScreenBody(screenName, "loading");

      const skeleton = screen.getByTestId("skeleton-card-list");
      expect(skeleton).toBeInTheDocument();
      expect(skeleton.style.minHeight).toBe("320px");
      expect(skeleton).toHaveAttribute("role", "status");
      expect(skeleton).toHaveAttribute("aria-busy", "true");

      const srText = skeleton.querySelector("span.sr-only");
      expect(srText).toBeInTheDocument();
      expect(srText).toHaveAttribute("aria-live", "polite");
      expect(screen.queryByTestId("state-block")).not.toBeInTheDocument();
    }
  );

  it("renders SkeletonTree on Inventory during loading without shell SkeletonCardList", async () => {
    renderScreenBody("Inventory", "loading");

    expect(await screen.findByTestId("skeleton-tree")).toBeInTheDocument();
    expect(screen.queryByTestId("skeleton-card-list")).not.toBeInTheDocument();
    expect(screen.queryByTestId("state-block")).not.toBeInTheDocument();
  });

  it("renders SkeletonCardList inside #search-results-list on Search during loading", async () => {
    const { container } = renderScreenBody("Search", "loading");

    await waitFor(() => {
      expect(
        container.querySelector("#search-results-list")
      ).toBeInTheDocument();
    });

    const resultsList = container.querySelector("#search-results-list");
    const skeletons = screen.getAllByTestId("skeleton-card-list");
    expect(skeletons).toHaveLength(1);
    expect(resultsList).toContainElement(skeletons[0]);
    expect(screen.queryByTestId("state-block")).not.toBeInTheDocument();
  });

  it("renders StateBlock with a working RECONNECT recovery button on Search during error", async () => {
    const { container } = renderScreenBody("Search", "error");

    const stateBlock = screen.getByTestId("state-block");
    expect(stateBlock).toBeInTheDocument();
    expect(
      container.querySelector("#search-results-list")
    ).not.toBeInTheDocument();

    const reconnectBtn = screen.getByRole("button", { name: "RECONNECT" });
    expect(reconnectBtn).toBeInTheDocument();

    fireEvent.click(reconnectBtn);

    expect(screen.queryByTestId("state-block")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(
        container.querySelector("#search-results-list")
      ).toBeInTheDocument();
    });
  });

  it("keeps Login, Settings, and Cache excluded from stateBlockActive during error", () => {
    const dummyCf = () => ({});
    for (const screenName of ["Login", "Settings", "Cache"]) {
      const runtime = computeThemeRuntime(
        {
          device: "and",
          layout: "clean",
          screen: screenName,
          cond: "error",
        },
        dummyCf
      );
      expect(runtime.stateBlockActive).toBe(false);
      expect(runtime.norm).toBe(true);
    }

    const searchErrorRuntime = computeThemeRuntime(
      {
        device: "and",
        layout: "clean",
        screen: "Search",
        cond: "error",
      },
      dummyCf
    );
    expect(searchErrorRuntime.stateBlockActive).toBe(true);
    expect(searchErrorRuntime.norm).toBe(false);
  });
});
