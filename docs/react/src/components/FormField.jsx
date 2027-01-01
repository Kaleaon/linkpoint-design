import React, { createContext, useId, useState } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { warnInvalidAutoComplete } from "./autocompleteValidation.js";

export const FormFieldContext = createContext(null);

let fallbackIdCounter = 0;

export function FormField({
  id: explicitId,
  label,
  description,
  helperText,
  error,
  required = false,
  autoComplete,
  children,
  style,
  className = "",
  labelStyle,
  ...props
}) {
  warnInvalidAutoComplete("FormField", autoComplete);

  let V = {};
  let t = {};
  try {
    const themeContext = useTheme();
    if (themeContext) {
      V = themeContext.V || {};
      t = themeContext.t || {};
    }
  } catch (e) {
    // Fallback if rendered outside ThemeProvider
  }

  const reactId = useId();
  const [fallbackId] = useState(() => {
    fallbackIdCounter += 1;
    return `form-field-${fallbackIdCounter}`;
  });

  const inputId =
    explicitId || (reactId ? `field-${reactId.replace(/:/g, "")}` : fallbackId);
  const descText = description || helperText;

  const labelId = `${inputId}-label`;
  const descId = descText ? `${inputId}-desc` : null;
  const liveErrorId = `${inputId}-error`;
  const errorId = error ? liveErrorId : null;

  const mergeIds = (...values) => {
    const parts = values
      .filter(Boolean)
      .flatMap((v) => String(v).trim().split(/\s+/))
      .filter(Boolean);
    const unique = [...new Set(parts)];
    return unique.length > 0 ? unique.join(" ") : undefined;
  };

  const ariaDescribedBy = mergeIds(descId, errorId);

  const formattedError = error
    ? /^error:/i.test(String(error).trim())
      ? String(error).trim()
      : `Error: ${error}`
    : null;

  const contextValue = {
    id: inputId,
    labelId,
    descId,
    errorId,
    ariaDescribedBy,
    ariaInvalid: Boolean(error),
    ariaErrorMessage: errorId || undefined,
    autoComplete,
  };

  // Only a labellable child takes the field id: a wrapper <div> would
  // swallow it, and the label's htmlFor would point at the div instead
  // of the control (the SAVED PROFILE select, D124). Component children
  // (FormInput, FormSwitch) forward the id to their real control
  // themselves, so they keep the stamp; a string tag takes it only when
  // it is a labellable form control.
  const LABELLABLE_TAGS = ["input", "select", "textarea"];
  const renderedChildren = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child;
    const isNativeLabellable =
      typeof child.type === "string" && LABELLABLE_TAGS.includes(child.type);
    const isLabellable = typeof child.type !== "string" || isNativeLabellable;
    const clonedProps = {
      id: isLabellable ? child.props.id || inputId : child.props.id,
      "aria-describedby": mergeIds(
        ariaDescribedBy,
        child.props["aria-describedby"]
      ),
      "aria-invalid":
        child.props["aria-invalid"] !== undefined
          ? child.props["aria-invalid"]
          : error
            ? true
            : undefined,
      "aria-errormessage":
        child.props["aria-errormessage"] || (error ? errorId : undefined),
    };
    if (isNativeLabellable && autoComplete !== undefined) {
      clonedProps.autoComplete =
        child.props.autoComplete !== undefined
          ? child.props.autoComplete
          : autoComplete;
    }
    return React.cloneElement(child, clonedProps);
  });

  return (
    <FormFieldContext.Provider value={contextValue}>
      <div
        className={`form-field ${className}`}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "2px",
          ...style,
        }}
        {...props}
      >
        {label && (
          <label
            id={labelId}
            htmlFor={inputId}
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font || "sans-serif",
              }),
              letterSpacing: ".2em",
              color: V.pri || "#6CFF9A",
              margin: "4px 0 2px",
              cursor: "pointer",
              ...labelStyle,
            }}
          >
            {label}
            {required && (
              <span
                aria-hidden="true"
                style={{ color: V.err || "#CF6679", marginLeft: "2px" }}
              >
                {" "}
                *
              </span>
            )}
          </label>
        )}

        {renderedChildren}

        {descText && (
          <div
            id={descId}
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.3",
                family: t.font || "sans-serif",
              }),
              color: V.ink2 || "#A7C8BC",
              marginTop: "2px",
            }}
          >
            {descText}
          </div>
        )}

        <div
          id={liveErrorId}
          role={formattedError ? "alert" : undefined}
          aria-live="assertive"
          aria-atomic="true"
          data-form-field-error="true"
          style={
            formattedError
              ? {
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.3",
                    family: t.font || "sans-serif",
                  }),
                  color: V.err || "#CF6679",
                  marginTop: "2px",
                }
              : { minHeight: 0 }
          }
        >
          {formattedError}
        </div>
      </div>
    </FormFieldContext.Provider>
  );
}

export default FormField;
