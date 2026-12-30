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
    const tmpRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-catalog-parity-")
    );
    try {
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
      ];
      for (const rel of filesToCopy) {
        copyFileIntoTmp(tmpRoot, rel);
      }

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
    const tmpRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-taxonomy-contract-")
    );
    try {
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
        "docs/react/src/screens/MoreHub.jsx",
        "docs/react/src/theme/constants.js",
        "docs/react/src/theme/layouts.js",
        "docs/react/src/theme/palettes.js",
        "docs/react/src/data/content.js",
      ];
      for (const rel of filesToCopy) {
        copyFileIntoTmp(tmpRoot, rel);
      }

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
});
