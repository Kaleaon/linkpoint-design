#!/usr/bin/env node
/**
 * Theme Catalog Generator & Parity Checker (scripts/generate-theme-catalog.mjs)
 *
 * Generates `docs/shared/palettes.js` (PALETTES + FAMILIES, shared by both
 * `docs/react/src/theme/palettes.js` and `docs/index.html`) directly from the
 * 45 canonical Ktheme JSON files in `docs/*.json` plus renderer-only metadata
 * in `scripts/theme-catalog-overlay.json`.
 *
 * Usage:
 *   node scripts/generate-theme-catalog.mjs          # Regenerate docs/shared/palettes.js
 *   node scripts/generate-theme-catalog.mjs --check  # Verify parity (exit 1 on drift)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  validateStatusHueHygiene,
  validateSurfaceHierarchy,
} from "../tools/layout-validator/rules.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const DOCS_DIR = path.join(ROOT, "docs");
const OVERLAY_PATH = path.join(ROOT, "scripts/theme-catalog-overlay.json");
const SHARED_PALETTES_PATH = path.join(ROOT, "docs/shared/palettes.js");

const NON_PALETTE_JSONS = new Set([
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

const REQUIRED_COLOR_ROLES = [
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
];

const HEX6_RE = /^#[0-9A-Fa-f]{6}$/;
const VALID_ICON_STYLES = new Set(["line", "filled", "duotone"]);
const VALID_ICON_CORNERS = new Set(["sharp", "rounded"]);

const CANONICAL_FAMILIES = [
  "TERMINAL & NEON",
  "MODERN DARK",
  "CONSOLE & AMBER",
  "METAL & JEWEL",
  "DAYLIGHT",
];
const CANONICAL_FAMILY_SET = new Set(CANONICAL_FAMILIES);

function loadCanonicalThemes() {
  const files = fs
    .readdirSync(DOCS_DIR)
    .filter(
      (f) =>
        f.endsWith(".json") &&
        !NON_PALETTE_JSONS.has(f) &&
        !f.includes("-schema.")
    )
    .sort();

  const themesById = new Map();
  const errors = [];

  for (const file of files) {
    const filePath = path.join(DOCS_DIR, file);
    const expectedId = file.replace(/\.json$/, "");
    let data;
    try {
      data = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch (err) {
      errors.push(`Invalid JSON in docs/${file}: ${err.message}`);
      continue;
    }

    const id = data?.metadata?.id;
    if (id !== expectedId) {
      errors.push(
        `docs/${file}: metadata.id ("${id}") does not match filename ("${expectedId}")`
      );
      continue;
    }

    const cs = data?.colorScheme;
    if (!cs || typeof cs !== "object") {
      errors.push(`docs/${file}: missing colorScheme object`);
      continue;
    }

    for (const role of REQUIRED_COLOR_ROLES) {
      if (!cs[role] || !HEX6_RE.test(cs[role])) {
        errors.push(
          `docs/${file}: colorScheme.${role} must be a 6-digit hex color (got "${cs[role]}")`
        );
      }
    }

    if (
      cs.onBackground &&
      cs.onSurface &&
      cs.onBackground.toUpperCase() !== cs.onSurface.toUpperCase()
    ) {
      errors.push(
        `docs/${file}: colorScheme.onBackground (${cs.onBackground}) !== colorScheme.onSurface (${cs.onSurface})`
      );
    }

    const family = data?.metadata?.family;
    if (typeof family !== "string" || !CANONICAL_FAMILY_SET.has(family)) {
      errors.push(
        `docs/${file}: metadata.family must be one of ${CANONICAL_FAMILIES.join(
          ", "
        )} (got ${JSON.stringify(family)})`
      );
      continue;
    }

    if (typeof data.darkMode !== "boolean") {
      errors.push(`docs/${file}: darkMode must be a boolean`);
      continue;
    }

    if (family === "DAYLIGHT" && data.darkMode !== false) {
      errors.push(
        `docs/${file}: metadata.family "DAYLIGHT" requires darkMode: false (got ${data.darkMode})`
      );
      continue;
    }

    if (family !== "DAYLIGHT" && data.darkMode !== true) {
      errors.push(
        `docs/${file}: metadata.family "${family}" requires darkMode: true (got ${data.darkMode})`
      );
      continue;
    }

    themesById.set(id, { file, data });
  }

  return { themesById, errors };
}

function buildPaletteEntries(themesById, overlay) {
  const errors = [];
  const seenIds = new Set();
  const seenKeys = new Set();
  const entries = [];

  for (const item of overlay.palettes) {
    const { key, id, name, note, extra, surfaceContainers } = item;
    if (seenKeys.has(key)) {
      errors.push(`Duplicate palette key "${key}" in overlay`);
      continue;
    }
    seenKeys.add(key);

    const canonical = themesById.get(id);
    if (!canonical) {
      errors.push(
        `Overlay palette "${key}" references missing canonical JSON docs/${id}.json`
      );
      continue;
    }
    seenIds.add(id);

    const cs = canonical.data.colorScheme;
    const isLight = !canonical.data.darkMode;
    const fullNote = note ? `${id}, ${note}` : id;
    const displayName = name || canonical.data.metadata.name;

    const coreAndExtra = {
      bg: cs.background,
      surf: cs.surface,
      surf2: cs.surfaceVariant,
      ink: cs.onSurface,
      ink2: cs.onSurfaceVariant,
      muted: extra.muted,
      pri: cs.primary,
      onpri: cs.onPrimary,
      priC: cs.primaryContainer,
      onpriC: cs.onPrimaryContainer,
      sec: cs.secondary,
      onsec: cs.onSecondary,
      sec2: cs.tertiary,
      bdg: extra.bdg,
      onbdg: extra.onbdg,
      info: extra.info,
      outv: cs.outlineVariant,
      ok: extra.ok,
      onok: extra.onok,
      err: cs.error,
      onerr: cs.onError,
      warn: extra.warn,
      onwarn: extra.onwarn,
    };

    const scene = {
      sky1: extra.sky1,
      sky2: extra.sky2,
      gnd: extra.gnd,
      gnd2: extra.gnd2,
    };

    const statusChecks = validateStatusHueHygiene(
      cs,
      { c: coreAndExtra },
      `docs/${id}.json`
    );
    for (const check of statusChecks) {
      if (check.status === "FAIL") {
        errors.push(
          `Palette "${key}" (docs/${id}.json) [${check.id}]: ${check.message}`
        );
      }
    }

    const surfaceChecks = validateSurfaceHierarchy(
      cs,
      surfaceContainers,
      Boolean(canonical.data.darkMode),
      `docs/${id}.json`
    );
    for (const check of surfaceChecks) {
      if (check.status === "FAIL") {
        errors.push(
          `Palette "${key}" (docs/${id}.json) [${check.id}]: ${check.message}`
        );
      }
    }

    const rawIcons = canonical.data.adaptation?.icons;
    let icons = null;
    if (rawIcons !== undefined) {
      if (!rawIcons || typeof rawIcons !== "object") {
        errors.push(
          `Palette "${key}" (docs/${id}.json): adaptation.icons must be an object`
        );
      } else {
        if (!VALID_ICON_STYLES.has(rawIcons.style)) {
          errors.push(
            `Palette "${key}" (docs/${id}.json): adaptation.icons.style must be one of line, filled, duotone (got "${rawIcons.style}")`
          );
        }
        if (
          typeof rawIcons.strokeWidth !== "number" ||
          !Number.isFinite(rawIcons.strokeWidth) ||
          rawIcons.strokeWidth < 0
        ) {
          errors.push(
            `Palette "${key}" (docs/${id}.json): adaptation.icons.strokeWidth must be a non-negative number (got "${rawIcons.strokeWidth}")`
          );
        }
        if (
          typeof rawIcons.sizeScale !== "number" ||
          !Number.isFinite(rawIcons.sizeScale) ||
          rawIcons.sizeScale <= 0
        ) {
          errors.push(
            `Palette "${key}" (docs/${id}.json): adaptation.icons.sizeScale must be a positive number (got "${rawIcons.sizeScale}")`
          );
        }
        if (!VALID_ICON_CORNERS.has(rawIcons.cornerStyle)) {
          errors.push(
            `Palette "${key}" (docs/${id}.json): adaptation.icons.cornerStyle must be one of sharp, rounded (got "${rawIcons.cornerStyle}")`
          );
        }
        icons = {
          style: rawIcons.style,
          strokeWidth: rawIcons.strokeWidth,
          sizeScale: rawIcons.sizeScale,
          cornerStyle: rawIcons.cornerStyle,
        };
      }
    }

    entries.push({
      key,
      id,
      name: displayName,
      note: fullNote,
      light: isLight,
      family: canonical.data.metadata.family,
      icons,
      htmlColors: { ...coreAndExtra, ...scene },
      reactColors: {
        ...coreAndExtra,
        ...surfaceContainers,
        ...scene,
      },
    });
  }

  for (const id of themesById.keys()) {
    if (!seenIds.has(id)) {
      errors.push(
        `Orphan canonical JSON docs/${id}.json is not registered in scripts/theme-catalog-overlay.json`
      );
    }
  }

  const keysByFamily = new Map(CANONICAL_FAMILIES.map((name) => [name, []]));
  for (const entry of entries) {
    const bucket = keysByFamily.get(entry.family);
    if (!bucket) {
      errors.push(
        `Palette "${entry.key}" (docs/${entry.id}.json) declares unknown metadata.family "${entry.family}"`
      );
      continue;
    }
    bucket.push(entry.key);
  }

  const families = CANONICAL_FAMILIES.map((name) => ({
    name,
    keys: keysByFamily.get(name),
  }));

  for (const fam of families) {
    if (fam.keys.length === 0) {
      errors.push(`Canonical family "${fam.name}" has zero palettes`);
    }
  }

  return { entries, families, errors };
}

function formatSharedPalettes(existingSource, entries, families) {
  const startMarker = "export const PALETTES = {";
  const startIdx = existingSource.indexOf(startMarker);
  if (startIdx === -1) {
    throw new Error(
      `Could not find "${startMarker}" in docs/shared/palettes.js`
    );
  }
  const footerMarker = "\n// Attach to globalThis";
  const footerIdx = existingSource.indexOf(footerMarker, startIdx);
  if (footerIdx === -1) {
    throw new Error(
      `Could not find "${footerMarker.trim()}" in docs/shared/palettes.js`
    );
  }

  const header = existingSource.slice(0, startIdx);
  const footer = existingSource.slice(footerIdx);

  const palBlocks = entries.map((entry) => {
    const colorLines = Object.entries(entry.reactColors)
      .map(([k, v]) => `      ${k}: ${JSON.stringify(v)},`)
      .join("\n");
    let extraArgs = "";
    if (entry.icons) {
      const iconLines = [
        `      style: ${JSON.stringify(entry.icons.style)},`,
        `      strokeWidth: ${JSON.stringify(entry.icons.strokeWidth)},`,
        `      sizeScale: ${JSON.stringify(entry.icons.sizeScale)},`,
        `      cornerStyle: ${JSON.stringify(entry.icons.cornerStyle)},`,
      ].join("\n");
      extraArgs = `,\n    ${
        entry.light ? "true" : "false"
      },\n    {\n${iconLines}\n    }`;
    } else if (entry.light) {
      extraArgs = ",\n    true";
    }
    return `  ${entry.key}: mkPal(\n    ${JSON.stringify(
      entry.name
    )},\n    {\n${colorLines}\n    },\n    ${JSON.stringify(
      entry.note
    )}${extraArgs}\n  ),`;
  });

  const famBlocks = families.map((fam) => {
    const keysLines = fam.keys
      .map((k) => `      ${JSON.stringify(k)},`)
      .join("\n");
    return `  {\n    name: ${JSON.stringify(
      fam.name
    )},\n    keys: [\n${keysLines}\n    ],\n  },`;
  });

  return (
    header +
    `export const PALETTES = {\n${palBlocks.join("\n")}\n};\n\n` +
    `// Colour packs grouped by family — ${entries.length} packs derived directly from docs/*.json metadata.family:\n` +
    `// TERMINAL & NEON, MODERN DARK, CONSOLE & AMBER, METAL & JEWEL (darkMode: true), and DAYLIGHT (darkMode: false).\n` +
    `export const FAMILIES = [\n${famBlocks.join("\n")}\n];\n` +
    footer
  );
}

function main() {
  const checkOnly = process.argv.includes("--check");

  const overlay = JSON.parse(fs.readFileSync(OVERLAY_PATH, "utf8"));
  const { themesById, errors: schemaErrors } = loadCanonicalThemes();
  const {
    entries,
    families,
    errors: mappingErrors,
  } = buildPaletteEntries(themesById, overlay);

  const allErrors = [...schemaErrors, ...mappingErrors];
  if (allErrors.length > 0) {
    console.error("[generate-theme-catalog] Validation errors:");
    for (const err of allErrors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const existingShared = fs.readFileSync(SHARED_PALETTES_PATH, "utf8");
  const nextShared = formatSharedPalettes(existingShared, entries, families);

  if (checkOnly) {
    if (existingShared !== nextShared) {
      console.error(
        "[generate-theme-catalog] Drift detected in: docs/shared/palettes.js"
      );
      console.error(
        "  Run `node scripts/generate-theme-catalog.mjs` to synchronize web registries with docs/*.json."
      );
      process.exit(1);
    }
    console.log(
      `[generate-theme-catalog] OK: All ${entries.length} canonical docs/*.json themes match docs/shared/palettes.js.`
    );
    process.exit(0);
  }

  fs.writeFileSync(SHARED_PALETTES_PATH, nextShared, "utf8");
  console.log(
    `[generate-theme-catalog] Generated docs/shared/palettes.js (${entries.length} palettes).`
  );
}

main();
