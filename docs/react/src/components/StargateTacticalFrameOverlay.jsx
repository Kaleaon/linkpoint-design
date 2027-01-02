import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { STARGATE_TELEMETRY } from "../theme/layouts.js";
import { resolveHighContrastHairlineWidth } from "../theme/look.js";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const DEFAULT_FALLBACK_WIDTH = 240;
const DEFAULT_FALLBACK_HEIGHT = 120;

/**
 * Reusable, non-interactive SVG tactical frame overlay for Stargate Command
 * surfaces and floaters. Draws four symmetric chamfered corner brackets and
 * optional 3 top-center trapezoid chevron notches matching Android's
 * `Modifier.stargateTacticalFrame`, without altering layout bounds.
 */
export default function StargateTacticalFrameOverlay({
  topBorderColor,
  bottomBorderColor,
  chevronColor,
  sideChevronColor,
  chamferSize = 7,
  strokeWidth = 1.5,
  showChevronNotches = true,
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
  const resolvedChamfer = Math.max(0, Math.min(chamferSize, minDim * 0.25));
  const maxArm = minDim * 0.35;
  const arm = Math.max(0, Math.min(resolvedChamfer * 1.4, maxArm));

  const resolvedStroke = resolveHighContrastHairlineWidth(
    highContrast,
    strokeWidth
  );
  const half = resolvedStroke / 2;

  const resolvedBottomBorder =
    bottomBorderColor || topBorderColor || "currentColor";
  const resolvedTopBorder = topBorderColor || resolvedBottomBorder;
  const resolvedChevronColor = chevronColor || resolvedTopBorder;
  const resolvedSideChevronColor = highContrast
    ? resolvedChevronColor
    : sideChevronColor || resolvedChevronColor;

  // Four symmetric chamfered corner brackets matching Android stargateTacticalFrame
  const topLeftPath =
    resolvedChamfer > 0
      ? `M ${half} ${half + resolvedChamfer + arm} L ${half} ${
          half + resolvedChamfer
        } L ${half + resolvedChamfer} ${half} L ${
          half + resolvedChamfer + arm
        } ${half}`
      : "";
  const topRightPath =
    resolvedChamfer > 0
      ? `M ${w - half - resolvedChamfer - arm} ${half} L ${
          w - half - resolvedChamfer
        } ${half} L ${w - half} ${half + resolvedChamfer} L ${w - half} ${
          half + resolvedChamfer + arm
        }`
      : "";
  const bottomLeftPath =
    resolvedChamfer > 0
      ? `M ${half} ${h - half - resolvedChamfer - arm} L ${half} ${
          h - half - resolvedChamfer
        } L ${half + resolvedChamfer} ${h - half} L ${
          half + resolvedChamfer + arm
        } ${h - half}`
      : "";
  const bottomRightPath =
    resolvedChamfer > 0
      ? `M ${w - half - resolvedChamfer - arm} ${h - half} L ${
          w - half - resolvedChamfer
        } ${h - half} L ${w - half} ${h - half - resolvedChamfer} L ${
          w - half
        } ${h - half - resolvedChamfer - arm}`
      : "";

  // Canonical 3 top-center trapezoid chevron notches gated on surface dimensions
  const notchCount = STARGATE_TELEMETRY.notchCount;
  const renderNotches =
    Boolean(showChevronNotches) &&
    notchCount > 0 &&
    w >= STARGATE_TELEMETRY.notchMinSurfaceWidthDp &&
    h >= STARGATE_TELEMETRY.notchMinSurfaceHeightDp;

  const notches = [];
  if (renderNotches) {
    const notchW = STARGATE_TELEMETRY.notchWidthDp;
    const notchH = STARGATE_TELEMETRY.notchHeightDp;
    const notchGap = STARGATE_TELEMETRY.notchGapDp;
    const tip = STARGATE_TELEMETRY.notchTipInsetDp;
    const totalNotchW = notchW * notchCount + notchGap * (notchCount - 1);
    const startX = (w - totalNotchW) * 0.5;
    const notchTop = resolvedStroke;
    const centerIndex = Math.floor(notchCount / 2);

    for (let i = 0; i < notchCount; i += 1) {
      const left = startX + i * (notchW + notchGap);
      const d = `M ${left} ${notchTop} L ${left + notchW} ${notchTop} L ${
        left + notchW - tip
      } ${notchTop + notchH} L ${left + tip} ${notchTop + notchH} Z`;
      const isCenter = i === centerIndex;
      notches.push({
        index: i,
        role: isCenter ? "center" : "side",
        d,
        fill: isCenter ? resolvedChevronColor : resolvedSideChevronColor,
      });
    }
  }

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
      data-stargate-tactical-frame="true"
      data-high-contrast={highContrast ? "true" : "false"}
      data-chamfer-size={String(chamferSize)}
      data-stroke-width={String(resolvedStroke)}
      data-notches-visible={renderNotches ? "true" : "false"}
      data-top-border-color={resolvedTopBorder}
      data-bottom-border-color={resolvedBottomBorder}
      data-chevron-color={resolvedChevronColor}
      data-side-chevron-color={resolvedSideChevronColor}
      style={{
        position: "absolute",
        ...offsetStyle,
        pointerEvents: "none",
        zIndex: 2,
        overflow: "visible",
        ...style,
      }}
    >
      {topLeftPath && (
        <path
          data-stargate-corner="top-left"
          d={topLeftPath}
          fill="none"
          stroke={resolvedTopBorder}
          strokeWidth={resolvedStroke}
          strokeLinecap="square"
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {topRightPath && (
        <path
          data-stargate-corner="top-right"
          d={topRightPath}
          fill="none"
          stroke={resolvedTopBorder}
          strokeWidth={resolvedStroke}
          strokeLinecap="square"
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {bottomLeftPath && (
        <path
          data-stargate-corner="bottom-left"
          d={bottomLeftPath}
          fill="none"
          stroke={resolvedBottomBorder}
          strokeWidth={resolvedStroke}
          strokeLinecap="square"
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {bottomRightPath && (
        <path
          data-stargate-corner="bottom-right"
          d={bottomRightPath}
          fill="none"
          stroke={resolvedBottomBorder}
          strokeWidth={resolvedStroke}
          strokeLinecap="square"
          strokeLinejoin="miter"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {notches.map((notch) => (
        <path
          key={notch.index}
          data-stargate-notch={String(notch.index)}
          data-stargate-notch-role={notch.role}
          d={notch.d}
          fill={notch.fill}
        />
      ))}
    </svg>
  );
}
