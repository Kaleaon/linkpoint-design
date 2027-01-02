import { STARGATE_PERIMETER_ANGLES } from "../theme/layouts.js";
import {
  STARGATE_CHAMFER_CLIPS,
  resolveHighContrastHairlineWidth,
} from "../theme/look.js";

/**
 * Shared 7-chevron Stargate radial reticle SVG group (`<g>`) for `RadialPieMenu`.
 * Renders a dual-ring outer perimeter, 7 evenly spaced halo-backed chevron ticks
 * starting at 12 o'clock (`-90°`), and an inward-pointing active-slice lock chevron
 * matching Android `drawStargateRadialPieChrome` in `StargateHudPrimitives.kt`.
 */
export default function StargateRadialReticle({
  center,
  radius,
  chevronColors,
  activeSliceMidAngleDeg = null,
  baseStrokeWidth = 1.5,
  highContrast = false,
  reducedMotion = false,
}) {
  if (!Number.isFinite(radius) || radius <= 0 || !chevronColors) {
    return null;
  }

  const {
    primaryChevron,
    secondaryChevron,
    chevronHalo,
    lockAccent,
    lockHalo,
  } = chevronColors;

  const perimeterHaloStroke = resolveHighContrastHairlineWidth(
    highContrast,
    baseStrokeWidth * 3.0
  );
  const perimeterRimStroke = resolveHighContrastHairlineWidth(
    highContrast,
    baseStrokeWidth * 1.25
  );

  const tickInner = Math.max(4, radius - 4);
  const tickOuter = radius + 4;
  const primaryTickStroke = resolveHighContrastHairlineWidth(highContrast, 2.5);
  const secondaryTickStroke = resolveHighContrastHairlineWidth(
    highContrast,
    1.75
  );
  const tickHaloPad = 2;

  const transitionStyle = reducedMotion
    ? "none"
    : "stroke 140ms ease, opacity 140ms ease";

  let lockGeometry = null;
  if (Number.isFinite(activeSliceMidAngleDeg)) {
    const angleRad = (activeSliceMidAngleDeg * Math.PI) / 180;
    const radialX = Math.cos(angleRad);
    const radialY = Math.sin(angleRad);
    const tangentX = -radialY;
    const tangentY = radialX;

    const apexRadius = Math.max(4, radius - 2);
    const wingRadius = radius + 5.5;
    const wingHalfSpan = 6;

    const apexX = center + radialX * apexRadius;
    const apexY = center + radialY * apexRadius;
    const wingBaseX = center + radialX * wingRadius;
    const wingBaseY = center + radialY * wingRadius;

    const leftX = wingBaseX - tangentX * wingHalfSpan;
    const leftY = wingBaseY - tangentY * wingHalfSpan;
    const rightX = wingBaseX + tangentX * wingHalfSpan;
    const rightY = wingBaseY + tangentY * wingHalfSpan;

    const lockStroke = resolveHighContrastHairlineWidth(highContrast, 2.5);
    const lockHaloStroke = lockStroke + 2.25;

    lockGeometry = {
      d: `M ${leftX.toFixed(2)} ${leftY.toFixed(2)} L ${apexX.toFixed(
        2
      )} ${apexY.toFixed(2)} L ${rightX.toFixed(2)} ${rightY.toFixed(2)}`,
      lockStroke,
      lockHaloStroke,
    };
  }

  const size = center * 2;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      data-testid="radial-stargate-reticle"
      data-high-contrast={highContrast ? "true" : "false"}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      data-primary-chevron-color={primaryChevron}
      data-secondary-chevron-color={secondaryChevron}
      data-chevron-halo-color={chevronHalo}
      data-lock-accent-color={lockAccent}
      data-lock-halo-color={lockHalo}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        overflow: "visible",
      }}
    >
      {/* Dual-ring outer gate-ring perimeter */}
      <circle
        data-stargate-ring="halo"
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={chevronHalo}
        strokeWidth={perimeterHaloStroke}
      />
      <circle
        data-stargate-ring="rim"
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={secondaryChevron}
        strokeWidth={perimeterRimStroke}
      />

      {/* 7 evenly spaced halo-backed peripheral chevron ticks starting at -90 deg */}
      {STARGATE_PERIMETER_ANGLES.map((angleDeg, idx) => {
        const angleRad = (angleDeg * Math.PI) / 180;
        const cosA = Math.cos(angleRad);
        const sinA = Math.sin(angleRad);
        const x1 = center + cosA * tickInner;
        const y1 = center + sinA * tickInner;
        const x2 = center + cosA * tickOuter;
        const y2 = center + sinA * tickOuter;
        const strokeWidth = idx === 0 ? primaryTickStroke : secondaryTickStroke;
        const strokeColor = idx === 0 ? primaryChevron : secondaryChevron;

        return (
          <g key={idx} data-stargate-chevron-tick={String(idx + 1)}>
            <line
              data-stargate-chevron-halo={String(idx + 1)}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={chevronHalo}
              strokeWidth={strokeWidth + tickHaloPad}
              strokeLinecap="round"
            />
            <line
              data-stargate-chevron={String(idx + 1)}
              data-chevron-angle={String(angleDeg)}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              style={{ transition: transitionStyle }}
            />
          </g>
        );
      })}

      {/* Inward-pointing halo-backed chevron lock accent on hovered/focused slice */}
      {lockGeometry && (
        <g
          data-testid="radial-stargate-lock-chevron"
          data-lock-angle={String(activeSliceMidAngleDeg)}
          style={{ transition: transitionStyle }}
        >
          <path
            data-stargate-lock="halo"
            d={lockGeometry.d}
            fill="none"
            stroke={lockHalo}
            strokeWidth={lockGeometry.lockHaloStroke}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            data-stargate-lock="accent"
            d={lockGeometry.d}
            fill="none"
            stroke={lockAccent}
            strokeWidth={lockGeometry.lockStroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transition: transitionStyle }}
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Shared 7-chevron Stargate perimeter ring for `RadarScope`, consuming the
 * canonical `STARGATE_PERIMETER_ANGLES` from `docs/shared/layouts.js`.
 */
export function StargateRadarChevronRing({
  ringRadius,
  primaryColor,
  secondaryColor,
  borderColor,
  reducedMotion = false,
}) {
  return (
    <div
      aria-hidden="true"
      data-testid="radar-stargate-chevrons"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
    >
      {STARGATE_PERIMETER_ANGLES.map((angleDeg, idx) => {
        const rad = (angleDeg * Math.PI) / 180;
        const cx = ringRadius * Math.cos(rad);
        const cy = ringRadius * Math.sin(rad);
        return (
          <span
            key={idx}
            data-radar-chevron={String(idx + 1)}
            data-chevron-angle={String(angleDeg)}
            style={{
              position: "absolute",
              left: "calc(50% + " + cx.toFixed(1) + "px)",
              top: "calc(50% + " + cy.toFixed(1) + "px)",
              width: "8px",
              height: "6px",
              transform: `translate(-50%, -50%) rotate(${Math.round(
                angleDeg + 90
              )}deg)`,
              background: idx === 0 ? primaryColor : secondaryColor,
              border: "1px solid " + borderColor,
              borderRadius: "0px",
              clipPath: STARGATE_CHAMFER_CLIPS.chevron,
              opacity: idx === 0 ? 0.95 : 0.72,
              transition: reducedMotion ? "none" : "opacity 180ms ease",
            }}
          />
        );
      })}
    </div>
  );
}
