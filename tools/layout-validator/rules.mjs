/**
 * Core layout design invariant and WCAG 2.2 accessibility validation rules.
 *
 * All validators are pure functions returning arrays of structured check results:
 *   { id, category, severity, status, message, source, expected?, actual? }
 */

import {
  alphaBlend,
  contrastRatio,
  hexToHsl,
  hueDistance,
  isAchromatic,
  isValidHex6,
  normalizeHex,
  relativeLuminance,
} from "./color-math.mjs";

export const REQUIRED_COLOR_SCHEME_ROLES = Object.freeze([
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondary",
  "onSecondary",
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiary",
  "onTertiary",
  "tertiaryContainer",
  "onTertiaryContainer",
  "error",
  "onError",
  "errorContainer",
  "onErrorContainer",
  "background",
  "onBackground",
  "surface",
  "onSurface",
  "surfaceVariant",
  "onSurfaceVariant",
  "outline",
  "outlineVariant",
  "scrim",
  "inverseSurface",
  "inverseOnSurface",
  "inversePrimary",
]);

export const WCAG_TEXT_MIN = 4.5;
export const WCAG_UI_MIN = 3.0;
export const MIN_TARGET_DESKTOP_PX = 24;
export const MIN_TARGET_TOUCH_PX = 44;

const HARDCODED_COLOR_RE = /(#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\()/i;

export function makeCheck({
  id,
  category,
  pass,
  message,
  source,
  expected = undefined,
  actual = undefined,
  severity = "error",
}) {
  const result = {
    id,
    category,
    severity,
    status: pass ? "PASS" : "FAIL",
    message,
    source,
  };
  if (expected !== undefined) result.expected = expected;
  if (actual !== undefined) result.actual = actual;
  return result;
}

function parsePx(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "0") return 0;
  const m = trimmed.match(/^(-?\d+(?:\.\d+)?)px$/i);
  return m ? parseFloat(m[1]) : null;
}

function parseEm(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const m = value.trim().match(/^(-?\d*(?:\.\d+)?)em$/i);
  return m ? parseFloat(m[1]) : null;
}

function normalizeFontStack(font) {
  return String(font || "")
    .replace(/['"]/g, "")
    .replace(/\s*,\s*/g, ",")
    .trim()
    .toLowerCase();
}

const PROSE_METADATA_KEYS = new Set(["description", "note"]);
const SHADOW_KEYS = new Set(["shadow", "dropdownShadow"]);
const NEUTRAL_BLACK_SHADOW_RE =
  /^-?\d+(?:\.\d+)?(?:px)?\s+-?\d+(?:\.\d+)?(?:px)?\s+\d+(?:\.\d+)?(?:px)?(?:\s+\d+(?:\.\d+)?(?:px)?)?\s+rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*(?:0(?:\.\d+)?|1(?:\.0+)?|\.\d+)\s*\)$/i;

export function hasHardcodedColor(obj, pathPrefix = "") {
  const findings = [];
  if (obj === null || obj === undefined) return findings;
  if (typeof obj === "string") {
    if (HARDCODED_COLOR_RE.test(obj)) {
      findings.push({ path: pathPrefix, value: obj });
    }
    return findings;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => {
      findings.push(...hasHardcodedColor(item, `${pathPrefix}[${idx}]`));
    });
    return findings;
  }
  if (typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      if (PROSE_METADATA_KEYS.has(k)) continue;
      if (
        SHADOW_KEYS.has(k) &&
        typeof v === "string" &&
        NEUTRAL_BLACK_SHADOW_RE.test(v.trim())
      ) {
        continue;
      }
      const next = pathPrefix ? `${pathPrefix}.${k}` : k;
      findings.push(...hasHardcodedColor(v, next));
    }
  }
  return findings;
}

/**
 * 1. Validate complete 28-role colorScheme token coverage and 6-digit hex format.
 */
export function validateColorSchemeCoverage(colorScheme, source) {
  const checks = [];
  if (!colorScheme || typeof colorScheme !== "object") {
    checks.push(
      makeCheck({
        id: "color-scheme.present",
        category: "color-scheme",
        pass: false,
        message: "Missing colorScheme object",
        source,
        expected: "28-role colorScheme object",
        actual: String(colorScheme),
      })
    );
    return checks;
  }

  const missing = [];
  const invalid = [];
  for (const role of REQUIRED_COLOR_SCHEME_ROLES) {
    const val = colorScheme[role];
    if (val === undefined || val === null || val === "") {
      missing.push(role);
    } else if (!isValidHex6(val)) {
      invalid.push(`${role}=${String(val)}`);
    }
  }

  checks.push(
    makeCheck({
      id: "color-scheme.28-role-coverage",
      category: "color-scheme",
      pass: missing.length === 0,
      message:
        missing.length === 0
          ? `All ${REQUIRED_COLOR_SCHEME_ROLES.length} required colorScheme roles are present`
          : `Missing ${
              missing.length
            } required colorScheme role(s): ${missing.join(", ")}`,
      source,
      expected: `${REQUIRED_COLOR_SCHEME_ROLES.length} roles`,
      actual: `${REQUIRED_COLOR_SCHEME_ROLES.length - missing.length} roles`,
    })
  );

  checks.push(
    makeCheck({
      id: "color-scheme.valid-hex",
      category: "color-scheme",
      pass: invalid.length === 0,
      message:
        invalid.length === 0
          ? "All colorScheme tokens use valid 6-digit #RRGGBB hex values"
          : `Invalid hex token(s) in colorScheme: ${invalid.join(", ")}`,
      source,
      expected: "^#[0-9A-Fa-f]{6}$",
      actual: invalid.length === 0 ? "all valid" : invalid.join(", "),
    })
  );

  return checks;
}

/**
 * 2. Validate structure-vs-palette decoupling and cross-registry parity.
 */
export function validateStructurePaletteDecoupling({
  layoutDef,
  reactLayout,
  legacyLayout,
  source,
}) {
  const checks = [];

  if (layoutDef) {
    const colorFindings = hasHardcodedColor(
      layoutDef,
      layoutDef.id || "layout"
    );
    checks.push(
      makeCheck({
        id: "decoupling.layout-json-no-colors",
        category: "decoupling",
        pass: colorFindings.length === 0,
        message:
          colorFindings.length === 0
            ? `Layout definition "${layoutDef.id}" is free of hardcoded palette colors`
            : `Layout definition "${
                layoutDef.id
              }" contains hardcoded color(s): ${colorFindings
                .map((f) => `${f.path}=${f.value}`)
                .join(", ")}`,
        source,
        expected: "0 color literals in layout definition",
        actual: `${colorFindings.length} color literal(s)`,
      })
    );
  }

  if (reactLayout) {
    const reactColorFindings = hasHardcodedColor(
      reactLayout,
      `LAYOUTS.${reactLayout.id || layoutDef?.id || "unknown"}`
    );
    checks.push(
      makeCheck({
        id: "decoupling.react-layout-no-colors",
        category: "decoupling",
        pass: reactColorFindings.length === 0,
        message:
          reactColorFindings.length === 0
            ? `React LAYOUTS.${
                reactLayout.id || layoutDef?.id
              } contains no hardcoded palette colors`
            : `React LAYOUTS.${
                reactLayout.id || layoutDef?.id
              } embeds color literal(s): ${reactColorFindings
                .map((f) => `${f.path}=${f.value}`)
                .join(", ")}`,
        source: "docs/react/src/theme/layouts.js",
        expected: "0 color literals in React layout definition",
        actual: `${reactColorFindings.length} color literal(s)`,
      })
    );
  }

  if (layoutDef && reactLayout) {
    const mismatches = [];
    if (layoutDef.navModel !== reactLayout.nav) {
      mismatches.push(`navModel(${layoutDef.navModel} != ${reactLayout.nav})`);
    }
    if (layoutDef.cardLook !== reactLayout.look?.card) {
      mismatches.push(
        `cardLook(${layoutDef.cardLook} != ${reactLayout.look?.card})`
      );
    }
    if (layoutDef.headLook !== reactLayout.look?.head) {
      mismatches.push(
        `headLook(${layoutDef.headLook} != ${reactLayout.look?.head})`
      );
    }
    if (layoutDef.segLook !== reactLayout.look?.seg) {
      mismatches.push(
        `segLook(${layoutDef.segLook} != ${reactLayout.look?.seg})`
      );
    }
    if (
      normalizeFontStack(layoutDef.font) !==
      normalizeFontStack(reactLayout.font)
    ) {
      mismatches.push(`font(${layoutDef.font} != ${reactLayout.font})`);
    }
    if (
      normalizeFontStack(layoutDef.displayFont) !==
      normalizeFontStack(reactLayout.dfont)
    ) {
      mismatches.push(
        `displayFont(${layoutDef.displayFont} != ${reactLayout.dfont})`
      );
    }
    if (
      normalizeFontStack(layoutDef.monoFont) !==
      normalizeFontStack(reactLayout.mfont)
    ) {
      mismatches.push(
        `monoFont(${layoutDef.monoFont} != ${reactLayout.mfont})`
      );
    }

    checks.push(
      makeCheck({
        id: "decoupling.react-parity",
        category: "decoupling",
        pass: mismatches.length === 0,
        message:
          mismatches.length === 0
            ? `docs/layout-variations.json and React layouts.js are in structural parity for "${layoutDef.id}"`
            : `Structural parity mismatch between layout-variations.json and React layouts.js: ${mismatches.join(
                "; "
              )}`,
        source: "docs/react/src/theme/layouts.js",
        expected: "exact structural parity",
        actual: mismatches.length === 0 ? "parity" : mismatches.join("; "),
      })
    );

    if (
      layoutDef.stargateTelemetry &&
      typeof layoutDef.stargateTelemetry === "object"
    ) {
      const expectedKeys = Object.keys(layoutDef.stargateTelemetry).sort();
      const reactTelemetry = reactLayout.stargateTelemetry;
      const telemetryMismatches = [];

      if (!reactTelemetry || typeof reactTelemetry !== "object") {
        telemetryMismatches.push(
          `missing stargateTelemetry (${expectedKeys.length} keys expected)`
        );
      } else {
        const actualKeys = Object.keys(reactTelemetry).sort();
        for (const key of expectedKeys) {
          if (!Object.prototype.hasOwnProperty.call(reactTelemetry, key)) {
            telemetryMismatches.push(`missing key ${key}`);
          } else if (
            typeof reactTelemetry[key] !== "number" ||
            reactTelemetry[key] !== layoutDef.stargateTelemetry[key]
          ) {
            telemetryMismatches.push(
              `${key}(${layoutDef.stargateTelemetry[key]} != ${reactTelemetry[key]})`
            );
          }
        }
        for (const key of actualKeys) {
          if (
            !Object.prototype.hasOwnProperty.call(
              layoutDef.stargateTelemetry,
              key
            )
          ) {
            telemetryMismatches.push(`unexpected key ${key}`);
          }
        }
      }

      checks.push(
        makeCheck({
          id: "decoupling.stargate-telemetry-parity",
          category: "decoupling",
          pass: telemetryMismatches.length === 0,
          message:
            telemetryMismatches.length === 0
              ? `LAYOUTS.${layoutDef.id}.stargateTelemetry matches all ${expectedKeys.length} canonical tokens in docs/layout-variations.json`
              : `stargateTelemetry parity mismatch for "${
                  layoutDef.id
                }": ${telemetryMismatches.join("; ")}`,
          source: "docs/shared/layouts.js",
          expected: `${expectedKeys.length} exact numeric stargateTelemetry tokens`,
          actual:
            telemetryMismatches.length === 0
              ? `${expectedKeys.length} matching tokens`
              : telemetryMismatches.join("; "),
        })
      );
    }
  } else if (layoutDef && !reactLayout) {
    checks.push(
      makeCheck({
        id: "decoupling.react-parity",
        category: "decoupling",
        pass: false,
        message: `Layout "${layoutDef.id}" is missing from docs/react/src/theme/layouts.js`,
        source: "docs/react/src/theme/layouts.js",
        expected: `LAYOUTS.${layoutDef.id}`,
        actual: "undefined",
      })
    );
  }

  if (layoutDef && legacyLayout) {
    const legacyMismatches = [];
    if (layoutDef.navModel !== legacyLayout.nav) {
      legacyMismatches.push(
        `navModel(${layoutDef.navModel} != ${legacyLayout.nav})`
      );
    }
    if (layoutDef.cardLook !== legacyLayout.look?.card) {
      legacyMismatches.push(
        `cardLook(${layoutDef.cardLook} != ${legacyLayout.look?.card})`
      );
    }
    if (layoutDef.headLook !== legacyLayout.look?.head) {
      legacyMismatches.push(
        `headLook(${layoutDef.headLook} != ${legacyLayout.look?.head})`
      );
    }
    if (layoutDef.segLook !== legacyLayout.look?.seg) {
      legacyMismatches.push(
        `segLook(${layoutDef.segLook} != ${legacyLayout.look?.seg})`
      );
    }
    checks.push(
      makeCheck({
        id: "decoupling.legacy-js-parity",
        category: "decoupling",
        pass: legacyMismatches.length === 0,
        message:
          legacyMismatches.length === 0
            ? `Legacy docs/${layoutDef.id}.js layout matches docs/layout-variations.json`
            : `Legacy layout JS drift for "${
                layoutDef.id
              }": ${legacyMismatches.join("; ")}`,
        source: `docs/${layoutDef.id}.js`,
        expected: "structural parity with layout-variations.json",
        actual:
          legacyMismatches.length === 0
            ? "parity"
            : legacyMismatches.join("; "),
      })
    );
  }

  return checks;
}

/**
 * 3. Validate WCAG 2.2 contrast ratios:
 *    >= 4.5:1 for text/foreground pairs
 *    >= 3.0:1 for UI chrome / non-text indicators
 */
export function validateWcagContrast(colorScheme, source) {
  const checks = [];
  if (!colorScheme || typeof colorScheme !== "object") return checks;

  const textPairs = [
    ["onBackground", "background"],
    ["onSurface", "surface"],
    ["onSurfaceVariant", "surface"],
    ["onSurfaceVariant", "surfaceVariant"],
    ["onPrimary", "primary"],
    ["onPrimaryContainer", "primaryContainer"],
    ["onSecondary", "secondary"],
    ["onSecondaryContainer", "secondaryContainer"],
    ["onTertiary", "tertiary"],
    ["onTertiaryContainer", "tertiaryContainer"],
    ["onError", "error"],
    ["onErrorContainer", "errorContainer"],
    ["inverseOnSurface", "inverseSurface"],
  ];

  for (const [fgKey, bgKey] of textPairs) {
    const fg = colorScheme[fgKey];
    const bg = colorScheme[bgKey];
    if (!fg || !bg) continue;
    const ratio = contrastRatio(fg, bg);
    if (ratio === null) continue;
    const rounded = Math.round(ratio * 100) / 100;
    checks.push(
      makeCheck({
        id: `wcag.text-contrast.${fgKey}-on-${bgKey}`,
        category: "wcag-contrast",
        pass: ratio >= WCAG_TEXT_MIN,
        message:
          ratio >= WCAG_TEXT_MIN
            ? `${fgKey} (${fg}) on ${bgKey} (${bg}) contrast is ${rounded.toFixed(
                2
              )}:1 (>= ${WCAG_TEXT_MIN}:1)`
            : `${fgKey} (${fg}) on ${bgKey} (${bg}) contrast is ${rounded.toFixed(
                2
              )}:1 (requires >= ${WCAG_TEXT_MIN}:1)`,
        source,
        expected: `>= ${WCAG_TEXT_MIN}:1`,
        actual: `${rounded.toFixed(2)}:1`,
      })
    );
  }

  // Interactive/structural chrome requires >= 3.0:1 (WCAG 2.1 §1.4.11).
  // Per D211 (docs/DESIGN_LANGUAGE.md §2.1), decorative `outlineVariant`
  // (`V.outv`) hairlines, 1px borders, and divider rules are exempt from the
  // 3.0:1 bar and are intentionally excluded from `uiPairs`.
  const uiPairs = [
    ["outline", "surface"],
    ["primary", "surface"],
    ["error", "surface"],
  ];

  for (const [fgKey, bgKey] of uiPairs) {
    const fg = colorScheme[fgKey];
    const bg = colorScheme[bgKey];
    if (!fg || !bg) continue;
    const ratio = contrastRatio(fg, bg);
    if (ratio === null) continue;
    const rounded = Math.round(ratio * 100) / 100;
    checks.push(
      makeCheck({
        id: `wcag.ui-contrast.${fgKey}-on-${bgKey}`,
        category: "wcag-contrast",
        pass: ratio >= WCAG_UI_MIN,
        message:
          ratio >= WCAG_UI_MIN
            ? `UI chrome ${fgKey} (${fg}) on ${bgKey} (${bg}) contrast is ${rounded.toFixed(
                2
              )}:1 (>= ${WCAG_UI_MIN}:1)`
            : `UI chrome ${fgKey} (${fg}) on ${bgKey} (${bg}) contrast is ${rounded.toFixed(
                2
              )}:1 (requires >= ${WCAG_UI_MIN}:1)`,
        source,
        expected: `>= ${WCAG_UI_MIN}:1`,
        actual: `${rounded.toFixed(2)}:1`,
      })
    );
  }

  return checks;
}

/**
 * 4. Validate status hue hygiene: semantic status colors remain distinct and accessible.
 */
export function validateStatusHueHygiene(colorScheme, paletteJsEntry, source) {
  const checks = [];

  if (colorScheme) {
    const errHex = normalizeHex(colorScheme.error);
    const priHex = normalizeHex(colorScheme.primary);
    const bgHex = normalizeHex(colorScheme.background);
    const surfHex = normalizeHex(colorScheme.surface);

    if (errHex && bgHex && surfHex) {
      const ratioBg = contrastRatio(errHex, bgHex);
      const ratioSurf = contrastRatio(errHex, surfHex);
      const minRatio = Math.min(ratioBg ?? 0, ratioSurf ?? 0);
      checks.push(
        makeCheck({
          id: "status-hue.error-visibility",
          category: "status-hue",
          pass: minRatio >= WCAG_UI_MIN,
          message:
            minRatio >= WCAG_UI_MIN
              ? `Semantic error token (${errHex}) meets >= ${WCAG_UI_MIN}:1 visibility on background and surface (${minRatio.toFixed(
                  2
                )}:1)`
              : `Semantic error token (${errHex}) has insufficient visibility (${minRatio.toFixed(
                  2
                )}:1 < ${WCAG_UI_MIN}:1)`,
          source,
          expected: `>= ${WCAG_UI_MIN}:1`,
          actual: `${minRatio.toFixed(2)}:1`,
        })
      );
    }

    if (errHex && priHex) {
      const errHsl = hexToHsl(errHex);
      const priHsl = hexToHsl(priHex);
      const sameHex = errHex === priHex;
      const dist = errHsl && priHsl ? hueDistance(errHsl.h, priHsl.h) : 0;
      const lumDiff = contrastRatio(errHex, priHex) ?? 1;
      const distinct = !sameHex && (dist >= 15 || lumDiff >= 1.5);
      checks.push(
        makeCheck({
          id: "status-hue.error-distinct-from-primary",
          category: "status-hue",
          pass: distinct,
          message: distinct
            ? `Semantic error (${errHex}) is distinguishable from primary (${priHex}) (hue delta ${dist}deg)`
            : `Semantic error (${errHex}) collides with primary (${priHex}) (hue delta ${dist}deg, contrast ${lumDiff.toFixed(
                2
              )}:1)`,
          source,
          expected: "distinct hue (>= 15deg) or luminance separation",
          actual: `${errHex} vs ${priHex} (${dist}deg)`,
        })
      );
    }
  }

  if (paletteJsEntry?.c) {
    const c = paletteJsEntry.c;
    const okHex = normalizeHex(c.ok);
    const warnHex = normalizeHex(c.warn);
    const errHex = normalizeHex(c.err);
    const onOkHex = normalizeHex(c.onok);
    const onWarnHex = normalizeHex(c.onwarn);
    const onErrHex = normalizeHex(c.onerr || colorScheme?.onError);
    const bgHex = normalizeHex(c.bg || colorScheme?.background);
    const surfHex = normalizeHex(c.surf || colorScheme?.surface || c.bg);
    const checkSource = source || "docs/react/src/theme/palettes.js";

    if (okHex && warnHex && errHex) {
      const allUnique =
        okHex !== warnHex && okHex !== errHex && warnHex !== errHex;
      const okHsl = hexToHsl(okHex);
      const warnHsl = hexToHsl(warnHex);
      const errHsl = hexToHsl(errHex);
      const dOkErr = okHsl && errHsl ? hueDistance(okHsl.h, errHsl.h) : 0;
      const dWarnErr = warnHsl && errHsl ? hueDistance(warnHsl.h, errHsl.h) : 0;
      const dOkWarn = okHsl && warnHsl ? hueDistance(okHsl.h, warnHsl.h) : 0;

      const distinct =
        allUnique &&
        (dOkErr >= 15 || (contrastRatio(okHex, errHex) ?? 1) >= 1.5) &&
        (dWarnErr >= 12 || (contrastRatio(warnHex, errHex) ?? 1) >= 1.5) &&
        (dOkWarn >= 12 || (contrastRatio(okHex, warnHex) ?? 1) >= 1.5);

      checks.push(
        makeCheck({
          id: "status-hue.semantic-triad-distinct",
          category: "status-hue",
          pass: distinct,
          message: distinct
            ? `Status triad ok (${okHex}), warn (${warnHex}), err (${errHex}) are visually distinct`
            : `Status triad collision detected: ok=${okHex}, warn=${warnHex}, err=${errHex} (hue deltas ok/err=${dOkErr}deg, warn/err=${dWarnErr}deg, ok/warn=${dOkWarn}deg)`,
          source: checkSource,
          expected: "distinct ok / warn / err status hues",
          actual: `ok=${okHex}, warn=${warnHex}, err=${errHex}`,
        })
      );
    }

    const statusPairs = [
      ["ok", okHex, "onok", onOkHex],
      ["warn", warnHex, "onwarn", onWarnHex],
      ["err", errHex, "onerr", onErrHex],
    ];

    if (surfHex) {
      for (const [role, val] of statusPairs) {
        if (!val) continue;
        const r = contrastRatio(val, surfHex);
        if (r === null) continue;
        checks.push(
          makeCheck({
            id: `status-hue.${role}-contrast`,
            category: "status-hue",
            pass: r >= WCAG_TEXT_MIN,
            message:
              r >= WCAG_TEXT_MIN
                ? `Status "${role}" (${val}) on surface (${surfHex}) contrast is ${r.toFixed(
                    2
                  )}:1 (>= ${WCAG_TEXT_MIN}:1)`
                : `Status "${role}" (${val}) on surface (${surfHex}) contrast is ${r.toFixed(
                    2
                  )}:1 (requires >= ${WCAG_TEXT_MIN}:1)`,
            source: checkSource,
            expected: `>= ${WCAG_TEXT_MIN}:1`,
            actual: `${r.toFixed(2)}:1`,
          })
        );
      }
    }

    if (bgHex) {
      for (const [role, val] of statusPairs) {
        if (!val) continue;
        const r = contrastRatio(val, bgHex);
        if (r === null) continue;
        checks.push(
          makeCheck({
            id: `status-hue.${role}-background-contrast`,
            category: "status-hue",
            pass: r >= WCAG_TEXT_MIN,
            message:
              r >= WCAG_TEXT_MIN
                ? `Status "${role}" (${val}) on background (${bgHex}) contrast is ${r.toFixed(
                    2
                  )}:1 (>= ${WCAG_TEXT_MIN}:1)`
                : `Status "${role}" (${val}) on background (${bgHex}) contrast is ${r.toFixed(
                    2
                  )}:1 (requires >= ${WCAG_TEXT_MIN}:1)`,
            source: checkSource,
            expected: `>= ${WCAG_TEXT_MIN}:1`,
            actual: `${r.toFixed(2)}:1`,
          })
        );
      }
    }

    for (const [role, val, onRole, onVal] of statusPairs) {
      if (!val || !onVal) continue;
      const r = contrastRatio(onVal, val);
      if (r === null) continue;
      checks.push(
        makeCheck({
          id: `status-hue.${onRole}-contrast`,
          category: "status-hue",
          pass: r >= WCAG_TEXT_MIN,
          message:
            r >= WCAG_TEXT_MIN
              ? `Status foreground "${onRole}" (${onVal}) on "${role}" (${val}) contrast is ${r.toFixed(
                  2
                )}:1 (>= ${WCAG_TEXT_MIN}:1)`
              : `Status foreground "${onRole}" (${onVal}) on "${role}" (${val}) contrast is ${r.toFixed(
                  2
                )}:1 (requires >= ${WCAG_TEXT_MIN}:1)`,
          source: checkSource,
          expected: `>= ${WCAG_TEXT_MIN}:1`,
          actual: `${r.toFixed(2)}:1`,
        })
      );
    }
  }

  return checks;
}

export const SURFACE_CONTAINER_STEPS = Object.freeze([
  "surfaceContainerLowest",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
]);

export const MAX_SURFACE_HUE_DELTA = 55;

/**
 * 4b. Validate surface-container elevation ladder:
 *     - all 5 steps present and valid 6-digit hex
 *     - 5 distinct hex values (no collapsed steps)
 *     - monotonic relative luminance ordering by darkMode
 *     - surfaceContainerLow and surfaceContainer separated from background
 *     - hue alignment with canonical chromatic surface / surfaceVariant
 */
export function validateSurfaceHierarchy(
  colorScheme,
  surfaceContainers,
  darkMode,
  source
) {
  const checks = [];
  const checkSource = source || "scripts/theme-catalog-overlay.json";

  if (!surfaceContainers || typeof surfaceContainers !== "object") {
    checks.push(
      makeCheck({
        id: "surface-hierarchy.valid-hex",
        category: "surface-hierarchy",
        pass: false,
        message: "Missing surfaceContainers object",
        source: checkSource,
        expected: "5-step surfaceContainers object with #RRGGBB hex values",
        actual: String(surfaceContainers),
      })
    );
    return checks;
  }

  const invalidSteps = [];
  const normalizedSteps = [];
  for (const step of SURFACE_CONTAINER_STEPS) {
    const raw = surfaceContainers[step];
    if (!isValidHex6(raw)) {
      invalidSteps.push(`${step}=${String(raw)}`);
    } else {
      normalizedSteps.push({ step, hex: normalizeHex(raw) });
    }
  }

  checks.push(
    makeCheck({
      id: "surface-hierarchy.valid-hex",
      category: "surface-hierarchy",
      pass: invalidSteps.length === 0,
      message:
        invalidSteps.length === 0
          ? "All 5 surfaceContainer steps use valid 6-digit #RRGGBB hex values"
          : `Invalid or missing surfaceContainer hex value(s): ${invalidSteps.join(
              ", "
            )}`,
      source: checkSource,
      expected: "5 valid #RRGGBB hex values",
      actual: invalidSteps.length === 0 ? "all valid" : invalidSteps.join(", "),
    })
  );

  if (invalidSteps.length > 0) {
    return checks;
  }

  const uniqueHexes = new Set(normalizedSteps.map((s) => s.hex));
  const fiveDistinct = uniqueHexes.size === SURFACE_CONTAINER_STEPS.length;
  checks.push(
    makeCheck({
      id: "surface-hierarchy.five-distinct-steps",
      category: "surface-hierarchy",
      pass: fiveDistinct,
      message: fiveDistinct
        ? "All 5 surfaceContainer elevation steps are distinct"
        : `Collapsed surfaceContainer ladder: only ${
            uniqueHexes.size
          } distinct value(s) across 5 steps (${normalizedSteps
            .map((s) => `${s.step}=${s.hex}`)
            .join(", ")})`,
      source: checkSource,
      expected: "5 distinct surfaceContainer hex values",
      actual: `${uniqueHexes.size} distinct value(s)`,
    })
  );

  const isDark = Boolean(darkMode);
  const lums = normalizedSteps.map((s) => ({
    ...s,
    lum: relativeLuminance(s.hex),
  }));
  const monotonicViolations = [];
  for (let i = 0; i < lums.length - 1; i++) {
    const curr = lums[i];
    const next = lums[i + 1];
    const ordered = isDark ? curr.lum < next.lum : curr.lum > next.lum;
    if (!ordered) {
      monotonicViolations.push(
        `${curr.step}(${curr.hex}, L=${curr.lum.toFixed(4)}) ${
          isDark ? ">=" : "<="
        } ${next.step}(${next.hex}, L=${next.lum.toFixed(4)})`
      );
    }
  }
  checks.push(
    makeCheck({
      id: "surface-hierarchy.monotonic-luminance",
      category: "surface-hierarchy",
      pass: monotonicViolations.length === 0,
      message:
        monotonicViolations.length === 0
          ? `surfaceContainer luminance is strictly ${
              isDark ? "increasing" : "decreasing"
            } for ${isDark ? "dark" : "light"} mode`
          : `Non-monotonic surfaceContainer luminance (${
              isDark ? "dark" : "light"
            } mode): ${monotonicViolations.join("; ")}`,
      source: checkSource,
      expected: isDark
        ? "strictly increasing luminance from Lowest to Highest"
        : "strictly decreasing luminance from Lowest to Highest",
      actual:
        monotonicViolations.length === 0
          ? "monotonic"
          : monotonicViolations.join("; "),
    })
  );

  const bgHex = normalizeHex(colorScheme?.background);
  if (bgHex) {
    const lowHex = normalizedSteps[1].hex;
    const defaultHex = normalizedSteps[2].hex;
    const bgMatches = [];
    if (lowHex === bgHex) bgMatches.push(`surfaceContainerLow=${lowHex}`);
    if (defaultHex === bgHex) bgMatches.push(`surfaceContainer=${defaultHex}`);
    checks.push(
      makeCheck({
        id: "surface-hierarchy.background-separation",
        category: "surface-hierarchy",
        pass: bgMatches.length === 0,
        message:
          bgMatches.length === 0
            ? `surfaceContainerLow (${lowHex}) and surfaceContainer (${defaultHex}) are separated from background (${bgHex})`
            : `Card container step matches background (${bgHex}): ${bgMatches.join(
                ", "
              )}`,
        source: checkSource,
        expected: `surfaceContainerLow and surfaceContainer != ${bgHex}`,
        actual: bgMatches.length === 0 ? "separated" : bgMatches.join(", "),
      })
    );
  }

  const surfHex = normalizeHex(colorScheme?.surface);
  const surfVarHex = normalizeHex(colorScheme?.surfaceVariant);
  const chromaticRefs = [];
  if (surfHex && !isAchromatic(surfHex)) {
    chromaticRefs.push({
      role: "surface",
      hex: surfHex,
      hsl: hexToHsl(surfHex),
    });
  }
  if (surfVarHex && !isAchromatic(surfVarHex)) {
    chromaticRefs.push({
      role: "surfaceVariant",
      hex: surfVarHex,
      hsl: hexToHsl(surfVarHex),
    });
  }

  if (chromaticRefs.length > 0) {
    const bothStronglyChromatic =
      Boolean(surfHex && surfVarHex) &&
      !isAchromatic(surfHex, 0.2) &&
      !isAchromatic(surfVarHex, 0.2);

    const hueViolations = [];
    for (const { step, hex } of normalizedSteps) {
      const hsl = hexToHsl(hex);
      if (!hsl) continue;
      if (!isAchromatic(hex)) {
        const minDelta = Math.min(
          ...chromaticRefs.map((ref) => hueDistance(hsl.h, ref.hsl.h))
        );
        if (minDelta > MAX_SURFACE_HUE_DELTA) {
          hueViolations.push(
            `${step}=${hex} (hue ${hsl.h}deg, ${minDelta}deg from canonical surface)`
          );
        }
      } else if (
        bothStronglyChromatic &&
        step !== "surfaceContainerLowest" &&
        hsl.l > 0.04 &&
        hsl.l < 0.96 &&
        hsl.s <= 0.14
      ) {
        hueViolations.push(
          `${step}=${hex} is neutral grey (s=${hsl.s.toFixed(
            2
          )}) despite chromatic canonical surfaces (${surfHex}, ${surfVarHex})`
        );
      }
    }

    checks.push(
      makeCheck({
        id: "surface-hierarchy.hue-alignment",
        category: "surface-hierarchy",
        pass: hueViolations.length === 0,
        message:
          hueViolations.length === 0
            ? `surfaceContainer hues align with canonical chromatic surface tokens (${chromaticRefs
                .map((r) => `${r.role}=${r.hex}`)
                .join(", ")})`
            : `surfaceContainer hue misalignment: ${hueViolations.join("; ")}`,
        source: checkSource,
        expected: `hue within <= ${MAX_SURFACE_HUE_DELTA}deg of canonical chromatic surfaces and tinted when canonical surfaces are chromatic`,
        actual:
          hueViolations.length === 0 ? "aligned" : hueViolations.join("; "),
      })
    );
  }

  return checks;
}

/**
 * 5. Validate global accessibility invariants:
 *    - prefers-reduced-motion support
 *    - visible keyboard focus indicators
 *    - minimum interactive target-size discipline
 */
export function validateAccessibilityInvariants(impl) {
  const checks = [];
  const css = impl?.indexCss || "";
  const motionHook = impl?.reducedMotionHook || "";
  const computeTheme = impl?.computeThemeJs || "";
  const lookJs = impl?.lookJs || "";
  const bottomTabs = impl?.bottomTabsJsx || "";

  const hasCssReducedMotion =
    /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i.test(css) &&
    /animation\s*:\s*none/i.test(css);
  checks.push(
    makeCheck({
      id: "a11y.prefers-reduced-motion.css",
      category: "accessibility",
      pass: hasCssReducedMotion,
      message: hasCssReducedMotion
        ? "CSS enforces @media (prefers-reduced-motion: reduce) animation suppression"
        : "Missing @media (prefers-reduced-motion: reduce) animation suppression in docs/react/src/index.css",
      source: "docs/react/src/index.css",
      expected: "@media (prefers-reduced-motion: reduce) with animation: none",
      actual: hasCssReducedMotion ? "present" : "missing",
    })
  );

  const hasHookReducedMotion =
    /prefers-reduced-motion\s*:\s*reduce/i.test(motionHook) &&
    /matchMedia/.test(motionHook);
  checks.push(
    makeCheck({
      id: "a11y.prefers-reduced-motion.hook",
      category: "accessibility",
      pass: hasHookReducedMotion,
      message: hasHookReducedMotion
        ? "Runtime usePrefersReducedMotion hook subscribes to prefers-reduced-motion"
        : "Missing matchMedia prefers-reduced-motion support in usePrefersReducedMotion.js",
      source: "docs/react/src/hooks/usePrefersReducedMotion.js",
      expected: "matchMedia('(prefers-reduced-motion: reduce)')",
      actual: hasHookReducedMotion ? "present" : "missing",
    })
  );

  const hasFocusVisible =
    /:focus-visible\s*\{[\s\S]*?outline\s*:\s*2px\s+solid/i.test(css);
  checks.push(
    makeCheck({
      id: "a11y.focus-visible.css",
      category: "accessibility",
      pass: hasFocusVisible,
      message: hasFocusVisible
        ? "Global :focus-visible rules define a >= 2px solid focus outline"
        : "Missing global :focus-visible outline (>= 2px solid) in docs/react/src/index.css",
      source: "docs/react/src/index.css",
      expected: ":focus-visible { outline: 2px solid ... }",
      actual: hasFocusVisible ? "present" : "missing",
    })
  );

  const hasFocusRingContrastGuard =
    /focusRing/.test(computeTheme) &&
    /(?:getContrastRatio|ratio)\(\s*focusRing\s*,\s*V\.bg\s*\)\s*<\s*3\.0/.test(
      computeTheme
    );
  checks.push(
    makeCheck({
      id: "a11y.focus-ring.contrast-guard",
      category: "accessibility",
      pass: hasFocusRingContrastGuard,
      message: hasFocusRingContrastGuard
        ? "computeTheme.js enforces >= 3.0:1 focus ring contrast against background"
        : "computeTheme.js is missing >= 3.0:1 focus ring contrast guard",
      source: "docs/react/src/theme/computeTheme.js",
      expected: "focusRing contrast guard >= 3.0:1",
      actual: hasFocusRingContrastGuard ? "present" : "missing",
    })
  );

  const mobileTargetMatch = computeTheme.match(
    /touchTargetMinMobile[^\n]*?(\d+)px/
  );
  const desktopTargetMatch = computeTheme.match(
    /touchTargetMinDesktop[^\n]*?(\d+)px/
  );
  const mobilePx = mobileTargetMatch ? parseInt(mobileTargetMatch[1], 10) : 0;
  const desktopPx = desktopTargetMatch
    ? parseInt(desktopTargetMatch[1], 10)
    : 0;
  const targetTokensPass =
    mobilePx >= MIN_TARGET_TOUCH_PX && desktopPx >= MIN_TARGET_DESKTOP_PX;
  checks.push(
    makeCheck({
      id: "a11y.target-size.tokens",
      category: "accessibility",
      pass: targetTokensPass,
      message: targetTokensPass
        ? `Spatial target-size tokens meet floors (mobile=${mobilePx}px >= ${MIN_TARGET_TOUCH_PX}px, desktop=${desktopPx}px >= ${MIN_TARGET_DESKTOP_PX}px)`
        : `Spatial target-size tokens below floor (mobile=${mobilePx}px, desktop=${desktopPx}px)`,
      source: "docs/react/src/theme/computeTheme.js",
      expected: `mobile >= ${MIN_TARGET_TOUCH_PX}px, desktop >= ${MIN_TARGET_DESKTOP_PX}px`,
      actual: `mobile=${mobilePx}px, desktop=${desktopPx}px`,
    })
  );

  const actionBtnMatch = lookJs.match(/height\s*:\s*["'](\d+)px["']/);
  const actionBtnPx = actionBtnMatch ? parseInt(actionBtnMatch[1], 10) : 0;
  const bottomTabMatch = bottomTabs.match(/minHeight\s*:\s*["'](\d+)px["']/);
  const bottomTabPx = bottomTabMatch ? parseInt(bottomTabMatch[1], 10) : 0;
  const controlTargetsPass =
    actionBtnPx >= MIN_TARGET_TOUCH_PX && bottomTabPx >= MIN_TARGET_TOUCH_PX;
  checks.push(
    makeCheck({
      id: "a11y.target-size.controls",
      category: "accessibility",
      pass: controlTargetsPass,
      message: controlTargetsPass
        ? `Interactive controls meet ${MIN_TARGET_TOUCH_PX}px touch target discipline (actionButton=${actionBtnPx}px, bottomTabs=${bottomTabPx}px)`
        : `Interactive control height below ${MIN_TARGET_TOUCH_PX}px floor (actionButton=${actionBtnPx}px, bottomTabs=${bottomTabPx}px)`,
      source: "docs/react/src/theme/look.js",
      expected: `>= ${MIN_TARGET_TOUCH_PX}px`,
      actual: `actionButton=${actionBtnPx}px, bottomTabs=${bottomTabPx}px`,
    })
  );

  return checks;
}

/**
 * 6. Layout-family structural invariant validators.
 */
export function validateMetroInvariants({
  layoutDef,
  reactLayout,
  pairedThemes = [],
  impl,
}) {
  const checks = [];
  const layoutSource = "docs/layout-variations.json";

  // 0px corners on layout definition
  const sharpProfile = layoutDef?.cornerProfile === "SHARP";
  const zeroRadii =
    reactLayout &&
    ["rs", "rl", "rp", "navr"].every((k) => parsePx(reactLayout.s?.[k]) === 0);
  checks.push(
    makeCheck({
      id: "metro.zero-corners.layout",
      category: "layout-invariant",
      pass: Boolean(sharpProfile && zeroRadii),
      message:
        sharpProfile && zeroRadii
          ? "Metro layout enforces SHARP profile with 0px corners (rs/rl/rp/navr = 0px)"
          : "Metro layout must enforce SHARP cornerProfile and 0px radii across rs/rl/rp/navr",
      source: layoutSource,
      expected: "SHARP, rs=rl=rp=navr=0px",
      actual: `${layoutDef?.cornerProfile}, s=${JSON.stringify(
        reactLayout?.s
      )}`,
    })
  );

  // Flat card surface & lowercase pivot headers
  const flatAndPivot =
    layoutDef?.navModel === "TILES" &&
    layoutDef?.cardLook === "flat" &&
    layoutDef?.headLook === "pivot" &&
    layoutDef?.segLook === "pivot";
  checks.push(
    makeCheck({
      id: "metro.flat-and-pivot-headers",
      category: "layout-invariant",
      pass: flatAndPivot,
      message: flatAndPivot
        ? "Metro layout specifies TILES nav, flat cardLook, and pivot head/seg looks"
        : `Metro layout requires navModel=TILES, cardLook=flat, headLook=pivot, segLook=pivot`,
      source: layoutSource,
      expected: "navModel=TILES, cardLook=flat, headLook=pivot, segLook=pivot",
      actual: `navModel=${layoutDef?.navModel}, cardLook=${layoutDef?.cardLook}, headLook=${layoutDef?.headLook}, segLook=${layoutDef?.segLook}`,
    })
  );

  const lookHasLowercasePivot =
    /pivot\s*:\s*\{[\s\S]*?textTransform\s*:\s*["']lowercase["']/i.test(
      impl?.lookJs || ""
    );
  checks.push(
    makeCheck({
      id: "metro.lowercase-pivot-renderer",
      category: "layout-invariant",
      pass: lookHasLowercasePivot,
      message: lookHasLowercasePivot
        ? "Pivot header/segment renderer enforces textTransform: lowercase"
        : "Pivot segment renderer in look.js must enforce textTransform: lowercase",
      source: "docs/react/src/theme/look.js",
      expected: 'textTransform: "lowercase"',
      actual: lookHasLowercasePivot ? "lowercase" : "missing",
    })
  );

  // Per-theme checks (metro-cyan, metro-zune, windows-phone-metro)
  for (const theme of pairedThemes) {
    const src = theme.source;
    const cs = theme.data?.colorScheme || {};
    const effects = theme.data?.effects || {};
    const desktop = theme.data?.adaptation?.desktopAdaptation || {};

    const isVoid = normalizeHex(cs.background) === "#000000";
    checks.push(
      makeCheck({
        id: `metro.${theme.id}.void-background`,
        category: "layout-invariant",
        pass: isVoid,
        message: isVoid
          ? `${theme.id} uses pure #000000 void background`
          : `${theme.id} background is ${cs.background}, expected pure #000000 void`,
        source: src,
        expected: "#000000",
        actual: cs.background,
      })
    );

    const shadowsDisabled = effects.shadows?.enabled === false;
    const noBlur = !effects.blur?.enabled;
    const wcShadow = desktop.windowChrome?.shadow || "";
    const flatWindowShadow = !wcShadow || wcShadow.toLowerCase() === "none";
    const flatSurface = shadowsDisabled && noBlur && flatWindowShadow;
    checks.push(
      makeCheck({
        id: `metro.${theme.id}.flat-surfaces`,
        category: "layout-invariant",
        pass: flatSurface,
        message: flatSurface
          ? `${theme.id} enforces flat surfaces (shadows disabled, no blur)`
          : `${theme.id} violates Metro flat-surface discipline (shadows.enabled=${effects.shadows?.enabled}, windowChrome.shadow="${wcShadow}")`,
        source: src,
        expected: 'effects.shadows.enabled=false, windowChrome.shadow="none"',
        actual: `shadows.enabled=${effects.shadows?.enabled}, windowChrome.shadow="${wcShadow}"`,
      })
    );

    const radii = [
      desktop.windowChrome?.panelRadius,
      desktop.windowChrome?.controlRadius,
      desktop.menuBar?.dropdownRadius,
      desktop.taskbar?.buttonRadius,
      desktop.taskbar?.quickChatBorderRadius,
      desktop.cameraHud?.panelRadius,
      desktop.cameraHud?.buttonRadius,
    ];
    const allZero = radii.every((r) => r === 0);
    const sharpCornerStyle = desktop.windowChrome?.cornerStyle === "sharp";
    checks.push(
      makeCheck({
        id: `metro.${theme.id}.zero-corners`,
        category: "layout-invariant",
        pass: allZero && sharpCornerStyle,
        message:
          allZero && sharpCornerStyle
            ? `${theme.id} enforces 0px corners across all desktopAdaptation controls`
            : `${theme.id} has non-zero corner radii or non-sharp cornerStyle`,
        source: src,
        expected: "cornerStyle=sharp, all radii=0",
        actual: `cornerStyle=${
          desktop.windowChrome?.cornerStyle
        }, radii=${JSON.stringify(radii)}`,
      })
    );

    // Single-accent discipline: secondary & tertiary must be neutral/achromatic
    // or within 25deg hue family of primary.
    const priHsl = hexToHsl(cs.primary);
    const secHsl = hexToHsl(cs.secondary);
    const terHsl = hexToHsl(cs.tertiary);
    const secOk =
      isAchromatic(cs.secondary) ||
      (priHsl && secHsl && hueDistance(priHsl.h, secHsl.h) <= 25);
    const terOk =
      isAchromatic(cs.tertiary) ||
      (priHsl && terHsl && hueDistance(priHsl.h, terHsl.h) <= 25);
    const singleAccent = Boolean(secOk && terOk);
    checks.push(
      makeCheck({
        id: `metro.${theme.id}.single-accent`,
        category: "layout-invariant",
        pass: singleAccent,
        message: singleAccent
          ? `${theme.id} upholds Metro single-accent discipline (secondary/tertiary are neutral or same-hue tints of primary)`
          : `${theme.id} introduces competing accent hues (primary=${cs.primary}, secondary=${cs.secondary}, tertiary=${cs.tertiary})`,
        source: src,
        expected: "secondary & tertiary neutral or within 25deg of primary",
        actual: `primary=${cs.primary}, secondary=${cs.secondary}, tertiary=${cs.tertiary}`,
      })
    );
  }

  return checks;
}

export function validateLcarsInvariants({
  layoutDef,
  reactLayout,
  legacyAliases = {},
  pairedThemes = [],
  impl,
}) {
  const checks = [];
  const layoutSource = "docs/layout-variations.json";

  // Sweep / elbow geometry + alias parity
  const sweepLayoutOk =
    layoutDef?.navModel === "SWEEP" &&
    layoutDef?.headLook === "sweep" &&
    layoutDef?.cardLook === "cap" &&
    layoutDef?.cornerProfile === "PILLED";
  checks.push(
    makeCheck({
      id: "lcars.sweep-layout-contract",
      category: "layout-invariant",
      pass: sweepLayoutOk,
      message: sweepLayoutOk
        ? "LCARS layout specifies SWEEP nav, PILLED cornerProfile, cap cardLook, and sweep headLook"
        : "LCARS layout must specify navModel=SWEEP, cornerProfile=PILLED, cardLook=cap, headLook=sweep",
      source: layoutSource,
      expected:
        "navModel=SWEEP, cornerProfile=PILLED, cardLook=cap, headLook=sweep",
      actual: `navModel=${layoutDef?.navModel}, cornerProfile=${layoutDef?.cornerProfile}, cardLook=${layoutDef?.cardLook}, headLook=${layoutDef?.headLook}`,
    })
  );

  // Pill rounding (999px) on outer end caps only
  const outerCapOnly =
    reactLayout?.s?.rs === "999px" &&
    reactLayout?.s?.navr === "0 999px 999px 0" &&
    parsePx(reactLayout?.s?.rl) > 0 &&
    parsePx(reactLayout?.s?.rl) < 999;
  checks.push(
    makeCheck({
      id: "lcars.pill-outer-caps-only",
      category: "layout-invariant",
      pass: Boolean(outerCapOnly),
      message: outerCapOnly
        ? 'LCARS enforces 999px pill rounding on outer end caps only (navr="0 999px 999px 0", finite inner elbow radius)'
        : `LCARS must apply 999px pill rounding to outer end caps only (got rs=${reactLayout?.s?.rs}, navr=${reactLayout?.s?.navr}, rl=${reactLayout?.s?.rl})`,
      source: "docs/react/src/theme/layouts.js",
      expected: 'rs="999px", navr="0 999px 999px 0", finite rl',
      actual: `rs=${reactLayout?.s?.rs}, navr=${reactLayout?.s?.navr}, rl=${reactLayout?.s?.rl}`,
    })
  );

  // Condensed uppercase type (Antonio)
  const hasAntonio = /antonio/i.test(layoutDef?.displayFont || "");
  const consoleFrame = impl?.consoleFrameJsx || "";
  const hasUppercaseTitle =
    /cfTitle\s*=\s*\{[\s\S]*?textTransform\s*:\s*["']uppercase["']/i.test(
      consoleFrame
    );
  checks.push(
    makeCheck({
      id: "lcars.condensed-uppercase-antonio",
      category: "layout-invariant",
      pass: hasAntonio && hasUppercaseTitle,
      message:
        hasAntonio && hasUppercaseTitle
          ? "LCARS uses condensed Antonio display font with uppercase console titles"
          : `LCARS requires Antonio displayFont and uppercase console title styling`,
      source: layoutSource,
      expected:
        'displayFont includes "Antonio", cfTitle textTransform="uppercase"',
      actual: `displayFont=${layoutDef?.displayFont}, uppercaseTitle=${hasUppercaseTitle}`,
    })
  );

  // Elliptical elbow geometry in ConsoleFrame.jsx + sweep alias
  const hasElbowGeometry =
    consoleFrame.includes("cfBar") &&
    consoleFrame.includes("cfBarGap") &&
    consoleFrame.includes("cfBarEnd") &&
    consoleFrame.includes("cfPlate");
  const hasSweepAlias = Boolean(legacyAliases.sweep);
  checks.push(
    makeCheck({
      id: "lcars.elliptical-elbow-geometry",
      category: "layout-invariant",
      pass: hasElbowGeometry && hasSweepAlias,
      message:
        hasElbowGeometry && hasSweepAlias
          ? "LCARS ConsoleFrame implements elbow bar/gap/end-cap/plate geometry and registers sweep alias"
          : `LCARS elbow geometry or sweep alias incomplete (consoleFrame=${hasElbowGeometry}, sweepAlias=${hasSweepAlias})`,
      source: "docs/react/src/components/ConsoleFrame.jsx",
      expected: "cfBar/cfBarGap/cfBarEnd/cfPlate + sweep alias",
      actual: `elbow=${hasElbowGeometry}, sweepAlias=${hasSweepAlias}`,
    })
  );

  // Per-theme checks (lcars, lcars-tng)
  for (const theme of pairedThemes) {
    const src = theme.source;
    const cs = theme.data?.colorScheme || {};
    const effects = theme.data?.effects || {};
    const desktop = theme.data?.adaptation?.desktopAdaptation || {};

    const isVoid = normalizeHex(cs.background) === "#000000";
    checks.push(
      makeCheck({
        id: `lcars.${theme.id}.void-background`,
        category: "layout-invariant",
        pass: isVoid,
        message: isVoid
          ? `${theme.id} uses pure #000000 void background`
          : `${theme.id} background is ${cs.background}, expected #000000 void`,
        source: src,
        expected: "#000000",
        actual: cs.background,
      })
    );

    const flatOpaqueBars =
      effects.shadows?.enabled === false && !effects.blur?.enabled;
    checks.push(
      makeCheck({
        id: `lcars.${theme.id}.flat-opaque-bars`,
        category: "layout-invariant",
        pass: flatOpaqueBars,
        message: flatOpaqueBars
          ? `${theme.id} enforces flat opaque bars (shadows and blur disabled)`
          : `${
              theme.id
            } must disable shadows and blur for flat opaque LCARS bars (shadows.enabled=${
              effects.shadows?.enabled
            }, blur.enabled=${Boolean(effects.blur?.enabled)})`,
        source: src,
        expected: "effects.shadows.enabled=false, blur disabled",
        actual: `shadows.enabled=${effects.shadows?.enabled}, blur=${Boolean(
          effects.blur?.enabled
        )}`,
      })
    );

    const elbowChrome =
      desktop.windowChrome?.headerStyle === "lcars-elbow" &&
      desktop.windowChrome?.cornerStyle === "pill" &&
      desktop.windowChrome?.controlRadius === 999 &&
      desktop.sweep?.showElbowBar === true &&
      desktop.sweep?.titleCapRadius === "999px";
    checks.push(
      makeCheck({
        id: `lcars.${theme.id}.elbow-and-pill-caps`,
        category: "layout-invariant",
        pass: elbowChrome,
        message: elbowChrome
          ? `${theme.id} configures lcars-elbow chrome, showElbowBar=true, and 999px end caps`
          : `${theme.id} desktopAdaptation must set headerStyle="lcars-elbow", cornerStyle="pill", controlRadius=999, titleCapRadius="999px"`,
        source: src,
        expected:
          'headerStyle="lcars-elbow", cornerStyle="pill", controlRadius=999, titleCapRadius="999px"',
        actual: `headerStyle=${desktop.windowChrome?.headerStyle}, cornerStyle=${desktop.windowChrome?.cornerStyle}, controlRadius=${desktop.windowChrome?.controlRadius}, titleCapRadius=${desktop.sweep?.titleCapRadius}`,
      })
    );
  }

  return checks;
}

export function validatePipboyInvariants({
  layoutDef,
  reactLayout,
  pairedThemes = [],
  impl,
}) {
  const checks = [];
  const layoutSource = "docs/layout-variations.json";

  // 2px corners in layout
  const layout2px =
    layoutDef?.cornerProfile === "SHARP" &&
    parsePx(reactLayout?.s?.rs) === 2 &&
    parsePx(reactLayout?.s?.navr) === 2;
  checks.push(
    makeCheck({
      id: "pipboy.2px-corners.layout",
      category: "layout-invariant",
      pass: layout2px,
      message: layout2px
        ? "Pip-Boy layout enforces SHARP profile with 2px control/nav corners"
        : `Pip-Boy layout requires SHARP cornerProfile and 2px rs/navr (got rs=${reactLayout?.s?.rs}, navr=${reactLayout?.s?.navr})`,
      source: layoutSource,
      expected: "cornerProfile=SHARP, rs=2px, navr=2px",
      actual: `${layoutDef?.cornerProfile}, rs=${reactLayout?.s?.rs}, navr=${reactLayout?.s?.navr}`,
    })
  );

  // Monospaced typography
  const monoLayout =
    /monospace/i.test(layoutDef?.font || "") &&
    /monospace/i.test(layoutDef?.displayFont || "");
  checks.push(
    makeCheck({
      id: "pipboy.monospaced-type",
      category: "layout-invariant",
      pass: monoLayout,
      message: monoLayout
        ? "Pip-Boy layout uses monospaced body and display font stacks"
        : `Pip-Boy layout must use monospaced typography (font=${layoutDef?.font}, displayFont=${layoutDef?.displayFont})`,
      source: layoutSource,
      expected: "monospace font & displayFont",
      actual: `font=${layoutDef?.font}, displayFont=${layoutDef?.displayFont}`,
    })
  );

  // Bezel / CRT separation in renderer (token-driven via LK?.card === "crt")
  const deviceFrame = impl?.deviceFrameJsx || "";
  const bottomTabs = impl?.bottomTabsJsx || "";
  const hasCrtOverlay =
    /LK\?\.card\s*===\s*["']crt["']/.test(deviceFrame) &&
    /repeating-linear-gradient/.test(deviceFrame);
  const hasHardwareKeys = /LK\?\.card\s*===\s*["']crt["']/.test(bottomTabs);
  checks.push(
    makeCheck({
      id: "pipboy.bezel-crt-separation",
      category: "layout-invariant",
      pass: hasCrtOverlay && hasHardwareKeys,
      message:
        hasCrtOverlay && hasHardwareKeys
          ? "Pip-Boy renderer separates CRT scanline screen (DeviceFrame) from hardware selector keys (BottomTabs) via cardLook === 'crt'"
          : `Pip-Boy bezel/CRT separation incomplete (crtOverlay=${hasCrtOverlay}, hardwareKeys=${hasHardwareKeys})`,
      source: "docs/react/src/components/DeviceFrame.jsx",
      expected:
        "Token-driven CRT scanline overlay (LK?.card === 'crt') + hardware selector deck",
      actual: `crtOverlay=${hasCrtOverlay}, hardwareKeys=${hasHardwareKeys}`,
    })
  );

  // Per-theme checks (pipboy, pipboy-amber)
  const SCANLINE_ALPHA = 0.16;
  for (const theme of pairedThemes) {
    const src = theme.source;
    const cs = theme.data?.colorScheme || {};
    const desktop = theme.data?.adaptation?.desktopAdaptation || {};
    const typo = theme.data?.typography || {};

    const bezelDistinct =
      normalizeHex(cs.surface) !== normalizeHex(cs.background) &&
      normalizeHex(cs.surfaceVariant) !== normalizeHex(cs.background);
    checks.push(
      makeCheck({
        id: `pipboy.${theme.id}.surface-separation`,
        category: "layout-invariant",
        pass: bezelDistinct,
        message: bezelDistinct
          ? `${theme.id} separates CRT background (${cs.background}) from bezel/panel surfaces (${cs.surface}, ${cs.surfaceVariant})`
          : `${theme.id} must separate background from surface/surfaceVariant for bezel/CRT contrast`,
        source: src,
        expected: "background != surface != surfaceVariant",
        actual: `bg=${cs.background}, surf=${cs.surface}, surfVar=${cs.surfaceVariant}`,
      })
    );

    const theme2px =
      desktop.windowChrome?.panelRadius <= 2 &&
      desktop.windowChrome?.controlRadius <= 2 &&
      desktop.taskbar?.buttonRadius <= 2;
    checks.push(
      makeCheck({
        id: `pipboy.${theme.id}.2px-corners`,
        category: "layout-invariant",
        pass: theme2px,
        message: theme2px
          ? `${theme.id} desktopAdaptation honors <= 2px corners`
          : `${theme.id} desktopAdaptation radii exceed 2px (panelRadius=${desktop.windowChrome?.panelRadius}, controlRadius=${desktop.windowChrome?.controlRadius}, buttonRadius=${desktop.taskbar?.buttonRadius})`,
        source: src,
        expected: "panelRadius <= 2, controlRadius <= 2, buttonRadius <= 2",
        actual: `panelRadius=${desktop.windowChrome?.panelRadius}, controlRadius=${desktop.windowChrome?.controlRadius}, buttonRadius=${desktop.taskbar?.buttonRadius}`,
      })
    );

    const themeMono = !typo.fontFamily || /monospace/i.test(typo.fontFamily);
    checks.push(
      makeCheck({
        id: `pipboy.${theme.id}.monospaced-font`,
        category: "layout-invariant",
        pass: themeMono,
        message: themeMono
          ? `${theme.id} typography uses monospaced font family`
          : `${theme.id} typography.fontFamily is not monospaced (${typo.fontFamily})`,
        source: src,
        expected: "monospace fontFamily",
        actual: typo.fontFamily || "inherited",
      })
    );

    // Scanline/glow contrast preservation: composite 16% black scanline band
    // over both foreground and background to verify worst-case contrast >= 4.5:1.
    const scanPairs = [
      ["onBackground", "background"],
      ["onSurface", "surface"],
      ["onSurfaceVariant", "surfaceVariant"],
    ];
    for (const [fgKey, bgKey] of scanPairs) {
      const fg = cs[fgKey];
      const bg = cs[bgKey];
      if (!fg || !bg) continue;
      const fgUnderScanline = alphaBlend("#000000", SCANLINE_ALPHA, fg);
      const bgUnderScanline = alphaBlend("#000000", SCANLINE_ALPHA, bg);
      const r = contrastRatio(fgUnderScanline, bgUnderScanline);
      if (r === null) continue;
      checks.push(
        makeCheck({
          id: `pipboy.${theme.id}.scanline-contrast.${fgKey}-on-${bgKey}`,
          category: "layout-invariant",
          pass: r >= WCAG_TEXT_MIN,
          message:
            r >= WCAG_TEXT_MIN
              ? `${
                  theme.id
                } preserves >= ${WCAG_TEXT_MIN}:1 contrast under 16% CRT scanlines for ${fgKey} on ${bgKey} (${r.toFixed(
                  2
                )}:1)`
              : `${
                  theme.id
                } drops below ${WCAG_TEXT_MIN}:1 under CRT scanlines for ${fgKey} on ${bgKey} (${r.toFixed(
                  2
                )}:1)`,
          source: src,
          expected: `>= ${WCAG_TEXT_MIN}:1 under scanlines`,
          actual: `${r.toFixed(2)}:1`,
        })
      );
    }
  }

  return checks;
}

export function validateLayoutTupleUniqueness(
  layouts = [],
  source = "docs/layout-variations.json"
) {
  const seen = new Map();
  const collisions = [];
  for (const layout of layouts) {
    if (!layout || typeof layout !== "object") continue;
    const isMono =
      /mono/i.test(layout.font || "") || /mono/i.test(layout.displayFont || "");
    const tuple = [
      layout.densityProfile,
      layout.cornerProfile,
      layout.navModel,
      layout.cardLook,
      layout.headLook,
      layout.segLook,
      isMono,
    ].join("/");
    if (seen.has(tuple)) {
      collisions.push(`${layout.id} == ${seen.get(tuple)} (${tuple})`);
    } else {
      seen.set(tuple, layout.id);
    }
  }
  const pass = collisions.length === 0;
  return [
    makeCheck({
      id: "layout.unique-7-tuples",
      category: "layout-invariant",
      pass,
      message: pass
        ? `All ${layouts.length} layouts have unique 7-tuples (navModel/cornerProfile/densityProfile/motionProfile/cardLook/headLook/segLook)`
        : `Duplicate structural 7-tuples detected: ${collisions.join("; ")}`,
      source,
      expected: "All layouts have unique structural 7-tuples",
      actual: pass ? `${seen.size} unique` : collisions.join("; "),
    }),
  ];
}

const RETRO_OS_NAVY_PRIMARIES = new Set(["#000080", "#0B2C8A"]);

function splitCssShadowLayers(shadowStr) {
  const layers = [];
  let current = "";
  let depth = 0;
  for (const ch of shadowStr) {
    if (ch === "(") depth += 1;
    else if (ch === ")") depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) {
      layers.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) layers.push(current.trim());
  return layers;
}

function hasZeroBlurCssShadow(shadowValue) {
  if (typeof shadowValue !== "string") return false;
  const trimmed = shadowValue.trim();
  if (!trimmed) return false;
  if (trimmed.toLowerCase() === "none") return true;

  const layers = splitCssShadowLayers(trimmed);
  if (layers.length === 0) return false;

  for (const layer of layers) {
    const cleaned = layer
      .replace(/(?:rgba?|hsla?)\([^)]*\)/gi, " ")
      .replace(/#[0-9a-f]{3,8}\b/gi, " ")
      .replace(/\binset\b/gi, " ");
    const lengths = cleaned.match(/-?\d+(?:\.\d+)?(?:px|rem|em|dp)?/gi) || [];
    if (lengths.length < 2) return false;
    if (lengths.length >= 3) {
      const blur = parseFloat(lengths[2]);
      if (!Number.isFinite(blur) || blur !== 0) return false;
    }
  }
  return true;
}

export function validateRetroOsInvariants({ pairedThemes = [], impl }) {
  const checks = [];
  const css = impl?.indexCss || "";
  const computeTheme = impl?.computeThemeJs || "";

  for (const theme of pairedThemes) {
    const src = theme.source;
    const cs = theme.data?.colorScheme || {};
    const effects = theme.data?.effects || {};
    const typography = theme.data?.typography;
    const desktop = theme.data?.adaptation?.desktopAdaptation || {};
    const overrides = theme.data?.adaptation?.componentOverrides || [];

    // Classic navy title bars (#000080 or #0B2C8A + #FFFFFF onPrimary)
    const normalizedPrimary = normalizeHex(cs.primary);
    const isNavyPrimary = RETRO_OS_NAVY_PRIMARIES.has(normalizedPrimary);
    const isWhiteOnPrimary = normalizeHex(cs.onPrimary) === "#FFFFFF";
    const titleBarHeaderOk =
      desktop.windowChrome?.headerStyle !== "terminal-bar" &&
      Boolean(desktop.windowChrome?.headerStyle);
    checks.push(
      makeCheck({
        id: "retro-os.classic-navy-titlebar",
        category: "layout-invariant",
        pass: isNavyPrimary && isWhiteOnPrimary && titleBarHeaderOk,
        message:
          isNavyPrimary && isWhiteOnPrimary && titleBarHeaderOk
            ? `Retro OS uses classic navy title bar (${normalizedPrimary} / #FFFFFF, headerStyle=${desktop.windowChrome?.headerStyle})`
            : `Retro OS title bar invariant violation (primary=${cs.primary}, onPrimary=${cs.onPrimary}, headerStyle=${desktop.windowChrome?.headerStyle})`,
        source: src,
        expected:
          "primary in {#000080, #0B2C8A}, onPrimary=#FFFFFF, classic non-terminal headerStyle",
        actual: `primary=${cs.primary}, onPrimary=${cs.onPrimary}, headerStyle=${desktop.windowChrome?.headerStyle}`,
      })
    );

    // Zero-blur effects.shadows.blur === 0
    const shadowBlur = effects.shadows?.blur;
    const zeroEffectBlur = typeof shadowBlur === "number" && shadowBlur === 0;
    checks.push(
      makeCheck({
        id: "retro-os.zero-blur-effects-shadow",
        category: "layout-invariant",
        pass: zeroEffectBlur,
        message: zeroEffectBlur
          ? `${theme.id} enforces zero-blur effects.shadows (blur=0)`
          : `${theme.id} violates Retro OS hard-shadow rule (effects.shadows.blur=${shadowBlur}, expected 0)`,
        source: src,
        expected: "effects.shadows.blur === 0",
        actual: `effects.shadows.blur=${shadowBlur}`,
      })
    );

    // Zero-blur desktopAdaptation shadow strings
    const desktopShadowEntries = [
      ["windowChrome.shadow", desktop.windowChrome?.shadow],
      ["menuBar.dropdownShadow", desktop.menuBar?.dropdownShadow],
      ["cameraHud.shadow", desktop.cameraHud?.shadow],
    ];
    const invalidDesktopShadows = desktopShadowEntries
      .filter(([, value]) => !hasZeroBlurCssShadow(value))
      .map(([label, value]) => `${label}=${JSON.stringify(value)}`);
    const desktopShadowsZeroBlur = invalidDesktopShadows.length === 0;
    checks.push(
      makeCheck({
        id: "retro-os.zero-blur-desktop-shadows",
        category: "layout-invariant",
        pass: desktopShadowsZeroBlur,
        message: desktopShadowsZeroBlur
          ? `${theme.id} enforces zero-blur desktopAdaptation shadow strings`
          : `${
              theme.id
            } has missing or blurred desktopAdaptation shadow strings (${invalidDesktopShadows.join(
              ", "
            )})`,
        source: src,
        expected:
          "zero-blur CSS shadows for windowChrome.shadow, menuBar.dropdownShadow, and cameraHud.shadow",
        actual: desktopShadowsZeroBlur
          ? "all zero-blur"
          : invalidDesktopShadows.join(", "),
      })
    );

    // Required typography tokens
    const missingTypography = [];
    if (
      typeof typography?.fontFamily !== "string" ||
      typography.fontFamily.trim().length === 0
    ) {
      missingTypography.push("typography.fontFamily");
    }
    for (const sizeKey of ["small", "medium", "large", "xlarge"]) {
      if (typeof typography?.fontSize?.[sizeKey] !== "number") {
        missingTypography.push(`typography.fontSize.${sizeKey}`);
      }
    }
    for (const weightKey of ["light", "regular", "medium", "bold"]) {
      if (typeof typography?.fontWeight?.[weightKey] !== "number") {
        missingTypography.push(`typography.fontWeight.${weightKey}`);
      }
    }
    if (typeof typography?.lineHeight !== "number") {
      missingTypography.push("typography.lineHeight");
    }
    if (typeof typography?.letterSpacing !== "number") {
      missingTypography.push("typography.letterSpacing");
    }
    const typographyComplete = missingTypography.length === 0;
    checks.push(
      makeCheck({
        id: "retro-os.typography-tokens",
        category: "layout-invariant",
        pass: typographyComplete,
        message: typographyComplete
          ? `${theme.id} defines complete Retro OS typography tokens`
          : `${
              theme.id
            } is missing required typography tokens: ${missingTypography.join(
              ", "
            )}`,
        source: src,
        expected:
          "typography with fontFamily, fontSize.{small,medium,large,xlarge}, fontWeight.{light,regular,medium,bold}, lineHeight, letterSpacing",
        actual: typographyComplete
          ? "complete"
          : `missing: ${missingTypography.join(", ")}`,
      })
    );

    // Directional 3D bevels (0px sharp corners + bevel border overrides)
    const zeroCorners =
      desktop.windowChrome?.cornerStyle === "sharp" &&
      desktop.windowChrome?.panelRadius === 0 &&
      desktop.windowChrome?.controlRadius === 0;
    const hasBevelOverrides = overrides.some((entry) => {
      const stylesStr = JSON.stringify(entry.styles || {}).toLowerCase();
      return (
        stylesStr.includes("border-top") ||
        stylesStr.includes("border-left") ||
        stylesStr.includes("border-bottom") ||
        stylesStr.includes("border-right") ||
        stylesStr.includes("inset") ||
        stylesStr.includes("outset") ||
        stylesStr.includes("bevel")
      );
    });
    checks.push(
      makeCheck({
        id: "retro-os.directional-3d-bevels",
        category: "layout-invariant",
        pass: zeroCorners && hasBevelOverrides,
        message:
          zeroCorners && hasBevelOverrides
            ? "Retro OS defines sharp 0px corners with directional 3D bevel rules"
            : `Retro OS requires 0px sharp corners and directional 3D bevel componentOverrides (panelRadius=${desktop.windowChrome?.panelRadius}, controlRadius=${desktop.windowChrome?.controlRadius}, bevelOverrides=${hasBevelOverrides})`,
        source: src,
        expected:
          "panelRadius=0, controlRadius=0, directional 3D bevel overrides",
        actual: `panelRadius=${desktop.windowChrome?.panelRadius}, controlRadius=${desktop.windowChrome?.controlRadius}, bevelOverrides=${hasBevelOverrides}`,
      })
    );

    // >= 4.5:1 secondary / disabled-adjacent label contrast
    const secondaryPairs = [
      ["onSurfaceVariant", "surface"],
      ["onSurfaceVariant", "surfaceVariant"],
      ["onBackground", "background"],
    ];
    for (const [fgKey, bgKey] of secondaryPairs) {
      const fg = cs[fgKey];
      const bg = cs[bgKey];
      if (!fg || !bg) continue;
      const r = contrastRatio(fg, bg);
      if (r === null) continue;
      checks.push(
        makeCheck({
          id: `retro-os.secondary-contrast.${fgKey}-on-${bgKey}`,
          category: "layout-invariant",
          pass: r >= WCAG_TEXT_MIN,
          message:
            r >= WCAG_TEXT_MIN
              ? `Retro OS ${fgKey} (${fg}) on ${bgKey} (${bg}) contrast is ${r.toFixed(
                  2
                )}:1 (>= ${WCAG_TEXT_MIN}:1)`
              : `Retro OS ${fgKey} (${fg}) on ${bgKey} (${bg}) contrast is ${r.toFixed(
                  2
                )}:1 (requires >= ${WCAG_TEXT_MIN}:1)`,
          source: src,
          expected: `>= ${WCAG_TEXT_MIN}:1`,
          actual: `${r.toFixed(2)}:1`,
        })
      );
    }

    // Modernized hit targets + visible keyboard focus rings
    const hasHitTargetFloor =
      /touchTargetMinDesktop[^\n]*?24px/.test(computeTheme) &&
      /touchTargetMinMobile[^\n]*?44px/.test(computeTheme);
    checks.push(
      makeCheck({
        id: "retro-os.modernized-hit-targets",
        category: "layout-invariant",
        pass: hasHitTargetFloor,
        message: hasHitTargetFloor
          ? "Retro OS inherits modernized hit-target floors (24px desktop / 44px mobile)"
          : "Missing modernized 24px/44px hit-target floor in computeTheme.js",
        source: "docs/react/src/theme/computeTheme.js",
        expected: "24px desktop / 44px mobile target floor",
        actual: hasHitTargetFloor ? "enforced" : "missing",
      })
    );

    const hasFocusRing =
      /:focus-visible\s*\{[\s\S]*?outline\s*:\s*2px\s+solid/i.test(css) &&
      (contrastRatio(cs.primary, cs.surface) ?? 0) >= WCAG_UI_MIN;
    checks.push(
      makeCheck({
        id: "retro-os.visible-focus-ring",
        category: "layout-invariant",
        pass: hasFocusRing,
        message: hasFocusRing
          ? `Retro OS has visible :focus-visible outline with accessible focus color contrast (${(
              contrastRatio(cs.primary, cs.surface) ?? 0
            ).toFixed(2)}:1)`
          : "Retro OS focus ring missing or below 3.0:1 contrast against silver surface",
        source: src,
        expected: ":focus-visible outline + >= 3.0:1 focus contrast",
        actual: hasFocusRing ? "verified" : "failed",
      })
    );
  }

  return checks;
}

/**
 * Structural invariant validators for the remaining layout archetypes:
 * frutiger_aero, art_deco, terminal, modern_glass, material3, cyberpunk,
 * press, swiss, brutalist, skeuomorph, winamp.
 */
export function validateArchetypeInvariants({ layoutDef, reactLayout }) {
  const checks = [];
  if (!layoutDef) return checks;
  const id = layoutDef.id;
  const src = "docs/layout-variations.json";
  const s = reactLayout?.s || {};
  const look = reactLayout?.look || {};

  const rsPx = parsePx(s.rs);
  const rlPx = parsePx(s.rl);
  const rpPx = parsePx(s.rp);
  const navrPx = parsePx(s.navr);
  const tlsEm = parseEm(s.tls);

  switch (id) {
    case "frutiger_aero": {
      const ok =
        layoutDef.navModel === "TABS" &&
        layoutDef.cornerProfile === "ROUNDED" &&
        layoutDef.densityProfile === "COMFORTABLE" &&
        layoutDef.cardLook === "gloss" &&
        layoutDef.segLook === "fill" &&
        rsPx >= 12 &&
        rsPx <= 18 &&
        rlPx >= 12 &&
        rlPx <= 20;
      checks.push(
        makeCheck({
          id: "frutiger_aero.soft-rounded-geometry",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Frutiger Aero enforces TABS nav, ROUNDED 12-18px corners, COMFORTABLE density, and gloss panels"
            : `Frutiger Aero structural invariant failed (nav=${layoutDef.navModel}, corner=${layoutDef.cornerProfile}, card=${layoutDef.cardLook}, rs=${s.rs}, rl=${s.rl})`,
          source: src,
          expected:
            "TABS, ROUNDED (12-18px), COMFORTABLE, cardLook=gloss, segLook=fill",
          actual: `nav=${layoutDef.navModel}, corner=${layoutDef.cornerProfile}, card=${layoutDef.cardLook}, rs=${s.rs}, rl=${s.rl}`,
        })
      );
      break;
    }

    case "art_deco": {
      const zero = rsPx === 0 && rlPx === 0 && rpPx === 0 && navrPx === 0;
      const ok =
        layoutDef.navModel === "RAIL" &&
        layoutDef.cornerProfile === "SHARP" &&
        layoutDef.cardLook === "rule" &&
        layoutDef.headLook === "rule" &&
        layoutDef.segLook === "text" &&
        zero &&
        tlsEm !== null &&
        tlsEm >= 0.25 &&
        /jost/i.test(layoutDef.font || "");
      checks.push(
        makeCheck({
          id: "art_deco.hairline-geometric-discipline",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Art Deco enforces RAIL nav, 0px corners, hairline rule chrome, Jost type, and wide >=0.25em tracking"
            : `Art Deco structural invariant failed (nav=${layoutDef.navModel}, card=${layoutDef.cardLook}, head=${layoutDef.headLook}, tls=${s.tls}, font=${layoutDef.font})`,
          source: src,
          expected:
            "RAIL, SHARP 0px, cardLook=rule, headLook=rule, segLook=text, tls>=0.25em, Jost",
          actual: `nav=${layoutDef.navModel}, card=${layoutDef.cardLook}, head=${layoutDef.headLook}, rs=${s.rs}, tls=${s.tls}`,
        })
      );
      break;
    }

    case "terminal": {
      const mono =
        /monospace/i.test(layoutDef.font || "") &&
        /monospace/i.test(layoutDef.displayFont || "");
      const ok =
        layoutDef.navModel === "TABS" &&
        layoutDef.cornerProfile === "SHARP" &&
        layoutDef.densityProfile === "STANDARD" &&
        layoutDef.cardLook === "box" &&
        rsPx === 4 &&
        mono &&
        tlsEm !== null &&
        tlsEm >= 0.2;
      checks.push(
        makeCheck({
          id: "terminal.compact-mono-grid",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Terminal enforces TABS nav, SHARP 4px corners, STANDARD density, box cards, and monospaced type"
            : `Terminal structural invariant failed (nav=${layoutDef.navModel}, density=${layoutDef.densityProfile}, rs=${s.rs}, mono=${mono}, tls=${s.tls})`,
          source: src,
          expected:
            "TABS, SHARP (rs=4px), STANDARD, cardLook=box, monospace, tls>=0.2em",
          actual: `nav=${layoutDef.navModel}, density=${layoutDef.densityProfile}, rs=${s.rs}, mono=${mono}, tls=${s.tls}`,
        })
      );
      break;
    }

    case "modern_glass": {
      const ok =
        layoutDef.navModel === "TABS" &&
        layoutDef.cornerProfile === "ROUNDED" &&
        layoutDef.motionProfile === "EXPRESSIVE" &&
        layoutDef.cardLook === "frosted" &&
        layoutDef.segLook === "fill" &&
        rsPx >= 12 &&
        rlPx >= 18;
      checks.push(
        makeCheck({
          id: "modern_glass.deep-curved-expressive",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Modern Glass enforces TABS nav, deep ROUNDED curvature (>=12px/18px), frosted panels, and EXPRESSIVE motion"
            : `Modern Glass structural invariant failed (corner=${layoutDef.cornerProfile}, motion=${layoutDef.motionProfile}, card=${layoutDef.cardLook}, rs=${s.rs}, rl=${s.rl})`,
          source: src,
          expected:
            "TABS, ROUNDED (rs>=12px, rl>=18px), cardLook=frosted, motionProfile=EXPRESSIVE",
          actual: `corner=${layoutDef.cornerProfile}, motion=${layoutDef.motionProfile}, card=${layoutDef.cardLook}, rs=${s.rs}, rl=${s.rl}`,
        })
      );
      break;
    }

    case "material3": {
      const ok =
        layoutDef.navModel === "TABS" &&
        layoutDef.cornerProfile === "ROUNDED" &&
        layoutDef.cardLook === "tonal" &&
        layoutDef.segLook === "fill" &&
        s.navr === "999px" &&
        rsPx >= 12 &&
        rlPx >= 20 &&
        /roboto/i.test(layoutDef.font || "");
      checks.push(
        makeCheck({
          id: "material3.tonal-pill-contract",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Material3 enforces TABS nav, ROUNDED corners, tonal cards, 999px pill nav indicator, and Roboto type"
            : `Material3 structural invariant failed (card=${layoutDef.cardLook}, navr=${s.navr}, rs=${s.rs}, rl=${s.rl}, font=${layoutDef.font})`,
          source: src,
          expected: "TABS, ROUNDED, cardLook=tonal, navr=999px, Roboto",
          actual: `card=${layoutDef.cardLook}, navr=${s.navr}, rs=${s.rs}, rl=${s.rl}, font=${layoutDef.font}`,
        })
      );
      break;
    }

    case "cyberpunk": {
      const zero = rsPx === 0 && rlPx === 0 && rpPx === 0 && navrPx === 0;
      const mono =
        /monospace/i.test(layoutDef.font || "") &&
        /monospace/i.test(layoutDef.displayFont || "");
      const ok =
        layoutDef.navModel === "RAIL" &&
        layoutDef.cornerProfile === "SHARP" &&
        layoutDef.motionProfile === "EXPRESSIVE" &&
        layoutDef.cardLook === "chamfer" &&
        layoutDef.headLook === "sweep" &&
        zero &&
        mono;
      checks.push(
        makeCheck({
          id: "cyberpunk.chamfer-hud-rail",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Cyberpunk enforces RAIL nav, 0px chamfered geometry, sweep headers, EXPRESSIVE motion, and monospaced type"
            : `Cyberpunk structural invariant failed (nav=${layoutDef.navModel}, card=${layoutDef.cardLook}, head=${layoutDef.headLook}, motion=${layoutDef.motionProfile}, zero=${zero}, mono=${mono})`,
          source: src,
          expected:
            "RAIL, SHARP 0px, cardLook=chamfer, headLook=sweep, EXPRESSIVE, monospace",
          actual: `nav=${layoutDef.navModel}, card=${layoutDef.cardLook}, head=${layoutDef.headLook}, motion=${layoutDef.motionProfile}`,
        })
      );
      break;
    }

    case "press": {
      const serifBody =
        /serif/i.test(layoutDef.font || "") &&
        !/sans-serif/i.test((layoutDef.font || "").split(",").pop() || "");
      const hasMeasure = Boolean(look.measure);
      const ok =
        layoutDef.navModel === "TABS" &&
        layoutDef.cornerProfile === "SHARP" &&
        layoutDef.densityProfile === "COMPACT" &&
        layoutDef.cardLook === "quiet" &&
        layoutDef.headLook === "editorial" &&
        layoutDef.segLook === "text" &&
        rsPx === 2 &&
        navrPx === 2 &&
        serifBody &&
        hasMeasure;
      checks.push(
        makeCheck({
          id: "press.editorial-legibility",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? `Press enforces editorial serif body, 2px micro-radii, quiet cards, and readable measure (${look.measure})`
            : `Press structural invariant failed (card=${layoutDef.cardLook}, head=${layoutDef.headLook}, rs=${s.rs}, serif=${serifBody}, measure=${look.measure})`,
          source: src,
          expected:
            "TABS, SHARP 2px, quiet/editorial/text, serif body, explicit measure",
          actual: `card=${layoutDef.cardLook}, head=${layoutDef.headLook}, rs=${s.rs}, serif=${serifBody}, measure=${look.measure}`,
        })
      );
      break;
    }

    case "swiss": {
      const zero = rsPx === 0 && rlPx === 0 && rpPx === 0 && navrPx === 0;
      const grotesque = /helvetica/i.test(layoutDef.font || "");
      const ok =
        layoutDef.navModel === "RAIL" &&
        layoutDef.cornerProfile === "SHARP" &&
        layoutDef.cardLook === "rule" &&
        layoutDef.segLook === "text" &&
        zero &&
        grotesque &&
        look.chips === false;
      checks.push(
        makeCheck({
          id: "swiss.international-grid-discipline",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Swiss Grid enforces RAIL nav, 0px corners, hairline rules, grotesque typography, and no decorative chips"
            : `Swiss Grid structural invariant failed (nav=${layoutDef.navModel}, card=${layoutDef.cardLook}, zero=${zero}, grotesque=${grotesque}, chips=${look.chips})`,
          source: src,
          expected:
            "RAIL, SHARP 0px, cardLook=rule, segLook=text, Helvetica, chips=false",
          actual: `nav=${layoutDef.navModel}, card=${layoutDef.cardLook}, zero=${zero}, chips=${look.chips}`,
        })
      );
      break;
    }

    case "brutalist": {
      const zero = rsPx === 0 && rlPx === 0 && rpPx === 0 && navrPx === 0;
      const monoDisplay = /monospace/i.test(layoutDef.displayFont || "");
      const ok =
        layoutDef.navModel === "TABS" &&
        layoutDef.cornerProfile === "SHARP" &&
        layoutDef.densityProfile === "COMPACT" &&
        layoutDef.cardLook === "box" &&
        layoutDef.segLook === "text" &&
        zero &&
        monoDisplay &&
        look.chips === false;
      checks.push(
        makeCheck({
          id: "brutalist.raw-box-discipline",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Brutalist enforces TABS nav, 0px hard boxes, COMPACT density, mono display font, and no chips"
            : `Brutalist structural invariant failed (density=${layoutDef.densityProfile}, card=${layoutDef.cardLook}, zero=${zero}, monoDisplay=${monoDisplay}, chips=${look.chips})`,
          source: src,
          expected:
            "TABS, SHARP 0px, COMPACT, cardLook=box, segLook=text, mono display, chips=false",
          actual: `density=${layoutDef.densityProfile}, card=${layoutDef.cardLook}, zero=${zero}, chips=${look.chips}`,
        })
      );
      break;
    }

    case "skeuomorph": {
      const ok =
        layoutDef.navModel === "TABS" &&
        layoutDef.cornerProfile === "ROUNDED" &&
        layoutDef.densityProfile === "STANDARD" &&
        layoutDef.cardLook === "bevel" &&
        layoutDef.segLook === "fill" &&
        rsPx >= 8 &&
        rlPx >= 14 &&
        look.chips === true;
      checks.push(
        makeCheck({
          id: "skeuomorph.tactile-rounded-chrome",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Skeuomorph enforces TABS nav, ROUNDED >=8px/14px corners, STANDARD density, beveled tactile panels, and filled segments"
            : `Skeuomorph structural invariant failed (corner=${layoutDef.cornerProfile}, density=${layoutDef.densityProfile}, card=${layoutDef.cardLook}, rs=${s.rs}, rl=${s.rl})`,
          source: src,
          expected:
            "TABS, ROUNDED (rs>=8px, rl>=14px), STANDARD, cardLook=bevel, segLook=fill, chips=true",
          actual: `corner=${layoutDef.cornerProfile}, density=${layoutDef.densityProfile}, card=${layoutDef.cardLook}, rs=${s.rs}, rl=${s.rl}`,
        })
      );
      break;
    }

    case "winamp": {
      const mono =
        /monospace/i.test(layoutDef.font || "") &&
        /monospace/i.test(layoutDef.displayFont || "");
      const corners =
        rsPx === 0 && navrPx === 0 && rlPx !== null && rlPx >= 0 && rlPx <= 2;
      const ok =
        layoutDef.navModel === "TABS" &&
        layoutDef.cornerProfile === "SHARP" &&
        layoutDef.densityProfile === "COMPACT" &&
        layoutDef.cardLook === "bevel" &&
        layoutDef.headLook === "stack" &&
        layoutDef.segLook === "fill" &&
        layoutDef.sliderTrackStyle === "SHARP" &&
        layoutDef.loginHeaderStyle === "WINAMP_DECK" &&
        layoutDef.previewCardChrome === "BEVEL_3D" &&
        mono &&
        corners;
      checks.push(
        makeCheck({
          id: "winamp.beveled-deck-contract",
          category: "layout-invariant",
          pass: ok,
          message: ok
            ? "Winamp Classic enforces TABS nav, SHARP micro-corners (rs=0px, navr=0px, rl<=2px), COMPACT density, beveled deck chrome, and monospaced type"
            : `Winamp Classic structural invariant failed (nav=${layoutDef.navModel}, corner=${layoutDef.cornerProfile}, density=${layoutDef.densityProfile}, card=${layoutDef.cardLook}, head=${layoutDef.headLook}, seg=${layoutDef.segLook}, slider=${layoutDef.sliderTrackStyle}, login=${layoutDef.loginHeaderStyle}, preview=${layoutDef.previewCardChrome}, rs=${s.rs}, navr=${s.navr}, rl=${s.rl}, mono=${mono})`,
          source: src,
          expected:
            "TABS, SHARP (rs=0px, navr=0px, rl<=2px), COMPACT, cardLook=bevel, headLook=stack, segLook=fill, SHARP, WINAMP_DECK, BEVEL_3D, monospace",
          actual: `nav=${layoutDef.navModel}, corner=${layoutDef.cornerProfile}, density=${layoutDef.densityProfile}, card=${layoutDef.cardLook}, head=${layoutDef.headLook}, seg=${layoutDef.segLook}, slider=${layoutDef.sliderTrackStyle}, login=${layoutDef.loginHeaderStyle}, preview=${layoutDef.previewCardChrome}, rs=${s.rs}, navr=${s.navr}, rl=${s.rl}, mono=${mono}`,
        })
      );
      break;
    }

    default:
      break;
  }

  return checks;
}

/**
 * Explicit allowlist for paired themes that intentionally diverge from their
 * layout's cornerProfile in desktopAdaptation (for example, frosted glass
 * variants paired with a sharp or pilled layout).
 */
export const DESKTOP_ADAPTATION_COHERENCE_ALLOWLIST = Object.freeze({
  "aero-aurora": Object.freeze({
    allowedCornerStyles: Object.freeze(["rounded"]),
    allowedHeaderStyles: Object.freeze(["glass"]),
    reason: "Frosted glass aurora variant paired with orbital layout",
  }),
});

/**
 * General cornerProfile -> desktopAdaptation coherence checks for all paired
 * layouts. Ensures paired theme manifests do not export generic rounded
 * desktop chrome that contradicts SHARP or PILLED layout geometry (or vice
 * versa), unless explicitly allowlisted.
 */
export function validateDesktopAdaptationCoherence({
  layoutDef,
  pairedThemes = [],
  allowlist = DESKTOP_ADAPTATION_COHERENCE_ALLOWLIST,
}) {
  const checks = [];
  if (!layoutDef || !layoutDef.cornerProfile) return checks;

  const cornerProfile = String(layoutDef.cornerProfile).toUpperCase();

  for (const theme of pairedThemes) {
    const src = theme.source || `docs/${theme.id}.json`;
    const desktop = theme.data?.adaptation?.desktopAdaptation;
    if (!desktop || typeof desktop !== "object") continue;

    const wc = desktop.windowChrome || {};
    const mb = desktop.menuBar || {};
    const tb = desktop.taskbar || {};
    const hud = desktop.cameraHud || {};

    const cornerStyle = String(wc.cornerStyle || "").toLowerCase();
    const headerStyle = String(wc.headerStyle || "").toLowerCase();
    const panelRadius = Number(wc.panelRadius);
    const controlRadius = Number(wc.controlRadius);
    const dropdownRadius = Number(mb.dropdownRadius);
    const buttonRadius = Number(tb.buttonRadius);
    const quickChatRadius = Number(tb.quickChatBorderRadius);
    const hudPanelRadius = Number(hud.panelRadius);
    const hudButtonRadius = Number(hud.buttonRadius);

    const exception = allowlist?.[theme.id];
    if (
      exception &&
      exception.allowedCornerStyles?.includes(cornerStyle) &&
      (!exception.allowedHeaderStyles ||
        exception.allowedHeaderStyles.includes(headerStyle))
    ) {
      checks.push(
        makeCheck({
          id: `desktop-adaptation.${layoutDef.id}.${theme.id}.corner-coherence`,
          category: "layout-invariant",
          pass: true,
          message: `${theme.id} desktopAdaptation uses allowlisted exception (${exception.reason})`,
          source: src,
          expected: `allowlisted cornerStyle=${exception.allowedCornerStyles.join(
            "/"
          )}, headerStyle=${(exception.allowedHeaderStyles || []).join("/")}`,
          actual: `cornerStyle=${cornerStyle}, headerStyle=${headerStyle}`,
        })
      );
      continue;
    }

    if (cornerProfile === "SHARP") {
      const styleOk = cornerStyle === "sharp" || cornerStyle === "quiet";
      const radiiOk =
        Number.isFinite(panelRadius) &&
        panelRadius <= 6 &&
        Number.isFinite(controlRadius) &&
        controlRadius <= 4 &&
        Number.isFinite(dropdownRadius) &&
        dropdownRadius <= 6 &&
        Number.isFinite(buttonRadius) &&
        buttonRadius <= 4 &&
        Number.isFinite(quickChatRadius) &&
        quickChatRadius <= 4 &&
        Number.isFinite(hudPanelRadius) &&
        hudPanelRadius <= 6 &&
        Number.isFinite(hudButtonRadius) &&
        hudButtonRadius <= 4;
      const pass = styleOk && radiiOk;
      checks.push(
        makeCheck({
          id: `desktop-adaptation.${layoutDef.id}.${theme.id}.corner-coherence`,
          category: "layout-invariant",
          pass,
          message: pass
            ? `${theme.id} desktopAdaptation aligns with ${layoutDef.id} SHARP cornerProfile (cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius})`
            : `${theme.id} desktopAdaptation contradicts ${layoutDef.id} SHARP cornerProfile (cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius}, buttonRadius=${buttonRadius})`,
          source: src,
          expected:
            "cornerStyle in [sharp, quiet], panel/dropdown/hudPanel <= 6, control/button/quickChat/hudButton <= 4",
          actual: `cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius}, dropdownRadius=${dropdownRadius}, buttonRadius=${buttonRadius}`,
        })
      );
    } else if (cornerProfile === "PILLED") {
      const styleOk = cornerStyle === "pill";
      const radiiOk =
        Number.isFinite(panelRadius) &&
        panelRadius >= 16 &&
        Number.isFinite(controlRadius) &&
        controlRadius >= 12;
      const pass = styleOk && radiiOk;
      checks.push(
        makeCheck({
          id: `desktop-adaptation.${layoutDef.id}.${theme.id}.corner-coherence`,
          category: "layout-invariant",
          pass,
          message: pass
            ? `${theme.id} desktopAdaptation aligns with ${layoutDef.id} PILLED cornerProfile (cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius})`
            : `${theme.id} desktopAdaptation contradicts ${layoutDef.id} PILLED cornerProfile (cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius})`,
          source: src,
          expected: "cornerStyle=pill, panelRadius >= 16, controlRadius >= 12",
          actual: `cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius}`,
        })
      );
    } else if (cornerProfile === "ROUNDED") {
      const styleOk = cornerStyle === "rounded" || cornerStyle === "pill";
      const radiiOk =
        Number.isFinite(panelRadius) &&
        panelRadius >= 6 &&
        Number.isFinite(controlRadius) &&
        controlRadius >= 4;
      const pass = styleOk && radiiOk;
      checks.push(
        makeCheck({
          id: `desktop-adaptation.${layoutDef.id}.${theme.id}.corner-coherence`,
          category: "layout-invariant",
          pass,
          message: pass
            ? `${theme.id} desktopAdaptation aligns with ${layoutDef.id} ROUNDED cornerProfile (cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius})`
            : `${theme.id} desktopAdaptation contradicts ${layoutDef.id} ROUNDED cornerProfile (cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius})`,
          source: src,
          expected:
            "cornerStyle in [rounded, pill], panelRadius >= 6, controlRadius >= 4",
          actual: `cornerStyle=${cornerStyle}, panelRadius=${panelRadius}, controlRadius=${controlRadius}`,
        })
      );
    }

    if (
      layoutDef.id === "winamp" &&
      theme.id === "winamp-classic" &&
      layoutDef.desktopAdaptation &&
      typeof layoutDef.desktopAdaptation === "object"
    ) {
      const diffs = [];
      const sections = [
        "windowChrome",
        "menuBar",
        "taskbar",
        "cameraHud",
        "sweep",
      ];
      for (const section of sections) {
        const expectedSection = layoutDef.desktopAdaptation[section] || {};
        const actualSection = desktop[section] || {};
        const keys = new Set([
          ...Object.keys(expectedSection),
          ...Object.keys(actualSection),
        ]);
        for (const key of keys) {
          if (actualSection[key] !== expectedSection[key]) {
            diffs.push(
              `${section}.${key}: expected ${JSON.stringify(
                expectedSection[key]
              )}, got ${JSON.stringify(actualSection[key])}`
            );
          }
        }
      }
      const parityPass = diffs.length === 0;
      checks.push(
        makeCheck({
          id: "desktop-adaptation.winamp.winamp-classic.parity",
          category: "layout-invariant",
          pass: parityPass,
          message: parityPass
            ? "winamp-classic desktopAdaptation matches canonical winamp entry in docs/layout-variations.json"
            : `winamp-classic desktopAdaptation drifted from docs/layout-variations.json (${diffs.join(
                "; "
              )})`,
          source: src,
          expected: JSON.stringify(layoutDef.desktopAdaptation),
          actual: JSON.stringify(desktop),
        })
      );
    }
  }

  return checks;
}
