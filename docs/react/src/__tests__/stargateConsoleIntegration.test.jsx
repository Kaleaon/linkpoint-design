import { describe, it, expect, afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { useEffect, useRef } from "react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import DeviceFrame from "../components/DeviceFrame.jsx";
import { CHAMFER_MODES, chamferClipPath } from "../theme/look.js";

function countPolygonVertices(clipPath) {
  const match =
    typeof clipPath === "string" && clipPath.match(/^polygon\((.+)\)$/);
  if (!match) return 0;
  return match[1].split(",").filter((v) => v.trim().length > 0).length;
}

function StateSetter({ device, screenName }) {
  const { actions } = useApp();
  const appliedRef = useRef(false);
  useEffect(() => {
    if (appliedRef.current) return;
    appliedRef.current = true;
    actions.setDevice(device);
    actions.setLayout("stargate");
    actions.setPalette("stargate_sg1");
    actions.setScreen(screenName);
  }, [device, screenName, actions]);
  return null;
}

function renderRealDeviceFrame(device, screenName = "Friends") {
  return render(
    <AppProvider>
      <StateSetter device={device} screenName={screenName} />
      <ThemeProvider>
        <DeviceFrame />
      </ThemeProvider>
    </AppProvider>
  );
}

afterEach(() => {
  cleanup();
});

describe("Stargate Command unmocked ScreenBody console header integration", () => {
  it.each(["and", "tab"])(
    "renders a single stargate-telemetry-header without stargate-chevron-header on %s while preserving chamfered FavoritesBar",
    (device) => {
      renderRealDeviceFrame(device, "Friends");

      expect(screen.getByTestId("stargate-command-frame")).toBeInTheDocument();
      expect(
        screen.getByTestId("stargate-telemetry-header")
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId("stargate-chevron-header")
      ).not.toBeInTheDocument();

      const favBar = screen.getByTestId("header-favorites-bar");
      const chips = Array.from(favBar.querySelectorAll("button"));
      expect(chips.length).toBeGreaterThan(0);
      for (const chip of chips) {
        expect(chip.style.borderRadius).toBe("0px");
        expect(countPolygonVertices(chip.style.clipPath)).toBe(8);
        expect(chip.style.clipPath).toBe(
          chamferClipPath("6px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER)
        );
        expect(chip.style.minHeight).toBe("44px");
        expect(chip.style.minWidth).toBe("44px");
      }
    }
  );

  it.each(["and", "tab"])(
    "suppresses both StargateHead and FavoritesBar on Chat by default inside StargateCommandFrame on %s",
    (device) => {
      renderRealDeviceFrame(device, "Chat");

      expect(
        screen.getByTestId("stargate-telemetry-header")
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId("stargate-chevron-header")
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId("header-favorites-bar")
      ).not.toBeInTheDocument();
    }
  );

  it("mounts stargate-chevron-header and chamfered FavoritesBar on non-console keypad (flip) device", () => {
    renderRealDeviceFrame("flip", "Friends");

    expect(
      screen.queryByTestId("stargate-command-frame")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("stargate-telemetry-header")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("stargate-chevron-header")).toBeInTheDocument();

    const favBar = screen.getByTestId("header-favorites-bar");
    const chips = Array.from(favBar.querySelectorAll("button"));
    expect(chips.length).toBeGreaterThan(0);
    for (const chip of chips) {
      expect(chip.style.borderRadius).toBe("0px");
      expect(countPolygonVertices(chip.style.clipPath)).toBe(8);
      expect(chip.style.clipPath).toBe(
        chamferClipPath("6px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER)
      );
    }
  });
});
