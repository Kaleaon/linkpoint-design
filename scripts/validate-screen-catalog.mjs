#!/usr/bin/env node
/**
 * Screen Catalog & Navigation Taxonomy Parity Validator (scripts/validate-screen-catalog.mjs)
 *
 * Validates:
 *   1. docs/screen-catalog.json against docs/screen-catalog.schema.json
 *   2. Parity between docs/screen-catalog.json, docs/index.html (SCREENS),
 *      docs/react/src/theme/constants.js (SCREEN_REGISTRY, CANONICAL_ROUTES, CSUB),
 *      docs/react/src/components/ScreenBody.jsx (rendered routes),
 *      docs/screen-inventory.md, and docs/mockup-to-react.yaml
 *   3. Parity between docs/navigation-taxonomy.v1.json, docs/shared/navigationTaxonomy.js,
 *      constants.js, content.js, PivotHeader.jsx, and MoreHub.jsx
 *   4. Presence of all 4 interactive overlay archetype reference views under docs/react/src/components/
 *
 * Usage:
 *   node scripts/validate-screen-catalog.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateJsonAgainstSchema } from "../tools/v2-schema-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, "..");

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    return false;
  }
  return a.every((v, i) => v === b[i]);
}

function extractIndexHtmlScreens(indexHtml) {
  const match = indexHtml.match(/const\s+SCREENS\s*=\s*(\[[^\]]*\])\s*;/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch (_) {
    return null;
  }
}

function extractScreenBodyRoutes(screenBodySrc) {
  const routes = new Set();
  const re = /\bscr\s*===\s*["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(screenBodySrc)) !== null) {
    routes.add(m[1]);
  }
  return Array.from(routes);
}

function extractInventoryTableScreens(inventoryMd) {
  const screens = new Set();
  const lines = inventoryMd.split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^\|\s*([^|]+?)\s*\|\s*`([A-Za-z0-9_]+\.jsx)`\s*\|/);
    if (m) {
      screens.add(m[1].trim());
    }
  }
  return Array.from(screens);
}

function extractMockupToReactScreens(yamlText) {
  const screens = new Map();
  const lines = yamlText.split(/\r?\n/);
  let inScreens = false;
  for (const line of lines) {
    if (/^\s{2}screens:\s*$/.test(line)) {
      inScreens = true;
      continue;
    }
    if (inScreens) {
      if (/^\s{2}[a-zA-Z0-9_]+:/.test(line) && !/^\s{4}/.test(line)) {
        break;
      }
      const m = line.match(
        /^\s{4}(?:"([^"]+)"|'([^']+)'|([^:]+)):\s*(docs\/react\/src\/screens\/[A-Za-z0-9_]+\.jsx)\s*$/
      );
      if (m) {
        const key = (m[1] || m[2] || m[3]).trim();
        screens.set(key, m[4].trim());
      }
    }
  }
  return screens;
}

export async function validateScreenCatalog({ rootDir = DEFAULT_ROOT } = {}) {
  const errors = [];

  const catalogPath = path.join(rootDir, "docs/screen-catalog.json");
  const schemaPath = path.join(rootDir, "docs/screen-catalog.schema.json");
  const taxonomyPath = path.join(rootDir, "docs/navigation-taxonomy.v1.json");
  const indexHtmlPath = path.join(rootDir, "docs/index.html");
  const inventoryMdPath = path.join(rootDir, "docs/screen-inventory.md");
  const yamlPath = path.join(rootDir, "docs/mockup-to-react.yaml");
  const screenBodyPath = path.join(
    rootDir,
    "docs/react/src/components/ScreenBody.jsx"
  );
  const constantsPath = path.join(rootDir, "docs/react/src/theme/constants.js");
  const contentPath = path.join(rootDir, "docs/react/src/data/content.js");
  const pivotHeaderPath = path.join(
    rootDir,
    "docs/react/src/components/PivotHeader.jsx"
  );
  const moreHubPath = path.join(rootDir, "docs/react/src/screens/MoreHub.jsx");
  const sharedTaxonomyPath = path.join(
    rootDir,
    "docs/shared/navigationTaxonomy.js"
  );

  // 1. Load & validate docs/screen-catalog.json against docs/screen-catalog.schema.json
  let catalog;
  let schema;
  try {
    catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  } catch (err) {
    errors.push(`Failed to read docs/screen-catalog.json: ${err.message}`);
    return { ok: false, errors };
  }
  try {
    schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  } catch (err) {
    errors.push(
      `Failed to read docs/screen-catalog.schema.json: ${err.message}`
    );
    return { ok: false, errors };
  }

  if (catalog.$schema !== schema.$id) {
    errors.push(
      `docs/screen-catalog.json: $schema (${catalog.$schema}) does not match schema $id (${schema.$id})`
    );
  }

  const schemaErrors = validateJsonAgainstSchema(catalog, schema);
  for (const err of schemaErrors) {
    errors.push(`docs/screen-catalog.json schema error: ${err}`);
  }

  // Verify exact counts and uniqueness
  const catalogScreenIds = catalog.screens.map((s) => s.id);
  const catalogScreenSet = new Set(catalogScreenIds);
  if (catalogScreenSet.size !== catalogScreenIds.length) {
    errors.push("docs/screen-catalog.json: duplicate screen IDs in screens[]");
  }
  if (catalog.screens.length !== 23) {
    errors.push(
      `docs/screen-catalog.json: expected 23 canonical screens (including More), found ${catalog.screens.length}`
    );
  }
  if (catalog.androidUnmodeledScreens.length !== 14) {
    errors.push(
      `docs/screen-catalog.json: expected 14 androidUnmodeledScreens, found ${catalog.androidUnmodeledScreens.length}`
    );
  }
  if (catalog.overlayArchetypes.length !== 5) {
    errors.push(
      `docs/screen-catalog.json: expected 5 overlayArchetypes, found ${catalog.overlayArchetypes.length}`
    );
  }
  if (catalog.androidOverlays.length !== 22) {
    errors.push(
      `docs/screen-catalog.json: expected 22 androidOverlays, found ${catalog.androidOverlays.length}`
    );
  }

  // Verify all 5 overlay archetype reference components exist
  const archetypeIds = new Set(catalog.overlayArchetypes.map((a) => a.id));
  for (const archetype of catalog.overlayArchetypes) {
    const absRef = path.join(rootDir, archetype.referenceComponent);
    if (!fs.existsSync(absRef)) {
      errors.push(
        `Missing overlay archetype reference component: ${archetype.referenceComponent}`
      );
    }
  }
  for (const overlay of catalog.androidOverlays) {
    if (!archetypeIds.has(overlay.archetype)) {
      errors.push(
        `docs/screen-catalog.json: overlay "${overlay.id}" references unknown archetype "${overlay.archetype}"`
      );
    }
  }

  // 2. Check parity with docs/index.html SCREENS
  const indexHtml = fs.readFileSync(indexHtmlPath, "utf8");
  const indexScreens = extractIndexHtmlScreens(indexHtml);
  if (!indexScreens) {
    errors.push("docs/index.html: unable to parse const SCREENS array");
  } else {
    const indexScreenSet = new Set(indexScreens);
    for (const id of catalogScreenIds) {
      if (!indexScreenSet.has(id)) {
        errors.push(
          `docs/index.html SCREENS is missing canonical route "${id}"`
        );
      }
    }
    for (const id of indexScreens) {
      if (!catalogScreenSet.has(id)) {
        errors.push(
          `docs/index.html SCREENS contains undocumented route "${id}"`
        );
      }
    }
  }

  // 3. Check parity with ScreenBody.jsx
  const screenBodySrc = fs.readFileSync(screenBodyPath, "utf8");
  const screenBodyRoutes = extractScreenBodyRoutes(screenBodySrc);
  const screenBodySet = new Set(screenBodyRoutes);
  const inventoryMd = fs.readFileSync(inventoryMdPath, "utf8");
  const inventoryScreens = new Set(extractInventoryTableScreens(inventoryMd));
  const yamlScreens = extractMockupToReactScreens(
    fs.readFileSync(yamlPath, "utf8")
  );

  for (const route of screenBodyRoutes) {
    if (!catalogScreenSet.has(route)) {
      errors.push(
        `ScreenBody.jsx renders route "${route}" which is missing from docs/screen-catalog.json`
      );
    }
    if (indexScreens && !indexScreens.includes(route)) {
      errors.push(
        `ScreenBody.jsx renders route "${route}" which is missing from docs/index.html SCREENS`
      );
    }
    if (!inventoryScreens.has(route)) {
      errors.push(
        `ScreenBody.jsx renders route "${route}" which is missing from docs/screen-inventory.md`
      );
    }
    if (!yamlScreens.has(route)) {
      errors.push(
        `ScreenBody.jsx renders route "${route}" which is missing from docs/mockup-to-react.yaml`
      );
    }
  }

  for (const s of catalog.screens) {
    if (!screenBodySet.has(s.id)) {
      errors.push(
        `docs/screen-catalog.json lists canonical route "${s.id}" not rendered in ScreenBody.jsx`
      );
    }
    if (!inventoryScreens.has(s.id)) {
      errors.push(
        `docs/screen-inventory.md table is missing canonical route "${s.id}"`
      );
    }
    if (yamlScreens.get(s.id) !== s.reactComponent) {
      errors.push(
        `docs/mockup-to-react.yaml mapping for "${s.id}" (${yamlScreens.get(
          s.id
        )}) does not match docs/screen-catalog.json (${s.reactComponent})`
      );
    }
  }

  // 4. Check parity with constants.js (SCREEN_REGISTRY, CANONICAL_ROUTES, CSUB)
  const constantsModule = await import(
    `${pathToFileURL(constantsPath).href}?t=${Date.now()}`
  );
  const {
    SCREEN_REGISTRY,
    CANONICAL_ROUTES,
    MORE_CATEGORIES,
    MORE_HUB_ID,
    CSUB,
  } = constantsModule;

  if (!Array.isArray(CANONICAL_ROUTES) || CANONICAL_ROUTES.length !== 23) {
    errors.push(
      `constants.js: CANONICAL_ROUTES must list all 23 canonical routes (found ${
        CANONICAL_ROUTES ? CANONICAL_ROUTES.length : "none"
      })`
    );
  } else {
    for (const id of catalogScreenIds) {
      if (!CANONICAL_ROUTES.includes(id)) {
        errors.push(`constants.js CANONICAL_ROUTES is missing "${id}"`);
      }
    }
  }

  const registryIds = new Set(SCREEN_REGISTRY.map((s) => s.id));
  for (const s of catalog.screens) {
    if (s.id === MORE_HUB_ID) continue;
    if (!registryIds.has(s.id)) {
      errors.push(`constants.js SCREEN_REGISTRY is missing "${s.id}"`);
    }
    const csubEntries = (CSUB[s.id] || []).map(([label, code]) => ({
      label,
      code,
    }));
    if (JSON.stringify(csubEntries) !== JSON.stringify(s.subViews)) {
      errors.push(
        `docs/screen-catalog.json subViews for "${s.id}" drift from constants.js CSUB`
      );
    }
  }

  // 5. Validate docs/navigation-taxonomy.v1.json and parity with shared/navigationTaxonomy.js,
  //    constants.js, content.js, PivotHeader.jsx, and MoreHub.jsx
  let taxonomy;
  try {
    taxonomy = JSON.parse(fs.readFileSync(taxonomyPath, "utf8"));
  } catch (err) {
    errors.push(
      `Failed to read docs/navigation-taxonomy.v1.json: ${err.message}`
    );
    return { ok: false, errors };
  }

  if (taxonomy.wideRailIds.length !== 6) {
    errors.push(
      `navigation-taxonomy.v1.json: expected 6 wideRailIds, found ${taxonomy.wideRailIds.length}`
    );
  }
  if (!arraysEqual(taxonomy.wideRailIds, taxonomy.compactTabIds)) {
    errors.push(
      "navigation-taxonomy.v1.json: wideRailIds must match compactTabIds"
    );
  }
  const wideRailIdSet = new Set(taxonomy.wideRailIds);
  const overlappingMoreIds = taxonomy.moreHubDestinations
    .filter((d) => wideRailIdSet.has(d.id))
    .map((d) => d.id);
  if (overlappingMoreIds.length > 0) {
    errors.push(
      `navigation-taxonomy.v1.json: wideRailIds must not overlap with moreHubDestinations (${overlappingMoreIds.join(
        ", "
      )})`
    );
  }
  if (taxonomy.compactTabIds.length !== 6) {
    errors.push(
      `navigation-taxonomy.v1.json: expected 6 compactTabIds, found ${taxonomy.compactTabIds.length}`
    );
  }
  if (taxonomy.compactPivotSections.length !== 5) {
    errors.push(
      `navigation-taxonomy.v1.json: expected 5 compactPivotSections, found ${taxonomy.compactPivotSections.length}`
    );
  }
  const expectedMoreCategoryIds = [
    "World and Assets",
    "Social and Grid",
    "System and Account",
  ];
  const taxonomyCategoryIds = Array.isArray(taxonomy.moreCategories)
    ? taxonomy.moreCategories.map((c) => (typeof c === "string" ? c : c?.id))
    : [];
  if (!arraysEqual(taxonomyCategoryIds, expectedMoreCategoryIds)) {
    errors.push(
      "navigation-taxonomy.v1.json: moreCategories must match the 3 canonical headings"
    );
  }
  if (Array.isArray(taxonomy.moreCategories)) {
    for (const cat of taxonomy.moreCategories) {
      if (
        !cat ||
        typeof cat !== "object" ||
        typeof cat.id !== "string" ||
        typeof cat.defaultExpanded !== "boolean"
      ) {
        errors.push(
          `navigation-taxonomy.v1.json: moreCategories entry must be an object with string "id" and boolean "defaultExpanded" (found ${JSON.stringify(
            cat
          )})`
        );
      } else if (
        cat.id === "System and Account" &&
        cat.defaultExpanded !== false
      ) {
        errors.push(
          'navigation-taxonomy.v1.json: moreCategories "System and Account" must specify defaultExpanded: false'
        );
      }
    }
  }
  if (taxonomy.moreHubDestinations.length !== 28) {
    errors.push(
      `navigation-taxonomy.v1.json: expected 28 combined moreHubDestinations, found ${taxonomy.moreHubDestinations.length}`
    );
  }
  for (const dest of taxonomy.moreHubDestinations) {
    if (typeof dest.requiresDeveloperMode !== "boolean") {
      errors.push(
        `navigation-taxonomy.v1.json: destination "${dest.id}" must specify boolean "requiresDeveloperMode"`
      );
    }
  }

  const sharedTaxModule = await import(
    `${pathToFileURL(sharedTaxonomyPath).href}?t=${Date.now()}`
  );
  const sharedTax = sharedTaxModule.NAVIGATION_TAXONOMY;
  for (const key of [
    "schemaVersion",
    "id",
    "wideRailIds",
    "compactTabIds",
    "compactPivotSections",
    "moreCategories",
    "moreHubDestinations",
  ]) {
    if (JSON.stringify(sharedTax[key]) !== JSON.stringify(taxonomy[key])) {
      errors.push(
        `docs/shared/navigationTaxonomy.js "${key}" drifts from docs/navigation-taxonomy.v1.json`
      );
    }
  }

  if (!arraysEqual(MORE_CATEGORIES, taxonomyCategoryIds)) {
    errors.push(
      "constants.js MORE_CATEGORIES does not match docs/navigation-taxonomy.v1.json"
    );
  }

  const contentModule = await import(
    `${pathToFileURL(contentPath).href}?t=${Date.now()}`
  );
  if (!arraysEqual(contentModule.NAV_ALL_IDS, taxonomy.wideRailIds)) {
    errors.push(
      "content.js NAV_ALL_IDS does not match docs/navigation-taxonomy.v1.json wideRailIds"
    );
  }
  if (!arraysEqual(contentModule.TABS_NAV_IDS, taxonomy.compactTabIds)) {
    errors.push(
      "content.js TABS_NAV_IDS does not match docs/navigation-taxonomy.v1.json compactTabIds"
    );
  }

  const pivotHeaderSrc = fs.readFileSync(pivotHeaderPath, "utf8");
  if (!pivotHeaderSrc.includes("NAVIGATION_TAXONOMY.compactPivotSections")) {
    errors.push(
      "PivotHeader.jsx must derive PIVOT_SECTIONS from NAVIGATION_TAXONOMY.compactPivotSections"
    );
  }

  const moreHubSrc = fs.readFileSync(moreHubPath, "utf8");
  if (!moreHubSrc.includes("DESIGN_MORE_HUB_IDS")) {
    errors.push(
      "MoreHub.jsx must validate/filter hub entries against DESIGN_MORE_HUB_IDS"
    );
  }

  return { ok: errors.length === 0, errors };
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  const result = await validateScreenCatalog();
  if (!result.ok) {
    console.error("[screen-catalog-parity] FAILED:");
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    "[screen-catalog-parity] PASS: 23 canonical routes (including MoreHub), 14 Android full screens, 4 overlay archetypes, 22 Android overlays, and navigation-taxonomy.v1.json are in full parity."
  );
}
