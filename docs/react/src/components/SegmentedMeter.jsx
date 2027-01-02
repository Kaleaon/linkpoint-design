import { useTheme } from "../context/ThemeContext.jsx";
import { isStargateChrome, STARGATE_CHAMFER_CLIPS } from "../theme/look.js";

const STARGATE_CHEVRON_COUNT = 7;

/**
 * SegmentedMeter — Authentic 24th-century LCARS / Cyberpunk / Stargate discrete tick bar meter.
 * Displays quantitative telemetry as chunky, discrete level indicator blocks (or 7 trapezoidal
 * chevrons under Stargate Command) with threshold color shifting (nominal -> cautionary -> critical alert).
 */
export default function SegmentedMeter({
  value = 0,
  max = 100,
  segments = 20,
  height = 10,
  gap = 2,
  activeColor,
  inactiveColor,
  warnThreshold = 0.7,
  dangerThreshold = 0.9,
  label = "Level meter",
  showReadout = false,
  readoutFormat,
  systemCode,
  style,
}) {
  const { V, t, LK, layoutId } = useTheme();
  const isStargate = isStargateChrome(layoutId, LK, V);

  const safeVal = Math.max(0, Number(value) || 0);
  const safeMax = Math.max(1, Number(max) || 100);
  const ratio = Math.min(1, safeVal / safeMax);
  const percent = Math.round(ratio * 100);

  const effectiveSegments = isStargate ? STARGATE_CHEVRON_COUNT : segments;
  const effectiveHeight = isStargate
    ? Math.max(Number(height) || 12, 12)
    : height;
  const effectiveGap = isStargate ? Math.max(Number(gap) || 3, 3) : gap;

  // Discrete active block count
  const activeCount = Math.round(ratio * effectiveSegments);

  const blockBg = inactiveColor || V.surf2 || "rgba(255,255,255,0.08)";
  const isPill =
    !isStargate &&
    (LK?.card === "gloss" ||
      LK?.card === "frosted" ||
      LK?.card === "soft" ||
      V.rs === "999px");
  const blockRadius = isStargate
    ? "0px"
    : isPill
      ? "999px"
      : LK?.card === "cap" || LK?.card === "flat" || LK?.card === "chamfer"
        ? "0px"
        : LK?.card === "bevel"
          ? "2px"
          : "1px";

  const defaultReadout = `${safeVal.toLocaleString()} / ${safeMax.toLocaleString()} (${percent}%)`;
  const readoutText = readoutFormat
    ? readoutFormat(safeVal, safeMax, percent)
    : defaultReadout;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "4px",
        width: "100%",
        ...style,
      }}
    >
      {(showReadout || systemCode) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
          }}
        >
          {systemCode && (
            <span
              style={{
                font: `var(--ktheme-font-weight-bold, 700) var(--ktheme-font-size-small, 9px)/1 var(--ktheme-display-font, ${
                  t?.dfont || t?.font || '"JetBrains Mono", monospace'
                })`,
                fontFamily: `var(--ktheme-display-font, ${
                  t?.dfont || t?.font || '"JetBrains Mono", monospace'
                })`,
                fontSize: "var(--ktheme-font-size-small, 9px)",
                fontWeight: "var(--ktheme-font-weight-bold, 700)",
                lineHeight: "1",
                letterSpacing: ".16em",
                color: V.sec2 || V.pri,
                textTransform: "uppercase",
              }}
            >
              {systemCode}
            </span>
          )}
          {showReadout && (
            <span
              style={{
                font: `var(--ktheme-font-weight-medium, 600) var(--ktheme-font-size-small, 12px)/1 var(--ktheme-mono-font, ${
                  t?.mfont || '"JetBrains Mono", monospace'
                })`,
                fontFamily: `var(--ktheme-mono-font, ${
                  t?.mfont || '"JetBrains Mono", monospace'
                })`,
                fontSize: "var(--ktheme-font-size-small, 12px)",
                fontWeight: "var(--ktheme-font-weight-medium, 600)",
                lineHeight: "1",
                color: V.ink,
                marginLeft: "auto",
              }}
            >
              {readoutText}
            </span>
          )}
        </div>
      )}

      {/* Discrete Segmented Tick Blocks (or 7 Stargate trapezoidal chevrons) */}
      <div
        role="meter"
        aria-valuenow={safeVal}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label}
        data-stargate-chevrons={isStargate ? "true" : undefined}
        style={{
          display: "flex",
          alignItems: "stretch",
          gap: `${effectiveGap}px`,
          width: "100%",
          height: `${effectiveHeight}px`,
          background: "transparent",
        }}
      >
        {Array.from({ length: effectiveSegments }).map((_, i) => {
          const isActive = i < activeCount;
          // Per-tick color shift for critical alert threshold when near max
          let tickColor = blockBg;
          if (isActive) {
            const tickRatio = (i + 1) / effectiveSegments;
            if (tickRatio >= dangerThreshold) {
              tickColor = V.err || "#ef4444";
            } else if (tickRatio >= warnThreshold) {
              tickColor = V.sec2 || V.warn || "#f59e0b";
            } else {
              tickColor = activeColor || V.pri;
            }
          }

          return (
            <div
              key={i}
              data-chevron-segment={isStargate ? String(i + 1) : undefined}
              data-chevron-active={
                isStargate ? (isActive ? "true" : "false") : undefined
              }
              style={{
                flex: 1,
                minWidth: isStargate ? "6px" : "2px",
                height: "100%",
                background: tickColor,
                borderRadius: blockRadius,
                ...(isStargate
                  ? {
                      clipPath: STARGATE_CHAMFER_CLIPS.trapezoidChevron,
                      border: `1px solid ${
                        isActive
                          ? tickColor
                          : V.outv || "rgba(255,255,255,0.18)"
                      }`,
                      boxSizing: "border-box",
                    }
                  : null),
                opacity: isActive ? 1 : 0.45,
                transition: "background-color 0.15s ease, opacity 0.15s ease",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
