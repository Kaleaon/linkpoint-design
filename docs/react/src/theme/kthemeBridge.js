// Palette -> @ktheme/react provider sync bridge (D232 / W20).
//
// The defect (D154): main.jsx pinned <KthemeProvider themeId="navy-gold">
// while the palette picker (selectPalette, hooks/useAppState.js) moved only
// the local tokens (V.*). The 88+ bare var(--ktheme-*) sites in the React
// port therefore rendered navy-gold permanently, whatever palette the user
// picked — and even the default view was split-brain (local default "ink"
// vs provider navy-gold).
//
// The bridge has two halves, both driven from ThemeProvider (which already
// derives tokens from state and already sits inside <KthemeProvider>):
//
// 1. themeId — kthemeThemeIdForPalette maps the picked palette to the
//    @ktheme/react registry id where one exists. The registry (vendored
//    @ktheme/react 1.0.0, DEFAULT_THEMES) holds exactly 7 themes; the
//    mapping is the palette note's own leading id, e.g. ink's note opens
//    "ink-terminal-modern, ...". The other 38 palettes have no registry
//    themeId — minting them belongs to the Ktheme repo (a vendor bump),
//    not this repo; they are carried by half 2, not by a wrong themeId.
// 2. tokens — kthemeTokensForPalette translates the computed local theme
//    values (V) into the provider's token shape and the ThemeProvider
//    effect pushes it with setTokens, so every --ktheme-* var equals the
//    picked palette exactly, on all 45 palettes. The long MD3 names are
//    set explicitly from V because tokensToCssVars reads them BEFORE the
//    short aliases — pushing only the short keys would let a stale
//    registry base shadow the local values (e.g. navy-gold primary
//    #D4AF37 over crimson pri #F37D95). The registry base is therefore
//    only a fallback shape; its values never survive a sync.
//
// Custom themes ride along for free: computeThemeTokens folds
// state.customTheme into V before the bridge sees it.
//
// The context's themeId names the registry base, not the palette: for the
// 38 unmapped palettes it stays at the last mapped id while the tokens
// are the local palette. Rendered proof of the sync stays queued for
// Joe's PC run (no built React bundle in this repo); the code-level
// verification is kthemeBridge.test.js + the check.py harness, which runs
// the provider's own tokensToCssVars against all 45 palettes.

export const KTHEME_THEME_ID_BY_PALETTE = {
  ink: "ink-terminal-modern",
  lcars: "lcars",
  metro: "windows-phone-metro",
  aero: "frutiger-aero",
  navy: "navy-gold",
  paper: "paper-ink",
  deco: "art-deco",
};

// Registry themeId for a palette key, or null when the registry holds no
// theme for it (38 of 45 — carried by the token push, not the themeId).
export function kthemeThemeIdForPalette(paletteKey) {
  return KTHEME_THEME_ID_BY_PALETTE[paletteKey] || null;
}

// V keys carried into the provider. Palette colours + scene + shape only:
// spatial/disabled tokens are not palette values, z/elevation are objects
// (tokensToCssVars passes only strings through), focusRing/focusRingShadow
// are already written to --k-focus-ring by ThemeProvider, and the M3
// surfaceContainer* keys map to no --ktheme-* var any site reads.
const KTHEME_TOKEN_KEYS = [
  "bg",
  "surf",
  "surf2",
  "ink",
  "ink2",
  "muted",
  "pri",
  "onpri",
  "priC",
  "onpriC",
  "sec",
  "onsec",
  "sec2",
  "bdg",
  "onbdg",
  "info",
  "outv",
  "ok",
  "onok",
  "err",
  "onerr",
  "warn",
  "onwarn",
  "sky1",
  "sky2",
  "gnd",
  "gnd2",
  "rs",
  "rl",
  "rp",
  "navr",
  "pad",
  "tls",
];

// Translate computed local theme values (V) into a @ktheme/react token
// object. Long MD3 names are set from V first so they win the provider's
// precedence; the short keys follow for the --ktheme-<key> passthrough.
export function kthemeTokensForPalette(v) {
  if (!v || typeof v !== "object") return {};
  const tokens = {};
  const long = {
    primary: v.pri,
    onPrimary: v.onpri,
    primaryContainer: v.priC,
    onPrimaryContainer: v.onpriC,
    secondary: v.sec,
    onSecondary: v.onsec,
    surface: v.surf,
    onSurface: v.ink,
    surfaceVariant: v.surf2,
    background: v.bg,
    onBackground: v.ink,
    outline: v.outv,
    error: v.err,
    warning: v.warn,
    success: v.ok,
  };
  for (const [key, value] of Object.entries(long)) {
    if (typeof value === "string") tokens[key] = value;
  }
  for (const key of KTHEME_TOKEN_KEYS) {
    if (typeof v[key] === "string") tokens[key] = v[key];
  }
  return tokens;
}
