#!/usr/bin/env node
/**
 * Semantic release tag resolver for Kaleaon/linkpoint-design.
 *
 * Determines whether a new design bundle release should be cut and what
 * semantic tag (`vMAJOR.MINOR.PATCH`) to publish across:
 *   - `push` of a `v*.*.*` tag (always publishes the pushed tag)
 *   - `workflow_dispatch` with an explicit `release_tag`
 *   - `schedule` or `workflow_dispatch` with blank `release_tag`:
 *       * Cuts `v1.0.0` if no published release exists yet
 *       * Bumps PATCH (`vX.Y.(Z+1)`) if bundle-affecting files changed since
 *         the latest published release tag
 *       * Skips (`should_release=false`) when nothing affecting release bundles
 *         changed (unless `dry_run=true`, which previews the next patch tag)
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

export const INITIAL_RELEASE_TAG = "v1.0.0";
export const SEMVER_TAG_RE =
  /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
export const STABLE_SEMVER_RE = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function validateReleaseTag(tag) {
  if (typeof tag !== "string" || !SEMVER_TAG_RE.test(tag.trim())) {
    throw new Error(
      `Invalid semantic release tag "${tag}". Expected vMAJOR.MINOR.PATCH (for example, v1.0.0).`
    );
  }
  return tag.trim();
}

export const BUNDLE_AFFECTING_PATTERNS = Object.freeze([
  /^docs\/[^/]+\.json$/,
  /^docs\/shared\//,
  /^schemas\//,
  /^scripts\/build-release-bundle\.mjs$/,
  /^scripts\/export-android-tokens\.mjs$/,
  /^scripts\/export-canonical-tokens\.mjs$/,
  /^scripts\/android-overrides\.mjs$/,
  /^tools\/contracts-validator\.mjs$/,
  /^tools\/v2-schema-validator\.mjs$/,
  /^tools\/wear-companion-validator\.mjs$/,
]);

export function parseStableSemver(tag) {
  if (typeof tag !== "string") {
    throw new Error(
      `Invalid stable semantic version tag "${tag}". Expected vMAJOR.MINOR.PATCH.`
    );
  }
  const match = tag.trim().match(STABLE_SEMVER_RE);
  if (!match) {
    throw new Error(
      `Invalid stable semantic version tag "${tag}". Expected vMAJOR.MINOR.PATCH.`
    );
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

export function bumpPatchVersion(tag) {
  const { major, minor, patch } = parseStableSemver(tag);
  return `v${major}.${minor}.${patch + 1}`;
}

export function isBundleAffectingPath(relPath) {
  if (typeof relPath !== "string" || relPath.trim() === "") {
    return false;
  }
  const normalized = relPath.trim().replace(/\\/g, "/");
  return BUNDLE_AFFECTING_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function normalizeDryRun(value) {
  if (typeof value === "boolean") {
    return value;
  }
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();
  if (normalized === "true" || normalized === "1" || normalized === "yes") {
    return true;
  }
  if (
    normalized === "" ||
    normalized === "false" ||
    normalized === "0" ||
    normalized === "no"
  ) {
    return false;
  }
  throw new Error(`Invalid dry-run boolean value "${value}".`);
}

export function listChangedFilesSinceTag(tag, repoRoot = DEFAULT_REPO_ROOT) {
  const normalizedTag = validateReleaseTag(tag);
  const output = execFileSync(
    "git",
    ["diff", "--name-only", `${normalizedTag}..HEAD`],
    {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function resolveReleaseDecision({
  eventName,
  refName = "",
  gitRef = "",
  inputTag = "",
  dryRun = false,
  latestPublishedTag = "",
  changedFiles = [],
} = {}) {
  const normalizedEvent = String(eventName || "").trim();
  const normalizedInputTag = String(inputTag || "").trim();
  const normalizedLatest = String(latestPublishedTag || "").trim();
  const isDryRun =
    normalizedEvent === "workflow_dispatch" ? normalizeDryRun(dryRun) : false;

  if (
    normalizedEvent === "workflow_dispatch" &&
    !isDryRun &&
    gitRef &&
    gitRef !== "refs/heads/main"
  ) {
    throw new Error(
      `Publishing a live release via workflow_dispatch is only permitted from refs/heads/main (got "${gitRef}").`
    );
  }

  if (normalizedEvent === "push") {
    const tag = validateReleaseTag(refName);
    return {
      shouldRelease: true,
      releaseTag: tag,
      dryRun: false,
      reason: "tag_push",
      latestPublishedTag: normalizedLatest,
      changedBundleFiles: [],
    };
  }

  if (normalizedEvent === "workflow_dispatch" && normalizedInputTag !== "") {
    const tag = validateReleaseTag(normalizedInputTag);
    return {
      shouldRelease: true,
      releaseTag: tag,
      dryRun: isDryRun,
      reason: "manual_tag",
      latestPublishedTag: normalizedLatest,
      changedBundleFiles: [],
    };
  }

  if (
    normalizedEvent !== "schedule" &&
    normalizedEvent !== "workflow_dispatch"
  ) {
    throw new Error(
      `Unsupported GitHub event "${normalizedEvent}" for release tag resolution.`
    );
  }

  if (normalizedLatest === "") {
    return {
      shouldRelease: true,
      releaseTag: INITIAL_RELEASE_TAG,
      dryRun: isDryRun,
      reason: "initial_release",
      latestPublishedTag: "",
      changedBundleFiles: [],
    };
  }

  const nextTag = bumpPatchVersion(normalizedLatest);
  const changedBundleFiles = changedFiles.filter((file) =>
    isBundleAffectingPath(file)
  );

  if (changedBundleFiles.length > 0) {
    return {
      shouldRelease: true,
      releaseTag: nextTag,
      dryRun: isDryRun,
      reason: "bundle_changes_detected",
      latestPublishedTag: normalizedLatest,
      changedBundleFiles,
    };
  }

  if (isDryRun) {
    return {
      shouldRelease: true,
      releaseTag: nextTag,
      dryRun: true,
      reason: "dry_run_preview",
      latestPublishedTag: normalizedLatest,
      changedBundleFiles: [],
    };
  }

  return {
    shouldRelease: false,
    releaseTag: "",
    dryRun: false,
    reason: "no_bundle_changes",
    latestPublishedTag: normalizedLatest,
    changedBundleFiles: [],
  };
}

function parseCliArgs(argv) {
  const opts = {
    eventName: process.env.EVENT_NAME || "",
    refName: process.env.GITHUB_REF_NAME || "",
    gitRef: process.env.GITHUB_REF || "",
    inputTag: process.env.INPUT_TAG || "",
    dryRun: process.env.INPUT_DRY_RUN || "false",
    latestPublishedTag: process.env.LATEST_PUBLISHED_TAG || "",
    repoRoot: DEFAULT_REPO_ROOT,
    githubOutput: process.env.GITHUB_OUTPUT || "",
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--event-name") {
      opts.eventName = argv[++i];
    } else if (arg === "--ref-name") {
      opts.refName = argv[++i];
    } else if (arg === "--git-ref") {
      opts.gitRef = argv[++i];
    } else if (arg === "--input-tag") {
      opts.inputTag = argv[++i];
    } else if (arg === "--dry-run") {
      opts.dryRun = argv[++i];
    } else if (arg === "--latest-published-tag") {
      opts.latestPublishedTag = argv[++i];
    } else if (arg === "--repo-root") {
      opts.repoRoot = path.resolve(process.cwd(), argv[++i]);
    } else if (arg === "--github-output") {
      opts.githubOutput = argv[++i];
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return opts;
}

function writeGithubOutput(outputPath, values) {
  if (!outputPath) {
    return;
  }
  const lines = Object.entries(values).map(([key, value]) => `${key}=${value}`);
  fs.appendFileSync(outputPath, `${lines.join("\n")}\n`, "utf8");
}

function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  const needsDiff =
    (opts.eventName === "schedule" ||
      (opts.eventName === "workflow_dispatch" &&
        String(opts.inputTag || "").trim() === "")) &&
    String(opts.latestPublishedTag || "").trim() !== "";

  const changedFiles = needsDiff
    ? listChangedFilesSinceTag(opts.latestPublishedTag, opts.repoRoot)
    : [];

  const decision = resolveReleaseDecision({
    eventName: opts.eventName,
    refName: opts.refName,
    gitRef: opts.gitRef,
    inputTag: opts.inputTag,
    dryRun: opts.dryRun,
    latestPublishedTag: opts.latestPublishedTag,
    changedFiles,
  });

  writeGithubOutput(opts.githubOutput, {
    should_release: String(decision.shouldRelease),
    release_tag: decision.releaseTag,
    dry_run: String(decision.dryRun),
    reason: decision.reason,
    latest_published_tag: decision.latestPublishedTag || "none",
    changed_bundle_count: String(decision.changedBundleFiles.length),
  });

  if (decision.shouldRelease) {
    console.log(
      `[release-tag] Resolved ${decision.releaseTag} (reason=${
        decision.reason
      }, dry_run=${decision.dryRun}, latest=${
        decision.latestPublishedTag || "none"
      }).`
    );
  } else {
    console.log(
      `[release-tag] Skipping release (reason=${decision.reason}, latest=${
        decision.latestPublishedTag || "none"
      }).`
    );
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  try {
    main();
  } catch (err) {
    console.error(`[release-tag] Error: ${err.message}`);
    process.exit(1);
  }
}
