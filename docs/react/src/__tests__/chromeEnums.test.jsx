import { describe, it, expect } from "vitest";
import "@testing-library/jest-dom";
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
    ]) {
      const expected = LAYOUTS[layoutId].look.loginHeaderStyle;
      const { getByTestId, unmount } = renderWithLayout(layoutId, <Login />);
      const header = getByTestId("login-header-chrome");
      expect(header).toHaveAttribute("data-login-header-style", expected);
      unmount();
    }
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
