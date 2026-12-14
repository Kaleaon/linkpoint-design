import {
  createContext,
  useContext,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { batchSetCssVariables, flushCssVariables } from "@ktheme/react";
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

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function buildRootCssVariables(tokens) {
  const V = tokens?.V;
  const t = tokens?.t;
  if (!V) return {};

  const fontFamily = t?.dfont || t?.font;

  return {
    ...(tokens.typography?.cssVars || {}),

    // Core --ktheme-* color, surface, semantic, and contrast-adjusted ink tokens
    "--ktheme-bg": V.bg,
    "--ktheme-surf": V.surf,
    "--ktheme-surf2": V.surf2,
    "--ktheme-ink": V.ink,
    "--ktheme-ink2": V.ink2,
    "--ktheme-pri": V.pri,
    "--ktheme-onpri": V.onpri,
    "--ktheme-priC": V.priC,
    "--ktheme-onpriC": V.onpriC,
    "--ktheme-sec": V.sec,
    "--ktheme-onsec": V.onsec,
    "--ktheme-sec2": V.sec2,
    "--ktheme-outv": V.outv,
    "--ktheme-ok": V.ok,
    "--ktheme-onok": V.onok,
    "--ktheme-warn": V.warn,
    "--ktheme-onwarn": V.onwarn,
    "--ktheme-err": V.err,
    "--ktheme-onerr": V.onerr,

    // Geometry and typography tokens
    "--ktheme-rs": V.rs,
    "--ktheme-rl": V.rl,
    "--ktheme-rp": V.rp,
    "--ktheme-pad": tokens.pad ?? V.pad,
    "--ktheme-font": t?.font,
    "--ktheme-font-family": fontFamily,

    // 3D world horizon tokens
    "--ktheme-sky1": V.sky1,
    "--ktheme-sky2": V.sky2,
    "--ktheme-gnd1": V.gnd,
    "--ktheme-gnd2": V.gnd2,

    // Material Design 3 system color aliases
    "--md-sys-color-primary": V.pri,
    "--md-sys-color-on-primary": V.onpri,
    "--md-sys-color-primary-container": V.priC,
    "--md-sys-color-on-primary-container": V.onpriC,
    "--md-sys-color-secondary": V.sec,
    "--md-sys-color-on-secondary": V.onsec,
    "--md-sys-color-surface": V.surf,
    "--md-sys-color-on-surface": V.ink,
    "--md-sys-color-surface-variant": V.surf2,
    "--md-sys-color-background": V.bg,
    "--md-sys-color-on-background": V.ink,
    "--md-sys-color-outline": V.outv,
    "--md-sys-color-error": V.err,
    "--md-sys-color-on-error": V.onerr,
    "--md-sys-color-warning": V.warn,
    "--md-sys-color-success": V.ok,

    // Accessible focus ring tokens
    "--k-focus-ring": V.focusRing,
    "--k-focus-ring-shadow": V.focusRingShadow,
  };
}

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

  const hasSyncedInitialCssVarsRef = useRef(false);

  useIsomorphicLayoutEffect(() => {
    if (
      typeof document !== "undefined" &&
      document.documentElement &&
      tokens?.V
    ) {
      const rootEl = document.documentElement;
      batchSetCssVariables(rootEl, buildRootCssVariables(tokens));
      if (!hasSyncedInitialCssVarsRef.current) {
        hasSyncedInitialCssVarsRef.current = true;
        flushCssVariables();
      }
      if (tokens.typography?.cssVars) {
        Object.entries(tokens.typography.cssVars).forEach(([prop, val]) => {
          if (
            prop !== "--ktheme-font-family" &&
            val !== undefined &&
            val !== null
          ) {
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
  const tokensCtx = useContext(ThemeTokensContext);
  const legacyCtx = useContext(ThemeContext);
  const ctx = tokensCtx || legacyCtx;
  if (!ctx)
    throw new Error("useThemeTokens must be used inside <ThemeProvider>");
  if (ctx.typography) return ctx;
  return { ...ctx, typography: DEFAULT_TYPOGRAPHY };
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
  return useMemo(() => {
    const merged = { ...(legacy || {}), ...(tokens || {}), ...(runtime || {}) };
    if (!merged.typography) {
      merged.typography = DEFAULT_TYPOGRAPHY;
    }
    return merged;
  }, [legacy, tokens, runtime]);
}
