import { useContext, useEffect, useId, useRef } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import SurfacePanel from "./SurfacePanel.jsx";
import ActionButton from "./ActionButton.jsx";
import Icon from "./Icon.jsx";

const FALLBACK_V = {
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  bg: "var(--ktheme-bg)",
  outv: "var(--ktheme-outv)",
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  err: "var(--ktheme-err)",
  warn: "var(--ktheme-warn)",
  rs: "var(--ktheme-rs)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
};

export default function TeleportRecoverySheet({ style }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = ctx?.V || FALLBACK_V;
  const t = ctx?.t || {
    font: "var(--ktheme-font, system-ui, sans-serif)",
    dfont: "var(--ktheme-font, system-ui, sans-serif)",
  };
  const error = state?.teleportError;
  const errorId = error?.id;
  const titleId = useId();
  const descId = useId();
  const retryBtnRef = useRef(null);

  useEffect(() => {
    if (!errorId) return;
    if (
      retryBtnRef.current &&
      typeof retryBtnRef.current.focus === "function"
    ) {
      retryBtnRef.current.focus();
    }
  }, [errorId]);

  useEffect(() => {
    if (!error) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        actions?.dismissTeleportError?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [error, actions]);

  if (!error) return null;

  const isTimeout = error.code === "TRANSFER_TIMEOUT";
  const isFull = error.code === "REGION_FULL";
  const accentColor = isFull || isTimeout ? V.warn || V.err : V.err;
  const iconName = isTimeout ? "wifi-off" : isFull ? "users" : "alert-triangle";
  const homeName = state?.homeRegion?.name || "Da Boom";

  return (
    <SurfacePanel
      accent={accentColor}
      role="alertdialog"
      aria-modal="false"
      aria-live="assertive"
      aria-labelledby={titleId}
      aria-describedby={descId}
      data-testid="teleport-recovery-sheet"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        borderColor: accentColor,
        background: V.surf,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "10px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
            minWidth: 0,
            flex: 1,
          }}
        >
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: V.rs,
              background: V.surf2,
              border: "1px solid " + accentColor,
              color: accentColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <Icon name={iconName} size={18} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".16em",
                color: accentColor,
              }}
            >
              [NAV-ERR] {error.code}
              {error.attempt > 1 ? ` · ATTEMPT #${error.attempt}` : ""}
            </div>
            <div
              id={titleId}
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-base, 15px)",
                  lineHeight: "1.25",
                  family: t.dfont,
                }),
                color: V.ink,
                marginTop: "3px",
              }}
            >
              {error.title}
            </div>
            <div
              id={descId}
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.45",
                  family: t.font,
                }),
                color: V.ink2,
                marginTop: "4px",
              }}
            >
              {error.reason}
            </div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.3",
                  family: t.mfont || t.font,
                }),
                color: V.ink2,
                marginTop: "6px",
                padding: "4px 8px",
                borderRadius: V.rs,
                border: "1px dashed " + V.outv,
                background: V.surf2,
                display: "inline-block",
              }}
            >
              TARGET: {error.region} {error.coords || ""}
            </div>
          </div>
        </div>

        <ActionButton
          compact
          onClick={() => actions?.dismissTeleportError?.()}
          aria-label="Dismiss teleport error"
          style={{
            minWidth: "36px",
            minHeight: "36px",
            padding: "6px",
            color: V.ink2,
          }}
        >
          <Icon name="x" size={14} />
        </ActionButton>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          borderTop: "1px solid " + V.outv,
          paddingTop: "10px",
        }}
      >
        <ActionButton
          ref={retryBtnRef}
          primary
          onClick={() => actions?.retryTeleport?.()}
          aria-label={`Retry transfer to ${error.region}`}
        >
          <Icon name="refresh-cw" size={13} />
          <span>RETRY TRANSFER</span>
        </ActionButton>

        <ActionButton
          onClick={() => actions?.teleportHome?.()}
          aria-label={`Teleport home to ${homeName}`}
        >
          <Icon name="home" size={13} />
          <span>TELEPORT HOME</span>
        </ActionButton>
      </div>
    </SurfacePanel>
  );
}
