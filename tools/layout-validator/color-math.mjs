/**
 * Pure WCAG 2.2 color math, HSL conversion, hue distance, and alpha compositing
 * utilities for layout and theme validation.
 */

const HEX_6_RE = /^#([0-9a-fA-F]{6})$/;
const HEX_3_RE = /^#([0-9a-fA-F]{3})$/;
const HEX_8_RE = /^#([0-9a-fA-F]{8})$/;

/**
 * Returns true if the input is a valid 6-digit hex color (#RRGGBB).
 */
export function isValidHex6(value) {
  return typeof value === "string" && HEX_6_RE.test(value.trim());
}

/**
 * Parses a #RGB, #RRGGBB, or #RRGGBBAA hex string into { r, g, b, a }.
 * Returns null if invalid.
 */
export function parseHex(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();

  const m3 = trimmed.match(HEX_3_RE);
  if (m3) {
    const [r, g, b] = m3[1].split("").map((ch) => parseInt(ch + ch, 16));
    return { r, g, b, a: 1 };
  }

  const m6 = trimmed.match(HEX_6_RE);
  if (m6) {
    const hex = m6[1];
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1,
    };
  }

  const m8 = trimmed.match(HEX_8_RE);
  if (m8) {
    const hex = m8[1];
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: parseInt(hex.slice(6, 8), 16) / 255,
    };
  }

  return null;
}

/**
 * Normalizes a hex color string or { r, g, b } object to uppercase #RRGGBB (or null if invalid).
 */
export function normalizeHex(value) {
  const rgb =
    typeof value === "string"
      ? parseHex(value)
      : value &&
          typeof value === "object" &&
          Number.isFinite(value.r) &&
          Number.isFinite(value.g) &&
          Number.isFinite(value.b)
        ? value
        : null;
  if (!rgb) return null;
  const toHex = (n) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

/**
 * Computes WCAG 2.2 relative luminance for a hex string or { r, g, b } object.
 * Uses the W3C sRGB linearization threshold 0.04045 (0.03928 in older drafts
 * produces <0.0001 difference, well within WCAG rounding).
 */
export function relativeLuminance(color) {
  const rgb = typeof color === "string" ? parseHex(color) : color;
  if (!rgb) return null;

  const linearize = (channel) => {
    const s = channel / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };

  const r = linearize(rgb.r);
  const g = linearize(rgb.g);
  const b = linearize(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Computes the WCAG 2.2 contrast ratio between two colors (1.0 to 21.0).
 * Returns null if either color cannot be parsed.
 */
export function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  if (l1 === null || l2 === null) return null;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Alpha-blends a foreground color (with alpha in [0, 1]) over an opaque
 * background color, returning a #RRGGBB hex string.
 */
export function alphaBlend(fgHex, fgAlpha, bgHex) {
  const fg = parseHex(fgHex);
  const bg = parseHex(bgHex);
  if (!fg || !bg) return null;

  const a = Math.max(0, Math.min(1, fgAlpha));
  const r = fg.r * a + bg.r * (1 - a);
  const g = fg.g * a + bg.g * (1 - a);
  const b = fg.b * a + bg.b * (1 - a);
  return normalizeHex({ r, g, b });
}

/**
 * Converts a hex color to HSL: { h: [0, 360), s: [0, 1], l: [0, 1] }.
 */
export function hexToHsl(value) {
  const rgb = parseHex(value);
  if (!rgb) return null;

  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return { h: 0, s: 0, l };
  }

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === r) {
    h = ((g - b) / delta) % 6;
  } else if (max === g) {
    h = (b - r) / delta + 2;
  } else {
    h = (r - g) / delta + 4;
  }
  h = Math.round(h * 60);
  if (h < 0) h += 360;

  return { h, s, l };
}

/**
 * Shortest angular distance in degrees [0, 180] between two hues.
 */
export function hueDistance(h1, h2) {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

/**
 * Returns true if a hex color is effectively achromatic (black, white, or neutral grey).
 */
export function isAchromatic(hex, maxSaturation = 0.14) {
  const hsl = hexToHsl(hex);
  if (!hsl) return false;
  return hsl.s <= maxSaturation || hsl.l <= 0.04 || hsl.l >= 0.96;
}
