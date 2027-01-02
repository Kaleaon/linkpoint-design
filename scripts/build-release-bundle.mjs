#!/usr/bin/env node
/**
 * Deterministic Release Bundle & Manifest Builder for Kaleaon/linkpoint-design.
 *
 * Builds validated, deterministic JSON bundles for GitHub Releases:
 *   - canonical-tokens.json       (schema v7, with promoted Android overrides)
 *   - icon-registry.v1.json       (schema v1, stamped with provenance)
 *   - skin-contracts.v1.json      (schema v1, stamped with provenance)
 *   - skin-contracts.v2.json      (schema v2, stamped with provenance)
 *   - navigation-taxonomy.v1.json         (schema v1, stamped with provenance)
 *   - screen-catalog.json                 (schema v1, stamped with provenance)
 *   - android-overlay-allowlist.json      (schema v1, stamped with provenance)
 *   - declutter-contracts.v1.json         (schema v1, stamped with provenance)
 *   - form-factor-tokens.v1.json          (schema v1, stamped with provenance)
 *   - guardrail-contracts.v1.json         (schema v1, stamped with provenance)
 *   - wear-companion-tokens.v1.json       (schema v1, stamped with provenance)
 *   - wearable-component-states.v1.json   (schema v1, stamped with provenance)
 *   - wearable-ergonomics.v1.json         (schema v1, stamped with provenance)
 *   - manifest.json                       (release tag, sourceCommit, schema versions, SHA-256 checksums)
 *   - SHA256SUMS.txt                      (standard sha256sum file covering all 14 JSON release files)
 *
 * Usage:
 *   node scripts/build-release-bundle.mjs --tag v1.0.0 [--out dist/release] [--source-commit <sha>] [--timestamp <iso>] [--verify]
 *   node scripts/build-release-bundle.mjs --verify-only --out dist/release
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  computeSkinContractsHash,
  exportAndroidSkinContracts,
  exportAndroidTokens,
  resolveSourceCommit,
  serializeAndroidTokenBundle,
  serializeSkinContracts,
  validateAndroidTokenBundle,
} from "./export-android-tokens.mjs";
import {
  validateDeclutterContracts,
  validateFormFactorTokens,
  validateGuardrailContracts,
  validateIconRegistry,
  validateSkinContracts,
  validateSkinContractsV2,
  validateWearableComponentStates,
  validateWearableErgonomics,
} from "../tools/contracts-validator.mjs";
import { validateWearCompanionTokens } from "../tools/wear-companion-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

export const MANIFEST_SCHEMA_VERSION = 1;
export const SOURCE_REPOSITORY = "Kaleaon/linkpoint-design";
export const CHECKSUMS_FILENAME = "SHA256SUMS.txt";
export const SEMVER_TAG_RE =
  /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export const REQUIRED_BUNDLE_FILES = Object.freeze([
  "canonical-tokens.json",
  "icon-registry.v1.json",
  "skin-contracts.v1.json",
  "skin-contracts.v2.json",
  "navigation-taxonomy.v1.json",
  "screen-catalog.json",
  "android-overlay-allowlist.json",
  "declutter-contracts.v1.json",
  "form-factor-tokens.v1.json",
  "guardrail-contracts.v1.json",
  "wear-companion-tokens.v1.json",
  "wearable-component-states.v1.json",
  "wearable-ergonomics.v1.json",
]);

export const REQUIRED_CHECKSUM_FILES = Object.freeze(
  [...REQUIRED_BUNDLE_FILES, "manifest.json"].sort()
);

const SHA256SUM_LINE_RE = /^([0-9a-f]{64}) {2}(.+)$/;

export function sha256Hex(bufferOrString) {
  return crypto.createHash("sha256").update(bufferOrString).digest("hex");
}

export function buildSha256Sums(outDir, filenames = REQUIRED_CHECKSUM_FILES) {
  const sortedFiles = [...filenames].sort();
  const lines = sortedFiles.map((filename) => {
    const buf = fs.readFileSync(path.join(outDir, filename));
    return `${sha256Hex(buf)}  ${filename}`;
  });
  return `${lines.join("\n")}\n`;
}

export function validateReleaseTag(tag) {
  if (typeof tag !== "string" || !SEMVER_TAG_RE.test(tag.trim())) {
    throw new Error(
      `Invalid semantic release tag "${tag}". Expected vMAJOR.MINOR.PATCH (for example, v1.0.0).`
    );
  }
  return tag.trim();
}

function stampContractDocument(rawDoc, sourceCommit) {
  const hash = computeSkinContractsHash(rawDoc);
  const { $schema, schemaVersion, ...rest } = rawDoc;
  delete rest.sourceCommit;
  delete rest.contentHash;
  delete rest.sourceContentHash;

  const stamped = {};
  if ($schema !== undefined) {
    stamped.$schema = $schema;
  }
  if (schemaVersion !== undefined) {
    stamped.schemaVersion = schemaVersion;
  }
  stamped.sourceCommit = sourceCommit;
  stamped.contentHash = hash;
  stamped.sourceContentHash = hash;
  Object.assign(stamped, rest);
  return stamped;
}

function writeDeterministicBundle(outDir, filename, serializedText, parsedDoc) {
  const targetPath = path.join(outDir, filename);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const buf = Buffer.from(serializedText, "utf8");
  fs.writeFileSync(targetPath, buf);
  return {
    file: filename,
    schemaVersion: parsedDoc.schemaVersion ?? 1,
    contentHash: parsedDoc.contentHash ?? `sha256:${sha256Hex(buf)}`,
    sha256: sha256Hex(buf),
    bytes: buf.length,
  };
}

/**
 * Build all 13 deterministic release bundles and manifest.json in `outDir`.
 */
export async function buildReleaseBundle({
  repoRoot = DEFAULT_REPO_ROOT,
  outDir = path.join(DEFAULT_REPO_ROOT, "dist", "release"),
  releaseTag,
  sourceCommit,
  timestamp,
} = {}) {
  const tag = validateReleaseTag(releaseTag);
  const resolvedCommit =
    typeof sourceCommit === "string" && sourceCommit.trim() !== ""
      ? sourceCommit.trim()
      : resolveSourceCommit(repoRoot);

  // 1. Validate contracts before writing any artifacts.
  const skinValidation = validateSkinContracts(repoRoot);
  if (!skinValidation.valid) {
    throw new Error(
      `skin-contracts.v1.json validation failed:\n  - ${skinValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  const skinV2Validation = validateSkinContractsV2(repoRoot);
  if (!skinV2Validation.valid) {
    throw new Error(
      `skin-contracts.v2.json validation failed:\n  - ${skinV2Validation.errors.join(
        "\n  - "
      )}`
    );
  }
  const iconValidation = validateIconRegistry(repoRoot);
  if (!iconValidation.valid) {
    throw new Error(
      `icon-registry.v1.json validation failed:\n  - ${iconValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  const declutterValidation = validateDeclutterContracts(repoRoot);
  if (!declutterValidation.valid) {
    throw new Error(
      `declutter-contracts.v1.json validation failed:\n  - ${declutterValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  const formFactorValidation = validateFormFactorTokens(repoRoot);
  if (!formFactorValidation.valid) {
    throw new Error(
      `form-factor-tokens.v1.json validation failed:\n  - ${formFactorValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  const guardrailValidation = validateGuardrailContracts(repoRoot);
  if (!guardrailValidation.valid) {
    throw new Error(
      `guardrail-contracts.v1.json validation failed:\n  - ${guardrailValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  const wearCompanionValidation = validateWearCompanionTokens(repoRoot);
  if (!wearCompanionValidation.valid) {
    throw new Error(
      `wear-companion-tokens.v1.json validation failed:\n  - ${wearCompanionValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  const wearableComponentStatesValidation =
    validateWearableComponentStates(repoRoot);
  if (!wearableComponentStatesValidation.valid) {
    throw new Error(
      `wearable-component-states.v1.json validation failed:\n  - ${wearableComponentStatesValidation.errors.join(
        "\n  - "
      )}`
    );
  }
  const wearableErgonomicsValidation = validateWearableErgonomics(repoRoot);
  if (!wearableErgonomicsValidation.valid) {
    throw new Error(
      `wearable-ergonomics.v1.json validation failed:\n  - ${wearableErgonomicsValidation.errors.join(
        "\n  - "
      )}`
    );
  }

  // 2. Export canonical-tokens.json (schema v7, with promoted Android overrides).
  const canonicalTokens = await exportAndroidTokens({
    repoRoot,
    sourceCommit: resolvedCommit,
    includeAndroidOverrides: true,
  });
  const tokenValidation = validateAndroidTokenBundle(
    canonicalTokens,
    path.join(repoRoot, "schemas", "android-canonical-tokens.schema.v7.json")
  );
  if (!tokenValidation.valid) {
    throw new Error(
      `canonical-tokens.json validation failed:\n  - ${tokenValidation.errors.join(
        "\n  - "
      )}`
    );
  }

  // 3. Prepare stamped skin-contracts.v1.json and skin-contracts.v2.json.
  const skinContracts = exportAndroidSkinContracts({
    repoRoot,
    sourceCommit: resolvedCommit,
    version: 1,
  });
  const skinContractsV2 = exportAndroidSkinContracts({
    repoRoot,
    sourceCommit: resolvedCommit,
    version: 2,
  });

  // 4. Prepare stamped icon-registry.v1.json, navigation-taxonomy.v1.json,
  //    screen-catalog.json, android-overlay-allowlist.json, and declutter-contracts.v1.json.
  const iconRegistryRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "icon-registry.v1.json"),
      "utf8"
    )
  );
  const iconRegistry = stampContractDocument(iconRegistryRaw, resolvedCommit);

  const navTaxonomyRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "navigation-taxonomy.v1.json"),
      "utf8"
    )
  );
  const navTaxonomy = stampContractDocument(navTaxonomyRaw, resolvedCommit);

  const screenCatalogRaw = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "docs", "screen-catalog.json"), "utf8")
  );
  const screenCatalog = stampContractDocument(screenCatalogRaw, resolvedCommit);

  const androidOverlayAllowlistRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "android-overlay-allowlist.json"),
      "utf8"
    )
  );
  const androidOverlayAllowlist = stampContractDocument(
    androidOverlayAllowlistRaw,
    resolvedCommit
  );

  const declutterContractsRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "declutter-contracts.v1.json"),
      "utf8"
    )
  );
  const declutterContracts = stampContractDocument(
    declutterContractsRaw,
    resolvedCommit
  );

  const formFactorTokensRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "form-factor-tokens.v1.json"),
      "utf8"
    )
  );
  const formFactorTokens = stampContractDocument(
    formFactorTokensRaw,
    resolvedCommit
  );

  const guardrailContractsRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "guardrail-contracts.v1.json"),
      "utf8"
    )
  );
  const guardrailContracts = stampContractDocument(
    guardrailContractsRaw,
    resolvedCommit
  );

  const wearCompanionTokensRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "wear-companion-tokens.v1.json"),
      "utf8"
    )
  );
  const wearCompanionTokens = stampContractDocument(
    wearCompanionTokensRaw,
    resolvedCommit
  );

  const wearableComponentStatesRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "wearable-component-states.v1.json"),
      "utf8"
    )
  );
  const wearableComponentStates = stampContractDocument(
    wearableComponentStatesRaw,
    resolvedCommit
  );

  const wearableErgonomicsRaw = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, "docs", "wearable-ergonomics.v1.json"),
      "utf8"
    )
  );
  const wearableErgonomics = stampContractDocument(
    wearableErgonomicsRaw,
    resolvedCommit
  );

  fs.mkdirSync(outDir, { recursive: true });

  const bundles = {
    "canonical-tokens.json": writeDeterministicBundle(
      outDir,
      "canonical-tokens.json",
      serializeAndroidTokenBundle(canonicalTokens),
      canonicalTokens
    ),
    "icon-registry.v1.json": writeDeterministicBundle(
      outDir,
      "icon-registry.v1.json",
      `${JSON.stringify(iconRegistry, null, 2)}\n`,
      iconRegistry
    ),
    "skin-contracts.v1.json": writeDeterministicBundle(
      outDir,
      "skin-contracts.v1.json",
      serializeSkinContracts(skinContracts),
      skinContracts
    ),
    "skin-contracts.v2.json": writeDeterministicBundle(
      outDir,
      "skin-contracts.v2.json",
      serializeSkinContracts(skinContractsV2),
      skinContractsV2
    ),
    "navigation-taxonomy.v1.json": writeDeterministicBundle(
      outDir,
      "navigation-taxonomy.v1.json",
      `${JSON.stringify(navTaxonomy, null, 2)}\n`,
      navTaxonomy
    ),
    "screen-catalog.json": writeDeterministicBundle(
      outDir,
      "screen-catalog.json",
      `${JSON.stringify(screenCatalog, null, 2)}\n`,
      screenCatalog
    ),
    "android-overlay-allowlist.json": writeDeterministicBundle(
      outDir,
      "android-overlay-allowlist.json",
      `${JSON.stringify(androidOverlayAllowlist, null, 2)}\n`,
      androidOverlayAllowlist
    ),
    "declutter-contracts.v1.json": writeDeterministicBundle(
      outDir,
      "declutter-contracts.v1.json",
      `${JSON.stringify(declutterContracts, null, 2)}\n`,
      declutterContracts
    ),
    "form-factor-tokens.v1.json": writeDeterministicBundle(
      outDir,
      "form-factor-tokens.v1.json",
      `${JSON.stringify(formFactorTokens, null, 2)}\n`,
      formFactorTokens
    ),
    "guardrail-contracts.v1.json": writeDeterministicBundle(
      outDir,
      "guardrail-contracts.v1.json",
      `${JSON.stringify(guardrailContracts, null, 2)}\n`,
      guardrailContracts
    ),
    "wear-companion-tokens.v1.json": writeDeterministicBundle(
      outDir,
      "wear-companion-tokens.v1.json",
      `${JSON.stringify(wearCompanionTokens, null, 2)}\n`,
      wearCompanionTokens
    ),
    "wearable-component-states.v1.json": writeDeterministicBundle(
      outDir,
      "wearable-component-states.v1.json",
      `${JSON.stringify(wearableComponentStates, null, 2)}\n`,
      wearableComponentStates
    ),
    "wearable-ergonomics.v1.json": writeDeterministicBundle(
      outDir,
      "wearable-ergonomics.v1.json",
      `${JSON.stringify(wearableErgonomics, null, 2)}\n`,
      wearableErgonomics
    ),
  };

  const manifest = {
    schemaVersion: MANIFEST_SCHEMA_VERSION,
    releaseTag: tag,
    sourceRepository: SOURCE_REPOSITORY,
    sourceCommit: resolvedCommit,
    generatedAt: timestamp || new Date().toISOString(),
    bundles,
  };

  const manifestPath = path.join(outDir, "manifest.json");
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8"
  );

  const checksumsPath = path.join(outDir, CHECKSUMS_FILENAME);
  fs.writeFileSync(checksumsPath, buildSha256Sums(outDir), "utf8");

  return { outDir, manifestPath, checksumsPath, manifest };
}

/**
 * Verify every bundle file in `outDir` against `manifest.json` and `SHA256SUMS.txt`.
 */
export function verifyReleaseBundle(outDir) {
  const errors = [];
  const manifestPath = path.join(outDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    return {
      valid: false,
      errors: [`Missing manifest.json at ${manifestPath}`],
    };
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (err) {
    return {
      valid: false,
      errors: [`Failed to parse manifest.json: ${err.message}`],
    };
  }

  if (manifest.schemaVersion !== MANIFEST_SCHEMA_VERSION) {
    errors.push(
      `Unsupported manifest schemaVersion: ${manifest.schemaVersion} (expected ${MANIFEST_SCHEMA_VERSION})`
    );
  }
  if (
    typeof manifest.releaseTag !== "string" ||
    !SEMVER_TAG_RE.test(manifest.releaseTag)
  ) {
    errors.push(
      `Invalid releaseTag in manifest.json: ${JSON.stringify(
        manifest.releaseTag
      )}`
    );
  }
  if (
    typeof manifest.sourceCommit !== "string" ||
    manifest.sourceCommit.trim() === ""
  ) {
    errors.push("Missing sourceCommit in manifest.json");
  }
  if (!manifest.bundles || typeof manifest.bundles !== "object") {
    errors.push("Missing bundles map in manifest.json");
    return { valid: false, errors };
  }

  for (const filename of REQUIRED_BUNDLE_FILES) {
    const entry = manifest.bundles[filename];
    if (!entry) {
      errors.push(
        `Missing required bundle entry in manifest.json: ${filename}`
      );
      continue;
    }
    const filePath = path.join(outDir, filename);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing bundle file on disk: ${filePath}`);
      continue;
    }
    const buf = fs.readFileSync(filePath);
    const actualSha = sha256Hex(buf);
    if (actualSha !== entry.sha256) {
      errors.push(
        `SHA-256 mismatch for ${filename}: manifest=${entry.sha256} actual=${actualSha}`
      );
    }
    if (buf.length !== entry.bytes) {
      errors.push(
        `Byte-size mismatch for ${filename}: manifest=${entry.bytes} actual=${buf.length}`
      );
    }
    try {
      JSON.parse(buf.toString("utf8"));
    } catch (err) {
      errors.push(`Invalid JSON in ${filename}: ${err.message}`);
    }
  }

  const checksumsPath = path.join(outDir, CHECKSUMS_FILENAME);
  if (!fs.existsSync(checksumsPath)) {
    errors.push(`Missing ${CHECKSUMS_FILENAME} at ${checksumsPath}`);
  } else {
    const rawChecksums = fs.readFileSync(checksumsPath, "utf8");
    const lines = rawChecksums.split(/\r?\n/).filter((line) => line !== "");
    const seenFiles = new Map();
    const parsedOrder = [];

    for (const line of lines) {
      const match = SHA256SUM_LINE_RE.exec(line);
      if (!match) {
        errors.push(`Invalid ${CHECKSUMS_FILENAME} line format: "${line}"`);
        continue;
      }
      const [, expectedSha, filename] = match;
      if (seenFiles.has(filename)) {
        errors.push(`Duplicate entry in ${CHECKSUMS_FILENAME}: ${filename}`);
        continue;
      }
      seenFiles.set(filename, expectedSha);
      parsedOrder.push(filename);
    }

    for (const filename of REQUIRED_CHECKSUM_FILES) {
      if (!seenFiles.has(filename)) {
        errors.push(`Missing entry in ${CHECKSUMS_FILENAME}: ${filename}`);
        continue;
      }
      const filePath = path.join(outDir, filename);
      if (!fs.existsSync(filePath)) {
        errors.push(`Missing checksummed file on disk: ${filePath}`);
        continue;
      }
      const actualSha = sha256Hex(fs.readFileSync(filePath));
      const expectedSha = seenFiles.get(filename);
      if (actualSha !== expectedSha) {
        errors.push(
          `SHA-256 mismatch in ${CHECKSUMS_FILENAME} for ${filename}: expected=${expectedSha} actual=${actualSha}`
        );
      }
    }

    for (const filename of seenFiles.keys()) {
      if (!REQUIRED_CHECKSUM_FILES.includes(filename)) {
        errors.push(`Unexpected entry in ${CHECKSUMS_FILENAME}: ${filename}`);
      }
    }

    const sortedOrder = [...parsedOrder].sort();
    if (
      parsedOrder.length === REQUIRED_CHECKSUM_FILES.length &&
      parsedOrder.some((file, idx) => file !== sortedOrder[idx])
    ) {
      errors.push(
        `${CHECKSUMS_FILENAME} entries must be sorted deterministically by filename`
      );
    }
  }

  return { valid: errors.length === 0, errors, manifest };
}

function parseCliArgs(argv) {
  const opts = {
    tag: null,
    outDir: path.join(DEFAULT_REPO_ROOT, "dist", "release"),
    sourceCommit: null,
    timestamp: null,
    verify: false,
    verifyOnly: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--tag") {
      opts.tag = argv[++i];
    } else if (arg === "--out") {
      opts.outDir = path.resolve(process.cwd(), argv[++i]);
    } else if (arg === "--source-commit") {
      opts.sourceCommit = argv[++i];
    } else if (arg === "--timestamp") {
      opts.timestamp = argv[++i];
    } else if (arg === "--verify") {
      opts.verify = true;
    } else if (arg === "--verify-only") {
      opts.verifyOnly = true;
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return opts;
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      [
        "Usage: node scripts/build-release-bundle.mjs --tag <vX.Y.Z> [options]",
        "",
        "Options:",
        "  --tag <vX.Y.Z>         Semantic release tag (required unless --verify-only)",
        "  --out <dir>            Output directory (default: dist/release)",
        "  --source-commit <sha>  Override git source commit SHA",
        "  --timestamp <iso>      Deterministic ISO timestamp for manifest.json",
        "  --verify               Verify generated bundles against manifest.json",
        "  --verify-only          Verify an existing output directory without rebuilding",
      ].join("\n")
    );
    return;
  }

  if (opts.verifyOnly) {
    const result = verifyReleaseBundle(opts.outDir);
    if (!result.valid) {
      console.error(
        `[release-bundle] Verification failed:\n  - ${result.errors.join(
          "\n  - "
        )}`
      );
      process.exit(1);
    }
    console.log(
      `[release-bundle] OK: Verified ${REQUIRED_BUNDLE_FILES.length} bundles for ${result.manifest.releaseTag} in ${opts.outDir}.`
    );
    return;
  }

  const { manifest } = await buildReleaseBundle({
    repoRoot: DEFAULT_REPO_ROOT,
    outDir: opts.outDir,
    releaseTag: opts.tag,
    sourceCommit: opts.sourceCommit ?? undefined,
    timestamp: opts.timestamp ?? undefined,
  });

  if (opts.verify) {
    const result = verifyReleaseBundle(opts.outDir);
    if (!result.valid) {
      console.error(
        `[release-bundle] Verification failed:\n  - ${result.errors.join(
          "\n  - "
        )}`
      );
      process.exit(1);
    }
  }

  console.log(
    `[release-bundle] Built ${REQUIRED_BUNDLE_FILES.length} bundles + manifest.json + ${CHECKSUMS_FILENAME} for ${manifest.releaseTag} (${manifest.sourceCommit}) in ${opts.outDir}.`
  );
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main().catch((err) => {
    console.error(`[release-bundle] Error: ${err.message}`);
    process.exit(1);
  });
}
