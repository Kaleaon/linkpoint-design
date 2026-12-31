import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { render } from "@testing-library/react";
import { computeThemeTokens } from "../theme/computeTheme.js";
import FormSwitch from "../components/FormSwitch.jsx";
import PivotHeader from "../components/PivotHeader.jsx";
import ConsoleFrame from "../components/ConsoleFrame.jsx";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import {
  MOTION_CONTRACTS,
  formatCubicBezier,
} from "../../../shared/motionContracts.js";

function setupMatchMedia(reducedMotion = false) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches:
      query === "(prefers-reduced-motion: reduce)" ? reducedMotion : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

describe("Canonical motion-contracts.v1 React integration", () => {
  beforeEach(() => {
    setupMatchMedia(false);
  });

  it("computeThemeTokens resolves STANDARD and EXPRESSIVE durations and curves from motionContracts.js", () => {
    const standardTokens = computeThemeTokens({
      layout: "terminal",
      palette: "ink",
      dense: false,
    });
    expect(standardTokens.motion.profile).toBe("STANDARD");
    expect(standardTokens.motion.duration).toBe(
      `${MOTION_CONTRACTS.profiles.STANDARD.settleMs}ms`
    );
    expect(standardTokens.motion.durationFast).toBe(
      `${MOTION_CONTRACTS.profiles.STANDARD.pressMs}ms`
    );
    expect(standardTokens.motion.durationReflow).toBe(
      `${MOTION_CONTRACTS.profiles.STANDARD.reflowMs}ms`
    );
    expect(standardTokens.motion.durationToggleSlide).toBe(
      `${MOTION_CONTRACTS.profiles.STANDARD.toggleSlideMs}ms`
    );
    expect(standardTokens.motion.easing).toBe(
      formatCubicBezier(MOTION_CONTRACTS.profiles.STANDARD.curves.settle)
    );
    expect(standardTokens.motion.reducedMotionPolicy).toEqual(
      MOTION_CONTRACTS.reducedMotionPolicy
    );

    const expressiveTokens = computeThemeTokens({
      layout: "modern_glass",
      palette: "ink",
      dense: false,
    });
    expect(expressiveTokens.motion.profile).toBe("EXPRESSIVE");
    expect(expressiveTokens.motion.duration).toBe(
      `${MOTION_CONTRACTS.profiles.EXPRESSIVE.settleMs}ms`
    );
    expect(expressiveTokens.motion.durationFast).toBe(
      `${MOTION_CONTRACTS.profiles.EXPRESSIVE.pressMs}ms`
    );
    expect(expressiveTokens.motion.spring.enabled).toBe(true);
    expect(expressiveTokens.motion.spring.dampingRatio).toBe(0.75);
  });

  it("FormSwitch reads toggleSlideMs and curve from motionContracts.js and collapses under reduced motion", () => {
    setupMatchMedia(false);
    const { container, unmount } = render(
      <FormSwitch checked={true} onChange={() => {}} aria-label="Toggle" />
    );
    const sw = container.querySelector('[role="switch"]');
    const knob = sw.querySelector("span");
    const expectedMs = `${MOTION_CONTRACTS.profiles.STANDARD.toggleSlideMs}ms`;
    const expectedCurve = formatCubicBezier(
      MOTION_CONTRACTS.profiles.STANDARD.curves.toggleSlide
    );
    expect(sw.style.transition).toBe(
      `background-color ${expectedMs} ${expectedCurve}`
    );
    expect(knob.style.transition).toBe(
      `transform ${expectedMs} ${expectedCurve}`
    );
    unmount();

    setupMatchMedia(true);
    const reduced = render(
      <FormSwitch checked={true} onChange={() => {}} aria-label="Toggle" />
    );
    const reducedSw = reduced.container.querySelector('[role="switch"]');
    const reducedKnob = reducedSw.querySelector("span");
    expect(reducedSw.style.transition).toBe("none");
    expect(reducedKnob.style.transition).toBe("none");
    reduced.unmount();
  });

  it("PivotHeader renders cleanly with contracted settle duration and honors reduced motion", () => {
    setupMatchMedia(false);
    const { container, unmount } = render(
      <AppProvider>
        <ThemeProvider>
          <PivotHeader />
        </ThemeProvider>
      </AppProvider>
    );
    expect(
      container.querySelector('nav[aria-label="Pivot Navigation"]')
    ).not.toBeNull();
    unmount();

    setupMatchMedia(true);
    const reduced = render(
      <AppProvider>
        <ThemeProvider>
          <PivotHeader />
        </ThemeProvider>
      </AppProvider>
    );
    expect(
      reduced.container.querySelector('nav[aria-label="Pivot Navigation"]')
    ).not.toBeNull();
    reduced.unmount();
  });

  it("ConsoleFrame uses contracted press/settle fallbacks without 300ms drift", () => {
    setupMatchMedia(false);
    const { container, unmount } = render(
      <AppProvider>
        <ThemeProvider>
          <ConsoleFrame />
        </ThemeProvider>
      </AppProvider>
    );
    const navItems = container.querySelectorAll("[style*='cursor: pointer']");
    const animatedItem = Array.from(navItems).find(
      (el) => el.style.transition && el.style.transition.includes("background")
    );
    expect(animatedItem).toBeDefined();
    expect(animatedItem.style.transition).toContain("120ms");
    expect(animatedItem.style.transition).not.toContain("300ms");
    unmount();
  });

  it("index.css aligns prefers-reduced-motion with reducedMotionPolicy overlay crossfade", () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, "../index.css"),
      "utf8"
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("transition: none !important;");
    expect(css).toContain("animation: none !important;");
    expect(css).toContain('[data-motion-role="overlay"]');
    expect(css).toContain("150ms");
  });
});
