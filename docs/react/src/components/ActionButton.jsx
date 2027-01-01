import React, { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { actionButtonStyle } from "../theme/look.js";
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
  const resolvedVariant = primary ? "primary" : danger ? "danger" : variant;
  const isSharpBevel =
    layoutId !== "winamp" &&
    LK?.card === "bevel" &&
    (LK?.head === "titlebar" || V?.rs === "0px");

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
    flex: flex !== undefined ? flex : fullWidth ? 1 : "none",
    height: compact ? "auto" : "auto",
    minHeight: compact ? "24px" : "44px",
    padding: compact ? "4px 8px" : "0 12px",
    gap: "6px",
    whiteSpace: "nowrap",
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
      data-action-button="true"
      data-variant={resolvedVariant}
      style={buttonStyle}
      {...props}
    >
      {children}
    </KInteractive>
  );
});

export default ActionButton;
