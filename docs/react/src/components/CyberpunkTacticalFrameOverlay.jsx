import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { resolveHighContrastHairlineWidth } from "../theme/look.js";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const DEFAULT_FALLBACK_WIDTH = 240;
const DEFAULT_FALLBACK_HEIGHT = 120;

/**
 * Reusable, non-interactive SVG tactical frame overlay for Cyberpunk surfaces
 * and floaters. Draws the complete asymmetric two-corner chamfered perimeter
 * (top-right and bottom-left 45-degree cuts) plus dual-zone corner accent ticks
 * matching Android's `Modifier.cyberpunkCornerTicks`, so CSS `clipPath` never
 * erases the diagonal border edges.
 */
export default function CyberpunkTacticalFrameOverlay({
  topBorderColor,
  bottomBorderColor,
  topTickColor,
  bottomTickColor,
  cutSize = 8,
  armLength = 10,
  strokeWidth = 1,
  tickStrokeWidth,
  topZoneHeight = null,
  highContrast = false,
  width = null,
  height = null,
  insetPx = 0,
  style,
}) {
  const svgRef = useRef(null);
  const [measured, setMeasured] = useState({ width: 0, height: 0 });

  const hasExplicitSize =
    Number.isFinite(width) &&
    width > 0 &&
    Number.isFinite(height) &&
    height > 0;

  useIsomorphicLayoutEffect(() => {
    if (hasExplicitSize) return undefined;
    const node = svgRef.current;
    if (!node) return undefined;

    const updateSize = () => {
      const rect = node.getBoundingClientRect?.();
      if (!rect) return;
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      if (nextW > 0 && nextH > 0) {
        setMeasured((prev) =>
          prev.width === nextW && prev.height === nextH
            ? prev
            : { width: nextW, height: nextH }
        );
      }
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(node);
      return () => observer.disconnect();
    }
    return undefined;
  }, [hasExplicitSize]);

  const w = hasExplicitSize
    ? width
    : measured.width > 0
      ? measured.width
      : DEFAULT_FALLBACK_WIDTH;
  const h = hasExplicitSize
    ? height
    : measured.height > 0
      ? measured.height
      : DEFAULT_FALLBACK_HEIGHT;

  const minDim = Math.min(w, h);
  const resolvedCut = Math.max(0, Math.min(cutSize, minDim * 0.45));
  const resolvedArm = Math.max(0, Math.min(armLength, minDim * 0.25));
  const resolvedStroke = resolveHighContrastHairlineWidth(
    highContrast,
    strokeWidth
  );
  const resolvedTickStroke = resolveHighContrastHairlineWidth(
    highContrast,
    tickStrokeWidth ?? 2
  );

  const resolvedTopBorder =
    topBorderColor || bottomBorderColor || "currentColor";
  const resolvedBottomBorder =
    bottomBorderColor || topBorderColor || "currentColor";
  const resolvedTopTick = topTickColor || resolvedTopBorder;
  const resolvedBottomTick = bottomTickColor || resolvedBottomBorder;

  const half = resolvedStroke / 2;
  const tickHalf = resolvedTickStroke / 2;

  const splitY =
    Number.isFinite(topZoneHeight) && topZoneHeight > 0
      ? Math.max(resolvedCut, Math.min(h - half, topZoneHeight))
      : h / 2;

  // Dual-zone asymmetric two-corner chamfered perimeter (top-right & bottom-left cuts)
  const topPerimeterPath = `M ${half} ${splitY} L ${half} ${half} L ${
    w - resolvedCut
  } ${half} L ${w - half} ${resolvedCut} L ${w - half} ${splitY}`;
  const bottomPerimeterPath = `M ${w - half} ${splitY} L ${w - half} ${
    h - half
  } L ${resolvedCut} ${h - half} L ${half} ${
    h - resolvedCut
  } L ${half} ${splitY}`;

  // Two-corner neon accent ticks matching Android cyberpunkCornerTicks
  const topRightTickPath =
    resolvedCut > 0
      ? `M ${w - resolvedCut - resolvedArm} ${tickHalf} L ${
          w - resolvedCut
        } ${tickHalf} L ${w - tickHalf} ${resolvedCut} L ${w - tickHalf} ${
          resolvedCut + resolvedArm
        }`
      : "";
  const bottomLeftTickPath =
    resolvedCut > 0
      ? `M ${tickHalf} ${h - resolvedCut - resolvedArm} L ${tickHalf} ${
          h - resolvedCut
        } L ${resolvedCut} ${h - tickHalf} L ${resolvedCut + resolvedArm} ${
          h - tickHalf
        }`
      : "";

  const offsetStyle =
    insetPx !== 0
      ? {
          top: `${insetPx}px`,
          right: `${insetPx}px`,
          bottom: `${insetPx}px`,
          left: `${insetPx}px`,
          width: `calc(100% + ${Math.abs(insetPx) * 2}px)`,
          height: `calc(100% + ${Math.abs(insetPx) * 2}px)`,
        }
      : {
          inset: 0,
          width: "100%",
          height: "100%",
        };

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      data-cyberpunk-tactical-frame="true"
      data-high-contrast={highContrast ? "true" : "false"}
      data-cut-size={String(cutSize)}
      data-stroke-width={String(resolvedStroke)}
      data-tick-stroke-width={String(resolvedTickStroke)}
      data-top-border-color={resolvedTopBorder}
      data-bottom-border-color={resolvedBottomBorder}
      data-top-tick-color={resolvedTopTick}
      data-bottom-tick-color={resolvedBottomTick}
      style={{
        position: "absolute",
        ...offsetStyle,
        pointerEvents: "none",
        zIndex: 2,
        overflow: "visible",
        ...style,
      }}
    >
      <path
        data-cyberpunk-perimeter="top"
        d={topPerimeterPath}
        fill="none"
        stroke={resolvedTopBorder}
        strokeWidth={resolvedStroke}
        strokeLinejoin="miter"
        vectorEffect="non-scaling-stroke"
      />
      <path
        data-cyberpunk-perimeter="bottom"
        d={bottomPerimeterPath}
        fill="none"
        stroke={resolvedBottomBorder}
        strokeWidth={resolvedStroke}
        strokeLinejoin="miter"
        vectorEffect="non-scaling-stroke"
      />
      {topRightTickPath && (
        <path
          data-cyberpunk-tick="top-right"
          d={topRightTickPath}
          fill="none"
          stroke={resolvedTopTick}
          strokeWidth={resolvedTickStroke}
          strokeLinecap="square"
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {bottomLeftTickPath && (
        <path
          data-cyberpunk-tick="bottom-left"
          d={bottomLeftTickPath}
          fill="none"
          stroke={resolvedBottomTick}
          strokeWidth={resolvedTickStroke}
          strokeLinecap="square"
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}
