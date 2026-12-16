// Re-export canonical shared palette definitions so React and docs/index.html
// stay in 1:1 token parity without duplication.
import { PALETTES, FAMILIES } from "../../../shared/palettes.js";
import { normalizePaletteKey } from "../../../shared/themeRegistry.js";

export { PALETTES, FAMILIES };

export function resolvePalette(key) {
  const canonical = normalizePaletteKey(key);
  if (canonical && PALETTES[canonical]) return PALETTES[canonical];
  if (key && Object.prototype.hasOwnProperty.call(PALETTES, key)) {
    return PALETTES[key];
  }
  return PALETTES.ink;
}
