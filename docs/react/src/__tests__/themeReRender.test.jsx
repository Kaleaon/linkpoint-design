import { describe, it, expect, vi } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import React, { useRef, useEffect } from "react";
import {
  KthemeProvider,
  batchSetCssVariables,
  flushCssVariables,
} from "@ktheme/react";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import ThemeStudio from "../components/ThemeStudio.jsx";

describe("Theme Token Update Re-render Optimization", () => {
  it("confirms zero unwanted component re-renders during active theme token updates", () => {
    const renderSpy = vi.fn();

    function TrackedComponent() {
      const rendersRef = useRef(0);
      rendersRef.current += 1;
      useEffect(() => {
        renderSpy(rendersRef.current);
      });

      return (
        <div
          data-testid="themed-box"
          style={{
            color: "var(--ktheme-pri)",
            background: "var(--ktheme-surf)",
          }}
        >
          Tracked Content
        </div>
      );
    }

    render(
      <KthemeProvider themeId="navy-gold">
        <TrackedComponent />
      </KthemeProvider>
    );

    // Initial render count should be 1
    expect(renderSpy).toHaveBeenCalledTimes(1);

    // Perform batched CSS custom property updates via requestAnimationFrame
    act(() => {
      batchSetCssVariables(document.documentElement, {
        "--ktheme-pri": "#FF0055",
        "--ktheme-surf": "#00FF22",
      });
      flushCssVariables();
    });

    // Check that DOM CSS variable properties were updated
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-pri")
    ).toBe("#FF0055");
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-surf")
    ).toBe("#00FF22");

    // Component render count should still be 1 (zero React re-renders triggered!)
    expect(renderSpy).toHaveBeenCalledTimes(1);
  });

  it("handles active color edits in ThemeStudio via ThemeProvider batchSetCssVariables without re-rendering CSS-var consumers", () => {
    const renderSpy = vi.fn();

    const CssVarConsumer = React.memo(function CssVarConsumer() {
      renderSpy();
      return (
        <div
          data-testid="css-var-consumer"
          style={{
            color: "var(--ktheme-pri)",
            background: "var(--ktheme-surf)",
          }}
        >
          CSS Var Consumer
        </div>
      );
    });

    const { getByLabelText } = render(
      <AppProvider>
        <ThemeProvider>
          <CssVarConsumer />
          <ThemeStudio open={true} onClose={() => {}} />
        </ThemeProvider>
      </AppProvider>
    );

    const initialRenders = renderSpy.mock.calls.length;
    const primaryInput = getByLabelText("Primary color");

    act(() => {
      fireEvent.change(primaryInput, { target: { value: "#123456" } });
    });
    flushCssVariables();

    // CSS variable on document element should be updated via ThemeProvider
    expect(
      document.documentElement.style.getPropertyValue("--ktheme-pri")
    ).toBe("#123456");

    // Memoized CSS-variable-only consumer should not re-render on color edits
    expect(renderSpy.mock.calls.length).toBe(initialRenders);
  });
});
