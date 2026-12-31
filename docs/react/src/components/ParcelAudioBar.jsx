import { useEffect, useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import {
  DEFAULT_PARCEL_AUDIO_TITLE,
  DEFAULT_PARCEL_AUDIO_URL,
  deriveStreamTitle,
} from "../hooks/useAppState.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { shouldShowParcelAudioBar } from "../theme/declutterContracts.js";

export { shouldShowParcelAudioBar };

export function validateStreamUrl(url) {
  const trimmed = String(url ?? "").trim();
  if (!trimmed) {
    return { valid: false, reason: "No stream URL configured" };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        valid: false,
        reason: "Unsupported stream protocol (use HTTP or HTTPS)",
      };
    }
    if (!parsed.hostname) {
      return { valid: false, reason: "Invalid stream host" };
    }
    return { valid: true, url: parsed.href };
  } catch {
    return { valid: false, reason: "Invalid stream URL" };
  }
}

export default function ParcelAudioBar({
  compact = false,
  streamUrl: streamUrlProp,
  streamTitle: streamTitleProp,
  initialVolume = 70,
  initialExpanded = false,
}) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const audioRef = useRef(null);
  const [expanded, setExpanded] = useState(Boolean(initialExpanded));

  const hasSharedAudio =
    Boolean(state?.parcelAudio) &&
    typeof actions?.setParcelAudioStatus === "function" &&
    typeof actions?.setParcelAudioVolume === "function";

  const [localStatus, setLocalStatus] = useState("stopped");
  const [localError, setLocalError] = useState(null);
  const [localVolume, setLocalVolume] = useState(() =>
    Math.max(0, Math.min(100, Math.round(Number(initialVolume) || 0)))
  );
  const [localMuted, setLocalMuted] = useState(() => initialVolume === 0);
  const [localLastVol, setLocalLastVol] = useState(() =>
    initialVolume > 0 ? initialVolume : 70
  );

  const url =
    streamUrlProp !== undefined
      ? streamUrlProp
      : hasSharedAudio
        ? state.parcelAudio.url
        : DEFAULT_PARCEL_AUDIO_URL;

  const title =
    streamTitleProp !== undefined
      ? streamTitleProp
      : streamUrlProp !== undefined
        ? deriveStreamTitle(streamUrlProp)
        : hasSharedAudio
          ? state.parcelAudio.title
          : DEFAULT_PARCEL_AUDIO_TITLE;

  const status = hasSharedAudio ? state.parcelAudio.status : localStatus;
  const error = hasSharedAudio ? state.parcelAudio.error : localError;
  const volume = hasSharedAudio ? state.parcelAudio.volume : localVolume;
  const muted = hasSharedAudio ? state.parcelAudio.muted : localMuted;
  const meteredPaused = hasSharedAudio
    ? Boolean(state.parcelAudio.meteredPaused)
    : false;
  const isVisible =
    streamUrlProp !== undefined ||
    !hasSharedAudio ||
    shouldShowParcelAudioBar({ url, status, meteredPaused, error });

  const effectiveVolume = muted ? 0 : volume;
  const isPlaying = status === "playing" || status === "loading";
  const hasError = status === "error";

  const updateStatus = (nextStatus, nextError = null) => {
    if (hasSharedAudio) {
      actions.setParcelAudioStatus(nextStatus, nextError);
    } else {
      setLocalStatus(nextStatus);
      setLocalError(nextError);
    }
  };

  const updateVolume = (nextVol) => {
    const clamped = Math.max(
      0,
      Math.min(100, Math.round(Number(nextVol) || 0))
    );
    if (hasSharedAudio) {
      actions.setParcelAudioVolume(clamped);
    } else {
      setLocalVolume(clamped);
      setLocalMuted(clamped === 0);
      if (clamped > 0) setLocalLastVol(clamped);
    }
  };

  const handleToggleMute = () => {
    if (
      hasSharedAudio &&
      typeof actions?.toggleParcelAudioMute === "function"
    ) {
      actions.toggleParcelAudioMute();
      return;
    }
    if (localMuted || localVolume === 0) {
      const restored = localVolume > 0 ? localVolume : localLastVol || 70;
      setLocalMuted(false);
      setLocalVolume(restored);
    } else {
      setLocalLastVol(localVolume);
      setLocalMuted(true);
    }
  };

  // Keep HTMLAudioElement volume and muted properties synchronized
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, effectiveVolume / 100));
    audio.muted = muted || effectiveVolume === 0;
  }, [effectiveVolume, muted]);

  // Pause audio cleanly on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (audio && !audio.paused && typeof audio.pause === "function") {
        try {
          audio.pause();
        } catch {
          /* ignore media cleanup error */
        }
      }
    };
  }, []);

  const handlePlay = () => {
    const check = validateStreamUrl(url);
    if (!check.valid) {
      updateStatus("error", check.reason);
      actions?.notify?.(`Parcel audio error: ${check.reason}`);
      return;
    }

    const audio = audioRef.current;
    updateStatus("playing", null);
    actions?.notify?.(`Playing parcel audio: ${title}`);

    if (!audio) return;

    try {
      if (audio.src !== check.url) {
        audio.src = check.url;
      }
      audio.volume = Math.max(0, Math.min(1, effectiveVolume / 100));
      audio.muted = muted || effectiveVolume === 0;

      if (typeof audio.play === "function") {
        const playResult = audio.play();
        if (playResult && typeof playResult.catch === "function") {
          playResult.catch((err) => {
            if (err?.name === "AbortError") return;
            const reason =
              err?.name === "NotAllowedError"
                ? "Playback blocked by browser policy"
                : "Stream unavailable — check URL or connection";
            updateStatus("error", reason);
            actions?.notify?.(`Parcel audio error: ${reason}`);
          });
        }
      }
    } catch {
      const reason = "Unable to start audio stream";
      updateStatus("error", reason);
      actions?.notify?.(`Parcel audio error: ${reason}`);
    }
  };

  const handlePause = () => {
    const audio = audioRef.current;
    if (audio && typeof audio.pause === "function") {
      try {
        audio.pause();
      } catch {
        /* ignore pause error */
      }
    }
    updateStatus("paused", null);
    actions?.notify?.("Parcel audio paused");
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      handlePause();
    } else {
      handlePlay();
    }
  };

  const handleAudioError = () => {
    const reason = "Stream connection failed";
    updateStatus("error", reason);
    actions?.notify?.(`Parcel audio error: ${reason}`);
  };

  const statusColor = hasError ? V.err : isPlaying ? V.ok || V.pri : V.ink2;

  const statusBadge = hasError
    ? "ERROR"
    : isPlaying
      ? "LIVE"
      : status === "paused"
        ? "PAUSED"
        : "STOPPED";

  const volumeIcon =
    effectiveVolume === 0
      ? "volume-x"
      : effectiveVolume < 50
        ? "volume-1"
        : "volume-2";

  if (!isVisible) return null;

  return (
    <div
      role="region"
      aria-label="Parcel Audio Stream Controls"
      data-testid="parcel-audio-bar"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: expanded ? "6px" : "0px",
        padding: compact ? "4px 8px" : "5px 10px",
        background: V.surf,
        border: "1px solid " + (hasError ? V.err : isPlaying ? V.pri : V.outv),
        borderRadius: V.rs,
        minHeight: "48px",
        boxSizing: "border-box",
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: compact ? "6px" : "8px",
          minWidth: 0,
        }}
      >
        <audio
          ref={audioRef}
          preload="none"
          data-testid="parcel-audio-element"
          onError={handleAudioError}
          style={{ display: "none" }}
        />

        {/* Left: Play / Pause control */}
        <KInteractive
          as="button"
          onClick={handleTogglePlay}
          aria-pressed={isPlaying}
          label={
            isPlaying
              ? "Pause parcel audio stream"
              : hasError
                ? "Retry parcel audio stream"
                : "Play parcel audio stream"
          }
          data-testid="parcel-audio-play-btn"
          style={{
            flex: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "5px",
            minHeight: "36px",
            padding: "0 8px",
            background: isPlaying ? V.priC : V.surf2,
            color: isPlaying ? V.onpriC : V.ink,
            border: "1px solid " + (isPlaying ? V.pri : V.outv),
            borderRadius: V.rs,
            cursor: "pointer",
          }}
        >
          <Icon
            name={isPlaying ? "pause" : "play"}
            size={14}
            style={{ color: isPlaying ? V.onpriC : V.pri }}
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".08em",
            }}
          >
            {isPlaying ? "PAUSE" : hasError ? "RETRY" : "PLAY"}
          </span>
        </KInteractive>

        {/* Center: Stream Title & Status */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: "3px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "5px",
              minWidth: 0,
            }}
          >
            <Icon
              name={hasError ? "alert-circle" : "radio"}
              size={13}
              style={{ color: statusColor, flex: "none" }}
            />
            <span
              data-testid="parcel-audio-title"
              title={title}
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 11px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                minWidth: 0,
              }}
            >
              {title}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              minWidth: 0,
            }}
          >
            <span
              data-testid="parcel-audio-status"
              style={{
                flex: "none",
                padding: "1px 5px",
                borderRadius: V.rs,
                background: V.surf2,
                color: statusColor,
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 9px)",
                  lineHeight: "1.1",
                  family: t.dfont,
                }),
                letterSpacing: ".08em",
                transition: reducedMotion ? "none" : "color .15s ease",
              }}
            >
              {statusBadge}
            </span>
            {hasError && error ? (
              <span
                role="alert"
                data-testid="parcel-audio-error"
                style={{
                  ...createTypographyStyle({
                    weight: "500",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.1",
                    family: t.font,
                  }),
                  color: V.err,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  minWidth: 0,
                }}
              >
                {error}
              </span>
            ) : null}
          </div>
        </div>

        {/* Right: Mute toggle + Expand volume slider button */}
        <div
          style={{
            flex: "none",
            display: "flex",
            alignItems: "center",
            gap: "5px",
          }}
        >
          <KInteractive
            as="button"
            onClick={handleToggleMute}
            aria-pressed={effectiveVolume === 0}
            label={
              effectiveVolume === 0
                ? "Unmute parcel audio"
                : "Mute parcel audio"
            }
            data-testid="parcel-audio-mute-btn"
            style={{
              flex: "none",
              minWidth: "48px",
              minHeight: "48px",
              padding: "0 6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "transparent",
              color: effectiveVolume === 0 ? V.err : V.ink2,
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              cursor: "pointer",
            }}
          >
            <Icon name={volumeIcon} size={14} />
          </KInteractive>

          <KInteractive
            as="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            label={
              expanded
                ? "Hide parcel audio volume slider"
                : "Show parcel audio volume slider"
            }
            data-testid="parcel-audio-expand-btn"
            style={{
              flex: "none",
              minWidth: "48px",
              minHeight: "48px",
              padding: "0 6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: expanded ? V.surf2 : "transparent",
              color: V.ink2,
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              cursor: "pointer",
            }}
          >
            <Icon name={expanded ? "chevron-up" : "chevron-down"} size={14} />
          </KInteractive>
        </div>
      </div>

      {expanded ? (
        <div
          data-testid="parcel-audio-volume-row"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            paddingTop: "4px",
            borderTop: "1px solid " + V.outv,
          }}
        >
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={effectiveVolume}
            onChange={(e) => updateVolume(Number(e.target.value))}
            aria-label="Parcel audio volume"
            aria-valuetext={
              effectiveVolume === 0 ? "Muted" : `${effectiveVolume}%`
            }
            data-testid="parcel-audio-volume-slider"
            style={{
              flex: 1,
              accentColor: V.pri,
              cursor: "pointer",
              margin: 0,
            }}
          />

          <span
            data-testid="parcel-audio-volume-label"
            style={{
              minWidth: "34px",
              textAlign: "right",
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              color: V.ink2,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {effectiveVolume === 0 ? "MUTE" : `${effectiveVolume}%`}
          </span>
        </div>
      ) : null}
    </div>
  );
}
