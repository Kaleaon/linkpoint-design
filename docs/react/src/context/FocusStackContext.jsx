import { createContext, useContext, useRef, useCallback } from "react";

const FocusStackContext = createContext(null);

const fallbackActivePopups = new Set();

const FALLBACK_FOCUS_STACK = {
  pushTrigger: () => {},
  popTrigger: () => null,
  restoreFocus: () => false,
  registerPortal: () => {},
  unregisterPortal: () => {},
  isTopPortal: () => fallbackActivePopups.size === 0,
  registerPopup: (id) => {
    if (!id) return;
    fallbackActivePopups.delete(id);
    fallbackActivePopups.add(id);
  },
  unregisterPopup: (id) => {
    if (!id) return;
    fallbackActivePopups.delete(id);
  },
  hasActivePopup: () => fallbackActivePopups.size > 0,
  isTopPopup: (id) => {
    if (!id || fallbackActivePopups.size === 0) return true;
    let lastId = null;
    for (const key of fallbackActivePopups) {
      lastId = key;
    }
    return lastId === id;
  },
  activeCount: 0,
};

export function FocusStackProvider({ children }) {
  const triggerStackRef = useRef([]);
  const activePortalsRef = useRef(new Map());
  const activePopupsRef = useRef(new Set());

  const updateBackgroundState = useCallback(() => {
    const appRoot =
      document.getElementById("app-root") || document.getElementById("root");
    if (!appRoot) return;

    let hasModal = false;
    for (const portal of activePortalsRef.current.values()) {
      if (portal.isModal) {
        hasModal = true;
        break;
      }
    }

    if (hasModal) {
      appRoot.setAttribute("aria-hidden", "true");
      appRoot.setAttribute("inert", "");
    } else {
      appRoot.removeAttribute("aria-hidden");
      appRoot.removeAttribute("inert");
    }
  }, []);

  const pushTrigger = useCallback((triggerElement) => {
    const el =
      triggerElement ||
      (typeof document !== "undefined" ? document.activeElement : null);
    if (el && el !== document.body) {
      triggerStackRef.current.push(el);
    }
  }, []);

  const popTrigger = useCallback(() => {
    return triggerStackRef.current.pop();
  }, []);

  const restoreFocus = useCallback((preferredEl) => {
    const target = preferredEl || triggerStackRef.current.pop();
    if (
      target &&
      typeof target.focus === "function" &&
      document.body.contains(target)
    ) {
      try {
        target.focus();
        return true;
      } catch (_) {
        // Ignore focus errors
      }
    }

    // Fallback: search for active taskbar buttons or focusable elements
    if (typeof document !== "undefined") {
      const taskbarBtn = document.querySelector(
        'div[role="button"][tabindex="0"], button:not([disabled]), [tabindex="0"]'
      );
      if (
        taskbarBtn &&
        typeof taskbarBtn.focus === "function" &&
        document.body.contains(taskbarBtn)
      ) {
        try {
          taskbarBtn.focus();
          return true;
        } catch (_) {
          // Ignore focus errors
        }
      }
    }
    return false;
  }, []);

  const registerPortal = useCallback(
    (id, triggerElement, isModal = true) => {
      if (!id) return;
      activePortalsRef.current.set(id, { triggerElement, isModal });
      pushTrigger(triggerElement);
      updateBackgroundState();
    },
    [pushTrigger, updateBackgroundState]
  );

  const unregisterPortal = useCallback(
    (id, preferredTrigger) => {
      if (!id) return;
      const wasActive = activePortalsRef.current.has(id);
      activePortalsRef.current.delete(id);
      updateBackgroundState();
      if (wasActive) {
        restoreFocus(preferredTrigger);
      }
    },
    [updateBackgroundState, restoreFocus]
  );

  const registerPopup = useCallback((id) => {
    if (!id) return;
    activePopupsRef.current.delete(id);
    activePopupsRef.current.add(id);
  }, []);

  const unregisterPopup = useCallback((id) => {
    if (!id) return;
    activePopupsRef.current.delete(id);
  }, []);

  const hasActivePopup = useCallback(() => {
    return activePopupsRef.current.size > 0;
  }, []);

  const isTopPopup = useCallback((id) => {
    if (!id || activePopupsRef.current.size === 0) return true;
    let lastId = null;
    for (const key of activePopupsRef.current) {
      lastId = key;
    }
    return lastId === id;
  }, []);

  const isTopPortal = useCallback((id) => {
    if (activePopupsRef.current.size > 0) return false;
    if (!id || activePortalsRef.current.size === 0) return true;
    let lastId = null;
    for (const key of activePortalsRef.current.keys()) {
      lastId = key;
    }
    return lastId === id;
  }, []);

  const value = {
    pushTrigger,
    popTrigger,
    restoreFocus,
    registerPortal,
    unregisterPortal,
    isTopPortal,
    registerPopup,
    unregisterPopup,
    hasActivePopup,
    isTopPopup,
    activeCount: activePortalsRef.current.size,
  };

  return (
    <FocusStackContext.Provider value={value}>
      {children}
    </FocusStackContext.Provider>
  );
}

export function useFocusStack() {
  const context = useContext(FocusStackContext);
  if (!context) {
    // Graceful fallback if component is used outside FocusStackProvider
    return FALLBACK_FOCUS_STACK;
  }
  return context;
}
