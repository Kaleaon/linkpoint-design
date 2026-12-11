// Ported verbatim from the static `lum`/`ratio` helpers and the `ink()` instance
// method on the mockup's Component class. Contrast-aware ink: a static
// "is this token dark" map cannot be right across 24 independent colour packs,
// so we resolve the actual background and pick whichever candidate ink scores
// highest against it (WCAG contrast ratio).

export const lumCache = new Map();

export function lum(c) {
  if (lumCache.has(c)) {
    return lumCache.get(c);
  }
  const m = String(c)
    .trim()
    .match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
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
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const val = 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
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
  if (hex === null || hex === undefined) return null;
  const m = String(hex)
    .trim()
    .match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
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
  const toHex = (v) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h, s, l };
}

export function hslToRgb(h, s, l) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p, q, t) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
}

export function minContrastRatio(color, surfaces) {
  const list = (Array.isArray(surfaces) ? surfaces : [surfaces]).filter(
    Boolean
  );
  if (!color || list.length === 0) return 0;
  const colorLum = lum(color);
  let worst = Infinity;
  for (const surface of list) {
    const r = ratio(colorLum, surface);
    if (r < worst) worst = r;
  }
  return worst === Infinity ? 0 : worst;
}

export function pickBestContrastCandidate(surfaces, candidates) {
  const list = (candidates || []).concat(["#FFFFFF", "#000000"]).filter(Boolean);
  let best = list[0];
  let bestScore = -1;
  for (const c of list) {
    const score = minContrastRatio(c, surfaces);
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

/**
 * Adjusts HSL lightness of an opaque sRGB hex color to meet `threshold`
 * contrast against all provided surfaces while preserving hue and saturation.
 * Falls back to achromatic lightness and finally #FFFFFF / #000000 if needed.
 */
export function adjustLightnessForContrast(
  color,
  surfaces,
  threshold = 4.5,
  fallbackCandidates = []
) {
  const surfaceList = (Array.isArray(surfaces) ? surfaces : [surfaces]).filter(
    Boolean
  );
  if (surfaceList.length === 0) return color;

  const rgb = hexToRgb(color);
  if (!rgb) {
    return pickBestContrastCandidate(surfaceList, fallbackCandidates);
  }

  const normalized = rgbToHex(rgb.r, rgb.g, rgb.b);
  if (minContrastRatio(normalized, surfaceList) >= threshold) {
    return normalized;
  }

  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const avgLum =
    surfaceList.reduce((acc, surf) => acc + lum(surf), 0) / surfaceList.length;
  const directions = avgLum < 0.5 ? [1, -1] : [-1, 1];
  const step = 0.005;

  const search = (hue, sat) => {
    for (const dir of directions) {
      for (let i = 1; i <= 200; i++) {
        const nextL = Math.max(0, Math.min(1, l + dir * i * step));
        const nextRgb = hslToRgb(hue, sat, nextL);
        const candidate = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
        if (minContrastRatio(candidate, surfaceList) >= threshold) {
          return candidate;
        }
        if ((dir === 1 && nextL >= 1) || (dir === -1 && nextL <= 0)) {
          break;
        }
      }
    }
    return null;
  };

  // First try preserving hue and saturation, then fall back to neutral grey
  const huePreserved = search(h, s);
  if (huePreserved) return huePreserved;

  const neutral = search(0, 0);
  if (neutral) return neutral;

  return pickBestContrastCandidate(surfaceList, fallbackCandidates);
}
