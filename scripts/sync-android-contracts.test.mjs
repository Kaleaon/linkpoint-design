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
});
