#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { validateJsonAgainstSchema } from "./v2-schema-validator.mjs";
import { validateWearCompanionTokens } from "./wear-companion-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

export const REQUIRED_ANDROID_DRAWABLES = [
  "ic_launcher_foreground.xml",
  "ic_pip_fullscreen.xml",
  "ic_qs_presence_away.xml",
  "ic_qs_presence_online.xml",
  "ic_qs_voice_mic.xml",
  "ic_qs_voice_mic_off.xml",
  "ic_shortcut_account.xml",
  "ic_shortcut_home.xml",
  "ic_shortcut_landmark.xml",
  "ic_shortcut_upload.xml",
];

export const REQUIRED_NAV_CHROME = [
  "BOTTOM_DOCK",
  "BOTTOM_EDITORIAL",
  "BOTTOM_TERMINAL",
  "BRUTALIST",
  "COMPACT_DOCK",
  "CYBERPUNK",
  "FRUTIGER_AERO",
  "LCARS_SPLIT_FRAME",
  "LEFT_RAIL",
  "LIQUID_GLASS",
  "M3_EXPRESSIVE",
  "MAC_AQUA",
  "ORBITAL_HUD",
  "PIP_BOY",
  "PSP_XMB",
  "SKEUOMORPH",
  "STARGATE_COMMAND",
  "SWISS_GRID",
  "TOP_PIVOT",
  "WIN95_CLASSIC",
  "WINAMP_CLASSIC",
];

export const REQUIRED_SURFACE_TREATMENTS = [
  "STANDARD",
  "BEVEL",
  "GLOSS",
  "FROSTED",
  "AQUA_PORCELAIN",
];

export const NAV_CHROME_TO_LAYOUT_ID = {
  BOTTOM_DOCK: "polished",
  BOTTOM_EDITORIAL: "press",
  BOTTOM_TERMINAL: "terminal",
  BRUTALIST: "brutalist",
  COMPACT_DOCK: "compact",
  CYBERPUNK: "cyberpunk",
  FRUTIGER_AERO: "frutiger_aero",
  LCARS_SPLIT_FRAME: "lcars",
  LEFT_RAIL: "art_deco",
  LIQUID_GLASS: "modern_glass",
  M3_EXPRESSIVE: "material3",
  MAC_AQUA: "mac_aqua",
  ORBITAL_HUD: "orbital",
  PIP_BOY: "pipboy",
  PSP_XMB: "psp_xmb",
  SKEUOMORPH: "skeuomorph",
  STARGATE_COMMAND: "stargate",
  SWISS_GRID: "swiss",
  TOP_PIVOT: "metro",
  WIN95_CLASSIC: "retro_os",
  WINAMP_CLASSIC: "winamp",
};

export const REQUIRED_CHROME_ENUMS = {
  SliderTrackStyle: [
    "ROUNDED",
    "SHARP",
    "HAIRLINE",
    "TACTILE_GROOVE",
    "CHAMFERED",
    "SEGMENTED_BLOCKS",
    "SEGMENTED_PILLS",
  ],
  LoginHeaderStyle: [
    "NONE",
    "LCARS_ELBOW",
    "EDITORIAL_RULES",
    "TERMINAL_BANNER",
    "ORBITAL_BEACON",
    "PIP_BOY_CONSOLE",
    "STARGATE_CHEVRONS",
    "LIQUID_GLASS_PILL",
    "M3_EXPRESSIVE_PILL",
    "WINAMP_DECK",
    "WIN95_TITLEBAR",
    "FRUTIGER_AERO_GLOSS",
    "PSP_XMB_DOT",
    "MAC_AQUA_TITLEBAR",
    "SWISS_GRID_RULE",
    "BRUTALIST_BLOCK",
    "SKEUOMORPH_BEZEL",
    "CYBERPUNK_HUD",
    "DOCK_PILL",
    "COMPACT_STRIP",
    "ART_DECO_RULE",
    "METRO_PIVOT",
  ],
  PreviewCardChrome: [
    "STANDARD",
    "LIQUID_GLASS",
    "BEVEL_3D",
    "FRUTIGER_AERO_GLOSS",
    "SWISS_HAIRLINE",
    "ART_DECO_STEPPED",
    "BRUTALIST_FRAME",
    "SKEUOMORPH_TACTILE",
    "CYBERPUNK_CHAMFER",
    "STARGATE_COMMAND",
    "LCARS_CAP",
    "MAC_AQUA_PINSTRIPE",
    "CRT_TERMINAL",
    "METRO_FLAT",
    "PSP_XMB_FROSTED",
  ],
};

export const REQUIRED_SHADER_UNIFORMS = {
  REFRACTIVE_GLASS_AGSL: [
    "uResolution",
    "uCornerRadius",
    "uBottomCornerRadius",
    "uCornerRadii",
    "uTint",
    "uAccent",
    "uHighlight",
    "uRefraction",
    "uIsLight",
  ],
  FRUTIGER_AERO_GLOSS_AGSL: ["uResolution", "uBase", "uAccent", "uHighlight"],
};

export function pascalCase(name) {
  return String(name || "").replace(/(^|-)([a-z0-9])/g, (_, __, c) =>
    c.toUpperCase()
  );
}

/**
 * Extracts all Lucide icon names referenced in docs/react/src (excluding tests).
 */
export function collectReactIconNames(reactSrcDir) {
  const direct = new Set();
  const dynamic = new Set();

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (
          entry.name === "node_modules" ||
          entry.name === "dist" ||
          entry.name === "__tests__"
        ) {
          continue;
        }
        walk(full);
      } else if (
        /\.(jsx?|tsx?)$/.test(entry.name) &&
        !/\.test\./.test(entry.name)
      ) {
        const text = fs.readFileSync(full, "utf8");
        for (const m of text.matchAll(
          /<Icon\b[^>]*\bname=["']([a-z0-9-]+)["']/g
        )) {
          direct.add(m[1]);
        }
        for (const m of text.matchAll(/\bicon:\s*["']([a-z0-9-]+)["']/g)) {
          dynamic.add(m[1]);
        }
        for (const m of text.matchAll(/\biconName:\s*["']([a-z0-9-]+)["']/g)) {
          dynamic.add(m[1]);
        }
      }
    }
  }

  walk(reactSrcDir);
  const all = new Set([...direct, ...dynamic]);
  return { direct, dynamic, all };
}

/**
 * Validates docs/icon-registry.v1.json against docs/icon-registry-schema.v1.json
 * and checks parity against docs/react/src and the 10 Android system drawables.
 */
export function validateIconRegistry(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "icon-registry-schema.v1.json");
  const dataPath = path.join(docsDir, "icon-registry.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/icon-registry.v1.json: $schema (${data.$schema}) does not match icon-registry-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/icon-registry.v1.json: ${err}`);
  }

  const seenKeys = new Set();
  const seenLucide = new Set();
  const drawableNames = new Set(
    (data.androidSystemDrawables || []).map((d) => d.resourceName)
  );

  for (const entry of data.icons || []) {
    if (seenKeys.has(entry.key)) {
      errors.push(
        `docs/icon-registry.v1.json: duplicate icon key "${entry.key}"`
      );
    }
    seenKeys.add(entry.key);
    seenLucide.add(entry.lucide);

    const expectedComponent = pascalCase(entry.lucide);
    if (entry.lucideComponent !== expectedComponent) {
      errors.push(
        `docs/icon-registry.v1.json: icon "${entry.lucide}" has lucideComponent "${entry.lucideComponent}", expected "${expectedComponent}"`
      );
    }

    if (
      entry.androidDrawable !== null &&
      !drawableNames.has(entry.androidDrawable)
    ) {
      errors.push(
        `docs/icon-registry.v1.json: icon "${entry.key}" references unknown androidDrawable "${entry.androidDrawable}"`
      );
    }
  }

  // Verify all 10 Android system drawables are registered
  const registeredFiles = new Set();
  for (const drawable of data.androidSystemDrawables || []) {
    if (registeredFiles.has(drawable.fileName)) {
      errors.push(
        `docs/icon-registry.v1.json: duplicate androidSystemDrawable "${drawable.fileName}"`
      );
    }
    registeredFiles.add(drawable.fileName);
    if (`${drawable.resourceName}.xml` !== drawable.fileName) {
      errors.push(
        `docs/icon-registry.v1.json: drawable "${drawable.resourceName}" fileName mismatch ("${drawable.fileName}")`
      );
    }
  }
  for (const reqFile of REQUIRED_ANDROID_DRAWABLES) {
    if (!registeredFiles.has(reqFile)) {
      errors.push(
        `docs/icon-registry.v1.json: missing required Android drawable "${reqFile}"`
      );
    }
  }

  // Verify every Lucide icon used in docs/react/src is mapped
  const reactSrcDir = path.join(docsDir, "react", "src");
  const { direct, all } = collectReactIconNames(reactSrcDir);
  for (const iconName of all) {
    if (!seenLucide.has(iconName)) {
      errors.push(
        `docs/icon-registry.v1.json: unmapped Lucide icon "${iconName}" used in docs/react/src`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      totalIcons: (data.icons || []).length,
      directReactIcons: direct.size,
      androidDrawables: (data.androidSystemDrawables || []).length,
    },
  };
}

/**
 * Validates docs/skin-contracts.v1.json against docs/skin-contracts-schema.v1.json
 * and checks uniform parameter ranges, 21 NavChrome values, 44 chrome enum values,
 * 5 surface treatments, and cardLook parity against docs/layout-variations.json.
 */
export function validateSkinContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "skin-contracts-schema.v1.json");
  const dataPath = path.join(docsDir, "skin-contracts.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/skin-contracts.v1.json: $schema (${data.$schema}) does not match skin-contracts-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/skin-contracts.v1.json: ${err}`);
  }

  // Validate AGSL shaders & uniform parameter ranges
  for (const [shaderId, reqUniforms] of Object.entries(
    REQUIRED_SHADER_UNIFORMS
  )) {
    const shader = data.shaders?.[shaderId];
    if (!shader) {
      errors.push(`docs/skin-contracts.v1.json: missing shader "${shaderId}"`);
      continue;
    }
    const uniformNames = new Set();
    for (const u of shader.uniforms || []) {
      if (uniformNames.has(u.name)) {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" has duplicate uniform "${u.name}"`
        );
      }
      uniformNames.add(u.name);
      if (u.glslType === "float") {
        if (
          typeof u.min !== "number" ||
          typeof u.max !== "number" ||
          typeof u.default !== "number" ||
          u.min > u.max ||
          u.default < u.min ||
          u.default > u.max
        ) {
          errors.push(
            `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has invalid bounds (min=${u.min}, default=${u.default}, max=${u.max})`
          );
        }
      } else if (u.glslType === "float2") {
        if (
          !Array.isArray(u.min) ||
          !Array.isArray(u.default) ||
          u.min.length !== 2 ||
          u.default.length !== 2 ||
          u.default[0] < u.min[0] ||
          u.default[1] < u.min[1]
        ) {
          errors.push(
            `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has invalid float2 bounds`
          );
        }
      } else if (u.glslType === "float4") {
        if (typeof u.colorRole === "string") {
          if (
            typeof u.alphaMin !== "number" ||
            typeof u.alphaMax !== "number" ||
            u.alphaMin < 0 ||
            u.alphaMax > 1 ||
            u.alphaMin > u.alphaMax
          ) {
            errors.push(
              `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has invalid alpha range (${u.alphaMin}..${u.alphaMax})`
            );
          }
        } else if (
          !Array.isArray(u.min) ||
          !Array.isArray(u.max) ||
          !Array.isArray(u.default) ||
          u.min.length !== 4 ||
          u.max.length !== 4 ||
          u.default.length !== 4 ||
          u.min.some(
            (v, idx) =>
              typeof v !== "number" ||
              typeof u.max[idx] !== "number" ||
              typeof u.default[idx] !== "number" ||
              v > u.max[idx] ||
              u.default[idx] < v ||
              u.default[idx] > u.max[idx]
          )
        ) {
          errors.push(
            `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has invalid float4 bounds`
          );
        }
      } else {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has unsupported glslType "${u.glslType}"`
        );
      }
    }
    for (const reqU of reqUniforms) {
      if (!uniformNames.has(reqU)) {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" missing required uniform "${reqU}"`
        );
      }
    }
  }

  // Validate all 5 surface treatments and build allowed webCardLooks map
  const looksByTreatment = new Map();
  const mappedCardLooks = new Set();
  for (const st of data.surfaceTreatments || []) {
    if (looksByTreatment.has(st.name)) {
      errors.push(
        `docs/skin-contracts.v1.json: duplicate surfaceTreatment "${st.name}"`
      );
    }
    const lookSet = new Set(st.webCardLooks || []);
    looksByTreatment.set(st.name, lookSet);
    for (const look of lookSet) {
      mappedCardLooks.add(look);
    }
  }
  for (const reqTreatment of REQUIRED_SURFACE_TREATMENTS) {
    if (!looksByTreatment.has(reqTreatment)) {
      errors.push(
        `docs/skin-contracts.v1.json: missing required surfaceTreatment "${reqTreatment}"`
      );
    }
  }

  // Validate all 21 NavChrome values
  const navNames = new Set();
  const navEntriesByName = new Map();
  for (const entry of data.navChrome || []) {
    if (navNames.has(entry.name)) {
      errors.push(
        `docs/skin-contracts.v1.json: duplicate NavChrome "${entry.name}"`
      );
    }
    navNames.add(entry.name);
    navEntriesByName.set(entry.name, entry);
    const allowedLooks = looksByTreatment.get(entry.surfaceTreatment);
    if (!allowedLooks) {
      errors.push(
        `docs/skin-contracts.v1.json: NavChrome "${entry.name}" references unknown surfaceTreatment "${entry.surfaceTreatment}"`
      );
    } else if (!allowedLooks.has(entry.webCardLook)) {
      errors.push(
        `docs/skin-contracts.v1.json: NavChrome "${entry.name}" webCardLook "${entry.webCardLook}" is not in surfaceTreatments["${entry.surfaceTreatment}"].webCardLooks`
      );
    }
  }
  for (const reqNav of REQUIRED_NAV_CHROME) {
    if (!navNames.has(reqNav)) {
      errors.push(
        `docs/skin-contracts.v1.json: missing required NavChrome "${reqNav}"`
      );
    }
  }

  // Validate all 44 chrome enum values (7 + 22 + 15)
  let chromeEnumTotal = 0;
  for (const [enumName, requiredValues] of Object.entries(
    REQUIRED_CHROME_ENUMS
  )) {
    const entries = data.chromeEnums?.[enumName] || [];
    const seen = new Set();
    for (const e of entries) {
      if (seen.has(e.name)) {
        errors.push(
          `docs/skin-contracts.v1.json: duplicate ${enumName} value "${e.name}"`
        );
      }
      seen.add(e.name);
    }
    for (const reqVal of requiredValues) {
      if (!seen.has(reqVal)) {
        errors.push(
          `docs/skin-contracts.v1.json: missing ${enumName} value "${reqVal}"`
        );
      }
    }
    chromeEnumTotal += seen.size;
  }

  // Verify every cardLook in docs/layout-variations.json is mapped in surfaceTreatments
  // and matches the corresponding navChrome[].webCardLook entry
  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  if (fs.existsSync(layoutVariationsPath)) {
    const lv = JSON.parse(fs.readFileSync(layoutVariationsPath, "utf8"));
    const layoutCardLookById = new Map();
    for (const layout of lv.layouts || []) {
      layoutCardLookById.set(layout.id, layout.cardLook);
      if (!mappedCardLooks.has(layout.cardLook)) {
        errors.push(
          `docs/skin-contracts.v1.json: layout "${layout.id}" cardLook "${layout.cardLook}" is not mapped in surfaceTreatments`
        );
      }
    }
    for (const [navName, layoutId] of Object.entries(NAV_CHROME_TO_LAYOUT_ID)) {
      const navEntry = navEntriesByName.get(navName);
      if (!navEntry) continue;
      if (!layoutCardLookById.has(layoutId)) {
        errors.push(
          `docs/skin-contracts.v1.json: NavChrome "${navName}" maps to missing layout "${layoutId}" in docs/layout-variations.json`
        );
        continue;
      }
      const expectedCardLook = layoutCardLookById.get(layoutId);
      if (navEntry.webCardLook !== expectedCardLook) {
        errors.push(
          `docs/skin-contracts.v1.json: NavChrome "${navName}" webCardLook "${navEntry.webCardLook}" does not match docs/layout-variations.json layout "${layoutId}" cardLook "${expectedCardLook}"`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      shaders: Object.keys(data.shaders || {}).length,
      navChrome: navNames.size,
      chromeEnumValues: chromeEnumTotal,
      surfaceTreatments: (data.surfaceTreatments || []).length,
    },
  };
}

/**
 * Validates docs/declutter-contracts.v1.json against
 * docs/declutter-contracts-schema.v1.json and verifies semantic invariants.
 */
export function validateDeclutterContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "declutter-contracts-schema.v1.json");
  const dataPath = path.join(docsDir, "declutter-contracts.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/declutter-contracts.v1.json: $schema (${data.$schema}) does not match declutter-contracts-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/declutter-contracts.v1.json: ${err}`);
  }

  // Voice bar visible and hidden session states must be disjoint
  const visibleVoice = new Set(data.voiceBar?.visibleSessionStates || []);
  for (const hidden of data.voiceBar?.hiddenSessionStates || []) {
    if (visibleVoice.has(hidden)) {
      errors.push(
        `docs/declutter-contracts.v1.json: voiceBar state "${hidden}" cannot be both visible and hidden`
      );
    }
  }

  // More hub expanded + collapsed categories must partition all 3 canonical categories
  const expandedMore = new Set(data.moreHub?.defaultExpandedCategories || []);
  const collapsedMore = new Set(data.moreHub?.defaultCollapsedCategories || []);
  for (const cat of collapsedMore) {
    if (expandedMore.has(cat)) {
      errors.push(
        `docs/declutter-contracts.v1.json: moreHub category "${cat}" cannot be both expanded and collapsed`
      );
    }
  }
  const allMore = new Set([...expandedMore, ...collapsedMore]);
  for (const canonical of [
    "World and Assets",
    "Social and Grid",
    "System and Account",
  ]) {
    if (!allMore.has(canonical)) {
      errors.push(
        `docs/declutter-contracts.v1.json: moreHub missing canonical category "${canonical}"`
      );
    }
  }

  // Settings nonCollapsiblePanelIds must be included in defaultExpandedPanelIds
  const expandedPanels = new Set(
    data.settingsPanels?.defaultExpandedPanelIds || []
  );
  for (const panelId of data.settingsPanels?.nonCollapsiblePanelIds || []) {
    if (!expandedPanels.has(panelId)) {
      errors.push(
        `docs/declutter-contracts.v1.json: settingsPanels non-collapsible panel "${panelId}" must be in defaultExpandedPanelIds`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      contracts: 6,
      parcelAudioTriggers: (data.parcelAudioBar?.showWhen || []).length,
      voiceVisibleStates: visibleVoice.size,
      moreHubCategories: allMore.size,
      defaultExpandedSettingsPanels: expandedPanels.size,
      chatOverflowActions: (data.chatChrome?.overflowMenuActions || []).length,
      worldHudCompactEssentials: (
        data.worldHud?.defaultTopEssentialsCompact || []
      ).length,
    },
  };
}

export const REQUIRED_MOTION_PROFILES = ["STANDARD", "EXPRESSIVE", "REDUCED"];

function loadMotionContractsEsm(esmPath) {
  const source = fs.readFileSync(esmPath, "utf8");
  const transformed = source
    .replace(/\bexport\s+const\s+/g, "const ")
    .replace(/\bexport\s+function\s+/g, "function ");
  const script = new vm.Script(`${transformed}\n;({ MOTION_CONTRACTS });`, {
    filename: esmPath,
  });
  const sandbox = {};
  const result = script.runInNewContext(sandbox);
  return result?.MOTION_CONTRACTS;
}

/**
 * Validates docs/motion-contracts.v1.json against docs/motion-contracts-schema.v1.json,
 * checks spring bounds and reduced-motion invariants, and enforces exact JSON-to-ESM
 * parity with docs/shared/motionContracts.js.
 */
export function validateMotionContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "motion-contracts-schema.v1.json");
  const dataPath = path.join(docsDir, "motion-contracts.v1.json");
  const esmPath = path.join(docsDir, "shared", "motionContracts.js");

  if (!fs.existsSync(schemaPath)) {
    return {
      valid: false,
      errors: [`docs/motion-contracts-schema.v1.json: file not found`],
      counts: { profiles: 0, reducedMotionRules: 0 },
    };
  }
  if (!fs.existsSync(dataPath)) {
    return {
      valid: false,
      errors: [`docs/motion-contracts.v1.json: file not found`],
      counts: { profiles: 0, reducedMotionRules: 0 },
    };
  }

  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/motion-contracts.v1.json: $schema (${data.$schema}) does not match motion-contracts-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/motion-contracts.v1.json: ${err}`);
  }

  const bounds = data.springBounds || {};
  for (const profileName of REQUIRED_MOTION_PROFILES) {
    const profile = data.profiles?.[profileName];
    if (!profile) {
      errors.push(
        `docs/motion-contracts.v1.json: missing required motion profile "${profileName}"`
      );
      continue;
    }

    if (
      Array.isArray(profile.pressRangeMs) &&
      profile.pressRangeMs.length === 2
    ) {
      const [minPress, maxPress] = profile.pressRangeMs;
      if (minPress > maxPress) {
        errors.push(
          `docs/motion-contracts.v1.json: profile "${profileName}" pressRangeMs min (${minPress}) exceeds max (${maxPress})`
        );
      } else if (profile.pressMs < minPress || profile.pressMs > maxPress) {
        errors.push(
          `docs/motion-contracts.v1.json: profile "${profileName}" pressMs (${profile.pressMs}) is outside pressRangeMs [${minPress}, ${maxPress}]`
        );
      }
    }

    if (profileName === "REDUCED") {
      for (const field of [
        "settleMs",
        "pressMs",
        "reflowMs",
        "toggleSlideMs",
        "overlayMs",
      ]) {
        if (profile[field] !== 0) {
          errors.push(
            `docs/motion-contracts.v1.json: REDUCED profile ${field} must be 0 (got ${profile[field]})`
          );
        }
      }
      if (profile.spring?.enabled !== false) {
        errors.push(
          `docs/motion-contracts.v1.json: REDUCED profile spring.enabled must be false`
        );
      }
    }

    const spring = profile.spring || {};
    for (const [param, range] of Object.entries(bounds)) {
      const val = spring[param];
      if (
        typeof val === "number" &&
        range &&
        typeof range.min === "number" &&
        typeof range.max === "number" &&
        (val < range.min || val > range.max)
      ) {
        errors.push(
          `docs/motion-contracts.v1.json: profile "${profileName}" spring.${param} (${val}) outside springBounds [${range.min}, ${range.max}]`
        );
      }
    }

    // Verify cubic-bezier x-coordinates are within [0, 1]
    for (const [curveName, tuple] of Object.entries(profile.curves || {})) {
      if (
        !Array.isArray(tuple) ||
        tuple.length !== 4 ||
        tuple[0] < 0 ||
        tuple[0] > 1 ||
        tuple[2] < 0 ||
        tuple[2] > 1
      ) {
        errors.push(
          `docs/motion-contracts.v1.json: profile "${profileName}" curve "${curveName}" has invalid cubic-bezier x-coordinates`
        );
      }
    }
  }

  // Verify reducedMotionPolicy invariants
  const rmp = data.reducedMotionPolicy || {};
  for (const key of ["imperative", "spatial", "infinite"]) {
    if (rmp[key]?.durationMs !== 0) {
      errors.push(
        `docs/motion-contracts.v1.json: reducedMotionPolicy.${key}.durationMs must be 0`
      );
    }
  }
  if (rmp.overlay?.mode === "INSTANT" && rmp.overlay?.durationMs !== 0) {
    errors.push(
      `docs/motion-contracts.v1.json: reducedMotionPolicy.overlay.durationMs must be 0 when mode is INSTANT`
    );
  }
  if (rmp.overlay?.mode === "CROSSFADE" && rmp.overlay?.durationMs <= 0) {
    errors.push(
      `docs/motion-contracts.v1.json: reducedMotionPolicy.overlay.durationMs must be > 0 when mode is CROSSFADE`
    );
  }

  // Enforce exact JSON-to-ESM parity with docs/shared/motionContracts.js
  if (!fs.existsSync(esmPath)) {
    errors.push(
      `docs/shared/motionContracts.js: missing ESM mirror of docs/motion-contracts.v1.json`
    );
  } else {
    try {
      const esmData = loadMotionContractsEsm(esmPath);
      if (JSON.stringify(esmData) !== JSON.stringify(data)) {
        errors.push(
          `docs/shared/motionContracts.js: MOTION_CONTRACTS ESM mirror drifted from docs/motion-contracts.v1.json`
        );
      }
    } catch (err) {
      errors.push(
        `docs/shared/motionContracts.js: failed to load ESM mirror (${err.message})`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      profiles: Object.keys(data.profiles || {}).length,
      reducedMotionRules: Object.keys(data.reducedMotionPolicy || {}).length,
    },
  };
}

export function validateBrandSkinContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const icons = validateIconRegistry(repoRoot);
  const skins = validateSkinContracts(repoRoot);
  const declutter = validateDeclutterContracts(repoRoot);
  const motion = validateMotionContracts(repoRoot);
  const wear = validateWearCompanionTokens(repoRoot);
  return {
    valid:
      icons.valid &&
      skins.valid &&
      declutter.valid &&
      motion.valid &&
      wear.valid,
    errors: [
      ...icons.errors,
      ...skins.errors,
      ...declutter.errors,
      ...motion.errors,
      ...wear.errors,
    ],
    icons,
    skins,
    declutter,
    motion,
    wear,
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename)
) {
  const result = validateBrandSkinContracts(DEFAULT_REPO_ROOT);
  if (!result.valid) {
    for (const err of result.errors) {
      console.error(`[FAIL] ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `[PASS] Contracts verified: ${result.icons.counts.totalIcons} icons (${result.icons.counts.directReactIcons} direct React), ${result.icons.counts.androidDrawables} Android drawables, ${result.skins.counts.shaders} AGSL shaders, ${result.skins.counts.navChrome} NavChrome values, ${result.skins.counts.surfaceTreatments} surface treatments, ${result.skins.counts.chromeEnumValues} chrome enum values, ${result.declutter.counts.contracts} declutter contracts, ${result.motion.counts.profiles} motion profiles (${result.motion.counts.reducedMotionRules} reduced-motion rules), ${result.wear.counts.colorRoles} Wear color roles (${result.wear.counts.spacingTokens} spacing tokens, ${result.wear.counts.auditedPalettes} palettes audited).`
  );
}
