import {
  createContext,
  useContext,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { batchSetCssVariables, flushCssVariables } from "@ktheme/react";
import { useAppActions, useAppStateContext } from "./AppContext.jsx";
import {
  computeThemeTokens,
  computeThemeRuntime,
  createTypographyStyle,
  DEFAULT_TYPOGRAPHY,
  MOTION_PROFILES,
} from "../theme/computeTheme.js";

export { createTypographyStyle };

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function buildRootCssVariables(tokens) {
  const V = tokens?.V;
  const t = tokens?.t;
  if (!V) return {};

  const bodyFont = t?.font;
  const displayFont = t?.dfont || t?.font;
  const monoFont = t?.mfont || '"JetBrains Mono", monospace';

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
    "--ktheme-sec-text": V.secText,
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
    "--ktheme-navr": V.navr,
    "--ktheme-r-control": V.rControl,
    "--ktheme-r-badge": V.rBadge,
    "--ktheme-r-indicator": V.rIndicator,
    "--ktheme-r-switch-track": V.rSwitchTrack,
    "--ktheme-r-switch-thumb": V.rSwitchThumb,
    "--ktheme-pad": tokens.pad ?? V.pad,
    "--ktheme-font": bodyFont,
    "--ktheme-font-family": bodyFont,
    "--ktheme-display-font": displayFont,
    "--ktheme-mono-font": monoFont,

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
    "--md-sys-color-surface-dim": V.surfaceDim,
    "--md-sys-color-surface-bright": V.surfaceBright,
    "--md-sys-color-surface-container-lowest": V.surfaceContainerLowest,
    "--md-sys-color-surface-container-low": V.surfaceContainerLow,
    "--md-sys-color-surface-container": V.surfaceContainer,
    "--md-sys-color-surface-container-high": V.surfaceContainerHigh,
    "--md-sys-color-surface-container-highest": V.surfaceContainerHighest,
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

    // Motion profile tokens
    "--ktheme-motion-duration":
      tokens.motion?.duration ?? MOTION_PROFILES.STANDARD.duration,
    "--ktheme-motion-duration-fast":
      tokens.motion?.durationFast ?? MOTION_PROFILES.STANDARD.durationFast,
    "--ktheme-motion-duration-slow":
      tokens.motion?.durationSlow ?? MOTION_PROFILES.STANDARD.durationSlow,
    "--ktheme-motion-easing":
      tokens.motion?.easing ?? MOTION_PROFILES.STANDARD.easing,
  };
}

export const ThemeTokensContext = createContext(null);
export const ThemeRuntimeContext = createContext(null);
export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();

  const tokens = useMemo(
    () => computeThemeTokens(state),
    [
      state.layout,
      state.palette,
      state.customTheme,
      state.dense,
      state.toggles?.largeType,
    ]
  );

  const runtime = useMemo(
    () => computeThemeRuntime(state, actions.cf, tokens),
    [
      state.device,
      state.screen,
      state.cond,
      state.layout,
      state.palette,
      state.customTheme,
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
          if (val !== undefined && val !== null) {
            rootEl.style.setProperty(prop, String(val));
          }
        });
      }
      if (state.layout) {
        rootEl.setAttribute("data-layout", state.layout);
      }
      if (tokens.LK?.card) {
        rootEl.setAttribute("data-card-look", tokens.LK.card);
      } else {
        rootEl.removeAttribute("data-card-look");
      }
      if (tokens.LK?.head) {
        rootEl.setAttribute("data-head-look", tokens.LK.head);
      } else {
        rootEl.removeAttribute("data-head-look");
      }
      if (tokens.motion?.profile) {
        rootEl.setAttribute("data-motion-profile", tokens.motion.profile);
      } else {
        rootEl.removeAttribute("data-motion-profile");
      }
      if (tokens.LK?.sliderTrackStyle) {
        rootEl.setAttribute(
          "data-slider-track-style",
          tokens.LK.sliderTrackStyle
        );
      } else {
        rootEl.removeAttribute("data-slider-track-style");
      }
      if (tokens.LK?.loginHeaderStyle) {
        rootEl.setAttribute(
          "data-login-header-style",
          tokens.LK.loginHeaderStyle
        );
      } else {
        rootEl.removeAttribute("data-login-header-style");
      }
      if (tokens.LK?.previewCardChrome) {
        rootEl.setAttribute(
          "data-preview-card-chrome",
          tokens.LK.previewCardChrome
        );
      } else {
        rootEl.removeAttribute("data-preview-card-chrome");
      }
      if (state.toggles?.largeType) {
        rootEl.setAttribute("data-large-type", "true");
      } else {
        rootEl.removeAttribute("data-large-type");
      }
    }
  }, [tokens, state.layout, state.toggles?.largeType]);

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
