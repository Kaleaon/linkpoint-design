import React, { useContext } from "react";
import {
  ThemeTokensContext,
  ThemeRuntimeContext,
  ThemeContext,
} from "../context/ThemeContext.jsx";

export const ScreenContainer = React.forwardRef(function ScreenContainer(
  {
    as: Component = "div",
    fullBleed = false,
    padding,
    gap,
    style,
    className,
    children,
    ...props
  },
  ref
) {
  const tokens = useContext(ThemeTokensContext);
  const runtime = useContext(ThemeRuntimeContext);
  const legacy = useContext(ThemeContext);
  const LK = tokens?.LK || legacy?.LK || {};
  const bleed = runtime?.bleed ?? legacy?.bleed ?? false;

  const defaultPadding = fullBleed
    ? 0
    : bleed
      ? "8px 0 16px"
      : LK.card === "flat"
        ? "0 12px 18px 0"
        : "2px 16px 18px";

  const resolvedGap = gap !== undefined ? gap : (LK.gap ?? "8px");
  const resolvedMaxWidth = fullBleed ? "none" : LK.measure || "none";

  const containerStyle = {
    flex: 1,
    minHeight: 0,
    overflowY: fullBleed ? "hidden" : "auto",
    display: "flex",
    flexDirection: "column",
    gap: resolvedGap,
    padding: padding !== undefined ? padding : defaultPadding,
    maxWidth: resolvedMaxWidth,
    width: "100%",
    boxSizing: "border-box",
    position: "relative",
    ...style,
  };

  return (
    <Component
      ref={ref}
      className={className}
      data-screen-container="true"
      data-full-bleed={fullBleed ? "true" : "false"}
      style={containerStyle}
      {...props}
    >
      {children}
    </Component>
  );
});

export default ScreenContainer;
