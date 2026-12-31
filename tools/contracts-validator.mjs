#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { validateJsonAgainstSchema } from "./v2-schema-validator.mjs";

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

const LUCIDE_ICON_NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function getScriptKindForFile(filePath) {
  if (filePath.endsWith(".tsx")) return ts.ScriptKind.TSX;
  if (filePath.endsWith(".ts")) return ts.ScriptKind.TS;
  return ts.ScriptKind.JSX;
}

function getPropertyNameText(nameNode) {
  if (!nameNode) return null;
  if (
    ts.isIdentifier(nameNode) ||
    ts.isStringLiteral(nameNode) ||
    ts.isNoSubstitutionTemplateLiteral(nameNode)
  ) {
    return nameNode.text;
  }
  return null;
}

function addMapEntry(map, key, value) {
  if (!key || !value) return;
  let list = map.get(key);
  if (!list) {
    list = [];
    map.set(key, list);
  }
  list.push(value);
}

function collectFunctionReturnExprs(fnNode, targetName, fnReturnExprs) {
  if (!fnNode.body) return;
  if (!ts.isBlock(fnNode.body)) {
    addMapEntry(fnReturnExprs, targetName, fnNode.body);
    return;
  }
  function walkBody(node) {
    if (ts.isFunctionLike(node) && node !== fnNode) return;
    if (ts.isReturnStatement(node) && node.expression) {
      addMapEntry(fnReturnExprs, targetName, node.expression);
    }
    ts.forEachChild(node, walkBody);
  }
  walkBody(fnNode.body);
}

function extractReactIconsFromSourceFile(filePath, text, direct, dynamic) {
  const sourceFile = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    getScriptKindForFile(filePath)
  );

  const varExprs = new Map();
  const propExprs = new Map();
  const fnReturnExprs = new Map();
  const iconNameExprs = [];
  const dataIconExprs = [];

  function indexNode(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer
    ) {
      addMapEntry(varExprs, node.name.text, node.initializer);
      if (
        ts.isArrowFunction(node.initializer) ||
        ts.isFunctionExpression(node.initializer)
      ) {
        collectFunctionReturnExprs(
          node.initializer,
          node.name.text,
          fnReturnExprs
        );
      }
    } else if (ts.isFunctionDeclaration(node) && node.name) {
      collectFunctionReturnExprs(node, node.name.text, fnReturnExprs);
    } else if (
      ts.isBindingElement(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer
    ) {
      addMapEntry(varExprs, node.name.text, node.initializer);
    } else if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.EqualsToken
    ) {
      if (ts.isIdentifier(node.left)) {
        addMapEntry(varExprs, node.left.text, node.right);
      } else if (ts.isPropertyAccessExpression(node.left)) {
        addMapEntry(propExprs, node.left.name.text, node.right);
      }
    } else if (ts.isPropertyAssignment(node)) {
      const propName = getPropertyNameText(node.name);
      if (propName) {
        addMapEntry(propExprs, propName, node.initializer);
        if (propName === "icon" || propName === "iconName") {
          dataIconExprs.push(node.initializer);
        }
      }
    } else if (ts.isShorthandPropertyAssignment(node)) {
      const propName = node.name.text;
      addMapEntry(propExprs, propName, node.name);
      if (propName === "icon" || propName === "iconName") {
        dataIconExprs.push(node.name);
      }
    } else if (
      ts.isJsxOpeningElement(node) ||
      ts.isJsxSelfClosingElement(node)
    ) {
      const tagName = ts.isIdentifier(node.tagName) ? node.tagName.text : null;
      for (const prop of node.attributes.properties) {
        if (!ts.isJsxAttribute(prop) || !prop.initializer) continue;
        const attrName = prop.name.text;
        if (tagName === "Icon" && attrName === "name") {
          if (ts.isStringLiteral(prop.initializer)) {
            if (LUCIDE_ICON_NAME_RE.test(prop.initializer.text)) {
              direct.add(prop.initializer.text);
            }
          } else if (
            ts.isJsxExpression(prop.initializer) &&
            prop.initializer.expression
          ) {
            iconNameExprs.push(prop.initializer.expression);
          }
        } else if (attrName === "icon" || attrName === "iconName") {
          if (ts.isStringLiteral(prop.initializer)) {
            if (LUCIDE_ICON_NAME_RE.test(prop.initializer.text)) {
              dynamic.add(prop.initializer.text);
            }
          } else if (
            ts.isJsxExpression(prop.initializer) &&
            prop.initializer.expression
          ) {
            dataIconExprs.push(prop.initializer.expression);
          }
        }
      }
    }

    ts.forEachChild(node, indexNode);
  }

  function extractContainerValues(expr, targetSet, visited) {
    if (!expr) return;
    if (
      ts.isParenthesizedExpression(expr) ||
      ts.isAsExpression(expr) ||
      ts.isSatisfiesExpression(expr) ||
      ts.isNonNullExpression(expr) ||
      ts.isTypeAssertionExpression(expr)
    ) {
      extractContainerValues(expr.expression, targetSet, visited);
      return;
    }
    if (
      ts.isCallExpression(expr) &&
      ts.isPropertyAccessExpression(expr.expression) &&
      ts.isIdentifier(expr.expression.expression) &&
      expr.expression.expression.text === "Object" &&
      expr.expression.name.text === "freeze" &&
      expr.arguments.length > 0
    ) {
      extractContainerValues(expr.arguments[0], targetSet, visited);
      return;
    }
    if (ts.isObjectLiteralExpression(expr)) {
      for (const prop of expr.properties) {
        if (ts.isPropertyAssignment(prop)) {
          extractExpr(prop.initializer, targetSet, visited);
        } else if (ts.isShorthandPropertyAssignment(prop)) {
          extractExpr(prop.name, targetSet, visited);
        }
      }
    } else if (ts.isArrayLiteralExpression(expr)) {
      for (const element of expr.elements) {
        extractExpr(element, targetSet, visited);
      }
    }
  }

  function extractExpr(expr, targetSet, visited) {
    if (!expr || visited.has(expr)) return;
    visited.add(expr);

    if (
      ts.isStringLiteral(expr) ||
      ts.isNoSubstitutionTemplateLiteral(expr)
    ) {
      if (LUCIDE_ICON_NAME_RE.test(expr.text)) {
        targetSet.add(expr.text);
      }
      return;
    }
    if (
      ts.isParenthesizedExpression(expr) ||
      ts.isAsExpression(expr) ||
      ts.isSatisfiesExpression(expr) ||
      ts.isNonNullExpression(expr) ||
      ts.isTypeAssertionExpression(expr)
    ) {
      extractExpr(expr.expression, targetSet, visited);
      return;
    }
    if (ts.isConditionalExpression(expr)) {
      extractExpr(expr.whenTrue, targetSet, visited);
      extractExpr(expr.whenFalse, targetSet, visited);
      return;
    }
    if (ts.isBinaryExpression(expr)) {
      const op = expr.operatorToken.kind;
      if (
        op === ts.SyntaxKind.BarBarToken ||
        op === ts.SyntaxKind.QuestionQuestionToken
      ) {
        extractExpr(expr.left, targetSet, visited);
        extractExpr(expr.right, targetSet, visited);
      } else if (op === ts.SyntaxKind.AmpersandAmpersandToken) {
        extractExpr(expr.right, targetSet, visited);
      }
      return;
    }
    if (ts.isIdentifier(expr)) {
      const key = `var:${expr.text}`;
      if (visited.has(key)) return;
      visited.add(key);
      for (const init of varExprs.get(expr.text) || []) {
        extractExpr(init, targetSet, visited);
      }
      return;
    }
    if (ts.isPropertyAccessExpression(expr)) {
      const propName = expr.name.text;
      const key = `prop:${propName}`;
      if (visited.has(key)) return;
      visited.add(key);
      for (const init of propExprs.get(propName) || []) {
        extractExpr(init, targetSet, visited);
      }
      return;
    }
    if (ts.isElementAccessExpression(expr)) {
      if (ts.isIdentifier(expr.expression)) {
        const key = `elem:${expr.expression.text}`;
        if (visited.has(key)) return;
        visited.add(key);
        for (const init of varExprs.get(expr.expression.text) || []) {
          extractContainerValues(init, targetSet, visited);
        }
      }
      return;
    }
    if (ts.isCallExpression(expr) && ts.isIdentifier(expr.expression)) {
      const key = `call:${expr.expression.text}`;
      if (visited.has(key)) return;
      visited.add(key);
      for (const ret of fnReturnExprs.get(expr.expression.text) || []) {
        extractExpr(ret, targetSet, visited);
      }
    }
  }

  indexNode(sourceFile);

  for (const expr of iconNameExprs) {
    extractExpr(expr, dynamic, new Set());
  }
  for (const expr of dataIconExprs) {
    extractExpr(expr, dynamic, new Set());
  }
}

/**
 * Extracts all Lucide icon names referenced in docs/react/src (excluding tests)
 * by parsing JS/JSX/TS/TSX source files with the TypeScript compiler API.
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
        extractReactIconsFromSourceFile(full, text, direct, dynamic);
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

export function validateBrandSkinContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const icons = validateIconRegistry(repoRoot);
  const skins = validateSkinContracts(repoRoot);
  const declutter = validateDeclutterContracts(repoRoot);
  return {
    valid: icons.valid && skins.valid && declutter.valid,
    errors: [...icons.errors, ...skins.errors, ...declutter.errors],
    icons,
    skins,
    declutter,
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
    `[PASS] Contracts verified: ${result.icons.counts.totalIcons} icons (${result.icons.counts.directReactIcons} direct React), ${result.icons.counts.androidDrawables} Android drawables, ${result.skins.counts.shaders} AGSL shaders, ${result.skins.counts.navChrome} NavChrome values, ${result.skins.counts.surfaceTreatments} surface treatments, ${result.skins.counts.chromeEnumValues} chrome enum values, ${result.declutter.counts.contracts} declutter contracts.`
  );
}
