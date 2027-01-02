import { describe, it, expect } from "vitest";
import "@testing-library/jest-dom";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { useEffect } from "react";
import { render, fireEvent, screen } from "@testing-library/react";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { LAYOUTS, PRIMARY_LAYOUT_KEYS } from "../theme/layouts.js";
import {
  SLIDER_TRACK_STYLE_BUILDERS,
  LOGIN_HEADER_STYLE_BUILDERS,
  PREVIEW_CARD_CHROME_BUILDERS,
} from "../theme/look.js";
import Login from "../screens/Login.jsx";
import Controls from "../screens/Controls.jsx";
import Sound from "../screens/Sound.jsx";
import ThemeStudio from "../components/ThemeStudio.jsx";

function LayoutSetter({ layoutId, children }) {
  const { actions } = useApp();
  useEffect(() => {
    actions.setLayout(layoutId);
  }, [layoutId, actions]);
  return children;
}

function renderWithLayout(layoutId, ui) {
  return render(
    <AppProvider>
      <LayoutSetter layoutId={layoutId}>
        <ThemeProvider>{ui}</ThemeProvider>
      </LayoutSetter>
    </AppProvider>
  );
}

describe("Chrome enums end-to-end bindings in React", () => {
  it("defines builders for all 44 canonical chrome enum values", () => {
    expect(Object.keys(SLIDER_TRACK_STYLE_BUILDERS)).toHaveLength(7);
    expect(Object.keys(LOGIN_HEADER_STYLE_BUILDERS)).toHaveLength(22);
    expect(Object.keys(PREVIEW_CARD_CHROME_BUILDERS)).toHaveLength(15);
  });

  it("renders layout-bound LoginHeaderStyle on Login screen across layouts", () => {
    for (const layoutId of [
      "lcars",
      "retro_os",
      "frutiger_aero",
      "pipboy",
      "cyberpunk",
      "terminal",
      "brutalist",
    ]) {
      const expected = LAYOUTS[layoutId].look.loginHeaderStyle;
      const { getByTestId, unmount } = renderWithLayout(layoutId, <Login />);
      const header = getByTestId("login-header-chrome");
      expect(header).toHaveAttribute("data-login-header-style", expected);
      if (layoutId === "brutalist") {
        expect(header.style.border).toMatch(/^1px solid /);
        expect(header.style.borderBottom).not.toMatch(/^2px /);
        expect(header.style.boxSizing).toBe("border-box");
      }
      unmount();
    }
  });

  it("enforces 1px Brutalist borders in chrome builders and skin-contracts.v2.json", () => {
    const tokens = {
      pri: "#6cff9a",
      ink: "#d7f5e6",
      outv: "#365047",
      surf: "#101a1c",
      surf2: "#1b2a2d",
      priC: "#1b2a2d",
      onpriC: "#d7ffe4",
    };

    const headerStyle = LOGIN_HEADER_STYLE_BUILDERS.BRUTALIST_BLOCK(tokens);
    expect(headerStyle.containerStyle.border).toBe(`1px solid ${tokens.outv}`);
    expect(headerStyle.containerStyle.borderBottom).toBeUndefined();
    expect(headerStyle.containerStyle.boxSizing).toBe("border-box");
    expect(headerStyle.containerStyle.borderRadius).toBe("0px");

    const activeCard = PREVIEW_CARD_CHROME_BUILDERS.BRUTALIST_FRAME(
      tokens,
      true
    );
    const inactiveCard = PREVIEW_CARD_CHROME_BUILDERS.BRUTALIST_FRAME(
      tokens,
      false
    );
    expect(activeCard.border).toBe(`1px solid ${tokens.pri}`);
    expect(inactiveCard.border).toBe(`1px solid ${tokens.ink}`);
    expect(activeCard.borderRadius).toBe("0px");
    expect(inactiveCard.borderRadius).toBe("0px");
    expect(activeCard.boxShadow).toBe("none");
    expect(inactiveCard.boxShadow).toBe("none");

    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const skinContractsV2 = JSON.parse(
      fs.readFileSync(
        path.resolve(testDir, "../../../skin-contracts.v2.json"),
        "utf8"
      )
    );
    const switchBrutalist = skinContractsV2.chromeEnums.SwitchControlStyle.find(
      (entry) => entry.name === "BRUTALIST_BLOCK"
    );
    expect(switchBrutalist).toBeDefined();
    expect(switchBrutalist.description).toContain("1dp-bordered");
    expect(switchBrutalist.description).not.toContain("bold-bordered");
  });

  it("applies active layout SliderTrackStyle to range sliders in Controls and Sound", () => {
    const { container: controlsContainer, unmount: unmountControls } =
      renderWithLayout("cyberpunk", <Controls />);
    const controlsSlider = controlsContainer.querySelector(
      'input[type="range"]'
    );
    expect(controlsSlider).toHaveAttribute(
      "data-slider-track-style",
      "CHAMFERED"
    );
    expect(controlsSlider).toHaveClass("lp-range-slider");
    unmountControls();

    const { container: soundContainer, unmount: unmountSound } =
      renderWithLayout("lcars", <Sound />);
    const soundSliders = soundContainer.querySelectorAll('input[type="range"]');
    expect(soundSliders.length).toBeGreaterThan(0);
    for (const slider of soundSliders) {
      expect(slider).toHaveAttribute(
        "data-slider-track-style",
        "SEGMENTED_PILLS"
      );
      expect(slider).toHaveClass("lp-range-slider");
    }
    unmountSound();

    const { container: winampSoundContainer, unmount: unmountWinampSound } =
      renderWithLayout("winamp", <Sound />);
    const winampSliders = winampSoundContainer.querySelectorAll(
      'input[type="range"]'
    );
    expect(winampSliders.length).toBeGreaterThan(0);
    for (const slider of winampSliders) {
      expect(slider).toHaveAttribute("data-slider-track-style", "SHARP");
      expect(slider).toHaveClass("lp-range-slider");
    }
    unmountWinampSound();
  });

  it("renders all 21 ThemeStudio layout buttons with their bound PreviewCardChrome", () => {
    renderWithLayout(
      "terminal",
      <ThemeStudio open={true} onClose={() => {}} />
    );
    fireEvent.click(screen.getByRole("tab", { name: "LAYOUTS" }));

    for (const layoutKey of PRIMARY_LAYOUT_KEYS) {
      const layout = LAYOUTS[layoutKey];
      const btn = screen.getByRole("button", {
        name: new RegExp(layout.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
      });
      expect(btn).toHaveAttribute(
        "data-preview-card-chrome",
        layout.look.previewCardChrome
      );
    }
  });
});
