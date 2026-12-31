#!/usr/bin/env node
/**
 * Deterministic Schema v7 Android Design Token Exporter (Thin Adapter)
 *
 * Delegates canonical source reading, parsing, and validation to
 * `scripts/export-canonical-tokens.mjs`, then adapts the payload for
 * `Kaleaon/Linkpoint-Android` (`androidKey`, `android-canonical-tokens.schema.v7.json`,
 * canonical density & tactile bevel tables, and optional
 * `docs/shared/android-overrides.json` layering).
 *
 * Usage:
 *   node scripts/export-android-tokens.mjs [--out <path>] [--skin-contracts-out <path>] [--skin-contracts-v2-out <path>] [--validate] [--source-commit <sha>]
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
import {
  validateSkinContracts,
  validateSkinContractsV2,
} from "../tools/contracts-validator.mjs";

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

export const CANONICAL_DENSITY_TOKENS = Object.freeze({
  minTouchTarget: 48,
  compactGapClamp: Object.freeze({
    min: 4,
    max: 6,
  }),
  tiers: Object.freeze({
    COMPACT: Object.freeze({
      controlHorizontalPadding: 12,
      controlVerticalPadding: 6,
      textButtonHorizontalPadding: 6,
      menuItemHorizontalPadding: 10,
      menuItemVerticalPadding: 6,
      rowVerticalPadding: 6,
      microSpacing: 2,
      compactSpacing: 4,
      listSpacing: 6,
      screenPadding: 8,
      cardPadding: 8,
      sectionSpacing: 12,
      minTouchTarget: 48,
      hudChipHorizontalPadding: 5,
      hudChipIconGap: 3,
    }),
    STANDARD: Object.freeze({
      controlHorizontalPadding: 18,
      controlVerticalPadding: 10,
      textButtonHorizontalPadding: 8,
      menuItemHorizontalPadding: 14,
      menuItemVerticalPadding: 8,
      rowVerticalPadding: 10,
      microSpacing: 4,
      compactSpacing: 6,
      listSpacing: 10,
      screenPadding: 12,
      cardPadding: 12,
      sectionSpacing: 16,
      minTouchTarget: 48,
      hudChipHorizontalPadding: 6,
      hudChipIconGap: 4,
    }),
    COMFORTABLE: Object.freeze({
      controlHorizontalPadding: 24,
      controlVerticalPadding: 12,
      textButtonHorizontalPadding: 10,
      menuItemHorizontalPadding: 18,
      menuItemVerticalPadding: 12,
      rowVerticalPadding: 14,
      microSpacing: 6,
      compactSpacing: 8,
      listSpacing: 14,
      screenPadding: 16,
      cardPadding: 16,
      sectionSpacing: 20,
      minTouchTarget: 48,
      hudChipHorizontalPadding: 7,
      hudChipIconGap: 5,
    }),
  }),
  layoutOverrides: Object.freeze({
    SWISS_GRID: Object.freeze({
      rowVerticalPadding: 16,
      microSpacing: 4,
      compactSpacing: 8,
      listSpacing: 16,
      screenPadding: 16,
      cardPadding: 16,
      sectionSpacing: 24,
    }),
    FRUTIGER_AERO: Object.freeze({
      microSpacing: 4,
      compactSpacing: 8,
      inheritListSpacingFromGap: true,
      inheritScreenAndCardPaddingFromSpacingUnit: true,
    }),
    BOTTOM_TERMINAL: Object.freeze({
      microSpacing: 3,
      compactSpacing: 6,
      inheritListSpacingFromGap: true,
    }),
  }),
});

export const CANONICAL_TACTILE_BEVEL = Object.freeze({
  disabledAlphaScale: 0.38,
  highContrastAlphaScale: 0,
  normalRimWidth: 1,
  highContrastRimWidthFloor: 2,
  raised: Object.freeze({
    light: Object.freeze({
      topSheen: 0.14,
      bottomSheen: 0.08,
      topArc: 0.42,
      bottomArc: 0.24,
    }),
    dark: Object.freeze({
      topSheen: 0.08,
      bottomSheen: 0.12,
      topArc: 0.22,
      bottomArc: 0.34,
    }),
  }),
  sunken: Object.freeze({
    light: Object.freeze({
      topSheen: 0.14,
      bottomSheen: 0.08,
      topArc: 0.28,
      bottomArc: 0.24,
    }),
    dark: Object.freeze({
      topSheen: 0.22,
      bottomSheen: 0.06,
      topArc: 0.4,
      bottomArc: 0.14,
    }),
  }),
});

/**
 * Compute the canonical SHA-256 content hash for docs/skin-contracts.v*.json,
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
 * Export docs/skin-contracts.v{version}.json stamped with deterministic
 * provenance fields (`sourceCommit`, `contentHash`, `sourceContentHash`).
 */
export function exportAndroidSkinContracts({
  repoRoot = DEFAULT_REPO_ROOT,
  sourceCommit,
  version = 1,
} = {}) {
  const skinContractsPath = path.join(
    repoRoot,
    "docs",
    `skin-contracts.v${version}.json`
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
 * Export the deterministic schema v7 Android canonical-tokens bundle.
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

  // Adapt neutral layout entries to Android schema shape (androidKey, no per-layout desktopAdaptation)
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

  // Adapt neutral palette entries to Android schema shape (androidKey)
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

  let payloadCore = {
    $schema: SCHEMA_ID,
    source: SOURCE_URL,
    schemaVersion: SCHEMA_VERSION,
    desktopAdaptation,
    densityTokens: structuredClone(CANONICAL_DENSITY_TOKENS),
    tactileBevel: structuredClone(CANONICAL_TACTILE_BEVEL),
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
    densityTokens: payloadCore.densityTokens,
    tactileBevel: payloadCore.tactileBevel,
    layoutAliases: payloadCore.layoutAliases,
    paletteAliases: payloadCore.paletteAliases,
    layouts: payloadCore.layouts,
    palettes: payloadCore.palettes,
  };
}

/**
 * Validate an exported schema v7 canonical token bundle against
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
    skinContractsV2OutPath: null,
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
    } else if (arg === "--skin-contracts-v2-out") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error(
          "--skin-contracts-v2-out requires a destination file path"
        );
      }
      options.skinContractsV2OutPath = next;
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
        "  --out <path>                    Write canonical-tokens.json (schema v7) to <path> instead of stdout",
        "  --skin-contracts-out <path>     Write stamped skin-contracts.v1.json to <path>",
        "  --skin-contracts-v2-out <path>  Write stamped skin-contracts.v2.json to <path>",
        "  --validate                      Validate exported bundle(s) against canonical schemas",
        "  --source-commit <sha>           Override git commit SHA in provenance metadata",
        "  -h, --help                      Show this help message",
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
      version: 1,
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
    if (!options.outPath && !options.skinContractsV2OutPath) {
      return;
    }
  }

  if (options.skinContractsV2OutPath) {
    if (options.validate) {
      const skinV2Validation = validateSkinContractsV2(DEFAULT_REPO_ROOT);
      if (!skinV2Validation.valid) {
        console.error(
          `[export-android-tokens] skin-contracts.v2.json validation failed (${skinV2Validation.errors.length} error(s)):`
        );
        for (const err of skinV2Validation.errors) {
          console.error(`  - ${err}`);
        }
        process.exit(1);
      }
    }
    const stampedSkinContractsV2 = exportAndroidSkinContracts({
      repoRoot: DEFAULT_REPO_ROOT,
      sourceCommit: options.sourceCommit ?? undefined,
      version: 2,
    });
    const resolvedSkinV2Out = path.resolve(
      process.cwd(),
      options.skinContractsV2OutPath
    );
    fs.mkdirSync(path.dirname(resolvedSkinV2Out), { recursive: true });
    fs.writeFileSync(
      resolvedSkinV2Out,
      serializeSkinContracts(stampedSkinContractsV2),
      "utf8"
    );
    console.log(
      `[export-android-tokens] Wrote skin-contracts.v${stampedSkinContractsV2.schemaVersion} to ${options.skinContractsV2OutPath} (commit=${stampedSkinContractsV2.sourceCommit}, hash=${stampedSkinContractsV2.contentHash}).`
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
        `[export-android-tokens] Schema v${bundle.schemaVersion} validation failed (${result.errors.length} error(s)):`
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
