import { describe, it, expect } from "vitest";
import "@testing-library/jest-dom";
import { render, fireEvent, screen, act } from "@testing-library/react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import Teleport from "../screens/Teleport.jsx";
import Map from "../screens/Map.jsx";
import { checkRegionHealth } from "../data/content.js";

function TeleportHarness() {
  const { state, actions } = useApp();
  return (
    <div>
      <div data-testid="screen">{state.screen}</div>
      <div data-testid="toast">{state.toast}</div>
      <div data-testid="announcement">{state.announcement}</div>
      <div data-testid="current-region">{state.currentRegion?.name}</div>
      <button
        type="button"
        data-testid="simulate-timeout"
        onClick={() =>
          actions.teleportToRegion("Bay City — Hollywood", "<112, 44, 51>", {
            simulateTimeout: true,
          })
        }
      >
        Simulate Timeout
      </button>
      <Teleport />
    </div>
  );
}

function MapHarness() {
  const { state } = useApp();
  return (
    <div>
      <div data-testid="screen">{state.screen}</div>
      <div data-testid="toast">{state.toast}</div>
      <div data-testid="current-region">{state.currentRegion?.name}</div>
      <Map />
    </div>
  );
}

function wrap(ui) {
  return (
    <AppProvider>
      <ThemeProvider>{ui}</ThemeProvider>
    </AppProvider>
  );
}

describe("Teleport Error Recovery and Region Pre-Check", () => {
  describe("checkRegionHealth pre-check utility", () => {
    it("marks online regions as healthy", () => {
      const res = checkRegionHealth("Da Boom", "<128, 128, 26>");
      expect(res.healthy).toBe(true);
      expect(res.status).toBe("online");
      expect(res.region).toBe("Da Boom");
    });

    it("detects offline regions before initiating transfer", () => {
      const res = checkRegionHealth("Sansara Ridge", "<64, 180, 42>");
      expect(res.healthy).toBe(false);
      expect(res.code).toBe("REGION_OFFLINE");
      expect(res.title).toBe("Region Unavailable");
      expect(res.reason).toContain("maintenance");
    });

    it("detects full regions before initiating transfer", () => {
      const res = checkRegionHealth("Aqua Marina", "<200, 210, 15>");
      expect(res.healthy).toBe(false);
      expect(res.code).toBe("REGION_FULL");
      expect(res.title).toBe("Region Full");
      expect(res.reason).toContain("capacity");
    });

    it("captures transfer timeouts with clear diagnostics", () => {
      const res = checkRegionHealth("Bay City — Hollywood", "<112, 44, 51>", {
        simulateTimeout: true,
      });
      expect(res.healthy).toBe(false);
      expect(res.code).toBe("TRANSFER_TIMEOUT");
      expect(res.title).toBe("Teleport Timed Out");
      expect(res.reason).toContain("packet drop");
    });
  });

  describe("Teleport.jsx error recovery flows", () => {
    it("shows region health badges and displays Region Unavailable sheet for offline landmark", () => {
      render(wrap(<TeleportHarness />));

      expect(screen.getByTestId("region-status-lm-home").textContent).toBe(
        "ONLINE"
      );
      expect(screen.getByTestId("region-status-lm-sansara").textContent).toBe(
        "OFFLINE"
      );
      expect(screen.getByTestId("region-status-lm-aqua").textContent).toBe(
        "FULL"
      );

      // Attempt teleport to offline region Sansara Ridge
      fireEvent.click(
        screen.getByLabelText("Teleport to Sansara Alpine Ridge Lookout")
      );

      const sheet = screen.getByTestId("teleport-recovery-sheet");
      expect(sheet).toBeInTheDocument();
      expect(sheet).toHaveAttribute("role", "alertdialog");
      expect(sheet.textContent).toContain("Region Unavailable");
      expect(sheet.textContent).toContain("REGION_OFFLINE");
      expect(sheet.textContent).toContain("maintenance");
      expect(screen.getByTestId("announcement").textContent).toContain(
        "Teleport failed to Sansara Ridge"
      );
      // Screen did not jump to Map on failure
      expect(screen.getByTestId("screen").textContent).toBe("Chat");
    });

    it("shows Region Full diagnostics when teleporting to a full region", () => {
      render(wrap(<TeleportHarness />));

      fireEvent.click(
        screen.getByLabelText("Teleport to Aqua Marina Coral Reef")
      );

      const sheet = screen.getByTestId("teleport-recovery-sheet");
      expect(sheet).toBeInTheDocument();
      expect(sheet.textContent).toContain("Region Full");
      expect(sheet.textContent).toContain("REGION_FULL");
    });

    it("recovers from a timed-out transfer when clicking RETRY TRANSFER", () => {
      render(wrap(<TeleportHarness />));

      fireEvent.click(screen.getByTestId("simulate-timeout"));

      const sheet = screen.getByTestId("teleport-recovery-sheet");
      expect(sheet).toBeInTheDocument();
      expect(sheet.textContent).toContain("Teleport Timed Out");
      expect(sheet.textContent).toContain("TRANSFER_TIMEOUT");

      // Click RETRY TRANSFER
      const retryBtn = screen.getByLabelText(
        "Retry transfer to Bay City — Hollywood"
      );
      fireEvent.click(retryBtn);

      // Recovery sheet clears and transfer succeeds cleanly
      expect(
        screen.queryByTestId("teleport-recovery-sheet")
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("current-region").textContent).toBe(
        "Bay City — Hollywood"
      );
      expect(screen.getByTestId("screen").textContent).toBe("Map");
      expect(screen.getByTestId("toast").textContent).toContain(
        "Teleporting to Bay City — Hollywood"
      );
    });

    it("redirects safely to primary home region when clicking TELEPORT HOME on recovery sheet", () => {
      render(wrap(<TeleportHarness />));

      fireEvent.click(
        screen.getByLabelText("Teleport to Sansara Alpine Ridge Lookout")
      );
      expect(screen.getByTestId("teleport-recovery-sheet")).toBeInTheDocument();

      const homeBtn = screen.getByLabelText("Teleport home to Da Boom");
      fireEvent.click(homeBtn);

      expect(
        screen.queryByTestId("teleport-recovery-sheet")
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("current-region").textContent).toBe("Da Boom");
      expect(screen.getByTestId("screen").textContent).toBe("Map");
      expect(screen.getByTestId("toast").textContent).toContain(
        "Teleporting Home to Da Boom"
      );
    });

    it("supports keyboard accessibility: Escape dismisses sheet and Retry increments attempts for persistently offline region", () => {
      render(wrap(<TeleportHarness />));

      fireEvent.click(
        screen.getByLabelText("Teleport to Sansara Alpine Ridge Lookout")
      );
      const retryBtn = screen.getByLabelText("Retry transfer to Sansara Ridge");
      fireEvent.keyDown(retryBtn, { key: "Enter" });

      expect(
        screen.getByTestId("teleport-recovery-sheet").textContent
      ).toContain("ATTEMPT #2");

      act(() => {
        fireEvent.keyDown(window, { key: "Escape" });
      });

      expect(
        screen.queryByTestId("teleport-recovery-sheet")
      ).not.toBeInTheDocument();
    });
  });

  describe("Map.jsx region health pre-check and recovery sheet", () => {
    it("displays region health status on map tiles and opens recovery sheet when teleporting to offline region", () => {
      render(wrap(<MapHarness />));

      expect(screen.getByTestId("map-region-status-Da Boom").textContent).toBe(
        "ONLINE"
      );
      expect(
        screen.getByTestId("map-region-status-Sansara Ridge").textContent
      ).toBe("OFFLINE");

      // Select Sansara Ridge and click TELEPORT
      fireEvent.click(screen.getByLabelText("Select region Sansara Ridge"));
      fireEvent.click(screen.getByLabelText("Teleport to region"));

      const sheet = screen.getByTestId("teleport-recovery-sheet");
      expect(sheet).toBeInTheDocument();
      expect(sheet.textContent).toContain("Region Unavailable");
      expect(sheet.textContent).toContain("Sansara Ridge");

      // Click TELEPORT HOME to recover safely
      fireEvent.click(screen.getByLabelText("Teleport home to Da Boom"));
      expect(
        screen.queryByTestId("teleport-recovery-sheet")
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("current-region").textContent).toBe("Da Boom");
    });
  });
});
