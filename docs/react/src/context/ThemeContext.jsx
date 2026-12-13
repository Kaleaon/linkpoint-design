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
  DEFAULT_TYPOGRAPHY,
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
      effectiveState.toggles?.largeType,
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
      const rootEl = document.documentElement;
      if (tokens.V.focusRing) {
        rootEl.style.setProperty("--k-focus-ring", tokens.V.focusRing);
      }
      if (tokens.V.focusRingShadow) {
        rootEl.style.setProperty(
          "--k-focus-ring-shadow",
          tokens.V.focusRingShadow
        );
      }
      if (tokens.typography?.cssVars) {
        Object.entries(tokens.typography.cssVars).forEach(([prop, val]) => {
          if (val !== undefined && val !== null) {
            rootEl.style.setProperty(prop, String(val));
          }
        });
      }
      if (effectiveState.layout) {
        rootEl.setAttribute("data-layout", effectiveState.layout);
      }
      if (effectiveState.toggles?.largeType) {
        rootEl.setAttribute("data-large-type", "true");
      } else {
        rootEl.removeAttribute("data-large-type");
      }
    }
  }, [tokens, effectiveState.layout, effectiveState.toggles?.largeType]);

  return (
    <ThemeTokensContext.Provider value={tokens}>
      <ThemeRuntimeContext.Provider value={runtime}>
        {children}
      </ThemeRuntimeContext.Provider>
    </ThemeTokensContext.Provider>
  );
}

export function useThemeTokens() {
  const ctx = useContext(ThemeTokensContext) || useContext(ThemeContext);
  if (!ctx)
    throw new Error("useThemeTokens must be used inside <ThemeProvider>");
  if (ctx.typography) return ctx;
  return { ...ctx, typography: DEFAULT_TYPOGRAPHY };
}

export function useThemeRuntime() {
  const ctx = useContext(ThemeRuntimeContext) || useContext(ThemeContext);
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
  return useMemo(() => {
    const merged = { ...(legacy || {}), ...(tokens || {}), ...(runtime || {}) };
    if (!merged.typography) {
      merged.typography = DEFAULT_TYPOGRAPHY;
    }
    return merged;
  }, [legacy, tokens, runtime]);
}
