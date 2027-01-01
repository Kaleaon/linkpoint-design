import { forwardRef, useContext } from "react";
import { FormFieldContext } from "./FormField.jsx";
import { ThemeTokensContext, ThemeContext } from "../context/ThemeContext.jsx";
import { AppContext } from "../context/AppContext.jsx";
import { sliderTrackStyle } from "../theme/look.js";
import { warnInvalidAutoComplete } from "./autocompleteValidation.js";

const FormInput = forwardRef(function FormInput(
  {
    id: idProp,
    autoComplete: autoCompleteProp,
    "aria-describedby": ariaDescribedByProp,
    "aria-invalid": ariaInvalidProp,
    "aria-errormessage": ariaErrorMessageProp,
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
  const mergedClassName = isRange
    ? `form-input lp-range-slider ${className}`.trim()
    : `form-input ${className}`;
  const mergedStyle = isRange ? { ...rangeChromeStyle, ...style } : style;

  return (
    <input
      ref={ref}
      id={id}
      type={type}
      autoComplete={autoComplete}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      aria-errormessage={ariaErrorMessage}
      data-slider-track-style={resolvedSliderStyle}
      className={mergedClassName}
      style={mergedStyle}
      {...props}
    />
  );
});

export default FormInput;
