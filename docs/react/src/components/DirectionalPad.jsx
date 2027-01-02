import { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import KInteractive from "./KInteractive.jsx";
import ActionButton from "./ActionButton.jsx";
import Icon from "./Icon.jsx";
import {
  isStargateChrome,
  stargateDesktopControlStyle,
} from "../theme/look.js";

const FALLBACK_V = {
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  outv: "var(--ktheme-outv)",
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  rs: "var(--ktheme-rs)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
  touchTargetMinDesktop: "var(--ktheme-touch-target-min-desktop, 24px)",
};

const DEFAULT_LABELS = {
  up: "Move up",
  down: "Move down",
  left: "Move left",
  right: "Move right",
  reset: "Reset",
};

const DEFAULT_ICONS = {
  up: "chevron-up",
  down: "chevron-down",
  left: "chevron-left",
  right: "chevron-right",
  reset: "rotate-ccw",
};

export default function DirectionalPad({
  onUp,
  onDown,
  onLeft,
  onRight,
  onReset,
  labels = DEFAULT_LABELS,
  icons = DEFAULT_ICONS,
  groupLabel = "Directional controls",
  buttonSize,
  useActionButton = false,
  stopPointerDown = true,
  round = false,
  gap,
  iconSize,
  testIdPrefix,
  buttonStyle,
  className = "",
  style,
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = ctx?.V || FALLBACK_V;
  const LK = ctx?.LK;
  const layoutId = ctx?.layoutId || V?.layoutId;
  const isStargate = isStargateChrome(layoutId, LK, V);
  const stargateControlChrome = isStargate
    ? stargateDesktopControlStyle(V, { layoutId, LK, variant: "compact" })
    : null;

  const resolvedSize =
    buttonSize ||
    (useActionButton
      ? "44px"
      : V.touchTargetMinDesktop ||
        "var(--ktheme-touch-target-min-desktop, 24px)");
  const resolvedGap = gap || "var(--ktheme-gap, 4px)";
  const resolvedIconSize = iconSize ?? (useActionButton ? 16 : 12);

  const mergedLabels = { ...DEFAULT_LABELS, ...labels };
  const mergedIcons = { ...DEFAULT_ICONS, ...icons };

  const stopProp = stopPointerDown
    ? {
        onPointerDown: (e) => e.stopPropagation(),
        onMouseDown: (e) => e.stopPropagation(),
      }
    : {};

  const renderControl = (dir, handler) => {
    const label = mergedLabels[dir];
    const iconName = mergedIcons[dir];
    const testId = testIdPrefix ? `${testIdPrefix}-${dir}` : undefined;

    const handleClick = (e) => {
      if (stopPointerDown) {
        e.stopPropagation();
      }
      if (handler) {
        handler(e);
      }
    };

    if (useActionButton) {
      return (
        <ActionButton
          data-testid={testId}
          label={label}
          aria-label={label}
          onClick={handleClick}
          {...stopProp}
          style={{
            width: resolvedSize,
            height: resolvedSize,
            minWidth: resolvedSize,
            minHeight: resolvedSize,
            padding: 0,
            borderRadius: round ? "999px" : V.rs,
            ...stargateControlChrome,
            ...buttonStyle,
          }}
        >
          <Icon name={iconName} size={resolvedIconSize} />
        </ActionButton>
      );
    }

    return (
      <KInteractive
        as="button"
        data-testid={testId}
        label={label}
        aria-label={label}
        onClick={handleClick}
        {...stopProp}
        style={{
          width: resolvedSize,
          height: resolvedSize,
          minWidth: resolvedSize,
          minHeight: resolvedSize,
          padding: 0,
          background: V.surf2,
          border: "1px solid " + V.outv,
          color: V.ink,
          borderRadius: round ? "999px" : V.rs,
          ...stargateControlChrome,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...buttonStyle,
        }}
      >
        <Icon name={iconName} size={resolvedIconSize} />
      </KInteractive>
    );
  };

  return (
    <div
      role="group"
      aria-label={groupLabel}
      data-directional-pad="true"
      className={className}
      {...stopProp}
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(3, ${resolvedSize})`,
        gridTemplateRows: `repeat(3, ${resolvedSize})`,
        gap: resolvedGap,
        alignItems: "center",
        justifyItems: "center",
        ...style,
      }}
    >
      <span aria-hidden="true" />
      {renderControl("up", onUp)}
      <span aria-hidden="true" />
      {renderControl("left", onLeft)}
      {onReset ? renderControl("reset", onReset) : <span aria-hidden="true" />}
      {renderControl("right", onRight)}
      <span aria-hidden="true" />
      {renderControl("down", onDown)}
      <span aria-hidden="true" />
    </div>
  );
}
