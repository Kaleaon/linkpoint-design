#!/usr/bin/env node
/**
 * Two-Way Android Design Token & Contract Synchronization CLI
 *
 * Syncs canonical design artifacts between Kaleaon/linkpoint-design and
 * Kaleaon/Linkpoint-Android:
 *   - canonical-tokens.json  (via docs/shared/android-overrides.json)
 *   - skin-contracts.v1.json (docs/skin-contracts.v1.json)
 *   - icon-registry.v1.json  (docs/icon-registry.v1.json, retaining Design-only icons on promote)
 *
 * Usage:
 *   node scripts/sync-android.mjs promote <ANDROID_REPO>
 *   node scripts/sync-android.mjs pull <ANDROID_REPO>
 *   node scripts/sync-android.mjs check <ANDROID_REPO>
 */

import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  applyOverrides,
  difference,
  validateOverrides,
} from "./android-overrides.mjs";
import {
  SCHEMA_VERSION,
  computeContentHash,
  exportAndroidTokens,
  loadAndroidOverrides,
  resolveSourceCommit,
  serializeAndroidTokenBundle,
  validateAndroidTokenBundle,
} from "./export-android-tokens.mjs";
import { formatJsonDeterministic } from "./sync-community-themes.mjs";
import { validateJsonAgainstSchema } from "../tools/v2-schema-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

const ANDROID_TOKENS_REL = path.join("app", "src", "main", "design-tokens");

function resolvePaths(designRoot, androidRoot) {
  return {
    design: {
      overrides: path.join(
        designRoot,
        "docs",
        "shared",
        "android-overrides.json"
      ),
      skinContracts: path.join(designRoot, "docs", "skin-contracts.v1.json"),
      iconRegistry: path.join(designRoot, "docs", "icon-registry.v1.json"),
    },
    schemas: {
      canonicalTokens: path.join(
        designRoot,
        "schemas",
        "android-canonical-tokens.schema.v6.json"
      ),
      skinContracts: path.join(
        designRoot,
        "docs",
        "skin-contracts-schema.v1.json"
      ),
      iconRegistry: path.join(
        designRoot,
        "docs",
        "icon-registry-schema.v1.json"
      ),
    },
    android: {
      dir: path.join(androidRoot, ANDROID_TOKENS_REL),
      canonicalTokens: path.join(
        androidRoot,
        ANDROID_TOKENS_REL,
        "canonical-tokens.json"
      ),
      skinContracts: path.join(
        androidRoot,
        ANDROID_TOKENS_REL,
        "skin-contracts.v1.json"
      ),
      iconRegistry: path.join(
        androidRoot,
        ANDROID_TOKENS_REL,
        "icon-registry.v1.json"
      ),
    },
  };
}

/**
 * Compute a deterministic sha256: content hash over any JSON-serializable object.
 */
export function computeJsonContentHash(value) {
  const canonicalJson = formatJsonDeterministic(value, 0, 0);
  const digest = crypto
    .createHash("sha256")
    .update(canonicalJson, "utf8")
    .digest("hex");
  return `sha256:${digest}`;
}

/**
 * Extract the canonical payload core from a bundle or contract document
 * (excluding provenance fields `sourceCommit`, `contentHash`, and `sourceContentHash`).
 */
export function stripProvenance(doc) {
  const core = { ...doc };
  delete core.sourceCommit;
  delete core.contentHash;
  delete core.sourceContentHash;
  return core;
}

function withAndroidProvenance(doc, sourceCommit, contentHash) {
  const { $schema, schemaVersion, ...rest } = stripProvenance(doc);
  return {
    $schema,
    schemaVersion,
    sourceCommit,
    contentHash,
    sourceContentHash: contentHash,
    ...rest,
  };
}

/**
 * Validate a JSON document against a JSON Schema using both the built-in JS
 * validator and Python `jsonschema` (Draft202012Validator) when available.
 */
export function validateWithSchema(data, schemaPath, label) {
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const jsErrors = validateJsonAgainstSchema(data, schema);
  if (jsErrors.length > 0) {
    throw new Error(
      `Schema validation failed for ${label} (${
        jsErrors.length
      } error(s)):\n  - ${jsErrors.join("\n  - ")}`
    );
  }

  const pyScript = [
    "import json, sys",
    "try:",
    "    import jsonschema",
    "except ImportError:",
    "    sys.exit(42)",
    "schema = json.load(open(sys.argv[1], encoding='utf-8'))",
    "data = json.loads(sys.stdin.read())",
    "validator_cls = getattr(jsonschema, 'Draft202012Validator', jsonschema.Draft7Validator)",
    "validator = validator_cls(schema)",
    "errs = sorted(validator.iter_errors(data), key=lambda e: list(e.path))",
    "if errs:",
    "    for err in errs:",
    "        loc = '.'.join(str(p) for p in err.path) or '$'",
    "        print(f'{loc}: {err.message}', file=sys.stderr)",
    "    sys.exit(1)",
  ].join("\n");

  const proc = spawnSync("python3", ["-c", pyScript, schemaPath], {
    input: JSON.stringify(data),
    encoding: "utf8",
  });

  if (proc.error) {
    // python3 not available; built-in JS validator already passed.
    return;
  }
  if (proc.status === 42) {
    // Python jsonschema module not installed; built-in JS validator already passed.
    return;
  }
  if (proc.status !== 0) {
    const details = (proc.stderr || proc.stdout || "").trim();
    throw new Error(
      `Python jsonschema validation failed for ${label}:\n${details}`
    );
  }
}

/**
 * Compute minimal structured overrides from a base Design token bundle to an
 * Android token bundle, keying layouts and palettes by `canonicalId`.
 */
export function computeOverridesFromBundles(baseBundle, androidBundle) {
  const overrides = {
    schemaVersion: SCHEMA_VERSION,
    description:
      "Reviewed Android-side design token overrides layered on top of canonical Linkpoint Design exports.",
  };

  for (const topKey of [
    "desktopAdaptation",
    "layoutAliases",
    "paletteAliases",
  ]) {
    const diff = difference(baseBundle[topKey], androidBundle[topKey]);
    if (diff !== undefined) {
      overrides[topKey] = diff;
    }
  }

  const baseLayoutsById = new Map(
    (baseBundle.layouts || []).map((entry) => [entry.canonicalId, entry])
  );
  const layoutOverrides = {};
  for (const androidLayout of androidBundle.layouts || []) {
    const baseLayout = baseLayoutsById.get(androidLayout.canonicalId);
    if (!baseLayout) {
      throw new Error(
        `Android layout "${androidLayout.canonicalId}" does not exist in canonical Design layouts`
      );
    }
    const diff = difference(baseLayout, androidLayout);
    if (diff !== undefined) {
      layoutOverrides[androidLayout.canonicalId] = diff;
    }
  }
  if (Object.keys(layoutOverrides).length > 0) {
    overrides.layouts = layoutOverrides;
  }

  const basePalettesById = new Map(
    (baseBundle.palettes || []).map((entry) => [entry.canonicalId, entry])
  );
  const paletteOverrides = {};
  for (const androidPalette of androidBundle.palettes || []) {
    const basePalette = basePalettesById.get(androidPalette.canonicalId);
    if (!basePalette) {
      throw new Error(
        `Android palette "${androidPalette.canonicalId}" does not exist in canonical Design palettes`
      );
    }
    const diff = difference(basePalette, androidPalette);
    if (diff !== undefined) {
      paletteOverrides[androidPalette.canonicalId] = diff;
    }
  }
  if (Object.keys(paletteOverrides).length > 0) {
    overrides.palettes = paletteOverrides;
  }

  return overrides;
}

/**
 * Merge Android's icon-registry.v1.json into Design's icon-registry.v1.json
 * while retaining any Design-only icons and system drawables.
 */
export function mergeIconRegistry(designRegistry, androidRegistry) {
  const merged = structuredClone(androidRegistry);

  const androidIconKeys = new Set(
    (androidRegistry.icons || []).map((icon) => icon.key)
  );
  const retainedDesignIcons = (designRegistry?.icons || []).filter(
    (icon) => !androidIconKeys.has(icon.key)
  );
  merged.icons = [...(androidRegistry.icons || []), ...retainedDesignIcons];

  const androidDrawableNames = new Set(
    (androidRegistry.androidSystemDrawables || []).map((d) => d.resourceName)
  );
  const retainedDrawables = (
    designRegistry?.androidSystemDrawables || []
  ).filter((d) => !androidDrawableNames.has(d.resourceName));
  merged.androidSystemDrawables = [
    ...(androidRegistry.androidSystemDrawables || []),
    ...retainedDrawables,
  ];

  return {
    merged,
    retainedDesignIconCount: retainedDesignIcons.length,
  };
}

function writeJsonFile(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function assertFileExists(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing ${label}: ${filePath}`);
  }
}

/**
 * Promote reviewed Android token, skin contract, and icon registry changes
 * back into linkpoint-design.
 */
export async function promoteFromAndroid(
  androidRoot,
  designRoot = DEFAULT_REPO_ROOT
) {
  const paths = resolvePaths(designRoot, androidRoot);
  assertFileExists(
    paths.android.canonicalTokens,
    "Android canonical-tokens.json"
  );
  assertFileExists(
    paths.android.skinContracts,
    "Android skin-contracts.v1.json"
  );
  assertFileExists(paths.android.iconRegistry, "Android icon-registry.v1.json");

  // 1. Canonical tokens -> docs/shared/android-overrides.json
  const baseBundle = await exportAndroidTokens({
    repoRoot: designRoot,
    includeAndroidOverrides: false,
  });
  const androidTokens = JSON.parse(
    fs.readFileSync(paths.android.canonicalTokens, "utf8")
  );

  const androidBundleValidation = validateAndroidTokenBundle(
    androidTokens,
    paths.schemas.canonicalTokens
  );
  if (!androidBundleValidation.valid) {
    throw new Error(
      `Android canonical-tokens.json failed schema v6 validation:\n  - ${androidBundleValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  validateWithSchema(
    androidTokens,
    paths.schemas.canonicalTokens,
    "Android canonical-tokens.json"
  );

  const overrides = computeOverridesFromBundles(baseBundle, androidTokens);
  const overrideValidation = validateOverrides(baseBundle, overrides);
  if (!overrideValidation.valid) {
    throw new Error(
      `Computed Android overrides failed validation:\n  - ${overrideValidation.errors.join(
        "\n  - "
      )}`
    );
  }

  const candidateBundle = applyOverrides(baseBundle, overrides);
  const candidateValidation = validateAndroidTokenBundle(
    candidateBundle,
    paths.schemas.canonicalTokens,
    { baseBundle, overrides }
  );
  if (!candidateValidation.valid) {
    throw new Error(
      `Candidate bundle with promoted overrides failed validation:\n  - ${candidateValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  validateWithSchema(
    candidateBundle,
    paths.schemas.canonicalTokens,
    "candidate canonical-tokens.json"
  );

  writeJsonFile(paths.design.overrides, overrides);

  const roundTripBundle = await exportAndroidTokens({
    repoRoot: designRoot,
    includeAndroidOverrides: true,
  });
  const roundTripValidation = validateAndroidTokenBundle(
    roundTripBundle,
    paths.schemas.canonicalTokens,
    { baseBundle, overrides }
  );
  if (!roundTripValidation.valid) {
    throw new Error(
      `Exported bundle with promoted overrides failed schema v6 validation:\n  - ${roundTripValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  validateWithSchema(
    roundTripBundle,
    paths.schemas.canonicalTokens,
    "exported canonical-tokens.json"
  );

  // 2. Skin contracts -> docs/skin-contracts.v1.json
  const androidSkins = stripProvenance(
    JSON.parse(fs.readFileSync(paths.android.skinContracts, "utf8"))
  );
  validateWithSchema(
    androidSkins,
    paths.schemas.skinContracts,
    "Android skin-contracts.v1.json"
  );
  writeJsonFile(paths.design.skinContracts, androidSkins);

  // 3. Icon registry -> docs/icon-registry.v1.json (retaining Design-only icons)
  const androidIcons = stripProvenance(
    JSON.parse(fs.readFileSync(paths.android.iconRegistry, "utf8"))
  );
  const existingDesignIcons = fs.existsSync(paths.design.iconRegistry)
    ? stripProvenance(
        JSON.parse(fs.readFileSync(paths.design.iconRegistry, "utf8"))
      )
    : null;
  const { merged: mergedIcons, retainedDesignIconCount } = mergeIconRegistry(
    existingDesignIcons,
    androidIcons
  );
  validateWithSchema(
    mergedIcons,
    paths.schemas.iconRegistry,
    "merged icon-registry.v1.json"
  );
  writeJsonFile(paths.design.iconRegistry, mergedIcons);

  return {
    tokensHash: roundTripBundle.contentHash,
    skinsHash: computeJsonContentHash(androidSkins),
    iconsHash: computeJsonContentHash(mergedIcons),
    overriddenPaletteCount: Object.keys(overrides.palettes || {}).length,
    overriddenLayoutCount: Object.keys(overrides.layouts || {}).length,
    iconCount: mergedIcons.icons.length,
    retainedDesignIconCount,
  };
}

/**
 * Pull canonical tokens (with promoted Android overrides), skin contracts,
 * and icon registry from linkpoint-design into Linkpoint-Android.
 */
export async function pullToAndroid(
  androidRoot,
  designRoot = DEFAULT_REPO_ROOT
) {
  const paths = resolvePaths(designRoot, androidRoot);
  assertFileExists(paths.design.skinContracts, "Design skin-contracts.v1.json");
  assertFileExists(paths.design.iconRegistry, "Design icon-registry.v1.json");

  // 1. Export canonical tokens with overrides
  const overrides = loadAndroidOverrides(designRoot);
  const baseBundle = overrides
    ? await exportAndroidTokens({
        repoRoot: designRoot,
        includeAndroidOverrides: false,
      })
    : null;
  const exportedTokens = await exportAndroidTokens({
    repoRoot: designRoot,
    includeAndroidOverrides: true,
  });
  const tokenValidation = validateAndroidTokenBundle(
    exportedTokens,
    paths.schemas.canonicalTokens,
    { baseBundle, overrides }
  );
  if (!tokenValidation.valid) {
    throw new Error(
      `Exported canonical-tokens.json failed schema v6 validation:\n  - ${tokenValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  validateWithSchema(
    exportedTokens,
    paths.schemas.canonicalTokens,
    "exported canonical-tokens.json"
  );

  // 2. Validate skin contracts & icon registry
  const designSkins = JSON.parse(
    fs.readFileSync(paths.design.skinContracts, "utf8")
  );
  validateWithSchema(
    designSkins,
    paths.schemas.skinContracts,
    "Design skin-contracts.v1.json"
  );

  const designIcons = JSON.parse(
    fs.readFileSync(paths.design.iconRegistry, "utf8")
  );
  validateWithSchema(
    designIcons,
    paths.schemas.iconRegistry,
    "Design icon-registry.v1.json"
  );

  // 3. Write all three to Android repo (with Android provenance metadata)
  const sourceCommit = resolveSourceCommit(designRoot);
  const skinsHash = computeJsonContentHash(designSkins);
  const iconsHash = computeJsonContentHash(designIcons);

  fs.mkdirSync(paths.android.dir, { recursive: true });
  fs.writeFileSync(
    paths.android.canonicalTokens,
    serializeAndroidTokenBundle(exportedTokens),
    "utf8"
  );
  writeJsonFile(
    paths.android.skinContracts,
    withAndroidProvenance(designSkins, sourceCommit, skinsHash)
  );
  writeJsonFile(
    paths.android.iconRegistry,
    withAndroidProvenance(designIcons, sourceCommit, iconsHash)
  );

  return {
    tokensHash: exportedTokens.contentHash,
    skinsHash,
    iconsHash,
    iconCount: designIcons.icons.length,
  };
}

/**
 * Check whether linkpoint-design and Linkpoint-Android are in sync across
 * canonical-tokens.json, skin-contracts.v1.json, and icon-registry.v1.json.
 */
export async function checkAgainstAndroid(
  androidRoot,
  designRoot = DEFAULT_REPO_ROOT
) {
  const paths = resolvePaths(designRoot, androidRoot);
  assertFileExists(
    paths.android.canonicalTokens,
    "Android canonical-tokens.json"
  );
  assertFileExists(
    paths.android.skinContracts,
    "Android skin-contracts.v1.json"
  );
  assertFileExists(paths.android.iconRegistry, "Android icon-registry.v1.json");
  assertFileExists(paths.design.skinContracts, "Design skin-contracts.v1.json");
  assertFileExists(paths.design.iconRegistry, "Design icon-registry.v1.json");

  const overrides = loadAndroidOverrides(designRoot);
  const baseBundle = overrides
    ? await exportAndroidTokens({
        repoRoot: designRoot,
        includeAndroidOverrides: false,
      })
    : null;
  const expectedTokens = await exportAndroidTokens({
    repoRoot: designRoot,
    includeAndroidOverrides: true,
  });
  const androidTokens = JSON.parse(
    fs.readFileSync(paths.android.canonicalTokens, "utf8")
  );

  const expectedTokenValidation = validateAndroidTokenBundle(
    expectedTokens,
    paths.schemas.canonicalTokens,
    { baseBundle, overrides }
  );
  if (!expectedTokenValidation.valid) {
    throw new Error(
      `Design exported canonical-tokens.json failed schema v6 validation:\n  - ${expectedTokenValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  const androidTokenValidation = validateAndroidTokenBundle(
    androidTokens,
    paths.schemas.canonicalTokens
  );
  if (!androidTokenValidation.valid) {
    throw new Error(
      `Android canonical-tokens.json failed schema v6 validation:\n  - ${androidTokenValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  validateWithSchema(
    expectedTokens,
    paths.schemas.canonicalTokens,
    "Design exported canonical-tokens.json"
  );
  validateWithSchema(
    androidTokens,
    paths.schemas.canonicalTokens,
    "Android canonical-tokens.json"
  );

  const designSkins = stripProvenance(
    JSON.parse(fs.readFileSync(paths.design.skinContracts, "utf8"))
  );
  const androidSkins = stripProvenance(
    JSON.parse(fs.readFileSync(paths.android.skinContracts, "utf8"))
  );
  validateWithSchema(
    designSkins,
    paths.schemas.skinContracts,
    "Design skin-contracts.v1.json"
  );
  validateWithSchema(
    androidSkins,
    paths.schemas.skinContracts,
    "Android skin-contracts.v1.json"
  );

  const designIcons = stripProvenance(
    JSON.parse(fs.readFileSync(paths.design.iconRegistry, "utf8"))
  );
  const androidIcons = stripProvenance(
    JSON.parse(fs.readFileSync(paths.android.iconRegistry, "utf8"))
  );
  validateWithSchema(
    designIcons,
    paths.schemas.iconRegistry,
    "Design icon-registry.v1.json"
  );
  validateWithSchema(
    androidIcons,
    paths.schemas.iconRegistry,
    "Android icon-registry.v1.json"
  );

  const expectedTokensHash = expectedTokens.contentHash;
  const androidTokensHash = computeContentHash(stripProvenance(androidTokens));
  const designSkinsHash = computeJsonContentHash(designSkins);
  const androidSkinsHash = computeJsonContentHash(androidSkins);
  const designIconsHash = computeJsonContentHash(designIcons);
  const androidIconsHash = computeJsonContentHash(androidIcons);

  const diffs = [];
  if (expectedTokensHash !== androidTokensHash) {
    diffs.push(
      `canonical-tokens.json drift: design=${expectedTokensHash} android=${androidTokensHash}`
    );
  }
  if (designSkinsHash !== androidSkinsHash) {
    diffs.push(
      `skin-contracts.v1.json drift: design=${designSkinsHash} android=${androidSkinsHash}`
    );
  }
  if (designIconsHash !== androidIconsHash) {
    diffs.push(
      `icon-registry.v1.json drift: design=${designIconsHash} android=${androidIconsHash}`
    );
  }

  return {
    inSync: diffs.length === 0,
    diffs,
    hashes: {
      canonicalTokens: {
        design: expectedTokensHash,
        android: androidTokensHash,
      },
      skinContracts: { design: designSkinsHash, android: androidSkinsHash },
      iconRegistry: { design: designIconsHash, android: androidIconsHash },
    },
  };
}

function usage() {
  return [
    "Usage: node scripts/sync-android.mjs <promote|pull|check> <ANDROID_REPO>",
    "",
    "Commands:",
    "  promote <ANDROID_REPO>  Capture reviewed Android overrides into docs/shared/android-overrides.json",
    "                          and sync skin-contracts.v1.json & icon-registry.v1.json (retaining Design-only icons).",
    "  pull <ANDROID_REPO>     Export canonical-tokens.json (with overrides), skin-contracts.v1.json,",
    "                          and icon-registry.v1.json into <ANDROID_REPO>.",
    "  check <ANDROID_REPO>    Verify schema validity and content-hash parity across all three files.",
  ].join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    console.log(usage());
    return;
  }

  const [command, androidRepoArg] = args;
  if (!["promote", "pull", "check"].includes(command) || !androidRepoArg) {
    console.error(usage());
    process.exit(1);
  }

  const androidRoot = path.resolve(process.cwd(), androidRepoArg);
  if (!fs.existsSync(androidRoot)) {
    throw new Error(`Android repository path does not exist: ${androidRoot}`);
  }

  if (command === "promote") {
    const res = await promoteFromAndroid(androidRoot, DEFAULT_REPO_ROOT);
    console.log(
      `[sync-android] promote complete: ${res.overriddenPaletteCount} palette override(s), ${res.overriddenLayoutCount} layout override(s), ${res.iconCount} icon(s) (${res.retainedDesignIconCount} Design-only retained).`
    );
    console.log(`  canonical-tokens: ${res.tokensHash}`);
    console.log(`  skin-contracts:   ${res.skinsHash}`);
    console.log(`  icon-registry:    ${res.iconsHash}`);
  } else if (command === "pull") {
    const res = await pullToAndroid(androidRoot, DEFAULT_REPO_ROOT);
    console.log(
      `[sync-android] pull complete: wrote canonical-tokens.json, skin-contracts.v1.json, and icon-registry.v1.json (${res.iconCount} icons) to ${androidRepoArg}.`
    );
    console.log(`  canonical-tokens: ${res.tokensHash}`);
    console.log(`  skin-contracts:   ${res.skinsHash}`);
    console.log(`  icon-registry:    ${res.iconsHash}`);
  } else if (command === "check") {
    const res = await checkAgainstAndroid(androidRoot, DEFAULT_REPO_ROOT);
    if (!res.inSync) {
      console.error("[sync-android] DRIFT DETECTED:");
      for (const diff of res.diffs) {
        console.error(`  - ${diff}`);
      }
      process.exit(1);
    }
    console.log("[sync-android] OK: Design and Android artifacts are in sync.");
    console.log(`  canonical-tokens: ${res.hashes.canonicalTokens.design}`);
    console.log(`  skin-contracts:   ${res.hashes.skinContracts.design}`);
    console.log(`  icon-registry:    ${res.hashes.iconRegistry.design}`);
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main().catch((err) => {
    console.error(`[sync-android] Error: ${err.message}`);
    process.exit(1);
  });
}
