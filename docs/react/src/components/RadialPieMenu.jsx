import { useState, useMemo, useRef, useCallback } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import StargateRadialReticle from "./StargateRadialReticle.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import {
  isStargateChrome,
  resolveStargateRadialChevronColors,
} from "../theme/look.js";

export const RADIAL_PIE_GEOMETRY = {
  outerRadius: 108,
  innerRadius: 46,
  safeMargin: 115,
};

export const PIE_SLICES = [
  { id: "touch", label: "TOUCH", angle: -90, icon: "hand" },
  { id: "pay", label: "PAY", angle: -45, icon: "banknote" },
  { id: "profile", label: "PROFILE", angle: 0, icon: "user" },
  { id: "mute", label: "MUTE", angle: 45, icon: "volume-x" },
  { id: "inspect", label: "INSPECT", angle: 90, icon: "info" },
  { id: "track", label: "TRACK", angle: 135, icon: "map-pin" },
  { id: "take", label: "TAKE", angle: 180, icon: "package" },
  { id: "sit", label: "SIT", angle: -135, icon: "armchair" },
];

function resolveDisabledMap(target, disabledSlices, rlvRestricted) {
  const map = {};
  if (target?.type === "avatar") {
    map.take = "Unavailable for avatars";
    map.sit = "Unavailable for avatars";
  }
  if (rlvRestricted) {
    map.touch = "Restricted by RLVa";
    map.sit = "Restricted by RLVa";
    map.take = "Restricted by RLVa";
  }
  if (Array.isArray(disabledSlices)) {
    for (const id of disabledSlices) {
      map[id] = "Disabled";
    }
  } else if (disabledSlices instanceof Set) {
    for (const id of disabledSlices) {
      map[id] = "Disabled";
    }
  } else if (disabledSlices && typeof disabledSlices === "object") {
    for (const [id, reason] of Object.entries(disabledSlices)) {
      if (reason) map[id] = typeof reason === "string" ? reason : "Disabled";
    }
  }
  return map;
}

export default function RadialPieMenu({
  target = { name: "Sunset Lamp v3", type: "object" },
  x = 200,
  y = 200,
  bounds = null,
  disabledSlices = null,
  rlvRestricted = false,
  onSelect = () => {},
  onMoreActions = null,
  onClose = () => {},
}) {
  const { V, t, LK, ink, layoutId, isStargate, highContrast } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const sliceRefs = useRef([]);

  const resolvedLayoutId = layoutId || V?.layoutId;
  const effectiveHighContrast = Boolean(highContrast || V?.highContrast);
  const stargateActive =
    Boolean(isStargate) || isStargateChrome(resolvedLayoutId, LK, V);

  const stargateChevronColors = useMemo(() => {
    if (!stargateActive) return null;
    return resolveStargateRadialChevronColors({
      primary: V.pri,
      secondary: V.sec || V.outv || V.pri,
      tertiary: V.ter || V.ok || V.pri,
      reticleHalo: V.bg || V.surf,
      highContrast: effectiveHighContrast,
    });
  }, [stargateActive, V, effectiveHighContrast]);

  const disabledMap = useMemo(
    () => resolveDisabledMap(target, disabledSlices, rlvRestricted),
    [target, disabledSlices, rlvRestricted]
  );

  const firstEnabledIdx = useMemo(
    () => PIE_SLICES.findIndex((slice) => !disabledMap[slice.id]),
    [disabledMap]
  );

  const focusSliceAt = useCallback((idx) => {
    const el = sliceRefs.current[idx];
    if (el && typeof el.focus === "function") {
      el.focus();
    }
    setHoveredIdx(idx);
  }, []);

  const findNextEnabledSlice = useCallback(
    (startIdx, step) => {
      const len = PIE_SLICES.length;
      for (let offset = 1; offset <= len; offset += 1) {
        const candidate = (startIdx + step * offset + len) % len;
        if (!disabledMap[PIE_SLICES[candidate].id]) {
          return candidate;
        }
      }
      return -1;
    },
    [disabledMap]
  );

  const handleMenuKeyDown = useCallback(
    (e) => {
      const activeIndex = sliceRefs.current.findIndex(
        (el) => el && el === document.activeElement
      );
      const baseIndex =
        activeIndex >= 0 ? activeIndex : hoveredIdx !== null ? hoveredIdx : -1;

      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const nextIdx =
          baseIndex < 0 ? firstEnabledIdx : findNextEnabledSlice(baseIndex, 1);
        if (nextIdx >= 0) focusSliceAt(nextIdx);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const prevIdx =
          baseIndex < 0
            ? findNextEnabledSlice(0, -1)
            : findNextEnabledSlice(baseIndex, -1);
        if (prevIdx >= 0) focusSliceAt(prevIdx);
      } else if (e.key === "Home") {
        if (firstEnabledIdx >= 0) {
          e.preventDefault();
          focusSliceAt(firstEnabledIdx);
        }
      } else if (e.key === "End") {
        const lastEnabledIdx = findNextEnabledSlice(0, -1);
        if (lastEnabledIdx >= 0) {
          e.preventDefault();
          focusSliceAt(lastEnabledIdx);
        }
      }
    },
    [hoveredIdx, firstEnabledIdx, findNextEnabledSlice, focusSliceAt]
  );

  const outerR = RADIAL_PIE_GEOMETRY.outerRadius;
  const innerR = RADIAL_PIE_GEOMETRY.innerRadius;
  const safeMargin = RADIAL_PIE_GEOMETRY.safeMargin;
  const size = (outerR + 7) * 2;
  const center = size / 2;

  const viewportBounds =
    !bounds && typeof window !== "undefined"
      ? { width: window.innerWidth, height: window.innerHeight }
      : bounds;

  const clampedX =
    viewportBounds && viewportBounds.width >= safeMargin * 2
      ? Math.max(safeMargin, Math.min(viewportBounds.width - safeMargin, x))
      : x;
  const clampedY =
    viewportBounds && viewportBounds.height >= safeMargin * 2
      ? Math.max(safeMargin, Math.min(viewportBounds.height - safeMargin, y))
      : y;

  // Compute SVG wedge path for 45-degree slice
  const getSlicePath = (midAngle) => {
    const startDeg = midAngle - 22.5;
    const endDeg = midAngle + 22.5;
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;

    const x1 = center + innerR * Math.cos(startRad);
    const y1 = center + innerR * Math.sin(startRad);
    const x2 = center + outerR * Math.cos(startRad);
    const y2 = center + outerR * Math.sin(startRad);
    const x3 = center + outerR * Math.cos(endRad);
    const y3 = center + outerR * Math.sin(endRad);
    const x4 = center + innerR * Math.cos(endRad);
    const y4 = center + innerR * Math.sin(endRad);

    return `M ${x1} ${y1} L ${x2} ${y2} A ${outerR} ${outerR} 0 0 1 ${x3} ${y3} L ${x4} ${y4} A ${innerR} ${innerR} 0 0 0 ${x1} ${y1} Z`;
  };

  const activeSliceMidAngleDeg =
    hoveredIdx !== null &&
    PIE_SLICES[hoveredIdx] &&
    !disabledMap[PIE_SLICES[hoveredIdx].id]
      ? PIE_SLICES[hoveredIdx].angle
      : null;

  return (
    <AccessibleDialogPortal
      isOpen={true}
      isModal={true}
      closeOnEscape={true}
      onClose={onClose}
      ariaLabel={`Radial menu for ${target?.name || "target"}`}
      role="dialog"
    >
      <div
        data-testid="radial-pie-backdrop"
        onKeyDown={handleMenuKeyDown}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: V.z?.overlay ?? "var(--ktheme-z-overlay, 100)",
          background: "rgba(0,0,0,0.35)",
          cursor: "default",
        }}
      >
        <div
          data-testid="radial-pie-menu"
          data-outer-radius={outerR}
          data-inner-radius={innerR}
          data-safe-margin={safeMargin}
          data-stargate-radial={stargateActive ? "true" : undefined}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            left: `${clampedX}px`,
            top: `${clampedY}px`,
            transform: "translate(-50%, -50%)",
            width: `${size}px`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            userSelect: "none",
          }}
        >
          <div
            style={{
              position: "relative",
              width: `${size}px`,
              height: `${size}px`,
            }}
          >
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              style={{
                overflow: "visible",
                filter: "drop-shadow(0 12px 32px rgba(0,0,0,0.6))",
              }}
            >
              {PIE_SLICES.map((slice, i) => {
                const disabledReason = disabledMap[slice.id];
                const isDisabled = Boolean(disabledReason);
                const isHovered = !isDisabled && hoveredIdx === i;
                const midRad = (slice.angle * Math.PI) / 180;
                const labelR = (innerR + outerR) / 2;
                const lx = center + labelR * Math.cos(midRad);
                const ly = center + labelR * Math.sin(midRad);
                const path = getSlicePath(slice.angle);

                return (
                  <g
                    key={slice.id}
                    ref={(el) => {
                      sliceRefs.current[i] = el;
                    }}
                    data-testid={`radial-slice-${slice.id}`}
                    data-disabled={isDisabled ? "true" : "false"}
                    data-primary={i === firstEnabledIdx ? "true" : undefined}
                    onMouseEnter={() => {
                      if (!isDisabled) setHoveredIdx(i);
                    }}
                    onMouseLeave={() =>
                      setHoveredIdx((cur) => (cur === i ? null : cur))
                    }
                    onFocus={() => {
                      if (!isDisabled) setHoveredIdx(i);
                    }}
                    onBlur={() =>
                      setHoveredIdx((cur) => (cur === i ? null : cur))
                    }
                    onClick={() => {
                      if (!isDisabled) onSelect(slice.id, target);
                    }}
                    role="button"
                    tabIndex={isDisabled ? -1 : 0}
                    aria-label={slice.label}
                    aria-disabled={isDisabled ? "true" : undefined}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        if (!isDisabled) onSelect(slice.id, target);
                      }
                    }}
                    style={{
                      cursor: isDisabled ? "not-allowed" : "pointer",
                      opacity: isDisabled ? 0.42 : 1,
                    }}
                  >
                    <path
                      d={path}
                      fill={
                        isDisabled
                          ? V.surf2 || V.surf
                          : isHovered
                            ? V.pri
                            : V.surf
                      }
                      stroke={isHovered ? V.pri : V.outv}
                      strokeWidth="1.5"
                      style={{
                        transition: reducedMotion
                          ? "none"
                          : "fill .12s ease, stroke .12s ease",
                      }}
                    />
                    <text
                      x={lx}
                      y={ly + 3}
                      textAnchor="middle"
                      fontFamily={t.dfont}
                      fontSize="9px"
                      fontWeight="700"
                      letterSpacing="0.1em"
                      fill={
                        isDisabled
                          ? V.ink2
                          : isHovered
                            ? ink(V.pri, [V.bg, V.onpri, V.ink])
                            : V.ink
                      }
                      style={{ pointerEvents: "none" }}
                    >
                      {slice.label}
                    </text>
                  </g>
                );
              })}

              {/* Center Hub */}
              <circle
                cx={center}
                cy={center}
                r={innerR}
                fill={V.surf2 || V.surf}
                stroke={V.outv}
                strokeWidth="2"
                onClick={onClose}
                role="button"
                tabIndex={0}
                aria-label="Close Radial Menu"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onClose();
                  }
                }}
                style={{ cursor: "pointer" }}
              />
            </svg>

            {stargateActive && stargateChevronColors && (
              <StargateRadialReticle
                center={center}
                radius={outerR}
                chevronColors={stargateChevronColors}
                activeSliceMidAngleDeg={activeSliceMidAngleDeg}
                highContrast={effectiveHighContrast}
                reducedMotion={reducedMotion}
              />
            )}

            {/* Decorative Center Target Info (pointer-events: none; interactive close is the SVG circle hub) */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                transform: "translate(-50%, -50%)",
                width: `${innerR * 2 - 4}px`,
                height: `${innerR * 2 - 4}px`,
                borderRadius: "50%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "2px",
                textAlign: "center",
                pointerEvents: "none",
              }}
            >
              <Icon name="crosshair" size={14} style={{ color: V.pri }} />
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  color: V.ink,
                  maxWidth: "74px",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {target.name}
              </span>
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "500",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink2,
                }}
              >
                CANCEL
              </span>
            </div>
          </div>

          {/* More Actions Escalation Pill -> WorldActionSheet */}
          <KInteractive
            as="button"
            data-testid="radial-pie-more-actions"
            label={`More Actions for ${target.name}`}
            onClick={(e) => {
              e.stopPropagation();
              if (onMoreActions) {
                onMoreActions(target);
              } else {
                onSelect("more_actions", target);
              }
            }}
            style={{
              marginTop: "8px",
              minHeight: "44px",
              padding: "0 16px",
              borderRadius: "999px",
              background: V.surf,
              border: "1px solid " + V.pri,
              color: V.pri,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              cursor: "pointer",
              boxShadow: "0 6px 18px rgba(0,0,0,0.5)",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".12em",
            }}
          >
            <Icon name="sliders-horizontal" size={14} />
            <span>MORE ACTIONS</span>
          </KInteractive>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
