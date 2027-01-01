import React, { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { actionButtonStyle, retroBevelInset } from "../theme/look.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";

const FALLBACK_V = {
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  bg: "var(--ktheme-bg)",
  outv: "var(--ktheme-outv)",
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  err: "var(--ktheme-err)",
  rs: "var(--ktheme-rs)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
};

export const ActionButton = React.forwardRef(function ActionButton(
  {
    variant = "default",
    primary = false,
    danger = false,
    pressed,
    fullWidth = false,
    flex,
    compact = false,
    disabled = false,
    className = "",
    style,
    children,
    ...props
  },
  ref
) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = ctx?.V || FALLBACK_V;
  const t = ctx?.t || { font: "var(--ktheme-font, system-ui, sans-serif)" };
  const LK = ctx?.LK || { card: "box" };
  const layoutId = ctx?.layoutId || V?.layoutId;
  const isToggle = typeof pressed === "boolean";
  const isPressed = pressed === true;
  const resolvedVariant =
    primary || isPressed ? "primary" : danger ? "danger" : variant;
  const isSharpBevel =
    layoutId !== "winamp" &&
    LK?.card === "bevel" &&
    (LK?.head === "titlebar" || V?.rs === "0px");
  const isColumnLayout = style?.flexDirection === "column";

  const baseStyle = actionButtonStyle(
    V,
    t?.font || "sans-serif",
    {
      primary: resolvedVariant === "primary",
      dim: resolvedVariant === "danger",
    },
    LK?.card,
    layoutId
  );

  const buttonStyle = {
    ...baseStyle,
    ...(isSharpBevel && isPressed ? retroBevelInset() : null),
    flex: flex !== undefined ? flex : fullWidth ? 1 : "none",
    height: compact ? "auto" : "auto",
    minHeight: compact ? "24px" : "44px",
    padding: compact ? "4px 8px" : "0 12px",
    gap: "6px",
    whiteSpace: "nowrap",
    ...(isPressed && isColumnLayout
      ? { position: style?.position || "relative" }
      : null),
    ...(disabled ? { opacity: 0.5, cursor: "not-allowed" } : null),
    ...style,
  };

  const combinedClassName = `${
    isSharpBevel ? "retro-bevel-btn" : ""
  } ${className}`.trim();

  return (
    <KInteractive
      ref={ref}
      disabled={disabled}
      className={combinedClassName}
      aria-pressed={isToggle ? pressed : props["aria-pressed"]}
      data-action-button="true"
      data-variant={resolvedVariant}
      data-pressed={isToggle ? (isPressed ? "true" : "false") : undefined}
      style={buttonStyle}
      {...props}
    >
      {isPressed && !isColumnLayout ? (
        <Icon
          name="check"
          size={compact ? 11 : 12}
          aria-hidden="true"
          data-active-indicator="true"
          style={{ flexShrink: 0 }}
        />
      ) : null}
      {children}
      {isPressed && isColumnLayout ? (
        <>
          <Icon
            name="check"
            size={10}
            aria-hidden="true"
            data-active-indicator="true"
            style={{
              position: "absolute",
              top: "3px",
              right: "4px",
              pointerEvents: "none",
            }}
          />
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "20%",
              right: "20%",
              bottom: "2px",
              height: "2px",
              background: "currentColor",
              borderRadius: "1px",
              pointerEvents: "none",
            }}
          />
        </>
      ) : null}
    </KInteractive>
  );
});

export default ActionButton;
