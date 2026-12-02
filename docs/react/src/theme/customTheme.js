import { validateThemeJson } from "./themeValidator.js";

export const THEME_STORAGE_KEY = "linkpoint.custom-theme.v1";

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
];

// Tokens added after v1 themes shipped. The validator treats a missing
// optional token as valid — the base palette supplies it at runtime via
// the {...base.c, ...custom.colors} merge in computeThemeTokens — while
// a present-but-malformed one is still rejected.
export const OPTIONAL_THEME_TOKENS = new Set(["onerr", "onok"]);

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
