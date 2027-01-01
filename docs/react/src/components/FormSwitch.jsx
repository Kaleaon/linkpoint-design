import { forwardRef, useContext } from "react";
import { FormFieldContext } from "./FormField.jsx";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { stargateSwitchStyle } from "../theme/look.js";
import {
  MOTION_CONTRACTS,
  formatCubicBezier,
} from "../../../shared/motionContracts.js";

const TOGGLE_SLIDE_MS = MOTION_CONTRACTS.profiles.STANDARD.toggleSlideMs;
const TOGGLE_SLIDE_EASE = formatCubicBezier(
  MOTION_CONTRACTS.profiles.STANDARD.curves.toggleSlide
);

const FormSwitch = forwardRef(function FormSwitch(
  {
    checked,
    on,
    onChange,
    onClick,
    disabled = false,
    id: idProp,
    "aria-describedby": ariaDescribedByProp,
    "aria-invalid": ariaInvalidProp,
    "aria-errormessage": ariaErrorMessageProp,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    style,
    className = "",
    ...props
  },
  ref
) {
  const context = useContext(FormFieldContext);
  const reducedMotion = usePrefersReducedMotion();
  const trackTransition =
    reducedMotion &&
    MOTION_CONTRACTS.reducedMotionPolicy.spatial.mode === "INSTANT"
      ? "none"
      : `background-color ${TOGGLE_SLIDE_MS}ms ${TOGGLE_SLIDE_EASE}`;
  const knobTransition =
    reducedMotion &&
    MOTION_CONTRACTS.reducedMotionPolicy.spatial.mode === "INSTANT"
      ? "none"
      : `transform ${TOGGLE_SLIDE_MS}ms ${TOGGLE_SLIDE_EASE}`;

  let V = {};
  let LK = {};
  let layoutId;
  try {
    const themeContext = useThemeTokens();
    if (themeContext) {
      V = themeContext.V || {};
      LK = themeContext.LK || {};
      layoutId = themeContext.layoutId || V.layoutId;
    }
  } catch (e) {
    // Fallback if rendered outside ThemeProvider
  }

  const isOn = checked !== undefined ? checked : on;
  const stargateSwitch = stargateSwitchStyle(V, {
    layoutId,
    LK,
    isOn: Boolean(isOn),
  });
  const handleChange = () => {
    if (disabled) return;
    if (onChange) onChange(!isOn);
    else if (onClick) onClick();
  };

  const id = idProp || context?.id;
  const ariaDescribedBy = ariaDescribedByProp || context?.ariaDescribedBy;
  const ariaInvalid =
    ariaInvalidProp !== undefined ? ariaInvalidProp : context?.ariaInvalid;
  const ariaErrorMessage = ariaErrorMessageProp || context?.ariaErrorMessage;

  const defaultTrackBg =
    isOn === false ? V.surf2 || "#1B2A2D" : V.priC || "#1F6640";
  const defaultKnobBg =
    isOn === false ? V.ink2 || "#A7C8BC" : V.onpriC || "#D7FFE4";

  return (
    <span
      ref={ref}
      id={id}
      role="switch"
      aria-checked={Boolean(isOn)}
      tabIndex={disabled ? -1 : 0}
      onClick={handleChange}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleChange();
        }
      }}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      aria-errormessage={ariaErrorMessage}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy || context?.labelId}
      className={`form-switch ${className}`}
      data-stargate-chamfer={stargateSwitch.active ? "true" : undefined}
      style={{
        width: "42px",
        height: "24px",
        borderRadius: V.rSwitchTrack ?? "var(--ktheme-r-switch-track, 12px)",
        position: "relative",
        display: "inline-block",
        flex: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        background: defaultTrackBg,
        transition: trackTransition,
        ...(stargateSwitch.active ? stargateSwitch.track : null),
        ...style,
      }}
      {...props}
    >
      <span
        data-switch-thumb="true"
        style={{
          position: "absolute",
          top: "3px",
          width: "18px",
          height: "18px",
          borderRadius: V.rSwitchThumb ?? "var(--ktheme-r-switch-thumb, 9px)",
          left: "3px",
          transform: isOn === false ? "translateX(0)" : "translateX(18px)",
          background: defaultKnobBg,
          transition: knobTransition,
          ...(stargateSwitch.active ? stargateSwitch.thumb : null),
        }}
      />
    </span>
  );
});

export default FormSwitch;
