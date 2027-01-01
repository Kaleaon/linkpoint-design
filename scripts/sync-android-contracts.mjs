#!/usr/bin/env node
/**
 * Automated Upstream Android Contract Sync (scripts/sync-android-contracts.mjs)
 *
 * Diffs all seven shared contract files between Kaleaon/Linkpoint-Android and
 * Kaleaon/linkpoint-design:
 *   1. canonical-tokens.json       (app/src/main/design-tokens/canonical-tokens.json)
 *   2. icon-registry.v1.json       (app/src/main/design-tokens/icon-registry.v1.json)
 *   3. skin-contracts.v1.json      (app/src/main/design-tokens/skin-contracts.v1.json)
 *   4. skin-contracts.v2.json      (app/src/main/design-tokens/skin-contracts.v2.json)
 *   5. screen-catalog.json         (app/src/test/resources/screen-catalog.json)
 *   6. navigation-taxonomy.v1.json (app/src/test/resources/navigation/navigation-taxonomy.v1.json)
 *   7. declutter-contracts.v1.json (app/src/test/resources/navigation/declutter-contracts.v1.json)
 *
 * Echo-loop protection mirrors tools/sync-config.json so bot-authored mirror
 * refresh commits in Linkpoint-Android are skipped and never re-opened as PRs.
 *
 * Usage:
 *   node scripts/sync-android-contracts.mjs --android-repo <dir> [--check|--apply]
 *     [--force] [--summary-out <file>] [--github-output <file>]
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  computeContentHash,
  computeSkinContractsHash,
  exportAndroidTokens,
  validateAndroidTokenBundle,
} from "./export-android-tokens.mjs";
import {
  computeJsonContentHash,
  computeOverridesFromBundles,
  mergeIconRegistry,
  stripProvenance,
} from "./sync-android.mjs";
import {
  validateBrandSkinContracts,
  validateDeclutterContracts,
  validateSkinContractsV2,
} from "../tools/contracts-validator.mjs";
import { validateScreenCatalog } from "./validate-screen-catalog.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DESIGN_ROOT = path.resolve(__dirname, "..");

export const ANDROID_CONTRACT_REL_PATHS = Object.freeze({
  canonicalTokens: "app/src/main/design-tokens/canonical-tokens.json",
  iconRegistry: "app/src/main/design-tokens/icon-registry.v1.json",
  skinContracts: "app/src/main/design-tokens/skin-contracts.v1.json",
  skinContractsV2: "app/src/main/design-tokens/skin-contracts.v2.json",
  screenCatalog: "app/src/test/resources/screen-catalog.json",
  navigationTaxonomy:
    "app/src/test/resources/navigation/navigation-taxonomy.v1.json",
  declutterContracts:
    "app/src/test/resources/navigation/declutter-contracts.v1.json",
});

export const DESIGN_CONTRACT_REL_PATHS = Object.freeze({
  androidOverrides: "docs/shared/android-overrides.json",
  iconRegistry: "docs/icon-registry.v1.json",
  skinContracts: "docs/skin-contracts.v1.json",
  skinContractsV2: "docs/skin-contracts.v2.json",
  screenCatalog: "docs/screen-catalog.json",
  navigationTaxonomy: "docs/navigation-taxonomy.v1.json",
  navigationTaxonomyJs: "docs/shared/navigationTaxonomy.js",
  declutterContracts: "docs/declutter-contracts.v1.json",
});

/**
 * Echo-loop skip rules modeled on tools/sync-config.json.
 * Bot-authored mirror refresh commits from linkpoint-design -> Linkpoint-Android
 * must never be scheduled back into linkpoint-design.
 */
export const ECHO_LOOP_SKIP_AUTHORS = Object.freeze([
  "github-actions[bot]",
  "github-actions",
  "dependabot[bot]",
]);

export const ECHO_LOOP_SKIP_SUBJECT_PATTERNS = Object.freeze([
  /\b(sync|synced|syncing|import|imported|refresh|refreshed)\b.*\blinkpoint-design\b/i,
  /^(chore|feat|fix)\((design|tokens|contracts)\):\s*(auto-)?(sync|import|refresh)/i,
  /^Merge (pull request|branch|remote-tracking)/,
  /^Revert "/,
]);

export function shouldSkipCommit({ author = "", subject = "" } = {}) {
  const normalizedAuthor = String(author || "").trim();
  const normalizedSubject = String(subject || "").trim();
  if (
    ECHO_LOOP_SKIP_AUTHORS.some(
      (a) => a.toLowerCase() === normalizedAuthor.toLowerCase()
    )
  ) {
    return {
      skip: true,
      reason: `Skipped bot-authored commit by "${normalizedAuthor}" to prevent echo loop`,
    };
  }
  for (const re of ECHO_LOOP_SKIP_SUBJECT_PATTERNS) {
    if (re.test(normalizedSubject)) {
      return {
        skip: true,
        reason: `Skipped mirror-refresh commit "${normalizedSubject}" matching ${re}`,
      };
    }
  }
  return { skip: false, reason: null };
}

export function inspectLatestAndroidContractCommit(androidRoot) {
  try {
    const out = execFileSync(
      "git",
      [
        "log",
        "-n",
        "1",
        "--format=%H%x1f%an%x1f%s",
        "--",
        ...Object.values(ANDROID_CONTRACT_REL_PATHS),
      ],
      {
        cwd: androidRoot,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }
    ).trim();
    if (!out) return null;
    const [sha, author, subject] = out.split("\x1f");
    return { sha: sha || "", author: author || "", subject: subject || "" };
  } catch {
    return null;
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

/**
 * Render docs/shared/navigationTaxonomy.js from docs/navigation-taxonomy.v1.json
 * so runtime ESM consumers stay in exact parity with the JSON contract.
 */
export function renderNavigationTaxonomyJs(taxonomy) {
  const payload = {
    schemaVersion: taxonomy.schemaVersion,
    id: taxonomy.id,
    wideRailIds: taxonomy.wideRailIds,
    compactTabIds: taxonomy.compactTabIds,
    ...(Array.isArray(taxonomy.androidWideRailIds)
      ? { androidWideRailIds: taxonomy.androidWideRailIds }
      : {}),
    ...(Array.isArray(taxonomy.androidCompactTabIds)
      ? { androidCompactTabIds: taxonomy.androidCompactTabIds }
      : {}),
    compactPivotSections: taxonomy.compactPivotSections,
    moreCategories: taxonomy.moreCategories,
    moreHubDestinations: taxonomy.moreHubDestinations,
  };
  return [
    "// Shared ESM mirror of docs/navigation-taxonomy.v1.json so both Node scripts",
    "// and Vite/React runtime code consume the exact same navigation contract without",
    "// requiring JSON import attributes. Parity with docs/navigation-taxonomy.v1.json",
    "// is enforced by scripts/validate-screen-catalog.mjs and navigationReachability.test.jsx.",
    "",
    `export const NAVIGATION_TAXONOMY = ${JSON.stringify(payload, null, 2)};`,
    "",
    "export const MORE_CATEGORY_IDS = NAVIGATION_TAXONOMY.moreCategories.map(",
    "  (c) => c.id",
    ");",
    "",
    "export const MORE_CATEGORY_DEFAULTS = Object.fromEntries(",
    "  NAVIGATION_TAXONOMY.moreCategories.map((c) => [c.id, c.defaultExpanded])",
    ");",
    "",
    "export const DESIGN_MORE_HUB_IDS = NAVIGATION_TAXONOMY.moreHubDestinations",
    '  .filter((d) => d.platforms.includes("design"))',
    "  .map((d) => d.id);",
    "",
    "export const DEVELOPER_MORE_HUB_IDS = NAVIGATION_TAXONOMY.moreHubDestinations",
    "  .filter((d) => d.requiresDeveloperMode)",
    "  .map((d) => d.id);",
    "",
  ].join("\n");
}

function collectAllDesignScreenIds(designCatalog) {
  return new Set([
    ...(designCatalog.screens || []).map((s) => s.id),
    ...(designCatalog.extendedScreens || []).map((s) => s.id),
    ...(designCatalog.androidUnmodeledScreens || []).map((s) => s.id),
  ]);
}

function normalizeAndroidUnmodeledEntry(entry) {
  const normalized = {
    id: entry.id,
    label: entry.label,
    sourceKind: entry.sourceKind || "standalone-screen",
    ...(entry.androidRoute ? { androidRoute: entry.androidRoute } : {}),
    androidSource: entry.androidSource,
    tier: entry.tier || "secondary",
    category: entry.category || "System and Account",
    platforms:
      Array.isArray(entry.platforms) && entry.platforms.length > 0
        ? entry.platforms
        : ["android"],
    status:
      entry.status === "spec-registered" ? "spec-registered" : "android-only",
    subViews: Array.isArray(entry.subViews) ? entry.subViews : [],
    ...(entry.summary ? { summary: entry.summary } : {}),
  };
  return normalized;
}

/**
 * Diff all seven Android contract files against linkpoint-design.
 */
export async function diffAndroidContracts(
  androidRoot,
  designRoot = DEFAULT_DESIGN_ROOT
) {
  const contracts = {};

  // 1. canonical-tokens.json
  const androidTokensPath = path.join(
    androidRoot,
    ANDROID_CONTRACT_REL_PATHS.canonicalTokens
  );
  const designExportedTokens = await exportAndroidTokens({
    repoRoot: designRoot,
    includeAndroidOverrides: true,
  });
  const baseTokens = await exportAndroidTokens({
    repoRoot: designRoot,
    includeAndroidOverrides: false,
  });
  const androidTokens = readJson(androidTokensPath);
  const androidTokensHash = computeContentHash(stripProvenance(androidTokens));
  const tokensDiff = computeOverridesFromBundles(baseTokens, androidTokens);
  const currentOverridesPath = path.join(
    designRoot,
    DESIGN_CONTRACT_REL_PATHS.androidOverrides
  );
  const currentOverrides = fs.existsSync(currentOverridesPath)
    ? readJson(currentOverridesPath)
    : {};
  const tokensChanged = designExportedTokens.contentHash !== androidTokensHash;
  contracts.canonicalTokens = {
    name: "canonical-tokens.json",
    changed: tokensChanged,
    designHash: designExportedTokens.contentHash,
    androidHash: androidTokensHash,
    androidSourceCommit: androidTokens.sourceCommit || null,
    overriddenPalettes: Object.keys(tokensDiff.palettes || {}).length,
    overriddenLayouts: Object.keys(tokensDiff.layouts || {}).length,
    proposedOverrides: tokensDiff,
    currentOverridesHash: computeJsonContentHash(currentOverrides),
  };

  // 2. icon-registry.v1.json
  const androidIcons = stripProvenance(
    readJson(path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.iconRegistry))
  );
  const designIcons = stripProvenance(
    readJson(path.join(designRoot, DESIGN_CONTRACT_REL_PATHS.iconRegistry))
  );
  const designIconKeys = new Set((designIcons.icons || []).map((i) => i.key));
  const addedIcons = (androidIcons.icons || []).filter(
    (i) => !designIconKeys.has(i.key)
  );
  const { merged: mergedIcons } = mergeIconRegistry(designIcons, androidIcons);
  const designIconsHash = computeJsonContentHash(designIcons);
  const mergedIconsHash = computeJsonContentHash(mergedIcons);
  contracts.iconRegistry = {
    name: "icon-registry.v1.json",
    changed: addedIcons.length > 0 || designIconsHash !== mergedIconsHash,
    designCount: (designIcons.icons || []).length,
    androidCount: (androidIcons.icons || []).length,
    addedIcons: addedIcons.map((i) => i.key),
    designHash: designIconsHash,
    mergedHash: mergedIconsHash,
    mergedDoc: mergedIcons,
  };

  // 3. skin-contracts.v1.json
  const androidSkins = stripProvenance(
    readJson(path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.skinContracts))
  );
  const designSkins = stripProvenance(
    readJson(path.join(designRoot, DESIGN_CONTRACT_REL_PATHS.skinContracts))
  );
  const designSkinsHash = computeSkinContractsHash(designSkins);
  const androidSkinsHash = computeSkinContractsHash(androidSkins);
  contracts.skinContracts = {
    name: "skin-contracts.v1.json",
    changed: designSkinsHash !== androidSkinsHash,
    designHash: designSkinsHash,
    androidHash: androidSkinsHash,
    androidDoc: androidSkins,
  };

  // 4. skin-contracts.v2.json
  const androidSkinsV2Path = path.join(
    androidRoot,
    ANDROID_CONTRACT_REL_PATHS.skinContractsV2
  );
  const designSkinsV2Path = path.join(
    designRoot,
    DESIGN_CONTRACT_REL_PATHS.skinContractsV2
  );
  if (fs.existsSync(androidSkinsV2Path) && fs.existsSync(designSkinsV2Path)) {
    const androidSkinsV2 = stripProvenance(readJson(androidSkinsV2Path));
    const designSkinsV2 = stripProvenance(readJson(designSkinsV2Path));
    const designSkinsV2Hash = computeSkinContractsHash(designSkinsV2);
    const androidSkinsV2Hash = computeSkinContractsHash(androidSkinsV2);
    contracts.skinContractsV2 = {
      name: "skin-contracts.v2.json",
      changed: designSkinsV2Hash !== androidSkinsV2Hash,
      designHash: designSkinsV2Hash,
      androidHash: androidSkinsV2Hash,
      androidDoc: androidSkinsV2,
    };
  } else {
    contracts.skinContractsV2 = {
      name: "skin-contracts.v2.json",
      changed: false,
      designHash: null,
      androidHash: null,
      androidDoc: null,
    };
  }

  // 4. screen-catalog.json
  const androidCatalog = stripProvenance(
    readJson(path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.screenCatalog))
  );
  const designCatalog = stripProvenance(
    readJson(path.join(designRoot, DESIGN_CONTRACT_REL_PATHS.screenCatalog))
  );
  const designScreenIds = collectAllDesignScreenIds(designCatalog);
  const androidCandidateScreens = [
    ...(androidCatalog.extendedScreens || []),
    ...(androidCatalog.androidUnmodeledScreens || []),
  ];
  const addedScreens = androidCandidateScreens
    .filter((s) => !designScreenIds.has(s.id))
    .map(normalizeAndroidUnmodeledEntry);
  contracts.screenCatalog = {
    name: "screen-catalog.json",
    changed: addedScreens.length > 0,
    designUnmodeledCount: (designCatalog.androidUnmodeledScreens || []).length,
    androidCandidateCount: androidCandidateScreens.length,
    addedScreens,
  };

  // 5. navigation-taxonomy.v1.json
  const androidNav = stripProvenance(
    readJson(
      path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.navigationTaxonomy)
    )
  );
  const designNav = stripProvenance(
    readJson(
      path.join(designRoot, DESIGN_CONTRACT_REL_PATHS.navigationTaxonomy)
    )
  );
  const designMoreIds = new Set(
    (designNav.moreHubDestinations || []).map((d) => d.id)
  );
  const addedDestinations = (androidNav.moreHubDestinations || [])
    .filter((d) => !designMoreIds.has(d.id))
    .map((d) => ({
      id: d.id,
      label: d.label,
      category: d.category,
      platforms:
        Array.isArray(d.platforms) && d.platforms.length > 0
          ? d.platforms
          : ["android"],
      requiresDeveloperMode: Boolean(d.requiresDeveloperMode),
    }));
  const androidRail = androidNav.androidWideRailIds || androidNav.wideRailIds;
  const androidTabs =
    androidNav.androidCompactTabIds || androidNav.compactTabIds;
  const railChanged =
    Array.isArray(androidRail) &&
    JSON.stringify(androidRail) !==
      JSON.stringify(designNav.androidWideRailIds);
  const tabsChanged =
    Array.isArray(androidTabs) &&
    JSON.stringify(androidTabs) !==
      JSON.stringify(designNav.androidCompactTabIds);
  contracts.navigationTaxonomy = {
    name: "navigation-taxonomy.v1.json",
    changed: addedDestinations.length > 0 || railChanged || tabsChanged,
    designMoreCount: (designNav.moreHubDestinations || []).length,
    androidMoreCount: (androidNav.moreHubDestinations || []).length,
    addedDestinations,
    railChanged,
    tabsChanged,
    androidRail,
    androidTabs,
  };

  // 7. declutter-contracts.v1.json
  const androidDeclutterPath = path.join(
    androidRoot,
    ANDROID_CONTRACT_REL_PATHS.declutterContracts
  );
  const designDeclutter = stripProvenance(
    readJson(
      path.join(designRoot, DESIGN_CONTRACT_REL_PATHS.declutterContracts)
    )
  );
  const designDeclutterHash = computeJsonContentHash(designDeclutter);
  if (fs.existsSync(androidDeclutterPath)) {
    const androidDeclutter = stripProvenance(readJson(androidDeclutterPath));
    // Preserve upstream-only sections (e.g. buildStudio, eepEditor, wearableHud)
    // when syncing a partial Android declutter snapshot.
    const mergedDeclutter = {
      ...designDeclutter,
      ...androidDeclutter,
    };
    const mergedDeclutterHash = computeJsonContentHash(mergedDeclutter);
    contracts.declutterContracts = {
      name: "declutter-contracts.v1.json",
      changed: designDeclutterHash !== mergedDeclutterHash,
      designHash: designDeclutterHash,
      androidHash: computeJsonContentHash(androidDeclutter),
      mergedHash: mergedDeclutterHash,
      mergedDoc: mergedDeclutter,
    };
  } else {
    contracts.declutterContracts = {
      name: "declutter-contracts.v1.json",
      changed: false,
      designHash: designDeclutterHash,
      androidHash: designDeclutterHash,
      mergedHash: designDeclutterHash,
      mergedDoc: designDeclutter,
    };
  }

  const changedContracts = Object.values(contracts).filter((c) => c.changed);
  return {
    changed: changedContracts.length > 0,
    changedCount: changedContracts.length,
    contracts,
  };
}

/**
 * Apply detected upstream Android contract additions to linkpoint-design.
 * Preserves Design-only and Apple-only entries to avoid downstream regressions.
 */
export async function applyAndroidContractSync(
  androidRoot,
  designRoot = DEFAULT_DESIGN_ROOT
) {
  const diff = await diffAndroidContracts(androidRoot, designRoot);
  const updatedFiles = [];

  // 1. canonical-tokens.json -> docs/shared/android-overrides.json
  if (diff.contracts.canonicalTokens.changed) {
    const overridesPath = path.join(
      designRoot,
      DESIGN_CONTRACT_REL_PATHS.androidOverrides
    );
    writeJson(overridesPath, diff.contracts.canonicalTokens.proposedOverrides);
    updatedFiles.push(DESIGN_CONTRACT_REL_PATHS.androidOverrides);
  }

  // 2. icon-registry.v1.json
  if (diff.contracts.iconRegistry.changed) {
    const iconsPath = path.join(
      designRoot,
      DESIGN_CONTRACT_REL_PATHS.iconRegistry
    );
    writeJson(iconsPath, diff.contracts.iconRegistry.mergedDoc);
    updatedFiles.push(DESIGN_CONTRACT_REL_PATHS.iconRegistry);
  }

  // 3. skin-contracts.v1.json
  if (diff.contracts.skinContracts.changed) {
    const skinsPath = path.join(
      designRoot,
      DESIGN_CONTRACT_REL_PATHS.skinContracts
    );
    writeJson(skinsPath, diff.contracts.skinContracts.androidDoc);
    updatedFiles.push(DESIGN_CONTRACT_REL_PATHS.skinContracts);
  }

  // 4. skin-contracts.v2.json
  if (
    diff.contracts.skinContractsV2?.changed &&
    diff.contracts.skinContractsV2.androidDoc
  ) {
    const skinsV2Path = path.join(
      designRoot,
      DESIGN_CONTRACT_REL_PATHS.skinContractsV2
    );
    writeJson(skinsV2Path, diff.contracts.skinContractsV2.androidDoc);
    updatedFiles.push(DESIGN_CONTRACT_REL_PATHS.skinContractsV2);
  }

  // 4. screen-catalog.json (append newly captured Android-only unmodeled screens)
  if (diff.contracts.screenCatalog.changed) {
    const catalogPath = path.join(
      designRoot,
      DESIGN_CONTRACT_REL_PATHS.screenCatalog
    );
    const designCatalog = readJson(catalogPath);
    designCatalog.androidUnmodeledScreens = [
      ...(designCatalog.androidUnmodeledScreens || []),
      ...diff.contracts.screenCatalog.addedScreens,
    ];
    writeJson(catalogPath, designCatalog);
    updatedFiles.push(DESIGN_CONTRACT_REL_PATHS.screenCatalog);
  }

  // 5. navigation-taxonomy.v1.json + docs/shared/navigationTaxonomy.js
  if (diff.contracts.navigationTaxonomy.changed) {
    const navPath = path.join(
      designRoot,
      DESIGN_CONTRACT_REL_PATHS.navigationTaxonomy
    );
    const navJsPath = path.join(
      designRoot,
      DESIGN_CONTRACT_REL_PATHS.navigationTaxonomyJs
    );
    const designNav = readJson(navPath);
    if (diff.contracts.navigationTaxonomy.railChanged) {
      designNav.androidWideRailIds =
        diff.contracts.navigationTaxonomy.androidRail;
    }
    if (diff.contracts.navigationTaxonomy.tabsChanged) {
      designNav.androidCompactTabIds =
        diff.contracts.navigationTaxonomy.androidTabs;
    }
    if (diff.contracts.navigationTaxonomy.addedDestinations.length > 0) {
      designNav.moreHubDestinations = [
        ...(designNav.moreHubDestinations || []),
        ...diff.contracts.navigationTaxonomy.addedDestinations,
      ];
    }
    writeJson(navPath, designNav);
    fs.writeFileSync(navJsPath, renderNavigationTaxonomyJs(designNav), "utf8");
    updatedFiles.push(
      DESIGN_CONTRACT_REL_PATHS.navigationTaxonomy,
      DESIGN_CONTRACT_REL_PATHS.navigationTaxonomyJs
    );
  }

  // 7. declutter-contracts.v1.json
  if (diff.contracts.declutterContracts.changed) {
    const declutterPath = path.join(
      designRoot,
      DESIGN_CONTRACT_REL_PATHS.declutterContracts
    );
    writeJson(declutterPath, diff.contracts.declutterContracts.mergedDoc);
    updatedFiles.push(DESIGN_CONTRACT_REL_PATHS.declutterContracts);
  }

  return { diff, updatedFiles };
}

/**
 * Run all linkpoint-design contract validators and return structured results.
 */
export async function runDesignValidators(designRoot = DEFAULT_DESIGN_ROOT) {
  const contractsResult = validateBrandSkinContracts(designRoot);
  const contractsV2Result = validateSkinContractsV2(designRoot);
  const declutterResult = validateDeclutterContracts(designRoot);
  const catalogResult = await validateScreenCatalog({ rootDir: designRoot });
  const tokensBundle = await exportAndroidTokens({
    repoRoot: designRoot,
    includeAndroidOverrides: true,
  });
  const tokensResult = validateAndroidTokenBundle(
    tokensBundle,
    path.join(designRoot, "schemas", "android-canonical-tokens.schema.v7.json")
  );

  return {
    allPassed:
      contractsResult.valid &&
      contractsV2Result.valid &&
      declutterResult.valid &&
      catalogResult.ok &&
      tokensResult.valid,
    contracts: {
      ok:
        contractsResult.valid &&
        contractsV2Result.valid &&
        declutterResult.valid,
      errors: [
        ...contractsResult.errors,
        ...contractsV2Result.errors,
        ...declutterResult.errors,
      ],
      counts: {
        icons: contractsResult.icons.counts.totalIcons,
        shaders: contractsResult.skins.counts.shaders,
        navChrome: contractsResult.skins.counts.navChrome,
        chromeEnumValues: contractsResult.skins.counts.chromeEnumValues,
      },
    },
    catalog: {
      ok: catalogResult.ok,
      errors: catalogResult.errors,
      counts: catalogResult.counts || null,
    },
    androidTokens: {
      ok: tokensResult.valid,
      errors: tokensResult.errors,
      contentHash: tokensBundle.contentHash,
      palettes: tokensBundle.palettes.length,
    },
  };
}

export function formatSyncPrBody({
  diff,
  validators,
  androidCommit = null,
  updatedFiles = [],
}) {
  const lines = [
    "## Automated Upstream Android Contract Sync",
    "",
    "This pull request was generated by `scripts/sync-android-contracts.mjs` to capture upstream contract changes from `Kaleaon/Linkpoint-Android` into `Kaleaon/linkpoint-design`.",
    "",
  ];
  if (androidCommit?.sha) {
    lines.push(
      `- **Android commit**: \`${androidCommit.sha.slice(0, 10)}\` — ${
        androidCommit.subject
      } (by ${androidCommit.author})`,
      ""
    );
  }
  lines.push(
    "### Contract Diff Summary",
    "",
    "| Contract | Status | Details |",
    "| --- | --- | --- |"
  );
  const c = diff.contracts;
  lines.push(
    `| \`canonical-tokens.json\` | ${
      c.canonicalTokens.changed ? "Updated" : "In sync"
    } | ${c.canonicalTokens.overriddenPalettes} palette override(s), ${
      c.canonicalTokens.overriddenLayouts
    } layout override(s) |`,
    `| \`icon-registry.v1.json\` | ${
      c.iconRegistry.changed ? "Updated" : "In sync"
    } | +${c.iconRegistry.addedIcons.length} icon(s) (${
      c.iconRegistry.designCount
    } -> ${c.iconRegistry.designCount + c.iconRegistry.addedIcons.length}) |`,
    `| \`skin-contracts.v1.json\` | ${
      c.skinContracts.changed ? "Updated" : "In sync"
    } | hash \`${c.skinContracts.androidHash.slice(0, 19)}...\` |`,
    `| \`skin-contracts.v2.json\` | ${
      c.skinContractsV2?.changed ? "Updated" : "In sync"
    } | ${
      c.skinContractsV2?.androidHash
        ? `hash \`${c.skinContractsV2.androidHash.slice(0, 19)}...\``
        : "n/a"
    } |`,
    `| \`screen-catalog.json\` | ${
      c.screenCatalog.changed ? "Updated" : "In sync"
    } | +${c.screenCatalog.addedScreens.length} unmodeled screen(s) |`,
    `| \`navigation-taxonomy.v1.json\` | ${
      c.navigationTaxonomy.changed ? "Updated" : "In sync"
    } | +${c.navigationTaxonomy.addedDestinations.length} More destination(s)${
      c.navigationTaxonomy.railChanged || c.navigationTaxonomy.tabsChanged
        ? ", rail/tab IDs updated"
        : ""
    } |`,
    `| \`declutter-contracts.v1.json\` | ${
      c.declutterContracts.changed ? "Updated" : "In sync"
    } | hash \`${c.declutterContracts.mergedHash.slice(0, 19)}...\` |`,
    ""
  );

  if (updatedFiles.length > 0) {
    lines.push("### Updated Files", "");
    for (const f of updatedFiles) {
      lines.push(`- \`${f}\``);
    }
    lines.push("");
  }

  if (validators) {
    lines.push(
      "### Validator Results",
      "",
      `- \`npm run validate:contracts\`: **${
        validators.contracts.ok ? "PASS" : "FAIL"
      }** (${validators.contracts.counts.icons} icons, ${
        validators.contracts.counts.navChrome
      } NavChrome, ${
        validators.contracts.counts.chromeEnumValues
      } chrome enums)`,
      `- \`npm run check:catalog\`: **${
        validators.catalog.ok ? "PASS" : "FAIL"
      }**`,
      `- \`npm run validate:android-tokens\`: **${
        validators.androidTokens.ok ? "PASS" : "FAIL"
      }** (${validators.androidTokens.palettes} palettes, \`${
        validators.androidTokens.contentHash
      }\`)`,
      ""
    );
  }
  return `${lines.join("\n")}\n`;
}

function parseCliArgs(argv) {
  const opts = {
    androidRepo: null,
    designRepo: DEFAULT_DESIGN_ROOT,
    mode: "check",
    force: false,
    summaryOut: null,
    githubOutput: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--android-repo" && argv[i + 1]) {
      opts.androidRepo = path.resolve(process.cwd(), argv[++i]);
    } else if (arg === "--design-repo" && argv[i + 1]) {
      opts.designRepo = path.resolve(process.cwd(), argv[++i]);
    } else if (arg === "--apply") {
      opts.mode = "apply";
    } else if (arg === "--check") {
      opts.mode = "check";
    } else if (arg === "--force") {
      opts.force = true;
    } else if (arg === "--summary-out" && argv[i + 1]) {
      opts.summaryOut = path.resolve(process.cwd(), argv[++i]);
    } else if (arg === "--github-output" && argv[i + 1]) {
      opts.githubOutput = path.resolve(process.cwd(), argv[++i]);
    }
  }
  return opts;
}

function writeGithubOutput(outputPath, values) {
  if (!outputPath) return;
  const lines = Object.entries(values).map(([k, v]) => `${k}=${String(v)}`);
  fs.appendFileSync(outputPath, `${lines.join("\n")}\n`, "utf8");
}

async function main() {
  const opts = parseCliArgs(process.argv.slice(2));
  if (!opts.androidRepo || !fs.existsSync(opts.androidRepo)) {
    console.error(
      "Usage: node scripts/sync-android-contracts.mjs --android-repo <dir> [--check|--apply] [--force] [--summary-out <file>] [--github-output <file>]"
    );
    process.exit(1);
  }

  const latestCommit = inspectLatestAndroidContractCommit(opts.androidRepo);
  if (latestCommit && !opts.force) {
    const skipCheck = shouldSkipCommit(latestCommit);
    if (skipCheck.skip) {
      console.log(`[sync-android-contracts] ${skipCheck.reason}`);
      writeGithubOutput(opts.githubOutput, {
        changed: "false",
        skipped: "true",
        skip_reason: skipCheck.reason,
      });
      return;
    }
  }

  if (opts.mode === "apply") {
    const { diff, updatedFiles } = await applyAndroidContractSync(
      opts.androidRepo,
      opts.designRepo
    );
    const validators = await runDesignValidators(opts.designRepo);
    const prBody = formatSyncPrBody({
      diff,
      validators,
      androidCommit: latestCommit,
      updatedFiles,
    });
    if (opts.summaryOut) {
      fs.mkdirSync(path.dirname(opts.summaryOut), { recursive: true });
      fs.writeFileSync(opts.summaryOut, prBody, "utf8");
    }
    writeGithubOutput(opts.githubOutput, {
      changed: diff.changed ? "true" : "false",
      changed_count: diff.changedCount,
      validators_passed: validators.allPassed ? "true" : "false",
      skipped: "false",
    });
    console.log(
      `[sync-android-contracts] apply complete: ${
        diff.changedCount
      } contract(s) changed, validators=${
        validators.allPassed ? "PASS" : "FAIL"
      }.`
    );
    if (!validators.allPassed) {
      for (const err of [
        ...validators.contracts.errors,
        ...validators.catalog.errors,
        ...validators.androidTokens.errors,
      ]) {
        console.error(`  [VALIDATOR FAIL] ${err}`);
      }
      process.exit(1);
    }
    return;
  }

  // --check mode
  const diff = await diffAndroidContracts(opts.androidRepo, opts.designRepo);
  writeGithubOutput(opts.githubOutput, {
    changed: diff.changed ? "true" : "false",
    changed_count: diff.changedCount,
    skipped: "false",
  });
  if (diff.changed) {
    const body = formatSyncPrBody({
      diff,
      validators: null,
      androidCommit: latestCommit,
    });
    if (opts.summaryOut) {
      fs.mkdirSync(path.dirname(opts.summaryOut), { recursive: true });
      fs.writeFileSync(opts.summaryOut, body, "utf8");
    }
    console.error(
      `[sync-android-contracts] DRIFT DETECTED across ${diff.changedCount} contract(s).`
    );
    console.error(body);
    process.exit(1);
  }
  console.log(
    "[sync-android-contracts] OK: All seven contracts are in sync with Linkpoint-Android."
  );
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main().catch((err) => {
    console.error(`[sync-android-contracts] Error: ${err.message}`);
    process.exit(1);
  });
}
