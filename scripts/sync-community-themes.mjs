#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const DEFAULT_CONFIG_PATH = path.join(__dirname, "theme-sync-config.json");

/**
 * Deterministic Prettier-compatible JSON serializer (tabWidth: 2, printWidth: 80).
 * Keeps short primitive arrays on one line when they fit within 80 columns so
 * repeated runs produce zero git diff and match `prettier --check`.
 */
export function formatJsonDeterministic(
  value,
  indentLevel = 0,
  keyPrefixLen = 0
) {
  const indent = "  ".repeat(indentLevel);
  const childIndent = "  ".repeat(indentLevel + 1);

  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const allPrimitive = value.every(
      (item) => item === null || typeof item !== "object"
    );
    if (allPrimitive) {
      const singleLine = `[${value
        .map((item) => JSON.stringify(item))
        .join(", ")}]`;
      if (indent.length + keyPrefixLen + singleLine.length <= 80) {
        return singleLine;
      }
    }
    const items = value.map(
      (item) =>
        `${childIndent}${formatJsonDeterministic(item, indentLevel + 1)}`
    );
    return `[\n${items.join(",\n")}\n${indent}]`;
  }

  const entries = Object.entries(value);
  if (entries.length === 0) return "{}";

  const lines = entries.map(([key, val]) => {
    const keyPart = `${JSON.stringify(key)}: `;
    const rendered = formatJsonDeterministic(
      val,
      indentLevel + 1,
      keyPart.length
    );
    return `${childIndent}${keyPart}${rendered}`;
  });
  return `{\n${lines.join(",\n")}\n${indent}}`;
}

function serializeJson(data) {
  return `${formatJsonDeterministic(data, 0, 0)}\n`;
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function readJsonFile(absPath) {
  return JSON.parse(fs.readFileSync(absPath, "utf8"));
}

/**
 * Derive expected embedded `adaptation.layout` fields from a canonical layout
 * entry in `docs/layout-variations.json`.
 */
export function deriveCanonicalLayoutFields(layoutDef, fieldMapping) {
  const derived = {};
  for (const [sourceKey, targetKey] of Object.entries(fieldMapping)) {
    const raw = layoutDef[sourceKey];
    if (typeof raw !== "string" || raw.trim() === "") {
      throw new Error(
        `Canonical layout "${layoutDef.id}" is missing required field "${sourceKey}".`
      );
    }
    derived[targetKey] = raw.toLowerCase();
  }
  return derived;
}

/**
 * Generate a Ktheme PR community export object from its canonical `docs/*.json`
 * source and explicit transform configuration.
 */
export function buildCommunityExport(canonicalTheme, exportSpec, stripKeys) {
  const result = {};
  const stripSet = new Set(stripKeys || []);
  const overrides = exportSpec.kthemeOverrides || {};
  let insertedTypography = false;

  for (const [key, val] of Object.entries(canonicalTheme)) {
    if (stripSet.has(key)) continue;

    // Insert declared Ktheme-only typography before `adaptation` (or after `effects`)
    if (
      key === "adaptation" &&
      overrides.typography &&
      !insertedTypography &&
      !("typography" in canonicalTheme)
    ) {
      result.typography = deepClone(overrides.typography);
      insertedTypography = true;
    }

    result[key] = deepClone(val);
  }

  if (overrides.typography && !insertedTypography) {
    result.typography = deepClone(overrides.typography);
  }

  // Apply any additional explicit top-level overrides (excluding typography already placed)
  for (const [key, val] of Object.entries(overrides)) {
    if (key === "typography") continue;
    result[key] = deepClone(val);
  }

  return result;
}

/**
 * Collect deep diffs between two JSON values for clear parity error reporting.
 */
export function collectDiffs(expected, actual, prefix = "") {
  const diffs = [];

  if (expected === actual) return diffs;

  if (
    expected === null ||
    actual === null ||
    typeof expected !== "object" ||
    typeof actual !== "object"
  ) {
    diffs.push(
      `${prefix || "<root>"}: expected ${JSON.stringify(
        expected
      )}, found ${JSON.stringify(actual)}`
    );
    return diffs;
  }

  if (Array.isArray(expected) !== Array.isArray(actual)) {
    diffs.push(
      `${prefix || "<root>"}: type mismatch (expected ${
        Array.isArray(expected) ? "array" : "object"
      })`
    );
    return diffs;
  }

  if (Array.isArray(expected)) {
    if (expected.length !== actual.length) {
      diffs.push(
        `${prefix || "<root>"}: array length expected ${
          expected.length
        }, found ${actual.length}`
      );
      return diffs;
    }
    for (let i = 0; i < expected.length; i++) {
      diffs.push(...collectDiffs(expected[i], actual[i], `${prefix}[${i}]`));
    }
    return diffs;
  }

  const allKeys = new Set([...Object.keys(expected), ...Object.keys(actual)]);
  for (const key of allKeys) {
    const nextPath = prefix ? `${prefix}.${key}` : key;
    if (!(key in expected)) {
      diffs.push(
        `${nextPath}: unexpected key (value ${JSON.stringify(actual[key])})`
      );
    } else if (!(key in actual)) {
      diffs.push(
        `${nextPath}: missing key (expected ${JSON.stringify(expected[key])})`
      );
    } else {
      diffs.push(...collectDiffs(expected[key], actual[key], nextPath));
    }
  }

  return diffs;
}

export function runSync({
  repoRoot = REPO_ROOT,
  configPath = DEFAULT_CONFIG_PATH,
  checkOnly = false,
} = {}) {
  const config = readJsonFile(configPath);
  const layoutSourceAbs = path.join(repoRoot, config.canonicalLayoutSource);
  const layoutDoc = readJsonFile(layoutSourceAbs);
  const layoutsById = new Map(
    (layoutDoc.layouts || []).map((entry) => [entry.id, entry])
  );

  const errors = [];
  const updatedFiles = [];

  // 1. Scan all canonical docs/*.json theme files for embedded adaptation.layout blocks
  const docsDir = path.join(repoRoot, "docs");
  const docJsonFiles = fs
    .readdirSync(docsDir)
    .filter(
      (f) =>
        f.endsWith(".json") &&
        !f.includes("schema") &&
        f !== "layout-variations.json" &&
        f !== "icon-registry.v1.json" &&
        f !== "skin-contracts.v1.json" &&
        f !== "skin-contracts.v2.json" &&
        f !== "screen-catalog.json" &&
        f !== "android-overlay-allowlist.json" &&
        f !== "navigation-taxonomy.v1.json" &&
        f !== "declutter-contracts.v1.json" &&
        f !== "motion-contracts.v1.json" &&
        f !== "guardrail-contracts.v1.json" &&
        f !== "form-factor-tokens.v1.json" &&
        f !== "wearable-component-states.v1.json" &&
        f !== "wearable-ergonomics.v1.json" &&
        f !== "wear-companion-tokens.v1.json"
    )
    .sort();

  const embeddedLayoutsMap = config.embeddedLayouts || {};
  const standaloneEmbeddedLayouts = new Set(
    config.standaloneEmbeddedLayouts || []
  );

  for (const filename of docJsonFiles) {
    const relPath = `docs/${filename}`;
    const absPath = path.join(repoRoot, relPath);
    const themeData = readJsonFile(absPath);

    if (themeData?.adaptation?.layout) {
      if (
        !(relPath in embeddedLayoutsMap) &&
        !standaloneEmbeddedLayouts.has(relPath)
      ) {
        errors.push(
          `${relPath}: contains embedded adaptation.layout with no canonical layout mapping in scripts/theme-sync-config.json`
        );
      }
    }
  }

  // 2. Sync or verify mapped embedded adaptation.layout blocks
  for (const [relPath, layoutId] of Object.entries(embeddedLayoutsMap)) {
    const layoutDef = layoutsById.get(layoutId);
    if (!layoutDef) {
      errors.push(
        `${relPath}: mapped to unknown layout profile "${layoutId}" (not found in ${config.canonicalLayoutSource})`
      );
      continue;
    }

    const absPath = path.join(repoRoot, relPath);
    if (!fs.existsSync(absPath)) {
      errors.push(`${relPath}: mapped theme file does not exist`);
      continue;
    }

    const currentRaw = fs.readFileSync(absPath, "utf8");
    const themeData = JSON.parse(currentRaw);

    if (!themeData?.adaptation?.layout) {
      errors.push(
        `${relPath}: mapped in embeddedLayouts but missing adaptation.layout block`
      );
      continue;
    }

    const expectedFields = deriveCanonicalLayoutFields(
      layoutDef,
      config.layoutFieldMapping
    );
    const updatedTheme = deepClone(themeData);
    for (const [field, expectedValue] of Object.entries(expectedFields)) {
      updatedTheme.adaptation.layout[field] = expectedValue;
    }

    const fieldDiffs = [];
    for (const [field, expectedValue] of Object.entries(expectedFields)) {
      const actualValue = themeData.adaptation.layout[field];
      if (actualValue !== expectedValue) {
        fieldDiffs.push(
          `adaptation.layout.${field}: expected ${JSON.stringify(
            expectedValue
          )} (from ${
            config.canonicalLayoutSource
          }#${layoutId}), found ${JSON.stringify(actualValue)}`
        );
      }
    }

    if (checkOnly) {
      if (fieldDiffs.length > 0) {
        errors.push(`${relPath}:\n  - ${fieldDiffs.join("\n  - ")}`);
      }
    } else if (fieldDiffs.length > 0) {
      const serialized = serializeJson(updatedTheme);
      if (serialized !== currentRaw) {
        fs.writeFileSync(absPath, serialized, "utf8");
        updatedFiles.push(relPath);
      }
    }
  }

  // 3. Sync or verify community exports in ktheme-pr/themes/community/
  const communityConfig = config.communityExports || {};
  const stripKeys = communityConfig.stripTopLevelKeys || [];
  const declaredTargets = new Set();

  for (const exportSpec of communityConfig.themes || []) {
    const sourceAbs = path.join(repoRoot, exportSpec.source);
    const targetAbs = path.join(repoRoot, exportSpec.target);
    declaredTargets.add(path.resolve(targetAbs));

    if (!fs.existsSync(sourceAbs)) {
      errors.push(
        `${exportSpec.target}: canonical source ${exportSpec.source} does not exist`
      );
      continue;
    }

    const canonicalTheme = readJsonFile(sourceAbs);
    const expectedExport = buildCommunityExport(
      canonicalTheme,
      exportSpec,
      stripKeys
    );
    const expectedSerialized = serializeJson(expectedExport);

    if (checkOnly) {
      if (!fs.existsSync(targetAbs)) {
        errors.push(
          `${exportSpec.target}: missing generated community export file`
        );
        continue;
      }
      const actualRaw = fs.readFileSync(targetAbs, "utf8");
      const actualExport = JSON.parse(actualRaw);
      const diffs = collectDiffs(expectedExport, actualExport);
      if (diffs.length > 0) {
        errors.push(`${exportSpec.target}:\n  - ${diffs.join("\n  - ")}`);
      } else if (actualRaw !== expectedSerialized) {
        errors.push(
          `${exportSpec.target}: formatting drift detected (run \`node scripts/sync-community-themes.mjs\`)`
        );
      }
    } else {
      fs.mkdirSync(path.dirname(targetAbs), { recursive: true });
      const existingRaw = fs.existsSync(targetAbs)
        ? fs.readFileSync(targetAbs, "utf8")
        : null;
      if (existingRaw !== expectedSerialized) {
        fs.writeFileSync(targetAbs, expectedSerialized, "utf8");
        updatedFiles.push(exportSpec.target);
      }
    }
  }

  // Ensure no undeclared stray JSON files exist in ktheme-pr/themes/community/
  const communityDir = path.join(repoRoot, "ktheme-pr/themes/community");
  if (fs.existsSync(communityDir)) {
    for (const filename of fs.readdirSync(communityDir).sort()) {
      if (!filename.endsWith(".json")) continue;
      const absFile = path.resolve(communityDir, filename);
      if (!declaredTargets.has(absFile)) {
        errors.push(
          `ktheme-pr/themes/community/${filename}: undeclared community export not listed in scripts/theme-sync-config.json`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, updatedFiles };
}

function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes("--check");
  const help = args.includes("--help") || args.includes("-h");

  if (help) {
    console.log(`Usage: node scripts/sync-community-themes.mjs [--check]

Synchronizes canonical layout rules from docs/layout-variations.json into
embedded adaptation.layout blocks in docs/*.json and generates the upstream
Ktheme PR community exports in ktheme-pr/themes/community/*.json.

Options:
  --check   Verify parity without modifying files (exits non-zero on drift)
  --help    Show this help message`);
    process.exit(0);
  }

  const result = runSync({ checkOnly });

  if (!result.ok) {
    console.error("[theme-parity] Parity check failed:");
    for (const err of result.errors) {
      console.error(`\n${err}`);
    }
    console.error(
      "\nRun `node scripts/sync-community-themes.mjs` to synchronize themes and layouts."
    );
    process.exit(1);
  }

  if (checkOnly) {
    console.log(
      "[theme-parity] All embedded layout blocks and community theme exports are in parity."
    );
  } else if (result.updatedFiles.length > 0) {
    console.log(
      `[theme-parity] Synchronized ${result.updatedFiles.length} file(s):`
    );
    for (const f of result.updatedFiles) {
      console.log(`  - ${f}`);
    }
  } else {
    console.log("[theme-parity] All files already up to date (no changes).");
  }
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename)
) {
  main();
}
