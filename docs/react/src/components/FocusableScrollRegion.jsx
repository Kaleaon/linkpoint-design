import React from "react";

const VERTICAL_SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
]);

const FocusableScrollRegion = React.forwardRef(function FocusableScrollRegion(
  { ariaLabel, className, style, onKeyDown, children, ...props },
  ref
) {
  const handleKeyDown = (e) => {
    if (VERTICAL_SCROLL_KEYS.has(e.key)) {
      e.stopPropagation();
    }
    if (onKeyDown) {
      onKeyDown(e);
    }
  };

  return (
    <div
      ref={ref}
      tabIndex={0}
      role="region"
      aria-label={ariaLabel}
      className={className}
      onKeyDown={handleKeyDown}
      style={{
        overflowY: "auto",
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
});

export default FocusableScrollRegion;
