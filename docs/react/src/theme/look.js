import { MORE_HUB_ID, MORE_HUB_SCREEN_IDS } from "./constants.js";
import { STARGATE_TELEMETRY } from "./layouts.js";
import {
  ensureHuePreservingContrast,
  hexToRgba,
  mixHex,
  parseHexRgb,
  pickInk,
  ratio,
  rgbToHex,
} from "./color.js";

// Re-export canonical shared look helpers so React and docs/index.html
// stay in 1:1 visual parity without duplication.
export {
  CHROME_PROFILES,
  resolveChromeProfile,
  STARGATE_CHAMFER_CLIPS,
  isStargateChrome,
  stargateChamferStyle,
  stargateSwitchStyle,
  stargateDialogStyle,
  stargateToastStyle,
  stargateTaskbarControlStyle,
  stargateDesktopControlStyle,
  stargateMenuTriggerStyle,
  stargatePopoverStyle,
  stargateSegmentedBarStyle,
  stargateHeaderChromeStyle,
  stargateChipStyle,
  stargateToggleStyle,
  sideBorder,
  fullBorder,
  noBorder,
  CHAMFER_MODES,
  chamferClipPath,
  HIGH_CONTRAST_STROKE_FLOOR_PX,
  resolveHighContrastHairlineWidth,
  shouldSuppressTonalSurfaceBorder,
  resolveBrutalistBorderPolicy,
  resolveThemedBorderSpec,
  RETRO_BEVEL_LIGHT,
  RETRO_BEVEL_DARK,
  retroBevelRaised,
  retroBevelInset,
  cardLooks,
  cardAccentStyle,
  panelLook,
  actionButtonStyle,
  segLooks,
  segOnLooks,
  bottomTabBarStyle,
  bottomTabItemStyle,
  TACTILE_BEVEL_TOKENS,
  resolveTactileBevelStyle,
  floaterWindowChromeStyle,
  menuDropdownChromeStyle,
  SLIDER_TRACK_STYLE_BUILDERS,
  sliderTrackStyle,
  LOGIN_HEADER_STYLE_BUILDERS,
  loginHeaderStyle,
  PREVIEW_CARD_CHROME_BUILDERS,
  previewCardChromeStyle,
} from "../../../shared/look.js";

function parseColorWithAlpha(color) {
  if (!color || typeof color !== "string") return null;
  const trimmed = color.trim();
  if (trimmed.toLowerCase() === "transparent") {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const hexMatch = trimmed.match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hexMatch) {
    let x = hexMatch[1];
    if (x.length === 3) {
      x = x[0] + x[0] + x[1] + x[1] + x[2] + x[2];
    }
    const r = parseInt(x.slice(0, 2), 16);
    const g = parseInt(x.slice(2, 4), 16);
    const b = parseInt(x.slice(4, 6), 16);
    const a = x.length === 8 ? parseInt(x.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
  }
  const rgbaMatch = trimmed.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/i
  );
  if (rgbaMatch) {
    return {
      r: Number(rgbaMatch[1]),
      g: Number(rgbaMatch[2]),
      b: Number(rgbaMatch[3]),
      a: rgbaMatch[4] === undefined ? 1 : Number(rgbaMatch[4]),
    };
  }
  return null;
}

function compositeOverOpaque(foreground, backgroundHex) {
  const bg = parseHexRgb(backgroundHex) || { r: 0, g: 0, b: 0 };
  const fg = parseColorWithAlpha(foreground);
  if (!fg || fg.a <= 0) {
    return rgbToHex(bg.r, bg.g, bg.b);
  }
  if (fg.a >= 1) {
    return rgbToHex(fg.r, fg.g, fg.b);
  }
  const a = Math.max(0, Math.min(1, fg.a));
  return rgbToHex(
    fg.r * a + bg.r * (1 - a),
    fg.g * a + bg.g * (1 - a),
    fg.b * a + bg.b * (1 - a)
  );
}

/**
 * Resolves WCAG 2.2 AA (>= 3.0:1, or >= 4.5:1 in High Contrast) dual-zone
 * Cyberpunk tactical frame colors (Android PR #7851):
 * - topBorderColor & tickColor contrast against `topSurfaceColor` (composited
 *   over the resolved opaque container color when translucent)
 * - bottomBorderColor contrasts against `containerColor`
 */
export function resolveCyberpunkTacticalFrameColors({
  accentColor,
  containerColor,
  fallbackSurface = null,
  topSurfaceColor = null,
  highContrast = false,
} = {}) {
  const chromeFloor = highContrast ? 4.5 : 3.0;
  const fallbackRgb = parseHexRgb(fallbackSurface);
  const opaqueFallback = fallbackRgb
    ? rgbToHex(fallbackRgb.r, fallbackRgb.g, fallbackRgb.b)
    : rgbToHex(20, 18, 24);
  const containerParsed = parseColorWithAlpha(containerColor);
  const bottomSurfaces =
    !containerParsed || containerParsed.a <= 0
      ? [opaqueFallback]
      : containerParsed.a < 1
        ? [
            rgbToHex(containerParsed.r, containerParsed.g, containerParsed.b),
            compositeOverOpaque(containerColor, opaqueFallback),
          ]
        : [rgbToHex(containerParsed.r, containerParsed.g, containerParsed.b)];

  const bottomBorderColor = ensureHuePreservingContrast(
    accentColor,
    bottomSurfaces,
    chromeFloor
  );

  if (!topSurfaceColor) {
    return {
      topBorderColor: bottomBorderColor,
      bottomBorderColor,
      tickColor: bottomBorderColor,
    };
  }

  const resolvedOpaqueContainer = bottomSurfaces[bottomSurfaces.length - 1];
  const opaqueTopBg = compositeOverOpaque(
    topSurfaceColor,
    resolvedOpaqueContainer
  );
  const topBorderColor = ensureHuePreservingContrast(
    accentColor,
    [opaqueTopBg],
    chromeFloor
  );

  return {
    topBorderColor,
    bottomBorderColor,
    tickColor: topBorderColor,
  };
}

function ensureMinContrastAcrossSurfaces(color, surfaces, floor) {
  const validSurfaces = (
    Array.isArray(surfaces) ? surfaces : [surfaces]
  ).filter(Boolean);
  if (!color || validSurfaces.length === 0) return color;

  const candidate = ensureHuePreservingContrast(color, validSurfaces, floor);
  const minRatio = (hex) =>
    Math.min(...validSurfaces.map((surface) => ratio(hex, surface)));

  if (minRatio(candidate) >= floor) {
    return candidate;
  }

  // If extreme hue lightness (0.04..0.96) cannot meet High Contrast on a mid-tone
  // surface, fall back to whichever pure monochrome ink maximizes min contrast.
  const whiteMin = minRatio("#FFFFFF");
  const blackMin = minRatio("#000000");
  return whiteMin >= blackMin ? "#FFFFFF" : "#000000";
}

function toOpaqueHex(color, fallbackHex = "#000000") {
  const fallbackRgb = parseHexRgb(fallbackHex) || { r: 0, g: 0, b: 0 };
  const safeFallback = rgbToHex(fallbackRgb.r, fallbackRgb.g, fallbackRgb.b);
  const parsed = parseColorWithAlpha(color);
  if (!parsed) return safeFallback;
  if (parsed.a <= 0) return safeFallback;
  if (parsed.a >= 1) return rgbToHex(parsed.r, parsed.g, parsed.b);
  return compositeOverOpaque(color, safeFallback);
}

/**
 * Resolves WCAG 2.2 AA (>= 3.0:1, or >= 4.5:1 in High Contrast) colors for
 * `StargateTacticalFrameOverlay`, contrasting top brackets and chevron notches
 * against `topSurfaceColor` (when provided) and bottom brackets against
 * `containerColor`, matching Android `resolveStargateTacticalFrameColors`.
 */
export function resolveStargateTacticalFrameColors({
  accentColor,
  containerColor,
  fallbackSurface = null,
  topSurfaceColor = null,
  highContrast = false,
} = {}) {
  const chromeFloor = highContrast ? 4.5 : 3.0;
  const fallbackRgb = parseHexRgb(fallbackSurface);
  const opaqueFallback = fallbackRgb
    ? rgbToHex(fallbackRgb.r, fallbackRgb.g, fallbackRgb.b)
    : rgbToHex(16, 22, 28);
  const containerParsed = parseColorWithAlpha(containerColor);
  const bottomSurfaces =
    !containerParsed || containerParsed.a <= 0
      ? [opaqueFallback]
      : containerParsed.a < 1
        ? [
            rgbToHex(containerParsed.r, containerParsed.g, containerParsed.b),
            compositeOverOpaque(containerColor, opaqueFallback),
          ]
        : [rgbToHex(containerParsed.r, containerParsed.g, containerParsed.b)];

  const resolveSideNotch = (chevronColor, surfaces) => {
    if (highContrast) return chevronColor;
    const bg = surfaces[surfaces.length - 1];
    const stepped = mixHex(bg, chevronColor, STARGATE_TELEMETRY.notchSideAlpha);
    return ensureMinContrastAcrossSurfaces(stepped, surfaces, chromeFloor);
  };

  const bottomBorderColor = ensureMinContrastAcrossSurfaces(
    accentColor,
    bottomSurfaces,
    chromeFloor
  );

  if (!topSurfaceColor) {
    const chevronColor = bottomBorderColor;
    const sideChevronColor = resolveSideNotch(chevronColor, bottomSurfaces);
    return {
      topBorderColor: bottomBorderColor,
      bottomBorderColor,
      chevronColor,
      sideChevronColor,
    };
  }

  const resolvedOpaqueContainer = bottomSurfaces[bottomSurfaces.length - 1];
  const opaqueTopBg = compositeOverOpaque(
    topSurfaceColor,
    resolvedOpaqueContainer
  );
  const topBorderColor = ensureMinContrastAcrossSurfaces(
    accentColor,
    [opaqueTopBg],
    chromeFloor
  );
  const chevronColor = topBorderColor;
  const sideChevronColor = resolveSideNotch(chevronColor, [opaqueTopBg]);

  return {
    topBorderColor,
    bottomBorderColor,
    chevronColor,
    sideChevronColor,
  };
}

/**
 * Resolves WCAG 2.2 AA (>= 3.0:1, or >= 4.5:1 in High Contrast) opaque halo and
 * chevron stroke colors for Stargate Command's 7-chevron radial reticle and
 * active-slice lock chevron, matching Android `resolveStargateRadialChevronColors`.
 */
export function resolveStargateRadialChevronColors({
  primary,
  secondary = null,
  tertiary = null,
  reticleHalo = null,
  isRunDetent = false,
  highContrast = false,
} = {}) {
  const chromeFloor = highContrast ? 4.5 : 3.0;
  const opaqueHalo = toOpaqueHex(reticleHalo, "#000000");

  const resolveAgainstHalo = (fgColor) => {
    const baseHex = toOpaqueHex(fgColor, "#FFFFFF");
    let resolved = ensureMinContrastAcrossSurfaces(
      baseHex,
      [opaqueHalo],
      chromeFloor
    );
    // Guarantee dual-layer visibility over both pure black and pure white 3D
    // viewport backdrops (at least one of fg or opaqueHalo meets chromeFloor).
    const visBlack = Math.max(
      ratio(resolved, "#000000"),
      ratio(opaqueHalo, "#000000")
    );
    const visWhite = Math.max(
      ratio(resolved, "#FFFFFF"),
      ratio(opaqueHalo, "#FFFFFF")
    );
    if (visBlack < chromeFloor || visWhite < chromeFloor) {
      resolved = pickInk(opaqueHalo, ["#FFFFFF", "#000000"]);
    }
    return resolved;
  };

  const primaryChevron = resolveAgainstHalo(primary);
  const secondaryChevron = resolveAgainstHalo(secondary || primary);
  const lockBase = isRunDetent ? tertiary || primary : primary;
  const lockAccent = isRunDetent
    ? resolveAgainstHalo(lockBase)
    : primaryChevron;

  return {
    primaryChevron,
    secondaryChevron,
    chevronHalo: opaqueHalo,
    lockAccent,
    lockHalo: opaqueHalo,
  };
}

/**
 * Resolves contrast-safe tinted surface/badge colors with Brutalist & High
 * Contrast opaque-fill guard (Android PR #7881).
 * When `brutalist` or `highContrast` is true, `containerColor` is forced to
 * the opaque blended `effectiveBackground` so translucent washes are never
 * emitted.
 */
export function resolveTintedSurfaceColors({
  parentSurface = null,
  tintColor = null,
  blendFraction = 0.16,
  brutalist = false,
  highContrast = false,
} = {}) {
  const clampedFraction = Math.max(
    0,
    Math.min(1, Number.isFinite(blendFraction) ? blendFraction : 0.16)
  );
  const forceOpaque = Boolean(brutalist || highContrast);
  const parentRgb = parseHexRgb(parentSurface);
  const tintRgb = parseHexRgb(tintColor);

  if (!parentRgb || !tintRgb) {
    const fallbackBg = forceOpaque ? parentSurface : tintColor;
    return {
      containerColor: fallbackBg,
      effectiveBackground: parentSurface,
      borderColor: tintColor,
      iconColor: tintColor,
      textColor: tintColor,
      isOpaque: forceOpaque,
    };
  }

  const opaqueParent = rgbToHex(parentRgb.r, parentRgb.g, parentRgb.b);
  const opaqueTint = rgbToHex(tintRgb.r, tintRgb.g, tintRgb.b);
  const effectiveBackground = mixHex(opaqueParent, opaqueTint, clampedFraction);
  const containerColor = forceOpaque
    ? effectiveBackground
    : hexToRgba(opaqueTint, clampedFraction);

  const chromeFloor = highContrast ? 4.5 : 3.0;
  const textFloor = highContrast ? 7.0 : 4.5;
  const contrastSurfaces = [opaqueParent, effectiveBackground];

  const borderColor = ensureHuePreservingContrast(
    opaqueTint,
    contrastSurfaces,
    chromeFloor
  );
  const iconColor = ensureHuePreservingContrast(
    opaqueTint,
    [effectiveBackground],
    chromeFloor
  );
  const textColor = highContrast
    ? pickInk(effectiveBackground, [opaqueTint])
    : ensureHuePreservingContrast(opaqueTint, [effectiveBackground], textFloor);

  return {
    containerColor,
    effectiveBackground,
    borderColor,
    iconColor,
    textColor,
    isOpaque: forceOpaque,
  };
}

// Keep MORE highlighted whenever the active screen is reached via the More hub
// (i.e. not directly represented in the current shell's primary nav items).
export const navActive = (screen, id, visibleIds) => {
  if (screen === id) return true;
  if (id === MORE_HUB_ID) {
    if (Array.isArray(visibleIds)) {
      return !visibleIds.includes(screen);
    }
    return MORE_HUB_SCREEN_IDS.includes(screen);
  }
  return id === "Settings" && screen === "Cache";
};
