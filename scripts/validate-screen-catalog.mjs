#!/usr/bin/env node
/**
 * Screen Catalog & Navigation Taxonomy Parity Validator (scripts/validate-screen-catalog.mjs)
 *
 * Validates:
 *   1. docs/screen-catalog.json against docs/screen-catalog.schema.json
 *   2. Schema-driven tiered parity between docs/screen-catalog.json (screens + extendedScreens),
 *      docs/react/src/theme/constants.js (SCREEN_REGISTRY, CANONICAL_ROUTES, CSUB),
 *      docs/react/src/components/ScreenBody.jsx (rendered routes),
 *      docs/screen-inventory.md, docs/mockup-to-react.yaml, React screen files on disk,
 *      and the hosted React entry in docs/index.html (no legacy <x-dc> markup)
 *   3. Parity between docs/navigation-taxonomy.v1.json, docs/shared/navigationTaxonomy.js,
 *      constants.js, content.js, PivotHeader.jsx, MoreHub.jsx, and extendedScreens platforms
 *   4. Presence of all overlay archetype reference views under docs/react/src/components/
 *   5. Optional cross-repository verification against Android/Apple route manifests or local repos
 *
 * Usage:
 *   node scripts/validate-screen-catalog.mjs
 *   node scripts/validate-screen-catalog.mjs --android-manifest <file> --apple-manifest <file>
 *   node scripts/validate-screen-catalog.mjs --android-repo <dir> --apple-repo <dir>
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

function sortedCopy(arr) {
  return [...arr].sort();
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
        /^\s{4}(?:"([^"]+)"|'([^']+)'|([^:#]+)):\s*(docs\/react\/src\/screens\/[A-Za-z0-9_]+\.jsx)\s*$/
      );
      if (m) {
        const key = (m[1] || m[2] || m[3]).trim();
        screens.set(key, m[4].trim());
      }
    }
  }
  return screens;
}

function normalizeManifestEntries(manifest, defaultPlatform) {
  if (!manifest) return null;
  const parsed =
    typeof manifest === "string"
      ? JSON.parse(fs.readFileSync(manifest, "utf8"))
      : manifest;
  const platform = parsed.platform || defaultPlatform;
  const rawScreens = Array.isArray(parsed.screens) ? parsed.screens : [];
  const screens = rawScreens.map((entry) => {
    if (typeof entry === "string") {
      return { id: entry, ships: true, source: null };
    }
    return {
      id: entry.id,
      ships: entry.ships !== false,
      source: entry.source || null,
    };
  });
  return { platform, screens };
}

/**
 * Recursively indexes all `.kt` files under `<repoDir>/* /src/main/kotlin`
 * (and `<repoDir>/src/main/kotlin` if present) by filename.
 */
export function indexAndroidKotlinFiles(repoDir) {
  const index = new Map();
  if (!repoDir || !fs.existsSync(repoDir)) return index;

  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (
          entry.name === "build" ||
          entry.name === ".git" ||
          entry.name === ".gradle"
        ) {
          continue;
        }
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".kt")) {
        const list = index.get(entry.name) || [];
        list.push(fullPath);
        index.set(entry.name, list);
      }
    }
  };

  const rootKotlin = path.join(repoDir, "src/main/kotlin");
  if (fs.existsSync(rootKotlin)) {
    walk(rootKotlin);
  }
  for (const entry of fs.readdirSync(repoDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (
      entry.name.startsWith(".") ||
      entry.name === "build" ||
      entry.name === "gradle"
    ) {
      continue;
    }
    const modKotlin = path.join(repoDir, entry.name, "src/main/kotlin");
    if (fs.existsSync(modKotlin)) {
      walk(modKotlin);
    }
  }
  return index;
}

const CATALOG_TO_ANDROID_CSUB_KEY = {
  "3D View": "SCREEN_WORLD",
  Chat: "SCREEN_CHAT",
  Friends: "SCREEN_PEOPLE",
  ContactsScreen: "SCREEN_CONTACTS",
  Radar: "SCREEN_RADAR",
  Map: "SCREEN_MAP",
  Inventory: "SCREEN_INVENTORY",
  Profile: "SCREEN_PROFILE",
  Groups: "SCREEN_GROUPS",
  Notices: "SCREEN_NOTICES",
  Teleport: "SCREEN_TELEPORT",
  Settings: "SCREEN_SETTINGS",
  Cache: "SCREEN_CACHE",
  Diagnostics: "SCREEN_DIAGNOSTICS",
  Outfits: "SCREEN_OUTFITS",
  Objects: "SCREEN_OBJECTS",
  Parcel: "SCREEN_PARCEL",
  Transactions: "SCREEN_TRANSACTIONS",
  "Mute List": "SCREEN_MUTE_LIST",
  "Offline Grid": "SCREEN_OFFLINE_GRID",
  "Grid Console": "SCREEN_GRID_CONSOLE",
  Search: "SCREEN_SEARCH",
  CALENDAR: "SCREEN_CALENDAR",
};

/**
 * Parses `LIVE_SHELL_SCREENS` and `CSUB` sub-view ID lists from `ScreenSubViewRegistry.kt`.
 */
export function parseAndroidSubViewRegistry(registrySrc) {
  const liveShellScreens = new Set();
  const liveMatch = registrySrc.match(
    /val\s+LIVE_SHELL_SCREENS\s*:\s*Set<String>\s*=\s*linkedSetOf\s*\(([\s\S]*?)\)/
  );
  if (liveMatch) {
    for (const m of liveMatch[1].matchAll(/\b(SCREEN_[A-Z0-9_]+)\b/g)) {
      liveShellScreens.add(m[1]);
    }
  }

  const csub = {};
  const csubStart = registrySrc.indexOf("val CSUB:");
  if (csubStart !== -1) {
    const csubBody = registrySrc.slice(csubStart);
    const entryRe = /\b(SCREEN_[A-Z0-9_]+)\s+to\s+listOf\s*\(/g;
    let m;
    while ((m = entryRe.exec(csubBody)) !== null) {
      const key = m[1];
      let depth = 1;
      let idx = m.index + m[0].length;
      while (idx < csubBody.length && depth > 0) {
        const ch = csubBody[idx++];
        if (ch === "(") depth++;
        else if (ch === ")") depth--;
      }
      const block = csubBody.slice(m.index + m[0].length, idx - 1);
      const ids = [];
      for (const idMatch of block.matchAll(/\bid\s*=\s*"([^"]+)"/g)) {
        ids.push(idMatch[1]);
      }
      csub[key] = ids;
    }
  }

  return { liveShellScreens, csub };
}

const ANDROID_KT_FILENAME_RE = /^[A-Za-z0-9_]+\.kt$/;
const ANDROID_OVERLAY_FILENAME_RE = /(Sheet|Overlay|Dialog)\.kt$/;

/**
 * Parses a single or comma-separated `androidSource` string into `.kt` filenames.
 * Returns null if the string is empty or any token is not a valid `.kt` filename.
 */
export function parseAndroidSourceFiles(androidSource) {
  if (typeof androidSource !== "string" || androidSource.trim() === "") {
    return null;
  }
  const files = androidSource
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (files.length === 0) return null;
  if (!files.every((f) => ANDROID_KT_FILENAME_RE.test(f))) {
    return null;
  }
  return files;
}

/**
 * Collects all `*(Sheet|Overlay|Dialog).kt` filenames under `<repoDir>/app/src/main/kotlin/`
 * and feature module UI source roots (`<repoDir>/feature-<name>/src/main/kotlin/`).
 */
export function discoverAndroidAppOverlayFiles(repoDir) {
  const discovered = new Set();
  if (!repoDir || !fs.existsSync(repoDir)) return discovered;

  const walk = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (
          entry.name === "build" ||
          entry.name === ".git" ||
          entry.name === ".gradle"
        ) {
          continue;
        }
        walk(fullPath);
      } else if (
        entry.isFile() &&
        ANDROID_OVERLAY_FILENAME_RE.test(entry.name)
      ) {
        discovered.add(entry.name);
      }
    }
  };

  const scanRoots = [path.join(repoDir, "app/src/main/kotlin")];
  let topEntries = [];
  try {
    topEntries = fs.readdirSync(repoDir, { withFileTypes: true });
  } catch {
    topEntries = [];
  }
  for (const entry of topEntries) {
    if (!entry.isDirectory() || !entry.name.startsWith("feature-")) continue;
    scanRoots.push(path.join(repoDir, entry.name, "src/main/kotlin"));
  }

  for (const root of scanRoots) {
    if (fs.existsSync(root)) {
      walk(root);
    }
  }
  return discovered;
}

/**
 * Validates `androidOverlays[]` source file existence, AdaptiveSheetArchetype usage,
 * and reverse discovery of `app/src/main/kotlin/** /*(Sheet|Overlay|Dialog).kt` and
 * `feature-* /src/main/kotlin/** /*(Sheet|Overlay|Dialog).kt` files against a local
 * Linkpoint-Android checkout.
 */
export function validateAndroidOverlays(
  repoDir,
  catalog,
  ktIndex = null,
  overlayAllowlist = null
) {
  const errors = [];
  const index = ktIndex || indexAndroidKotlinFiles(repoDir);
  const allFileContents = new Map();
  const readKt = (filePath) => {
    if (!allFileContents.has(filePath)) {
      allFileContents.set(filePath, fs.readFileSync(filePath, "utf8"));
    }
    return allFileContents.get(filePath);
  };

  const legacyArchetypeExemptions = new Set(
    (overlayAllowlist?.legacyArchetypeExemptions || []).map(
      (e) => `${e.archetype}:${e.androidSource}`
    )
  );

  const isHostedInArchetype = (sources, archetypeConst) => {
    const exportedFns = [];
    for (const src of sources) {
      for (const m of src.matchAll(
        /^\s*(?:public\s+|internal\s+)?fun\s+([A-Z][A-Za-z0-9_]*)\s*\(/gm
      )) {
        exportedFns.push(m[1]);
      }
    }
    if (exportedFns.length === 0) return false;
    for (const paths of index.values()) {
      for (const p of paths) {
        const src = readKt(p);
        if (!src.includes(archetypeConst)) continue;
        if (exportedFns.some((fn) => src.includes(`${fn}(`))) {
          return true;
        }
        for (const m of src.matchAll(
          /^\s*(?:public\s+|internal\s+)?fun\s+([A-Z][A-Za-z0-9_]*)\s*\(/gm
        )) {
          const hostFn = m[1];
          if (sources.some((overlaySrc) => overlaySrc.includes(`${hostFn}(`))) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const catalogOverlaySources = new Set();
  for (const overlay of catalog.androidOverlays || []) {
    catalogOverlaySources.add(overlay.androidSource);
    const matches = index.get(overlay.androidSource) || [];
    if (matches.length === 0) {
      errors.push(
        `Cross-repo (android): overlay "${overlay.id}" references missing androidSource "${overlay.androidSource}"`
      );
      continue;
    }
    const sources = matches.map((p) => readKt(p));
    if (overlay.archetype === "content-reader-sheet") {
      const usesReaderDirectly = sources.some((src) =>
        src.includes("AdaptiveSheetArchetype.CONTENT_READER")
      );
      const hostedInReaderSheet =
        !usesReaderDirectly &&
        isHostedInArchetype(sources, "AdaptiveSheetArchetype.CONTENT_READER");
      const isExempt = legacyArchetypeExemptions.has(
        `content-reader-sheet:${overlay.androidSource}`
      );
      if (!usesReaderDirectly && !hostedInReaderSheet && !isExempt) {
        errors.push(
          `Cross-repo (android): content-reader-sheet overlay "${overlay.id}" (${overlay.androidSource}) must use AdaptiveSheetArchetype.CONTENT_READER`
        );
      }
    } else if (overlay.archetype === "creative-studio-sheet") {
      const usesStudioDirectly = sources.some(
        (src) =>
          src.includes("AdaptiveSheetArchetype.CREATIVE_STUDIO") ||
          src.includes("LocalAdaptiveSheetSpec")
      );
      const hostedInStudioSheet =
        !usesStudioDirectly &&
        isHostedInArchetype(sources, "AdaptiveSheetArchetype.CREATIVE_STUDIO");
      const isExempt = legacyArchetypeExemptions.has(
        `creative-studio-sheet:${overlay.androidSource}`
      );
      if (!usesStudioDirectly && !hostedInStudioSheet && !isExempt) {
        errors.push(
          `Cross-repo (android): creative-studio-sheet overlay "${overlay.id}" (${overlay.androidSource}) must use AdaptiveSheetArchetype.CREATIVE_STUDIO or LocalAdaptiveSheetSpec`
        );
      }
    }
  }

  // Reverse discovery: every *(Sheet|Overlay|Dialog).kt under app/src/main/kotlin/
  // or feature-*/src/main/kotlin/ must be registered in catalog.androidOverlays
  // or the versioned allowlist.
  const discoveredAppOverlays = discoverAndroidAppOverlayFiles(repoDir);
  const allowlistedSources = new Set([
    ...(overlayAllowlist?.viewportAndHudPrimitives || []).map(
      (e) => e.androidSource
    ),
    ...(overlayAllowlist?.legacyNonArchetypeOverlays || []).map(
      (e) => e.androidSource
    ),
  ]);

  for (const filename of sortedCopy(Array.from(discoveredAppOverlays))) {
    if (
      !catalogOverlaySources.has(filename) &&
      !allowlistedSources.has(filename)
    ) {
      errors.push(
        `Cross-repo (android): uncataloged Android overlay "${filename}" under app/src/main/kotlin/ or feature-*/src/main/kotlin/ must be registered in docs/screen-catalog.json androidOverlays or documented in docs/android-overlay-allowlist.json`
      );
    }
  }

  if (overlayAllowlist && discoveredAppOverlays.size > 0) {
    for (const filename of sortedCopy(Array.from(allowlistedSources))) {
      if (catalogOverlaySources.has(filename)) {
        errors.push(
          `Cross-repo (android): overlay "${filename}" appears in both docs/screen-catalog.json androidOverlays and docs/android-overlay-allowlist.json`
        );
      } else if (!discoveredAppOverlays.has(filename)) {
        errors.push(
          `Cross-repo (android): stale docs/android-overlay-allowlist.json entry "${filename}" not found under app/src/main/kotlin/ or feature-*/src/main/kotlin/`
        );
      }
    }
  }

  return errors;
}

/**
 * Validates `docs/screen-catalog.json` subViews against Android `ScreenSubViewRegistry.kt`.
 */
export function validateAndroidSubViewParity(repoDir, catalog, ktIndex = null) {
  const errors = [];
  const index = ktIndex || indexAndroidKotlinFiles(repoDir);
  const registryPaths = index.get("ScreenSubViewRegistry.kt") || [];
  if (registryPaths.length === 0) {
    errors.push(
      "Cross-repo (android): ScreenSubViewRegistry.kt not found in Android repository"
    );
    return errors;
  }
  const registrySrc = fs.readFileSync(registryPaths[0], "utf8");
  const { liveShellScreens, csub } = parseAndroidSubViewRegistry(registrySrc);

  if (!liveShellScreens.has("SCREEN_TELEPORT")) {
    errors.push(
      "Cross-repo (android): ScreenSubViewRegistry.LIVE_SHELL_SCREENS must include SCREEN_TELEPORT"
    );
  }

  const catalogById = new Map();
  for (const s of catalog.screens || []) catalogById.set(s.id, s);
  for (const s of catalog.extendedScreens || []) catalogById.set(s.id, s);

  const ANDROID_SUBVIEW_ID_ALIASES = {
    SCREEN_OUTFITS: { worn: "outfits" },
  };

  for (const [catalogId, androidKey] of Object.entries(
    CATALOG_TO_ANDROID_CSUB_KEY
  )) {
    const entry = catalogById.get(catalogId);
    if (!entry) {
      errors.push(
        `Cross-repo (android): catalog is missing screen "${catalogId}" mapped to ${androidKey}`
      );
      continue;
    }
    const androidIds = csub[androidKey];
    if (!androidIds) {
      errors.push(
        `Cross-repo (android): ScreenSubViewRegistry.CSUB is missing ${androidKey} for catalog screen "${catalogId}"`
      );
      continue;
    }
    const aliases = ANDROID_SUBVIEW_ID_ALIASES[androidKey] || {};
    const catalogIds = (entry.subViews || []).map((sv) => {
      const normalized = sv.label.toLowerCase().replace(/\s+/g, "_");
      return aliases[normalized] || normalized;
    });
    if (!arraysEqual(catalogIds, androidIds)) {
      errors.push(
        `Cross-repo (android): subViews for "${catalogId}" (${JSON.stringify(
          catalogIds
        )}) drift from ScreenSubViewRegistry.CSUB[${androidKey}] (${JSON.stringify(
          androidIds
        )})`
      );
    }
  }
  return errors;
}

/**
 * Builds a lightweight route manifest from a local Linkpoint-Android checkout
 * by verifying declared androidSource files across all Gradle module Kotlin roots.
 */
export function extractAndroidRouteManifest(repoDir, catalog, ktIndex = null) {
  const index = ktIndex || indexAndroidKotlinFiles(repoDir);
  const screens = [];
  const allEntries = [
    ...(catalog.screens || []),
    ...(catalog.extendedScreens || []),
    ...(catalog.androidUnmodeledScreens || []),
  ];
  for (const entry of allEntries) {
    const tagsAndroid =
      Array.isArray(entry.platforms) && entry.platforms.includes("android");
    if (!entry.androidSource && !tagsAndroid) continue;
    const files = parseAndroidSourceFiles(entry.androidSource);
    const exists =
      Array.isArray(files) &&
      files.every((f) => (index.get(f) || []).length > 0);
    screens.push({
      id: entry.id,
      source: entry.androidSource || null,
      ships: exists,
    });
  }
  return { platform: "android", screens };
}

/**
 * Builds a lightweight route manifest from a local Linkpoint-Apple checkout
 * by verifying declared appleSource files under Linkpoint/.
 */
export function extractAppleRouteManifest(repoDir, catalog) {
  const appleDir = path.join(repoDir, "Linkpoint");
  const screens = [];
  const allEntries = [
    ...(catalog.screens || []),
    ...(catalog.extendedScreens || []),
    ...(catalog.androidUnmodeledScreens || []),
    ...(catalog.appleUnmodeledScreens || []),
  ];
  for (const entry of allEntries) {
    const source = entry.appleSource;
    const exists = Boolean(
      source && fs.existsSync(path.join(appleDir, source))
    );
    screens.push({
      id: entry.id,
      source: source || null,
      ships: exists,
    });
  }
  return { platform: "apple", screens };
}

/**
 * Validates cross-repository manifest entries against docs/screen-catalog.json.
 * Flags:
 *  - Shipping client screens missing from the catalog
 *  - Catalog entries missing a platform tag when the client manifest reports ships: true
 *  - Catalog entries claiming a platform tag when the client manifest reports ships: false
 */
export function validateCrossRepoParity(catalog, manifests = []) {
  const errors = [];
  const catalogById = new Map();
  for (const s of catalog.screens || []) catalogById.set(s.id, s);
  for (const s of catalog.extendedScreens || []) catalogById.set(s.id, s);
  for (const s of catalog.androidUnmodeledScreens || []) {
    catalogById.set(s.id, s);
  }
  for (const s of catalog.appleUnmodeledScreens || []) {
    catalogById.set(s.id, s);
  }

  for (const rawManifest of manifests) {
    if (!rawManifest) continue;
    const { platform, screens } = rawManifest;
    for (const item of screens) {
      const entry = catalogById.get(item.id);
      if (!entry) {
        if (item.ships) {
          errors.push(
            `Cross-repo (${platform}): shipping screen "${item.id}"${
              item.source ? ` (${item.source})` : ""
            } is missing from docs/screen-catalog.json`
          );
        }
        continue;
      }
      const hasPlatform =
        Array.isArray(entry.platforms) && entry.platforms.includes(platform);
      if (item.ships && !hasPlatform) {
        errors.push(
          `Cross-repo (${platform}): screen "${
            item.id
          }" ships on ${platform} but docs/screen-catalog.json platforms=${JSON.stringify(
            entry.platforms
          )} omits "${platform}"`
        );
      } else if (!item.ships && hasPlatform) {
        errors.push(
          `Cross-repo (${platform}): docs/screen-catalog.json tags "${item.id}" with "${platform}" but ${platform} manifest reports it does not ship`
        );
      }
    }
  }
  return errors;
}

export async function validateScreenCatalog({
  rootDir = DEFAULT_ROOT,
  androidManifest = null,
  appleManifest = null,
  androidRepoDir = null,
  appleRepoDir = null,
} = {}) {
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

  const coreScreens = Array.isArray(catalog.screens) ? catalog.screens : [];
  const extendedScreens = Array.isArray(catalog.extendedScreens)
    ? catalog.extendedScreens
    : [];
  const unmodeledScreens = Array.isArray(catalog.androidUnmodeledScreens)
    ? catalog.androidUnmodeledScreens
    : [];
  const appleUnmodeledScreens = Array.isArray(catalog.appleUnmodeledScreens)
    ? catalog.appleUnmodeledScreens
    : [];
  const appleOverlays = Array.isArray(catalog.appleOverlays)
    ? catalog.appleOverlays
    : [];
  if (unmodeledScreens.length === 0) {
    errors.push(
      "docs/screen-catalog.json: androidUnmodeledScreens must be a non-empty array"
    );
  }
  const allReactScreens = [...coreScreens, ...extendedScreens];

  // Verify global uniqueness of screen IDs across all tiers
  const seenIds = new Set();
  for (const entry of [
    ...allReactScreens,
    ...unmodeledScreens,
    ...appleUnmodeledScreens,
  ]) {
    if (seenIds.has(entry.id)) {
      errors.push(
        `docs/screen-catalog.json: duplicate screen ID "${entry.id}" across catalog tiers`
      );
    }
    seenIds.add(entry.id);
  }

  // Verify all canonical screens tagging "apple" or "android" define valid platform sources
  for (const entry of coreScreens) {
    if (
      Array.isArray(entry.platforms) &&
      entry.platforms.includes("apple") &&
      (typeof entry.appleSource !== "string" ||
        !/^[A-Za-z0-9_]+\.swift$/.test(entry.appleSource))
    ) {
      errors.push(
        `docs/screen-catalog.json: canonical screen "${entry.id}" tags "apple" but is missing a valid appleSource Swift filename`
      );
    }
    if (
      Array.isArray(entry.platforms) &&
      entry.platforms.includes("android") &&
      !parseAndroidSourceFiles(entry.androidSource)
    ) {
      errors.push(
        `docs/screen-catalog.json: canonical screen "${entry.id}" tags "android" but is missing a valid androidSource Kotlin filename`
      );
    }
  }

  const coreScreenIds = coreScreens.map((s) => s.id);
  const reactScreenById = new Map(allReactScreens.map((s) => [s.id, s]));

  // Verify overlay archetypes and overlays
  const archetypeIds = new Set(
    (catalog.overlayArchetypes || []).map((a) => a.id)
  );
  for (const archetype of catalog.overlayArchetypes || []) {
    const absRef = path.join(rootDir, archetype.referenceComponent);
    if (!fs.existsSync(absRef)) {
      errors.push(
        `Missing overlay archetype reference component: ${archetype.referenceComponent}`
      );
    }
  }
  for (const overlay of catalog.androidOverlays || []) {
    if (!archetypeIds.has(overlay.archetype)) {
      errors.push(
        `docs/screen-catalog.json: overlay "${overlay.id}" references unknown archetype "${overlay.archetype}"`
      );
    }
  }
  const allowlistFilePath = path.join(
    rootDir,
    "docs/android-overlay-allowlist.json"
  );
  if (fs.existsSync(allowlistFilePath)) {
    const standaloneAllowlist = JSON.parse(
      fs.readFileSync(allowlistFilePath, "utf8")
    );
    const catalogAndroidSources = new Set(
      (catalog.androidOverlays || []).map((o) => o.androidSource)
    );
    const nonCatalogAllowlistSources = [
      ...(standaloneAllowlist?.viewportAndHudPrimitives || []),
      ...(standaloneAllowlist?.legacyNonArchetypeOverlays || []),
    ].map((e) => e.androidSource);
    for (const filename of sortedCopy(
      Array.from(new Set(nonCatalogAllowlistSources))
    )) {
      if (catalogAndroidSources.has(filename)) {
        errors.push(
          `docs/android-overlay-allowlist.json: overlay "${filename}" appears in both docs/screen-catalog.json androidOverlays and docs/android-overlay-allowlist.json`
        );
      }
    }
  }
  const seenAppleOverlayIds = new Set();
  for (const overlay of appleOverlays) {
    if (seenAppleOverlayIds.has(overlay.id)) {
      errors.push(
        `docs/screen-catalog.json: duplicate appleOverlay ID "${overlay.id}"`
      );
    }
    seenAppleOverlayIds.add(overlay.id);
    if (!archetypeIds.has(overlay.archetype)) {
      errors.push(
        `docs/screen-catalog.json: appleOverlay "${overlay.id}" references unknown archetype "${overlay.archetype}"`
      );
    }
  }
  if (appleRepoDir) {
    const appleDir = path.join(appleRepoDir, "Linkpoint");
    for (const overlay of appleOverlays) {
      if (!fs.existsSync(path.join(appleDir, overlay.appleSource))) {
        errors.push(
          `Cross-repo (apple): appleOverlay "${overlay.id}" references missing Swift source "${overlay.appleSource}"`
        );
      }
    }
  }

  // 2. Verify docs/index.html is a clean React host entry (no legacy <x-dc> mockup)
  //    and its meta descriptions report accurate screen, archetype, overlay, and pack counts
  const indexHtml = fs.readFileSync(indexHtmlPath, "utf8");
  if (/<x-dc[\s>]/i.test(indexHtml) || indexHtml.includes("support.js")) {
    errors.push(
      "docs/index.html: legacy <x-dc> / support.js mockup markup must not remain in the hosted React entry"
    );
  }
  if (!indexHtml.includes('id="root"')) {
    errors.push(
      'docs/index.html: hosted React entry must contain <div id="root">'
    );
  }

  const layoutsSharedPath = path.join(rootDir, "docs/shared/layouts.js");
  const palettesSharedPath = path.join(rootDir, "docs/shared/palettes.js");
  const [layoutsModule, palettesModule] = await Promise.all([
    import(`${pathToFileURL(layoutsSharedPath).href}?t=${Date.now()}`),
    import(`${pathToFileURL(palettesSharedPath).href}?t=${Date.now()}`),
  ]);
  const expectedMetaCounts = {
    screens: coreScreens.length,
    overlayArchetypes: (catalog.overlayArchetypes || []).length,
    androidOverlays: (catalog.androidOverlays || []).length,
    layoutPacks: Array.isArray(layoutsModule.PRIMARY_LAYOUT_KEYS)
      ? layoutsModule.PRIMARY_LAYOUT_KEYS.length
      : Object.keys(layoutsModule.LAYOUTS || {}).length,
    colourPacks: Object.keys(palettesModule.PALETTES || {}).length,
  };
  const metaDescMatches = [
    {
      label: 'meta[name="description"]',
      match: indexHtml.match(
        /<meta\s+name="description"\s+content="([^"]+)"\s*\/?>/i
      ),
    },
    {
      label: 'meta[property="og:description"]',
      match: indexHtml.match(
        /<meta\s+property="og:description"\s+content="([^"]+)"\s*\/?>/i
      ),
    },
  ];
  for (const { label, match } of metaDescMatches) {
    if (!match) {
      errors.push(`docs/index.html: missing ${label} tag`);
      continue;
    }
    const content = match[1];
    const checks = [
      {
        name: "screens",
        re: /\b(\d+)\s+screens\b/i,
        expected: expectedMetaCounts.screens,
      },
      {
        name: "overlay archetypes",
        re: /\b(\d+)\s+overlay archetypes\b/i,
        expected: expectedMetaCounts.overlayArchetypes,
      },
      {
        name: "Android overlays",
        re: /\b(\d+)\s+(?:mapped\s+)?Android overlays\b/i,
        expected: expectedMetaCounts.androidOverlays,
      },
      {
        name: "layout packs",
        re: /\b(\d+)\+?\s+layout packs\b/i,
        expected: expectedMetaCounts.layoutPacks,
      },
      {
        name: "colour packs",
        re: /\b(\d+)\s+colour packs\b/i,
        expected: expectedMetaCounts.colourPacks,
      },
    ];
    for (const check of checks) {
      const m = content.match(check.re);
      if (!m || Number(m[1]) !== check.expected) {
        errors.push(
          `docs/index.html: ${label} ${check.name} count (${
            m ? m[1] : "missing"
          }) does not match expected ${check.expected}`
        );
      }
    }
  }

  // 3. Check schema-driven parity with ScreenBody.jsx, React screen files,
  //    docs/screen-inventory.md, and docs/mockup-to-react.yaml
  const screenBodySrc = fs.readFileSync(screenBodyPath, "utf8");
  const screenBodyRoutes = extractScreenBodyRoutes(screenBodySrc);
  const screenBodySet = new Set(screenBodyRoutes);
  const inventoryMd = fs.readFileSync(inventoryMdPath, "utf8");
  const inventoryScreens = new Set(extractInventoryTableScreens(inventoryMd));
  const yamlScreens = extractMockupToReactScreens(
    fs.readFileSync(yamlPath, "utf8")
  );

  for (const route of screenBodyRoutes) {
    const catalogEntry = reactScreenById.get(route);
    if (!catalogEntry) {
      errors.push(
        `ScreenBody.jsx renders route "${route}" which is missing from docs/screen-catalog.json`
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

  for (const s of allReactScreens) {
    const absComponent = path.join(rootDir, s.reactComponent);
    if (!fs.existsSync(absComponent)) {
      errors.push(
        `docs/screen-catalog.json references missing React component for "${s.id}": ${s.reactComponent}`
      );
    }
    if (!screenBodySet.has(s.id)) {
      errors.push(
        `docs/screen-catalog.json lists route "${s.id}" not rendered in ScreenBody.jsx`
      );
    }
    if (!inventoryScreens.has(s.id)) {
      errors.push(`docs/screen-inventory.md table is missing route "${s.id}"`);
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

  if (
    !Array.isArray(CANONICAL_ROUTES) ||
    CANONICAL_ROUTES.length !== coreScreenIds.length
  ) {
    errors.push(
      `constants.js: CANONICAL_ROUTES length (${
        CANONICAL_ROUTES ? CANONICAL_ROUTES.length : "none"
      }) must match docs/screen-catalog.json screens[] length (${
        coreScreenIds.length
      })`
    );
  } else {
    for (const id of coreScreenIds) {
      if (!CANONICAL_ROUTES.includes(id)) {
        errors.push(`constants.js CANONICAL_ROUTES is missing "${id}"`);
      }
    }
  }

  const registryIds = new Set(SCREEN_REGISTRY.map((s) => s.id));
  for (const s of coreScreens) {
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
  //    constants.js, content.js, PivotHeader.jsx, MoreHub.jsx, and extendedScreens
  let taxonomy;
  try {
    taxonomy = JSON.parse(fs.readFileSync(taxonomyPath, "utf8"));
  } catch (err) {
    errors.push(
      `Failed to read docs/navigation-taxonomy.v1.json: ${err.message}`
    );
    return { ok: false, errors };
  }

  if (taxonomy.wideRailIds.length !== 5) {
    errors.push(
      `navigation-taxonomy.v1.json: expected 5 wideRailIds, found ${taxonomy.wideRailIds.length}`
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
  if (taxonomy.compactTabIds.length !== 5) {
    errors.push(
      `navigation-taxonomy.v1.json: expected 5 compactTabIds, found ${taxonomy.compactTabIds.length}`
    );
  }
  if (taxonomy.compactPivotSections.length !== 4) {
    errors.push(
      `navigation-taxonomy.v1.json: expected 4 compactPivotSections, found ${taxonomy.compactPivotSections.length}`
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
  if (
    !Array.isArray(taxonomy.moreHubDestinations) ||
    taxonomy.moreHubDestinations.length === 0
  ) {
    errors.push(
      "navigation-taxonomy.v1.json: moreHubDestinations must be a non-empty array"
    );
  } else {
    const seenMoreIds = new Set();
    for (const dest of taxonomy.moreHubDestinations) {
      if (seenMoreIds.has(dest.id)) {
        errors.push(
          `navigation-taxonomy.v1.json: duplicate moreHubDestinations entry "${dest.id}"`
        );
      }
      seenMoreIds.add(dest.id);
    }
  }
  if (Array.isArray(taxonomy.androidWideRailIds)) {
    if (taxonomy.androidWideRailIds.length === 0) {
      errors.push(
        "navigation-taxonomy.v1.json: androidWideRailIds must be non-empty when present"
      );
    }
    if (
      new Set(taxonomy.androidWideRailIds).size !==
      taxonomy.androidWideRailIds.length
    ) {
      errors.push(
        "navigation-taxonomy.v1.json: androidWideRailIds must not contain duplicates"
      );
    }
  }
  if (Array.isArray(taxonomy.androidCompactTabIds)) {
    if (taxonomy.androidCompactTabIds.length === 0) {
      errors.push(
        "navigation-taxonomy.v1.json: androidCompactTabIds must be non-empty when present"
      );
    }
    if (
      new Set(taxonomy.androidCompactTabIds).size !==
      taxonomy.androidCompactTabIds.length
    ) {
      errors.push(
        "navigation-taxonomy.v1.json: androidCompactTabIds must not contain duplicates"
      );
    }
    if (Array.isArray(taxonomy.androidWideRailIds)) {
      const androidRailSet = new Set(taxonomy.androidWideRailIds);
      for (const tabId of taxonomy.androidCompactTabIds) {
        if (!androidRailSet.has(tabId)) {
          errors.push(
            `navigation-taxonomy.v1.json: androidCompactTabIds entry "${tabId}" must also be declared in androidWideRailIds`
          );
        }
      }
    }
  }

  const taxonomyDestById = new Map(
    (taxonomy.moreHubDestinations || []).map((d) => [d.id, d])
  );
  for (const ext of extendedScreens) {
    if (ext.sourceKind !== "more-route") continue;
    const taxDest = taxonomyDestById.get(ext.id);
    if (!taxDest) {
      errors.push(
        `docs/navigation-taxonomy.v1.json is missing more-route "${ext.id}" from extendedScreens`
      );
    } else if (
      !arraysEqual(sortedCopy(taxDest.platforms), sortedCopy(ext.platforms))
    ) {
      errors.push(
        `docs/navigation-taxonomy.v1.json platforms for "${
          ext.id
        }" (${JSON.stringify(
          taxDest.platforms
        )}) drift from docs/screen-catalog.json (${JSON.stringify(
          ext.platforms
        )})`
      );
    }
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
    "androidWideRailIds",
    "androidCompactTabIds",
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

  // 6. Optional cross-repository manifest / local repo verification
  const manifests = [];
  if (androidManifest) {
    manifests.push(normalizeManifestEntries(androidManifest, "android"));
  }
  if (appleManifest) {
    manifests.push(normalizeManifestEntries(appleManifest, "apple"));
  }
  if (androidRepoDir) {
    const ktIndex = indexAndroidKotlinFiles(androidRepoDir);
    const allowlistPath = path.join(
      rootDir,
      "docs/android-overlay-allowlist.json"
    );
    const overlayAllowlist = fs.existsSync(allowlistPath)
      ? JSON.parse(fs.readFileSync(allowlistPath, "utf8"))
      : null;
    manifests.push(
      extractAndroidRouteManifest(androidRepoDir, catalog, ktIndex)
    );
    errors.push(
      ...validateAndroidOverlays(
        androidRepoDir,
        catalog,
        ktIndex,
        overlayAllowlist
      )
    );
    errors.push(
      ...validateAndroidSubViewParity(androidRepoDir, catalog, ktIndex)
    );
  }
  if (appleRepoDir) {
    manifests.push(extractAppleRouteManifest(appleRepoDir, catalog));
  }
  if (manifests.length > 0) {
    errors.push(...validateCrossRepoParity(catalog, manifests));
  }

  return {
    ok: errors.length === 0,
    errors,
    counts: {
      coreScreens: coreScreens.length,
      extendedScreens: extendedScreens.length,
      androidUnmodeledScreens: unmodeledScreens.length,
      appleUnmodeledScreens: appleUnmodeledScreens.length,
      overlayArchetypes: (catalog.overlayArchetypes || []).length,
      androidOverlays: (catalog.androidOverlays || []).length,
      appleOverlays: appleOverlays.length,
    },
  };
}

function parseCliArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--android-manifest" && argv[i + 1]) {
      opts.androidManifest = argv[++i];
    } else if (arg === "--apple-manifest" && argv[i + 1]) {
      opts.appleManifest = argv[++i];
    } else if (arg === "--android-repo" && argv[i + 1]) {
      opts.androidRepoDir = argv[++i];
    } else if (arg === "--apple-repo" && argv[i + 1]) {
      opts.appleRepoDir = argv[++i];
    }
  }
  return opts;
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  const cliOpts = parseCliArgs(process.argv.slice(2));
  const result = await validateScreenCatalog(cliOpts);
  if (!result.ok) {
    console.error("[screen-catalog-parity] FAILED:");
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  const c = result.counts;
  console.log(
    `[screen-catalog-parity] PASS: ${c.coreScreens} core routes (inIndexHtml), ${c.extendedScreens} cross-platform React-only routes, ${c.androidUnmodeledScreens} Android-only unmodeled screen(s), ${c.appleUnmodeledScreens} Apple-only unmodeled screen(s), ${c.overlayArchetypes} overlay archetypes, ${c.androidOverlays} Android overlays, ${c.appleOverlays} Apple overlays, and navigation-taxonomy.v1.json are in full parity.`
  );
}
