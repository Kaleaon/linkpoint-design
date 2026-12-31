import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import wearableErgonomics from "../../../../wearable-ergonomics.v1.json";
import { ThemeContext } from "../../context/ThemeContext.jsx";
import {
  WearableRoundFrame,
  WearableActionChip,
  WearableGroupedList,
  WearableBinaryActions,
  computeRoundSafeInsets,
  resolveBinaryActionLayout,
} from "./index.js";

const mockTheme = {
  V: {
    pri: "#00f0ff",
    onpri: "#000000",
    surf: "#111111",
    surf2: "#222222",
    outv: "#333333",
    ink: "#ffffff",
    ink2: "#bbbbbb",
    bg: "#000000",
    ok: "#10b981",
    onok: "#000000",
    warn: "#f59e0b",
    onwarn: "#000000",
    err: "#ef4444",
    onerr: "#ffffff",
  },
  t: { font: "sans-serif", dfont: "monospace" },
};

function renderWithTheme(ui) {
  return render(
    <ThemeContext.Provider value={mockTheme}>{ui}</ThemeContext.Provider>
  );
}

describe("Wearable React reference kit", () => {
  it("renders WearableRoundFrame at 192dp with percentage-based round safe insets and swipe-to-dismiss without a Back button", () => {
    const onSwipeDismiss = vi.fn();
    renderWithTheme(
      <WearableRoundFrame onSwipeDismiss={onSwipeDismiss} timeText="10:42">
        <div data-testid="watch-child">Overview</div>
      </WearableRoundFrame>
    );

    const frame = screen.getByTestId("wearable-round-frame");
    expect(frame.style.width).toBe("192px");
    expect(frame.style.height).toBe("192px");
    expect(frame.style.borderRadius).toBe("50%");
    expect(frame.getAttribute("data-inset-mode")).toBe("percentage");
    expect(frame.getAttribute("data-navigation-mode")).toBe("swipe_to_dismiss");
    expect(frame.getAttribute("data-redundant-back-allowed")).toBe("false");

    const content = screen.getByTestId("wearable-round-frame-content");
    const insets = computeRoundSafeInsets(192);
    expect(content.style.paddingLeft).toBe(`${insets.horizontalPercent}%`);
    expect(content.style.paddingRight).toBe(`${insets.horizontalPercent}%`);
    expect(content.style.paddingTop).toBe(`${insets.topPercent}%`);
    expect(content.style.paddingBottom).toBe(`${insets.bottomPercent}%`);

    expect(screen.queryByRole("button", { name: /back/i })).toBeNull();

    fireEvent.keyDown(frame, { key: "Escape" });
    expect(onSwipeDismiss).toHaveBeenCalledTimes(1);
  });

  it("renders WearableActionChip with a 16-20dp leading monochrome icon and >= 48px touch target", () => {
    const onClick = vi.fn();
    renderWithTheme(
      <WearableActionChip
        icon="mic"
        label="Voice Live"
        secondaryLabel="Tap to mute"
        tone="primary"
        onClick={onClick}
        testId="voice-chip"
      />
    );

    const chip = screen.getByTestId("voice-chip");
    expect(chip.style.minHeight).toBe("48px");
    expect(chip.getAttribute("data-leading-icon")).toBe("mic");
    const iconSize = Number(chip.getAttribute("data-icon-size-dp"));
    expect(iconSize).toBeGreaterThanOrEqual(16);
    expect(iconSize).toBeLessThanOrEqual(20);
    expect(
      screen.getByTestId("voice-chip-icon").querySelector("svg")
    ).not.toBeNull();
    expect(screen.getByText("Voice Live")).toBeTruthy();
    expect(screen.getByText("Tap to mute")).toBeTruthy();

    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders WearableGroupedList with canonical Overview section headers and leading-icon chips", () => {
    const onSelectAction = vi.fn();
    renderWithTheme(
      <WearableRoundFrame>
        <WearableGroupedList onSelectAction={onSelectAction} />
      </WearableRoundFrame>
    );

    for (const section of wearableErgonomics.overviewGroups.sections) {
      const header = screen.getByTestId(
        `wearable-section-header-${section.id}`
      );
      expect(header.textContent).toBe(section.title);
      for (const item of section.items) {
        const chip = screen.getByTestId(`wearable-action-${item.actionId}`);
        expect(chip.style.minHeight).toBe("48px");
        expect(chip.getAttribute("data-leading-icon")).toBeTruthy();
      }
    }

    fireEvent.click(screen.getByTestId("wearable-action-nav_im"));
    expect(onSelectAction).toHaveBeenCalledTimes(1);
    expect(onSelectAction.mock.calls[0][0].id).toBe("nav_im");
  });

  it("stacks WearableBinaryActions vertically at 192dp and switches to compact horizontal at 227dp", () => {
    const onAccept = vi.fn();
    const onDecline = vi.fn();

    expect(resolveBinaryActionLayout(192)).toBe("vertical_stacked");
    expect(resolveBinaryActionLayout(227)).toBe("compact_horizontal");

    const { rerender } = renderWithTheme(
      <WearableRoundFrame viewportDp={192}>
        <WearableBinaryActions
          viewportDp={192}
          onAccept={onAccept}
          onDecline={onDecline}
        />
      </WearableRoundFrame>
    );

    const stacked = screen.getByTestId("wearable-binary-actions");
    expect(stacked.getAttribute("data-layout")).toBe("vertical_stacked");
    expect(stacked.style.flexDirection).toBe("column");
    expect(
      screen.getByTestId("wearable-binary-actions-accept").style.minHeight
    ).toBe("48px");
    expect(
      screen.getByTestId("wearable-binary-actions-decline").style.minHeight
    ).toBe("48px");

    fireEvent.click(screen.getByTestId("wearable-binary-actions-accept"));
    fireEvent.click(screen.getByTestId("wearable-binary-actions-decline"));
    expect(onAccept).toHaveBeenCalledTimes(1);
    expect(onDecline).toHaveBeenCalledTimes(1);

    rerender(
      <ThemeContext.Provider value={mockTheme}>
        <WearableRoundFrame viewportDp={227}>
          <WearableBinaryActions
            viewportDp={227}
            onAccept={onAccept}
            onDecline={onDecline}
          />
        </WearableRoundFrame>
      </ThemeContext.Provider>
    );

    const horizontal = screen.getByTestId("wearable-binary-actions");
    expect(horizontal.getAttribute("data-layout")).toBe("compact_horizontal");
    expect(horizontal.style.flexDirection).toBe("row");
  });
});
