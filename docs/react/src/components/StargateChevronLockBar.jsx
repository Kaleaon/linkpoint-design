import { useContext } from "react";
import { ThemeContext } from "../context/ThemeContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { STARGATE_CHAMFER_CLIPS } from "../theme/look.js";

/**
 * StargateChevronLockBar: Chamfered chevron engagement lock bar rendered above
 * each segmented sub-view tab under Stargate Command, matching Linkpoint-Android's
 * StargateChevronLockBar (18dp active / 8dp inactive width, 2.5dp height).
 */
export default function StargateChevronLockBar({
  active = false,
  activeColor,
  inactiveColor,
  disabled = false,
  testId = "stargate-chevron-lock-bar",
  style,
}) {
  const themeCtx = useContext(ThemeContext);
  const V = themeCtx?.V || {};
  const reducedMotion = usePrefersReducedMotion();

  const resolvedActiveColor =
    activeColor || V.onpriC || V.pri || "currentColor";
  const resolvedInactiveColor =
    inactiveColor || V.ink2 || V.outv || "currentColor";

  const transition = reducedMotion
    ? "none"
    : "width 180ms ease, background-color 180ms ease";

  return (
    <span
      aria-hidden="true"
      data-testid={testId}
      data-stargate-chevron-lock-bar="true"
      data-lock-state={active ? "active" : "inactive"}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      style={{
        display: "block",
        flex: "none",
        width: active ? "18px" : "8px",
        height: "3px",
        borderRadius: "0px",
        clipPath: STARGATE_CHAMFER_CLIPS.chevron,
        backgroundColor: active ? resolvedActiveColor : resolvedInactiveColor,
        opacity: disabled ? 0.45 : 1,
        transition,
        ...style,
      }}
    />
  );
}
