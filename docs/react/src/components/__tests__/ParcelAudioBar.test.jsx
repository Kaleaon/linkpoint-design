import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import ParcelAudioBar, {
  shouldShowParcelAudioBar,
  validateStreamUrl,
} from "../ParcelAudioBar.jsx";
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
        onClick={() => {
          actions.setParcelAudioUrl("https://radio.baycity.example/jazz");
          actions.setParcelAudioStatus("playing", null);
        }}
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

  it("renders stream title, play button, and status badge in a single compact row by default without an expanded volume slider", () => {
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

    // Collapsed by default: no expanded volume slider row until toggled
    expect(screen.queryByTestId("parcel-audio-volume-row")).toBeNull();
    expect(
      screen.queryByRole("slider", { name: "Parcel audio volume" })
    ).toBeNull();

    fireEvent.click(screen.getByTestId("parcel-audio-expand-btn"));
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
    renderStandalone({ initialVolume: 70, initialExpanded: true });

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

    // Idle parcel audio hides the bar until a stream is actively playing/loading/errored
    expect(screen.queryByTestId("parcel-audio-bar")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("change-url-btn"));
    expect(screen.getByTestId("parcel-audio-title")).toHaveTextContent(
      "radio.baycity.example/jazz"
    );

    fireEvent.click(screen.getByTestId("parcel-audio-expand-btn"));
    const slider = screen.getByRole("slider", {
      name: "Parcel audio volume",
    });
    fireEvent.change(slider, { target: { value: "50" } });
    expect(screen.getByTestId("shared-volume")).toHaveTextContent("50%");
  });

  it("gates ParcelAudioBar and VoiceChatBar on active states in ScreenBody", () => {
    expect(shouldShowParcelAudioBar({ status: "stopped" })).toBe(false);
    expect(shouldShowParcelAudioBar({ status: "paused" })).toBe(false);
    expect(shouldShowParcelAudioBar({ status: "playing" })).toBe(true);
    expect(shouldShowParcelAudioBar({ status: "loading" })).toBe(true);
    expect(shouldShowParcelAudioBar({ status: "error" })).toBe(true);

    render(
      <AppProvider>
        <ThemeProvider>
          <ScreenBody />
        </ThemeProvider>
      </AppProvider>
    );

    // Idle Chat hides both ParcelAudioBar and VoiceChatBar per declutter-contracts.v1.json
    expect(screen.queryByTestId("parcel-audio-bar")).toBeNull();
    expect(screen.queryByTestId("voice-chat-bar")).toBeNull();

    // Open unified Sound sheet and start music, then join voice
    fireEvent.click(screen.getByTestId("topbar_sound_button"));
    fireEvent.click(screen.getByTestId("sound-sheet-music-play"));
    expect(screen.getByTestId("parcel-audio-bar")).toBeInTheDocument();
    expect(screen.queryByTestId("voice-chat-bar")).toBeNull();

    // Joining voice on Chat suppresses ParcelAudioBar so at most one bar renders
    fireEvent.click(screen.getByTestId("sound-sheet-voice-connect"));
    expect(screen.queryByTestId("parcel-audio-bar")).toBeNull();
    expect(screen.getByTestId("voice-chat-bar")).toBeInTheDocument();
    expect(
      screen.getByTestId("voice-chat-bar-music-indicator")
    ).toBeInTheDocument();
  });
});
