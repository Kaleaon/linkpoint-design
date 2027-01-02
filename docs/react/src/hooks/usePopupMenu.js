import { useState, useRef, useCallback, useEffect, useId } from "react";
import { useFocusStack } from "../context/FocusStackContext.jsx";

const defaultIsItemDisabled = (item) => Boolean(item && item.disabled);

/**
 * Finds the first non-disabled index in a menu item list.
 * Returns -1 if no enabled items exist.
 */
export function getFirstEnabledIndex(
  items = [],
  isItemDisabled = defaultIsItemDisabled
) {
  for (let i = 0; i < items.length; i += 1) {
    if (!isItemDisabled(items[i], i)) {
      return i;
    }
  }
  return -1;
}

/**
 * Finds the last non-disabled index in a menu item list.
 * Returns -1 if no enabled items exist.
 */
export function getLastEnabledIndex(
  items = [],
  isItemDisabled = defaultIsItemDisabled
) {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (!isItemDisabled(items[i], i)) {
      return i;
    }
  }
  return -1;
}

/**
 * Finds the next or previous non-disabled index with boundary wrapping.
 * Returns -1 if no enabled items exist.
 */
export function getNextEnabledIndex(
  items = [],
  currentIndex = -1,
  direction = 1,
  isItemDisabled = defaultIsItemDisabled
) {
  const count = items.length;
  if (count <= 0) return -1;

  const step = direction >= 0 ? 1 : -1;
  const start =
    currentIndex >= 0 && currentIndex < count
      ? currentIndex
      : step > 0
        ? -1
        : 0;

  for (let offset = 1; offset <= count; offset += 1) {
    const candidate = (((start + step * offset) % count) + count) % count;
    if (!isItemDisabled(items[candidate], candidate)) {
      return candidate;
    }
  }
  return -1;
}

/**
 * Shared vertical menu keyboard handler for ArrowDown, ArrowUp, Home, End,
 * and Escape. Used by both usePopupMenu and useMenuNavigation.
 *
 * @returns {boolean} true if the key event was handled
 */
export function handleVerticalMenuKeyDown(
  e,
  {
    items = [],
    currentIndex = -1,
    isItemDisabled = defaultIsItemDisabled,
    onFocusIndex,
    onClose,
  } = {}
) {
  switch (e.key) {
    case "ArrowDown": {
      const nextIndex = getNextEnabledIndex(
        items,
        currentIndex,
        1,
        isItemDisabled
      );
      e.preventDefault();
      e.stopPropagation();
      if (nextIndex !== -1 && typeof onFocusIndex === "function") {
        onFocusIndex(nextIndex);
      }
      return true;
    }

    case "ArrowUp": {
      const prevIndex = getNextEnabledIndex(
        items,
        currentIndex,
        -1,
        isItemDisabled
      );
      e.preventDefault();
      e.stopPropagation();
      if (prevIndex !== -1 && typeof onFocusIndex === "function") {
        onFocusIndex(prevIndex);
      }
      return true;
    }

    case "Home": {
      const firstIndex = getFirstEnabledIndex(items, isItemDisabled);
      e.preventDefault();
      e.stopPropagation();
      if (firstIndex !== -1 && typeof onFocusIndex === "function") {
        onFocusIndex(firstIndex);
      }
      return true;
    }

    case "End": {
      const lastIndex = getLastEnabledIndex(items, isItemDisabled);
      e.preventDefault();
      e.stopPropagation();
      if (lastIndex !== -1 && typeof onFocusIndex === "function") {
        onFocusIndex(lastIndex);
      }
      return true;
    }

    case "Escape":
    case "Esc": {
      e.preventDefault();
      e.stopPropagation();
      if (typeof onClose === "function") {
        onClose();
      }
      return true;
    }

    default:
      return false;
  }
}

/**
 * Reusable WAI-ARIA popup menu hook for standalone menu buttons and inline
 * action menus (e.g. Chat moderation menu).
 *
 * Supports:
 * - Trigger ARIA wiring (aria-haspopup="menu", aria-expanded, aria-controls)
 * - Menu ARIA wiring (id, role="menu", aria-label / aria-labelledby)
 * - Vertical roving focus (ArrowDown, ArrowUp, Home, End) skipping disabled items
 * - Escape dismissal with stopPropagation and focus restoration to trigger
 * - Enter / Space item activation
 */
export function usePopupMenu({
  isOpen: controlledOpen,
  onOpenChange,
  items = [],
  isItemDisabled = defaultIsItemDisabled,
  onSelect,
  menuId: providedMenuId,
  ariaLabel,
  ariaLabelledby,
  restoreFocusOnClose = true,
  closeOnOutsideClick = true,
} = {}) {
  const generatedId = useId();
  const menuId = providedMenuId || `popup-menu-${generatedId}`;
  const { registerPopup, unregisterPopup, isTopPopup } = useFocusStack();

  const isControlled = controlledOpen !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpen = isControlled ? Boolean(controlledOpen) : uncontrolledOpen;

  const [focusedIndex, setFocusedIndex] = useState(-1);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const itemRefs = useRef([]);
  const pendingFocusTargetRef = useRef(null);
  const prevOpenRef = useRef(isOpen);

  const setOpen = useCallback(
    (nextOpen) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen);
      }
      if (typeof onOpenChange === "function") {
        onOpenChange(nextOpen);
      }
    },
    [isControlled, onOpenChange]
  );

  const focusTrigger = useCallback(() => {
    const el = triggerRef.current;
    if (
      el &&
      typeof el.focus === "function" &&
      (typeof document === "undefined" || document.body.contains(el))
    ) {
      el.focus();
    }
  }, []);

  const focusItemAt = useCallback((index) => {
    if (index < 0) return;
    setFocusedIndex(index);
    const el = itemRefs.current[index];
    if (el && typeof el.focus === "function") {
      el.focus();
    }
  }, []);

  const open = useCallback(
    (initialFocus = "first") => {
      pendingFocusTargetRef.current = initialFocus;
      setOpen(true);
    },
    [setOpen]
  );

  const close = useCallback(
    ({ restoreFocus = restoreFocusOnClose } = {}) => {
      pendingFocusTargetRef.current = null;
      setFocusedIndex(-1);
      setOpen(false);
      if (restoreFocus) {
        focusTrigger();
      }
    },
    [restoreFocusOnClose, setOpen, focusTrigger]
  );

  const toggle = useCallback(() => {
    if (isOpen) {
      close({ restoreFocus: true });
    } else {
      open("first");
    }
  }, [isOpen, close, open]);

  // Keep itemRefs array trimmed to current item count
  useEffect(() => {
    itemRefs.current = itemRefs.current.slice(0, items.length);
  }, [items.length]);

  // Focus initial enabled item when menu transitions from closed -> open
  useEffect(() => {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    if (!isOpen) {
      setFocusedIndex(-1);
      return;
    }

    if (!wasOpen || pendingFocusTargetRef.current) {
      const targetMode = pendingFocusTargetRef.current || "first";
      pendingFocusTargetRef.current = null;
      const targetIndex =
        targetMode === "last"
          ? getLastEnabledIndex(items, isItemDisabled)
          : getFirstEnabledIndex(items, isItemDisabled);

      if (targetIndex !== -1) {
        const targetEl = itemRefs.current[targetIndex];
        if (targetEl && typeof targetEl.focus === "function") {
          setFocusedIndex(targetIndex);
          targetEl.focus();
        } else {
          const timer = setTimeout(() => {
            const deferredEl = itemRefs.current[targetIndex];
            if (deferredEl && typeof deferredEl.focus === "function") {
              setFocusedIndex(targetIndex);
              deferredEl.focus();
            }
          }, 0);
          return () => clearTimeout(timer);
        }
      }
    }
  }, [isOpen, items, isItemDisabled]);

  // Register open popup menu with FocusStackContext so parent dialogs yield Escape
  useEffect(() => {
    if (!isOpen) return;
    registerPopup(menuId);
    return () => {
      unregisterPopup(menuId);
    };
  }, [isOpen, menuId, registerPopup, unregisterPopup]);

  // Handle Escape at window level while menu is open so Escape closes only this menu
  useEffect(() => {
    if (!isOpen) return;

    const handleWindowKeyDown = (e) => {
      if (e.key === "Escape" || e.key === "Esc") {
        if (e.defaultPrevented) return;
        if (!isTopPopup(menuId)) return;
        e.preventDefault();
        e.stopPropagation();
        close({ restoreFocus: true });
      }
    };

    window.addEventListener("keydown", handleWindowKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleWindowKeyDown, true);
    };
  }, [isOpen, menuId, isTopPopup, close]);

  // Dismiss on outside pointer/mouse interaction without stealing focus
  useEffect(() => {
    if (!isOpen || !closeOnOutsideClick) return;

    let dismissed = false;
    const handleOutsidePointerDown = (e) => {
      if (dismissed) return;
      const target = e.target;
      if (
        (menuRef.current && menuRef.current.contains(target)) ||
        (triggerRef.current && triggerRef.current.contains(target))
      ) {
        return;
      }
      dismissed = true;
      close({ restoreFocus: false });
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown, true);
    document.addEventListener("mousedown", handleOutsidePointerDown, true);
    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsidePointerDown,
        true
      );
      document.removeEventListener("mousedown", handleOutsidePointerDown, true);
    };
  }, [isOpen, closeOnOutsideClick, close]);

  const handleTriggerKeyDown = useCallback(
    (e) => {
      switch (e.key) {
        case "ArrowDown": {
          e.preventDefault();
          e.stopPropagation();
          if (!isOpen) {
            open("first");
          } else {
            const firstIdx = getFirstEnabledIndex(items, isItemDisabled);
            if (firstIdx !== -1) focusItemAt(firstIdx);
          }
          break;
        }
        case "ArrowUp": {
          e.preventDefault();
          e.stopPropagation();
          if (!isOpen) {
            open("last");
          } else {
            const lastIdx = getLastEnabledIndex(items, isItemDisabled);
            if (lastIdx !== -1) focusItemAt(lastIdx);
          }
          break;
        }
        case "Enter":
        case " ": {
          e.preventDefault();
          e.stopPropagation();
          toggle();
          break;
        }
        case "Escape":
        case "Esc": {
          if (isOpen) {
            e.preventDefault();
            e.stopPropagation();
            close({ restoreFocus: true });
          }
          break;
        }
        default:
          break;
      }
    },
    [isOpen, open, items, isItemDisabled, focusItemAt, toggle, close]
  );

  const handleMenuKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        e.stopPropagation();
        close({ restoreFocus: true });
      }
    },
    [close]
  );

  const handleItemKeyDown = useCallback(
    (e, index, item) => {
      if (
        handleVerticalMenuKeyDown(e, {
          items,
          currentIndex: index,
          isItemDisabled,
          onFocusIndex: focusItemAt,
          onClose: () => close({ restoreFocus: true }),
        })
      ) {
        return;
      }

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        if (!isItemDisabled(item, index)) {
          if (typeof onSelect === "function") {
            onSelect(item, index);
          }
          close({ restoreFocus: restoreFocusOnClose });
        }
        return;
      }

      if (e.key === "Tab") {
        close({ restoreFocus: false });
      }
    },
    [items, isItemDisabled, focusItemAt, close, onSelect, restoreFocusOnClose]
  );

  const getTriggerProps = useCallback(
    (overrides = {}) => {
      const {
        onClick: userOnClick,
        onKeyDown: userOnKeyDown,
        ...rest
      } = overrides;
      return {
        ref: triggerRef,
        "aria-haspopup": "menu",
        "aria-expanded": isOpen,
        "aria-controls": menuId,
        onClick: (e) => {
          if (typeof userOnClick === "function") {
            userOnClick(e);
          }
          if (!e.defaultPrevented) {
            toggle();
          }
        },
        onKeyDown: (e) => {
          if (typeof userOnKeyDown === "function") {
            userOnKeyDown(e);
          }
          if (!e.defaultPrevented) {
            handleTriggerKeyDown(e);
          }
        },
        ...rest,
      };
    },
    [isOpen, menuId, toggle, handleTriggerKeyDown]
  );

  const getMenuProps = useCallback(
    (overrides = {}) => {
      const { onKeyDown: userOnKeyDown, ...rest } = overrides;
      return {
        ref: menuRef,
        id: menuId,
        role: "menu",
        "aria-label": ariaLabel,
        "aria-labelledby": ariaLabelledby,
        onKeyDown: (e) => {
          if (typeof userOnKeyDown === "function") {
            userOnKeyDown(e);
          }
          if (!e.defaultPrevented) {
            handleMenuKeyDown(e);
          }
        },
        ...rest,
      };
    },
    [menuId, ariaLabel, ariaLabelledby, handleMenuKeyDown]
  );

  const getItemProps = useCallback(
    (index, item, overrides = {}) => {
      const disabled = isItemDisabled(item, index);
      const {
        onClick: userOnClick,
        onKeyDown: userOnKeyDown,
        onMouseEnter: userOnMouseEnter,
        ...rest
      } = overrides;

      return {
        ref: (el) => {
          itemRefs.current[index] = el;
        },
        role: "menuitem",
        tabIndex: !disabled && focusedIndex === index ? 0 : -1,
        disabled,
        "aria-disabled": disabled ? true : undefined,
        onClick: (e) => {
          if (disabled) {
            e.preventDefault();
            return;
          }
          if (typeof userOnClick === "function") {
            userOnClick(e);
          }
          if (!e.defaultPrevented) {
            if (typeof onSelect === "function") {
              onSelect(item, index);
            }
            close({ restoreFocus: restoreFocusOnClose });
          }
        },
        onKeyDown: (e) => {
          if (typeof userOnKeyDown === "function") {
            userOnKeyDown(e);
          }
          if (!e.defaultPrevented) {
            handleItemKeyDown(e, index, item);
          }
        },
        onMouseEnter: (e) => {
          if (!disabled) {
            setFocusedIndex(index);
          }
          if (typeof userOnMouseEnter === "function") {
            userOnMouseEnter(e);
          }
        },
        ...rest,
      };
    },
    [
      isItemDisabled,
      focusedIndex,
      onSelect,
      close,
      restoreFocusOnClose,
      handleItemKeyDown,
    ]
  );

  return {
    isOpen,
    open,
    close,
    toggle,
    menuId,
    focusedIndex,
    setFocusedIndex,
    triggerRef,
    menuRef,
    getTriggerProps,
    getMenuProps,
    getItemProps,
  };
}

export default usePopupMenu;
