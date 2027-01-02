import { useTheme } from "../context/ThemeContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { CHAMFER_MODES, chamferClipPath } from "../theme/look.js";
import {
  STARGATE_HEADER_CHEVRON_MODE,
  STARGATE_TELEMETRY,
  formatTrapezoidChevronClipPath,
  resolveStargateChevronPreferredGapPx,
  resolveStargateChevronSector,
  resolveStargateChevronStates,
  resolveStargateChevronTipPx,
} from "../../../shared/stargateTelemetry.js";

const READOUT_CHAMFER_CLIP = chamferClipPath(
  "4px",
  CHAMFER_MODES.SYMMETRIC_FOUR_CORNER
);

export default function StargateChevronStrip({
  screen,
  sector,
  compact = false,
  mode,
  stripWidth,
  stripHeight,
  showReadout,
  readoutMaxWidth = null,
  statusText,
}) {
  const { V, t, ink } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  const telemetry = STARGATE_TELEMETRY;
  const activeSector = resolveStargateChevronSector(sector ?? screen);
  const count = telemetry.chevronCount;
  const resolvedMode =
    mode ||
    (compact
      ? STARGATE_HEADER_CHEVRON_MODE.COMPACT_INLINE
      : STARGATE_HEADER_CHEVRON_MODE.FULL_ROW);
  const resolvedShowReadout =
    typeof showReadout === "boolean" ? showReadout : !compact;

  const resolvedWidth =
    typeof stripWidth === "number" && stripWidth > 0
      ? stripWidth
      : compact
        ? telemetry.desktopMenuStripWideWidthDp
        : telemetry.headerFullStripMaxWidthDp;
  const resolvedHeight =
    typeof stripHeight === "number" && stripHeight > 0
      ? stripHeight
      : resolvedMode === STARGATE_HEADER_CHEVRON_MODE.COMPACT_HAIRLINE
        ? telemetry.headerCompactHairlineStripHeightDp
        : compact
          ? telemetry.headerCompactInlineStripHeightDp
          : telemetry.headerFullStripHeightDp;

  const gapPx = resolveStargateChevronPreferredGapPx(resolvedWidth, telemetry);
  const segmentWidthPx = Math.max(
    0,
    (resolvedWidth - gapPx * (count - 1)) / count
  );
  const tipPx = resolveStargateChevronTipPx(
    segmentWidthPx,
    resolvedHeight,
    telemetry.chevronMaxTipDp,
    telemetry
  );
  const trapezoidClipPath = formatTrapezoidChevronClipPath(tipPx);
  const chevrons = resolveStargateChevronStates(activeSector, count);

  const defaultReadout =
    resolvedMode === STARGATE_HEADER_CHEVRON_MODE.COMPACT_INLINE && !compact
      ? `CHV-0${activeSector.chevronNumber}`
      : `CHV-0${activeSector.chevronNumber} · ${activeSector.label}`;
  const label = statusText || defaultReadout;

  const transition = reducedMotion
    ? "none"
    : "background-color 180ms ease, opacity 180ms ease";

  const isInlineCompact =
    compact || resolvedMode === STARGATE_HEADER_CHEVRON_MODE.COMPACT_INLINE;

  return (
    <div
      role="group"
      aria-label={`Chevron ${activeSector.chevronNumber} of ${count} locked: ${activeSector.label}`}
      data-testid={
        compact ? "stargate-chevron-strip-compact" : "stargate-chevron-strip"
      }
      data-active-chevron={String(activeSector.chevronNumber)}
      data-active-sector={activeSector.label}
      data-chevron-mode={resolvedMode}
      data-strip-width={String(resolvedWidth)}
      data-strip-height={String(resolvedHeight)}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: isInlineCompact ? "flex-start" : "space-between",
        gap: isInlineCompact ? "6px" : "8px",
        minWidth: 0,
        width: isInlineCompact ? "auto" : "100%",
        flex: isInlineCompact ? "none" : "none",
      }}
    >
      <div
        data-testid="stargate-chevron-segments"
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
          gap: `${Number(gapPx.toFixed(2))}px`,
          width: `${resolvedWidth}px`,
          maxWidth: "100%",
          minWidth: 0,
          flex: isInlineCompact ? "none" : "0 1 auto",
        }}
      >
        {chevrons.map((chv) => {
          const bg =
            chv.state === "active"
              ? V.pri
              : chv.state === "engaged"
                ? V.sec
                : V.surf2;
          const highlightColor =
            chv.state === "active"
              ? ink(V.pri, [V.onpri, V.bg, V.ink])
              : chv.state === "engaged"
                ? ink(V.sec, [V.onsec, V.bg, V.ink])
                : "transparent";

          return (
            <span
              key={chv.index}
              data-chevron-index={String(chv.number)}
              data-chevron-state={chv.state}
              data-chevron-engagement={chv.engagement.toFixed(2)}
              aria-label={`Chevron ${chv.number} ${chv.state}`}
              title={`Chevron ${chv.number}: ${chv.state.toUpperCase()}`}
              style={{
                position: "relative",
                display: "block",
                height: `${resolvedHeight}px`,
                minWidth: 0,
                background: bg,
                borderRadius: "0px",
                clipPath: trapezoidClipPath,
                transition,
                overflow: "hidden",
                userSelect: "none",
              }}
            >
              {chv.engagement > 0 ? (
                <span
                  aria-hidden="true"
                  style={{
                    display: "block",
                    height: "28%",
                    width: `${Math.round(chv.engagement * 100)}%`,
                    margin: "0 auto",
                    background: highlightColor,
                    opacity: Number((0.35 * chv.engagement).toFixed(2)),
                    borderRadius: "0px",
                    transition,
                  }}
                />
              ) : null}
            </span>
          );
        })}
      </div>
      {resolvedShowReadout && (
        <span
          data-testid="stargate-chevron-status"
          style={{
            flex: "0 1 auto",
            minWidth: 0,
            maxWidth:
              typeof readoutMaxWidth === "number" && readoutMaxWidth > 0
                ? `${readoutMaxWidth}px`
                : undefined,
            padding:
              resolvedMode === STARGATE_HEADER_CHEVRON_MODE.COMPACT_HAIRLINE
                ? "0 5px"
                : "0 6px",
            height:
              resolvedMode === STARGATE_HEADER_CHEVRON_MODE.COMPACT_HAIRLINE
                ? "16px"
                : "20px",
            display: "inline-flex",
            alignItems: "center",
            background: V.surf2,
            color: ink(V.surf2, [V.ink, V.bg]),
            border: "1px solid " + V.outv,
            borderRadius: "0px",
            clipPath: READOUT_CHAMFER_CLIP,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".08em",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
