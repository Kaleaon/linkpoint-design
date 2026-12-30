import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, createEvent } from "@testing-library/react";
import VoiceChatBar, { shouldShowVoiceChatBar } from "../VoiceChatBar.jsx";
import { AppContext } from "../../context/AppContext.jsx";
import { ThemeContext } from "../../context/ThemeContext.jsx";

const mockTheme = {
  V: {
    bg: "#0a1112",
    surf: "#101a1c",
    surf2: "#1b2a2d",
    pri: "#6cff9a",
    priC: "#103b25",
    onpri: "#000000",
    onpriC: "#d7f5e6",
    sec: "#f59e0b",
    ink: "#ffffff",
    ink2: "#a7c8bc",
    outv: "#365047",
    ok: "#22c55e",
    warn: "#f59e0b",
    err: "#ef4444",
    rs: "4px",
  },
  t: {
    font: "system-ui, sans-serif",
    dfont: "monospace",
  },
  ink: () => "#000000",
};

function renderVoiceChatBar() {
  const actions = { notify: vi.fn() };
  render(
    <AppContext.Provider value={{ state: {}, actions }}>
      <ThemeContext.Provider value={mockTheme}>
        <VoiceChatBar channelName="Spatial Voice" />
      </ThemeContext.Provider>
    </AppContext.Provider>
  );

  // Cycle muted -> active -> ptt
  const modeBtn = screen.getByRole("button", { name: /Toggle voice mode/i });
  fireEvent.click(modeBtn);
  fireEvent.click(modeBtn);

  return {
    actions,
    pttButton: screen.getByRole("button", { name: "Push to talk button" }),
  };
}

describe("shouldShowVoiceChatBar", () => {
  it("hides when idle and shows for connecting, connected, failed, or PTT active states", () => {
    expect(shouldShowVoiceChatBar(null)).toBe(false);
    expect(shouldShowVoiceChatBar({ status: "idle", pttActive: false })).toBe(
      false
    );
    expect(
      shouldShowVoiceChatBar({ status: "connecting", pttActive: false })
    ).toBe(true);
    expect(
      shouldShowVoiceChatBar({ status: "connected", pttActive: false })
    ).toBe(true);
    expect(shouldShowVoiceChatBar({ status: "failed", pttActive: false })).toBe(
      true
    );
    expect(shouldShowVoiceChatBar({ status: "idle", pttActive: true })).toBe(
      true
    );
  });
});

describe("VoiceChatBar keyboard Push-to-Talk", () => {
  it("supports Space hold-to-talk with repeat suppression and keyup release", () => {
    const { pttButton } = renderVoiceChatBar();
    expect(pttButton.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("PTT READY")).toBeTruthy();

    const keyDownEvent = createEvent.keyDown(pttButton, { key: " " });
    fireEvent(pttButton, keyDownEvent);
    expect(keyDownEvent.defaultPrevented).toBe(true);
    expect(pttButton.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("SPEAKING")).toBeTruthy();

    // Repeated Space keydown should keep speaking without toggling off
    fireEvent.keyDown(pttButton, { key: " ", repeat: true });
    expect(pttButton.getAttribute("aria-pressed")).toBe("true");

    // Releasing Space stops transmission
    fireEvent.keyUp(pttButton, { key: " " });
    expect(pttButton.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("PTT READY")).toBeTruthy();
  });

  it("supports Enter key toggle without requiring sustained hold", () => {
    const { pttButton } = renderVoiceChatBar();
    expect(pttButton.getAttribute("aria-pressed")).toBe("false");

    const enterEvent = createEvent.keyDown(pttButton, { key: "Enter" });
    fireEvent(pttButton, enterEvent);
    expect(enterEvent.defaultPrevented).toBe(true);
    expect(pttButton.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("SPEAKING")).toBeTruthy();

    // Repeated Enter keydown is ignored
    fireEvent.keyDown(pttButton, { key: "Enter", repeat: true });
    expect(pttButton.getAttribute("aria-pressed")).toBe("true");

    // Second Enter toggles transmission off
    fireEvent.keyDown(pttButton, { key: "Enter" });
    expect(pttButton.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("PTT READY")).toBeTruthy();
  });

  it("stops transmission immediately when the PTT button loses focus", () => {
    const { pttButton } = renderVoiceChatBar();
    pttButton.focus();
    fireEvent.keyDown(pttButton, { key: "Enter" });
    expect(pttButton.getAttribute("aria-pressed")).toBe("true");

    fireEvent.blur(pttButton);
    expect(pttButton.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("PTT READY")).toBeTruthy();
  });

  it("preserves pointer and touch Push-to-Talk interactions", () => {
    const { pttButton } = renderVoiceChatBar();

    fireEvent.mouseDown(pttButton);
    expect(pttButton.getAttribute("aria-pressed")).toBe("true");
    fireEvent.mouseUp(pttButton);
    expect(pttButton.getAttribute("aria-pressed")).toBe("false");

    fireEvent.mouseDown(pttButton);
    expect(pttButton.getAttribute("aria-pressed")).toBe("true");
    fireEvent.mouseLeave(pttButton);
    expect(pttButton.getAttribute("aria-pressed")).toBe("false");

    fireEvent.touchStart(pttButton);
    expect(pttButton.getAttribute("aria-pressed")).toBe("true");
    fireEvent.touchEnd(pttButton);
    expect(pttButton.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("VoiceChatBar narrow-pane adaptive reflow", () => {
  it("enables flex-wrap, minimum channel-label width, and 44px target heights", () => {
    const actions = { notify: vi.fn() };
    render(
      <AppContext.Provider value={{ state: {}, actions }}>
        <ThemeContext.Provider value={mockTheme}>
          <div style={{ width: "320px" }}>
            <VoiceChatBar channelName="Spatial Voice — Caledon Oxbridge Plaza" />
          </div>
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const bar = screen.getByTestId("voice-chat-bar");
    expect(bar.style.flexWrap).toBe("wrap");
    expect(bar.style.boxSizing).toBe("border-box");

    const channel = screen.getByTestId("voice-chat-bar-channel");
    expect(channel.style.minWidth).toBe("120px");
    expect(channel.style.flex).toContain("140px");

    const modeBtn = screen.getByRole("button", { name: /Toggle voice mode/i });
    const muteBtn = screen.getByRole("button", { name: "Unmute microphone" });
    expect(modeBtn.style.minHeight).toBe("44px");
    expect(muteBtn.style.minHeight).toBe("44px");

    // Cycle muted -> active -> ptt and verify HOLD TO TALK also enforces 44px minimum height
    fireEvent.click(modeBtn);
    fireEvent.click(modeBtn);
    const pttBtn = screen.getByRole("button", { name: "Push to talk button" });
    expect(pttBtn.style.minHeight).toBe("44px");
    expect(pttBtn.style.flex).toBe("0 0 auto");
  });

  it("preserves wrapping and 44px targets in compact mode", () => {
    const actions = { notify: vi.fn() };
    render(
      <AppContext.Provider value={{ state: {}, actions }}>
        <ThemeContext.Provider value={mockTheme}>
          <div style={{ width: "280px" }}>
            <VoiceChatBar compact channelName="Group Voice — Builders Guild" />
          </div>
        </ThemeContext.Provider>
      </AppContext.Provider>
    );

    const bar = screen.getByTestId("voice-chat-bar");
    expect(bar.style.flexWrap).toBe("wrap");
    expect(bar.style.rowGap).toBe("6px");

    const modeBtn = screen.getByRole("button", { name: /Toggle voice mode/i });
    const muteBtn = screen.getByRole("button", { name: "Unmute microphone" });
    expect(modeBtn.style.minHeight).toBe("44px");
    expect(muteBtn.style.minHeight).toBe("44px");
  });
});
