#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import {
  validateJsonAgainstSchema,
  validateWearablePaletteContracts,
} from "./v2-schema-validator.mjs";
import { validateWearCompanionTokens } from "./wear-companion-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

export const REQUIRED_ANDROID_DRAWABLES = [
  "ic_launcher_foreground.xml",
  "ic_pip_fullscreen.xml",
  "ic_qs_pocket_mode.xml",
  "ic_qs_presence_away.xml",
  "ic_qs_presence_online.xml",
  "ic_qs_privacy_shield.xml",
  "ic_qs_voice_mic.xml",
  "ic_qs_voice_mic_off.xml",
  "ic_shortcut_account.xml",
  "ic_shortcut_friends.xml",
  "ic_shortcut_home.xml",
  "ic_shortcut_landmark.xml",
  "ic_shortcut_mic_off.xml",
  "ic_shortcut_routine.xml",
  "ic_shortcut_upload.xml",
];

export const REQUIRED_WEARABLE_DRAWABLES = [
  "ic_wear_complication_presence.xml",
  "ic_wear_complication_im.xml",
  "ic_wear_complication_offline.xml",
  "ic_wear_tile_preview.xml",
  "ic_wear_tile_action_away.xml",
  "ic_wear_tile_action_voice.xml",
  "ic_wear_tile_action_camera.xml",
  "ic_wear_tile_action_sync.xml",
  "ic_wear_camera.xml",
  "ic_wear_chat.xml",
  "ic_wear_close.xml",
  "ic_wear_confirm.xml",
  "ic_wear_emotes.xml",
  "ic_wear_home.xml",
  "ic_wear_linkpoint.xml",
  "ic_wear_offers.xml",
  "ic_wear_outfits.xml",
  "ic_wear_presence_away.xml",
  "ic_wear_presence_busy.xml",
  "ic_wear_radar.xml",
  "ic_wear_routines.xml",
  "ic_wear_sync.xml",
  "ic_wear_voice_mic.xml",
  "ic_wear_voice_mic_off.xml",
  "ic_wear_volume_off.xml",
  "ic_wear_volume_on.xml",
  "ic_wear_watch.xml",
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
  PresetGroupHeaderIndicator: [
    "LCARS_PILL_CAP",
    "TERMINAL_COLONS",
    "PIP_BOY_BRACKETS",
    "STARGATE_CHEVRON",
    "VERTICAL_RULE",
    "METRO_BAR",
    "MAC_AQUA_GEL",
    "FRUTIGER_AERO_GLOSS",
    "CYBERPUNK_SLASH",
    "M3_EXPRESSIVE_PILL",
    "WINAMP_LED_BAR",
    "WIN95_BEVEL_SQUARE",
    "ORBITAL_BEACON",
    "BRUTALIST_BLOCK",
    "TACTILE_DOT",
    "SOFT_BADGE_DOT",
    "ART_DECO_DIAMOND",
  ],
  ToolPanelLeadingBadge: [
    "NONE",
    "ORBITAL_DOT",
    "STARGATE_CHEVRON",
    "WINAMP_BAR",
    "MAC_AQUA_TRAFFIC_LIGHTS",
    "M3_PILL",
    "PSP_DOT",
    "CYBERPUNK_BRACKET",
    "ART_DECO_DIAMOND",
  ],
  SurfaceCornerFrame: [
    "NONE",
    "PIP_BOY_BRACKETS",
    "STARGATE_TACTICAL_FRAME",
    "CYBERPUNK_CORNER_TICKS",
    "ART_DECO_STEPPED_FRAME",
  ],
  WorldChatBarChromeStyle: [
    "FROSTED_GLASS",
    "FRUTIGER_AERO_GLOSS",
    "PSP_XMB_FROSTED",
    "TOP_PIVOT_ACCENT",
    "BEVEL_3D",
    "SKEUOMORPH_BEVEL",
    "PIP_BOY_BRACKETS",
    "STARGATE_FRAME",
    "CYBERPUNK_TICKS",
    "ART_DECO_STEPPED",
    "STANDARD",
  ],
  NearbyChatToastChromeStyle: [
    "BEVEL_3D",
    "SKEUOMORPH_BEVEL",
    "FRUTIGER_AERO_GLOSS",
    "PSP_XMB_FROSTED",
    "MAC_AQUA_GEL",
    "PIP_BOY_BRACKETS",
    "STARGATE_FRAME",
    "CYBERPUNK_TICKS",
    "ART_DECO_STEPPED",
    "STANDARD",
  ],
  DialogFooterDividerKind: [
    "NONE",
    "EDITORIAL",
    "BRUTALIST",
    "SWISS_HAIRLINE",
    "ART_DECO_RULE",
    "CYBERPUNK_RULE",
    "STARGATE_RULE",
  ],
  SectionTitleDividerKind: [
    "NONE",
    "SINGLE",
    "DOUBLE_EDITORIAL",
    "ART_DECO_RULE",
    "STARGATE_TACTICAL_RULE",
  ],
  SectionTitleLeadingIndicator: [
    "NONE",
    "LCARS_PILL_CAP",
    "CIRCLE_DOT",
    "STARGATE_CHEVRON",
    "ART_DECO_DIAMOND",
    "TERMINAL_PROMPT",
    "WINAMP_LED_DOT",
    "M3_EXPRESSIVE_PILL",
    "CYBERPUNK_CHAMFER",
    "METRO_BAR",
  ],
  RadarPerimeterStyle: [
    "PIP_BOY_SCOPE",
    "STARGATE_CHEVRONS",
    "LIQUID_GLASS_HALO",
    "ORBITAL_DUAL_RING",
    "M3_SUBTLE_FILL",
    "RETRO_BEVEL_RING",
    "GLOSS_SPECULAR_RING",
    "XMB_SILK_RING",
    "CYBERPUNK_CHAMFER",
    "TOP_PIVOT_TICKS",
    "ART_DECO_PERIMETER",
    "STANDARD",
  ],
  SoundRadarReticleStyle: [
    "STARGATE_CHEVRONS",
    "PIP_BOY_COMPASS",
    "CYBERPUNK_OCTAGON",
    "FRUTIGER_AERO_ORB",
    "ART_DECO_PERIMETER",
    "CARDINAL_TICKS",
  ],
  RadarCrosshairStyle: [
    "STARGATE_RETICLE",
    "CYBERPUNK",
    "TOP_PIVOT_PRIMARY",
    "ART_DECO",
    "PIP_BOY_DELEGATED",
    "STANDARD_OUTLINE",
  ],
  RadarRingStyle: [
    "STARGATE_TACTICAL",
    "CYBERPUNK",
    "ART_DECO",
    "PIP_BOY",
    "STANDARD",
  ],
  ScreenHeaderDividerStyle: [
    "NONE",
    "SINGLE",
    "DOUBLE_EDITORIAL",
    "ART_DECO_RULE",
    "STARGATE_TACTICAL_RULE",
  ],
};

export const REQUIRED_CHAMFER_MODES = [
  "NONE",
  "SYMMETRIC_FOUR_CORNER",
  "ASYMMETRIC_TWO_CORNER",
];

export const REQUIRED_SKIN_CONTROL_ENUMS = {
  SliderTrackStyle: [
    "ROUNDED",
    "SHARP",
    "HAIRLINE",
    "TACTILE_GROOVE",
    "CHAMFERED",
    "SEGMENTED_BLOCKS",
    "SEGMENTED_PILLS",
  ],
  SwitchControlStyle: [
    "TERMINAL_BRACKET",
    "METRO_BLOCK",
    "LCARS_PILL",
    "STARGATE_CHAMFER",
    "WINAMP_LED",
    "WIN95_BEVEL",
    "AQUA_GEL",
    "FROSTED_GLASS",
    "AERO_GLOSS",
    "XMB_LINE",
    "SWISS_HAIRLINE",
    "BRUTALIST_BLOCK",
    "SKEUOMORPH_GROOVE",
    "CYBERPUNK_HUD",
    "ART_DECO_DIAMOND",
    "EDITORIAL_RULE",
    "ORBITAL_BEACON",
    "COMPACT_CAPSULE",
    "M3_EXPRESSIVE_PILL",
    "DOCK_PILL",
  ],
  CheckboxControlStyle: [
    "TERMINAL_BOX",
    "METRO_SQUARE",
    "LCARS_PILL",
    "STARGATE_CHAMFER",
    "WIN95_INSET",
    "WINAMP_LED",
    "AQUA_GEL",
    "FROSTED_GLASS",
    "AERO_GLOSS",
    "ART_DECO_DIAMOND",
    "XMB_GLOW",
    "SWISS_HAIRLINE",
    "BRUTALIST_BLOCK",
    "SKEUOMORPH_WELL",
    "CYBERPUNK_HUD",
    "EDITORIAL_RULE",
    "ORBITAL_BEACON",
    "COMPACT_ROUNDED",
    "M3_EXPRESSIVE_BOX",
    "DOCK_ROUNDED",
  ],
  RadioControlStyle: [
    "TERMINAL_RING",
    "METRO_RING",
    "LCARS_PILL",
    "STARGATE_CHAMFER",
    "WIN95_INSET",
    "WINAMP_LED",
    "AQUA_GEL",
    "FROSTED_GLASS",
    "AERO_GLOSS",
    "ART_DECO_DIAMOND",
    "XMB_RING",
    "SWISS_SQUARE",
    "BRUTALIST_SQUARE",
    "SKEUOMORPH_WELL",
    "CYBERPUNK_HUD",
    "EDITORIAL_SQUARE",
    "ORBITAL_BEACON",
    "COMPACT_RING",
    "M3_EXPRESSIVE_RING",
    "DOCK_RING",
  ],
  SliderThumbStyle: [
    "TERMINAL_BLOCK",
    "METRO_BAR",
    "LCARS_PILL",
    "STARGATE_CHAMFER",
    "WINAMP_FADER",
    "WIN95_BEVEL",
    "AQUA_ORB",
    "FROSTED_GLASS",
    "XMB_ORB",
    "ART_DECO_DIAMOND",
    "EDITORIAL_MARKER",
    "M3_EXPRESSIVE_BAR",
    "SWISS_BAR",
    "BRUTALIST_BLOCK",
    "SKEUOMORPH_KNOB",
    "CYBERPUNK_HUD",
    "ORBITAL_BEACON",
    "COMPACT_DOT",
    "DOCK_ORB",
  ],
  SkinProgressStyle: [
    "RETRO_BEVEL",
    "MAC_AQUA_GEL",
    "SKEUOMORPH_GROOVE",
    "SEGMENTED_BLOCKS",
    "SEGMENTED_PILLS",
    "CHAMFERED_HUD",
    "STARGATE_CHEVRONS",
    "HAIRLINE_RULE",
    "SHARP_BLOCK",
    "GLASS_SPECULAR",
    "SOFT_ROUNDED",
  ],
};

export const SKIN_CONTROL_PROFILE_AXES = [
  ["switchStyle", "SwitchControlStyle"],
  ["checkboxStyle", "CheckboxControlStyle"],
  ["radioStyle", "RadioControlStyle"],
  ["sliderThumbStyle", "SliderThumbStyle"],
  ["sliderTrackStyle", "SliderTrackStyle"],
  ["progressStyle", "SkinProgressStyle"],
];

export const REQUIRED_SHADER_UNIFORMS = {
  REFRACTIVE_GLASS_AGSL: [
    "uResolution",
    "uCornerRadii",
    "uDensity",
    "uTint",
    "uAccent",
    "uHighlight",
    "uRefraction",
    "uIsLight",
  ],
  FRUTIGER_AERO_GLOSS_AGSL: ["uResolution", "uBase", "uAccent", "uHighlight"],
};

export const FORBIDDEN_SHADER_UNIFORMS = {
  REFRACTIVE_GLASS_AGSL: ["uCornerRadius", "uBottomCornerRadius"],
};

function validateRefractiveGlassDerivedBoundsAndDensity(
  fileLabel,
  shader,
  uniformNames,
  errors
) {
  for (const legacyUniform of FORBIDDEN_SHADER_UNIFORMS.REFRACTIVE_GLASS_AGSL) {
    if (uniformNames.has(legacyUniform)) {
      errors.push(
        `${fileLabel}: shader "REFRACTIVE_GLASS_AGSL" must not declare removed legacy uniform "${legacyUniform}" (use uCornerRadii)`
      );
    }
  }

  const uDensity = (shader.uniforms || []).find((u) => u.name === "uDensity");
  if (
    uDensity &&
    (uDensity.glslType !== "float" ||
      typeof uDensity.min !== "number" ||
      typeof uDensity.max !== "number" ||
      typeof uDensity.default !== "number" ||
      uDensity.min < 1 ||
      uDensity.min > uDensity.max ||
      uDensity.default < uDensity.min ||
      uDensity.default > uDensity.max)
  ) {
    errors.push(
      `${fileLabel}: shader "REFRACTIVE_GLASS_AGSL" uniform "uDensity" must be a float with min >= 1.0 and valid bounds (min=${uDensity.min}, default=${uDensity.default}, max=${uDensity.max})`
    );
  }

  const bounds = shader.derivedBounds || {};
  if ("fresnelRimMinPx" in bounds) {
    errors.push(
      `${fileLabel}: shader "REFRACTIVE_GLASS_AGSL" derivedBounds must not declare physical-pixel "fresnelRimMinPx" (use dp-scaled fresnelRimMinDp)`
    );
  }
  if (
    typeof bounds.fresnelRimMinDp !== "number" ||
    bounds.fresnelRimMinDp <= 0
  ) {
    errors.push(
      `${fileLabel}: shader "REFRACTIVE_GLASS_AGSL" derivedBounds.fresnelRimMinDp must be a positive number`
    );
  }
  if (
    typeof bounds.innerRimWidthDp !== "number" ||
    bounds.innerRimWidthDp <= 0
  ) {
    errors.push(
      `${fileLabel}: shader "REFRACTIVE_GLASS_AGSL" derivedBounds.innerRimWidthDp must be a positive number`
    );
  }
  if (typeof bounds.innerRimPeakOffsetDp !== "number") {
    errors.push(
      `${fileLabel}: shader "REFRACTIVE_GLASS_AGSL" derivedBounds.innerRimPeakOffsetDp must be a number`
    );
  }
  if (
    typeof bounds.innerRimOuterFeatherDp !== "number" ||
    bounds.innerRimOuterFeatherDp < 0
  ) {
    errors.push(
      `${fileLabel}: shader "REFRACTIVE_GLASS_AGSL" derivedBounds.innerRimOuterFeatherDp must be a non-negative number`
    );
  }
}

export const REQUIRED_WEARABLE_SCREENS = [
  "Overview",
  "IM Reply",
  "IM Thread",
  "Radar",
  "Offers",
  "Outfits",
  "Routines",
  "Camera",
  "Local Chat",
  "Emotes",
];

export const REQUIRED_WEARABLE_ACTION_ROLES = [
  { role: "positive", onRoleName: "onPositive" },
  { role: "confirm", onRoleName: "onConfirm" },
  { role: "active", onRoleName: "onActive" },
];

export const FORBIDDEN_WEARABLE_NON_VOICE_TOKENS = ["voiceLive", "onVoiceLive"];

export const REQUIRED_WEARABLE_FRESHNESS_SURFACES = ["Overview", "Tile"];

export const REQUIRED_WEARABLE_FRESHNESS_TIERS = ["fresh", "aging", "stale"];

export const REQUIRED_WEARABLE_BIDI_SLOTS = [
  "peerName",
  "avatar.displayName",
  "activeRoutineName",
  "routine.name",
  "regionName",
  "senderName",
  "outfitName",
];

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

    if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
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
  let appleSfSymbolCount = 0;
  const validSfSymbolName = /^[a-z0-9]+(\.[a-z0-9]+)*$/;
  const validMinIosVersion = /^[0-9]+\.[0-9]+$/;
  const validRenderingModes = new Set([
    "monochrome",
    "hierarchical",
    "palette",
    "multicolor",
  ]);
  const drawableNames = new Set(
    (data.androidSystemDrawables || []).map((d) => d.resourceName)
  );

  if (
    typeof data.metadata?.source?.appleIconRegistry !== "string" ||
    data.metadata.source.appleIconRegistry.length === 0
  ) {
    errors.push(
      "docs/icon-registry.v1.json: metadata.source.appleIconRegistry must be a non-empty string"
    );
  }

  const wearableDefaults = data.defaults?.wearable;
  if (!wearableDefaults) {
    errors.push(
      `docs/icon-registry.v1.json: missing defaults.wearable specification`
    );
  } else {
    if (wearableDefaults.minOpticalSizeDp > wearableDefaults.maxOpticalSizeDp) {
      errors.push(
        `docs/icon-registry.v1.json: defaults.wearable.minOpticalSizeDp (${wearableDefaults.minOpticalSizeDp}) exceeds maxOpticalSizeDp (${wearableDefaults.maxOpticalSizeDp})`
      );
    }
    if (
      wearableDefaults.complicationSizeDp < wearableDefaults.minOpticalSizeDp ||
      wearableDefaults.complicationSizeDp > wearableDefaults.maxOpticalSizeDp
    ) {
      errors.push(
        `docs/icon-registry.v1.json: defaults.wearable.complicationSizeDp (${wearableDefaults.complicationSizeDp}) must fall within [${wearableDefaults.minOpticalSizeDp}, ${wearableDefaults.maxOpticalSizeDp}]`
      );
    }
    if (
      wearableDefaults.tileIconSizeDp < wearableDefaults.minOpticalSizeDp ||
      wearableDefaults.tileIconSizeDp > wearableDefaults.maxOpticalSizeDp
    ) {
      errors.push(
        `docs/icon-registry.v1.json: defaults.wearable.tileIconSizeDp (${wearableDefaults.tileIconSizeDp}) must fall within [${wearableDefaults.minOpticalSizeDp}, ${wearableDefaults.maxOpticalSizeDp}]`
      );
    }
  }

  let wearableIconCount = 0;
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

    if (entry.wearable) {
      wearableIconCount += 1;
      if (
        wearableDefaults &&
        (entry.wearable.opticalSizeDp < wearableDefaults.minOpticalSizeDp ||
          entry.wearable.opticalSizeDp > wearableDefaults.maxOpticalSizeDp)
      ) {
        errors.push(
          `docs/icon-registry.v1.json: icon "${entry.key}" wearable.opticalSizeDp (${entry.wearable.opticalSizeDp}) must fall within [${wearableDefaults.minOpticalSizeDp}, ${wearableDefaults.maxOpticalSizeDp}]`
        );
      }
    }

    const sf = entry.appleSfSymbol;
    if (!sf || typeof sf !== "object") {
      errors.push(
        `docs/icon-registry.v1.json: icon "${entry.key}" is missing appleSfSymbol mapping`
      );
    } else {
      appleSfSymbolCount += 1;
      if (typeof sf.name !== "string" || !validSfSymbolName.test(sf.name)) {
        errors.push(
          `docs/icon-registry.v1.json: icon "${entry.key}" has invalid appleSfSymbol.name "${sf.name}"`
        );
      }
      if (
        entry.strokeGuidance?.mirrorInRtl === false &&
        sf.requiresExplicitRtlFlip === true
      ) {
        errors.push(
          `docs/icon-registry.v1.json: icon "${entry.key}" sets appleSfSymbol.requiresExplicitRtlFlip=true while strokeGuidance.mirrorInRtl=false`
        );
      }
      if (
        typeof sf.minIosVersion !== "string" ||
        !validMinIosVersion.test(sf.minIosVersion)
      ) {
        errors.push(
          `docs/icon-registry.v1.json: icon "${entry.key}" has invalid appleSfSymbol.minIosVersion "${sf.minIosVersion}"`
        );
      }
      if (!validRenderingModes.has(sf.renderingMode)) {
        errors.push(
          `docs/icon-registry.v1.json: icon "${entry.key}" has invalid appleSfSymbol.renderingMode "${sf.renderingMode}"`
        );
      }
      if (typeof sf.mirrorsInRtl !== "boolean") {
        errors.push(
          `docs/icon-registry.v1.json: icon "${entry.key}" has non-boolean appleSfSymbol.mirrorsInRtl`
        );
      }
    }
  }

  // Verify all required Android system and wearable drawables are registered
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
  for (const reqFile of [
    ...REQUIRED_ANDROID_DRAWABLES,
    ...REQUIRED_WEARABLE_DRAWABLES,
  ]) {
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
      wearableIcons: wearableIconCount,
      androidDrawables: (data.androidSystemDrawables || []).length,
      appleSfSymbols: appleSfSymbolCount,
    },
  };
}

function extractStyleMapKeys(source, exportName) {
  const startPattern = new RegExp(
    `export\\s+const\\s+${exportName}\\s*=\\s*Object\\.freeze\\(\\{`
  );
  const match = startPattern.exec(source);
  if (!match) return null;
  const keys = new Set();
  let depth = 1;
  let i = match.index + match[0].length;
  const len = source.length;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;
  let tokenBuf = "";

  while (i < len && depth > 0) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      i += 1;
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }
    if (inSingle) {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === "'") inSingle = false;
      i += 1;
      continue;
    }
    if (inDouble) {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === '"') inDouble = false;
      i += 1;
      continue;
    }
    if (inTemplate) {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (ch === "`") inTemplate = false;
      i += 1;
      continue;
    }

    if (ch === "/" && next === "/") {
      inLineComment = true;
      i += 2;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i += 2;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      tokenBuf = "";
      i += 1;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      tokenBuf = "";
      i += 1;
      continue;
    }
    if (ch === "`") {
      inTemplate = true;
      tokenBuf = "";
      i += 1;
      continue;
    }

    if (ch === "{") {
      depth += 1;
      tokenBuf = "";
    } else if (ch === "}") {
      depth -= 1;
      tokenBuf = "";
    } else if (depth === 1) {
      if (ch === ":") {
        const key = tokenBuf.trim();
        if (/^[A-Z][A-Z0-9_]*$/.test(key)) {
          keys.add(key);
        }
        tokenBuf = "";
      } else if (/[A-Za-z0-9_]/.test(ch)) {
        tokenBuf += ch;
      } else if (/\s/.test(ch)) {
        // keep tokenBuf until colon or punctuation
      } else {
        tokenBuf = "";
      }
    }
    i += 1;
  }

  return keys;
}

/**
 * Validates docs/skin-contracts.v1.json against docs/skin-contracts-schema.v1.json
 * and checks uniform parameter ranges, palette colorRole validity, 21 NavChrome
 * bindings, 44 chrome enum values, 5 surface treatments, cardLook/chrome parity
 * against docs/layout-variations.json, and React style map coverage in
 * docs/shared/look.js.
 */
export function validateSkinContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "skin-contracts-schema.v1.json");
  const dataPath = path.join(docsDir, "skin-contracts.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  // Load canonical 28 M3 colorScheme keys from docs/palette-schema.v2.json
  const paletteSchemaPath = path.join(docsDir, "palette-schema.v2.json");
  let validColorRoles = null;
  if (fs.existsSync(paletteSchemaPath)) {
    const paletteSchema = JSON.parse(
      fs.readFileSync(paletteSchemaPath, "utf8")
    );
    const colorSchemeProps = paletteSchema?.properties?.colorScheme?.properties;
    if (colorSchemeProps && typeof colorSchemeProps === "object") {
      validColorRoles = new Set(Object.keys(colorSchemeProps));
    }
  }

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
          if (validColorRoles && !validColorRoles.has(u.colorRole)) {
            errors.push(
              `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" references undefined colorRole "${u.colorRole}" (not in docs/palette-schema.v2.json colorScheme)`
            );
          }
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
    if (shaderId === "REFRACTIVE_GLASS_AGSL") {
      validateRefractiveGlassDerivedBoundsAndDensity(
        "docs/skin-contracts.v1.json",
        shader,
        uniformNames,
        errors
      );
    }

    // Verify watch shader-disable policy and flat-surface fallback
    const wp = shader.wearablePolicy;
    if (!wp || typeof wp !== "object") {
      errors.push(
        `docs/skin-contracts.v1.json: shader "${shaderId}" missing wearablePolicy`
      );
    } else {
      if (wp.enabledOnWearable !== false) {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" must set wearablePolicy.enabledOnWearable to false`
        );
      }
      if (wp.enabledInAmbientAod !== false) {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" must set wearablePolicy.enabledInAmbientAod to false`
        );
      }
      if (
        !wp.flatSurfaceFallback ||
        wp.flatSurfaceFallback.surfaceTreatment !== "STANDARD" ||
        wp.flatSurfaceFallback.canvasColor !== "#000000"
      ) {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" wearablePolicy.flatSurfaceFallback must specify STANDARD treatment on #000000 canvas`
        );
      }
    }
  }

  // Validate wearable AOD accessibility guardrails
  const aod = data.accessibilityGuardrails?.wearableAod;
  if (!aod || typeof aod !== "object") {
    errors.push(
      `docs/skin-contracts.v1.json: accessibilityGuardrails missing wearableAod`
    );
  } else {
    if (
      typeof aod.maxOnPixelLuminanceRatio !== "number" ||
      aod.maxOnPixelLuminanceRatio <= 0 ||
      aod.maxOnPixelLuminanceRatio > 0.15
    ) {
      errors.push(
        `docs/skin-contracts.v1.json: accessibilityGuardrails.wearableAod.maxOnPixelLuminanceRatio (${aod.maxOnPixelLuminanceRatio}) must be in (0, 0.15]`
      );
    }
    if (
      typeof aod.maxRelativeLuminance !== "number" ||
      aod.maxRelativeLuminance < 0.05 ||
      aod.maxRelativeLuminance > 0.6
    ) {
      errors.push(
        `docs/skin-contracts.v1.json: accessibilityGuardrails.wearableAod.maxRelativeLuminance (${aod.maxRelativeLuminance}) must be in [0.05, 0.6]`
      );
    }
    if (
      typeof aod.minTextContrastRatio !== "number" ||
      aod.minTextContrastRatio < 4.5
    ) {
      errors.push(
        `docs/skin-contracts.v1.json: accessibilityGuardrails.wearableAod.minTextContrastRatio (${aod.minTextContrastRatio}) must be >= 4.5`
      );
    }
    if (aod.requirePureBlackCanvas !== true) {
      errors.push(
        `docs/skin-contracts.v1.json: accessibilityGuardrails.wearableAod.requirePureBlackCanvas must be true`
      );
    }
    if (aod.disableRuntimeShaders !== true) {
      errors.push(
        `docs/skin-contracts.v1.json: accessibilityGuardrails.wearableAod.disableRuntimeShaders must be true`
      );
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

  // Validate all 146 chrome enum values across 15 chrome enums
  let chromeEnumTotal = 0;
  const declaredChromeEnums = new Map();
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
    declaredChromeEnums.set(enumName, seen);
    chromeEnumTotal += seen.size;
  }

  // Validate every navChrome entry binds valid SliderTrackStyle, LoginHeaderStyle, and PreviewCardChrome
  const CHROME_BINDING_FIELDS = [
    ["sliderTrackStyle", "SliderTrackStyle"],
    ["loginHeaderStyle", "LoginHeaderStyle"],
    ["previewCardChrome", "PreviewCardChrome"],
  ];
  for (const entry of data.navChrome || []) {
    for (const [field, enumName] of CHROME_BINDING_FIELDS) {
      const boundValue = entry[field];
      const allowedValues = declaredChromeEnums.get(enumName);
      if (typeof boundValue !== "string" || boundValue.trim() === "") {
        errors.push(
          `docs/skin-contracts.v1.json: NavChrome "${entry.name}" is missing required chrome enum binding "${field}"`
        );
      } else if (allowedValues && !allowedValues.has(boundValue)) {
        errors.push(
          `docs/skin-contracts.v1.json: NavChrome "${entry.name}" ${field} "${boundValue}" is not declared in chromeEnums.${enumName}`
        );
      }
    }
  }

  // Verify every cardLook and chrome enum binding in docs/layout-variations.json
  // matches the corresponding navChrome entry
  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  if (fs.existsSync(layoutVariationsPath)) {
    const lv = JSON.parse(fs.readFileSync(layoutVariationsPath, "utf8"));
    const layoutById = new Map();
    for (const layout of lv.layouts || []) {
      layoutById.set(layout.id, layout);
      if (!mappedCardLooks.has(layout.cardLook)) {
        errors.push(
          `docs/skin-contracts.v1.json: layout "${layout.id}" cardLook "${layout.cardLook}" is not mapped in surfaceTreatments`
        );
      }
    }
    for (const [navName, layoutId] of Object.entries(NAV_CHROME_TO_LAYOUT_ID)) {
      const navEntry = navEntriesByName.get(navName);
      if (!navEntry) continue;
      if (!layoutById.has(layoutId)) {
        errors.push(
          `docs/skin-contracts.v1.json: NavChrome "${navName}" maps to missing layout "${layoutId}" in docs/layout-variations.json`
        );
        continue;
      }
      const layoutEntry = layoutById.get(layoutId);
      if (navEntry.webCardLook !== layoutEntry.cardLook) {
        errors.push(
          `docs/skin-contracts.v1.json: NavChrome "${navName}" webCardLook "${navEntry.webCardLook}" does not match docs/layout-variations.json layout "${layoutId}" cardLook "${layoutEntry.cardLook}"`
        );
      }
      for (const [field] of CHROME_BINDING_FIELDS) {
        if (
          typeof layoutEntry[field] !== "string" ||
          layoutEntry[field] !== navEntry[field]
        ) {
          errors.push(
            `docs/skin-contracts.v1.json: NavChrome "${navName}" ${field} "${navEntry[field]}" does not match docs/layout-variations.json layout "${layoutId}" ${field} "${layoutEntry[field]}"`
          );
        }
      }
    }
  }

  // Verify React / shared style maps in docs/shared/look.js cover all 44 chrome enum values
  const sharedLookPath = path.join(docsDir, "shared", "look.js");
  if (fs.existsSync(sharedLookPath)) {
    const lookSource = fs.readFileSync(sharedLookPath, "utf8");
    const STYLE_MAP_EXPORTS = [
      ["SliderTrackStyle", "SLIDER_TRACK_STYLE_BUILDERS"],
      ["LoginHeaderStyle", "LOGIN_HEADER_STYLE_BUILDERS"],
      ["PreviewCardChrome", "PREVIEW_CARD_CHROME_BUILDERS"],
    ];
    for (const [enumName, exportName] of STYLE_MAP_EXPORTS) {
      const mapKeys = extractStyleMapKeys(lookSource, exportName);
      if (!mapKeys) {
        errors.push(
          `docs/shared/look.js: missing exported React style map "${exportName}" for ${enumName}`
        );
        continue;
      }
      const expectedValues = declaredChromeEnums.get(enumName) || new Set();
      for (const enumVal of expectedValues) {
        if (!mapKeys.has(enumVal)) {
          errors.push(
            `docs/shared/look.js: "${exportName}" is missing React style map entry for ${enumName}.${enumVal}`
          );
        }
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

  // Settings sub-sections: expanded and collapsed sections must be disjoint for every area
  const subSections = data.settingsPanels?.subSections || {};
  for (const area of [
    "graphics",
    "hudOverlay",
    "controls",
    "developer",
    "chatAndPrivacy",
  ]) {
    const areaCfg = subSections[area];
    if (!areaCfg) continue;
    const expandedSub = new Set(areaCfg.defaultExpandedSections || []);
    for (const sec of areaCfg.defaultCollapsedSections || []) {
      if (expandedSub.has(sec)) {
        errors.push(
          `docs/declutter-contracts.v1.json: settingsPanels.subSections.${area} section "${sec}" cannot be both expanded and collapsed`
        );
      }
    }
  }

  // EEP Editor expanded + collapsed groups must partition all 6 canonical groups
  const expandedEep = new Set(data.eepEditor?.defaultExpandedGroups || []);
  const collapsedEep = new Set(data.eepEditor?.defaultCollapsedGroups || []);
  for (const groupId of collapsedEep) {
    if (expandedEep.has(groupId)) {
      errors.push(
        `docs/declutter-contracts.v1.json: eepEditor group "${groupId}" cannot be both expanded and collapsed`
      );
    }
  }
  const allEep = new Set([...expandedEep, ...collapsedEep]);
  for (const canonical of [
    "sun_moon_geometry",
    "sunlight_horizon",
    "atmosphere_clouds_ibl",
    "water_absorption_fog",
    "surface_reflections",
    "day_cycle_scrubber",
  ]) {
    if (!allEep.has(canonical)) {
      errors.push(
        `docs/declutter-contracts.v1.json: eepEditor missing canonical group "${canonical}"`
      );
    }
  }
  for (const groupId of data.eepEditor?.nonCollapsibleGroups || []) {
    if (!expandedEep.has(groupId)) {
      errors.push(
        `docs/declutter-contracts.v1.json: eepEditor non-collapsible group "${groupId}" must be in defaultExpandedGroups`
      );
    }
  }

  // Wearable HUD active and ambient AOD modes must have disjoint visible/hidden sets
  const wearHud = data.wearableHud;
  if (wearHud) {
    const activeVisible = new Set(wearHud.activeMode?.visibleElements || []);
    for (const hidden of wearHud.activeMode?.hiddenElements || []) {
      if (activeVisible.has(hidden)) {
        errors.push(
          `docs/declutter-contracts.v1.json: wearableHud.activeMode element "${hidden}" cannot be both visible and hidden`
        );
      }
    }
    const ambientVisible = new Set(
      wearHud.ambientAodMode?.visibleElements || []
    );
    const ambientHidden = new Set(wearHud.ambientAodMode?.hiddenElements || []);
    for (const hidden of ambientHidden) {
      if (ambientVisible.has(hidden)) {
        errors.push(
          `docs/declutter-contracts.v1.json: wearableHud.ambientAodMode element "${hidden}" cannot be both visible and hidden`
        );
      }
    }
    if (wearHud.ambientAodMode?.hideSecondaryHudChrome !== true) {
      errors.push(
        `docs/declutter-contracts.v1.json: wearableHud.ambientAodMode.hideSecondaryHudChrome must be true`
      );
    }
    for (const secondaryEl of ["PRIMARY_ACTION", "VOICE_STATUS"]) {
      if (!ambientHidden.has(secondaryEl)) {
        errors.push(
          `docs/declutter-contracts.v1.json: wearableHud.ambientAodMode must hide secondary chrome "${secondaryEl}"`
        );
      }
    }
  }

  // Parcel/Estate admin expanded and collapsed sections must be disjoint, and danger sections must default collapsed
  const expandedParcelEstate = new Set(
    data.parcelEstateAdmin?.defaultExpandedSections || []
  );
  const collapsedParcelEstate = new Set(
    data.parcelEstateAdmin?.defaultCollapsedSections || []
  );
  const dangerParcelEstate = new Set(
    data.parcelEstateAdmin?.dangerSections || []
  );
  for (const sectionId of collapsedParcelEstate) {
    if (expandedParcelEstate.has(sectionId)) {
      errors.push(
        `docs/declutter-contracts.v1.json: parcelEstateAdmin section "${sectionId}" cannot be both expanded and collapsed`
      );
    }
  }
  if (data.parcelEstateAdmin?.dangerSectionsDefaultCollapsed) {
    for (const dangerId of dangerParcelEstate) {
      if (expandedParcelEstate.has(dangerId)) {
        errors.push(
          `docs/declutter-contracts.v1.json: parcelEstateAdmin danger section "${dangerId}" cannot be in defaultExpandedSections`
        );
      }
      if (!collapsedParcelEstate.has(dangerId)) {
        errors.push(
          `docs/declutter-contracts.v1.json: parcelEstateAdmin danger section "${dangerId}" must be in defaultCollapsedSections`
        );
      }
    }
  }

  // Area Search expanded + collapsed sections must partition all 9 canonical sections
  const expandedArea = new Set(
    data.areaSearchFilters?.defaultExpandedSections || []
  );
  const collapsedArea = new Set(
    data.areaSearchFilters?.defaultCollapsedSections || []
  );
  for (const sec of collapsedArea) {
    if (expandedArea.has(sec)) {
      errors.push(
        `docs/declutter-contracts.v1.json: areaSearchFilters section "${sec}" cannot be both expanded and collapsed`
      );
    }
  }
  const allArea = new Set([...expandedArea, ...collapsedArea]);
  for (const canonical of [
    "display",
    "range",
    "sort",
    "objectFlags",
    "clickAction",
    "distance",
    "exclude",
    "permissions",
    "forSale",
  ]) {
    if (!allArea.has(canonical)) {
      errors.push(
        `docs/declutter-contracts.v1.json: areaSearchFilters missing canonical section "${canonical}"`
      );
    }
  }

  // Appearance editors: expanded vs collapsed sections and primary vs overflow actions must be disjoint
  const appearanceCfg = data.appearanceEditors || {};
  const expandedAppearance = new Set(
    appearanceCfg.defaultExpandedSections || []
  );
  for (const sec of appearanceCfg.defaultCollapsedSections || []) {
    if (expandedAppearance.has(sec)) {
      errors.push(
        `docs/declutter-contracts.v1.json: appearanceEditors section "${sec}" cannot be both expanded and collapsed`
      );
    }
  }
  const primaryBodyShape = new Set(
    appearanceCfg.bodyShapePrimaryHeaderActions || []
  );
  for (const act of appearanceCfg.bodyShapeOverflowActions || []) {
    if (primaryBodyShape.has(act)) {
      errors.push(
        `docs/declutter-contracts.v1.json: appearanceEditors bodyShape action "${act}" cannot be both primary and overflow`
      );
    }
  }
  const primaryInspector = new Set(
    appearanceCfg.outfitsInspectorPrimaryActions || []
  );
  for (const act of appearanceCfg.outfitsInspectorOverflowActions || []) {
    if (primaryInspector.has(act)) {
      errors.push(
        `docs/declutter-contracts.v1.json: appearanceEditors outfitsInspector action "${act}" cannot be both primary and overflow`
      );
    }
  }

  // Build Studio: unique tab IDs, unique section IDs, and defaultExpandedSectionId must match defaultExpanded flags
  const buildStudioCfg = data.buildStudio;
  if (buildStudioCfg && Array.isArray(buildStudioCfg.tabs)) {
    const seenTabIds = new Set();
    const maxExpanded = buildStudioCfg.maxDefaultExpandedSectionsPerTab ?? 1;
    for (const tab of buildStudioCfg.tabs) {
      if (seenTabIds.has(tab.id)) {
        errors.push(
          `docs/declutter-contracts.v1.json: buildStudio duplicate tab id "${tab.id}"`
        );
      }
      seenTabIds.add(tab.id);
      const sections = Array.isArray(tab.sections) ? tab.sections : [];
      const sectionIds = new Set();
      const expandedSectionIds = [];
      for (const sec of sections) {
        if (sectionIds.has(sec.id)) {
          errors.push(
            `docs/declutter-contracts.v1.json: buildStudio tab "${tab.id}" duplicate section id "${sec.id}"`
          );
        }
        sectionIds.add(sec.id);
        if (sec.defaultExpanded) {
          expandedSectionIds.push(sec.id);
        }
      }
      if (expandedSectionIds.length > maxExpanded) {
        errors.push(
          `docs/declutter-contracts.v1.json: buildStudio tab "${tab.id}" has ${expandedSectionIds.length} defaultExpanded sections, exceeding maxDefaultExpandedSectionsPerTab (${maxExpanded})`
        );
      }
      if (tab.defaultExpandedSectionId === null) {
        if (expandedSectionIds.length > 0) {
          errors.push(
            `docs/declutter-contracts.v1.json: buildStudio tab "${
              tab.id
            }" has defaultExpandedSectionId=null but marks [${expandedSectionIds.join(
              ", "
            )}] as defaultExpanded`
          );
        }
      } else {
        if (!sectionIds.has(tab.defaultExpandedSectionId)) {
          errors.push(
            `docs/declutter-contracts.v1.json: buildStudio tab "${tab.id}" defaultExpandedSectionId "${tab.defaultExpandedSectionId}" does not match any section id`
          );
        }
        if (
          expandedSectionIds.length !== 1 ||
          expandedSectionIds[0] !== tab.defaultExpandedSectionId
        ) {
          errors.push(
            `docs/declutter-contracts.v1.json: buildStudio tab "${tab.id}" defaultExpandedSectionId "${tab.defaultExpandedSectionId}" must match the single defaultExpanded section`
          );
        }
      }
    }
  }

  // Sound controls: expanded and collapsed sections must be disjoint
  const expandedSound = new Set(
    data.soundControls?.defaultExpandedSections || []
  );
  for (const sec of data.soundControls?.defaultCollapsedSections || []) {
    if (expandedSound.has(sec)) {
      errors.push(
        `docs/declutter-contracts.v1.json: soundControls section "${sec}" cannot be both expanded and collapsed`
      );
    }
  }

  // World AO: alwaysVisibleSections and defaultCollapsedSections must be disjoint
  const visibleAo = new Set(data.worldAo?.alwaysVisibleSections || []);
  for (const sec of data.worldAo?.defaultCollapsedSections || []) {
    if (visibleAo.has(sec)) {
      errors.push(
        `docs/declutter-contracts.v1.json: worldAo section "${sec}" cannot be both always visible and default collapsed`
      );
    }
  }

  // Routines and Rules: expanded and collapsed sections must be disjoint
  const expandedRoutines = new Set(
    data.routinesAndRules?.defaultExpandedSections || []
  );
  for (const sec of data.routinesAndRules?.defaultCollapsedSections || []) {
    if (expandedRoutines.has(sec)) {
      errors.push(
        `docs/declutter-contracts.v1.json: routinesAndRules section "${sec}" cannot be both expanded and collapsed`
      );
    }
  }

  // Phototools sub-panels: expanded and collapsed sections must be disjoint
  const expandedPhototools = new Set(
    data.phototoolsSubPanels?.defaultExpandedSections || []
  );
  for (const sec of data.phototoolsSubPanels?.defaultCollapsedSections || []) {
    if (expandedPhototools.has(sec)) {
      errors.push(
        `docs/declutter-contracts.v1.json: phototoolsSubPanels section "${sec}" cannot be both expanded and collapsed`
      );
    }
  }

  // Vehicle HUD: compactMinWidthDp must not exceed compactMaxWidthDp
  if (
    typeof data.vehicleHud?.compactMinWidthDp === "number" &&
    typeof data.vehicleHud?.compactMaxWidthDp === "number" &&
    data.vehicleHud.compactMinWidthDp > data.vehicleHud.compactMaxWidthDp
  ) {
    errors.push(
      `docs/declutter-contracts.v1.json: vehicleHud.compactMinWidthDp (${data.vehicleHud.compactMinWidthDp}) cannot exceed compactMaxWidthDp (${data.vehicleHud.compactMaxWidthDp})`
    );
  }

  // Profile quick actions: primary and overflow/moderation actions must be disjoint
  const profileQaCfg = data.profileQuickActions || {};
  const primaryProfileQa = new Set(profileQaCfg.visiblePrimaryActions || []);
  if (primaryProfileQa.size > (profileQaCfg.maxPrimaryResidentActions ?? 2)) {
    errors.push(
      `docs/declutter-contracts.v1.json: profileQuickActions visiblePrimaryActions exceeds maxPrimaryResidentActions`
    );
  }
  for (const act of [
    ...(profileQaCfg.overflowActions || []),
    ...(profileQaCfg.overflowModerationActions || []),
  ]) {
    if (primaryProfileQa.has(act)) {
      errors.push(
        `docs/declutter-contracts.v1.json: profileQuickActions action "${act}" cannot be both primary and overflow`
      );
    }
  }

  // Friend detail sheet: expanded + collapsed sections must partition all 6 canonical sections, danger sections collapsed
  const friendDetailCfg = data.friendDetailSheet || {};
  const expandedFriendDetail = new Set(
    friendDetailCfg.defaultExpandedSections || []
  );
  const collapsedFriendDetail = new Set(
    friendDetailCfg.defaultCollapsedSections || []
  );
  for (const sec of collapsedFriendDetail) {
    if (expandedFriendDetail.has(sec)) {
      errors.push(
        `docs/declutter-contracts.v1.json: friendDetailSheet section "${sec}" cannot be both expanded and collapsed`
      );
    }
  }
  const allFriendDetail = new Set([
    ...expandedFriendDetail,
    ...collapsedFriendDetail,
  ]);
  for (const canonical of [
    "social",
    "utilities",
    "moderation",
    "permissions",
    "aliasAndSets",
    "identityLinksAndNotes",
  ]) {
    if (!allFriendDetail.has(canonical)) {
      errors.push(
        `docs/declutter-contracts.v1.json: friendDetailSheet missing canonical section "${canonical}"`
      );
    }
  }
  for (const dangerId of friendDetailCfg.dangerSections || []) {
    if (expandedFriendDetail.has(dangerId)) {
      errors.push(
        `docs/declutter-contracts.v1.json: friendDetailSheet danger section "${dangerId}" cannot be in defaultExpandedSections`
      );
    }
    if (!collapsedFriendDetail.has(dangerId)) {
      errors.push(
        `docs/declutter-contracts.v1.json: friendDetailSheet danger section "${dangerId}" must be in defaultCollapsedSections`
      );
    }
  }

  // Group notification rules: expanded + collapsed sections must partition all 4 canonical sections
  const groupNotifCfg = data.groupNotificationRules || {};
  const expandedGroupNotif = new Set(
    groupNotifCfg.defaultExpandedSections || []
  );
  const collapsedGroupNotif = new Set(
    groupNotifCfg.defaultCollapsedSections || []
  );
  for (const sec of collapsedGroupNotif) {
    if (expandedGroupNotif.has(sec)) {
      errors.push(
        `docs/declutter-contracts.v1.json: groupNotificationRules section "${sec}" cannot be both expanded and collapsed`
      );
    }
  }
  const allGroupNotif = new Set([
    ...expandedGroupNotif,
    ...collapsedGroupNotif,
  ]);
  for (const canonical of [
    "deliveryMode",
    "quietHours",
    "mutedSpamKeywords",
    "watchedKeywords",
  ]) {
    if (!allGroupNotif.has(canonical)) {
      errors.push(
        `docs/declutter-contracts.v1.json: groupNotificationRules missing canonical section "${canonical}"`
      );
    }
  }

  // Event detail dialog: primary and overflow footer actions must be disjoint
  const eventDialogCfg = data.eventDetailDialog || {};
  const primaryEventFooter = new Set(eventDialogCfg.primaryFooterActions || []);
  if (primaryEventFooter.size > (eventDialogCfg.maxPrimaryFooterActions ?? 2)) {
    errors.push(
      `docs/declutter-contracts.v1.json: eventDetailDialog primaryFooterActions exceeds maxPrimaryFooterActions`
    );
  }
  for (const act of eventDialogCfg.overflowMenuActions || []) {
    if (primaryEventFooter.has(act)) {
      errors.push(
        `docs/declutter-contracts.v1.json: eventDetailDialog action "${act}" cannot be both primary and overflow`
      );
    }
  }

  const merchantTemplatesCfg = data.merchantReplyTemplates || {};
  return {
    valid: errors.length === 0,
    errors,
    counts: {
      contracts: 25,
      parcelAudioTriggers: (data.parcelAudioBar?.showWhen || []).length,
      voiceVisibleStates: visibleVoice.size,
      moreHubCategories: allMore.size,
      defaultExpandedSettingsPanels: expandedPanels.size,
      chatOverflowActions: (data.chatChrome?.overflowMenuActions || []).length,
      worldHudCompactEssentials: (
        data.worldHud?.defaultTopEssentialsCompact || []
      ).length,
      eepEditorGroups: allEep.size,
      wearableHudActiveElements: (wearHud?.activeMode?.visibleElements || [])
        .length,
      wearableHudAmbientElements: (
        wearHud?.ambientAodMode?.visibleElements || []
      ).length,
      parcelEstateAdminSections:
        expandedParcelEstate.size + collapsedParcelEstate.size,
      parcelEstateDangerSections: dangerParcelEstate.size,
      areaSearchSections: allArea.size,
      appearanceEditorOverflowActions: (
        appearanceCfg.bodyShapeOverflowActions || []
      ).length,
      soundControlsCollapsedSections: (
        data.soundControls?.defaultCollapsedSections || []
      ).length,
      worldAoCollapsedSections: (data.worldAo?.defaultCollapsedSections || [])
        .length,
      routinesCollapsedSections: (
        data.routinesAndRules?.defaultCollapsedSections || []
      ).length,
      phototoolsCollapsedSections: (
        data.phototoolsSubPanels?.defaultCollapsedSections || []
      ).length,
      quickPrefsDeveloperOnlyKeys: (
        data.quickPrefsGating?.developerOnlyPrefKeys || []
      ).length,
      vehicleHudWrappingRows: (data.vehicleHud?.wrappingActionRows || [])
        .length,
      profileQuickActionsOverflow:
        (profileQaCfg.overflowActions || []).length +
        (profileQaCfg.overflowModerationActions || []).length,
      friendDetailSections: allFriendDetail.size,
      groupNotificationRuleSections: allGroupNotif.size,
      eventDetailOverflowActions: (eventDialogCfg.overflowMenuActions || [])
        .length,
      merchantReplyTemplateOverflowActions: (
        merchantTemplatesCfg.overflowMenuActions || []
      ).length,
    },
  };
}

const NON_PALETTE_CONTRACT_FILES = new Set([
  "layout-variations.json",
  "layout-schema.v2.json",
  "layout-schema.v3.json",
  "layout-schema.v4.json",
  "palette-schema.v2.json",
  "palette-schema.v3.json",
  "icon-registry.v1.json",
  "icon-registry-schema.v1.json",
  "skin-contracts.v1.json",
  "skin-contracts-schema.v1.json",
  "skin-contracts.v2.json",
  "skin-contracts-schema.v2.json",
  "screen-catalog.json",
  "screen-catalog.schema.json",
  "android-overlay-allowlist.json",
  "navigation-taxonomy.v1.json",
  "declutter-contracts.v1.json",
  "declutter-contracts-schema.v1.json",
  "motion-contracts.v1.json",
  "motion-contracts-schema.v1.json",
  "guardrail-contracts.v1.json",
  "guardrail-contracts-schema.v1.json",
  "form-factor-tokens.v1.json",
  "form-factor-tokens-schema.v1.json",
  "wearable-component-states.v1.json",
  "wearable-component-states-schema.v1.json",
  "wearable-ergonomics.v1.json",
  "wearable-ergonomics-schema.v1.json",
  "wear-companion-tokens.v1.json",
  "wear-companion-tokens-schema.v1.json",
]);

/**
 * Validates wearable OLED/AOD adaptation coverage and WCAG contrast across all
 * palette JSON manifests in docs/.
 */
export function validateWearablePaletteCoverage(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];
  const paletteFiles = fs
    .readdirSync(docsDir)
    .filter(
      (f) =>
        f.endsWith(".json") &&
        !NON_PALETTE_CONTRACT_FILES.has(f) &&
        !f.includes("-schema.")
    )
    .sort();

  const palettesBySlug = new Map();
  let lightPalettes = 0;
  for (const file of paletteFiles) {
    const palette = JSON.parse(
      fs.readFileSync(path.join(docsDir, file), "utf8")
    );
    const slug = file.replace(/\.json$/, "");
    palettesBySlug.set(slug, palette);
    if (palette.darkMode === false) lightPalettes += 1;
  }

  errors.push(...validateWearablePaletteContracts(palettesBySlug));

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      palettes: paletteFiles.length,
      lightPalettes,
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

/**
 * Validates docs/wearable-ergonomics.v1.json against
 * docs/wearable-ergonomics-schema.v1.json and cross-checks all referenced
 * wearable icon keys and system drawables against docs/icon-registry.v1.json.
 */
export function validateWearableErgonomics(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "wearable-ergonomics-schema.v1.json");
  const dataPath = path.join(docsDir, "wearable-ergonomics.v1.json");
  const iconRegPath = path.join(docsDir, "icon-registry.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  const iconReg = JSON.parse(fs.readFileSync(iconRegPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/wearable-ergonomics.v1.json: $schema (${data.$schema}) does not match wearable-ergonomics-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/wearable-ergonomics.v1.json: ${err}`);
  }

  const iconsByKey = new Map((iconReg.icons || []).map((i) => [i.key, i]));
  const drawablesByName = new Map(
    (iconReg.androidSystemDrawables || []).map((d) => [d.resourceName, d])
  );

  function verifyWearableIconKey(
    iconKey,
    contextLabel,
    { requireComplication = false, requireTile = false } = {}
  ) {
    const entry = iconsByKey.get(iconKey);
    if (!entry) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: ${contextLabel} references unknown icon key "${iconKey}" not in docs/icon-registry.v1.json`
      );
      return;
    }
    if (!entry.wearable) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: ${contextLabel} references icon "${iconKey}" which is missing wearable metadata in docs/icon-registry.v1.json`
      );
      return;
    }
    if (!entry.wearable.monochrome) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: ${contextLabel} icon "${iconKey}" must have wearable.monochrome = true`
      );
    }
    if (requireComplication && !entry.wearable.complicationEligible) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: ${contextLabel} icon "${iconKey}" must have wearable.complicationEligible = true`
      );
    }
    if (requireTile && !entry.wearable.tileEligible) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: ${contextLabel} icon "${iconKey}" must have wearable.tileEligible = true`
      );
    }
  }

  // Verify 192dp reference viewport stacks binary actions vertically
  if (
    typeof data.binaryActions?.stackBelowViewportDp === "number" &&
    typeof data.roundSafeInsets?.referenceViewportDp === "number" &&
    data.binaryActions.stackBelowViewportDp <=
      data.roundSafeInsets.referenceViewportDp
  ) {
    errors.push(
      `docs/wearable-ergonomics.v1.json: binaryActions.stackBelowViewportDp (${data.binaryActions.stackBelowViewportDp}) must exceed roundSafeInsets.referenceViewportDp (${data.roundSafeInsets.referenceViewportDp})`
    );
  }

  // Cross-check Overview grouped section icon keys
  let overviewActionCount = 0;
  const seenActionIds = new Set();
  for (const section of data.overviewGroups?.sections || []) {
    for (const item of section.items || []) {
      overviewActionCount += 1;
      if (seenActionIds.has(item.actionId)) {
        errors.push(
          `docs/wearable-ergonomics.v1.json: duplicate overviewGroups actionId "${item.actionId}"`
        );
      }
      seenActionIds.add(item.actionId);
      verifyWearableIconKey(
        item.iconKey,
        `overviewGroups.sections["${section.id}"].items["${item.actionId}"]`
      );
    }
  }

  // Cross-check binary action icons
  if (data.binaryActions?.acceptIconKey) {
    verifyWearableIconKey(
      data.binaryActions.acceptIconKey,
      "binaryActions.acceptIconKey"
    );
  }
  if (data.binaryActions?.declineIconKey) {
    verifyWearableIconKey(
      data.binaryActions.declineIconKey,
      "binaryActions.declineIconKey"
    );
  }

  // Cross-check complication states, drawables, and IM deep-link invariant
  const seenComplicationStates = new Set();
  for (const comp of data.complications?.states || []) {
    seenComplicationStates.add(comp.state);
    verifyWearableIconKey(
      comp.iconKey,
      `complications.states["${comp.state}"]`,
      { requireComplication: true }
    );
    const drawable = drawablesByName.get(comp.drawableResource);
    if (!drawable) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: complication state "${comp.state}" references unknown drawable "${comp.drawableResource}"`
      );
    } else if (drawable.semanticRole !== "complication") {
      errors.push(
        `docs/wearable-ergonomics.v1.json: complication state "${comp.state}" drawable "${comp.drawableResource}" must have semanticRole "complication" (got "${drawable.semanticRole}")`
      );
    }
    if (comp.state === "unread_im" && comp.deepLinkRoute !== "IM") {
      errors.push(
        `docs/wearable-ergonomics.v1.json: complication state "unread_im" must target deepLinkRoute "IM" (got "${comp.deepLinkRoute}")`
      );
    }
  }
  for (const reqState of ["unread_im", "online_friends", "offline"]) {
    if (!seenComplicationStates.has(reqState)) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: complications.states missing required state "${reqState}"`
      );
    }
  }

  // Cross-check Tile preview asset and quick-action icon keys
  const previewRes = data.tilePreview?.previewDrawableResource;
  if (previewRes) {
    const previewDrawable = drawablesByName.get(previewRes);
    if (!previewDrawable) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: tilePreview.previewDrawableResource "${previewRes}" not found in docs/icon-registry.v1.json`
      );
    } else if (previewDrawable.semanticRole !== "tile") {
      errors.push(
        `docs/wearable-ergonomics.v1.json: tilePreview.previewDrawableResource "${previewRes}" must have semanticRole "tile" (got "${previewDrawable.semanticRole}")`
      );
    }
    if (
      data.tilePreview?.disallowLauncherIconReuse &&
      /launcher/i.test(previewRes)
    ) {
      errors.push(
        `docs/wearable-ergonomics.v1.json: tilePreview.previewDrawableResource "${previewRes}" must not reuse a launcher icon`
      );
    }
  }
  for (const key of data.tilePreview?.quickActionIconKeys || []) {
    verifyWearableIconKey(key, "tilePreview.quickActionIconKeys", {
      requireTile: true,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      overviewSections: (data.overviewGroups?.sections || []).length,
      overviewActions: overviewActionCount,
      complicationStates: seenComplicationStates.size,
      tileQuickActions: (data.tilePreview?.quickActionIconKeys || []).length,
    },
  };
}

/**
 * Validates docs/wearable-component-states.v1.json against
 * docs/wearable-component-states-schema.v1.json and verifies semantic invariants
 * for offline mutation gating, non-voice token separation, ordered staleness
 * thresholds, and mandatory BiDi isolation slots.
 */
export function validateWearableComponentStates(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(
    docsDir,
    "wearable-component-states-schema.v1.json"
  );
  const dataPath = path.join(docsDir, "wearable-component-states.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/wearable-component-states.v1.json: $schema (${data.$schema}) does not match wearable-component-states-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/wearable-component-states.v1.json: ${err}`);
  }

  // 1. Semantic action tokens: positive/confirm/active map to ok/onok, contrast >= 4.5,
  //    and non-voice actions are forbidden from mapping to voiceLive / onVoiceLive.
  const actionTokens = data.semanticActionTokens || {};
  if (
    typeof actionTokens.minTextContrastRatio !== "number" ||
    actionTokens.minTextContrastRatio < 4.5
  ) {
    errors.push(
      `docs/wearable-component-states.v1.json: semanticActionTokens.minTextContrastRatio must be >= 4.5`
    );
  }

  const forbiddenSet = new Set(actionTokens.forbiddenNonVoiceTokens || []);
  for (const tok of FORBIDDEN_WEARABLE_NON_VOICE_TOKENS) {
    if (!forbiddenSet.has(tok)) {
      errors.push(
        `docs/wearable-component-states.v1.json: semanticActionTokens.forbiddenNonVoiceTokens must include "${tok}"`
      );
    }
  }

  const roles = actionTokens.roles || {};
  for (const { role, onRoleName } of REQUIRED_WEARABLE_ACTION_ROLES) {
    const def = roles[role];
    if (!def) {
      errors.push(
        `docs/wearable-component-states.v1.json: missing required semantic action role "${role}"`
      );
      continue;
    }
    if (def.containerToken !== "ok" || def.contentToken !== "onok") {
      errors.push(
        `docs/wearable-component-states.v1.json: semantic action role "${role}" must map to containerToken "ok" and contentToken "onok" (got "${def.containerToken}" / "${def.contentToken}")`
      );
    }
    if (def.onRoleName !== onRoleName) {
      errors.push(
        `docs/wearable-component-states.v1.json: semantic action role "${role}" must declare onRoleName "${onRoleName}"`
      );
    }
    if (def.voiceOnly !== false) {
      errors.push(
        `docs/wearable-component-states.v1.json: semantic action role "${role}" must set voiceOnly to false`
      );
    }
  }

  if (roles.voiceLive && roles.voiceLive.voiceOnly !== true) {
    errors.push(
      `docs/wearable-component-states.v1.json: semantic action role "voiceLive" must set voiceOnly to true`
    );
  }

  for (const binding of actionTokens.actionBindings || []) {
    if (
      binding.isVoiceAction === false &&
      FORBIDDEN_WEARABLE_NON_VOICE_TOKENS.includes(binding.tokenRole)
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: non-voice action "${binding.actionId}" on "${binding.surface}" cannot bind to forbidden voice token "${binding.tokenRole}"`
      );
    }
    if (!Object.prototype.hasOwnProperty.call(roles, binding.tokenRole)) {
      errors.push(
        `docs/wearable-component-states.v1.json: action "${binding.actionId}" on "${binding.surface}" references unknown tokenRole "${binding.tokenRole}"`
      );
    } else if (
      roles[binding.tokenRole]?.voiceOnly === true &&
      binding.isVoiceAction !== true
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: non-voice action "${binding.actionId}" on "${binding.surface}" cannot use voice-only role "${binding.tokenRole}"`
      );
    }
  }

  // 2. Connection states: all 10 companion screens covered; mutating screens gate offline.
  const seenScreens = new Set();
  for (const entry of data.connectionStates?.screens || []) {
    if (seenScreens.has(entry.screen)) {
      errors.push(
        `docs/wearable-component-states.v1.json: duplicate connectionStates screen "${entry.screen}"`
      );
    }
    seenScreens.add(entry.screen);
    if (entry.supportsMutations) {
      if (entry.receivesIsConnected !== true) {
        errors.push(
          `docs/wearable-component-states.v1.json: mutating screen "${entry.screen}" must set receivesIsConnected to true`
        );
      }
      if (entry.showDisconnectedHintWhenOffline !== true) {
        errors.push(
          `docs/wearable-component-states.v1.json: mutating screen "${entry.screen}" must set showDisconnectedHintWhenOffline to true`
        );
      }
      if (entry.disableMutationsWhenOffline !== true) {
        errors.push(
          `docs/wearable-component-states.v1.json: mutating screen "${entry.screen}" must set disableMutationsWhenOffline to true`
        );
      }
      if (
        !Array.isArray(entry.mutatingControls) ||
        entry.mutatingControls.length === 0
      ) {
        errors.push(
          `docs/wearable-component-states.v1.json: mutating screen "${entry.screen}" must list at least one mutatingControl`
        );
      }
    }
  }
  for (const reqScreen of REQUIRED_WEARABLE_SCREENS) {
    if (!seenScreens.has(reqScreen)) {
      errors.push(
        `docs/wearable-component-states.v1.json: missing required companion screen "${reqScreen}" in connectionStates.screens`
      );
    }
  }

  // 3. Snapshot freshness & empty states: Overview + Tile, strictly ordered fresh < aging < stale.
  const freshness = data.snapshotFreshness || {};
  const freshnessSurfaces = new Set(freshness.surfaces || []);
  for (const surf of REQUIRED_WEARABLE_FRESHNESS_SURFACES) {
    if (!freshnessSurfaces.has(surf)) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness.surfaces missing required surface "${surf}"`
      );
    }
    if (!freshness.emptyStates?.[surf]) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness.emptyStates missing required surface "${surf}"`
      );
    }
  }

  const tiers = freshness.tiers || [];
  const tierOrder = tiers.map((t) => t.tier);
  if (
    tierOrder.length !== REQUIRED_WEARABLE_FRESHNESS_TIERS.length ||
    REQUIRED_WEARABLE_FRESHNESS_TIERS.some(
      (name, idx) => tierOrder[idx] !== name
    )
  ) {
    errors.push(
      `docs/wearable-component-states.v1.json: snapshotFreshness.tiers must be ordered [${REQUIRED_WEARABLE_FRESHNESS_TIERS.join(
        ", "
      )}] (got [${tierOrder.join(", ")}])`
    );
  } else {
    const [freshTier, agingTier, staleTier] = tiers;
    if (freshTier.minAgeMs !== 0) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness fresh tier minAgeMs must be 0 (got ${freshTier.minAgeMs})`
      );
    }
    if (
      typeof freshTier.maxAgeMs !== "number" ||
      freshTier.maxAgeMs <= freshTier.minAgeMs
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness fresh tier must have numeric maxAgeMs > minAgeMs`
      );
    }
    if (
      typeof agingTier.minAgeMs !== "number" ||
      typeof agingTier.maxAgeMs !== "number" ||
      agingTier.minAgeMs < freshTier.maxAgeMs ||
      agingTier.maxAgeMs <= agingTier.minAgeMs
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness aging tier thresholds (${agingTier.minAgeMs}..${agingTier.maxAgeMs}) must strictly follow fresh tier maxAgeMs (${freshTier.maxAgeMs})`
      );
    }
    if (
      typeof staleTier.minAgeMs !== "number" ||
      staleTier.minAgeMs < agingTier.maxAgeMs
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness stale tier minAgeMs (${staleTier.minAgeMs}) must be >= aging tier maxAgeMs (${agingTier.maxAgeMs})`
      );
    }
    if (
      staleTier.maxAgeMs !== null &&
      staleTier.maxAgeMs <= staleTier.minAgeMs
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness stale tier maxAgeMs (${staleTier.maxAgeMs}) must be null or > minAgeMs (${staleTier.minAgeMs})`
      );
    }
  }

  // 4. BiDi isolation registry: all 7 required dynamic-name slots present & enforced.
  const seenBidiSlots = new Set();
  for (const entry of data.bidiIsolation?.slots || []) {
    if (seenBidiSlots.has(entry.slot)) {
      errors.push(
        `docs/wearable-component-states.v1.json: duplicate bidiIsolation slot "${entry.slot}"`
      );
    }
    seenBidiSlots.add(entry.slot);
    if (entry.requireIsolation !== true) {
      errors.push(
        `docs/wearable-component-states.v1.json: bidiIsolation slot "${entry.slot}" must set requireIsolation to true`
      );
    }
  }
  for (const reqSlot of REQUIRED_WEARABLE_BIDI_SLOTS) {
    if (!seenBidiSlots.has(reqSlot)) {
      errors.push(
        `docs/wearable-component-states.v1.json: bidiIsolation.slots missing required dynamic-name slot "${reqSlot}"`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      screens: seenScreens.size,
      semanticRoles: Object.keys(roles).length,
      freshnessTiers: tiers.length,
      bidiSlots: seenBidiSlots.size,
    },
  };
}

/**
 * Validates docs/skin-contracts.v2.json against docs/skin-contracts-schema.v2.json
 * and enforces exhaustive 21-pack, 96-control-variant, 3-ChamferMode, border-floor,
 * and search-preset coverage.
 */
export function validateSkinContractsV2(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "skin-contracts-schema.v2.json");
  const dataPath = path.join(docsDir, "skin-contracts.v2.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/skin-contracts.v2.json: $schema (${data.$schema}) does not match skin-contracts-schema.v2.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/skin-contracts.v2.json: ${err}`);
  }

  // Validate AGSL shaders & uniform presence
  for (const [shaderId, reqUniforms] of Object.entries(
    REQUIRED_SHADER_UNIFORMS
  )) {
    const shader = data.shaders?.[shaderId];
    if (!shader) {
      errors.push(`docs/skin-contracts.v2.json: missing shader "${shaderId}"`);
      continue;
    }
    const uniformNames = new Set((shader.uniforms || []).map((u) => u.name));
    for (const reqU of reqUniforms) {
      if (!uniformNames.has(reqU)) {
        errors.push(
          `docs/skin-contracts.v2.json: shader "${shaderId}" missing required uniform "${reqU}"`
        );
      }
    }
    if (shaderId === "REFRACTIVE_GLASS_AGSL") {
      validateRefractiveGlassDerivedBoundsAndDensity(
        "docs/skin-contracts.v2.json",
        shader,
        uniformNames,
        errors
      );
    }
  }

  // Validate all 5 surface treatments
  const looksByTreatment = new Map();
  const mappedCardLooks = new Set();
  for (const st of data.surfaceTreatments || []) {
    if (looksByTreatment.has(st.name)) {
      errors.push(
        `docs/skin-contracts.v2.json: duplicate surfaceTreatment "${st.name}"`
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
        `docs/skin-contracts.v2.json: missing required surfaceTreatment "${reqTreatment}"`
      );
    }
  }

  // Validate all 6 SkinControlProfile enums (97 variants) + ChamferMode (3) + v1 chromeEnums
  const allRequiredV2Enums = {
    ChamferMode: REQUIRED_CHAMFER_MODES,
    ...REQUIRED_SKIN_CONTROL_ENUMS,
    LoginHeaderStyle: REQUIRED_CHROME_ENUMS.LoginHeaderStyle,
    PreviewCardChrome: REQUIRED_CHROME_ENUMS.PreviewCardChrome,
  };
  const enumValueSets = new Map();
  let controlVariantTotal = 0;

  for (const [enumName, requiredValues] of Object.entries(allRequiredV2Enums)) {
    const entries = data.chromeEnums?.[enumName] || [];
    const seen = new Set();
    for (const e of entries) {
      if (seen.has(e.name)) {
        errors.push(
          `docs/skin-contracts.v2.json: duplicate ${enumName} value "${e.name}"`
        );
      }
      seen.add(e.name);
    }
    for (const reqVal of requiredValues) {
      if (!seen.has(reqVal)) {
        errors.push(
          `docs/skin-contracts.v2.json: missing ${enumName} value "${reqVal}"`
        );
      }
    }
    enumValueSets.set(enumName, seen);
    if (Object.hasOwn(REQUIRED_SKIN_CONTROL_ENUMS, enumName)) {
      controlVariantTotal += seen.size;
    }
  }

  if (controlVariantTotal !== 97) {
    errors.push(
      `docs/skin-contracts.v2.json: expected 97 SkinControlProfile variants across 6 axes, found ${controlVariantTotal}`
    );
  }

  const chamferModeSet = enumValueSets.get("ChamferMode") || new Set();

  function validateProfile(profile, label) {
    if (!profile || typeof profile !== "object") {
      errors.push(`docs/skin-contracts.v2.json: missing ${label}`);
      return;
    }
    for (const [axisField, enumName] of SKIN_CONTROL_PROFILE_AXES) {
      const val = profile[axisField];
      const allowed = enumValueSets.get(enumName) || new Set();
      if (!allowed.has(val)) {
        errors.push(
          `docs/skin-contracts.v2.json: ${label}.${axisField} "${val}" is not a declared ${enumName} value`
        );
      }
    }
  }

  // Validate all 21 NavChrome entries with chamferMode and controlProfile
  const navNames = new Set();
  const navEntriesByName = new Map();
  for (const entry of data.navChrome || []) {
    if (navNames.has(entry.name)) {
      errors.push(
        `docs/skin-contracts.v2.json: duplicate NavChrome "${entry.name}"`
      );
    }
    navNames.add(entry.name);
    navEntriesByName.set(entry.name, entry);

    const allowedLooks = looksByTreatment.get(entry.surfaceTreatment);
    if (!allowedLooks) {
      errors.push(
        `docs/skin-contracts.v2.json: NavChrome "${entry.name}" references unknown surfaceTreatment "${entry.surfaceTreatment}"`
      );
    } else if (!allowedLooks.has(entry.webCardLook)) {
      errors.push(
        `docs/skin-contracts.v2.json: NavChrome "${entry.name}" webCardLook "${entry.webCardLook}" is not in surfaceTreatments["${entry.surfaceTreatment}"].webCardLooks`
      );
    }

    if (!chamferModeSet.has(entry.chamferMode)) {
      errors.push(
        `docs/skin-contracts.v2.json: NavChrome "${entry.name}" has invalid chamferMode "${entry.chamferMode}"`
      );
    } else if (
      entry.name === "CYBERPUNK" &&
      entry.chamferMode !== "ASYMMETRIC_TWO_CORNER"
    ) {
      errors.push(
        `docs/skin-contracts.v2.json: NavChrome "CYBERPUNK" must use chamferMode "ASYMMETRIC_TWO_CORNER"`
      );
    } else if (
      entry.name === "STARGATE_COMMAND" &&
      entry.chamferMode !== "SYMMETRIC_FOUR_CORNER"
    ) {
      errors.push(
        `docs/skin-contracts.v2.json: NavChrome "STARGATE_COMMAND" must use chamferMode "SYMMETRIC_FOUR_CORNER"`
      );
    } else if (
      entry.name !== "CYBERPUNK" &&
      entry.name !== "STARGATE_COMMAND" &&
      entry.chamferMode !== "NONE"
    ) {
      errors.push(
        `docs/skin-contracts.v2.json: NavChrome "${entry.name}" must use chamferMode "NONE"`
      );
    }

    validateProfile(
      entry.controlProfile,
      `NavChrome "${entry.name}".controlProfile`
    );
    if (entry.highContrastControlProfile !== undefined) {
      validateProfile(
        entry.highContrastControlProfile,
        `NavChrome "${entry.name}".highContrastControlProfile`
      );
    }
  }

  for (const reqNav of REQUIRED_NAV_CHROME) {
    if (!navNames.has(reqNav)) {
      errors.push(
        `docs/skin-contracts.v2.json: missing required NavChrome "${reqNav}"`
      );
    }
  }

  // Enforce LIQUID_GLASS high-contrast frosted downgrade rule
  const liquidGlass = navEntriesByName.get("LIQUID_GLASS");
  if (liquidGlass) {
    const hc = liquidGlass.highContrastControlProfile;
    if (!hc) {
      errors.push(
        `docs/skin-contracts.v2.json: NavChrome "LIQUID_GLASS" must declare highContrastControlProfile for frosted downgrade`
      );
    } else if (
      hc.switchStyle === "FROSTED_GLASS" ||
      hc.checkboxStyle === "FROSTED_GLASS" ||
      hc.radioStyle === "FROSTED_GLASS" ||
      hc.sliderThumbStyle === "FROSTED_GLASS" ||
      hc.progressStyle === "GLASS_SPECULAR"
    ) {
      errors.push(
        `docs/skin-contracts.v2.json: NavChrome "LIQUID_GLASS" highContrastControlProfile must downgrade frosted/specular controls to opaque dock styles`
      );
    }
  }

  // Validate chamferGeometry bounds
  const tickBounds = data.chamferGeometry?.cornerTickStrokeBoundsDp;
  if (
    !tickBounds ||
    tickBounds.baseMinDp < 1 ||
    tickBounds.highContrastMinDp < 2 ||
    tickBounds.highContrastMinDp < tickBounds.baseMinDp
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: chamferGeometry.cornerTickStrokeBoundsDp must enforce baseMinDp >= 1 and highContrastMinDp >= 2`
    );
  }

  // Validate controlBorderFloorPolicy
  const borderPolicy = data.controlBorderFloorPolicy;
  if (
    !borderPolicy ||
    borderPolicy.baseMinWidthDp !== 1 ||
    borderPolicy.highContrastMinWidthDp !== 2
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: controlBorderFloorPolicy must specify baseMinWidthDp=1 and highContrastMinWidthDp=2`
    );
  } else if (
    (borderPolicy.controlOverrides?.editorialRadio?.selectedMinWidthDp ?? 0) <
    1.5
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: controlBorderFloorPolicy.controlOverrides.editorialRadio.selectedMinWidthDp must be >= 1.5`
    );
  }

  // Validate searchInputPreset
  const searchPreset = data.searchInputPreset;
  if (
    !searchPreset ||
    searchPreset.singleLineDefault !== true ||
    searchPreset.submitAction !== "search" ||
    searchPreset.resolveUnspecifiedActionTo !== "search" ||
    searchPreset.defaultSubmitBehavior?.dismissKeyboard !== true ||
    searchPreset.defaultSubmitBehavior?.clearFocus !== true ||
    searchPreset.defaultSubmitBehavior?.preservesQuery !== true ||
    searchPreset.supportsCustomOnSearch !== true
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: searchInputPreset must enforce singleLineDefault=true, submitAction="search", default dismissKeyboard+clearFocus+preservesQuery, and supportsCustomOnSearch=true`
    );
  }

  // Verify layout-variations.json cardLook parity
  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  if (fs.existsSync(layoutVariationsPath)) {
    const lv = JSON.parse(fs.readFileSync(layoutVariationsPath, "utf8"));
    const layoutCardLookById = new Map();
    for (const layout of lv.layouts || []) {
      layoutCardLookById.set(layout.id, layout.cardLook);
      if (!mappedCardLooks.has(layout.cardLook)) {
        errors.push(
          `docs/skin-contracts.v2.json: layout "${layout.id}" cardLook "${layout.cardLook}" is not mapped in surfaceTreatments`
        );
      }
    }
    for (const [navName, layoutId] of Object.entries(NAV_CHROME_TO_LAYOUT_ID)) {
      const navEntry = navEntriesByName.get(navName);
      if (!navEntry) continue;
      if (!layoutCardLookById.has(layoutId)) {
        errors.push(
          `docs/skin-contracts.v2.json: NavChrome "${navName}" maps to missing layout "${layoutId}" in docs/layout-variations.json`
        );
        continue;
      }
      const expectedCardLook = layoutCardLookById.get(layoutId);
      if (navEntry.webCardLook !== expectedCardLook) {
        errors.push(
          `docs/skin-contracts.v2.json: NavChrome "${navName}" webCardLook "${navEntry.webCardLook}" does not match docs/layout-variations.json layout "${layoutId}" cardLook "${expectedCardLook}"`
        );
      }
    }
  }

  // Verify cross-version sliderTrackStyle agreement between v1 and v2 skin contracts
  const v1Path = path.join(docsDir, "skin-contracts.v1.json");
  if (fs.existsSync(v1Path)) {
    const v1Data = JSON.parse(fs.readFileSync(v1Path, "utf8"));
    const v1NavByName = new Map(
      (v1Data.navChrome || []).map((entry) => [entry.name, entry])
    );
    for (const [navName, v2Entry] of navEntriesByName.entries()) {
      if (LEGACY_V1_V2_SLIDER_TRACK_STYLE_EXCEPTIONS.has(navName)) continue;
      const v1Entry = v1NavByName.get(navName);
      if (!v1Entry) continue;
      const v1Style = v1Entry.sliderTrackStyle;
      const v2Style = v2Entry.controlProfile?.sliderTrackStyle;
      if (v1Style !== v2Style) {
        errors.push(
          `docs/skin-contracts.v2.json: NavChrome "${navName}" controlProfile.sliderTrackStyle "${v2Style}" does not match docs/skin-contracts.v1.json sliderTrackStyle "${v1Style}"`
        );
      }
    }
  }

  // Verify 5 semantic banner tones & live-region priority
  const tones = data.inlineStatusBanner?.tones || {};
  for (const tone of REQUIRED_BANNER_TONES) {
    if (!tones[tone]) {
      errors.push(
        `docs/skin-contracts.v2.json: inlineStatusBanner.tones missing required tone "${tone}"`
      );
    }
  }
  if (tones.ERROR && tones.ERROR.liveRegionPriority !== "ASSERTIVE") {
    errors.push(
      `docs/skin-contracts.v2.json: inlineStatusBanner.tones.ERROR must use ASSERTIVE liveRegionPriority`
    );
  }
  for (const politeTone of ["WARNING", "POSITIVE", "PRIMARY", "NEUTRAL"]) {
    if (
      tones[politeTone] &&
      tones[politeTone].liveRegionPriority !== "POLITE"
    ) {
      errors.push(
        `docs/skin-contracts.v2.json: inlineStatusBanner.tones.${politeTone} must use POLITE liveRegionPriority`
      );
    }
  }

  // Verify all 5 bevel forwarding surfaces & non-color disabled guardrail
  const surfaceNames = new Set(
    (data.tactileBevelSurfaces?.forwardingSurfaces || []).map((s) => s.name)
  );
  for (const reqSurface of REQUIRED_BEVEL_FORWARDING_SURFACES) {
    if (!surfaceNames.has(reqSurface)) {
      errors.push(
        `docs/skin-contracts.v2.json: tactileBevelSurfaces missing required forwarding surface "${reqSurface}"`
      );
    }
  }
  if (data.tactileBevelSurfaces?.disabledConveyedByBevelAlphaAlone !== false) {
    errors.push(
      `docs/skin-contracts.v2.json: tactileBevelSurfaces.disabledConveyedByBevelAlphaAlone must be false`
    );
  }

  // Verify Mac Aqua, Liquid Glass, Pip-Boy, and Winamp Classic high-contrast floors
  const macAqua = data.themeContrastPolicies?.macAqua;
  if (
    macAqua &&
    (macAqua.highContrastTextFloor < 7 || macAqua.highContrastChromeFloor < 4.5)
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: themeContrastPolicies.macAqua must preserve 7.0:1 text and 4.5:1 chrome high-contrast floors`
    );
  }
  const winampClassic = data.themeContrastPolicies?.winampClassic;
  if (
    !winampClassic ||
    winampClassic.highContrastTextFloor < 7 ||
    winampClassic.highContrastChromeFloor < 4.5
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: themeContrastPolicies.winampClassic must preserve 7.0:1 text and 4.5:1 chrome high-contrast floors`
    );
  }

  // Verify control semantics non-color & mutual exclusion invariants
  if (
    data.controlSemantics?.themedButtonStateSemantics
      ?.checkedAndSelectedMutuallyExclusive !== true
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: themedButtonStateSemantics.checkedAndSelectedMutuallyExclusive must be true`
    );
  }
  if (
    data.controlSemantics?.themedTextFieldErrorPolicy?.errorIsColorOnly !==
    false
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: themedTextFieldErrorPolicy.errorIsColorOnly must be false`
    );
  }

  // Verify adaptive split cockpit bounds
  const split = data.adaptiveLayouts?.adaptiveSplitCockpit;
  if (
    split &&
    (split.wideLayoutMinWidth !== 840 ||
      split.minPaneWidth !== 320 ||
      split.maxPaneWidth !== 420)
  ) {
    errors.push(
      `docs/skin-contracts.v2.json: adaptiveSplitCockpit must preserve wideLayoutMinWidth=840 and pane bounds 320..420`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      shaders: Object.keys(data.shaders || {}).length,
      navChrome: navNames.size,
      controlVariants: controlVariantTotal,
      chamferModes: chamferModeSet.size,
      surfaceTreatments: (data.surfaceTreatments || []).length,
      bannerTones: Object.keys(tones).length,
      bevelSurfaces: surfaceNames.size,
      contrastPolicies: Object.keys(data.themeContrastPolicies || {}).length,
      controlSemantics: Object.keys(data.controlSemantics || {}).length,
      adaptiveLayouts: Object.keys(data.adaptiveLayouts || {}).length,
    },
  };
}

// Legacy v1 vs v2 sliderTrackStyle divergences tracked for follow-up alignment.
// All other NavChrome entries (including COMPACT_DOCK) must agree between
// docs/skin-contracts.v1.json and docs/skin-contracts.v2.json.
export const LEGACY_V1_V2_SLIDER_TRACK_STYLE_EXCEPTIONS = new Set([
  "MAC_AQUA",
  "ORBITAL_HUD",
  "PSP_XMB",
  "WIN95_CLASSIC",
]);

export const REQUIRED_BANNER_TONES = [
  "ERROR",
  "WARNING",
  "POSITIVE",
  "PRIMARY",
  "NEUTRAL",
];

export const REQUIRED_BEVEL_FORWARDING_SURFACES = [
  "FLOATER_CAPTION_BUTTON",
  "DESKTOP_TASKBAR_TOGGLE",
  "SEGMENTED_SELECTOR",
  "THEMED_SURFACE",
  "TEXT_FIELD_WELL",
];

export const REQUIRED_WEAR_PALETTE_CONSTS = [
  "ONLINE_ARGB",
  "AWAY_ARGB",
  "BUSY_ARGB",
  "OFFLINE_ARGB",
  "ERROR_ARGB",
  "CARD_SURFACE_ARGB",
  "TILE_BACKGROUND_ARGB",
  "TEXT_PRIMARY_ARGB",
  "TEXT_SECONDARY_ARGB",
  "TEXT_ON_AMBER_ARGB",
  "VOICE_LIVE_ARGB",
  "VOICE_MUTED_ARGB",
  "CHIP_SURFACE_ARGB",
  "CHIP_DISABLED_ARGB",
  "DANGER_ARGB",
];

function linearizeSrgbChannel(channel) {
  return channel <= 0.03928
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

export function relativeLuminanceHex(hex) {
  const match = /^#([0-9A-Fa-f]{6})$/.exec(String(hex || "").trim());
  if (!match) return null;
  const raw = match[1];
  const r = linearizeSrgbChannel(parseInt(raw.slice(0, 2), 16) / 255);
  const g = linearizeSrgbChannel(parseInt(raw.slice(2, 4), 16) / 255);
  const b = linearizeSrgbChannel(parseInt(raw.slice(4, 6), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatioHex(hexA, hexB) {
  const l1 = relativeLuminanceHex(hexA);
  const l2 = relativeLuminanceHex(hexB);
  if (l1 === null || l2 === null) return null;
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Validates docs/guardrail-contracts.v1.json against
 * docs/guardrail-contracts-schema.v1.json and verifies semantic invariants.
 */
export function validateGuardrailContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "guardrail-contracts-schema.v1.json");
  const dataPath = path.join(docsDir, "guardrail-contracts.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/guardrail-contracts.v1.json: $schema (${data.$schema}) does not match guardrail-contracts-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/guardrail-contracts.v1.json: ${err}`);
  }

  const androidPrefix = data.exemptionCommentPrefixes?.android?.prefix || "";
  const androidMarkers =
    data.exemptionCommentPrefixes?.android?.inlineMarkers || {};
  for (const [key, marker] of Object.entries(androidMarkers)) {
    if (typeof marker !== "string" || !marker.startsWith(androidPrefix)) {
      errors.push(
        `docs/guardrail-contracts.v1.json: android inline marker "${key}" ("${marker}") must start with prefix "${androidPrefix}"`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      ruleCategories: 7,
      androidInlineMarkers: Object.keys(androidMarkers).length,
      appleDirectionalSymbols: (
        data.rtlDirectionalSymbols?.apple?.bannedUnmirroredSymbols || []
      ).length,
      appleRequiredLocales: (
        data.rtlDirectionalSymbols?.apple?.requiredLocales || []
      ).length,
    },
  };
}

/**
 * Validates docs/form-factor-tokens.v1.json against
 * docs/form-factor-tokens-schema.v1.json and verifies WCAG AA contrast for all
 * Wear OS foreground tokens against #171A21 and #000000 surfaces.
 */
export function validateFormFactorTokens(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "form-factor-tokens-schema.v1.json");
  const dataPath = path.join(docsDir, "form-factor-tokens.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/form-factor-tokens.v1.json: $schema (${data.$schema}) does not match form-factor-tokens-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/form-factor-tokens.v1.json: ${err}`);
  }

  const wear = data.wearOs || {};
  const minContrast =
    typeof wear.minForegroundContrastRatio === "number"
      ? wear.minForegroundContrastRatio
      : 4.5;
  const cardSurfaceHex = wear.surfaces?.cardSurface;
  const tileBackgroundHex = wear.surfaces?.tileBackground;

  const paletteEntries = Array.isArray(wear.palette) ? wear.palette : [];
  const byName = new Map();
  const seenConsts = new Set();

  for (const entry of paletteEntries) {
    if (byName.has(entry.name)) {
      errors.push(
        `docs/form-factor-tokens.v1.json: duplicate Wear OS token name "${entry.name}"`
      );
    }
    byName.set(entry.name, entry);

    if (seenConsts.has(entry.androidConst)) {
      errors.push(
        `docs/form-factor-tokens.v1.json: duplicate Wear OS androidConst "${entry.androidConst}"`
      );
    }
    seenConsts.add(entry.androidConst);

    if (
      typeof entry.hex === "string" &&
      typeof entry.argb === "string" &&
      entry.argb !== `0xFF${entry.hex.slice(1)}`
    ) {
      errors.push(
        `docs/form-factor-tokens.v1.json: Wear OS token "${entry.name}" argb (${entry.argb}) does not match hex (${entry.hex})`
      );
    }
  }

  for (const reqConst of REQUIRED_WEAR_PALETTE_CONSTS) {
    if (!seenConsts.has(reqConst)) {
      errors.push(
        `docs/form-factor-tokens.v1.json: missing required Wear OS token "${reqConst}"`
      );
    }
  }

  if (
    byName.has("cardSurface") &&
    cardSurfaceHex &&
    byName.get("cardSurface").hex !== cardSurfaceHex
  ) {
    errors.push(
      `docs/form-factor-tokens.v1.json: wearOs.surfaces.cardSurface (${cardSurfaceHex}) does not match palette cardSurface (${
        byName.get("cardSurface").hex
      })`
    );
  }
  if (
    byName.has("tileBackground") &&
    tileBackgroundHex &&
    byName.get("tileBackground").hex !== tileBackgroundHex
  ) {
    errors.push(
      `docs/form-factor-tokens.v1.json: wearOs.surfaces.tileBackground (${tileBackgroundHex}) does not match palette tileBackground (${
        byName.get("tileBackground").hex
      })`
    );
  }

  let foregroundContrastPairsChecked = 0;
  for (const entry of paletteEntries) {
    if (entry.role === "foreground") {
      const targetNames = new Set([
        "cardSurface",
        "tileBackground",
        ...(entry.contrastTargets || []),
      ]);
      for (const targetName of targetNames) {
        const targetHex =
          targetName === "cardSurface"
            ? cardSurfaceHex
            : targetName === "tileBackground"
              ? tileBackgroundHex
              : byName.get(targetName)?.hex;
        if (!targetHex) {
          errors.push(
            `docs/form-factor-tokens.v1.json: Wear OS foreground token "${entry.name}" references unknown contrastTarget "${targetName}"`
          );
          continue;
        }
        const ratio = contrastRatioHex(entry.hex, targetHex);
        foregroundContrastPairsChecked += 1;
        if (ratio === null || ratio < minContrast) {
          errors.push(
            `docs/form-factor-tokens.v1.json: Wear OS foreground token "${
              entry.name
            }" (${
              entry.hex
            }) fails WCAG AA contrast against "${targetName}" (${targetHex}): ${
              ratio === null ? "invalid" : ratio.toFixed(2)
            }:1 < ${minContrast}:1`
          );
        }
      }
    } else if (entry.role === "onContainer") {
      for (const targetName of entry.contrastTargets || []) {
        const targetHex = byName.get(targetName)?.hex;
        if (!targetHex) {
          errors.push(
            `docs/form-factor-tokens.v1.json: Wear OS onContainer token "${entry.name}" references unknown contrastTarget "${targetName}"`
          );
          continue;
        }
        const ratio = contrastRatioHex(entry.hex, targetHex);
        foregroundContrastPairsChecked += 1;
        if (ratio === null || ratio < minContrast) {
          errors.push(
            `docs/form-factor-tokens.v1.json: Wear OS onContainer token "${
              entry.name
            }" (${
              entry.hex
            }) fails WCAG AA contrast against "${targetName}" (${targetHex}): ${
              ratio === null ? "invalid" : ratio.toFixed(2)
            }:1 < ${minContrast}:1`
          );
        }
      }
    }
  }

  const split = data.desktopAndSpatial?.adaptiveSplitCockpit;
  if (split) {
    if (split.minPaneWidthPt > split.maxPaneWidthPt) {
      errors.push(
        `docs/form-factor-tokens.v1.json: adaptiveSplitCockpit.minPaneWidthPt (${split.minPaneWidthPt}) exceeds maxPaneWidthPt (${split.maxPaneWidthPt})`
      );
    }
    if (split.wideLayoutMinWidthPt < split.maxPaneWidthPt) {
      errors.push(
        `docs/form-factor-tokens.v1.json: adaptiveSplitCockpit.wideLayoutMinWidthPt (${split.wideLayoutMinWidthPt}) must be >= maxPaneWidthPt (${split.maxPaneWidthPt})`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      wearPaletteTokens: paletteEntries.length,
      wearContrastPairsChecked: foregroundContrastPairsChecked,
      macOsDetachableWindows: (
        data.desktopAndSpatial?.macOs?.detachableWindowIds || []
      ).length,
      splitCockpitPanes: (
        data.desktopAndSpatial?.adaptiveSplitCockpit?.panes || []
      ).length,
    },
  };
}

export function validateBrandSkinContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const icons = validateIconRegistry(repoRoot);
  const skins = validateSkinContracts(repoRoot);
  const skinsV2 = validateSkinContractsV2(repoRoot);
  const declutter = validateDeclutterContracts(repoRoot);
  const motion = validateMotionContracts(repoRoot);
  const guardrails = validateGuardrailContracts(repoRoot);
  const formFactors = validateFormFactorTokens(repoRoot);
  const wearablePalettes = validateWearablePaletteCoverage(repoRoot);
  const wearable = validateWearableErgonomics(repoRoot);
  const wearableStates = validateWearableComponentStates(repoRoot);
  const wear = validateWearCompanionTokens(repoRoot);
  return {
    valid:
      icons.valid &&
      skins.valid &&
      skinsV2.valid &&
      declutter.valid &&
      motion.valid &&
      guardrails.valid &&
      formFactors.valid &&
      wearablePalettes.valid &&
      wearable.valid &&
      wearableStates.valid &&
      wear.valid,
    errors: [
      ...icons.errors,
      ...skins.errors,
      ...skinsV2.errors,
      ...declutter.errors,
      ...motion.errors,
      ...guardrails.errors,
      ...formFactors.errors,
      ...wearablePalettes.errors,
      ...wearable.errors,
      ...wearableStates.errors,
      ...wear.errors,
    ],
    icons,
    skins,
    skinsV2,
    declutter,
    motion,
    guardrails,
    formFactors,
    wearablePalettes,
    wearable,
    wearableStates,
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
    `[PASS] Contracts verified: ${result.icons.counts.totalIcons} icons (${result.icons.counts.directReactIcons} direct React, ${result.icons.counts.wearableIcons} wearable), ${result.icons.counts.androidDrawables} Android drawables, ${result.skins.counts.shaders} AGSL shaders, ${result.skins.counts.navChrome} NavChrome values, ${result.skins.counts.surfaceTreatments} surface treatments, ${result.skins.counts.chromeEnumValues} v1 chrome enum values, skin-contracts v2 (${result.skinsV2.counts.controlVariants} control variants, ${result.skinsV2.counts.chamferModes} ChamferMode values, ${result.skinsV2.counts.bannerTones} banner tones, ${result.skinsV2.counts.bevelSurfaces} bevel surfaces, ${result.skinsV2.counts.contrastPolicies} contrast policies, ${result.skinsV2.counts.controlSemantics} control semantics, ${result.skinsV2.counts.adaptiveLayouts} adaptive layouts), ${result.declutter.counts.contracts} declutter contracts, ${result.motion.counts.profiles} motion profiles (${result.motion.counts.reducedMotionRules} reduced-motion rules), ${result.guardrails.counts.ruleCategories} guardrail rule categories, ${result.formFactors.counts.wearPaletteTokens} Wear OS tokens (${result.formFactors.counts.wearContrastPairsChecked} WCAG AA contrast pairs), ${result.formFactors.counts.macOsDetachableWindows} macOS detachable windows, ${result.wearablePalettes.counts.palettes} wearable palettes (${result.wearablePalettes.counts.lightPalettes} light), ${result.wearable.counts.overviewSections} wearable overview groups (${result.wearable.counts.overviewActions} actions, ${result.wearable.counts.complicationStates} complication states), ${result.wearableStates.counts.screens} wearable state screens (${result.wearableStates.counts.bidiSlots} BiDi slots, ${result.wearableStates.counts.freshnessTiers} freshness tiers), ${result.wear.counts.colorRoles} Wear color roles (${result.wear.counts.spacingTokens} spacing tokens, ${result.wear.counts.auditedPalettes} palettes audited).`
  );
}
