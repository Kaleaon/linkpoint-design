import { forwardRef, useContext } from "react";
import { FormFieldContext } from "./FormField.jsx";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { stargateChamferStyle } from "../theme/look.js";

const FALLBACK_V = {
  surf: "var(--ktheme-surf, #0E1719)",
  ink: "var(--ktheme-ink, #E5F4EE)",
  outv: "var(--ktheme-outv, #2D4549)",
  err: "var(--ktheme-err, #CF6679)",
  rs: "var(--ktheme-rs, 4px)",
};

const FormSelect = forwardRef(function FormSelect(
  {
    id: idProp,
    "aria-describedby": ariaDescribedByProp,
    "aria-invalid": ariaInvalidProp,
    "aria-errormessage": ariaErrorMessageProp,
    disabled = false,
    style,
    className = "",
    children,
    ...props
  },
  ref
) {
  const fieldCtx = useContext(FormFieldContext);
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = ctx?.V || FALLBACK_V;
  const t = ctx?.t || { font: "var(--ktheme-font, system-ui, sans-serif)" };

  const id = idProp || fieldCtx?.id;
  const ariaDescribedBy = ariaDescribedByProp || fieldCtx?.ariaDescribedBy;
  const ariaInvalid =
    ariaInvalidProp !== undefined ? ariaInvalidProp : fieldCtx?.ariaInvalid;
  const ariaErrorMessage = ariaErrorMessageProp || fieldCtx?.ariaErrorMessage;

  const borderColor = ariaInvalid
    ? V.err || FALLBACK_V.err
    : V.outv || FALLBACK_V.outv;
  const stargateChamfer = stargateChamferStyle(V, {
    layoutId: ctx?.layoutId,
    LK: ctx?.LK,
    variant: "compact",
  });

  return (
    <select
      ref={ref}
      id={id}
      disabled={disabled}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid}
      aria-errormessage={ariaErrorMessage}
      data-form-select="true"
      data-stargate-chamfer={stargateChamfer.clipPath ? "true" : undefined}
      className={`form-select ${className}`.trim()}
      style={{
        background: V.surf || FALLBACK_V.surf,
        color: V.ink || FALLBACK_V.ink,
        border: `1px solid ${borderColor}`,
        borderRadius: V.rs ?? FALLBACK_V.rs,
        ...createTypographyStyle({
          weight: "400",
          size: "var(--ktheme-font-size-small, 12px)",
          lineHeight: "1.2",
          family: t.font || "sans-serif",
        }),
        padding: "0 8px",
        minHeight: "36px",
        boxSizing: "border-box",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        ...stargateChamfer,
        ...style,
      }}
      {...props}
    >
      {children}
    </select>
  );
});

export default FormSelect;
