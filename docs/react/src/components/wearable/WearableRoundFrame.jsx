import { useContext, useRef } from "react";
import wearableErgonomics from "../../../../wearable-ergonomics.v1.json";
import {
  ThemeContext,
  ThemeTokensContext,
} from "../../context/ThemeContext.jsx";

const FALLBACK_V = {
  bg: "var(--ktheme-bg)",
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
  outv: "var(--ktheme-outv)",
  pri: "var(--ktheme-pri)",
};

/**
 * Computes percentage-based round-screen safe insets (in px/dp) from
 * docs/wearable-ergonomics.v1.json so curved watch edges never clip controls.
 */
export function computeRoundSafeInsets(
  viewportDp = wearableErgonomics.roundSafeInsets.referenceViewportDp
) {
  const cfg = wearableErgonomics.roundSafeInsets;
  return {
    horizontalPx: Number(
      ((viewportDp * cfg.horizontalInsetPercent) / 100).toFixed(2)
    ),
    topPx: Number(((viewportDp * cfg.topInsetPercent) / 100).toFixed(2)),
    bottomPx: Number(((viewportDp * cfg.bottomInsetPercent) / 100).toFixed(2)),
    horizontalPercent: cfg.horizontalInsetPercent,
    topPercent: cfg.topInsetPercent,
    bottomPercent: cfg.bottomInsetPercent,
  };
}

/**
 * Round smartwatch reference viewport enforcing percentage-based safe insets
 * and swipe-to-dismiss navigation without a redundant bottom Back button.
 */
export default function WearableRoundFrame({
  viewportDp = wearableErgonomics.roundSafeInsets.referenceViewportDp,
  timeText = "10:42",
  ariaLabel = "Linkpoint wearable companion preview",
  onSwipeDismiss,
  children,
  style,
  testId = "wearable-round-frame",
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}) };
  const t = ctx?.t || { font: "var(--ktheme-font, system-ui, sans-serif)" };
  const insets = computeRoundSafeInsets(viewportDp);
  const pointerStartX = useRef(null);

  const handlePointerDown = (e) => {
    if (onSwipeDismiss && typeof e.clientX === "number") {
      pointerStartX.current = e.clientX;
    }
  };

  const handlePointerUp = (e) => {
    if (
      onSwipeDismiss &&
      pointerStartX.current !== null &&
      typeof e.clientX === "number"
    ) {
      const deltaX = e.clientX - pointerStartX.current;
      pointerStartX.current = null;
      if (deltaX >= viewportDp * 0.25) {
        onSwipeDismiss();
      }
    }
  };

  const handleKeyDown = (e) => {
    if (onSwipeDismiss && e.key === "Escape") {
      e.preventDefault();
      onSwipeDismiss();
    }
  };

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      data-testid={testId}
      data-viewport-dp={String(viewportDp)}
      data-inset-mode={wearableErgonomics.roundSafeInsets.mode}
      data-navigation-mode={wearableErgonomics.navigation.backGesture}
      data-redundant-back-allowed={String(
        wearableErgonomics.navigation.allowRedundantBackButton
      )}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onKeyDown={handleKeyDown}
      style={{
        position: "relative",
        width: `${viewportDp}px`,
        height: `${viewportDp}px`,
        borderRadius: "50%",
        overflow: "hidden",
        background: V.bg,
        color: V.ink,
        border: `2px solid ${V.outv}`,
        boxSizing: "border-box",
        fontFamily: t.font,
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {timeText ? (
        <div
          data-testid={`${testId}-time`}
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "4px",
            left: 0,
            right: 0,
            textAlign: "center",
            fontSize: "var(--ktheme-font-size-micro, 10px)",
            fontWeight: 700,
            lineHeight: 1.2,
            color: V.ink2,
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          {timeText}
        </div>
      ) : null}
      <div
        data-testid={`${testId}-content`}
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          scrollbarWidth: "none",
          boxSizing: "border-box",
          paddingTop: `${insets.topPercent}%`,
          paddingBottom: `${insets.bottomPercent}%`,
          paddingLeft: `${insets.horizontalPercent}%`,
          paddingRight: `${insets.horizontalPercent}%`,
          display: "flex",
          flexDirection: "column",
          gap: `${wearableErgonomics.roundSafeInsets.itemGapDp}px`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
