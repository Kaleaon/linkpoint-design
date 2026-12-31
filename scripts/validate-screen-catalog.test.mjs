import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateScreenCatalog } from "./validate-screen-catalog.mjs";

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
    "docs/navigation-taxonomy.v1.json",
    "docs/shared/navigationTaxonomy.js",
    "docs/shared/layouts.js",
    "docs/shared/palettes.js",
    "docs/shared/themeRegistry.js",
    "docs/index.html",
    "docs/screen-inventory.md",
    "docs/mockup-to-react.yaml",
    "docs/react/src/components/ScreenBody.jsx",
    "docs/react/src/components/PivotHeader.jsx",
    "docs/react/src/components/WorldHudDrawer.jsx",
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
            id: "PERFORMANCE_DECK",
            source: "MoreScreens.kt",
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
          e.includes("PERFORMANCE_DECK") &&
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
});
