import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { lumFromRgb, ratio } from "../docs/react/src/theme/color.js";

/**
 * Explicit numeric pad/gap thresholds (in px) for monotonic density profiles.
 * COMPACT < STANDARD < COMFORTABLE strictly by total spacing budget (pad + gap),
 * with matching explicit pad and gap bounds.
 */
export const DENSITY_THRESHOLDS = {
  COMPACT: {
    maxTotal: 18,
    maxPadOrGap: { maxPad: 11, maxGap: 6 },
  },
  STANDARD: {
    minTotal: 19,
    maxTotal: 23,
    minPad: 12,
    maxPad: 13,
    minGap: 7,
    maxGap: 10,
  },
  COMFORTABLE: {
    minTotal: 24,
    minPad: 14,
    minGap: 10,
  },
};

export const DENSITY_ORDER = ["COMPACT", "STANDARD", "COMFORTABLE"];

export function parsePx(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)px$/i);
  return match ? Number(match[1]) : null;
}

/**
 * Deterministically classifies a (pad, gap) pixel pair into COMPACT, STANDARD,
 * or COMFORTABLE using DENSITY_THRESHOLDS. Returns null if the pair falls
 * outside all explicit threshold bands.
 */
export function classifyDensityProfile(padPx, gapPx) {
  if (!Number.isFinite(padPx) || !Number.isFinite(gapPx)) return null;
  const total = padPx + gapPx;

  const { COMPACT, STANDARD, COMFORTABLE } = DENSITY_THRESHOLDS;

  if (
    total <= COMPACT.maxTotal &&
    (padPx <= COMPACT.maxPadOrGap.maxPad || gapPx <= COMPACT.maxPadOrGap.maxGap)
  ) {
    return "COMPACT";
  }

  if (
    total >= STANDARD.minTotal &&
    total <= STANDARD.maxTotal &&
    padPx >= STANDARD.minPad &&
    padPx <= STANDARD.maxPad &&
    gapPx >= STANDARD.minGap &&
    gapPx <= STANDARD.maxGap
  ) {
    return "STANDARD";
  }

  if (
    total >= COMFORTABLE.minTotal &&
    padPx >= COMFORTABLE.minPad &&
    gapPx >= COMFORTABLE.minGap
  ) {
    return "COMFORTABLE";
  }

  return null;
}

function resolveRef(rootSchema, ref) {
  if (typeof ref !== "string" || !ref.startsWith("#/")) {
    throw new Error(`Unsupported $ref: ${ref}`);
  }
  const parts = ref
    .slice(2)
    .split("/")
    .map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current = rootSchema;
  for (const part of parts) {
    if (!current || typeof current !== "object" || !(part in current)) {
      throw new Error(`Unresolvable $ref: ${ref}`);
    }
    current = current[part];
  }
  return current;
}

function matchesType(value, expectedType) {
  if (Array.isArray(expectedType)) {
    return expectedType.some((t) => matchesType(value, t));
  }
  switch (expectedType) {
    case "object":
      return (
        value !== null && typeof value === "object" && !Array.isArray(value)
      );
    case "array":
      return Array.isArray(value);
    case "string":
      return typeof value === "string";
    case "integer":
      return typeof value === "number" && Number.isInteger(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "boolean":
      return typeof value === "boolean";
    case "null":
      return value === null;
    default:
      return true;
  }
}

function stableStringify(val) {
  if (val === null || typeof val !== "object") return JSON.stringify(val);
  if (Array.isArray(val)) return `[${val.map(stableStringify).join(",")}]`;
  const keys = Object.keys(val).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${stableStringify(val[k])}`)
    .join(",")}}`;
}

/**
 * Pure Node.js JSON Schema Draft 2020-12 validator covering all keywords used
 * by docs/layout-schema.v2.json and docs/palette-schema.v2.json.
 */
export function validateJsonAgainstSchema(
  data,
  schema,
  rootSchema = schema,
  instancePath = "$"
) {
  const errors = [];
  if (!schema || typeof schema !== "object") return errors;

  const activeSchema = schema.$ref
    ? resolveRef(rootSchema, schema.$ref)
    : schema;

  if (
    activeSchema.type !== undefined &&
    !matchesType(data, activeSchema.type)
  ) {
    errors.push(
      `${instancePath}: expected type ${JSON.stringify(
        activeSchema.type
      )}, got ${
        data === null ? "null" : Array.isArray(data) ? "array" : typeof data
      }`
    );
    return errors;
  }

  if ("const" in activeSchema && data !== activeSchema.const) {
    errors.push(
      `${instancePath}: expected const ${JSON.stringify(
        activeSchema.const
      )}, got ${JSON.stringify(data)}`
    );
  }

  if (Array.isArray(activeSchema.enum) && !activeSchema.enum.includes(data)) {
    errors.push(
      `${instancePath}: value ${JSON.stringify(
        data
      )} not in enum ${JSON.stringify(activeSchema.enum)}`
    );
  }

  if (Array.isArray(activeSchema.oneOf)) {
    let matchCount = 0;
    for (const subSchema of activeSchema.oneOf) {
      const subErrors = validateJsonAgainstSchema(
        data,
        subSchema,
        rootSchema,
        instancePath
      );
      if (subErrors.length === 0) {
        matchCount += 1;
      }
    }
    if (matchCount !== 1) {
      errors.push(
        `${instancePath}: expected to match exactly 1 schema in oneOf, matched ${matchCount}`
      );
    }
  }

  if (typeof data === "string") {
    if (
      typeof activeSchema.minLength === "number" &&
      data.length < activeSchema.minLength
    ) {
      errors.push(
        `${instancePath}: string length ${data.length} < minLength ${activeSchema.minLength}`
      );
    }
    if (typeof activeSchema.pattern === "string") {
      const re = new RegExp(activeSchema.pattern);
      if (!re.test(data)) {
        errors.push(
          `${instancePath}: "${data}" does not match pattern ${activeSchema.pattern}`
        );
      }
    }
    if (activeSchema.format === "uri") {
      try {
        new URL(data);
      } catch {
        errors.push(`${instancePath}: "${data}" is not a valid URI`);
      }
    }
  }

  if (typeof data === "number") {
    if (
      typeof activeSchema.minimum === "number" &&
      data < activeSchema.minimum
    ) {
      errors.push(`${instancePath}: ${data} < minimum ${activeSchema.minimum}`);
    }
    if (
      typeof activeSchema.maximum === "number" &&
      data > activeSchema.maximum
    ) {
      errors.push(`${instancePath}: ${data} > maximum ${activeSchema.maximum}`);
    }
  }

  if (Array.isArray(data)) {
    if (
      typeof activeSchema.minItems === "number" &&
      data.length < activeSchema.minItems
    ) {
      errors.push(
        `${instancePath}: array length ${data.length} < minItems ${activeSchema.minItems}`
      );
    }
    if (
      typeof activeSchema.maxItems === "number" &&
      data.length > activeSchema.maxItems
    ) {
      errors.push(
        `${instancePath}: array length ${data.length} > maxItems ${activeSchema.maxItems}`
      );
    }
    if (activeSchema.uniqueItems === true) {
      const seen = new Set();
      for (let i = 0; i < data.length; i++) {
        const key = stableStringify(data[i]);
        if (seen.has(key)) {
          errors.push(
            `${instancePath}[${i}]: duplicate item violates uniqueItems`
          );
        }
        seen.add(key);
      }
    }
    if (activeSchema.items) {
      for (let i = 0; i < data.length; i++) {
        errors.push(
          ...validateJsonAgainstSchema(
            data[i],
            activeSchema.items,
            rootSchema,
            `${instancePath}[${i}]`
          )
        );
      }
    }
  }

  if (data !== null && typeof data === "object" && !Array.isArray(data)) {
    if (Array.isArray(activeSchema.required)) {
      for (const reqKey of activeSchema.required) {
        if (!Object.prototype.hasOwnProperty.call(data, reqKey)) {
          errors.push(`${instancePath}: missing required property "${reqKey}"`);
        }
      }
    }

    const props = activeSchema.properties || {};
    for (const [key, val] of Object.entries(data)) {
      const childPath = `${instancePath}.${key}`;
      if (Object.prototype.hasOwnProperty.call(props, key)) {
        errors.push(
          ...validateJsonAgainstSchema(val, props[key], rootSchema, childPath)
        );
      } else if (activeSchema.additionalProperties === false) {
        errors.push(
          `${childPath}: additional property "${key}" is not allowed`
        );
      } else if (
        activeSchema.additionalProperties &&
        typeof activeSchema.additionalProperties === "object"
      ) {
        errors.push(
          ...validateJsonAgainstSchema(
            val,
            activeSchema.additionalProperties,
            rootSchema,
            childPath
          )
        );
      }
    }
  }

  return errors;
}

/**
 * Loads the canonical shared layout module (docs/shared/layouts.js) via dynamic
 * ESM import and returns its LAYOUTS map and PRIMARY_LAYOUT_KEYS list.
 */
export async function loadVanillaLayouts(docsDir) {
  const sharedLayoutsPath = path.join(docsDir, "shared", "layouts.js");
  if (!fs.existsSync(sharedLayoutsPath)) {
    return { layouts: {}, primaryKeys: [], files: [] };
  }
  const stat = fs.statSync(sharedLayoutsPath);
  const mod = await import(
    `${pathToFileURL(sharedLayoutsPath).href}?t=${stat.mtimeMs}`
  );
  return {
    layouts: mod.LAYOUTS || {},
    primaryKeys: mod.PRIMARY_LAYOUT_KEYS || [],
    files: ["shared/layouts.js"],
  };
}

const BEVEL_STYLE_TOKENS = [
  "border-top",
  "border-left",
  "border-bottom",
  "border-right",
  "inset",
  "outset",
  "bevel",
];

const SIBLING_FAMILIES = [
  { name: "lcars", anchorSlug: "lcars", tag: "lcars" },
  { name: "metro", anchorSlug: "windows-phone-metro", tag: "metro" },
];

/**
 * Deterministic manifest-coherence checks across all palette manifests:
 * 1. Glass-tagged manifests must enable effects.blur (radius > 0) and effects.overlays.
 * 2. Daylight (darkMode: false) non-terminal manifests must not use headerStyle: "terminal-bar".
 * 3. desktopAdaptation.sweep.showElbowBar must be true iff the manifest is an LCARS theme.
 * 4. LCARS and Metro sibling manifests must match their anchor on layout, icons,
 *    componentOverrides, and desktopAdaptation chrome geometry.
 * 5. retro-os must declare directional 3D bevel adaptation.componentOverrides.
 */
export function validateManifestCoherence(palettesBySlug) {
  const errors = [];

  for (const [slug, palette] of palettesBySlug.entries()) {
    const fileLabel = `docs/${slug}.json`;
    const tags = (palette.metadata?.tags || []).map((t) =>
      String(t).toLowerCase()
    );
    const isGlass = tags.some((t) => t.includes("glass"));
    const isLcars = tags.includes("lcars");
    const isTerminal = tags.includes("terminal");

    // 1. Glass effects coherence
    if (isGlass) {
      const blur = palette.effects?.blur;
      const overlays = palette.effects?.overlays;
      if (
        !blur ||
        blur.enabled !== true ||
        typeof blur.radius !== "number" ||
        blur.radius <= 0
      ) {
        errors.push(
          `${fileLabel}: manifestCoherence[glass-effects]: glass-tagged manifest must declare enabled effects.blur with radius > 0`
        );
      }
      if (!overlays || overlays.enabled !== true) {
        errors.push(
          `${fileLabel}: manifestCoherence[glass-effects]: glass-tagged manifest must declare enabled effects.overlays`
        );
      }
    }

    // 2. terminal-bar daylight / tag constraint
    const headerStyle =
      palette.adaptation?.desktopAdaptation?.windowChrome?.headerStyle;
    if (
      headerStyle === "terminal-bar" &&
      palette.darkMode === false &&
      !isTerminal
    ) {
      errors.push(
        `${fileLabel}: manifestCoherence[terminal-bar]: daylight non-terminal manifest must not use headerStyle "terminal-bar"`
      );
    }

    // 2b. metadata.family mode invariant (DAYLIGHT <=> darkMode: false)
    const family = palette.metadata?.family;
    if (family === "DAYLIGHT" && palette.darkMode !== false) {
      errors.push(
        `${fileLabel}: manifestCoherence[family-mode]: metadata.family "DAYLIGHT" requires darkMode: false`
      );
    }
    if (
      typeof family === "string" &&
      family !== "DAYLIGHT" &&
      palette.darkMode !== true
    ) {
      errors.push(
        `${fileLabel}: manifestCoherence[family-mode]: metadata.family "${family}" requires darkMode: true`
      );
    }

    // 3. showElbowBar scope (LCARS-only)
    const showElbowBar =
      palette.adaptation?.desktopAdaptation?.sweep?.showElbowBar;
    if (!isLcars && showElbowBar === true) {
      errors.push(
        `${fileLabel}: manifestCoherence[showElbowBar]: non-LCARS manifest must set desktopAdaptation.sweep.showElbowBar to false`
      );
    }
    if (isLcars && showElbowBar !== true) {
      errors.push(
        `${fileLabel}: manifestCoherence[showElbowBar]: LCARS manifest must set desktopAdaptation.sweep.showElbowBar to true`
      );
    }

    // 5. Retro OS directional 3D bevel overrides
    if (slug === "retro-os") {
      const overrides = palette.adaptation?.componentOverrides;
      const hasBevels =
        Array.isArray(overrides) &&
        overrides.some((entry) => {
          const stylesStr = JSON.stringify(entry?.styles || {}).toLowerCase();
          return BEVEL_STYLE_TOKENS.some((tok) => stylesStr.includes(tok));
        });
      if (!hasBevels) {
        errors.push(
          `${fileLabel}: manifestCoherence[retro-os-bevels]: retro-os manifest must declare directional 3D bevel adaptation.componentOverrides`
        );
      }
    }
  }

  // 4. LCARS and Metro sibling parity against anchor manifests
  const parityFields = [
    "layout",
    "icons",
    "componentOverrides",
    "desktopAdaptation",
  ];
  for (const family of SIBLING_FAMILIES) {
    const anchor = palettesBySlug.get(family.anchorSlug);
    if (!anchor) continue;

    for (const [slug, palette] of palettesBySlug.entries()) {
      if (slug === family.anchorSlug) continue;
      const tags = (palette.metadata?.tags || []).map((t) =>
        String(t).toLowerCase()
      );
      if (!tags.includes(family.tag)) continue;

      for (const field of parityFields) {
        const expected = anchor.adaptation?.[field];
        const actual = palette.adaptation?.[field];
        if (stableStringify(actual) !== stableStringify(expected)) {
          errors.push(
            `docs/${slug}.json: manifestCoherence[sibling-parity:${family.name}]: adaptation.${field} diverges from anchor docs/${family.anchorSlug}.json`
          );
        }
      }
    }
  }

  return errors;
}

function relativeLuminanceHex(hex) {
  if (typeof hex !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(hex)) return null;
  const n = parseInt(hex.slice(1), 16);
  return lumFromRgb((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

/**
 * Validates canonical wearable OLED, light-to-dark counterpart / derived-token,
 * surface elevation luminance, and ambient AOD contrast/luminance contracts
 * across all palette manifests.
 */
export function validateWearablePaletteContracts(palettesBySlug) {
  const errors = [];

  for (const [slug, palette] of palettesBySlug.entries()) {
    const fileLabel = `docs/${slug}.json`;
    const wa = palette.adaptation?.wearableAdaptation;
    if (!wa || typeof wa !== "object") {
      errors.push(
        `${fileLabel}: wearableAdaptation: missing adaptation.wearableAdaptation block`
      );
      continue;
    }

    if (wa.oledCanvas !== "#000000") {
      errors.push(
        `${fileLabel}: wearableAdaptation[oledCanvas]: expected pure-black "#000000", got ${JSON.stringify(
          wa.oledCanvas
        )}`
      );
    }

    const bounds = wa.surfaceElevationBounds;
    if (bounds) {
      if (bounds.minLuminance > bounds.maxLuminance) {
        errors.push(
          `${fileLabel}: wearableAdaptation[surfaceElevationBounds]: minLuminance (${bounds.minLuminance}) > maxLuminance (${bounds.maxLuminance})`
        );
      }
      const maxSurfLum = relativeLuminanceHex(bounds.maxSurfaceHex);
      if (maxSurfLum !== null && maxSurfLum > bounds.maxLuminance) {
        errors.push(
          `${fileLabel}: wearableAdaptation[surfaceElevationBounds]: maxSurfaceHex (${
            bounds.maxSurfaceHex
          }) luminance ${maxSurfLum.toFixed(4)} exceeds maxLuminance ${
            bounds.maxLuminance
          }`
        );
      }
    }

    const isLight = palette.darkMode === false;
    const isPureBlack =
      String(palette.colorScheme?.background || "").toLowerCase() === "#000000";

    if (isLight) {
      const hasCounterpart =
        typeof wa.darkCounterpartId === "string" &&
        wa.darkCounterpartId.length > 0;
      const hasDerived =
        wa.derivedDarkTokens !== null &&
        typeof wa.derivedDarkTokens === "object";

      if (!hasCounterpart && !hasDerived) {
        errors.push(
          `${fileLabel}: wearableAdaptation[light-mapping]: light palette must declare either darkCounterpartId or derivedDarkTokens`
        );
      }
      if (hasCounterpart) {
        if (wa.darkCounterpartId === "linkpoint-cobalt") {
          errors.push(
            `${fileLabel}: wearableAdaptation[light-mapping]: light palette must not fall back to generic "linkpoint-cobalt"`
          );
        } else {
          const target = palettesBySlug.get(wa.darkCounterpartId);
          if (!target) {
            errors.push(
              `${fileLabel}: wearableAdaptation[light-mapping]: darkCounterpartId "${wa.darkCounterpartId}" does not match any canonical palette`
            );
          } else if (target.darkMode !== true) {
            errors.push(
              `${fileLabel}: wearableAdaptation[light-mapping]: darkCounterpartId "${wa.darkCounterpartId}" is not a darkMode palette`
            );
          }
        }
      }
    } else if (!isPureBlack && !wa.derivedDarkTokens) {
      errors.push(
        `${fileLabel}: wearableAdaptation[oled-mapping]: non-black dark palette must declare derivedDarkTokens mapping onto #000000`
      );
    }

    if (wa.derivedDarkTokens) {
      const dt = wa.derivedDarkTokens;
      if (dt.background !== "#000000") {
        errors.push(
          `${fileLabel}: wearableAdaptation[derivedDarkTokens]: background must be "#000000", got ${JSON.stringify(
            dt.background
          )}`
        );
      }
      const surfLum = relativeLuminanceHex(dt.surface);
      if (
        surfLum !== null &&
        bounds &&
        typeof bounds.maxLuminance === "number" &&
        surfLum > bounds.maxLuminance
      ) {
        errors.push(
          `${fileLabel}: wearableAdaptation[derivedDarkTokens]: surface (${
            dt.surface
          }) luminance ${surfLum.toFixed(
            4
          )} exceeds surfaceElevationBounds.maxLuminance (${
            bounds.maxLuminance
          })`
        );
      }
      const contrastPairs = [
        ["onSurface vs background", dt.onSurface, dt.background, 4.5],
        ["onSurface vs surface", dt.onSurface, dt.surface, 4.5],
        ["primary vs background", dt.primary, dt.background, 4.5],
        ["onPrimary vs primary", dt.onPrimary, dt.primary, 4.5],
        ["secondary vs background", dt.secondary, dt.background, 4.5],
        ["onSecondary vs secondary", dt.onSecondary, dt.secondary, 4.5],
      ];
      for (const [label, fg, bg, floor] of contrastPairs) {
        if (fg && bg) {
          const r = ratio(fg, bg);
          if (r < floor) {
            errors.push(
              `${fileLabel}: wearableAdaptation[derivedDarkTokens]: ${label} (${fg} / ${bg}) contrast ${r.toFixed(
                2
              )}:1 < ${floor}:1`
            );
          }
        }
      }
    }

    const aod = wa.ambientAod;
    if (aod) {
      if (
        typeof aod.maxOnPixelRatio !== "number" ||
        aod.maxOnPixelRatio <= 0 ||
        aod.maxOnPixelRatio > 0.15
      ) {
        errors.push(
          `${fileLabel}: wearableAdaptation[ambientAod]: maxOnPixelRatio (${aod.maxOnPixelRatio}) must be in (0, 0.15]`
        );
      }
      if (
        typeof aod.maxLuminance !== "number" ||
        aod.maxLuminance < 0.05 ||
        aod.maxLuminance > 0.6
      ) {
        errors.push(
          `${fileLabel}: wearableAdaptation[ambientAod]: maxLuminance (${aod.maxLuminance}) must be in [0.05, 0.6]`
        );
      }
      const textLum = relativeLuminanceHex(aod.textHex);
      if (textLum !== null && textLum > aod.maxLuminance) {
        errors.push(
          `${fileLabel}: wearableAdaptation[ambientAod]: textHex (${
            aod.textHex
          }) luminance ${textLum.toFixed(4)} exceeds maxLuminance ${
            aod.maxLuminance
          }`
        );
      }
      const accentLum = relativeLuminanceHex(aod.accentHex);
      if (accentLum !== null && accentLum > aod.maxLuminance) {
        errors.push(
          `${fileLabel}: wearableAdaptation[ambientAod]: accentHex (${
            aod.accentHex
          }) luminance ${accentLum.toFixed(4)} exceeds maxLuminance ${
            aod.maxLuminance
          }`
        );
      }
      const textFloor = Math.max(4.5, Number(aod.minTextContrastRatio || 4.5));
      if (aod.textHex) {
        const textRatio = ratio(aod.textHex, "#000000");
        if (textRatio < textFloor) {
          errors.push(
            `${fileLabel}: wearableAdaptation[ambientAod]: textHex (${
              aod.textHex
            }) vs #000000 contrast ${textRatio.toFixed(2)}:1 < ${textFloor}:1`
          );
        }
      }
      if (aod.accentHex) {
        const accentRatio = ratio(aod.accentHex, "#000000");
        if (accentRatio < 4.5) {
          errors.push(
            `${fileLabel}: wearableAdaptation[ambientAod]: accentHex (${
              aod.accentHex
            }) vs #000000 contrast ${accentRatio.toFixed(2)}:1 < 4.5:1`
          );
        }
      }
    }
  }

  return errors;
}

/**
 * Validates:
 * 1. docs/layout-variations.json against its declared layout schema (v4, v3, or v2)
 * 2. All 64 palette JSON files in docs/ against docs/palette-schema.v3.json,
 *    deterministic manifest-coherence rules, and wearable OLED/AOD contracts
 * 3. densityProfile parity and strict monotonicity against docs/react/src/theme/layouts.js
 *    and docs/shared/layouts.js.
 */
export async function validateV2Contracts(repoRoot) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  // 1. Validate docs/layout-variations.json against its declared layout schema (v4, v3, or v2)
  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  const layoutVariations = JSON.parse(
    fs.readFileSync(layoutVariationsPath, "utf8")
  );
  const layoutSchemaFilename =
    layoutVariations.schemaVersion === 4
      ? "layout-schema.v4.json"
      : layoutVariations.schemaVersion === 3
        ? "layout-schema.v3.json"
        : "layout-schema.v2.json";
  const layoutSchemaPath = path.join(docsDir, layoutSchemaFilename);
  const layoutSchema = JSON.parse(fs.readFileSync(layoutSchemaPath, "utf8"));

  if (layoutVariations.$schema !== layoutSchema.$id) {
    errors.push(
      `docs/layout-variations.json: $schema (${layoutVariations.$schema}) does not match ${layoutSchemaFilename} $id (${layoutSchema.$id})`
    );
  }
  const layoutSchemaErrors = validateJsonAgainstSchema(
    layoutVariations,
    layoutSchema
  );
  for (const err of layoutSchemaErrors) {
    errors.push(`docs/layout-variations.json: ${err}`);
  }

  // Verify layout wearableAdaptation geometry bounds when present
  const layoutWear = layoutVariations.adaptation?.wearableAdaptation;
  if (layoutWear) {
    const rb = layoutWear.roundGlanceBounds;
    if (rb && rb.minDiameterDp >= rb.maxDiameterDp) {
      errors.push(
        `docs/layout-variations.json: wearableAdaptation.roundGlanceBounds minDiameterDp (${rb.minDiameterDp}) must be < maxDiameterDp (${rb.maxDiameterDp})`
      );
    }
    const rect = layoutWear.rectangularGlanceBounds;
    if (rect && rect.minWidthDp >= rect.maxWidthDp) {
      errors.push(
        `docs/layout-variations.json: wearableAdaptation.rectangularGlanceBounds minWidthDp (${rect.minWidthDp}) must be < maxWidthDp (${rect.maxWidthDp})`
      );
    }
    if (rect && rect.minHeightDp >= rect.maxHeightDp) {
      errors.push(
        `docs/layout-variations.json: wearableAdaptation.rectangularGlanceBounds minHeightDp (${rect.minHeightDp}) must be < maxHeightDp (${rect.maxHeightDp})`
      );
    }
  }

  // 2. Validate all 64 palette JSON files against docs/palette-schema.v3.json
  const paletteSchemaPath = path.join(docsDir, "palette-schema.v3.json");
  const paletteSchema = JSON.parse(fs.readFileSync(paletteSchemaPath, "utf8"));
  const nonPaletteFiles = new Set([
    "layout-variations.json",
    "layout-schema.v2.json",
    "layout-schema.v3.json",
    "layout-schema.v4.json",
    "palette-schema.v2.json",
    "palette-schema.v3.json",
    "icon-registry.v1.json",
    "icon-registry-schema.v1.json",
    "skin-contracts.v1.json",
    "skin-contracts-schema.v1.json",
    "skin-contracts.v2.json",
    "skin-contracts-schema.v2.json",
    "screen-catalog.json",
    "screen-catalog.schema.json",
    "android-overlay-allowlist.json",
    "navigation-taxonomy.v1.json",
    "declutter-contracts.v1.json",
    "declutter-contracts-schema.v1.json",
    "motion-contracts.v1.json",
    "motion-contracts-schema.v1.json",
    "guardrail-contracts.v1.json",
    "guardrail-contracts-schema.v1.json",
    "form-factor-tokens.v1.json",
    "form-factor-tokens-schema.v1.json",
    "wearable-component-states.v1.json",
    "wearable-component-states-schema.v1.json",
    "wearable-ergonomics.v1.json",
    "wearable-ergonomics-schema.v1.json",
    "wear-companion-tokens.v1.json",
    "wear-companion-tokens-schema.v1.json",
  ]);
  const paletteFiles = fs
    .readdirSync(docsDir)
    .filter(
      (f) =>
        f.endsWith(".json") &&
        !nonPaletteFiles.has(f) &&
        !f.includes("-schema.")
    )
    .sort();

  if (paletteFiles.length !== 64) {
    errors.push(
      `docs/: expected 64 palette JSON files, found ${paletteFiles.length}`
    );
  }

  const palettesBySlug = new Map();
  for (const file of paletteFiles) {
    const filePath = path.join(docsDir, file);
    const palette = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const slug = file.replace(/\.json$/, "");
    palettesBySlug.set(slug, palette);

    if (palette.$schema !== paletteSchema.$id) {
      errors.push(
        `docs/${file}: $schema (${palette.$schema}) does not match palette-schema.v3.json $id (${paletteSchema.$id})`
      );
    }
    if (palette.metadata?.id !== slug) {
      errors.push(
        `docs/${file}: metadata.id (${palette.metadata?.id}) does not match filename slug (${slug})`
      );
    }
    const paletteErrors = validateJsonAgainstSchema(palette, paletteSchema);
    for (const err of paletteErrors) {
      errors.push(`docs/${file}: ${err}`);
    }
  }

  errors.push(...validateManifestCoherence(palettesBySlug));
  errors.push(...validateWearablePaletteContracts(palettesBySlug));

  // 3. Assert densityProfile parity & strict monotonicity against React & vanilla docs/*.js
  const reactLayoutsPath = path.join(
    docsDir,
    "react",
    "src",
    "theme",
    "layouts.js"
  );
  // Cache-bust dynamic import with mtime so tests mutating temp dirs always read fresh files
  const stat = fs.statSync(reactLayoutsPath);
  const reactMod = await import(
    `${pathToFileURL(reactLayoutsPath).href}?t=${stat.mtimeMs}`
  );
  const reactLayouts = reactMod.LAYOUTS || {};
  const { layouts: vanillaLayouts, primaryKeys: sharedPrimaryKeys } =
    await loadVanillaLayouts(docsDir);

  if (sharedPrimaryKeys.length !== 21) {
    errors.push(
      `docs/shared/layouts.js: expected 21 canonical shared layouts, found ${sharedPrimaryKeys.length}`
    );
  }

  const tierTotals = {
    COMPACT: [],
    STANDARD: [],
    COMFORTABLE: [],
  };
  const seenTuples = new Map();

  for (const layout of layoutVariations.layouts || []) {
    const id = layout.id;
    const reactEntry = reactLayouts[id];
    const vanillaEntry = vanillaLayouts[id];

    const isMono =
      /mono/i.test(layout.font || "") || /mono/i.test(layout.displayFont || "");
    const tupleKey = [
      layout.densityProfile,
      layout.cornerProfile,
      layout.navModel,
      layout.cardLook,
      layout.headLook,
      layout.segLook,
      isMono,
    ].join("/");
    if (seenTuples.has(tupleKey)) {
      errors.push(
        `structuralUniqueness[${id}]: duplicate 7-tuple (${tupleKey}) collides with "${seenTuples.get(
          tupleKey
        )}"`
      );
    } else {
      seenTuples.set(tupleKey, id);
    }

    if (!reactEntry) {
      errors.push(
        `densityParity[${id}]: missing layout in docs/react/src/theme/layouts.js`
      );
      continue;
    }
    if (!vanillaEntry) {
      errors.push(
        `densityParity[${id}]: missing layout in docs/shared/layouts.js`
      );
      continue;
    }

    // Verify chrome token parity (cardLook, headLook, segLook) across JSON, React, and vanilla
    const chromePairs = [
      ["cardLook", "card"],
      ["headLook", "head"],
      ["segLook", "seg"],
    ];
    for (const [jsonKey, lookKey] of chromePairs) {
      const jsonVal = layout[jsonKey];
      const reactVal = reactEntry.look?.[lookKey];
      const vanillaVal = vanillaEntry.look?.[lookKey];
      if (reactVal !== jsonVal) {
        errors.push(
          `chromeParity[${id}]: ${jsonKey} is "${jsonVal}" in docs/layout-variations.json, but React layouts.js has look.${lookKey}="${reactVal}"`
        );
      }
      if (vanillaVal !== jsonVal) {
        errors.push(
          `chromeParity[${id}]: ${jsonKey} is "${jsonVal}" in docs/layout-variations.json, but docs/shared/layouts.js has look.${lookKey}="${vanillaVal}"`
        );
      }
    }

    const rPad = parsePx(reactEntry.s?.pad);
    const rGap = parsePx(reactEntry.look?.gap);
    const vPad = parsePx(vanillaEntry.s?.pad);
    const vGap = parsePx(vanillaEntry.look?.gap);

    if (rPad === null || rGap === null) {
      errors.push(
        `densityParity[${id}]: invalid React spacing tokens pad=${reactEntry.s?.pad}, gap=${reactEntry.look?.gap}`
      );
      continue;
    }
    if (vPad !== rPad || vGap !== rGap) {
      errors.push(
        `densityParity[${id}]: React (${rPad}px/${rGap}px) and vanilla (${vPad}px/${vGap}px) spacing tokens differ`
      );
      continue;
    }

    const expectedDensity = classifyDensityProfile(rPad, rGap);
    if (!expectedDensity) {
      errors.push(
        `densityParity[${id}]: spacing tokens pad=${rPad}px, gap=${rGap}px (sum=${
          rPad + rGap
        }px) fall outside defined density thresholds`
      );
      continue;
    }

    if (layout.densityProfile !== expectedDensity) {
      errors.push(
        `densityParity[${id}]: densityProfile is "${
          layout.densityProfile
        }" in docs/layout-variations.json, expected "${expectedDensity}" for pad=${rPad}px, gap=${rGap}px (sum=${
          rPad + rGap
        }px)`
      );
    }

    if (tierTotals[layout.densityProfile]) {
      tierTotals[layout.densityProfile].push({
        id,
        pad: rPad,
        gap: rGap,
        total: rPad + rGap,
      });
    }
  }

  // Assert strict global monotonicity: max(COMPACT) < min(STANDARD) and max(STANDARD) < min(COMFORTABLE)
  for (let i = 0; i < DENSITY_ORDER.length - 1; i++) {
    const lowerTier = DENSITY_ORDER[i];
    const upperTier = DENSITY_ORDER[i + 1];
    const lowerItems = tierTotals[lowerTier];
    const upperItems = tierTotals[upperTier];
    if (lowerItems.length > 0 && upperItems.length > 0) {
      const maxLower = Math.max(...lowerItems.map((x) => x.total));
      const minUpper = Math.min(...upperItems.map((x) => x.total));
      if (maxLower >= minUpper) {
        errors.push(
          `densityMonotonicity: max(${lowerTier})=${maxLower}px >= min(${upperTier})=${minUpper}px`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      layouts: (layoutVariations.layouts || []).length,
      palettes: paletteFiles.length,
      sharedLayouts: sharedPrimaryKeys.length,
    },
  };
}
