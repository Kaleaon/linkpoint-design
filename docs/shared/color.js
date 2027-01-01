// Canonical WCAG luminance, contrast, and color conversion helpers shared
// across web renderers and validation tooling. Contrast-aware ink: a static
// "is this token dark" map cannot be right across independent colour packs,
// so we resolve the actual background and pick whichever candidate ink scores
// highest against it (WCAG contrast ratio).

export const lumCache = new Map();

export function lumFromRgb(r, g, b) {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function lum(c) {
  if (lumCache.has(c)) {
    return lumCache.get(c);
  }
  const m = String(c)
    .trim()
    .match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  let r, g, b;
  if (m) {
    let x = m[1];
    if (x.length === 3) x = x[0] + x[0] + x[1] + x[1] + x[2] + x[2];
    r = parseInt(x.slice(0, 2), 16);
    g = parseInt(x.slice(2, 4), 16);
    b = parseInt(x.slice(4, 6), 16);
  } else {
    const n = String(c).match(/\d+(\.\d+)?/g);
    if (!n || n.length < 3) {
      lumCache.set(c, 0.5);
      return 0.5;
    }
    r = +n[0];
    g = +n[1];
    b = +n[2];
  }
  const val = lumFromRgb(r, g, b);
  lumCache.set(c, val);
  return val;
}

export function ratio(a, b) {
  const la = typeof a === "number" ? a : lum(a),
    lb = typeof b === "number" ? b : lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function pickInk(bg, candidates) {
  const bgLum = lum(bg);
  const list = (candidates || [])
    .concat(["#FFFFFF", "#000000"])
    .filter(Boolean);
  let best = list[0],
    score = -1;
  for (const c of list) {
    const r = ratio(bgLum, c);
    if (r > score) {
      score = r;
      best = c;
    }
  }
  return best;
}

export function parseHexRgb(hex) {
  if (hex === null || hex === undefined) return null;
  const str = String(hex).trim();
  const m = str.match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (!m) return null;
  let x = m[1];
  if (x.length === 3) {
    x = x[0] + x[0] + x[1] + x[1] + x[2] + x[2];
  }
  return {
    r: parseInt(x.slice(0, 2), 16),
    g: parseInt(x.slice(2, 4), 16),
    b: parseInt(x.slice(4, 6), 16),
  };
}

export function rgbToHex(r, g, b) {
  const clamp = (v) =>
    Math.max(0, Math.min(255, Math.round(Number.isFinite(v) ? v : 0)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function mixHex(hexA, hexB, weightB = 0.5) {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  if (!a && !b) return hexA;
  if (!a) return rgbToHex(b.r, b.g, b.b);
  if (!b) return rgbToHex(a.r, a.g, a.b);
  const t = Math.max(0, Math.min(1, Number.isFinite(weightB) ? weightB : 0.5));
  return rgbToHex(
    a.r * (1 - t) + b.r * t,
    a.g * (1 - t) + b.g * t,
    a.b * (1 - t) + b.b * t
  );
}

export function hexToRgba(hex, alpha = 1) {
  if (hex === null || hex === undefined) return hex;
  const str = String(hex).trim();
  const m = str.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return hex;
  let x = m[1];
  if (x.length === 3) {
    x = x[0] + x[0] + x[1] + x[1] + x[2] + x[2];
  }
  const r = parseInt(x.slice(0, 2), 16);
  const g = parseInt(x.slice(2, 4), 16);
  const b = parseInt(x.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function hexToRgb(hex) {
  if (typeof hex !== "string") return null;
  const m = hex.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  let x = m[1];
  if (x.length === 3) {
    x = x[0] + x[0] + x[1] + x[1] + x[2] + x[2];
  }
  return {
    r: parseInt(x.slice(0, 2), 16),
    g: parseInt(x.slice(2, 4), 16),
    b: parseInt(x.slice(4, 6), 16),
  };
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return { h: 0, s: 0, l };
  }

  const s = delta / (1 - Math.abs(2 * l - 1));
  let h;
  if (max === rn) {
    h = ((gn - bn) / delta) % 6;
  } else if (max === gn) {
    h = (bn - rn) / delta + 2;
  } else {
    h = (rn - gn) / delta + 4;
  }
  h *= 60;
  if (h < 0) h += 360;
  return { h, s, l };
}

export function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0,
    g1 = 0,
    b1 = 0;
  if (h < 60) {
    r1 = c;
    g1 = x;
  } else if (h < 120) {
    r1 = x;
    g1 = c;
  } else if (h < 180) {
    g1 = c;
    b1 = x;
  } else if (h < 240) {
    g1 = x;
    b1 = c;
  } else if (h < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }
  const toHex = (v) =>
    Math.max(0, Math.min(255, Math.round((v + m) * 255)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

/**
 * Adjusts a hex color's HSL lightness (preserving its authored hue and saturation)
 * until it meets `threshold` WCAG contrast against all provided surfaces, without
 * collapsing to pure `#FFFFFF` or `#000000`.
 */
export function ensureHuePreservingContrast(color, surfaces, threshold = 4.5) {
  const validSurfaces = (
    Array.isArray(surfaces) ? surfaces : [surfaces]
  ).filter(Boolean);
  if (!color || validSurfaces.length === 0) return color;

  const minRatioFor = (hex) =>
    Math.min(...validSurfaces.map((s) => ratio(hex, s)));

  if (minRatioFor(color) >= threshold) return color;

  const rgb = hexToRgb(color);
  if (!rgb) return color;
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);

  const MIN_L = 0.04;
  const MAX_L = 0.96;

  // Search lighter direction [l, MAX_L] for minimal lightness increase
  let lighterCandidate = null;
  const maxHex = hslToHex(h, s, MAX_L);
  if (minRatioFor(maxHex) >= threshold) {
    let lo = Math.min(l, MAX_L);
    let hi = MAX_L;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (minRatioFor(hslToHex(h, s, mid)) >= threshold) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    lighterCandidate = { hex: hslToHex(h, s, hi), dist: Math.abs(hi - l) };
  }

  // Search darker direction [MIN_L, l] for minimal lightness decrease
  let darkerCandidate = null;
  const minHex = hslToHex(h, s, MIN_L);
  if (minRatioFor(minHex) >= threshold) {
    let lo = MIN_L;
    let hi = Math.max(l, MIN_L);
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (minRatioFor(hslToHex(h, s, mid)) >= threshold) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    darkerCandidate = { hex: hslToHex(h, s, lo), dist: Math.abs(lo - l) };
  }

  if (lighterCandidate && darkerCandidate) {
    return lighterCandidate.dist <= darkerCandidate.dist
      ? lighterCandidate.hex
      : darkerCandidate.hex;
  }
  if (lighterCandidate) return lighterCandidate.hex;
  if (darkerCandidate) return darkerCandidate.hex;

  // Fallback if neither extreme reaches threshold (still preserves hue, never pure #FFF/#000)
  return minRatioFor(maxHex) >= minRatioFor(minHex) ? maxHex : minHex;
}

// Attach to globalThis for browser script tag / x-dc inclusion
if (typeof globalThis !== "undefined") {
  const api = {
    lumCache,
    lumFromRgb,
    lum,
    ratio,
    pickInk,
    parseHexRgb,
    rgbToHex,
    mixHex,
    hexToRgba,
    hexToRgb,
    rgbToHsl,
    hslToHex,
    ensureHuePreservingContrast,
  };
  globalThis.LinkpointColor = api;
  if (typeof window !== "undefined") {
    window.LinkpointColor = api;
  }
}
