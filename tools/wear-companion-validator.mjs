#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PALETTES } from "../docs/shared/palettes.js";
import { validateJsonAgainstSchema } from "./v2-schema-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

export const REQUIRED_WEAR_COLOR_ROLES = [
  "tileBackground",
  "cardSurface",
  "chipSurface",
  "chipDisabled",
  "outline",
  "primary",
  "onPrimary",
  "primaryContainer",
  "onPrimaryContainer",
  "secondary",
  "onSecondary",
  "online",
  "away",
  "onAway",
  "busy",
  "onBusy",
  "offline",
  "error",
  "textPrimary",
  "textSecondary",
  "voiceLive",
  "onVoiceLive",
  "voiceMuted",
  "onVoiceMuted",
  "danger",
  "onDanger",
];

export const REQUIRED_WEAR_SPACING_TOKENS = [
  "ScreenHorizontalPadding",
  "ScreenVerticalPadding",
  "ListItemSpacing",
  "ActionRowSpacing",
  "TilePillCornerRadius",
  "TilePillHorizontalPadding",
  "TilePillVerticalPadding",
  "TileSpacer",
];

const PALETTE_KEY_ALIASES = {
  pipboy: "pipboy_green",
};

function hexToRgb(hex) {
  const clean = String(hex || "").replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid 6-digit hex color: "${hex}"`);
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]) {
  return (
    "#" +
    [r, g, b]
      .map((channel) =>
        Math.max(0, Math.min(255, Math.round(channel)))
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
      .toUpperCase()
  );
}

function linearizeChannel(channel, threshold = 0.03928) {
  return channel <= threshold
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

export function relativeLuminanceHex(hex, linearizationThreshold = 0.03928) {
  const [r, g, b] = hexToRgb(hex);
  const lr = linearizeChannel(r / 255, linearizationThreshold);
  const lg = linearizeChannel(g / 255, linearizationThreshold);
  const lb = linearizeChannel(b / 255, linearizationThreshold);
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

export function contrastRatioHex(
  foregroundHex,
  backgroundHex,
  linearizationThreshold = 0.03928
) {
  const l1 = relativeLuminanceHex(foregroundHex, linearizationThreshold);
  const l2 = relativeLuminanceHex(backgroundHex, linearizationThreshold);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function rgbManhattanDelta(hexA, hexB) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
}

function blendHex(fromHex, toHex, fraction) {
  const f = Math.max(0, Math.min(1, fraction));
  const [r1, g1, b1] = hexToRgb(fromHex);
  const [r2, g2, b2] = hexToRgb(toHex);
  return rgbToHex([
    Math.round(r1 * (1 - f) + r2 * f),
    Math.round(g1 * (1 - f) + g2 * f),
    Math.round(b1 * (1 - f) + b2 * f),
  ]);
}

function ensureDarkSurfaceHex(surfaceHex, maxLuminance, opts) {
  if (
    relativeLuminanceHex(surfaceHex, opts.linearizationThreshold) <=
    maxLuminance
  ) {
    return surfaceHex.toUpperCase();
  }
  let lo = 0.0;
  let hi = 1.0;
  let best = opts.oledBackground;
  for (let i = 0; i < opts.binarySearchIterations; i++) {
    const mid = (lo + hi) * 0.5;
    const candidate = blendHex(surfaceHex, opts.oledBackground, mid);
    if (
      relativeLuminanceHex(candidate, opts.linearizationThreshold) <=
      maxLuminance
    ) {
      best = candidate;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return best;
}

function ensureMinContrastOnDarkHex(foregroundHex, backgroundHex, opts) {
  if (
    contrastRatioHex(
      foregroundHex,
      backgroundHex,
      opts.linearizationThreshold
    ) >= opts.minAaContrast
  ) {
    return foregroundHex.toUpperCase();
  }
  let lo = 0.0;
  let hi = 1.0;
  let best = opts.onDark;
  for (let i = 0; i < opts.binarySearchIterations; i++) {
    const mid = (lo + hi) * 0.5;
    const candidate = blendHex(foregroundHex, opts.onDark, mid);
    if (
      contrastRatioHex(candidate, backgroundHex, opts.linearizationThreshold) >=
      opts.minAaContrast
    ) {
      best = candidate;
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return best;
}

function pickAccessibleOnColorHex(containerHex, preferredHex, opts) {
  if (
    contrastRatioHex(preferredHex, containerHex, opts.linearizationThreshold) >=
    opts.minAaContrast
  ) {
    return preferredHex.toUpperCase();
  }
  const onDarkRatio = contrastRatioHex(
    opts.onDark,
    containerHex,
    opts.linearizationThreshold
  );
  const onLightRatio = contrastRatioHex(
    opts.onLight,
    containerHex,
    opts.linearizationThreshold
  );
  return onDarkRatio >= onLightRatio ? opts.onDark : opts.onLight;
}

function pickDistinctBusyCandidateHex(colors, awayHex, cardSurfaceHex, opts) {
  const tokenMap = {
    error: colors.err,
    info: colors.info,
    secondary: colors.sec,
  };
  for (const name of opts.candidateOrder) {
    const candidate = tokenMap[name];
    if (!candidate) continue;
    const adjusted = ensureMinContrastOnDarkHex(
      candidate,
      cardSurfaceHex,
      opts
    );
    if (rgbManhattanDelta(adjusted, awayHex) >= opts.minRgbManhattanDelta) {
      return adjusted;
    }
  }
  const [r, g, b] = hexToRgb(awayHex);
  const shift = opts.monochromeFallbackShift;
  const shifted = rgbToHex([
    Math.min(255, r + shift.redDelta),
    Math.max(shift.greenMin, g + shift.greenDelta),
    Math.min(255, b + shift.blueDelta),
  ]);
  return ensureMinContrastOnDarkHex(shifted, cardSurfaceHex, opts);
}

/**
 * Resolves a raw palette key to its OLED-safe dark Wear canonical palette key,
 * mirroring GeneratedWearDesignTokens.resolvePaletteKey.
 */
export function resolveWearPaletteKey(
  rawKey,
  paletteResolution,
  palettes = PALETTES
) {
  const defaultKey = paletteResolution.defaultPaletteKey;
  const normalized = String(rawKey || "")
    .trim()
    .toLowerCase();
  if (!normalized) return defaultKey;
  const aliased = PALETTE_KEY_ALIASES[normalized] || normalized;
  const fallbackMap = paletteResolution.lightToDarkFallback || {};
  const mapped = fallbackMap[aliased] || aliased;

  if (mapped === "pipboy_green" && palettes.pipboy) {
    return "pipboy_green";
  }
  if (palettes[mapped] && !palettes[mapped].light) {
    return mapped;
  }
  return defaultKey;
}

function lookupPaletteColors(resolvedKey, palettes = PALETTES) {
  if (resolvedKey === "pipboy_green" && palettes.pipboy) {
    return palettes.pipboy.c;
  }
  return palettes[resolvedKey]?.c || palettes.cobalt.c;
}

/**
 * Resolves any phone palette key into an OLED-safe, WCAG 2.1 AA contrast-verified
 * 27-property WearResolvedPalette matching WearStatusPalette.kt.
 */
export function resolveWearPalette(
  rawKey,
  paletteResolution,
  palettes = PALETTES
) {
  const resolvedKey = resolveWearPaletteKey(
    rawKey,
    paletteResolution,
    palettes
  );
  const colors = lookupPaletteColors(resolvedKey, palettes);
  const opts = {
    oledBackground: paletteResolution.oledConstants.oledBackground,
    onLight: paletteResolution.oledConstants.onLight,
    onDark: paletteResolution.oledConstants.onDark,
    binarySearchIterations:
      paletteResolution.oledConstants.binarySearchIterations,
    minAaContrast: paletteResolution.contrastRules.minAaContrast,
    linearizationThreshold:
      paletteResolution.contrastRules.linearizationThreshold,
    minRgbManhattanDelta:
      paletteResolution.awayBusyDistinction.minRgbManhattanDelta,
    candidateOrder: paletteResolution.awayBusyDistinction.candidateOrder,
    monochromeFallbackShift:
      paletteResolution.awayBusyDistinction.monochromeFallbackShift,
  };
  const caps = paletteResolution.luminanceCaps;

  const tileBackground = opts.oledBackground;
  const cardSurface = ensureDarkSurfaceHex(
    colors.surf,
    caps.maxCardLuminance,
    opts
  );
  const chipSurface = ensureDarkSurfaceHex(
    colors.surf2,
    caps.maxChipLuminance,
    opts
  );
  const chipDisabled = ensureDarkSurfaceHex(
    colors.surf,
    caps.maxCardLuminance,
    opts
  );

  const textPrimary = ensureMinContrastOnDarkHex(colors.ink, chipSurface, opts);
  const textSecondary = ensureMinContrastOnDarkHex(
    colors.ink2,
    chipSurface,
    opts
  );

  const primary = ensureMinContrastOnDarkHex(colors.pri, cardSurface, opts);
  const onPrimary = pickAccessibleOnColorHex(primary, colors.onpri, opts);
  const primaryContainer = ensureDarkSurfaceHex(
    colors.priC,
    caps.maxMutedLuminance,
    opts
  );
  const onPrimaryContainer = pickAccessibleOnColorHex(
    primaryContainer,
    colors.onpriC,
    opts
  );

  const secondary = ensureMinContrastOnDarkHex(colors.sec, cardSurface, opts);
  const onSecondary = pickAccessibleOnColorHex(secondary, colors.onsec, opts);

  const online = ensureMinContrastOnDarkHex(colors.ok, cardSurface, opts);
  const away = ensureMinContrastOnDarkHex(colors.warn, cardSurface, opts);
  const onAway = pickAccessibleOnColorHex(away, colors.onwarn, opts);

  const busy = pickDistinctBusyCandidateHex(colors, away, cardSurface, opts);
  const onBusy = pickAccessibleOnColorHex(busy, colors.onerr, opts);

  const offline = ensureMinContrastOnDarkHex(colors.ink2, cardSurface, opts);
  const error = ensureMinContrastOnDarkHex(colors.err, cardSurface, opts);

  const voiceLive = ensureMinContrastOnDarkHex(colors.ok, cardSurface, opts);
  const onVoiceLive = pickAccessibleOnColorHex(voiceLive, colors.onok, opts);

  const voiceMuted = ensureDarkSurfaceHex(
    colors.surf2,
    caps.maxMutedLuminance,
    opts
  );
  const onVoiceMuted = pickAccessibleOnColorHex(voiceMuted, textPrimary, opts);

  const danger = colors.err.toUpperCase();
  const onDanger = pickAccessibleOnColorHex(danger, colors.onerr, opts);

  return {
    paletteKey: resolvedKey,
    tileBackground,
    cardSurface,
    chipSurface,
    chipDisabled,
    outline: colors.outv.toUpperCase(),
    primary,
    onPrimary,
    primaryContainer,
    onPrimaryContainer,
    secondary,
    onSecondary,
    online,
    away,
    onAway,
    busy,
    onBusy,
    offline,
    error,
    textPrimary,
    textSecondary,
    voiceLive,
    onVoiceLive,
    voiceMuted,
    onVoiceMuted,
    danger,
    onDanger,
  };
}

/**
 * Validates docs/wear-companion-tokens.v1.json against
 * docs/wear-companion-tokens-schema.v1.json and verifies OLED luminance caps,
 * AWAY/BUSY visual distinction, and WCAG 2.1 AA contrast across all 64 palettes.
 */
export function validateWearCompanionTokens(
  repoRoot = DEFAULT_REPO_ROOT,
  palettes = PALETTES
) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "wear-companion-tokens-schema.v1.json");
  const dataPath = path.join(docsDir, "wear-companion-tokens.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/wear-companion-tokens.v1.json: $schema (${data.$schema}) does not match wear-companion-tokens-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/wear-companion-tokens.v1.json: ${err}`);
  }

  const pr = data.paletteResolution;
  if (!pr) {
    return { valid: false, errors, counts: {} };
  }

  // Verify all 26 color roles are present in resolvedPaletteModel
  const declaredRoles = new Set(
    (pr.resolvedPaletteModel?.colorRoles || []).map((r) => r.name)
  );
  for (const reqRole of REQUIRED_WEAR_COLOR_ROLES) {
    if (!declaredRoles.has(reqRole)) {
      errors.push(
        `docs/wear-companion-tokens.v1.json: missing WearResolvedPalette color role "${reqRole}"`
      );
    }
  }

  // Verify all 8 named spacing tokens are present
  const spacingNames = new Set(
    (data.spacingTokens?.tokens || []).map((t) => t.name)
  );
  for (const reqSpacing of REQUIRED_WEAR_SPACING_TOKENS) {
    if (!spacingNames.has(reqSpacing)) {
      errors.push(
        `docs/wear-companion-tokens.v1.json: missing Wear spacing token "${reqSpacing}"`
      );
    }
  }

  // Verify wearComposeM3 and wearProtoLayoutM3 mappings stay aligned
  const composeMap = pr.colorSchemeMappings?.wearComposeM3 || {};
  const protoMap = pr.colorSchemeMappings?.wearProtoLayoutM3 || {};
  for (const slot of Object.keys(composeMap)) {
    if (composeMap[slot] !== protoMap[slot]) {
      errors.push(
        `docs/wear-companion-tokens.v1.json: colorSchemeMappings drift on slot "${slot}" (wearComposeM3=${composeMap[slot]}, wearProtoLayoutM3=${protoMap[slot]})`
      );
    }
  }

  // Verify every light palette in PALETTES has an explicit OLED-safe dark fallback
  const lightKeys = Object.entries(palettes)
    .filter(([, p]) => Boolean(p.light))
    .map(([k]) => k);
  const fallbackMap = pr.lightToDarkFallback || {};
  for (const lightKey of lightKeys) {
    const darkTarget = fallbackMap[lightKey];
    if (!darkTarget) {
      errors.push(
        `docs/wear-companion-tokens.v1.json: light palette "${lightKey}" missing from lightToDarkFallback`
      );
      continue;
    }
    const targetPalette =
      darkTarget === "pipboy_green" ? palettes.pipboy : palettes[darkTarget];
    if (!targetPalette || targetPalette.light) {
      errors.push(
        `docs/wear-companion-tokens.v1.json: lightToDarkFallback["${lightKey}"] -> "${darkTarget}" is not a valid dark palette`
      );
    }
  }

  // Verify defaultResolvedPalette matches resolved default Cobalt palette and passes contrast/OLED checks
  const resolvedDefault = resolveWearPalette(
    pr.defaultPaletteKey,
    pr,
    palettes
  );
  const snapshot = pr.defaultResolvedPalette || {};
  for (const key of Object.keys(resolvedDefault)) {
    if (snapshot[key] !== resolvedDefault[key]) {
      errors.push(
        `docs/wear-companion-tokens.v1.json: defaultResolvedPalette.${key} (${snapshot[key]}) does not match resolved ${pr.defaultPaletteKey} value (${resolvedDefault[key]})`
      );
    }
  }

  // Audit all 64 palettes (+ empty/unknown keys) for OLED caps, AWAY/BUSY distinction, and WCAG 2.1 AA contrast
  const wcagFloor = pr.contrastRules?.wcagAaVerificationFloor ?? 4.5;
  const linThreshold = pr.contrastRules?.linearizationThreshold ?? 0.03928;
  const minDelta = pr.awayBusyDistinction?.minRgbManhattanDelta ?? 48;
  const caps = pr.luminanceCaps;
  const auditMatrix = pr.contrastAuditMatrix || {};
  const fgRoles = auditMatrix.foregroundRoles || [];
  const bgRoles = auditMatrix.surfaceBackgroundRoles || [];
  const interactivePairs = auditMatrix.interactivePairs || [];

  const keysToAudit = [...Object.keys(palettes), "", "unknown_palette"];
  let auditedPairs = 0;

  for (const rawKey of keysToAudit) {
    const resolved = resolveWearPalette(rawKey, pr, palettes);

    if (resolved.tileBackground !== "#000000") {
      errors.push(
        `Wear contrast audit [${rawKey} -> ${resolved.paletteKey}]: tileBackground must be #000000, got ${resolved.tileBackground}`
      );
    }

    const cardLum = relativeLuminanceHex(resolved.cardSurface, linThreshold);
    if (cardLum > caps.maxCardLuminance + 1e-6) {
      errors.push(
        `Wear contrast audit [${rawKey} -> ${
          resolved.paletteKey
        }]: cardSurface luminance ${cardLum.toFixed(
          4
        )} exceeds maxCardLuminance ${caps.maxCardLuminance}`
      );
    }

    const chipLum = relativeLuminanceHex(resolved.chipSurface, linThreshold);
    if (chipLum > caps.maxChipLuminance + 1e-6) {
      errors.push(
        `Wear contrast audit [${rawKey} -> ${
          resolved.paletteKey
        }]: chipSurface luminance ${chipLum.toFixed(
          4
        )} exceeds maxChipLuminance ${caps.maxChipLuminance}`
      );
    }

    const mutedLum = relativeLuminanceHex(resolved.voiceMuted, linThreshold);
    if (mutedLum > caps.maxMutedLuminance + 1e-6) {
      errors.push(
        `Wear contrast audit [${rawKey} -> ${
          resolved.paletteKey
        }]: voiceMuted luminance ${mutedLum.toFixed(
          4
        )} exceeds maxMutedLuminance ${caps.maxMutedLuminance}`
      );
    }

    const awayBusyDelta = rgbManhattanDelta(resolved.away, resolved.busy);
    if (resolved.away === resolved.busy || awayBusyDelta < minDelta) {
      errors.push(
        `Wear contrast audit [${rawKey} -> ${resolved.paletteKey}]: AWAY (${resolved.away}) and BUSY (${resolved.busy}) delta ${awayBusyDelta} < ${minDelta}`
      );
    }

    for (const fgRole of fgRoles) {
      for (const bgRole of bgRoles) {
        const ratio = contrastRatioHex(
          resolved[fgRole],
          resolved[bgRole],
          linThreshold
        );
        auditedPairs += 1;
        if (ratio < wcagFloor) {
          errors.push(
            `Wear contrast audit [${rawKey} -> ${
              resolved.paletteKey
            }]: ${fgRole} (${resolved[fgRole]}) on ${bgRole} (${
              resolved[bgRole]
            }) contrast ${ratio.toFixed(2)} < ${wcagFloor}`
          );
        }
      }
    }

    for (const pair of interactivePairs) {
      const ratio = contrastRatioHex(
        resolved[pair.foreground],
        resolved[pair.background],
        linThreshold
      );
      auditedPairs += 1;
      if (ratio < wcagFloor) {
        errors.push(
          `Wear contrast audit [${rawKey} -> ${resolved.paletteKey}]: ${
            pair.label
          } (${resolved[pair.foreground]} on ${
            resolved[pair.background]
          }) contrast ${ratio.toFixed(2)} < ${wcagFloor}`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      resolvedPaletteProperties:
        (pr.resolvedPaletteModel?.metadataFields?.length || 0) +
        declaredRoles.size,
      colorRoles: declaredRoles.size,
      spacingTokens: spacingNames.size,
      lightFallbacks: Object.keys(fallbackMap).length,
      auditedPalettes: Object.keys(palettes).length,
      auditedContrastPairs: auditedPairs,
      glanceableScreens: (data.glanceablePatterns?.screens || []).length,
    },
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename)
) {
  const result = validateWearCompanionTokens(DEFAULT_REPO_ROOT);
  if (!result.valid) {
    for (const err of result.errors) {
      console.error(`[FAIL] ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `[PASS] Wear companion tokens verified: ${result.counts.resolvedPaletteProperties} palette properties (${result.counts.colorRoles} color roles), ${result.counts.spacingTokens} spacing tokens, ${result.counts.lightFallbacks} light-to-dark fallbacks, ${result.counts.glanceableScreens} glanceable screens, ${result.counts.auditedPalettes} palettes audited (${result.counts.auditedContrastPairs} WCAG 2.1 AA pairs).`
  );
}
