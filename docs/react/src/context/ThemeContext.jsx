import { createContext, useContext, useMemo, useEffect } from "react";
import { KthemeContext } from "@ktheme/react";
import { useApp } from "./AppContext.jsx";
import {
  computeThemeTokens,
  computeThemeRuntime,
  createTypographyStyle,
} from "../theme/computeTheme.js";
import {
  kthemeThemeIdForPalette,
  kthemeTokensForPalette,
} from "../theme/kthemeBridge.js";

export { createTypographyStyle };

export const ThemeTokensContext = createContext(null);
export const ThemeRuntimeContext = createContext(null);
export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { state, actions } = useApp();

  const tokens = useMemo(
    () => computeThemeTokens(state),
    [state.layout, state.palette, state.customTheme, state.dense]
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
    }
  }, [tokens]);

  // Palette -> @ktheme/react provider sync (D232 / W20 — the D154 bridge).
  // The picker moves only the local tokens; without this effect every
  // bare var(--ktheme-*) site rendered the static navy-gold pin from
  // main.jsx whatever palette was picked. The effect runs on every
  // recompute of the local tokens (palette, layout, custom theme,
  // density) and pushes the picked palette into the provider: the
  // registry themeId where one exists (7 of 45), and the full translated
  // token set everywhere, so the provider's --ktheme-* vars equal the
  // local palette exactly. The guards make the effect idempotent — after
  // a sync the provider already holds these values, so the setThemeId /
  // setTokens calls the provider's own state change triggers do nothing
  // and the effect cannot loop. Rendered outside <KthemeProvider>
  // (tests), ktheme is null and the effect is a no-op.
  const ktheme = useContext(KthemeContext);
  useEffect(() => {
    if (!ktheme) return;
    const next = kthemeTokensForPalette(tokens?.V);
    const id = kthemeThemeIdForPalette(state.palette);
    let needsTokens = false;
    if (id && ktheme.themeId !== id) {
      ktheme.setThemeId(id);
      needsTokens = true;
    }
    if (
      needsTokens ||
      Object.keys(next).some((key) => ktheme.tokens?.[key] !== next[key])
    ) {
      ktheme.setTokens(next);
    }
  }, [tokens, ktheme]);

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
