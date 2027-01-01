import { useContext } from "react";
import iconRegistry from "../../../../icon-registry.v1.json";
import wearableErgonomics from "../../../../wearable-ergonomics.v1.json";
import {
  ThemeContext,
  ThemeTokensContext,
} from "../../context/ThemeContext.jsx";
import Icon from "../Icon.jsx";

const FALLBACK_V = {
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  ok: "var(--ktheme-ok)",
  onok: "var(--ktheme-onok)",
  warn: "var(--ktheme-warn)",
  onwarn: "var(--ktheme-onwarn)",
  err: "var(--ktheme-err)",
  onerr: "var(--ktheme-onerr)",
  outv: "var(--ktheme-outv)",
};

const WEARABLE_ICON_DEFAULTS = iconRegistry.defaults.wearable;

function clampWearableIconSize(size) {
  const min = WEARABLE_ICON_DEFAULTS.minOpticalSizeDp;
  const max = WEARABLE_ICON_DEFAULTS.maxOpticalSizeDp;
  return Math.min(max, Math.max(min, Number(size) || min));
}

function resolveToneColors(V, tone) {
  switch (tone) {
    case "primary":
      return { bg: V.pri, fg: V.onpri, secondaryFg: V.onpri };
    case "success":
      return { bg: V.ok, fg: V.onok, secondaryFg: V.onok };
    case "warning":
      return { bg: V.warn, fg: V.onwarn, secondaryFg: V.onwarn };
    case "danger":
      return { bg: V.err, fg: V.onerr, secondaryFg: V.onerr };
    default:
      return { bg: V.surf2, fg: V.ink, secondaryFg: V.ink2 };
  }
}

/**
 * Glanceable smartwatch action chip with a required leading monochrome icon
 * (16-20dp optical size) and >= 48dp touch target height.
 */
export default function WearableActionChip({
  icon,
  label,
  secondaryLabel,
  tone = "default",
  iconSize = wearableErgonomics.leadingIconChips.iconSizeDp,
  disabled = false,
  onClick,
  ariaLabel,
  testId,
  style,
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}) };
  const t = ctx?.t || { font: "var(--ktheme-font, system-ui, sans-serif)" };

  const resolvedIconSize = clampWearableIconSize(iconSize);
  const colors = resolveToneColors(V, tone);
  const minHeightDp = wearableErgonomics.roundSafeInsets.minTouchTargetDp;
  const gapDp = wearableErgonomics.leadingIconChips.iconLabelGapDp;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel || label}
      data-testid={testId}
      data-wearable-chip="true"
      data-leading-icon={icon || ""}
      data-icon-size-dp={String(resolvedIconSize)}
      style={{
        width: "100%",
        minHeight: `${minHeightDp}px`,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: `${gapDp}px`,
        padding: "8px 12px",
        borderRadius: "999px",
        border: `1px solid ${V.outv}`,
        background: colors.bg,
        color: colors.fg,
        fontFamily: t.font,
        textAlign: "left",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        ...style,
      }}
    >
      <span
        aria-hidden="true"
        data-testid={testId ? `${testId}-icon` : undefined}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          color: colors.fg,
        }}
      >
        <Icon
          name={icon}
          size={resolvedIconSize}
          strokeWidth={WEARABLE_ICON_DEFAULTS.monochromeStrokeWidth}
        />
      </span>
      <span
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          gap: "2px",
        }}
      >
        <span
          style={{
            fontSize: "var(--ktheme-font-size-small, 12px)",
            fontWeight: 600,
            lineHeight: 1.2,
            color: colors.fg,
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: wearableErgonomics.leadingIconChips.maxLabelLines,
            WebkitBoxOrient: "vertical",
          }}
        >
          {label}
        </span>
        {secondaryLabel ? (
          <span
            style={{
              fontSize: "var(--ktheme-font-size-micro, 10px)",
              fontWeight: 400,
              lineHeight: 1.2,
              color: colors.secondaryFg,
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "-webkit-box",
              WebkitLineClamp:
                wearableErgonomics.leadingIconChips.maxSecondaryLabelLines,
              WebkitBoxOrient: "vertical",
            }}
          >
            {secondaryLabel}
          </span>
        ) : null}
      </span>
    </button>
  );
}
