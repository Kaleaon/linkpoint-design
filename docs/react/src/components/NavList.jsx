import { createContext, useContext } from "react";
import KInteractive from "./KInteractive.jsx";
import { useRovingNav } from "../hooks/useRovingNav.js";

const NavListContext = createContext(null);

export function useNavListContext() {
  return useContext(NavListContext);
}

/**
 * Semantic <nav> list primitive with roving tabindex and keyboard arrow/Home/End
 * support, built on KInteractive buttons and aria-current.
 */
export function NavList({
  count,
  activeIndex = -1,
  orientation = "horizontal",
  wrap = true,
  onNavigate,
  ariaLabel,
  "aria-label": ariaLabelProp,
  as: Component = "nav",
  style,
  className,
  children,
  ...props
}) {
  const roving = useRovingNav({
    count,
    activeIndex,
    orientation,
    wrap,
    onNavigate,
  });

  const resolvedLabel = ariaLabelProp || ariaLabel;

  return (
    <NavListContext.Provider value={roving}>
      <Component
        aria-label={resolvedLabel}
        style={style}
        className={className}
        {...props}
      >
        {children}
      </Component>
    </NavListContext.Provider>
  );
}

export function NavListItem({
  index,
  active = false,
  currentType = "page",
  onKeyDown,
  onFocus,
  itemRef,
  children,
  ...props
}) {
  const nav = useNavListContext();

  const handleRef = (el) => {
    if (nav) {
      nav.setItemRef(index)(el);
    }
    if (typeof itemRef === "function") {
      itemRef(el);
    } else if (itemRef && typeof itemRef === "object") {
      itemRef.current = el;
    }
  };

  const handleKeyDown = (e) => {
    onKeyDown?.(e);
    if (!e.defaultPrevented && nav) {
      nav.handleKeyDown(index, e);
    }
  };

  const handleFocus = (e) => {
    onFocus?.(e);
    if (nav) {
      nav.setFocusedIndex(index);
    }
  };

  return (
    <KInteractive
      as="button"
      ref={handleRef}
      aria-current={active ? currentType : undefined}
      tabIndex={nav ? nav.getTabIndex(index) : 0}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      {...props}
    >
      {children}
    </KInteractive>
  );
}

NavList.Item = NavListItem;

export default NavList;
