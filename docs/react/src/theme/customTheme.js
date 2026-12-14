import { ratio } from "./color.js";
import { validateThemeJson } from "./themeValidator.js";

export const THEME_STORAGE_KEY = "linkpoint.custom-theme.v1";
export const CONTRAST_AA_MIN = 4.5;

const CUSTOM_THEME_CONTRAST_PAIRS = [
  ["Text on background", "ink", "bg"],
  ["Text on surface", "ink", "surf"],
  ["Text on raised surface", "ink", "surf2"],
  ["Muted text on background", "ink2", "bg"],
  ["Muted text on surface", "ink2", "surf"],
  ["Muted text on raised surface", "ink2", "surf2"],
  ["Timestamp text on background", "muted", "bg"],
  ["Timestamp text on surface", "muted", "surf"],
  ["Timestamp text on raised surface", "muted", "surf2"],
  ["Primary on background", "pri", "bg"],
  ["Primary on surface", "pri", "surf"],
  ["Secondary on background", "sec", "bg"],
  ["Secondary on surface", "sec", "surf"],
  ["Accent on background", "sec2", "bg"],
  ["Accent on surface", "sec2", "surf"],
  ["Success text on success", "onok", "ok"],
  ["Warning text on warning", "onwarn", "warn"],
  ["Danger text on danger", "onerr", "err"],
];

export const EDITABLE_THEME_TOKENS = [
  ["pri", "Primary"],
  ["sec", "Secondary"],
  ["sec2", "Accent"],
  ["bg", "Background"],
  ["surf", "Surface"],
  ["surf2", "Raised surface"],
  ["ink", "Text"],
  ["ink2", "Muted text"],
  ["ok", "Success"],
  ["warn", "Warning"],
  ["err", "Danger"],
  // D81: "Danger text" (onerr) is optional — it postdates v1 themes.
  // A saved theme that predates it stays valid; the runtime merge fills
  // the missing key from the active base palette (see OPTIONAL_THEME_TOKENS).
  ["onerr", "Danger text"],
  // D82: "Success text" (onok) is optional for the same reason — it
  // postdates v1 themes; the D25 mint put it on 15 palettes and this
  // cycle mints it on the remaining 22, so every base palette carries it.
  ["onok", "Success text"],
  // D85: "Warning text" (onwarn) is optional for the same reason — it
  // postdates v1 themes. onwarn is already minted on all 37 palettes
  // (verified D85: onwarn-on-warn clears 4.5 on 37/37, and the WARN
  // badge already renders filled with it), so every base palette
  // carries it; this only exposes it in the editor, like D81/D82 did
  // for onerr/onok.
  ["onwarn", "Warning text"],
  // D207: "Timestamp text" (muted) is optional for the same reason —
  // it postdates v1 themes. muted is minted on all 45 palettes
  // (verified D207: muted-on-bg clears 4.5 on 45/45, and the Grid
  // Console timestamp already renders with it), so every base
  // palette carries it; this only exposes it in the editor.
  ["muted", "Timestamp text"],
];

// Tokens added after v1 themes shipped. The validator treats a missing
// optional token as valid — the base palette supplies it at runtime via
// the {...base.c, ...custom.colors} merge in computeThemeTokens — while
// a present-but-malformed one is still rejected.
export const OPTIONAL_THEME_TOKENS = new Set([
  "onerr",
  "onok",
  "onwarn",
  "muted",
]);

export function auditCustomThemeContrast(
  colors,
  fallbackColors = {},
  minRatio = CONTRAST_AA_MIN
) {
  if (!colors) return [];

  const resolveToken = (key) => colors[key] ?? fallbackColors?.[key];

  return CUSTOM_THEME_CONTRAST_PAIRS.reduce(
    (warnings, [label, foregroundKey, backgroundKey]) => {
      const foreground = resolveToken(foregroundKey);
      const background = resolveToken(backgroundKey);
      if (!foreground || !background) return warnings;

      const contrastRatio = ratio(foreground, background);
      if (contrastRatio < minRatio) {
        warnings.push({
          label,
          foregroundKey,
          backgroundKey,
          ratio: contrastRatio,
        });
      }
      return warnings;
    },
    []
  );
}

export function sanitizeTheme(input) {
  const result = validateThemeJson(input);
  return result.valid ? result.theme : null;
}

export function themeFromPalette(palette, name = "My Linkpoint theme") {
  return {
    version: 1,
    active: false,
    name,
    colors: Object.fromEntries(
      EDITABLE_THEME_TOKENS.map(([key]) => [key, palette.c[key]])
    ),
  };
}

export function readSavedTheme() {
  try {
    return sanitizeTheme(JSON.parse(localStorage.getItem(THEME_STORAGE_KEY)));
  } catch {
    return null;
  }
}

export function encodeSharedTheme(theme) {
  const bytes = new TextEncoder().encode(JSON.stringify(theme));
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export function decodeSharedTheme(value) {
  try {
    const binary = atob(value.replaceAll("-", "+").replaceAll("_", "/"));
    return sanitizeTheme(
      JSON.parse(
        new TextDecoder().decode(
          Uint8Array.from(binary, (c) => c.charCodeAt(0))
        )
      )
    );
  } catch {
    return null;
  }
}
