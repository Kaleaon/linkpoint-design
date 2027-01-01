import { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import ActionButton from "./ActionButton.jsx";

function normalizeOption(option) {
  if (typeof option === "string" || typeof option === "number") {
    return { value: option, label: String(option) };
  }
  return option;
}

export function TogglePillGroup({
  options = [],
  value,
  onChange = () => {},
  ariaLabel,
  "aria-label": ariaLabelProp,
  compact = false,
  equalWidth = false,
  wrap = true,
  gap,
  buttonStyle,
  style,
  className = "",
  ...rest
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const LK = ctx?.LK || {};
  const resolvedAriaLabel = ariaLabel || ariaLabelProp;
  const resolvedGap = gap ?? LK?.gap ?? "var(--ktheme-gap, 8px)";

  return (
    <div
      role="group"
      aria-label={resolvedAriaLabel}
      data-toggle-pill-group="true"
      className={className || undefined}
      style={{
        display: "flex",
        flexWrap: wrap ? "wrap" : "nowrap",
        gap: resolvedGap,
        ...(wrap ? null : { overflowX: "auto" }),
        ...style,
      }}
      {...rest}
    >
      {options.map((rawOption) => {
        const option = normalizeOption(rawOption);
        const active = option.value === value;
        const resolvedButtonStyle =
          typeof buttonStyle === "function"
            ? buttonStyle(option, active)
            : buttonStyle;

        return (
          <ActionButton
            key={String(option.value)}
            compact={compact}
            flex={equalWidth ? 1 : undefined}
            pressed={active}
            disabled={option.disabled}
            label={option.ariaLabel}
            data-testid={option.testId}
            onClick={() => onChange(option.value, option)}
            style={{
              ...resolvedButtonStyle,
              ...option.style,
            }}
          >
            {option.label}
          </ActionButton>
        );
      })}
    </div>
  );
}

export default TogglePillGroup;
