import React, { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { stargateToggleStyle } from "../theme/look.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";

const FALLBACK_V = {
  pri: "var(--ktheme-pri, #6CFF9A)",
  priC: "var(--ktheme-priC, #1F6640)",
  onpriC: "var(--ktheme-onpriC, #E7FFF2)",
  ink2: "var(--ktheme-ink2, #A7C8BC)",
  outv: "var(--ktheme-outv, #2B463B)",
  rs: "var(--ktheme-rs, 4px)",
};

/**
 * ToggleGroup: Semantic grouping wrapper for related ToggleButton controls.
 */
export function ToggleGroup({
  label,
  children,
  style,
  className = "",
  ...props
}) {
  return (
    <div
      role="group"
      aria-label={label}
      data-toggle-group="true"
      className={className}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * ToggleButton: Native <button type="button"> built on KInteractive that
 * exposes programmatic pressed state (aria-pressed) and a non-color active
 * indicator (checkmark icon + underline/emphasis) per WCAG 2.2 SC 4.1.2 & 1.4.1.
 */
export const ToggleButton = React.forwardRef(function ToggleButton(
  {
    active = false,
    variant = "segmented",
    showIndicator = true,
    label,
    children,
    style,
    className = "",
    onClick,
    ...props
  },
  ref
) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = ctx?.V || FALLBACK_V;
  const pad = ctx?.pad || "var(--ktheme-pad, 12px)";
  const fontFamily =
    ctx?.t?.font || "var(--ktheme-font, system-ui, sans-serif)";

  const isPressed = Boolean(active);
  const stargateStyle = stargateToggleStyle(V, {
    layoutId: ctx?.layoutId,
    LK: ctx?.LK,
    active: isPressed,
    variant,
    highContrast: Boolean(V?.highContrast),
  });

  const baseStyle =
    variant === "chip"
      ? {
          flex: "1 1 80px",
          minHeight: "44px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "4px",
          textAlign: "center",
          padding: `calc(${pad} * 0.5) calc(${pad} * 0.35)`,
          border:
            (isPressed ? "2px solid " : "1px solid ") +
            (isPressed ? V.pri : V.outv),
          borderRadius: V.rs,
          ...createTypographyStyle({
            weight: isPressed ? "700" : "600",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1",
            family: fontFamily,
          }),
          letterSpacing: ".04em",
          color: isPressed ? V.onpriC : V.ink2,
          background: isPressed ? V.priC : "transparent",
          cursor: "pointer",
          ...stargateStyle,
        }
      : {
          flex: 1,
          minHeight: "36px",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "6px",
          textAlign: "center",
          padding: `calc(${pad} * 0.65) calc(${pad} * 0.5)`,
          borderTop: "none",
          borderRight: "none",
          borderLeft: "none",
          cursor: "pointer",
          ...createTypographyStyle({
            weight: isPressed ? "700" : "600",
            size: "var(--ktheme-font-size-small, 12px)",
            lineHeight: "1",
            family: fontFamily,
          }),
          letterSpacing: ".18em",
          ...(isPressed
            ? {
                background: V.priC,
                color: V.onpriC,
                borderBottom: "2px solid " + V.pri,
              }
            : {
                background: "transparent",
                color: V.ink2,
                borderBottom: "2px solid transparent",
              }),
          ...stargateStyle,
        };

  return (
    <KInteractive
      ref={ref}
      as="button"
      type="button"
      label={label}
      aria-pressed={isPressed}
      data-toggle-button="true"
      data-active={isPressed ? "true" : "false"}
      onClick={onClick}
      className={className}
      style={{
        ...baseStyle,
        ...style,
      }}
      {...props}
    >
      {isPressed && showIndicator ? (
        <Icon
          name="check"
          size={variant === "chip" ? 11 : 12}
          aria-hidden="true"
          data-toggle-indicator="check"
        />
      ) : null}
      <span
        style={
          isPressed
            ? { textDecoration: "underline", textUnderlineOffset: "3px" }
            : undefined
        }
      >
        {children}
      </span>
    </KInteractive>
  );
});

export default ToggleGroup;
