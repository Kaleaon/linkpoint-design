import { describe, it, expect, beforeEach } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { useEffect } from "react";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";
import ScreenBody from "../../components/ScreenBody.jsx";
import { EXTENDED_SCREEN_IDS } from "../../theme/constants.js";

function ScreenLauncher({ screenId }) {
  const { actions } = useApp();
  useEffect(() => {
    actions.setScreen(screenId);
  }, [screenId]);
  return null;
}

function renderExtendedScreen(screenId) {
  return render(
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>
          <ScreenLauncher screenId={screenId} />
          <ScreenBody />
        </ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

describe("Extended cross-platform React screen prototypes", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders all 13 extended cross-platform screens cleanly through ScreenBody", async () => {
    expect(EXTENDED_SCREEN_IDS).toHaveLength(13);
    for (const id of EXTENDED_SCREEN_IDS) {
      const { unmount } = renderExtendedScreen(id);
      expect(
        await screen.findByRole("main", { name: "Main Content" })
      ).toBeInTheDocument();
      unmount();
    }
  });

  it("supports interactive sub-views and filters on the 4 high-divergence screens", async () => {
    // 1. ContactsScreen
    const c1 = renderExtendedScreen("ContactsScreen");
    expect(
      await screen.findByText("Unified Contacts Directory")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /GROUPS/i }));
    expect(screen.getByText(/Linkpoint Builders Guild/i)).toBeInTheDocument();
    c1.unmount();

    // 2. ASSET_BLACKLIST
    const c2 = renderExtendedScreen("ASSET_BLACKLIST");
    expect(
      await screen.findByText("Asset Blacklist & Derender")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "PERMANENT" }));
    expect(screen.getByText("Giant Spinning Billboard")).toBeInTheDocument();
    c2.unmount();

    // 3. DESTINATIONS
    const c3 = renderExtendedScreen("DESTINATIONS");
    expect(await screen.findByText("Destination Guide")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Music" }));
    expect(screen.getByText("Fogbound Blues Club")).toBeInTheDocument();
    c3.unmount();

    // 4. RoutinesAndRulesScreen
    const c4 = renderExtendedScreen("RoutinesAndRulesScreen");
    expect(
      await screen.findByText("Routines & Automation Rules")
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /ROUTINES/i }));
    expect(screen.getByText("Concert Mode")).toBeInTheDocument();
    c4.unmount();
  });
});
