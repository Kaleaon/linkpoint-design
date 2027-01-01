import { forwardRef, useContext } from "react";
import { FormFieldContext } from "./FormField.jsx";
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
    ...props
  },
  ref
) {
  warnInvalidAutoComplete("FormInput", autoCompleteProp);

  const context = useContext(FormFieldContext);

  const id = idProp || context?.id;
  const autoComplete =
    autoCompleteProp !== undefined ? autoCompleteProp : context?.autoComplete;
  const ariaDescribedBy = ariaDescribedByProp || context?.ariaDescribedBy;
  const ariaInvalid =
    ariaInvalidProp !== undefined ? ariaInvalidProp : context?.ariaInvalid;
  const ariaErrorMessage = ariaErrorMessageProp || context?.ariaErrorMessage;

  return (
    <input
      ref={ref}
      id={id}
      autoComplete={autoComplete}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      aria-errormessage={ariaErrorMessage}
      className={`form-input ${className}`}
      style={style}
      {...props}
    />
  );
});

export default FormInput;
