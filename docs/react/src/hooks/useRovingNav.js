import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Shared roving-tabindex navigation hook for horizontal and vertical <nav>
 * button lists. Keeps a single tab stop (tabIndex=0) inside the list while
 * Arrow keys, Home, and End move focus without trapping Tab navigation.
 */
export function useRovingNav({
  count,
  activeIndex = -1,
  orientation = "horizontal",
  wrap = true,
  onNavigate,
} = {}) {
  const itemRefs = useRef([]);
  const [focusedIndex, setFocusedIndex] = useState(() => {
    if (activeIndex >= 0 && activeIndex < count) return activeIndex;
    return 0;
  });

  useEffect(() => {
    if (activeIndex >= 0 && activeIndex < count) {
      setFocusedIndex(activeIndex);
    } else if (count > 0) {
      setFocusedIndex((prev) =>
        prev >= count ? count - 1 : prev < 0 ? 0 : prev
      );
    } else {
      setFocusedIndex(0);
    }
  }, [activeIndex, count]);

  const setItemRef = useCallback(
    (index) => (el) => {
      itemRefs.current[index] = el;
    },
    []
  );

  const focusItem = useCallback((index) => {
    setFocusedIndex(index);
    const el = itemRefs.current[index];
    if (el && typeof el.focus === "function") {
      el.focus();
    }
  }, []);

  const handleKeyDown = useCallback(
    (index, e) => {
      if (count <= 0) return;

      const isHorizontal = orientation === "horizontal";
      const nextKey = isHorizontal ? "ArrowRight" : "ArrowDown";
      const prevKey = isHorizontal ? "ArrowLeft" : "ArrowUp";
      let nextIndex = null;

      if (e.key === nextKey) {
        nextIndex = wrap ? (index + 1) % count : Math.min(index + 1, count - 1);
      } else if (e.key === prevKey) {
        nextIndex = wrap ? (index - 1 + count) % count : Math.max(index - 1, 0);
      } else if (e.key === "Home") {
        nextIndex = 0;
      } else if (e.key === "End") {
        nextIndex = count - 1;
      }

      if (nextIndex !== null) {
        e.preventDefault();
        focusItem(nextIndex);
        if (onNavigate) {
          onNavigate(nextIndex, e.key);
        }
      }
    },
    [count, orientation, wrap, focusItem, onNavigate]
  );

  const getTabIndex = useCallback(
    (index) => {
      const safeFocused =
        count > 0 ? Math.min(Math.max(focusedIndex, 0), count - 1) : 0;
      return index === safeFocused ? 0 : -1;
    },
    [focusedIndex, count]
  );

  return {
    itemRefs,
    focusedIndex,
    setFocusedIndex,
    setItemRef,
    focusItem,
    handleKeyDown,
    getTabIndex,
  };
}

export default useRovingNav;
