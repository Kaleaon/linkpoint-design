import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  validateScreenCatalog,
  validateAndroidOverlays,
  validateAndroidSubViewParity,
  extractAndroidRouteManifest,
} from "./validate-screen-catalog.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

function copyFileIntoTmp(tmpRoot, relPath) {
  const src = path.join(REPO_ROOT, relPath);
  const dst = path.join(tmpRoot, relPath);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function createTempRepoCopy() {
  const tmpRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), "linkpoint-catalog-parity-")
  );
  const catalog = JSON.parse(
    fs.readFileSync(path.join(REPO_ROOT, "docs/screen-catalog.json"), "utf8")
  );
  const reactScreenFiles = [
    ...catalog.screens.map((s) => s.reactComponent),
    ...(catalog.extendedScreens || []).map((s) => s.reactComponent),
  ];
  const filesToCopy = [
    "docs/screen-catalog.json",
    "docs/screen-catalog.schema.json",
    "docs/android-overlay-allowlist.json",
    "docs/navigation-taxonomy.v1.json",
    "docs/shared/navigationTaxonomy.js",
    "docs/shared/constants.js",
    "docs/shared/layouts.js",
    "docs/shared/palettes.js",
    "docs/shared/themeRegistry.js",
    "docs/index.html",
    "docs/screen-inventory.md",
    "docs/mockup-to-react.yaml",
    "docs/react/src/components/ScreenBody.jsx",
    "docs/react/src/components/PivotHeader.jsx",
    "docs/react/src/components/WorldHudDrawerShell.jsx",
    "docs/react/src/components/CreativeStudioSheet.jsx",
    "docs/react/src/components/CommerceConfirmationModal.jsx",
    "docs/react/src/components/ContentReaderSheet.jsx",
    "docs/react/src/components/TopOverlayStack.jsx",
    "docs/react/src/screens/MoreHub.jsx",
    "docs/react/src/theme/constants.js",
    "docs/react/src/theme/layouts.js",
    "docs/react/src/theme/palettes.js",
    "docs/react/src/data/content.js",
    ...reactScreenFiles,
  ];
  for (const rel of new Set(filesToCopy)) {
    copyFileIntoTmp(tmpRoot, rel);
  }
  return tmpRoot;
}

describe("validate-screen-catalog parity validator", () => {
  it("passes on the live repository", async () => {
    const result = await validateScreenCatalog({ rootDir: REPO_ROOT });
    assert.equal(
      result.ok,
      true,
      `Expected live repo to pass parity validation, got:\n${result.errors.join(
        "\n"
      )}`
    );
  });

  it("fails when a route is added to ScreenBody.jsx without matching catalog, yaml, and inventory entries", async () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const sbPath = path.join(
        tmpRoot,
        "docs/react/src/components/ScreenBody.jsx"
      );
      const orig = fs.readFileSync(sbPath, "utf8");
      fs.writeFileSync(
        sbPath,
        orig.replace(
          '{!isLoading && norm && scr === "More" && <MoreHub />}',
          '{!isLoading && norm && scr === "More" && <MoreHub />}\n{!isLoading && norm && scr === "UndocumentedRoute" && <MoreHub />}'
        ),
        "utf8"
      );

      const result = await validateScreenCatalog({ rootDir: tmpRoot });
      assert.equal(result.ok, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('ScreenBody.jsx renders route "UndocumentedRoute"') &&
            e.includes("docs/screen-catalog.json")
        ),
        "Expected missing catalog entry error"
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('ScreenBody.jsx renders route "UndocumentedRoute"') &&
            e.includes("docs/mockup-to-react.yaml")
        ),
        "Expected missing mockup-to-react.yaml entry error"
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('ScreenBody.jsx renders route "UndocumentedRoute"') &&
            e.includes("docs/screen-inventory.md")
        ),
        "Expected missing screen-inventory.md entry error"
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when taxonomy omits defaultExpanded, expands System and Account by default, or omits requiresDeveloperMode", async () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const taxPath = path.join(tmpRoot, "docs/navigation-taxonomy.v1.json");
      const tax = JSON.parse(fs.readFileSync(taxPath, "utf8"));
      tax.moreCategories[2].defaultExpanded = true;
      delete tax.moreHubDestinations[0].requiresDeveloperMode;
      fs.writeFileSync(taxPath, JSON.stringify(tax, null, 2), "utf8");

      const result = await validateScreenCatalog({ rootDir: tmpRoot });
      assert.equal(result.ok, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes('"System and Account" must specify defaultExpanded: false')
        ),
        "Expected System and Account defaultExpanded error"
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes('must specify boolean "requiresDeveloperMode"')
        ),
        "Expected missing requiresDeveloperMode error"
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes(
            'docs/shared/navigationTaxonomy.js "moreCategories" drifts'
          )
        ),
        "Expected JS/JSON parity drift error"
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails in cross-repo manifest mode when a client manifest lists an unmodeled screen", async () => {
    const result = await validateScreenCatalog({
      rootDir: REPO_ROOT,
      androidManifest: {
        platform: "android",
        screens: [
          {
            id: "UNMODELED_SYNTHETIC_SCREEN",
            source: "UnmodeledSyntheticScreen.kt",
            ships: true,
          },
        ],
      },
    });
    assert.equal(result.ok, false);
    assert.ok(
      result.errors.some(
        (e) =>
          e.includes("Cross-repo (android)") &&
          e.includes("UNMODELED_SYNTHETIC_SCREEN") &&
          e.includes("missing from docs/screen-catalog.json")
      ),
      `Expected unmodeled client screen error, got: ${result.errors.join("\n")}`
    );
  });

  it("fails in cross-repo manifest mode when a client manifest detects a mistagged platform", async () => {
    const result = await validateScreenCatalog({
      rootDir: REPO_ROOT,
      appleManifest: {
        platform: "apple",
        screens: [
          {
            id: "PlanetScreen",
            source: "PlanetView.swift",
            ships: true,
          },
        ],
      },
    });
    assert.equal(result.ok, false);
    assert.ok(
      result.errors.some(
        (e) =>
          e.includes("Cross-repo (apple)") &&
          e.includes("PlanetScreen") &&
          e.includes('omits "apple"')
      ),
      `Expected mistagged platform error, got: ${result.errors.join("\n")}`
    );
  });

  it("passes in cross-repo manifest mode when Android and Apple manifests match the catalog", async () => {
    const result = await validateScreenCatalog({
      rootDir: REPO_ROOT,
      androidManifest: {
        platform: "android",
        screens: [
          { id: "ContactsScreen", source: "ContactsScreen.kt", ships: true },
          { id: "PlanetScreen", source: "PlanetScreen.kt", ships: true },
        ],
      },
      appleManifest: {
        platform: "apple",
        screens: [
          { id: "ContactsScreen", source: "ContactsView.swift", ships: true },
          { id: "PlanetScreen", source: null, ships: false },
        ],
      },
    });
    assert.equal(
      result.ok,
      true,
      `Expected matching manifests to pass, got:\n${result.errors.join("\n")}`
    );
  });

  it("fails when a canonical Apple screen omits appleSource or an appleOverlay references an unknown archetype", async () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const catPath = path.join(tmpRoot, "docs/screen-catalog.json");
      const cat = JSON.parse(fs.readFileSync(catPath, "utf8"));
      delete cat.screens[0].appleSource;
      cat.appleOverlays[0].archetype = "unknown-archetype";
      fs.writeFileSync(catPath, JSON.stringify(cat, null, 2), "utf8");

      const result = await validateScreenCatalog({ rootDir: tmpRoot });
      assert.equal(result.ok, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes("missing a valid appleSource Swift filename")
        ),
        `Expected missing appleSource error, got: ${result.errors.join("\n")}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes('references unknown archetype "unknown-archetype"')
        ),
        `Expected unknown appleOverlay archetype error, got: ${result.errors.join(
          "\n"
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails Android overlay validation when an overlay source file is missing or bypasses its archetype", () => {
    const tmpAndroid = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-android-stub-")
    );
    try {
      const uiDir = path.join(
        tmpAndroid,
        "feature-inventory/src/main/kotlin/app/linkpoint/viewer/ui"
      );
      fs.mkdirSync(uiDir, { recursive: true });
      fs.writeFileSync(
        path.join(uiDir, "BadReaderSheet.kt"),
        "package app.linkpoint.viewer.ui\nfun BadReaderSheet() { ThemedDialog() }\n",
        "utf8"
      );
      fs.writeFileSync(
        path.join(uiDir, "BadStudioSheet.kt"),
        "package app.linkpoint.viewer.ui\nfun BadStudioSheet() { ThemedDialog() }\n",
        "utf8"
      );
      fs.writeFileSync(
        path.join(uiDir, "GoodReaderSheet.kt"),
        "package app.linkpoint.viewer.ui\nfun GoodReaderSheet() { ThemedBottomSheet(archetype = AdaptiveSheetArchetype.CONTENT_READER) }\n",
        "utf8"
      );

      const stubCatalog = {
        androidOverlays: [
          {
            id: "missing-sheet",
            androidSource: "DoesNotExist.kt",
            archetype: "content-reader-sheet",
          },
          {
            id: "bad-reader",
            androidSource: "BadReaderSheet.kt",
            archetype: "content-reader-sheet",
          },
          {
            id: "bad-studio",
            androidSource: "BadStudioSheet.kt",
            archetype: "creative-studio-sheet",
          },
          {
            id: "good-reader",
            androidSource: "GoodReaderSheet.kt",
            archetype: "content-reader-sheet",
          },
        ],
      };

      const errors = validateAndroidOverlays(tmpAndroid, stubCatalog);
      assert.ok(
        errors.some((e) =>
          e.includes('missing androidSource "DoesNotExist.kt"')
        ),
        `Expected missing androidSource error, got: ${errors.join("\n")}`
      );
      assert.ok(
        errors.some((e) =>
          e.includes(
            'content-reader-sheet overlay "bad-reader" (BadReaderSheet.kt) must use AdaptiveSheetArchetype.CONTENT_READER'
          )
        ),
        `Expected CONTENT_READER archetype error, got: ${errors.join("\n")}`
      );
      assert.ok(
        errors.some((e) =>
          e.includes(
            'creative-studio-sheet overlay "bad-studio" (BadStudioSheet.kt) must use AdaptiveSheetArchetype.CREATIVE_STUDIO or LocalAdaptiveSheetSpec'
          )
        ),
        `Expected CREATIVE_STUDIO archetype error, got: ${errors.join("\n")}`
      );
      assert.equal(
        errors.some((e) => e.includes("good-reader")),
        false,
        "Expected good-reader to pass"
      );
    } finally {
      fs.rmSync(tmpAndroid, { recursive: true, force: true });
    }
  });

  it("fails Android CSUB parity validation when ScreenSubViewRegistry drifts or omits SCREEN_TELEPORT", () => {
    const tmpAndroid = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-android-csub-")
    );
    try {
      const hostDir = path.join(
        tmpAndroid,
        "viewer-host/src/main/kotlin/app/linkpoint/viewer"
      );
      fs.mkdirSync(hostDir, { recursive: true });
      fs.writeFileSync(
        path.join(hostDir, "ScreenSubViewRegistry.kt"),
        `package app.linkpoint.viewer
class ScreenSubViewRegistry {
  companion object {
    val LIVE_SHELL_SCREENS: Set<String> = linkedSetOf(
      SCREEN_CHAT,
    )
    val CSUB: Map<String, List<SubViewEntry>> = linkedMapOf(
      SCREEN_PEOPLE to listOf(
        SubViewEntry(id = "all"),
        SubViewEntry(id = "online"),
        SubViewEntry(id = "nearby"),
      ),
    )
  }
}
`,
        "utf8"
      );

      const liveCatalog = JSON.parse(
        fs.readFileSync(
          path.join(REPO_ROOT, "docs/screen-catalog.json"),
          "utf8"
        )
      );
      const errors = validateAndroidSubViewParity(tmpAndroid, liveCatalog);
      assert.ok(
        errors.some((e) =>
          e.includes("LIVE_SHELL_SCREENS must include SCREEN_TELEPORT")
        ),
        `Expected SCREEN_TELEPORT error, got: ${errors.join("\n")}`
      );
      assert.ok(
        errors.some(
          (e) =>
            e.includes('subViews for "Friends"') && e.includes("SCREEN_PEOPLE")
        ),
        `Expected Friends CSUB drift error, got: ${errors.join("\n")}`
      );
    } finally {
      fs.rmSync(tmpAndroid, { recursive: true, force: true });
    }
  });

  it("fails when a canonical Android screen omits androidSource or index.html meta counts drift", async () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const catPath = path.join(tmpRoot, "docs/screen-catalog.json");
      const cat = JSON.parse(fs.readFileSync(catPath, "utf8"));
      delete cat.screens[0].androidSource;
      fs.writeFileSync(catPath, JSON.stringify(cat, null, 2), "utf8");

      const htmlPath = path.join(tmpRoot, "docs/index.html");
      const html = fs.readFileSync(htmlPath, "utf8");
      fs.writeFileSync(
        htmlPath,
        html.replace("5 overlay archetypes", "4 overlay archetypes"),
        "utf8"
      );

      const result = await validateScreenCatalog({ rootDir: tmpRoot });
      assert.equal(result.ok, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes("missing a valid androidSource Kotlin filename")
        ),
        `Expected missing androidSource error, got: ${result.errors.join("\n")}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes("overlay archetypes count (4) does not match expected 5")
        ),
        `Expected stale index.html meta count error, got: ${result.errors.join(
          "\n"
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("extracts core catalog.screens in extractAndroidRouteManifest and flags missing Kotlin files", () => {
    const tmpAndroid = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-android-manifest-")
    );
    try {
      const uiDir = path.join(
        tmpAndroid,
        "app/src/main/kotlin/app/linkpoint/viewer/ui"
      );
      fs.mkdirSync(uiDir, { recursive: true });
      fs.writeFileSync(
        path.join(uiDir, "ChatScreen.kt"),
        "package app.linkpoint.viewer.ui\nfun ChatScreen() {}\n",
        "utf8"
      );
      const stubCatalog = {
        screens: [
          {
            id: "Chat",
            platforms: ["android"],
            androidSource: "ChatScreen.kt",
          },
          {
            id: "Map",
            platforms: ["android"],
            androidSource: "MissingMapScreen.kt",
          },
        ],
        extendedScreens: [],
        androidUnmodeledScreens: [],
      };
      const manifest = extractAndroidRouteManifest(tmpAndroid, stubCatalog);
      const byId = new Map(manifest.screens.map((s) => [s.id, s]));
      assert.equal(byId.get("Chat")?.ships, true);
      assert.equal(byId.get("Map")?.ships, false);
    } finally {
      fs.rmSync(tmpAndroid, { recursive: true, force: true });
    }
  });

  it("fails reverse discovery in validateAndroidOverlays when an uncataloged *Sheet/*Overlay/*Dialog file exists under app/src/main/kotlin/", () => {
    const tmpAndroid = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-android-reverse-")
    );
    try {
      const uiDir = path.join(
        tmpAndroid,
        "app/src/main/kotlin/app/linkpoint/viewer/ui"
      );
      fs.mkdirSync(uiDir, { recursive: true });
      fs.writeFileSync(
        path.join(uiDir, "RegisteredSheet.kt"),
        "package app.linkpoint.viewer.ui\nfun RegisteredSheet() { ThemedBottomSheet(archetype = AdaptiveSheetArchetype.CONTENT_READER) }\n",
        "utf8"
      );
      fs.writeFileSync(
        path.join(uiDir, "AllowedOverlay.kt"),
        "package app.linkpoint.viewer.ui\nfun AllowedOverlay() {}\n",
        "utf8"
      );
      fs.writeFileSync(
        path.join(uiDir, "UncatalogedRogueDialog.kt"),
        "package app.linkpoint.viewer.ui\nfun UncatalogedRogueDialog() {}\n",
        "utf8"
      );

      const stubCatalog = {
        androidOverlays: [
          {
            id: "registered-sheet",
            androidSource: "RegisteredSheet.kt",
            archetype: "content-reader-sheet",
          },
        ],
      };
      const allowlist = {
        viewportAndHudPrimitives: [
          { androidSource: "AllowedOverlay.kt", reason: "HUD overlay" },
        ],
        legacyNonArchetypeOverlays: [],
      };

      const errors = validateAndroidOverlays(
        tmpAndroid,
        stubCatalog,
        null,
        allowlist
      );
      assert.ok(
        errors.some((e) =>
          e.includes('uncataloged Android overlay "UncatalogedRogueDialog.kt"')
        ),
        `Expected uncataloged overlay error, got: ${errors.join("\n")}`
      );
      assert.equal(
        errors.some((e) => e.includes("AllowedOverlay.kt")),
        false,
        "Allowlisted overlay should not fail"
      );
    } finally {
      fs.rmSync(tmpAndroid, { recursive: true, force: true });
    }
  });

  it("discovers uncataloged overlays under feature-*/src/main/kotlin/ and accepts delegated archetype hosts", () => {
    const tmpAndroid = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-android-feature-reverse-")
    );
    try {
      const appQrDir = path.join(
        tmpAndroid,
        "app/src/main/kotlin/app/linkpoint/viewer/ui/qr"
      );
      const featureUiDir = path.join(
        tmpAndroid,
        "feature-world-tools/src/main/kotlin/app/linkpoint/viewer/ui"
      );
      fs.mkdirSync(appQrDir, { recursive: true });
      fs.mkdirSync(featureUiDir, { recursive: true });

      fs.writeFileSync(
        path.join(appQrDir, "QrPairingSheet.kt"),
        "package app.linkpoint.viewer.ui.qr\nfun QrPairingSheet() { ThemedBottomSheet(archetype = AdaptiveSheetArchetype.CONTENT_READER) }\n",
        "utf8"
      );
      fs.writeFileSync(
        path.join(appQrDir, "ResidentPassSheet.kt"),
        "package app.linkpoint.viewer.ui.qr\nfun ResidentPassSheet() { QrPairingSheet() }\n",
        "utf8"
      );
      fs.writeFileSync(
        path.join(featureUiDir, "AllowedFeatureOverlay.kt"),
        "package app.linkpoint.viewer.ui\nfun AllowedFeatureOverlay() {}\n",
        "utf8"
      );
      fs.writeFileSync(
        path.join(featureUiDir, "UncatalogedFeatureSheet.kt"),
        "package app.linkpoint.viewer.ui\nfun UncatalogedFeatureSheet() {}\n",
        "utf8"
      );

      const stubCatalog = {
        androidOverlays: [
          {
            id: "qr-pairing-sheet",
            androidSource: "QrPairingSheet.kt",
            archetype: "content-reader-sheet",
          },
          {
            id: "resident-pass-sheet",
            androidSource: "ResidentPassSheet.kt",
            archetype: "content-reader-sheet",
          },
        ],
      };
      const allowlist = {
        viewportAndHudPrimitives: [
          {
            androidSource: "AllowedFeatureOverlay.kt",
            reason: "Feature HUD overlay",
          },
        ],
        legacyNonArchetypeOverlays: [],
      };

      const errors = validateAndroidOverlays(
        tmpAndroid,
        stubCatalog,
        null,
        allowlist
      );
      assert.ok(
        errors.some((e) =>
          e.includes('uncataloged Android overlay "UncatalogedFeatureSheet.kt"')
        ),
        `Expected uncataloged feature-module overlay error, got: ${errors.join(
          "\n"
        )}`
      );
      assert.equal(
        errors.some((e) => e.includes("AllowedFeatureOverlay.kt")),
        false,
        "Allowlisted feature-module overlay should not fail"
      );
      assert.equal(
        errors.some((e) => e.includes("ResidentPassSheet.kt")),
        false,
        "Delegated content-reader overlay should pass archetype check"
      );
    } finally {
      fs.rmSync(tmpAndroid, { recursive: true, force: true });
    }
  });

  it("fails standalone validation when an overlay appears in both screen-catalog.json and android-overlay-allowlist.json", async () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const allowlistPath = path.join(
        tmpRoot,
        "docs/android-overlay-allowlist.json"
      );
      const allowlist = JSON.parse(fs.readFileSync(allowlistPath, "utf8"));
      allowlist.legacyNonArchetypeOverlays.push({
        androidSource: "ResidentPassSheet.kt",
        reason: "Duplicate test entry",
      });
      fs.writeFileSync(
        allowlistPath,
        JSON.stringify(allowlist, null, 2),
        "utf8"
      );

      const result = await validateScreenCatalog({ rootDir: tmpRoot });
      assert.equal(result.ok, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("ResidentPassSheet.kt") &&
            e.includes("appears in both docs/screen-catalog.json")
        ),
        `Expected duplicate catalog/allowlist error, got: ${result.errors.join(
          "\n"
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
