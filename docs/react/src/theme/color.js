// Re-export canonical shared WCAG luminance, contrast, and color conversion
// helpers so all web renderers and validation tools stay in 1:1 parity.
export {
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
} from "../../../shared/color.js";
