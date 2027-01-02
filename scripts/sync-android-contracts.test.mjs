import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ANDROID_CONTRACT_REL_PATHS,
  applyAndroidContractSync,
  diffAndroidContracts,
  formatSyncPrBody,
  mergeSkinContracts,
  runDesignValidators,
  shouldSkipCommit,
} from "./sync-android-contracts.mjs";
import {
  computeSkinContractsHash,
  exportAndroidTokens,
  serializeAndroidTokenBundle,
} from "./export-android-tokens.mjs";
import { computeJsonContentHash } from "./sync-android.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

function copyFile(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function copyDirRecursive(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    const src = path.join(srcDir, entry.name);
    const dst = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(src, dst);
    } else {
      fs.copyFileSync(src, dst);
    }
  }
}

async function createTempRepos() {
  const tmpRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), "sync-android-contracts-")
  );
  const designRoot = path.join(tmpRoot, "linkpoint-design");
  const androidRoot = path.join(tmpRoot, "Linkpoint-Android");

  // Copy minimal linkpoint-design tree needed for exporters + validators
  copyDirRecursive(path.join(REPO_ROOT, "docs"), path.join(designRoot, "docs"));
  copyDirRecursive(
    path.join(REPO_ROOT, "schemas"),
    path.join(designRoot, "schemas")
  );
  copyFile(
    path.join(REPO_ROOT, "scripts", "theme-catalog-overlay.json"),
    path.join(designRoot, "scripts", "theme-catalog-overlay.json")
  );

  // Seed Android repo with exact in-sync copies of all 7 contracts
  const exportedTokens = await exportAndroidTokens({
    repoRoot: designRoot,
    includeAndroidOverrides: true,
    sourceCommit: "0123456789abcdef0123456789abcdef01234567",
  });
  const tokensPath = path.join(
    androidRoot,
    ANDROID_CONTRACT_REL_PATHS.canonicalTokens
  );
  fs.mkdirSync(path.dirname(tokensPath), { recursive: true });
  fs.writeFileSync(
    tokensPath,
    serializeAndroidTokenBundle(exportedTokens),
    "utf8"
  );

  const designIcons = JSON.parse(
    fs.readFileSync(
      path.join(designRoot, "docs", "icon-registry.v1.json"),
      "utf8"
    )
  );
  writeJson(path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.iconRegistry), {
    ...designIcons,
    sourceCommit: "0123456789abcdef0123456789abcdef01234567",
    contentHash: computeJsonContentHash(designIcons),
  });

  const designSkins = JSON.parse(
    fs.readFileSync(
      path.join(designRoot, "docs", "skin-contracts.v1.json"),
      "utf8"
    )
  );
  writeJson(path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.skinContracts), {
    ...designSkins,
    sourceCommit: "0123456789abcdef0123456789abcdef01234567",
    contentHash: computeSkinContractsHash(designSkins),
  });

  const designSkinsV2 = JSON.parse(
    fs.readFileSync(
      path.join(designRoot, "docs", "skin-contracts.v2.json"),
      "utf8"
    )
  );
  writeJson(
    path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.skinContractsV2),
    {
      ...designSkinsV2,
      sourceCommit: "0123456789abcdef0123456789abcdef01234567",
      contentHash: computeSkinContractsHash(designSkinsV2),
      sourceContentHash: computeSkinContractsHash(designSkinsV2),
    }
  );

  const designCatalog = JSON.parse(
    fs.readFileSync(
      path.join(designRoot, "docs", "screen-catalog.json"),
      "utf8"
    )
  );
  writeJson(path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.screenCatalog), {
    ...designCatalog,
    sourceCommit: "0123456789abcdef0123456789abcdef01234567",
    contentHash: computeJsonContentHash(designCatalog),
  });

  const designNav = JSON.parse(
    fs.readFileSync(
      path.join(designRoot, "docs", "navigation-taxonomy.v1.json"),
      "utf8"
    )
  );
  writeJson(
    path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.navigationTaxonomy),
    {
      ...designNav,
      sourceCommit: "0123456789abcdef0123456789abcdef01234567",
      contentHash: computeJsonContentHash(designNav),
    }
  );

  const designDeclutter = JSON.parse(
    fs.readFileSync(
      path.join(designRoot, "docs", "declutter-contracts.v1.json"),
      "utf8"
    )
  );
  writeJson(
    path.join(androidRoot, ANDROID_CONTRACT_REL_PATHS.declutterContracts),
    {
      ...designDeclutter,
      sourceCommit: "0123456789abcdef0123456789abcdef01234567",
      contentHash: computeJsonContentHash(designDeclutter),
      sourceContentHash: computeJsonContentHash(designDeclutter),
    }
  );

  return { tmpRoot, designRoot, androidRoot };
}

describe("sync-android-contracts", () => {
  it("skips bot-authored and mirror-refresh commits to prevent echo loops", () => {
    assert.equal(
      shouldSkipCommit({
        author: "github-actions[bot]",
        subject: "chore: update contracts",
      }).skip,
      true
    );
    assert.equal(
      shouldSkipCommit({
        author: "Kaleaon",
        subject:
          "chore(tokens): sync skin-contracts.v1.json from upstream linkpoint-design",
      }).skip,
      true
    );
    assert.equal(
      shouldSkipCommit({
        author: "Kaleaon",
        subject: "Merge pull request #7922 from Kaleaon/fix/something",
      }).skip,
      true
    );
    assert.equal(
      shouldSkipCommit({
        author: "Kaleaon",
        subject: "feat(ui): add ParcelAudioMetricsScreen and telemetry icon",
      }).skip,
      false
    );
  });

  it("reports zero drift when all seven contracts match", async () => {
    const { tmpRoot, designRoot, androidRoot } = await createTempRepos();
    try {
      const diff = await diffAndroidContracts(androidRoot, designRoot);
      assert.equal(diff.changed, false);
      assert.equal(diff.changedCount, 0);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("captures synthetic Android additions across icons, screens, and navigation taxonomy and passes validators", async () => {
    const { tmpRoot, designRoot, androidRoot } = await createTempRepos();
    try {
      // 1. Add a synthetic icon to Android icon-registry.v1.json
      const aIconsPath = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.iconRegistry
      );
      const aIcons = JSON.parse(fs.readFileSync(aIconsPath, "utf8"));
      aIcons.icons.push({
        key: "world.synthetic_beacon",
        lucide: "radio",
        lucideComponent: "Radio",
        semanticRole: "status",
        usage: "data",
        description: "Synthetic beacon icon for upstream contract sync test",
        strokeGuidance: {
          defaultStrokeWidth: 2,
          opticalSizeDp: 24,
          mirrorInRtl: false,
        },
        androidMaterial: {
          family: "Filled",
          name: "Sensors",
          autoMirrored: false,
        },
        androidDrawable: null,
        appleSfSymbol: {
          name: "dot.radiowaves.left.and.right",
          renderingMode: "monochrome",
          minIosVersion: "16.0",
          mirrorsInRtl: false,
          requiresExplicitRtlFlip: false,
        },
      });
      writeJson(aIconsPath, aIcons);

      // 1b. Update skin-contracts.v2.json description on Android to verify 6th contract sync
      const aSkinsV2Path = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.skinContractsV2
      );
      const aSkinsV2 = JSON.parse(fs.readFileSync(aSkinsV2Path, "utf8"));
      aSkinsV2.metadata.description = `${aSkinsV2.metadata.description} (synthetic sync check)`;
      writeJson(aSkinsV2Path, aSkinsV2);

      // 2. Add a synthetic Android-only unmodeled screen
      const aCatalogPath = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.screenCatalog
      );
      const aCatalog = JSON.parse(fs.readFileSync(aCatalogPath, "utf8"));
      aCatalog.androidUnmodeledScreens.push({
        id: "SyntheticBeaconScreen",
        label: "Synthetic Beacon",
        sourceKind: "standalone-screen",
        androidSource: "SyntheticBeaconScreen.kt",
        tier: "tooling",
        category: "World and Assets",
        platforms: ["android"],
        status: "android-only",
        subViews: [],
        summary: "Synthetic test screen for upstream contract sync.",
      });
      writeJson(aCatalogPath, aCatalog);

      // 3. Add a synthetic Android-only More hub destination
      const aNavPath = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.navigationTaxonomy
      );
      const aNav = JSON.parse(fs.readFileSync(aNavPath, "utf8"));
      aNav.moreHubDestinations.push({
        id: "SYNTHETIC_BEACON",
        label: "Synthetic Beacon",
        category: "World and Assets",
        platforms: ["android"],
        requiresDeveloperMode: false,
      });
      writeJson(aNavPath, aNav);

      // 4. Update declutter-contracts.v1.json description on Android to verify 7th contract sync
      const aDeclutterPath = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.declutterContracts
      );
      const aDeclutter = JSON.parse(fs.readFileSync(aDeclutterPath, "utf8"));
      aDeclutter.description = `${aDeclutter.description} (synthetic sync check)`;
      writeJson(aDeclutterPath, aDeclutter);

      const { diff, updatedFiles } = await applyAndroidContractSync(
        androidRoot,
        designRoot
      );
      assert.equal(diff.changed, true);
      assert.equal(diff.changedCount, 5);
      assert.equal(diff.contracts.skinContractsV2.changed, true);
      assert.equal(diff.contracts.declutterContracts.changed, true);
      assert.deepEqual(diff.contracts.iconRegistry.addedIcons, [
        "world.synthetic_beacon",
      ]);
      assert.equal(diff.contracts.screenCatalog.addedScreens.length, 1);
      assert.equal(
        diff.contracts.navigationTaxonomy.addedDestinations.length,
        1
      );
      assert.ok(updatedFiles.includes("docs/icon-registry.v1.json"));
      assert.ok(updatedFiles.includes("docs/skin-contracts.v2.json"));
      assert.ok(updatedFiles.includes("docs/screen-catalog.json"));
      assert.ok(updatedFiles.includes("docs/navigation-taxonomy.v1.json"));
      assert.ok(updatedFiles.includes("docs/shared/navigationTaxonomy.js"));
      assert.ok(updatedFiles.includes("docs/declutter-contracts.v1.json"));

      const validators = await runDesignValidators(designRoot);
      assert.equal(
        validators.allPassed,
        true,
        `Expected validators to pass after sync:\n${JSON.stringify(
          validators,
          null,
          2
        )}`
      );

      const prBody = formatSyncPrBody({
        diff,
        validators,
        androidCommit: {
          sha: "abcdef1234567890abcdef1234567890abcdef12",
          author: "Kaleaon",
          subject: "feat(ui): add SyntheticBeaconScreen",
        },
        updatedFiles,
      });
      assert.match(prBody, /Automated Upstream Android Contract Sync/);
      assert.match(prBody, /skin-contracts\.v2\.json/);
      assert.match(prBody, /declutter-contracts\.v1\.json/);
      assert.match(prBody, /validate:contracts.*PASS/);
      assert.match(prBody, /check:catalog.*PASS/);
      assert.match(prBody, /validate:android-tokens.*PASS/);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("syncs skin-contracts.v2.json and declutter-contracts.v1.json changes while preserving upstream declutter sections", async () => {
    const { tmpRoot, designRoot, androidRoot } = await createTempRepos();
    try {
      const aSkinV2Path = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.skinContractsV2
      );
      const aSkinV2 = JSON.parse(fs.readFileSync(aSkinV2Path, "utf8"));
      aSkinV2.metadata.description = `${aSkinV2.metadata.description} (synced)`;
      writeJson(aSkinV2Path, aSkinV2);

      const aDeclutterPath = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.declutterContracts
      );
      const aDeclutter = JSON.parse(fs.readFileSync(aDeclutterPath, "utf8"));
      // Simulate an Android snapshot that omits upstream-only wearableHud while updating description
      delete aDeclutter.wearableHud;
      aDeclutter.description = `${aDeclutter.description} (synced)`;
      writeJson(aDeclutterPath, aDeclutter);

      const { diff, updatedFiles } = await applyAndroidContractSync(
        androidRoot,
        designRoot
      );
      assert.equal(diff.changed, true);
      assert.equal(diff.changedCount, 2);
      assert.equal(diff.contracts.skinContractsV2.changed, true);
      assert.equal(diff.contracts.declutterContracts.changed, true);
      assert.ok(updatedFiles.includes("docs/skin-contracts.v2.json"));
      assert.ok(updatedFiles.includes("docs/declutter-contracts.v1.json"));

      const syncedDeclutter = JSON.parse(
        fs.readFileSync(
          path.join(designRoot, "docs", "declutter-contracts.v1.json"),
          "utf8"
        )
      );
      assert.ok(
        syncedDeclutter.wearableHud,
        "Expected upstream-only wearableHud section to be preserved during sync"
      );

      const validators = await runDesignValidators(designRoot);
      assert.equal(
        validators.allPassed,
        true,
        `Expected validators to pass after v2 + declutter sync:\n${JSON.stringify(
          validators,
          null,
          2
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("mergeSkinContracts deterministically merges enums, navChrome, surfaceTreatments, shaders, metadata, and versions without leaking provenance", () => {
    const designDoc = {
      $schema: "https://example.test/skin-contracts-schema.v1.json",
      schemaVersion: 2,
      metadata: {
        id: "skin-test",
        version: "1.10.0",
        description: "Design description",
        references: {
          sharedRef: "docs/shared.json",
          designOnlyRef: "docs/design-only.json",
        },
      },
      shaders: {
        SHARED_SHADER: {
          id: "SHARED_SHADER",
          minApiLevel: 33,
          wearablePolicy: { enabledOnWearable: false },
          uniforms: [
            { name: "uTint", glslType: "float4", description: "design tint" },
            {
              name: "uDesignOnly",
              glslType: "float",
              description: "design uniform",
            },
          ],
          derivedBounds: {
            sharedBound: 1,
            designOnlyBound: 42,
          },
        },
        DESIGN_ONLY_SHADER: {
          id: "DESIGN_ONLY_SHADER",
          minApiLevel: 33,
          uniforms: [],
        },
      },
      navChrome: [
        { name: "BOTTOM_DOCK", description: "design dock" },
        { name: "DESIGN_ONLY_NAV", description: "design only nav" },
      ],
      surfaceTreatments: [
        { name: "STANDARD", description: "design standard" },
        { name: "DESIGN_ONLY_SURFACE", description: "design only surface" },
      ],
      chromeEnums: {
        PresetGroupHeaderIndicator: [
          { name: "SOFT_BADGE_DOT", description: "design dot" },
          { name: "ART_DECO_DIAMOND", description: "design diamond" },
        ],
        DesignOnlyGroup: [
          { name: "DESIGN_ONLY_VALUE", description: "only in design" },
        ],
      },
      designOnlySection: { enabled: true },
    };

    const androidDoc = {
      $schema: "https://example.test/skin-contracts-schema.v1.json",
      schemaVersion: 1,
      sourceCommit: "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
      contentHash: "sha256:0000",
      sourceContentHash: "sha256:1111",
      metadata: {
        id: "skin-test",
        version: "1.2.0",
        description: "Android updated description",
        references: {
          sharedRef: "docs/shared-updated.json",
          androidOnlyRef: "app/AndroidOnly.kt",
        },
      },
      shaders: {
        SHARED_SHADER: {
          id: "SHARED_SHADER",
          minApiLevel: 34,
          uniforms: [
            { name: "uTint", glslType: "float4", description: "android tint" },
            {
              name: "uAndroidOnly",
              glslType: "float",
              description: "android uniform",
            },
          ],
          derivedBounds: {
            sharedBound: 2,
          },
        },
      },
      navChrome: [
        { name: "BOTTOM_DOCK", description: "android dock" },
        { name: "ANDROID_ONLY_NAV", description: "android only nav" },
      ],
      surfaceTreatments: [
        { name: "STANDARD", description: "android standard" },
        { name: "ANDROID_ONLY_SURFACE", description: "android only surface" },
      ],
      chromeEnums: {
        PresetGroupHeaderIndicator: [
          { name: "SOFT_BADGE_DOT", description: "android dot" },
          { name: "ANDROID_NEW_INDICATOR", description: "android indicator" },
        ],
      },
      androidOnlySection: { active: true },
    };

    const first = mergeSkinContracts(designDoc, androidDoc);
    const second = mergeSkinContracts(designDoc, androidDoc);
    assert.deepEqual(first, second);

    const { merged, retainedDesignEntries } = first;
    assert.equal("sourceCommit" in merged, false);
    assert.equal("contentHash" in merged, false);
    assert.equal("sourceContentHash" in merged, false);
    assert.equal(merged.schemaVersion, 2);
    assert.equal(merged.metadata.version, "1.10.0");
    assert.equal(merged.metadata.description, "Android updated description");
    assert.equal(
      merged.metadata.references.sharedRef,
      "docs/shared-updated.json"
    );
    assert.equal(
      merged.metadata.references.designOnlyRef,
      "docs/design-only.json"
    );
    assert.equal(
      merged.metadata.references.androidOnlyRef,
      "app/AndroidOnly.kt"
    );

    assert.deepEqual(
      merged.chromeEnums.PresetGroupHeaderIndicator.map((e) => e.name),
      ["SOFT_BADGE_DOT", "ANDROID_NEW_INDICATOR", "ART_DECO_DIAMOND"]
    );
    assert.deepEqual(
      merged.chromeEnums.DesignOnlyGroup.map((e) => e.name),
      ["DESIGN_ONLY_VALUE"]
    );
    assert.deepEqual(
      merged.navChrome.map((e) => e.name),
      ["BOTTOM_DOCK", "ANDROID_ONLY_NAV", "DESIGN_ONLY_NAV"]
    );
    assert.deepEqual(
      merged.surfaceTreatments.map((e) => e.name),
      ["STANDARD", "ANDROID_ONLY_SURFACE", "DESIGN_ONLY_SURFACE"]
    );
    assert.deepEqual(merged.shaders.SHARED_SHADER.wearablePolicy, {
      enabledOnWearable: false,
    });
    assert.equal(merged.shaders.SHARED_SHADER.minApiLevel, 34);
    assert.equal(merged.shaders.SHARED_SHADER.derivedBounds.sharedBound, 2);
    assert.equal(
      merged.shaders.SHARED_SHADER.derivedBounds.designOnlyBound,
      42
    );
    assert.deepEqual(
      merged.shaders.SHARED_SHADER.uniforms.map((u) => u.name),
      ["uTint", "uAndroidOnly", "uDesignOnly"]
    );
    assert.ok(merged.shaders.DESIGN_ONLY_SHADER);
    assert.deepEqual(merged.designOnlySection, { enabled: true });
    assert.deepEqual(merged.androidOnlySection, { active: true });

    assert.equal(retainedDesignEntries.chromeEnumValues, 1);
    assert.equal(retainedDesignEntries.chromeEnumGroups, 1);
    assert.equal(retainedDesignEntries.navChrome, 1);
    assert.equal(retainedDesignEntries.surfaceTreatments, 1);
    assert.equal(retainedDesignEntries.shaders, 1);
    assert.equal(retainedDesignEntries.metadataReferences, 1);
    assert.equal(retainedDesignEntries.topLevelSections, 1);
    assert.ok(retainedDesignEntries.shaderFields >= 3);
    assert.ok(retainedDesignEntries.total >= 10);
  });

  it("reports zero drift for design-ahead skin-contracts.v1.json when Android omits ART_DECO_DIAMOND", async () => {
    const { tmpRoot, designRoot, androidRoot } = await createTempRepos();
    try {
      const aSkinsPath = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.skinContracts
      );
      const aSkins = JSON.parse(fs.readFileSync(aSkinsPath, "utf8"));
      // Simulate Linkpoint-Android behind linkpoint-design PR #381 (missing ART_DECO_DIAMOND and older version)
      aSkins.chromeEnums.PresetGroupHeaderIndicator =
        aSkins.chromeEnums.PresetGroupHeaderIndicator.filter(
          (entry) => entry.name !== "ART_DECO_DIAMOND"
        );
      aSkins.metadata.version = "1.0.0";
      writeJson(aSkinsPath, aSkins);

      const diff = await diffAndroidContracts(androidRoot, designRoot);
      assert.equal(diff.contracts.skinContracts.changed, false);
      assert.equal(diff.changed, false);
      assert.equal(diff.changedCount, 0);
      assert.equal(
        diff.contracts.skinContracts.retainedDesignEntries.chromeEnumValues,
        1
      );
      assert.equal(
        diff.contracts.skinContracts.mergedHash,
        diff.contracts.skinContracts.designHash
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("preserves design-only v1 enum values and wearablePolicy during concurrent Android skin-contracts.v1.json additions", async () => {
    const { tmpRoot, designRoot, androidRoot } = await createTempRepos();
    try {
      const aSkinsPath = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.skinContracts
      );
      const aSkins = JSON.parse(fs.readFileSync(aSkinsPath, "utf8"));
      // Simulate Android missing design-ahead ART_DECO_DIAMOND and shader wearablePolicy
      // while adding a concurrent Android shader uniform detail and a new enum value.
      aSkins.chromeEnums.PresetGroupHeaderIndicator =
        aSkins.chromeEnums.PresetGroupHeaderIndicator.filter(
          (entry) => entry.name !== "ART_DECO_DIAMOND"
        );
      delete aSkins.shaders.REFRACTIVE_GLASS_AGSL.wearablePolicy;
      aSkins.shaders.REFRACTIVE_GLASS_AGSL.uniforms.push({
        name: "uChromaticShift",
        glslType: "float",
        unit: "ratio",
        min: 0,
        max: 1,
        default: 0.15,
        description: "Synthetic Android chromatic edge shift multiplier.",
      });
      aSkins.chromeEnums.PresetGroupHeaderIndicator.push({
        name: "SYNTHETIC_ANDROID_INDICATOR",
        description: "Synthetic Android-added preset group header indicator.",
      });
      writeJson(aSkinsPath, aSkins);

      const { diff, updatedFiles } = await applyAndroidContractSync(
        androidRoot,
        designRoot
      );
      assert.equal(diff.changed, true);
      assert.equal(diff.contracts.skinContracts.changed, true);
      assert.ok(updatedFiles.includes("docs/skin-contracts.v1.json"));
      assert.ok(
        diff.contracts.skinContracts.retainedDesignEntries.chromeEnumValues >= 1
      );
      assert.ok(
        diff.contracts.skinContracts.retainedDesignEntries.shaderFields >= 1
      );

      const syncedSkins = JSON.parse(
        fs.readFileSync(
          path.join(designRoot, "docs", "skin-contracts.v1.json"),
          "utf8"
        )
      );
      assert.equal("sourceCommit" in syncedSkins, false);
      assert.equal("contentHash" in syncedSkins, false);
      assert.equal("sourceContentHash" in syncedSkins, false);
      assert.ok(
        syncedSkins.chromeEnums.PresetGroupHeaderIndicator.some(
          (entry) => entry.name === "ART_DECO_DIAMOND"
        ),
        "Expected ART_DECO_DIAMOND to be retained"
      );
      assert.ok(
        syncedSkins.chromeEnums.PresetGroupHeaderIndicator.some(
          (entry) => entry.name === "SYNTHETIC_ANDROID_INDICATOR"
        ),
        "Expected Android-added PresetGroupHeaderIndicator entry to be merged"
      );
      assert.ok(
        syncedSkins.shaders.REFRACTIVE_GLASS_AGSL.wearablePolicy,
        "Expected nested wearablePolicy to be preserved"
      );
      assert.ok(
        syncedSkins.shaders.REFRACTIVE_GLASS_AGSL.uniforms.some(
          (u) => u.name === "uChromaticShift"
        ),
        "Expected Android-added shader uniform to be merged"
      );

      const validators = await runDesignValidators(designRoot);
      assert.equal(
        validators.allPassed,
        true,
        `Expected validators to pass after concurrent v1 merge:\n${JSON.stringify(
          validators,
          null,
          2
        )}`
      );

      const prBody = formatSyncPrBody({
        diff,
        validators,
        updatedFiles,
      });
      assert.match(
        prBody,
        new RegExp(diff.contracts.skinContracts.mergedHash.slice(0, 19))
      );
      assert.match(prBody, /design-only entr(y|ies) retained/);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("reports zero drift for design-ahead skin-contracts.v2.json and preserves v2 top-level sections during concurrent Android updates", async () => {
    const { tmpRoot, designRoot, androidRoot } = await createTempRepos();
    try {
      const aSkinsV2Path = path.join(
        androidRoot,
        ANDROID_CONTRACT_REL_PATHS.skinContractsV2
      );
      const aSkinsV2 = JSON.parse(fs.readFileSync(aSkinsV2Path, "utf8"));
      // 1. Design-ahead only: Android omits adaptiveLayouts, tokenSchemaV7 ref, and an enum value.
      delete aSkinsV2.adaptiveLayouts;
      delete aSkinsV2.metadata.references.tokenSchemaV7;
      const omittedEnum = aSkinsV2.chromeEnums.PreviewCardChrome.pop();
      aSkinsV2.metadata.version = "1.9.0";
      writeJson(aSkinsV2Path, aSkinsV2);

      const designAheadDiff = await diffAndroidContracts(
        androidRoot,
        designRoot
      );
      assert.equal(designAheadDiff.contracts.skinContractsV2.changed, false);
      assert.equal(designAheadDiff.changed, false);
      assert.equal(
        designAheadDiff.contracts.skinContractsV2.retainedDesignEntries
          .topLevelSections,
        1
      );
      assert.equal(
        designAheadDiff.contracts.skinContractsV2.retainedDesignEntries
          .metadataReferences,
        1
      );
      assert.equal(
        designAheadDiff.contracts.skinContractsV2.retainedDesignEntries
          .chromeEnumValues,
        1
      );

      // 2. Now add a genuine Android update while still omitting those design-only v2 entries.
      aSkinsV2.metadata.description = `${aSkinsV2.metadata.description} (android concurrent update)`;
      writeJson(aSkinsV2Path, aSkinsV2);

      const { diff, updatedFiles } = await applyAndroidContractSync(
        androidRoot,
        designRoot
      );
      assert.equal(diff.changed, true);
      assert.equal(diff.contracts.skinContractsV2.changed, true);
      assert.ok(updatedFiles.includes("docs/skin-contracts.v2.json"));

      const syncedV2 = JSON.parse(
        fs.readFileSync(
          path.join(designRoot, "docs", "skin-contracts.v2.json"),
          "utf8"
        )
      );
      assert.equal(syncedV2.metadata.version, "2.0.0");
      assert.match(syncedV2.metadata.description, /android concurrent update/);
      assert.ok(
        syncedV2.adaptiveLayouts,
        "Expected design-only v2 top-level section adaptiveLayouts to be preserved"
      );
      assert.ok(
        syncedV2.metadata.references.tokenSchemaV7,
        "Expected design-only v2 metadata.references.tokenSchemaV7 to be preserved"
      );
      assert.ok(
        syncedV2.chromeEnums.PreviewCardChrome.some(
          (entry) => entry.name === omittedEnum.name
        ),
        `Expected design-only PreviewCardChrome value ${omittedEnum.name} to be preserved`
      );
      assert.equal("sourceCommit" in syncedV2, false);
      assert.equal("contentHash" in syncedV2, false);
      assert.equal("sourceContentHash" in syncedV2, false);

      const validators = await runDesignValidators(designRoot);
      assert.equal(
        validators.allPassed,
        true,
        `Expected validators to pass after concurrent v2 merge:\n${JSON.stringify(
          validators,
          null,
          2
        )}`
      );

      const prBody = formatSyncPrBody({
        diff,
        validators,
        updatedFiles,
      });
      assert.match(
        prBody,
        new RegExp(diff.contracts.skinContractsV2.mergedHash.slice(0, 19))
      );
      assert.match(prBody, /design-only entr(y|ies) retained/);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
