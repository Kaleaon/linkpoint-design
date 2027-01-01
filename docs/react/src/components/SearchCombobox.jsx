import { useEffect, useRef } from "react";
import FormInput from "./FormInput.jsx";
import Icon from "./Icon.jsx";
import { useAppActions } from "../context/AppContext.jsx";

/**
 * Reusable SearchFilter (aliased as SearchCombobox for backwards compatibility)
 * implementing a semantic <search role="search"> landmark with a native
 * <input type="search"> control, optional accessible clear button, Escape key
 * clearing, and debounced live-region announcements.
 *
 * WCAG 2.2 SC 1.3.1 (Info and Relationships): https://www.w3.org/TR/WCAG22/#info-and-relationships
 * WCAG 2.2 SC 2.1.1 (Keyboard): https://www.w3.org/TR/WCAG22/#keyboard
 * WCAG 2.2 SC 4.1.2 (Name, Role, Value): https://www.w3.org/TR/WCAG22/#name-role-value
 * WCAG 2.2 SC 4.1.3 (Status Messages): https://www.w3.org/TR/WCAG22/#status-messages
 */
export function SearchFilter({
  id,
  value = "",
  onChange,
  onClear,
  onKeyDown,
  placeholder,
  ariaLabel,
  landmarkLabel,
  clearable,
  clearLabel = "Clear search",
  controlsId,
  popupRole = "listbox",
  activeDescendantId,
  expanded,
  resultCount = 0,
  itemLabel = "results",
  style,
  containerStyle,
  ...props
}) {
  const actions = useAppActions();
  const inputRef = useRef(null);
  const initialRef = useRef(true);
  const stringValue = value ?? "";
  const prevTrimmedRef = useRef(stringValue.trim());

  useEffect(() => {
    const trimmed = stringValue.trim();
    if (initialRef.current) {
      initialRef.current = false;
      prevTrimmedRef.current = trimmed;
      return;
    }

    const hadQuery = prevTrimmedRef.current.length > 0;
    prevTrimmedRef.current = trimmed;

    const timer = setTimeout(() => {
      if (trimmed.length > 0) {
        const msg =
          resultCount === 0
            ? `No matching ${itemLabel} found`
            : `${resultCount} matching ${itemLabel} found`;
        actions?.announce?.(msg);
      } else if (hadQuery) {
        actions?.announce?.("Search filter cleared");
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [stringValue, resultCount, itemLabel, actions]);

  const isCombobox = expanded !== undefined || activeDescendantId !== undefined;
  const isClearable =
    clearable !== undefined ? Boolean(clearable) : !isCombobox;

  const restInputProps = { ...props };
  const targetAriaLabel = ariaLabel || restInputProps["aria-label"];
  const targetControlsId = controlsId || restInputProps["aria-controls"];
  const targetActiveDescendant =
    activeDescendantId !== undefined
      ? activeDescendantId
      : restInputProps["aria-activedescendant"];

  delete restInputProps.controlsId;
  delete restInputProps.activeDescendantId;
  delete restInputProps.expanded;
  delete restInputProps["aria-label"];
  delete restInputProps["aria-controls"];
  delete restInputProps["aria-autocomplete"];
  delete restInputProps["aria-expanded"];
  delete restInputProps["aria-activedescendant"];
  delete restInputProps.role;

  const candidateLandmarkLabel = itemLabel ? `Search ${itemLabel}` : "Search";
  const resolvedLandmarkLabel =
    landmarkLabel ||
    (candidateLandmarkLabel !== targetAriaLabel
      ? candidateLandmarkLabel
      : `${targetAriaLabel || "Search"} landmark`);
  const hasValue = stringValue.length > 0;

  const handleClear = () => {
    if (onClear) {
      onClear();
    } else if (onChange) {
      onChange({ target: { value: "" }, currentTarget: { value: "" } });
    }
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    onKeyDown?.(e);
    if (!e.defaultPrevented && isClearable && e.key === "Escape" && hasValue) {
      e.preventDefault();
      handleClear();
    }
  };

  const comboboxAriaProps = isCombobox
    ? {
        role: "combobox",
        "aria-autocomplete": "list",
        "aria-haspopup": popupRole,
        "aria-expanded": Boolean(expanded),
        "aria-controls": targetControlsId,
        "aria-activedescendant": targetActiveDescendant || undefined,
      }
    : {};

  return (
    <search
      role="search"
      aria-label={resolvedLandmarkLabel}
      style={{
        flex: 1,
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        gap: "6px",
        ...containerStyle,
      }}
    >
      <FormInput
        ref={inputRef}
        id={id}
        type="search"
        aria-label={targetAriaLabel}
        value={stringValue}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        style={{
          flex: 1,
          minWidth: 0,
          ...style,
        }}
        {...comboboxAriaProps}
        {...restInputProps}
      />
      {isClearable && hasValue ? (
        <button
          type="button"
          onClick={handleClear}
          aria-label={clearLabel}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "none",
            color: "var(--ktheme-ink2, currentColor)",
            cursor: "pointer",
            padding: "4px",
            minWidth: "24px",
            minHeight: "24px",
            borderRadius: "var(--ktheme-rs, 4px)",
            flexShrink: 0,
          }}
        >
          <Icon name="x" size={14} aria-hidden="true" />
        </button>
      ) : null}
    </search>
  );
}

export { SearchFilter as SearchCombobox };
export default SearchFilter;
