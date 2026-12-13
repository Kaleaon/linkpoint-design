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
      const root = document.documentElement;
      const kthemeTokenVars = [
        ["--ktheme-bg", tokens.V.bg],
        ["--ktheme-surf", tokens.V.surf],
        ["--ktheme-surf2", tokens.V.surf2],
        ["--ktheme-ink", tokens.V.ink],
        ["--ktheme-ink2", tokens.V.ink2],
        ["--ktheme-pri", tokens.V.pri],
        ["--ktheme-onpri", tokens.V.onpri],
        ["--ktheme-priC", tokens.V.priC],
        ["--ktheme-onpriC", tokens.V.onpriC],
        ["--ktheme-outv", tokens.V.outv],
        ["--ktheme-err", tokens.V.err],
        ["--ktheme-onerr", tokens.V.onerr],
        ["--ktheme-warn", tokens.V.warn],
      ];
      for (const [cssVar, value] of kthemeTokenVars) {
        if (value) {
          root.style.setProperty(cssVar, value);
        }
      }
      if (tokens.V.focusRing) {
        root.style.setProperty("--k-focus-ring", tokens.V.focusRing);
      }
      if (tokens.V.focusRingShadow) {
        root.style.setProperty(
          "--k-focus-ring-shadow",
          tokens.V.focusRingShadow
        );
      }
      if (effectiveState.layout) {
        root.setAttribute("data-layout", effectiveState.layout);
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
  const ctx = useContext(ThemeTokensContext) || useContext(ThemeContext);
  if (!ctx)
    throw new Error("useThemeTokens must be used inside <ThemeProvider>");
  return ctx;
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
  return useMemo(
    () => ({ ...(legacy || {}), ...(tokens || {}), ...(runtime || {}) }),
    [legacy, tokens, runtime]
  );
}
