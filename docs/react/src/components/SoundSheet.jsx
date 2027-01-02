import { useEffect, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  DEFAULT_PARCEL_AUDIO_TITLE,
  DEFAULT_PARCEL_AUDIO_URL,
} from "../hooks/useAppState.js";
import { validateStreamUrl } from "./ParcelAudioBar.jsx";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import FormInput from "./FormInput.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

const SECTION_LABEL_STYLE = (t, V) => ({
  ...createTypographyStyle({
    weight: "700",
    size: "var(--ktheme-font-size-micro, 10px)",
    lineHeight: "1.2",
    family: t.dfont,
  }),
  letterSpacing: ".12em",
  textTransform: "uppercase",
  color: V.ink2,
  margin: 0,
});

export default function SoundSheet({ open, onClose, initialSection = null }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t } = useTheme();
  const [voiceExpanded, setVoiceExpanded] = useState(true);

  useEffect(() => {
    if (open && initialSection === "voice") {
      setVoiceExpanded(true);
    }
  }, [open, initialSection]);

  const audioMuted = Boolean(state?.toggles?.audioMuted);
  const masterVolume =
    typeof state?.masterVolume === "number" ? state.masterVolume : 80;

  const parcelAudio = state?.parcelAudio || {
    url: DEFAULT_PARCEL_AUDIO_URL,
    title: DEFAULT_PARCEL_AUDIO_TITLE,
    status: "stopped",
    error: null,
    volume: 70,
    muted: false,
  };
  const parcelPlaying =
    parcelAudio.status === "playing" || parcelAudio.status === "loading";
  const parcelHasError = parcelAudio.status === "error";
  const parcelEffectiveVolume = parcelAudio.muted ? 0 : parcelAudio.volume;

  const voice = state?.voice || {
    status: "idle",
    mode: "muted",
    pttActive: false,
    error: null,
  };
  const voiceConnected = voice.status === "connected";
  const voiceConnecting = voice.status === "connecting";
  const voiceFailed = voice.status === "failed";

  const handleToggleParcelPlay = () => {
    if (parcelPlaying) {
      actions?.setParcelAudioStatus?.("stopped", null);
      actions?.notify?.("Parcel audio stopped");
      return;
    }
    const configuredUrl = String(parcelAudio.url ?? "").trim();
    const effectiveUrl = configuredUrl || DEFAULT_PARCEL_AUDIO_URL;
    const effectiveTitle = configuredUrl
      ? parcelAudio.title
      : DEFAULT_PARCEL_AUDIO_TITLE;
    const check = validateStreamUrl(effectiveUrl);
    if (!check.valid) {
      actions?.setParcelAudioStatus?.("error", check.reason);
      actions?.notify?.(`Parcel audio error: ${check.reason}`);
      return;
    }
    if (!configuredUrl) {
      actions?.setParcelAudioUrl?.(DEFAULT_PARCEL_AUDIO_URL);
    }
    actions?.setParcelAudioStatus?.("playing", null);
    actions?.notify?.(`Playing parcel audio: ${effectiveTitle}`);
  };

  const handleToggleVoiceConnection = () => {
    if (voiceConnected || voiceConnecting) {
      actions?.setVoiceStatus?.("idle", null);
      actions?.notify?.("Left spatial voice");
    } else {
      actions?.setVoiceStatus?.("connected", null);
      actions?.notify?.("Connected to spatial voice");
    }
  };

  const handleVoiceMode = (nextMode) => {
    actions?.setVoiceMode?.(nextMode);
    if (nextMode === "ptt") {
      actions?.notify?.("Microphone in Push-to-Talk mode");
    } else if (nextMode === "active") {
      actions?.notify?.("Microphone active (Open Mic)");
    } else {
      actions?.notify?.("Microphone muted");
    }
  };

  const sectionCardStyle = {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    padding: "10px 12px",
    borderRadius: V.rs,
    border: "1px solid " + V.outv,
    background: V.surf2 || V.surf,
  };

  const controlBtnStyle = (active = false, danger = false) => ({
    minHeight: "48px",
    padding: "0 12px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    borderRadius: V.rs,
    border: "1px solid " + (danger ? V.err : active ? V.pri : V.outv),
    background: danger ? V.surf : active ? V.priC || V.pri : V.surf,
    color: danger ? V.err : active ? V.onpriC || V.onpri || V.ink : V.ink,
    cursor: "pointer",
    ...createTypographyStyle({
      weight: "700",
      size: "var(--ktheme-font-size-micro, 11px)",
      lineHeight: "1",
      family: t.dfont,
    }),
    letterSpacing: ".06em",
  });

  return (
    <AccessibleDialogPortal
      isOpen={Boolean(open)}
      isModal={true}
      closeOnEscape={true}
      onClose={onClose}
      role="dialog"
      ariaLabel="Sound Controls"
    >
      <div
        data-testid="sound-sheet-backdrop"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose?.();
          }
        }}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 60,
          background: "rgba(0, 0, 0, 0.52)",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          padding: "12px",
        }}
      >
        <div
          data-testid="sound-sheet"
          style={{
            width: "100%",
            maxWidth: "420px",
            maxHeight: "85vh",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            padding: "14px",
            background: V.surf,
            color: V.ink,
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            boxShadow: "0 16px 36px rgba(0, 0, 0, 0.45)",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Icon name="volume-2" size={18} style={{ color: V.pri }} />
              <h2
                style={{
                  margin: 0,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-medium, 15px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  color: V.ink,
                }}
              >
                Sound
              </h2>
            </div>
            <KInteractive
              as="button"
              data-testid="sound-sheet-close"
              onClick={onClose}
              label="Close Sound sheet"
              style={{
                minWidth: "48px",
                minHeight: "48px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: V.rs,
                border: "1px solid " + V.outv,
                background: V.surf2 || V.surf,
                color: V.ink,
                cursor: "pointer",
              }}
            >
              <Icon name="x" size={16} />
            </KInteractive>
          </div>

          {/* Section 1: Master */}
          <section
            aria-label="Master audio controls"
            data-testid="sound-sheet-master-section"
            style={sectionCardStyle}
          >
            <h3 style={SECTION_LABEL_STYLE(t, V)}>Master</h3>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <KInteractive
                as="button"
                data-testid="sound-sheet-master-mute"
                aria-pressed={audioMuted}
                onClick={() => actions?.toggleSetting?.("audioMuted")}
                label={audioMuted ? "Unmute master audio" : "Mute master audio"}
                style={controlBtnStyle(false, audioMuted)}
              >
                <Icon name={audioMuted ? "volume-x" : "volume-2"} size={15} />
                <span>{audioMuted ? "UNMUTE ALL" : "MUTE ALL"}</span>
              </KInteractive>
              <div
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  minWidth: 0,
                }}
              >
                <FormInput
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={audioMuted ? 0 : masterVolume}
                  onChange={(e) =>
                    actions?.setMasterVolume?.(Number(e.target.value))
                  }
                  aria-label="Master volume"
                  data-testid="sound-sheet-master-volume"
                  style={{ flex: 1 }}
                />
                <span
                  data-testid="sound-sheet-master-volume-label"
                  style={{
                    minWidth: "36px",
                    textAlign: "right",
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-micro, 11px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    color: V.ink2,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {audioMuted ? "MUTE" : `${masterVolume}%`}
                </span>
              </div>
            </div>
          </section>

          {/* Section 2: Parcel Music */}
          <section
            aria-label="Parcel music controls"
            data-testid="sound-sheet-music-section"
            style={sectionCardStyle}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
              }}
            >
              <h3 style={SECTION_LABEL_STYLE(t, V)}>Parcel Music</h3>
              <span
                data-testid="sound-sheet-music-status"
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  color: parcelHasError
                    ? V.err
                    : parcelPlaying
                      ? V.ok || V.pri
                      : V.ink2,
                }}
              >
                {parcelHasError
                  ? "ERROR"
                  : parcelPlaying
                    ? "LIVE"
                    : parcelAudio.status === "paused"
                      ? "PAUSED"
                      : "STOPPED"}
              </span>
            </div>
            <div
              data-testid="sound-sheet-music-title"
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {parcelAudio.title || "No Parcel Stream"}
            </div>
            {parcelAudio.url ? (
              <div
                data-testid="sound-sheet-music-url"
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  color: V.ink2,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {parcelAudio.url}
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <KInteractive
                as="button"
                data-testid="sound-sheet-music-play"
                aria-pressed={parcelPlaying}
                onClick={handleToggleParcelPlay}
                label={
                  parcelPlaying
                    ? "Stop parcel music stream"
                    : parcelHasError
                      ? "Retry parcel music stream"
                      : "Play parcel music stream"
                }
                style={controlBtnStyle(parcelPlaying, parcelHasError)}
              >
                <Icon name={parcelPlaying ? "pause" : "play"} size={14} />
                <span>
                  {parcelPlaying ? "STOP" : parcelHasError ? "RETRY" : "PLAY"}
                </span>
              </KInteractive>
              <KInteractive
                as="button"
                data-testid="sound-sheet-music-mute"
                aria-pressed={parcelEffectiveVolume === 0}
                onClick={() => actions?.toggleParcelAudioMute?.()}
                label={
                  parcelEffectiveVolume === 0
                    ? "Unmute parcel music"
                    : "Mute parcel music"
                }
                style={{
                  ...controlBtnStyle(false, parcelEffectiveVolume === 0),
                  minWidth: "48px",
                  padding: "0 10px",
                }}
              >
                <Icon
                  name={parcelEffectiveVolume === 0 ? "volume-x" : "volume-2"}
                  size={15}
                />
              </KInteractive>
              <FormInput
                type="range"
                min={0}
                max={100}
                step={1}
                value={parcelEffectiveVolume}
                onChange={(e) =>
                  actions?.setParcelAudioVolume?.(Number(e.target.value))
                }
                aria-label="Parcel music volume"
                data-testid="sound-sheet-music-volume"
                style={{ flex: 1, minWidth: "80px" }}
              />
            </div>
          </section>

          {/* Section 3: Voice */}
          <section
            aria-label="Voice controls"
            data-testid="sound-sheet-voice-section"
            style={sectionCardStyle}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
              }}
            >
              <KInteractive
                as="button"
                data-testid="sound-sheet-voice-toggle"
                aria-expanded={voiceExpanded}
                onClick={() => setVoiceExpanded((prev) => !prev)}
                label={
                  voiceExpanded
                    ? "Collapse Voice controls"
                    : "Expand Voice controls"
                }
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  minHeight: "44px",
                  padding: "0 6px 0 0",
                  background: "transparent",
                  border: "none",
                  color: V.ink2,
                  cursor: "pointer",
                }}
              >
                <Icon
                  name={voiceExpanded ? "chevron-down" : "chevron-right"}
                  size={14}
                />
                <h3 style={SECTION_LABEL_STYLE(t, V)}>Voice</h3>
              </KInteractive>
              <span
                data-testid="sound-sheet-voice-status"
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  color: voiceFailed
                    ? V.err
                    : voiceConnected
                      ? V.ok || V.pri
                      : V.ink2,
                }}
              >
                {voiceFailed
                  ? "ERROR"
                  : voiceConnecting
                    ? "CONNECTING"
                    : voiceConnected
                      ? "CONNECTED"
                      : "IDLE"}
              </span>
            </div>
            {voiceExpanded && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <KInteractive
                  as="button"
                  data-testid="sound-sheet-voice-connect"
                  aria-pressed={voiceConnected || voiceConnecting}
                  onClick={handleToggleVoiceConnection}
                  label={
                    voiceConnected || voiceConnecting
                      ? "Leave spatial voice"
                      : "Join spatial voice"
                  }
                  style={controlBtnStyle(voiceConnected, voiceFailed)}
                >
                  <Icon name={voiceConnected ? "mic" : "mic-off"} size={15} />
                  <span>
                    {voiceConnected || voiceConnecting
                      ? "LEAVE VOICE"
                      : "JOIN VOICE"}
                  </span>
                </KInteractive>
                <KInteractive
                  as="button"
                  data-testid="sound-sheet-voice-mode-muted"
                  aria-pressed={voice.mode === "muted"}
                  onClick={() => handleVoiceMode("muted")}
                  label="Set microphone muted"
                  style={controlBtnStyle(voice.mode === "muted")}
                >
                  <span>MUTED</span>
                </KInteractive>
                <KInteractive
                  as="button"
                  data-testid="sound-sheet-voice-mode-active"
                  aria-pressed={voice.mode === "active"}
                  onClick={() => handleVoiceMode("active")}
                  label="Set open microphone"
                  style={controlBtnStyle(voice.mode === "active")}
                >
                  <span>OPEN MIC</span>
                </KInteractive>
                <KInteractive
                  as="button"
                  data-testid="sound-sheet-voice-mode-ptt"
                  aria-pressed={voice.mode === "ptt"}
                  onClick={() => handleVoiceMode("ptt")}
                  label="Set Push-to-Talk mode"
                  style={controlBtnStyle(voice.mode === "ptt")}
                >
                  <span>PTT</span>
                </KInteractive>
              </div>
            )}
          </section>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
