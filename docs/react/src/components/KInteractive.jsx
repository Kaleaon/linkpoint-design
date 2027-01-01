import React, { useEffect, useRef } from "react";

const isActivationKey = (key) =>
  key === "Enter" || key === " " || key === "Spacebar";

export const KInteractive = React.forwardRef(function KInteractive(
  {
    as: Component = "button",
    onClick,
    onKeyDown,
    onKeyUp,
    onBlur,
    onMouseDown,
    onMouseUp,
    onMouseLeave,
    onTouchStart,
    onTouchEnd,
    onTouchCancel,
    onPressStart,
    onPressEnd,
    children,
    label,
    role,
    tabIndex,
    disabled = false,
    current,
    className = "",
    style,
    type,
    targetSize,
    ...props
  },
  ref
) {
  const isButton = Component === "button";
  const buttonType = isButton ? type || "button" : undefined;
  const hasPressHold = Boolean(onPressStart || onPressEnd);

  const isPressedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current) {
        clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  const clearSuppressTimer = () => {
    if (suppressTimerRef.current) {
      clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
  };

  const startPress = (e) => {
    clearSuppressTimer();
    isPressedRef.current = true;
    suppressClickRef.current = true;
    if (onPressStart) onPressStart(e);
  };

  const endPress = (e) => {
    if (!isPressedRef.current) return;
    isPressedRef.current = false;
    clearSuppressTimer();
    suppressTimerRef.current = setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 0);
    if (onPressEnd) onPressEnd(e);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (onKeyDown) onKeyDown(e);
    if (!e.defaultPrevented && isActivationKey(e.key)) {
      e.preventDefault();
      if (hasPressHold) {
        if (!e.repeat) {
          startPress(e);
        }
      } else if (onClick) {
        onClick(e);
      }
    }
  };

  const handleKeyUp = (e) => {
    if (disabled && !isPressedRef.current) return;
    if (onKeyUp) onKeyUp(e);
    if (hasPressHold && !e.defaultPrevented && isActivationKey(e.key)) {
      e.preventDefault();
      endPress(e);
    }
  };

  const handleBlur = (e) => {
    if (onBlur) onBlur(e);
    if (hasPressHold && isPressedRef.current) {
      endPress(e);
    }
  };

  const handleMouseDown = (e) => {
    if (disabled) return;
    if (onMouseDown) onMouseDown(e);
    if (!e.defaultPrevented && (e.button === undefined || e.button === 0)) {
      startPress(e);
    }
  };

  const handleMouseUp = (e) => {
    if (disabled && !isPressedRef.current) return;
    if (onMouseUp) onMouseUp(e);
    if (!e.defaultPrevented) {
      endPress(e);
    }
  };

  const handleMouseLeave = (e) => {
    if (onMouseLeave) onMouseLeave(e);
    if (isPressedRef.current) {
      endPress(e);
    }
  };

  const handleTouchStart = (e) => {
    if (disabled) return;
    if (onTouchStart) onTouchStart(e);
    if (!e.defaultPrevented) {
      startPress(e);
    }
  };

  const handleTouchEnd = (e) => {
    if (disabled && !isPressedRef.current) return;
    if (onTouchEnd) onTouchEnd(e);
    if (!e.defaultPrevented) {
      endPress(e);
    }
  };

  const handleTouchCancel = (e) => {
    if (onTouchCancel) onTouchCancel(e);
    if (isPressedRef.current) {
      endPress(e);
    }
  };

  const handleClick = (e) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    if (onClick) {
      onClick(e);
      return;
    }
    if (hasPressHold) {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        clearSuppressTimer();
        return;
      }
      if (onPressStart) onPressStart(e);
      if (onPressEnd) onPressEnd(e);
    }
  };

  const combinedClassName = `k-interactive ${className}`.trim();
  const ariaLabel = label || props["aria-label"];
  const ariaCurrent =
    current !== undefined
      ? current === true
        ? "true"
        : current || undefined
      : props["aria-current"];

  const holdProps = hasPressHold
    ? {
        onKeyUp: handleKeyUp,
        onBlur: handleBlur,
        onMouseDown: handleMouseDown,
        onMouseUp: handleMouseUp,
        onMouseLeave: handleMouseLeave,
        onTouchStart: handleTouchStart,
        onTouchEnd: handleTouchEnd,
        onTouchCancel: handleTouchCancel,
      }
    : {
        onKeyUp,
        onBlur,
        onMouseDown,
        onMouseUp,
        onMouseLeave,
        onTouchStart,
        onTouchEnd,
        onTouchCancel,
      };

  return (
    <Component
      ref={ref}
      type={buttonType}
      role={isButton ? role : role || "button"}
      tabIndex={disabled ? -1 : tabIndex ?? 0}
      disabled={isButton ? disabled : undefined}
      aria-label={ariaLabel}
      aria-current={ariaCurrent}
      aria-disabled={disabled ? true : undefined}
      data-current={ariaCurrent ? String(ariaCurrent) : undefined}
      data-target-size={targetSize === "inline" ? "inline" : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      {...holdProps}
      className={combinedClassName}
      style={style}
      {...props}
    >
      {children}
    </Component>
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
