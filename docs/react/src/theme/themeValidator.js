import {
  EDITABLE_THEME_TOKENS,
  OPTIONAL_THEME_TOKENS,
} from "./customTheme.js";
import { ratio } from "./color.js";

export const MAX_THEME_FILE_SIZE = 500 * 1024; // 500 KB

const HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const CONTRAST_SURFACES = [
  ["bg", "background"],
  ["surf", "surface"],
  ["surf2", "raised surface"],
];

const CONTRAST_FOREGROUNDS = [
  ["ink", "Text", 4.5],
  ["ink2", "Muted text", 4.5],
  ["sec", "Secondary", 4.5],
  ["sec2", "Accent", 4.5],
  ["outv", "Border outline", 3.0],
];

/**
 * Audits WCAG 2.2 AA contrast for text tokens (4.5:1) and outline token (3.0:1)
 * against bg, surf, and surf2. Returns an array of structured warning objects.
 */
export function auditThemeContrast(colors) {
  if (!colors || typeof colors !== "object") return [];
  const warnings = [];

  for (const [token, tokenLabel, threshold] of CONTRAST_FOREGROUNDS) {
    const fg = colors[token];
    if (!fg) continue;
    for (const [surfaceKey, surfaceLabel] of CONTRAST_SURFACES) {
      const bg = colors[surfaceKey];
      if (!bg) continue;
      const rawRatio = ratio(fg, bg);
      if (rawRatio < threshold) {
        const roundedRatio = Math.round(rawRatio * 10) / 10;
        const label = `${tokenLabel} on ${surfaceLabel}`;
        warnings.push({
          token,
          surface: surfaceKey,
          label,
          color: fg,
          surfaceColor: bg,
          ratio: roundedRatio,
          rawRatio,
          threshold,
          message: `${label} (${token} ${fg} on ${surfaceKey} ${bg}) contrast is ${rawRatio.toFixed(
            2
          )}:1 (required >= ${threshold.toFixed(1)}:1).`,
        });
      }
    }
  }

  return warnings;
}

/**
 * Normalizes a 3-digit or 6-digit hex color (#RGB -> #RRGGBB).
 */
export function normalizeHexColor(hex) {
  if (typeof hex !== "string") return hex;
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return trimmed.toUpperCase();
}

/**
 * Validates theme JSON string or parsed object against schema rules and
 * WCAG 2.2 AA contrast thresholds.
 * Returns diagnostic object:
 * { valid: boolean, errors: string[], warnings: object[], theme: object | null }
 */
export function validateThemeJson(jsonInput, options = {}) {
  const maxBytes = options.maxBytes || MAX_THEME_FILE_SIZE;
  const strictContrast = Boolean(options.strictContrast);
  const errors = [];

  if (jsonInput === null || jsonInput === undefined || jsonInput === "") {
    return {
      valid: false,
      errors: ["File is empty or invalid content."],
      warnings: [],
      theme: null,
    };
  }

  let parsed = null;

  if (typeof jsonInput === "string") {
    if (jsonInput.length > maxBytes) {
      return {
        valid: false,
        errors: [
          `File size (${Math.round(
            jsonInput.length / 1024
          )}KB) exceeds the maximum limit of ${Math.round(maxBytes / 1024)}KB.`,
        ],
        warnings: [],
        theme: null,
      };
    }
    try {
      parsed = JSON.parse(jsonInput);
    } catch (err) {
      return {
        valid: false,
        errors: [`Invalid JSON syntax: ${err.message}`],
        warnings: [],
        theme: null,
      };
    }
  } else if (typeof jsonInput === "object") {
    parsed = jsonInput;
  } else {
    return {
      valid: false,
      errors: ["Theme payload must be a JSON string or object."],
      warnings: [],
      theme: null,
    };
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      valid: false,
      errors: [
        `Theme JSON payload must be a JSON object, got ${
          parsed === null
            ? "null"
            : Array.isArray(parsed)
              ? "Array"
              : typeof parsed
        }.`,
      ],
      warnings: [],
      theme: null,
    };
  }

  // Version compatibility check
  if (parsed.version !== undefined && parsed.version !== 1) {
    errors.push(
      `Unsupported theme version: ${parsed.version}. Only version 1 is supported.`
    );
  }

  // Colors property object check
  if (
    !parsed.colors ||
    typeof parsed.colors !== "object" ||
    Array.isArray(parsed.colors)
  ) {
    errors.push("Theme payload is missing a valid 'colors' object.");
  } else {
    // Check required tokens and format. Optional tokens (D81) may be
    // absent — a saved theme that predates them stays valid and the base
    // palette supplies the value at runtime; a present one is still
    // format-checked below.
    for (const [key, label] of EDITABLE_THEME_TOKENS) {
      const val = parsed.colors[key];
      if (val === undefined || val === null) {
        if (!OPTIONAL_THEME_TOKENS.has(key)) {
          errors.push(`Missing required color token "${key}" (${label}).`);
        }
      } else if (typeof val !== "string") {
        errors.push(
          `Color token "${key}" must be a string, got ${typeof val}.`
        );
      } else if (!HEX_REGEX.test(val.trim())) {
        errors.push(
          `Invalid hex color format for token "${key}": "${val}". Expected #RGB or #RRGGBB.`
        );
      }
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings: [],
      theme: null,
    };
  }

  // Normalize tokens. Optional tokens absent from the payload stay absent
  // (D81) — the runtime merge fills them from the base palette.
  const normalizedColors = {};
  for (const [key] of EDITABLE_THEME_TOKENS) {
    const val = parsed.colors[key];
    if (val !== undefined && val !== null) {
      normalizedColors[key] = normalizeHexColor(val);
    }
  }

  const warnings = auditThemeContrast(normalizedColors);
  if (strictContrast && warnings.length > 0) {
    return {
      valid: false,
      errors: warnings.map((w) => w.message),
      warnings,
      theme: null,
    };
  }

  const themeName =
    String(parsed.name || "My Linkpoint theme")
      .trim()
      .slice(0, 48) || "My Linkpoint theme";

  return {
    valid: true,
    errors: [],
    warnings,
    theme: {
      version: 1,
      active: true,
      name: themeName,
      colors: normalizedColors,
    },
  };
}
