import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import React from "react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import Radar, {
  filterAndSortRadarAvatars,
  formatSeenDuration,
} from "../screens/Radar.jsx";
import Friends from "../screens/Friends.jsx";
import { RADAR_AVATARS } from "../data/content.js";

function RadarWrapper({ mode = "AV" }) {
  const { actions } = useApp();
  React.useEffect(() => {
    actions.setRMode(mode);
  }, [mode]);
  return <Radar />;
}

function FriendsWrapper() {
  const { state } = useApp();
  return (
    <div>
      <div data-testid="screen">{state.screen}</div>
      <div data-testid="toast">{state.toast}</div>
      <div data-testid="chat-chip">{state.chip}</div>
      <Friends />
    </div>
  );
}

describe("Radar filters, sorting, and status badges", () => {
  it("formats seen duration across seconds, minutes, and hours", () => {
    expect(formatSeenDuration(20)).toBe("<1m");
    expect(formatSeenDuration(185)).toBe("3m");
    expect(formatSeenDuration(3600)).toBe("1h");
    expect(formatSeenDuration(3660)).toBe("1h 1m");
  });

  it("filters and sorts avatars by distance, name, altitude, and friends", () => {
    const friendsOnly = filterAndSortRadarAvatars(RADAR_AVATARS, {
      filter: "FRIENDS",
    });
    expect(friendsOnly.map((a) => a.name)).toEqual([
      "Nyx Vaher",
      "Kit Sandalwood",
    ]);

    const sameAlt = filterAndSortRadarAvatars(RADAR_AVATARS, {
      filter: "SAME_ALT",
    });
    expect(sameAlt.map((a) => a.name)).toEqual([
      "Kit Sandalwood",
      "Marlowe Quill",
      "Wren Ostara",
    ]);

    const byName = filterAndSortRadarAvatars(RADAR_AVATARS, { sort: "NAME" });
    expect(byName[0].name).toBe("Bramble Vex");
    expect(byName[byName.length - 1].name).toBe("Wren Ostara");

    const byAltitude = filterAndSortRadarAvatars(RADAR_AVATARS, {
      sort: "ALTITUDE",
    });
    expect(Math.abs(byAltitude[0].zDelta)).toBe(0);
  });

  it("renders search, filter chips, sort picker, and status badges in avatar mode", () => {
    const { getByTestId, getByLabelText, queryByText, getByText } = render(
      <AppProvider>
        <ThemeProvider>
          <RadarWrapper mode="AV" />
        </ThemeProvider>
      </AppProvider>
    );

    fireEvent.click(getByTestId("radar-toggle-filters"));
    expect(getByTestId("radar-filter-controls")).toBeTruthy();

    // Status badges for Nyx Vaher (typing, 1240d, Seen 7m) and Kit Sandalwood (sitting)
    const nyxBadges = getByTestId("radar-status-badges-av-nyx");
    expect(nyxBadges.textContent).toContain("TYPING");
    expect(nyxBadges.textContent).toContain("1240d");
    expect(nyxBadges.textContent).toContain("Seen 7m");

    const kitBadges = getByTestId("radar-status-badges-av-kit");
    expect(kitBadges.textContent).toContain("SITTING");

    // Filter to FRIENDS
    fireEvent.click(getByTestId("radar-filter-friends"));
    expect(getByText("Nyx Vaher")).toBeTruthy();
    expect(getByText("Kit Sandalwood")).toBeTruthy();
    expect(queryByText("Marlowe Quill")).toBeNull();

    // Reset to ALL and search by query
    fireEvent.click(getByTestId("radar-filter-all"));
    const searchInput = getByLabelText("Filter nearby avatars");
    fireEvent.change(searchInput, {
      target: { value: "bramble" },
    });
    expect(getByText("Bramble Vex")).toBeTruthy();
    expect(queryByText("Nyx Vaher")).toBeNull();

    // Sort chip updates cleanly
    fireEvent.change(searchInput, {
      target: { value: "" },
    });
    const sortNameBtn = getByTestId("radar-sort-name");
    fireEvent.click(sortNameBtn);
    expect(sortNameBtn.getAttribute("aria-pressed")).toBe("true");
  });

  it("hides avatar filter controls in OBJ mode", () => {
    const { queryByTestId } = render(
      <AppProvider>
        <ThemeProvider>
          <RadarWrapper mode="OBJ" />
        </ThemeProvider>
      </AppProvider>
    );

    expect(queryByTestId("radar-filter-controls")).toBeNull();
  });
});

describe("Friends offline IM and Request Teleport", () => {
  it("allows sending IM to offline friends", () => {
    const { getByLabelText, getByTestId } = render(
      <AppProvider>
        <ThemeProvider>
          <FriendsWrapper />
        </ThemeProvider>
      </AppProvider>
    );

    // Sable Ashgrove is offline in INITIAL_FRIENDS
    const offlineImBtn = getByLabelText("Instant Message Sable Ashgrove");
    fireEvent.click(offlineImBtn);
    expect(getByTestId("screen").textContent).toBe("Chat");
    expect(getByTestId("chat-chip").textContent).toBe("Sable Ashgrove");
  });

  it("exposes Request Teleport for online friends", () => {
    const { getByLabelText, getByTestId, queryByLabelText } = render(
      <AppProvider>
        <ThemeProvider>
          <FriendsWrapper />
        </ThemeProvider>
      </AppProvider>
    );

    // Expand Nyx Vaher's collapsed Permissions & Actions disclosure
    fireEvent.click(getByTestId("friend-card-toggle-fr-1"));
    const reqTpBtn = getByLabelText("Request teleport from Nyx Vaher");
    fireEvent.click(reqTpBtn);
    expect(getByTestId("toast").textContent).toContain(
      "Teleport request sent to Nyx Vaher"
    );

    // Offline friends do not show Request Teleport even when expanded
    fireEvent.click(getByTestId("friend-card-toggle-fr-4"));
    expect(queryByLabelText("Request teleport from Sable Ashgrove")).toBeNull();
  });
});
