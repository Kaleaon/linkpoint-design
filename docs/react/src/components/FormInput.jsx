import { forwardRef, useContext } from "react";
import { FormFieldContext } from "./FormField.jsx";
import { ThemeTokensContext, ThemeContext } from "../context/ThemeContext.jsx";
import { AppContext } from "../context/AppContext.jsx";
import {
  isStargateChrome,
  resolveChromeProfile,
  resolveTactileBevelStyle,
  sliderTrackStyle,
} from "../theme/look.js";
import { warnInvalidAutoComplete } from "./autocompleteValidation.js";

const FormInput = forwardRef(function FormInput(
  {
    id: idProp,
    autoComplete: autoCompleteProp,
    "aria-describedby": ariaDescribedByProp,
    "aria-invalid": ariaInvalidProp,
    "aria-errormessage": ariaErrorMessageProp,
    highContrast = false,
    disabled = false,
    style,
    className = "",
    type,
    sliderStyle: sliderStyleProp,
    ...props
  },
  ref
) {
  warnInvalidAutoComplete("FormInput", autoCompleteProp);

  const context = useContext(FormFieldContext);
  const tokensCtx = useContext(ThemeTokensContext);
  const legacyThemeCtx = useContext(ThemeContext);
  const themeTokens = tokensCtx || legacyThemeCtx;
  const app = useContext(AppContext);

  const id = idProp || context?.id;
  const autoComplete =
    autoCompleteProp !== undefined ? autoCompleteProp : context?.autoComplete;
  const ariaDescribedBy = ariaDescribedByProp || context?.ariaDescribedBy;
  const ariaInvalid =
    ariaInvalidProp !== undefined ? ariaInvalidProp : context?.ariaInvalid;
  const ariaErrorMessage = ariaErrorMessageProp || context?.ariaErrorMessage;

  const isRange = type === "range";
  const resolvedSliderStyle = isRange
    ? sliderStyleProp || themeTokens?.LK?.sliderTrackStyle || "ROUNDED"
    : undefined;
  const rangeChromeStyle = isRange
    ? sliderTrackStyle(resolvedSliderStyle, themeTokens?.V, {
        device: app?.state?.device,
      })
    : undefined;
  const V = themeTokens?.V;
  const LK = themeTokens?.LK;
  const resolvedLayoutId =
    themeTokens?.layoutId || LK?.layoutId || V?.layoutId || app?.state?.layout;
  const isStargate = isStargateChrome(resolvedLayoutId, LK, V);
  const resolvedSliderThumbStyle =
    isRange && isStargate ? "STARGATE_CHAMFER" : undefined;
  const isSkeuomorph =
    !isRange && resolveChromeProfile(resolvedLayoutId, LK, V) === "SKEUOMORPH";
  const effectiveHighContrast = Boolean(
    highContrast || themeTokens?.highContrast || V?.highContrast
  );
  const effectiveDisabled = Boolean(
    disabled ||
      props["aria-disabled"] === true ||
      props["aria-disabled"] === "true"
  );
  const sunkenWellBevel = isSkeuomorph
    ? resolveTactileBevelStyle({
        polarity: "sunken",
        V,
        highContrast: effectiveHighContrast,
        disabled: effectiveDisabled,
      })
    : null;
  const wellChromeStyle = sunkenWellBevel
    ? {
        border: `${sunkenWellBevel.rimWidth}px solid ${
          effectiveHighContrast
            ? V?.ink || "currentColor"
            : V?.outv || "rgba(0,0,0,0.28)"
        }`,
        borderRadius: V?.rControl || V?.rs || "10px",
        backgroundImage: sunkenWellBevel.backgroundImage,
        boxShadow: sunkenWellBevel.boxShadow,
        ...(effectiveDisabled ? { opacity: 0.6, cursor: "not-allowed" } : null),
      }
    : undefined;
  const normalizedCallerStyle =
    wellChromeStyle &&
    style &&
    typeof style.background === "string" &&
    !style.background.includes("gradient(") &&
    !style.background.includes("url(")
      ? (() => {
          const { background, ...restStyle } = style;
          return {
            ...restStyle,
            backgroundColor: restStyle.backgroundColor || background,
          };
        })()
      : style;
  const mergedClassName = isRange
    ? `form-input lp-range-slider ${className}`.trim()
    : `form-input ${className}`;
  const mergedStyle = isRange
    ? { ...rangeChromeStyle, ...style }
    : wellChromeStyle
      ? { ...wellChromeStyle, ...normalizedCallerStyle }
      : style;

  return (
    <input
      ref={ref}
      id={id}
      type={type}
      disabled={disabled}
      autoComplete={autoComplete}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      aria-errormessage={ariaErrorMessage}
      data-slider-track-style={resolvedSliderStyle}
      data-slider-thumb-style={resolvedSliderThumbStyle}
      data-tactile-bevel={
        sunkenWellBevel ? sunkenWellBevel.polarity : undefined
      }
      className={mergedClassName}
      style={mergedStyle}
      {...props}
    />
  );
});

export default FormInput;
