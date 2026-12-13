import {
  createContext,
  useContext,
  useMemo,
  useEffect,
  useRef,
  useState,
} from "react";
import { useApp } from "./AppContext.jsx";
import {
  computeThemeTokens,
  computeThemeRuntime,
  createTypographyStyle,
} from "../theme/computeTheme.js";
import { intentReducer, THEME_INTENT_TYPES } from "../../../shared/eventBus.js";
import { sanitizeTheme } from "../theme/customTheme.js";

export { createTypographyStyle };

export const ThemeTokensContext = createContext(null);
export const ThemeRuntimeContext = createContext(null);
export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { state, actions } = useApp();
  const [syncedTheme, setSyncedTheme] = useState(null);

  const hasSyncedOverride =
    syncedTheme !== null &&
    syncedTheme.baseLayout === state.layout &&
    syncedTheme.basePalette === state.palette &&
    syncedTheme.baseCustomTheme === state.customTheme;

  const effectiveLayout = hasSyncedOverride ? syncedTheme.layout : state.layout;
  const effectivePalette = hasSyncedOverride
    ? syncedTheme.palette
    : state.palette;
  const effectiveCustomTheme = hasSyncedOverride
    ? syncedTheme.customTheme
    : state.customTheme;

  const effectiveThemeRef = useRef({
    layout: effectiveLayout,
    palette: effectivePalette,
    customTheme: effectiveCustomTheme,
    baseLayout: state.layout,
    basePalette: state.palette,
    baseCustomTheme: state.customTheme,
  });
  effectiveThemeRef.current = {
    layout: effectiveLayout,
    palette: effectivePalette,
    customTheme: effectiveCustomTheme,
    baseLayout: state.layout,
    basePalette: state.palette,
    baseCustomTheme: state.customTheme,
  };

  useEffect(() => {
    const bus = actions?.getEventBus?.();
    if (!bus || typeof bus.subscribe !== "function") {
      return undefined;
    }

    return bus.subscribe((intentEvent) => {
      if (!intentEvent || !THEME_INTENT_TYPES.has(intentEvent.type)) {
        return;
      }

      let normalizedEvent = intentEvent;
      if (intentEvent.type === "IMPORT_THEME") {
        const sanitized = sanitizeTheme(
          intentEvent.payload?.theme || intentEvent.payload?.customTheme
        );
        if (!sanitized) return;
        normalizedEvent = {
          ...intentEvent,
          payload: { ...(intentEvent.payload || {}), theme: sanitized },
        };
      }

      const current = effectiveThemeRef.current;
      const next = intentReducer(
        {
          layout: current.layout,
          palette: current.palette,
          customTheme: current.customTheme,
        },
        normalizedEvent
      );

      effectiveThemeRef.current = {
        ...current,
        layout: next.layout,
        palette: next.palette,
        customTheme: next.customTheme,
      };

      setSyncedTheme({
        baseLayout: current.baseLayout,
        basePalette: current.basePalette,
        baseCustomTheme: current.baseCustomTheme,
        layout: next.layout,
        palette: next.palette,
        customTheme: next.customTheme,
      });
    });
  }, [actions]);

  const effectiveState = useMemo(
    () =>
      hasSyncedOverride
        ? {
            ...state,
            layout: effectiveLayout,
            palette: effectivePalette,
            customTheme: effectiveCustomTheme,
          }
        : state,
    [
      hasSyncedOverride,
      state,
      effectiveLayout,
      effectivePalette,
      effectiveCustomTheme,
    ]
  );

  const tokens = useMemo(
    () => computeThemeTokens(effectiveState),
    [
      effectiveState.layout,
      effectiveState.palette,
      effectiveState.customTheme,
      effectiveState.dense,
    ]
  );

  const runtime = useMemo(
    () => computeThemeRuntime(effectiveState, actions.cf, tokens),
    [
      effectiveState.device,
      effectiveState.screen,
      effectiveState.cond,
      effectiveState.layout,
      effectiveState.palette,
      effectiveState.customTheme,
      actions.cf,
      tokens,
    ]
  );

  useEffect(() => {
    if (
      typeof document !== "undefined" &&
      document.documentElement &&
      tokens?.V
    ) {
      if (tokens.V.focusRing) {
        document.documentElement.style.setProperty(
          "--k-focus-ring",
          tokens.V.focusRing
        );
      }
      if (tokens.V.focusRingShadow) {
        document.documentElement.style.setProperty(
          "--k-focus-ring-shadow",
          tokens.V.focusRingShadow
        );
      }
      if (effectiveState.layout) {
        document.documentElement.setAttribute(
          "data-layout",
          effectiveState.layout
        );
      }
    }
  }, [tokens, effectiveState.layout]);

  return (
    <ThemeTokensContext.Provider value={tokens}>
      <ThemeRuntimeContext.Provider value={runtime}>
        {children}
      </ThemeRuntimeContext.Provider>
    </ThemeTokensContext.Provider>
  );
}

export function useThemeTokens() {
  const tokensCtx = useContext(ThemeTokensContext);
  const legacyCtx = useContext(ThemeContext);
  const ctx = tokensCtx || legacyCtx;
  if (!ctx)
    throw new Error("useThemeTokens must be used inside <ThemeProvider>");
  return ctx;
}

export function useThemeRuntime() {
  const runtimeCtx = useContext(ThemeRuntimeContext);
  const legacyCtx = useContext(ThemeContext);
  const ctx = runtimeCtx || legacyCtx;
  if (!ctx)
    throw new Error("useThemeRuntime must be used inside <ThemeProvider>");
  return ctx;
}

export function useTheme() {
  const tokens = useContext(ThemeTokensContext);
  const runtime = useContext(ThemeRuntimeContext);
  const legacy = useContext(ThemeContext);
  if (!tokens && !runtime && !legacy) {
    throw new Error("useTheme must be used inside <ThemeProvider>");
  }
  return useMemo(
    () => ({ ...(legacy || {}), ...(tokens || {}), ...(runtime || {}) }),
    [legacy, tokens, runtime]
  );
}
