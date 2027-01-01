import { useTheme } from "../context/ThemeContext.jsx";
import { useTelemetryTick } from "../hooks/useTelemetryTick.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { CHAMFER_MODES, chamferClipPath } from "../theme/look.js";

const CHEVRON_INDICES = [0, 1, 2, 3, 4, 5, 6];
const CHEVRON_CLIP = chamferClipPath(
  "4px",
  CHAMFER_MODES.SYMMETRIC_FOUR_CORNER
);

export default function StargateChevronStrip({
  tick: tickProp,
  compact = false,
  statusText,
}) {
  const { V, t, ink } = useTheme();
  const liveTick = useTelemetryTick();
  const reducedMotion = usePrefersReducedMotion();
  const tick = typeof tickProp === "number" ? tickProp : liveTick;

  // Cycles chevrons 5 -> 6 -> 7 so both locked and active states are always
  // distinct on every tick, and freezes on full 7-chevron lock under reduced motion.
  const activeIndex = reducedMotion ? 6 : 4 + (tick % 3);
  const engagedCount = activeIndex + 1;
  const label =
    statusText ||
    (engagedCount === 7 ? "GATE LOCKED" : `CHV ${engagedCount} ENGAGED`);

  const transition = reducedMotion
    ? "none"
    : "background-color 180ms ease, border-color 180ms ease, color 180ms ease";

  return (
    <div
      role="group"
      aria-label={`7-Chevron Telemetry: ${engagedCount} of 7 engaged`}
      data-testid={
        compact ? "stargate-chevron-strip-compact" : "stargate-chevron-strip"
      }
      data-reduced-motion={reducedMotion ? "true" : "false"}
      style={{
        display: "flex",
        alignItems: "center",
        gap: compact ? "3px" : "4px",
        minWidth: 0,
        flex: compact ? "none" : 1,
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          gap: compact ? "2px" : "4px",
          flex: compact ? "none" : 1,
          minWidth: compact ? "112px" : 0,
        }}
      >
        {CHEVRON_INDICES.map((i) => {
          const chevronState =
            i < activeIndex
              ? "locked"
              : i === activeIndex
                ? "active"
                : "standby";
          const bg =
            chevronState === "active"
              ? V.pri
              : chevronState === "locked"
                ? V.sec
                : V.surf2;
          const color =
            chevronState === "active"
              ? ink(V.pri, [V.onpri, V.bg, V.ink])
              : chevronState === "locked"
                ? ink(V.sec, [V.onsec, V.bg, V.ink])
                : ink(V.surf2, [V.ink, V.ink2, V.bg]);
          const borderColor =
            chevronState === "active"
              ? V.pri
              : chevronState === "locked"
                ? V.sec
                : V.outv;

          return (
            <span
              key={i}
              data-chevron-index={String(i + 1)}
              data-chevron-state={chevronState}
              aria-label={`Chevron ${i + 1} ${chevronState}`}
              title={`Chevron ${i + 1}: ${chevronState.toUpperCase()}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                height: compact ? "18px" : "22px",
                minWidth: compact ? "14px" : "24px",
                padding: compact ? "0 2px" : "0 4px",
                background: bg,
                color,
                border: "1px solid " + borderColor,
                borderRadius: "0px",
                clipPath: CHEVRON_CLIP,
                transition,
                ...createTypographyStyle({
                  weight: "700",
                  size: compact ? "9px" : "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: compact ? ".02em" : ".08em",
                userSelect: "none",
                whiteSpace: "nowrap",
              }}
            >
              {compact ? `C${i + 1}` : `0${i + 1}`}
            </span>
          );
        })}
      </div>
      {!compact && (
        <span
          data-testid="stargate-chevron-status"
          style={{
            flex: "none",
            padding: "0 6px",
            height: "22px",
            display: "inline-flex",
            alignItems: "center",
            background: V.surf2,
            color: ink(V.surf2, [V.ink, V.bg]),
            border: "1px solid " + V.outv,
            borderRadius: "0px",
            clipPath: CHEVRON_CLIP,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".1em",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
