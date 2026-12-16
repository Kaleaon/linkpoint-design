import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";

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
 * Loads all 14 vanilla docs/*.js layout files (excluding support.js) into an
 * isolated VM sandbox and returns the populated window.LAYOUTS map.
 */
export function loadVanillaLayouts(docsDir) {
  const jsFiles = fs
    .readdirSync(docsDir)
    .filter((f) => f.endsWith(".js") && f !== "support.js")
    .sort();
  const sandbox = { window: { LAYOUTS: {} } };
  for (const file of jsFiles) {
    const code = fs.readFileSync(path.join(docsDir, file), "utf8");
    vm.runInNewContext(code, sandbox, { filename: file });
  }
  return { layouts: sandbox.window.LAYOUTS, files: jsFiles };
}

/**
 * Validates:
 * 1. docs/layout-variations.json against docs/layout-schema.v2.json
 * 2. All 45 palette JSON files in docs/ against docs/palette-schema.v2.json
 * 3. densityProfile parity and strict monotonicity against docs/react/src/theme/layouts.js
 *    and all 14 vanilla docs/*.js files.
 */
export async function validateV2Contracts(repoRoot) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  // 1. Validate docs/layout-variations.json against its declared layout schema (v3 or v2)
  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  const layoutVariations = JSON.parse(
    fs.readFileSync(layoutVariationsPath, "utf8")
  );
  const layoutSchemaFilename =
    layoutVariations.schemaVersion === 3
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

  // 2. Validate all 45 palette JSON files against docs/palette-schema.v2.json
  const paletteSchemaPath = path.join(docsDir, "palette-schema.v2.json");
  const paletteSchema = JSON.parse(fs.readFileSync(paletteSchemaPath, "utf8"));
  const nonPaletteFiles = new Set([
    "layout-variations.json",
    "layout-schema.v2.json",
    "layout-schema.v3.json",
    "palette-schema.v2.json",
    "screen-catalog.json",
    "screen-catalog.schema.json",
    "navigation-taxonomy.v1.json",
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

  for (const file of paletteFiles) {
    const filePath = path.join(docsDir, file);
    const palette = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const slug = file.replace(/\.json$/, "");

    if (palette.$schema !== paletteSchema.$id) {
      errors.push(
        `docs/${file}: $schema (${palette.$schema}) does not match palette-schema.v2.json $id (${paletteSchema.$id})`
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
  const { layouts: vanillaLayouts, files: vanillaFiles } =
    loadVanillaLayouts(docsDir);

  if (vanillaFiles.length !== 21) {
    errors.push(
      `docs/*.js: expected 21 vanilla layout files, found ${vanillaFiles.length}`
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

    const tupleKey = [
      layout.navModel,
      layout.cornerProfile,
      layout.densityProfile,
      layout.motionProfile,
      layout.cardLook,
      layout.headLook,
      layout.segLook,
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
      errors.push(`densityParity[${id}]: missing layout in vanilla docs/*.js`);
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
          `chromeParity[${id}]: ${jsonKey} is "${jsonVal}" in docs/layout-variations.json, but vanilla docs/${id}.js has look.${lookKey}="${vanillaVal}"`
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
      vanillaFiles: vanillaFiles.length,
    },
  };
}
