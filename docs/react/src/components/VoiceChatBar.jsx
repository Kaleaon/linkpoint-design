import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { shouldShowVoiceChatBar } from "../theme/declutterContracts.js";

export { shouldShowVoiceChatBar };

export default function VoiceChatBar({
  compact = false,
  channelName = "Spatial Voice",
  sessionState,
  pttActive = false,
  musicActive = false,
  onOpenSoundSheet,
}) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, ink } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  const hasSharedVoice =
    Boolean(state?.voice) &&
    typeof actions?.setVoiceMode === "function" &&
    typeof actions?.setVoicePttActive === "function";

  // Voice modes: 'muted', 'active', 'ptt'
  const [localVoiceMode, setLocalVoiceMode] = useState("muted");
  const [localPttHeld, setLocalPttHeld] = useState(false);

  const voiceMode = hasSharedVoice ? state.voice.mode : localVoiceMode;
  const isPttHeld = hasSharedVoice
    ? Boolean(state.voice.pttActive)
    : localPttHeld;

  const setVoiceMode = (nextMode) => {
    if (hasSharedVoice) {
      actions.setVoiceMode(nextMode);
    } else {
      setLocalVoiceMode(nextMode);
    }
  };

  const setIsPttHeld = (nextHeldOrFn) => {
    const nextHeld =
      typeof nextHeldOrFn === "function"
        ? nextHeldOrFn(isPttHeld)
        : nextHeldOrFn;
    if (hasSharedVoice) {
      actions.setVoicePttActive(nextHeld);
    } else {
      setLocalPttHeld(nextHeld);
    }
  };

  const isSpeaking =
    voiceMode === "active" || (voiceMode === "ptt" && isPttHeld);

  const cycleMode = () => {
    if (voiceMode === "muted") {
      setVoiceMode("active");
      actions?.notify?.("Microphone active (Open Mic)");
    } else if (voiceMode === "active") {
      setVoiceMode("ptt");
      actions?.notify?.("Microphone in Push-to-Talk mode");
    } else {
      setIsPttHeld(false);
      setVoiceMode("muted");
      actions?.notify?.("Microphone muted");
    }
  };

  const toggleMute = () => {
    if (voiceMode === "muted") {
      setVoiceMode("active");
      actions?.notify?.("Microphone active (Open Mic)");
    } else {
      setIsPttHeld(false);
      setVoiceMode("muted");
      actions?.notify?.("Microphone muted");
    }
  };

  const voiceStatus = state?.voice?.status || "idle";
  const isConnecting = voiceStatus === "connecting";
  const isFailed = voiceStatus === "failed";

  const modeColor = isFailed
    ? V.err || "var(--ktheme-err, #ef4444)"
    : isConnecting
      ? V.warn || V.secText || "var(--ktheme-warn, #f59e0b)"
      : isSpeaking
        ? V.ok || "var(--ktheme-ok, #22c55e)"
        : voiceMode === "ptt"
          ? V.warn || V.secText || "var(--ktheme-warn, #f59e0b)"
          : V.err || "var(--ktheme-err, #ef4444)";
  const modeLabel = isFailed
    ? "ERROR"
    : isConnecting
      ? "CONNECTING"
      : isSpeaking
        ? "SPEAKING"
        : voiceMode === "ptt"
          ? "PTT READY"
          : "MUTED";

  if (
    sessionState !== undefined &&
    !shouldShowVoiceChatBar({
      sessionState,
      pttActive: pttActive || isPttHeld,
    })
  ) {
    return null;
  }

  const handleOpenSoundSheet = () => {
    if (typeof onOpenSoundSheet === "function") {
      onOpenSoundSheet();
    } else {
      actions?.setSoundSheetOpen?.(true);
    }
  };

  const showMusicIndicator =
    Boolean(musicActive) ||
    state?.parcelAudio?.status === "playing" ||
    state?.parcelAudio?.status === "loading" ||
    state?.parcelAudio?.status === "error" ||
    Boolean(state?.parcelAudio?.meteredPaused);

  return (
    <div
      data-testid="voice-chat-bar"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        rowGap: compact ? "6px" : "8px",
        columnGap: "10px",
        padding: compact ? "4px 8px" : "6px 12px",
        background: V.surf,
        border: "1px solid " + V.outv,
        borderRadius: V.rs,
        minHeight: "44px",
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      {/* Left: Mode toggle & Mic icon */}
      <KInteractive
        onClick={cycleMode}
        label={`Toggle voice mode: currently ${modeLabel}`}
        style={{
          flex: "0 0 auto",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          minHeight: "44px",
          padding: "0 10px",
          background: isSpeaking ? V.priC : V.surf2,
          color: isSpeaking ? V.onpriC : V.ink,
          borderRadius: V.rs,
          cursor: "pointer",
          border: "1px solid " + (isSpeaking ? V.pri : V.outv),
          whiteSpace: "nowrap",
        }}
      >
        <Icon
          name={isSpeaking ? "mic" : voiceMode === "ptt" ? "radio" : "mic-off"}
          size={16}
          style={{ color: isSpeaking ? V.onpriC : modeColor }}
        />
        <span
          style={{
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".1em",
          }}
        >
          {modeLabel}
        </span>
      </KInteractive>

      {/* Middle: Channel & Speaking wave bars */}
      <div
        data-testid="voice-chat-bar-channel"
        style={{
          flex: "1 1 140px",
          minWidth: "120px",
          maxWidth: "100%",
          minHeight: "44px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <span
          style={{
            ...createTypographyStyle({
              weight: "500",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.2",
              family: t.font,
            }),
            color: V.ink2,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            minWidth: 0,
            flex: "1 1 auto",
          }}
        >
          {channelName}
        </span>

        {/* Dynamic Voice Wave Meters */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "2px",
            height: "16px",
            flex: "none",
          }}
        >
          {[8, 14, 11, 16, 7].map((h, i) => (
            <span
              key={i}
              style={{
                width: "2.5px",
                height: isSpeaking
                  ? reducedMotion
                    ? `${h}px`
                    : `${Math.max(4, (h * ((i % 2) + 1)) % 16)}px`
                  : "3px",
                background: isSpeaking ? modeColor : V.outv,
                borderRadius: "1px",
                transition: reducedMotion ? "none" : "height .15s ease",
              }}
            />
          ))}
        </div>
      </div>

      {/* Right: Optional compact music indicator opening unified SoundSheet + PTT/Mute */}
      {showMusicIndicator && (
        <KInteractive
          as="button"
          data-testid="voice-chat-bar-music-indicator"
          onClick={handleOpenSoundSheet}
          label="Open Sound controls for active parcel music"
          style={{
            flex: "0 0 auto",
            minHeight: "44px",
            minWidth: "44px",
            padding: "0 10px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            background: V.surf2,
            color: state?.parcelAudio?.status === "error" ? V.err : V.pri,
            border:
              "1px solid " +
              (state?.parcelAudio?.status === "error" ? V.err : V.outv),
            borderRadius: V.rs,
            cursor: "pointer",
            whiteSpace: "nowrap",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".08em",
          }}
        >
          <Icon name="radio" size={14} />
          <span>MUSIC</span>
        </KInteractive>
      )}

      {/* Right: Push-To-Talk hold button (if in PTT mode) */}
      {voiceMode === "ptt" ? (
        <KInteractive
          as="button"
          aria-pressed={isPttHeld}
          onMouseDown={() => setIsPttHeld(true)}
          onMouseUp={() => setIsPttHeld(false)}
          onMouseLeave={() => setIsPttHeld(false)}
          onTouchStart={() => setIsPttHeld(true)}
          onTouchEnd={() => setIsPttHeld(false)}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Spacebar") {
              e.preventDefault();
              if (!e.repeat) {
                setIsPttHeld(true);
              }
            } else if (e.key === "Enter") {
              e.preventDefault();
              if (!e.repeat) {
                setIsPttHeld((prev) => !prev);
              }
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Spacebar") {
              e.preventDefault();
              setIsPttHeld(false);
            }
          }}
          onBlur={() => setIsPttHeld(false)}
          label="Push to talk button"
          style={{
            flex: "0 0 auto",
            minHeight: "44px",
            padding: "0 14px",
            background: isPttHeld ? V.pri : V.surf2,
            color: isPttHeld ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink,
            border: "1px solid " + (isPttHeld ? V.pri : V.outv),
            borderRadius: V.rs,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".14em",
            cursor: "pointer",
            userSelect: "none",
            whiteSpace: "nowrap",
          }}
        >
          HOLD TO TALK
        </KInteractive>
      ) : (
        <KInteractive
          onClick={toggleMute}
          label={
            voiceMode === "muted" ? "Unmute microphone" : "Mute microphone"
          }
          style={{
            flex: "0 0 auto",
            minHeight: "44px",
            minWidth: "44px",
            padding: "0 10px",
            background: "transparent",
            color: V.ink2,
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".08em",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            whiteSpace: "nowrap",
          }}
        >
          {voiceMode === "muted" ? "UNMUTE" : "MUTE"}
        </KInteractive>
      )}
    </div>
  );
}
