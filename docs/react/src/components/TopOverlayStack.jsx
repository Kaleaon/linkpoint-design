import { useEffect, useState } from "react";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import Icon from "./Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export const TOP_OVERLAY_SPEC = {
  archetypeId: "top-overlay-notifications",
  maxWidthPx: 460,
  horizontalInsetPx: 16,
  minTouchTargetPx: 48,
  autoDismissMs: 6000,
};

export const TOP_OVERLAY_SAMPLE_RESTART = {
  id: "restart-1",
  regionName: "Caledon Oxbridge",
  remainingSeconds: 272,
  message:
    "This region will restart for rolling maintenance. Teleport to a safe region before the timer reaches zero.",
};

export const TOP_OVERLAY_SAMPLE_TOASTS = [
  {
    id: "toast-dm-1",
    kind: "direct-im",
    channelLabel: "Direct IM",
    icon: "message-square",
    title: "Ada Resident",
    body: "See you at the landing pad in two minutes!",
    messageCount: 1,
    supportsQuickReply: true,
  },
  {
    id: "toast-group-1",
    kind: "group-im",
    channelLabel: "Group",
    icon: "users",
    title: "Builders Guild",
    body: "Sandbox parcel permissions have been refreshed for tonight.",
    messageCount: 3,
    supportsQuickReply: true,
  },
  {
    id: "toast-alert-1",
    kind: "simulator-alert",
    channelLabel: "Simulator Alert",
    icon: "bell",
    title: "Parcel Media Updated",
    body: "Audio stream switched to Ambient Harbor Radio.",
    messageCount: 1,
    supportsQuickReply: false,
  },
];

export function formatCountdownMmSs(remainingSeconds) {
  const clamped = Math.max(0, Math.floor(remainingSeconds ?? 0));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// Unified error-accented capsule countdown badge shared across sticky top
// restart banners, blocking evacuation modals, and Notification Center cards.
// Intentionally omits assertive live-region announcements so 1-second ticks
// never interrupt VoiceOver or TalkBack speech.
export function RegionRestartCountdownBadge({
  remainingSeconds,
  unknownLabel = "Restarting soon",
}) {
  const { V, t } = useThemeTokens();
  const hasCountdown =
    typeof remainingSeconds === "number" && Number.isFinite(remainingSeconds);
  const formatted = hasCountdown
    ? formatCountdownMmSs(remainingSeconds)
    : unknownLabel;

  return (
    <span
      data-testid="region-restart-countdown-badge"
      aria-label={
        hasCountdown
          ? `${formatted} remaining before region restart`
          : unknownLabel
      }
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "4px 10px",
        borderRadius: "9999px",
        background: `color-mix(in srgb, ${V.err} 14%, transparent)`,
        border: `1px solid ${V.err}`,
        color: V.err,
        ...createTypographyStyle({
          weight: "700",
          size: "var(--ktheme-font-size-small, 12px)",
          lineHeight: "1.2",
          family: t.font,
        }),
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      <Icon name="clock" size={14} color={V.err} />
      <span>{formatted}</span>
    </span>
  );
}

// Interactive reference component for the `top-overlay-notifications` archetype.
// Renders a non-layout-shifting top-center stack (460px max width, 16px
// horizontal inset) with a sticky region-restart countdown banner above a
// unified toast stack containing collapsed-first quick-reply cards and alerts.
export default function TopOverlayStack({
  inline = false,
  restartBanner = TOP_OVERLAY_SAMPLE_RESTART,
  initialToasts = TOP_OVERLAY_SAMPLE_TOASTS,
  onTeleportHome,
  onStay,
  onDismissRestart,
  onOpenConversation,
  onSendQuickReply,
  onDismissToast,
}) {
  const { V, t } = useThemeTokens();
  const [showRestart, setShowRestart] = useState(Boolean(restartBanner));
  const [toasts, setToasts] = useState(initialToasts);
  const [expandedIds, setExpandedIds] = useState({});
  const [drafts, setDrafts] = useState({});
  const [errors, setErrors] = useState({});
  const [focusedIds, setFocusedIds] = useState({});

  useEffect(() => {
    setShowRestart(Boolean(restartBanner));
  }, [restartBanner]);

  const isAutoDismissPaused = (toastId) =>
    Boolean(
      expandedIds[toastId] ||
        focusedIds[toastId] ||
        (drafts[toastId] || "").trim().length > 0
    );

  const handleToggleReply = (toastId) => {
    setExpandedIds((prev) => ({ ...prev, [toastId]: !prev[toastId] }));
    setErrors((prev) => ({ ...prev, [toastId]: null }));
  };

  const handleDismissToast = (toast) => {
    setToasts((prev) => prev.filter((item) => item.id !== toast.id));
    onDismissToast?.(toast);
  };

  const handleSendReply = (toast) => {
    const trimmed = (drafts[toast.id] || "").trim();
    if (!trimmed) return;
    const ok = onSendQuickReply
      ? onSendQuickReply(toast, trimmed) !== false
      : true;
    if (ok) {
      setDrafts((prev) => ({ ...prev, [toast.id]: "" }));
      setErrors((prev) => ({ ...prev, [toast.id]: null }));
      setExpandedIds((prev) => ({ ...prev, [toast.id]: false }));
      setToasts((prev) => prev.filter((item) => item.id !== toast.id));
    } else {
      setErrors((prev) => ({
        ...prev,
        [toast.id]:
          "Could not send reply. Check your connection and try again.",
      }));
    }
  };

  const containerStyle = {
    position: inline ? "relative" : "absolute",
    top: inline ? undefined : "8px",
    left: inline ? undefined : "50%",
    transform: inline ? undefined : "translateX(-50%)",
    width: "100%",
    maxWidth: `${TOP_OVERLAY_SPEC.maxWidthPx}px`,
    padding: `8px ${TOP_OVERLAY_SPEC.horizontalInsetPx}px`,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    zIndex: V.z?.toast ?? "var(--ktheme-z-toast, 400)",
    pointerEvents: "none",
  };

  const surfaceBase = {
    width: "100%",
    boxSizing: "border-box",
    background: V.surf,
    color: V.ink,
    borderRadius: V.rp,
    border: `1px solid ${V.outv}`,
    boxShadow: "0 10px 24px rgba(0, 0, 0, 0.24)",
    pointerEvents: "auto",
  };

  const iconButtonStyle = {
    minWidth: `${TOP_OVERLAY_SPEC.minTouchTargetPx}px`,
    minHeight: `${TOP_OVERLAY_SPEC.minTouchTargetPx}px`,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background: "transparent",
    border: "none",
    borderRadius: V.rs,
    color: V.ink2,
    cursor: "pointer",
    padding: 0,
    flexShrink: 0,
  };

  return (
    <div
      data-testid="top-overlay-stack"
      data-archetype={TOP_OVERLAY_SPEC.archetypeId}
      style={containerStyle}
    >
      {showRestart && restartBanner && (
        <section
          data-testid="sticky-restart-banner"
          aria-label={`${restartBanner.regionName} is restarting`}
          style={{
            ...surfaceBase,
            background: V.surf2,
            border: `1.5px solid ${V.err}`,
            padding: "10px 12px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}
          >
            <span
              style={{ paddingTop: "2px", flexShrink: 0 }}
              aria-hidden="true"
            >
              <Icon name="alert-triangle" size={18} color={V.err} />
            </span>
            <div
              style={{
                flex: 1,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-body, 14px)",
                      lineHeight: "1.25",
                      family: t.font,
                    }),
                    color: V.ink,
                  }}
                >
                  {restartBanner.regionName}
                </span>
                <RegionRestartCountdownBadge
                  remainingSeconds={restartBanner.remainingSeconds}
                />
              </div>
              {restartBanner.message && (
                <p
                  style={{
                    margin: 0,
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.35",
                      family: t.font,
                    }),
                    color: V.ink2,
                  }}
                >
                  {restartBanner.message}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss region restart banner"
              onClick={() => {
                setShowRestart(false);
                onDismissRestart?.(restartBanner);
              }}
              style={iconButtonStyle}
            >
              <Icon name="x" size={16} color={V.ink2} />
            </button>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() => onTeleportHome?.(restartBanner)}
              style={{
                flex: "1 1 150px",
                minHeight: `${TOP_OVERLAY_SPEC.minTouchTargetPx}px`,
                padding: "0 14px",
                borderRadius: V.rs,
                border: "none",
                background: V.pri,
                color: V.onpri,
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 13px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
              }}
            >
              Teleport Home
            </button>
            <button
              type="button"
              onClick={() => {
                setShowRestart(false);
                onStay?.(restartBanner);
              }}
              style={{
                minWidth: `${TOP_OVERLAY_SPEC.minTouchTargetPx}px`,
                minHeight: `${TOP_OVERLAY_SPEC.minTouchTargetPx}px`,
                padding: "0 14px",
                borderRadius: V.rs,
                border: `1px solid ${V.outv}`,
                background: "transparent",
                color: V.ink,
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 13px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
              }}
            >
              Stay
            </button>
          </div>
        </section>
      )}

      {toasts.length > 0 && (
        <div
          data-testid="unified-toast-stack"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            width: "100%",
          }}
        >
          {toasts.map((toast) => {
            const expanded = Boolean(expandedIds[toast.id]);
            const draft = drafts[toast.id] || "";
            const sendError = errors[toast.id];
            const paused = isAutoDismissPaused(toast.id);

            return (
              <article
                key={toast.id}
                data-testid={`top-overlay-toast-${toast.id}`}
                data-auto-dismiss-paused={paused ? "true" : "false"}
                role="status"
                aria-live="polite"
                style={{
                  ...surfaceBase,
                  padding: "10px 8px 10px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                  }}
                >
                  <span
                    style={{ paddingTop: "2px", flexShrink: 0 }}
                    aria-hidden="true"
                  >
                    <Icon name={toast.icon || "bell"} size={18} color={V.pri} />
                  </span>
                  <button
                    type="button"
                    data-testid={`top-overlay-open-${toast.id}`}
                    onClick={() => {
                      if (toast.supportsQuickReply) {
                        onOpenConversation?.(toast);
                        handleDismissToast(toast);
                      } else {
                        handleDismissToast(toast);
                      }
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      textAlign: "left",
                      background: "transparent",
                      border: "none",
                      padding: "2px 0",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      gap: "2px",
                    }}
                  >
                    <span
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-body, 14px)",
                          lineHeight: "1.25",
                          family: t.font,
                        }),
                        color: V.ink,
                      }}
                    >
                      {toast.title}
                    </span>
                    <span
                      style={{
                        ...createTypographyStyle({
                          weight: "400",
                          size: "var(--ktheme-font-size-small, 12px)",
                          lineHeight: "1.35",
                          family: t.font,
                        }),
                        color: V.ink2,
                      }}
                    >
                      {toast.body}
                    </span>
                    {toast.messageCount > 1 && (
                      <span
                        style={{
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-small, 11px)",
                            lineHeight: "1.2",
                            family: t.font,
                          }),
                          color: V.pri,
                        }}
                      >
                        × {toast.messageCount}
                      </span>
                    )}
                  </button>

                  {toast.supportsQuickReply && (
                    <button
                      type="button"
                      data-testid={`top-overlay-reply-toggle-${toast.id}`}
                      aria-label={
                        expanded ? "Collapse quick reply" : "Quick reply"
                      }
                      aria-expanded={expanded}
                      onClick={() => handleToggleReply(toast.id)}
                      style={{ ...iconButtonStyle, color: V.pri }}
                    >
                      <Icon
                        name={expanded ? "chevron-up" : "corner-up-left"}
                        size={16}
                        color={V.pri}
                      />
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid={`top-overlay-dismiss-${toast.id}`}
                    aria-label="Dismiss notification"
                    onClick={() => handleDismissToast(toast)}
                    style={iconButtonStyle}
                  >
                    <Icon name="x" size={16} color={V.ink2} />
                  </button>
                </div>

                {toast.supportsQuickReply && expanded && (
                  <div
                    data-testid={`top-overlay-reply-row-${toast.id}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                      paddingRight: "6px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <input
                        type="text"
                        aria-label={`Reply to ${toast.title}`}
                        placeholder="Reply…"
                        value={draft}
                        onFocus={() =>
                          setFocusedIds((prev) => ({
                            ...prev,
                            [toast.id]: true,
                          }))
                        }
                        onBlur={() =>
                          setFocusedIds((prev) => ({
                            ...prev,
                            [toast.id]: false,
                          }))
                        }
                        onChange={(e) => {
                          const value = e.target.value;
                          setDrafts((prev) => ({ ...prev, [toast.id]: value }));
                          if (sendError) {
                            setErrors((prev) => ({
                              ...prev,
                              [toast.id]: null,
                            }));
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSendReply(toast);
                          }
                        }}
                        style={{
                          flex: 1,
                          minHeight: `${TOP_OVERLAY_SPEC.minTouchTargetPx}px`,
                          padding: "0 12px",
                          borderRadius: V.rs,
                          border: `1px solid ${V.outv}`,
                          background: V.surf2,
                          color: V.ink,
                          ...createTypographyStyle({
                            weight: "400",
                            size: "var(--ktheme-font-size-small, 13px)",
                            lineHeight: "1.2",
                            family: t.font,
                          }),
                        }}
                      />
                      <button
                        type="button"
                        disabled={draft.trim().length === 0}
                        onClick={() => handleSendReply(toast)}
                        style={{
                          minWidth: `${TOP_OVERLAY_SPEC.minTouchTargetPx}px`,
                          minHeight: `${TOP_OVERLAY_SPEC.minTouchTargetPx}px`,
                          padding: "0 14px",
                          borderRadius: V.rs,
                          border: "none",
                          background: draft.trim().length > 0 ? V.pri : V.outv,
                          color: draft.trim().length > 0 ? V.onpri : V.ink2,
                          cursor:
                            draft.trim().length > 0 ? "pointer" : "not-allowed",
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-small, 13px)",
                            lineHeight: "1.2",
                            family: t.font,
                          }),
                        }}
                      >
                        Send
                      </button>
                    </div>
                    {sendError && (
                      <div
                        role="status"
                        aria-live="polite"
                        style={{
                          color: V.err,
                          ...createTypographyStyle({
                            weight: "500",
                            size: "var(--ktheme-font-size-small, 12px)",
                            lineHeight: "1.3",
                            family: t.font,
                          }),
                        }}
                      >
                        {sendError}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
