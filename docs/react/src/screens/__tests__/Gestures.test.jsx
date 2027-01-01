import { describe, it, expect } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { useEffect } from "react";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";
import Gestures from "../Gestures.jsx";

function Harness({ formFactor = "phone", children }) {
  return (
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>
          <DeviceSync formFactor={formFactor} />
          {children}
        </ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

function DeviceSync({ formFactor }) {
  const { actions } = useApp();
  useEffect(() => {
    actions.setLayout("terminal");
    actions.setPalette("ink");
  }, [formFactor]);
  return null;
}

describe("Gestures screen and v2 Gesture Step Editor", () => {
  it("creates a new gesture with trigger, shortcut, replace-with, and ordered v2 steps", () => {
    render(
      <Harness formFactor="phone">
        <Gestures formFactor="phone" />
      </Harness>
    );

    fireEvent.click(screen.getByRole("button", { name: /NEW GESTURE/i }));

    const editor = screen.getByRole("region", { name: "Gesture Step Editor" });
    expect(editor).toBeInTheDocument();

    fireEvent.change(within(editor).getByLabelText("Gesture name"), {
      target: { value: "Victory Cheer" },
    });
    fireEvent.change(within(editor).getByLabelText("Chat trigger"), {
      target: { value: "/cheer" },
    });
    fireEvent.change(within(editor).getByLabelText("Shortcut key"), {
      target: { value: "F5" },
    });
    fireEvent.change(within(editor).getByLabelText("Replace with"), {
      target: { value: "*cheers loudly*" },
    });

    // Add all four v2 step types: Animation, Sound, Chat, Wait
    fireEvent.click(within(editor).getByRole("button", { name: /ANIMATION/i }));
    fireEvent.click(within(editor).getByRole("button", { name: /SOUND/i }));
    fireEvent.click(within(editor).getByRole("button", { name: /CHAT/i }));
    fireEvent.click(within(editor).getByRole("button", { name: /WAIT/i }));

    const list = within(editor).getByRole("list", { name: "Gesture steps" });
    let items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items.map((el) => el.getAttribute("data-step-type"))).toEqual([
      "animation",
      "sound",
      "chat",
      "wait",
    ]);

    // Reorder step 2 (sound) up to step 1
    fireEvent.click(
      within(editor).getByRole("button", { name: "Move step 2 up" })
    );
    items = within(list).getAllByRole("listitem");
    expect(items.map((el) => el.getAttribute("data-step-type"))).toEqual([
      "sound",
      "animation",
      "chat",
      "wait",
    ]);

    fireEvent.click(
      within(editor).getByRole("button", { name: "SAVE GESTURE" })
    );

    expect(screen.getByText("Victory Cheer")).toBeInTheDocument();
    expect(
      screen.getByText(/Trigger: \/cheer · Shortcut: F5 · 4 steps/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Replaces with: \*cheers loudly\*/i)
    ).toBeInTheDocument();
  });

  it.each(["phone", "tablet", "desktop"])(
    "opens row step editor and updates trigger and shortcut on %s layout",
    (formFactor) => {
      render(
        <Harness formFactor={formFactor}>
          <Gestures formFactor={formFactor} />
        </Harness>
      );

      expect(screen.getByTestId("gestures-grid")).toHaveAttribute(
        "data-form-factor",
        formFactor
      );

      fireEvent.click(screen.getByRole("button", { name: "Edit Wave Hello" }));
      const editor = screen.getByRole("region", {
        name: "Gesture Step Editor",
      });
      expect(editor).toHaveAttribute("data-form-factor", formFactor);

      fireEvent.change(within(editor).getByLabelText("Chat trigger"), {
        target: { value: "/hi" },
      });
      fireEvent.change(within(editor).getByLabelText("Shortcut key"), {
        target: { value: "F6" },
      });
      fireEvent.click(
        within(editor).getByRole("button", { name: "SAVE GESTURE" })
      );

      expect(
        screen.getByText(/Trigger: \/hi · Shortcut: F6 · 3 steps/i)
      ).toBeInTheDocument();
    }
  );
});
