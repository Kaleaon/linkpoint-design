#!/usr/bin/env node
/**
 * Deterministic Schema v7 Android Design Token Exporter (Thin Adapter)
 *
 * Delegates canonical source reading, parsing, and validation to
 * `scripts/export-canonical-tokens.mjs`, then adapts the payload for
 * `Kaleaon/Linkpoint-Android` (`androidKey`, `motionContracts`,
 * `android-canonical-tokens.schema.v7.json`, and optional
 * `docs/shared/android-overrides.json` layering).
 *
 * Usage:
 *   node scripts/export-android-tokens.mjs [--out <path>] [--skin-contracts-out <path>] [--validate] [--source-commit <sha>]
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { applyOverrides } from "./android-overrides.mjs";
import {
  COLOR_SCHEME_OVERRIDE_KEYS,
  DEFAULT_REPO_ROOT,
  MEASURE_CH_TO_DP,
  PALETTE_COLOR_KEYS,
  SOURCE_URL,
  SURFACE_TOKEN_KEYS,
  VALID_FONT_TOKENS,
  VALID_NAV_CHROMES,
  VALID_SHADOW_POLICIES,
  canonicalizeJsonForContentHash,
  computeContentHash,
  convertDesktopAdaptation,
  parseCornerRadiiDp,
  parseCssShadow,
  parseMeasureToDp,
  parsePxToDp,
  readCanonicalTokenSources,
  resolveSourceCommit,
  serializeCanonicalTokenBundle,
  toEnumToken,
} from "./export-canonical-tokens.mjs";
import { validateJsonAgainstSchema } from "../tools/v2-schema-validator.mjs";
import { validateSkinContracts } from "../tools/contracts-validator.mjs";

const __filename = fileURLToPath(import.meta.url);

export {
  COLOR_SCHEME_OVERRIDE_KEYS,
  MEASURE_CH_TO_DP,
  PALETTE_COLOR_KEYS,
  SOURCE_URL,
  SURFACE_TOKEN_KEYS,
  VALID_FONT_TOKENS,
  VALID_NAV_CHROMES,
  VALID_SHADOW_POLICIES,
  canonicalizeJsonForContentHash,
  computeContentHash,
  convertDesktopAdaptation,
  parseCornerRadiiDp,
  parseCssShadow,
  parseMeasureToDp,
  parsePxToDp,
  resolveSourceCommit,
  toEnumToken,
};

export const SCHEMA_VERSION = 7;
export const SCHEMA_ID =
  "https://kaleaon.github.io/linkpoint-design/schemas/android-canonical-tokens.schema.v7.json";

/**
 * Compute the canonical SHA-256 content hash for docs/skin-contracts.v1.json,
 * stripping provenance fields (`sourceCommit`, `contentHash`,
 * `sourceContentHash`) so the digest matches Android's
 * `SkinContractsVerifier.computeContentHash` verbatim.
 */
export function computeSkinContractsHash(parsed) {
  const payload = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (
      key === "sourceCommit" ||
      key === "contentHash" ||
      key === "sourceContentHash"
    ) {
      continue;
    }
    payload[key] = value;
  }
  const canonicalJson = canonicalizeJsonForContentHash(payload);
  const digest = crypto
    .createHash("sha256")
    .update(canonicalJson, "utf8")
    .digest("hex");
  return `sha256:${digest}`;
}

/**
 * Export docs/skin-contracts.v1.json stamped with deterministic Android
 * provenance fields (`sourceCommit`, `contentHash`, `sourceContentHash`).
 */
export function exportAndroidSkinContracts({
  repoRoot = DEFAULT_REPO_ROOT,
  sourceCommit,
} = {}) {
  const skinContractsPath = path.join(
    repoRoot,
    "docs",
    "skin-contracts.v1.json"
  );
  const raw = JSON.parse(fs.readFileSync(skinContractsPath, "utf8"));
  const resolvedCommit =
    typeof sourceCommit === "string" && sourceCommit.trim() !== ""
      ? sourceCommit.trim()
      : resolveSourceCommit(repoRoot);
  const hash = computeSkinContractsHash(raw);
  const { $schema, schemaVersion, ...rest } = raw;
  delete rest.sourceCommit;
  delete rest.contentHash;
  delete rest.sourceContentHash;
  return {
    $schema,
    schemaVersion,
    sourceCommit: resolvedCommit,
    contentHash: hash,
    sourceContentHash: hash,
    ...rest,
  };
}

export function serializeSkinContracts(contracts) {
  return `${JSON.stringify(contracts, null, 2)}\n`;
}

/**
 * Export the deterministic schema v6 Android canonical-tokens bundle.
 */
export async function exportAndroidTokens({
  repoRoot = DEFAULT_REPO_ROOT,
  sourceCommit,
  includeAndroidOverrides = true,
} = {}) {
  const docsDir = path.join(repoRoot, "docs");
  const {
    desktopAdaptation,
    layoutAliases,
    paletteAliases,
    layouts: neutralLayouts,
    palettes: neutralPalettes,
  } = await readCanonicalTokenSources({ repoRoot });

  // Adapt neutral layout entries to Android schema v6 shape (androidKey, no per-layout desktopAdaptation)
  const layouts = neutralLayouts.map((entry) => {
    const { key, desktopAdaptation: _layoutDesktopAdaptation, ...rest } = entry;
    void _layoutDesktopAdaptation;
    return {
      canonicalId: rest.canonicalId,
      androidKey: key,
      constName: rest.constName,
      name: rest.name,
      canonicalName: rest.canonicalName,
      subtitle: rest.subtitle,
      navChrome: rest.navChrome,
      cornerSmallDp: rest.cornerSmallDp,
      cornerMediumDp: rest.cornerMediumDp,
      cornerLargeDp: rest.cornerLargeDp,
      navIndicatorRadiusDp: rest.navIndicatorRadiusDp,
      borderWidthDp: rest.borderWidthDp,
      useVoidBackground: rest.useVoidBackground,
      uppercaseHeaders: rest.uppercaseHeaders,
      displayFontFamily: rest.displayFontFamily,
      bodyFontFamily: rest.bodyFontFamily,
      displayFontToken: rest.displayFontToken,
      bodyFontToken: rest.bodyFontToken,
      spacingUnitDp: rest.spacingUnitDp,
      headerLetterSpacing: rest.headerLetterSpacing,
      look: rest.look,
      cornerProfile: rest.cornerProfile,
      densityProfile: rest.densityProfile,
      motionProfile: rest.motionProfile,
      shadowPolicy: rest.shadowPolicy,
    };
  });

  // Adapt neutral palette entries to Android schema v6 shape (androidKey)
  const palettes = neutralPalettes.map((entry) => {
    const { key, ...rest } = entry;
    const adapted = {
      canonicalId: rest.canonicalId,
      androidKey: key,
      name: rest.name,
      light: rest.light,
      note: rest.note,
      family: rest.family,
      colors: rest.colors,
      surfaceTokens: rest.surfaceTokens,
      effects: rest.effects,
      desktopAdaptation: rest.desktopAdaptation,
    };
    if (rest.colorScheme) {
      adapted.colorScheme = rest.colorScheme;
    }
    return adapted;
  });

  const resolvedCommit =
    typeof sourceCommit === "string" && sourceCommit.trim() !== ""
      ? sourceCommit.trim()
      : resolveSourceCommit(repoRoot);

  const motionContractsPath = path.join(docsDir, "motion-contracts.v1.json");
  if (!fs.existsSync(motionContractsPath)) {
    throw new Error(
      `Missing canonical motion contracts file: ${motionContractsPath}`
    );
  }
  const motionContracts = JSON.parse(
    fs.readFileSync(motionContractsPath, "utf8")
  );
  let payloadCore = {
    $schema: SCHEMA_ID,
    source: SOURCE_URL,
    schemaVersion: SCHEMA_VERSION,
    desktopAdaptation,
    motionContracts,
    layoutAliases,
    paletteAliases,
    layouts,
    palettes,
  };

  if (includeAndroidOverrides) {
    const overridesPath = path.join(
      docsDir,
      "shared",
      "android-overrides.json"
    );
    if (fs.existsSync(overridesPath)) {
      const overrides = JSON.parse(fs.readFileSync(overridesPath, "utf8"));
      payloadCore = applyOverrides(payloadCore, overrides);
    }
  }

  const contentHash = computeContentHash(payloadCore);

  return {
    $schema: payloadCore.$schema,
    source: payloadCore.source,
    schemaVersion: payloadCore.schemaVersion,
    sourceCommit: resolvedCommit,
    contentHash,
    desktopAdaptation: payloadCore.desktopAdaptation,
    motionContracts: payloadCore.motionContracts,
    layoutAliases: payloadCore.layoutAliases,
    paletteAliases: payloadCore.paletteAliases,
    layouts: payloadCore.layouts,
    palettes: payloadCore.palettes,
  };
}

/**
 * Validate an exported schema v7 Android token bundle against
 * schemas/android-canonical-tokens.schema.v7.json.
 */
export function validateAndroidTokenBundle(
  bundle,
  schemaPath = path.join(
    DEFAULT_REPO_ROOT,
    "schemas",
    "android-canonical-tokens.schema.v7.json"
  )
) {
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const errors = validateJsonAgainstSchema(bundle, schema);
  return {
    valid: errors.length === 0,
    errors,
  };
}

export function serializeAndroidTokenBundle(bundle) {
  return serializeCanonicalTokenBundle(bundle);
}

function parseCliArgs(argv) {
  const options = {
    outPath: null,
    skinContractsOutPath: null,
    validate: false,
    sourceCommit: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--validate") {
      options.validate = true;
    } else if (arg === "--out") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error("--out requires a destination file path");
      }
      options.outPath = next;
      i += 1;
    } else if (arg === "--skin-contracts-out") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error(
          "--skin-contracts-out requires a destination file path"
        );
      }
      options.skinContractsOutPath = next;
      i += 1;
    } else if (arg === "--source-commit") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error("--source-commit requires a commit SHA");
      }
      options.sourceCommit = next;
      i += 1;
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return options;
}

async function main() {
  const options = parseCliArgs(process.argv.slice(2));
  if (options.help) {
    console.log(
      [
        "Usage: node scripts/export-android-tokens.mjs [options]",
        "",
        "Options:",
        "  --out <path>                 Write canonical-tokens.json to <path> instead of stdout",
        "  --skin-contracts-out <path>  Write stamped skin-contracts.v1.json to <path>",
        "  --validate                   Validate exported bundle(s) against canonical schemas",
        "  --source-commit <sha>        Override git commit SHA in provenance metadata",
        "  -h, --help                   Show this help message",
      ].join("\n")
    );
    return;
  }

  if (options.skinContractsOutPath) {
    if (options.validate) {
      const skinValidation = validateSkinContracts(DEFAULT_REPO_ROOT);
      if (!skinValidation.valid) {
        console.error(
          `[export-android-tokens] skin-contracts.v1.json validation failed (${skinValidation.errors.length} error(s)):`
        );
        for (const err of skinValidation.errors) {
          console.error(`  - ${err}`);
        }
        process.exit(1);
      }
    }
    const stampedSkinContracts = exportAndroidSkinContracts({
      repoRoot: DEFAULT_REPO_ROOT,
      sourceCommit: options.sourceCommit ?? undefined,
    });
    const resolvedSkinOut = path.resolve(
      process.cwd(),
      options.skinContractsOutPath
    );
    fs.mkdirSync(path.dirname(resolvedSkinOut), { recursive: true });
    fs.writeFileSync(
      resolvedSkinOut,
      serializeSkinContracts(stampedSkinContracts),
      "utf8"
    );
    console.log(
      `[export-android-tokens] Wrote skin-contracts.v${stampedSkinContracts.schemaVersion} to ${options.skinContractsOutPath} (commit=${stampedSkinContracts.sourceCommit}, hash=${stampedSkinContracts.contentHash}).`
    );
    if (!options.outPath) {
      return;
    }
  }

  const bundle = await exportAndroidTokens({
    repoRoot: DEFAULT_REPO_ROOT,
    sourceCommit: options.sourceCommit ?? undefined,
  });

  if (options.validate) {
    const result = validateAndroidTokenBundle(bundle);
    if (!result.valid) {
      console.error(
        `[export-android-tokens] Schema v7 validation failed (${result.errors.length} error(s)):`
      );
      for (const err of result.errors) {
        console.error(`  - ${err}`);
      }
      process.exit(1);
    }
  }

  const serialized = serializeAndroidTokenBundle(bundle);

  if (options.outPath) {
    const resolvedOut = path.resolve(process.cwd(), options.outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, serialized, "utf8");
    console.log(
      `[export-android-tokens] Wrote schema v${
        bundle.schemaVersion
      } bundle to ${options.outPath} (${bundle.palettes.length} palettes × ${
        PALETTE_COLOR_KEYS.length + SURFACE_TOKEN_KEYS.length
      } colors, ${bundle.layouts.length} layouts, hash=${bundle.contentHash}).`
    );
  } else if (!options.validate) {
    process.stdout.write(serialized);
  } else {
    console.log(
      `[export-android-tokens] OK: Schema v${
        bundle.schemaVersion
      } bundle valid (${bundle.palettes.length} palettes × ${
        PALETTE_COLOR_KEYS.length + SURFACE_TOKEN_KEYS.length
      } colors, ${bundle.layouts.length} layouts, hash=${bundle.contentHash}).`
    );
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main().catch((err) => {
    console.error(`[export-android-tokens] Error: ${err.message}`);
    process.exit(1);
  });
}
