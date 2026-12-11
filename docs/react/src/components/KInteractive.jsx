import React, { useId } from "react";

const SR_ONLY_STYLE = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};

export function normalizeLabelText(text) {
  if (typeof text !== "string") return "";
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractVisibleText(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractVisibleText).filter(Boolean).join(" ");
  }
  if (React.isValidElement(node)) {
    const ariaHidden = node.props?.["aria-hidden"];
    if (ariaHidden === true || ariaHidden === "true") {
      return "";
    }
    if (node.type === "svg") {
      return "";
    }
    return extractVisibleText(node.props?.children);
  }
  return "";
}

function isDevMode() {
  if (typeof process !== "undefined" && process.env) {
    return process.env.NODE_ENV !== "production";
  }
  return Boolean(import.meta?.env?.DEV);
}

export const KInteractive = React.forwardRef(function KInteractive(
  {
    as: Component = "button",
    onClick,
    onKeyDown,
    children,
    label,
    description,
    role,
    tabIndex,
    disabled = false,
    className = "",
    style,
    type,
    "aria-label": ariaLabelProp,
    "aria-describedby": ariaDescribedByProp,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const isButton = Component === "button";
  const buttonType = isButton ? type || "button" : undefined;

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (onKeyDown) onKeyDown(e);
    if (
      !e.defaultPrevented &&
      (e.key === "Enter" || e.key === " " || e.key === "Spacebar")
    ) {
      e.preventDefault();
      if (onClick) onClick(e);
    }
  };

  const handleClick = (e) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    if (onClick) onClick(e);
  };

  const combinedClassName = `k-interactive ${className}`.trim();
  const ariaLabel = label || ariaLabelProp;
  const descriptionId = description ? `k-desc-${generatedId}` : undefined;
  const ariaDescribedBy =
    [ariaDescribedByProp, descriptionId].filter(Boolean).join(" ") || undefined;

  if (isDevMode() && ariaLabel) {
    const visibleText = extractVisibleText(children);
    const normalizedVisible = normalizeLabelText(visibleText);
    const normalizedName = normalizeLabelText(ariaLabel);
    if (normalizedVisible && !normalizedName.includes(normalizedVisible)) {
      console.warn(
        `[KInteractive] WCAG 2.2 SC 2.5.3 (Label in Name): accessible name "${ariaLabel}" does not contain visible text "${visibleText.trim()}". Start aria-label/label with the visible text or use the description prop for secondary hints.`
      );
    }
  }

  const element = (
    <Component
      ref={ref}
      type={buttonType}
      role={isButton ? role : role || "button"}
      tabIndex={disabled ? -1 : tabIndex ?? 0}
      disabled={isButton ? disabled : undefined}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-disabled={disabled ? true : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={combinedClassName}
      style={style}
      {...props}
    >
      {children}
    </Component>
  );

  if (!description) {
    return element;
  }

  return (
    <>
      {element}
      <span id={descriptionId} style={SR_ONLY_STYLE}>
        {description}
      </span>
    </>
  );
});

export function KButton({ children, ...props }) {
  return (
    <KInteractive as="button" type="button" {...props}>
      {children}
    </KInteractive>
  );
}

export default KInteractive;
