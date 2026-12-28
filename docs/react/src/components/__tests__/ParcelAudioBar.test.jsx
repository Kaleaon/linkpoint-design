import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import ParcelAudioBar, { validateStreamUrl } from "../ParcelAudioBar.jsx";
import ScreenBody from "../ScreenBody.jsx";
import { AppContext, AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeContext, ThemeProvider } from "../../context/ThemeContext.jsx";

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

function renderStandalone(props = {}) {
  const actions = { notify: vi.fn() };
  const result = render(
    <AppContext.Provider value={{ state: {}, actions }}>
      <ThemeContext.Provider value={mockTheme}>
        <ParcelAudioBar {...props} />
      </ThemeContext.Provider>
    </AppContext.Provider>
  );
  return { ...result, actions };
}

function SharedStateHarness() {
  const { state, actions } = useApp();
  return (
    <div>
      <div data-testid="shared-volume">{state.prefs.volume}</div>
      <div data-testid="shared-status">{state.parcelAudio.status}</div>
      <button
        type="button"
        data-testid="change-url-btn"
        onClick={() =>
          actions.setParcelAudioUrl("https://radio.baycity.example/jazz")
        }
      >
        Change URL
      </button>
      <ParcelAudioBar />
    </div>
  );
}

describe("validateStreamUrl", () => {
  it("accepts valid http and https stream URLs", () => {
    expect(
      validateStreamUrl("http://stream.sl-radio.net:8000/live").valid
    ).toBe(true);
    expect(
      validateStreamUrl("https://radio.example.org/stream.mp3").valid
    ).toBe(true);
  });

  it("rejects empty, malformed, or non-http protocols", () => {
    expect(validateStreamUrl("").valid).toBe(false);
    expect(validateStreamUrl("   ").valid).toBe(false);
    expect(validateStreamUrl("not-a-valid-url").valid).toBe(false);
    expect(validateStreamUrl("javascript:alert(1)").valid).toBe(false);
    expect(validateStreamUrl("ftp://example.com/audio.mp3").valid).toBe(false);
  });
});

describe("ParcelAudioBar", () => {
  let playMock;
  let pauseMock;

  beforeEach(() => {
    playMock = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    pauseMock = vi
      .spyOn(HTMLMediaElement.prototype, "pause")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders stream title, play button, status badge, and volume slider with defaults", () => {
    renderStandalone();

    expect(screen.getByTestId("parcel-audio-title")).toHaveTextContent(
      "SL Radio Live · Linden Public Park"
    );
    expect(screen.getByTestId("parcel-audio-status")).toHaveTextContent(
      "STOPPED"
    );

    const playBtn = screen.getByRole("button", {
      name: "Play parcel audio stream",
    });
    expect(playBtn).toHaveAttribute("aria-pressed", "false");
    expect(playBtn).toHaveTextContent("PLAY");

    const slider = screen.getByRole("slider", {
      name: "Parcel audio volume",
    });
    expect(slider).toHaveValue("70");
    expect(screen.getByTestId("parcel-audio-volume-label")).toHaveTextContent(
      "70%"
    );
  });

  it("plays and pauses the parcel audio stream on button clicks", () => {
    const { actions } = renderStandalone();

    const playBtn = screen.getByRole("button", {
      name: "Play parcel audio stream",
    });
    fireEvent.click(playBtn);

    expect(playMock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("parcel-audio-status")).toHaveTextContent("LIVE");
    expect(actions.notify).toHaveBeenCalledWith(
      expect.stringContaining("Playing parcel audio")
    );

    const pauseBtn = screen.getByRole("button", {
      name: "Pause parcel audio stream",
    });
    expect(pauseBtn).toHaveAttribute("aria-pressed", "true");
    expect(pauseBtn).toHaveTextContent("PAUSE");

    fireEvent.click(pauseBtn);
    expect(pauseMock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("parcel-audio-status")).toHaveTextContent(
      "PAUSED"
    );
    expect(actions.notify).toHaveBeenCalledWith("Parcel audio paused");
  });

  it("updates audio volume via slider and supports mute/unmute toggle", () => {
    renderStandalone({ initialVolume: 70 });

    const audioEl = screen.getByTestId("parcel-audio-element");
    const slider = screen.getByRole("slider", {
      name: "Parcel audio volume",
    });

    fireEvent.change(slider, { target: { value: "35" } });
    expect(slider).toHaveValue("35");
    expect(screen.getByTestId("parcel-audio-volume-label")).toHaveTextContent(
      "35%"
    );
    expect(audioEl.volume).toBeCloseTo(0.35, 2);
    expect(audioEl.muted).toBe(false);

    // Mute restores to 0
    const muteBtn = screen.getByRole("button", { name: "Mute parcel audio" });
    fireEvent.click(muteBtn);
    expect(slider).toHaveValue("0");
    expect(screen.getByTestId("parcel-audio-volume-label")).toHaveTextContent(
      "MUTE"
    );
    expect(audioEl.muted).toBe(true);

    // Unmute restores previous 35% volume
    const unmuteBtn = screen.getByRole("button", {
      name: "Unmute parcel audio",
    });
    fireEvent.click(unmuteBtn);
    expect(slider).toHaveValue("35");
    expect(screen.getByTestId("parcel-audio-volume-label")).toHaveTextContent(
      "35%"
    );
    expect(audioEl.volume).toBeCloseTo(0.35, 2);
    expect(audioEl.muted).toBe(false);
  });

  it("handles invalid stream URLs gracefully without invoking audio.play", () => {
    const { actions } = renderStandalone({
      streamUrl: "not-a-valid-stream",
      streamTitle: "Broken Stream",
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Play parcel audio stream" })
    );

    expect(playMock).not.toHaveBeenCalled();
    expect(screen.getByTestId("parcel-audio-status")).toHaveTextContent(
      "ERROR"
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid stream URL");
    expect(actions.notify).toHaveBeenCalledWith(
      expect.stringContaining("Invalid stream URL")
    );
  });

  it("handles stream playback promise rejection gracefully and allows retry", async () => {
    playMock.mockRejectedValueOnce(new Error("Network failure"));
    const { actions } = renderStandalone();

    fireEvent.click(
      screen.getByRole("button", { name: "Play parcel audio stream" })
    );

    await waitFor(() => {
      expect(screen.getByTestId("parcel-audio-status")).toHaveTextContent(
        "ERROR"
      );
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Stream unavailable — check URL or connection"
    );
    expect(actions.notify).toHaveBeenCalledWith(
      expect.stringContaining("Stream unavailable")
    );

    // Retry succeeds on subsequent click
    playMock.mockResolvedValueOnce(undefined);
    fireEvent.click(
      screen.getByRole("button", { name: "Retry parcel audio stream" })
    );
    expect(screen.getByTestId("parcel-audio-status")).toHaveTextContent("LIVE");
  });

  it("handles HTMLAudioElement error events gracefully", () => {
    const { actions } = renderStandalone();

    fireEvent.click(
      screen.getByRole("button", { name: "Play parcel audio stream" })
    );
    expect(screen.getByTestId("parcel-audio-status")).toHaveTextContent("LIVE");

    fireEvent.error(screen.getByTestId("parcel-audio-element"));
    expect(screen.getByTestId("parcel-audio-status")).toHaveTextContent(
      "ERROR"
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Stream connection failed"
    );
    expect(actions.notify).toHaveBeenCalledWith(
      "Parcel audio error: Stream connection failed"
    );
  });

  it("synchronizes volume and stream URL with AppProvider state", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <SharedStateHarness />
        </ThemeProvider>
      </AppProvider>
    );

    // Idle parcel audio (empty URL) hides the bar until a stream URL is configured
    expect(screen.queryByTestId("parcel-audio-bar")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("change-url-btn"));
    expect(screen.getByTestId("parcel-audio-title")).toHaveTextContent(
      "radio.baycity.example/jazz"
    );

    const slider = screen.getByRole("slider", {
      name: "Parcel audio volume",
    });
    fireEvent.change(slider, { target: { value: "50" } });
    expect(screen.getByTestId("shared-volume")).toHaveTextContent("50%");
  });

  it("renders in ScreenBody top viewer chrome alongside VoiceChatBar on Chat screen when active", () => {
    function ActiveChromeHarness() {
      const { actions } = useApp();
      return (
        <div>
          <button
            type="button"
            data-testid="activate-media-and-voice"
            onClick={() => {
              actions.setParcelAudioUrl(
                "https://radio.baycity.example/jazz.mp3"
              );
              actions.setVoiceSessionState("connected");
            }}
          >
            Activate
          </button>
          <ScreenBody />
        </div>
      );
    }

    render(
      <AppProvider>
        <ThemeProvider>
          <ActiveChromeHarness />
        </ThemeProvider>
      </AppProvider>
    );

    // Both bars stay hidden when idle per declutter-contracts.v1.json
    expect(screen.queryByTestId("parcel-audio-bar")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Toggle voice mode/i })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("activate-media-and-voice"));

    expect(screen.getByTestId("parcel-audio-bar")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Toggle voice mode/i })
    ).toBeInTheDocument();
  });
});
