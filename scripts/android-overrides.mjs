/**
 * Two-way Android design token override utilities.
 *
 * Computes minimal recursive diffs between canonical Design token exports and
 * reviewed Android token bundles, and layers those overrides back onto fresh
 * Design exports without clobbering unrelated Design edits.
 */

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== typeof b) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i += 1) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const aKeys = Object.keys(a).filter((k) => !UNSAFE_KEYS.has(k));
    const bKeys = Object.keys(b).filter((k) => !UNSAFE_KEYS.has(k));
    if (aKeys.length !== bKeys.length) return false;
    for (const key of aKeys) {
      if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
      if (!deepEqual(a[key], b[key])) return false;
    }
    return true;
  }
  return false;
}

/**
 * Compute a minimal recursive diff object capturing values in `android` that
 * differ from (or are added relative to) `base`. Returns `undefined` when
 * `base` and `android` are deeply equal.
 */
export function difference(base, android) {
  if (deepEqual(base, android)) {
    return undefined;
  }
  if (!isPlainObject(base) || !isPlainObject(android)) {
    return structuredClone(android);
  }

  const diff = {};
  for (const key of Object.keys(android)) {
    if (UNSAFE_KEYS.has(key)) continue;
    const sub = difference(base[key], android[key]);
    if (sub !== undefined) {
      diff[key] = sub;
    }
  }
  return Object.keys(diff).length > 0 ? diff : undefined;
}

/**
 * Recursively overlay `changes` onto a deep clone of `base`, guarding against
 * `__proto__`, `constructor`, and `prototype` prototype-pollution keys.
 */
export function overlay(base, changes) {
  if (changes === undefined) {
    return structuredClone(base);
  }
  if (!isPlainObject(base) || !isPlainObject(changes)) {
    return structuredClone(changes);
  }

  const result = structuredClone(base);
  for (const key of Object.keys(changes)) {
    if (UNSAFE_KEYS.has(key)) continue;
    const nextVal = changes[key];
    if (
      Object.prototype.hasOwnProperty.call(result, key) &&
      isPlainObject(result[key]) &&
      isPlainObject(nextVal)
    ) {
      result[key] = overlay(result[key], nextVal);
    } else {
      result[key] = structuredClone(nextVal);
    }
  }
  return result;
}

/**
 * Apply an Android overrides object onto a canonical token payload.
 *
 * - Overlays top-level `desktopAdaptation`, `layoutAliases`, and `paletteAliases`
 * - Keys `layouts` and `palettes` by `canonicalId`, preserving array order and
 *   throwing if an override references an unknown `canonicalId`.
 */
export function applyOverrides(payload, overrides) {
  if (!overrides || typeof overrides !== "object") {
    return structuredClone(payload);
  }

  const result = structuredClone(payload);

  for (const topKey of [
    "desktopAdaptation",
    "layoutAliases",
    "paletteAliases",
  ]) {
    if (
      Object.prototype.hasOwnProperty.call(overrides, topKey) &&
      overrides[topKey] !== undefined
    ) {
      result[topKey] = overlay(result[topKey], overrides[topKey]);
    }
  }

  if (isPlainObject(overrides.layouts)) {
    const layoutIndexById = new Map(
      (result.layouts || []).map((entry, idx) => [entry.canonicalId, idx])
    );
    for (const [canonicalId, patch] of Object.entries(overrides.layouts)) {
      if (UNSAFE_KEYS.has(canonicalId)) continue;
      if (!layoutIndexById.has(canonicalId)) {
        throw new Error(
          `Unknown layout canonicalId in Android overrides: "${canonicalId}"`
        );
      }
      const idx = layoutIndexById.get(canonicalId);
      result.layouts[idx] = overlay(result.layouts[idx], patch);
    }
  }

  if (isPlainObject(overrides.palettes)) {
    const paletteIndexById = new Map(
      (result.palettes || []).map((entry, idx) => [entry.canonicalId, idx])
    );
    for (const [canonicalId, patch] of Object.entries(overrides.palettes)) {
      if (UNSAFE_KEYS.has(canonicalId)) continue;
      if (!paletteIndexById.has(canonicalId)) {
        throw new Error(
          `Unknown palette canonicalId in Android overrides: "${canonicalId}"`
        );
      }
      const idx = paletteIndexById.get(canonicalId);
      result.palettes[idx] = overlay(result.palettes[idx], patch);
    }
  }

  return result;
}
