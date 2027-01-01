import { useEffect } from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, act } from "@testing-library/react";
import { AppProvider, useAppActions } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import { ShellContext } from "../context/ShellContext.jsx";
import ConsoleFrame from "../components/ConsoleFrame.jsx";

let screenBodyRenderCount = 0;

vi.mock("../components/ScreenBody.jsx", () => ({
  default: function MockScreenBody() {
    screenBodyRenderCount += 1;
    return <div data-testid="mock-screen-body">ScreenBody</div>;
  },
}));

describe("ConsoleFrame telemetry tick isolation", () => {
  afterEach(() => {
    vi.useRealTimers();
    screenBodyRenderCount = 0;
  });

  it("records 0 <ScreenBody /> re-renders across 5 idle seconds while telemetry updates every second", () => {
    vi.useFakeTimers();
    screenBodyRenderCount = 0;
    let initActions = null;

    function Setup() {
      const actions = useAppActions();
      useEffect(() => {
        initActions = actions;
      }, [actions]);
      return null;
    }

    const { container } = render(
      <AppProvider>
        <FocusStackProvider>
          <ThemeProvider>
            <Setup />
            <ShellContext.Provider value={{ openThemeStudio: () => {} }}>
              <ConsoleFrame />
            </ShellContext.Provider>
          </ThemeProvider>
        </FocusStackProvider>
      </AppProvider>
    );

    act(() => {
      initActions.setLayout("lcars");
      initActions.setScreen("Chat");
    });

    expect(container.textContent).toContain("Server: 21.4ms");
    expect(container.textContent).toContain("Avatars: 11");
    const rendersBeforeIdle = screenBodyRenderCount;
    expect(rendersBeforeIdle).toBeGreaterThan(0);

    for (let sec = 1; sec <= 5; sec += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }

    // 0 ScreenBody re-renders across 5 idle seconds
    expect(screenBodyRenderCount - rendersBeforeIdle).toBe(0);
    // Telemetry updated accurately at tick 5
    expect(container.textContent).toContain("Server: 21.9ms");
    expect(container.textContent).toContain("Loss: 0.5%");
    expect(container.textContent).toContain("FPS: 58");
    expect(container.textContent).toContain("Avatars: 12");
  });
});
