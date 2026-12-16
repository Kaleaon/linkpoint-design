// Ported verbatim from the static `lum`/`ratio` helpers and the `ink()` instance
// method on the mockup's Component class. Contrast-aware ink: a static
// "is this token dark" map cannot be right across 24 independent colour packs,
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
