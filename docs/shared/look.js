// Ported style-builder helpers from renderVals() — the per-layout-pack "look"
// treatments (card chrome, segmented-tab chrome, action buttons) shared by
// several screens/components.

const SIDES = ["Top", "Right", "Bottom", "Left"];

export function sideBorder(side, width, color) {
  const out = {};
  for (const s of SIDES) {
    const on = s === side;
    out["border" + s + "Style"] = on ? "solid" : "none";
    out["border" + s + "Width"] = on ? width : 0;
    out["border" + s + "Color"] = on ? color : "transparent";
  }
  return out;
}

export function fullBorder(width, color) {
  const out = {};
  for (const s of SIDES) {
    out["border" + s + "Style"] = "solid";
    out["border" + s + "Width"] = width;
    out["border" + s + "Color"] = color;
  }
  return out;
}

export function noBorder() {
  const out = {};
  for (const s of SIDES) {
    out["border" + s + "Style"] = "none";
    out["border" + s + "Width"] = 0;
    out["border" + s + "Color"] = "transparent";
  }
  return out;
}

// High Contrast 2px (2dp) stroke floor across Cyberpunk overlays and themed chrome.
export const HIGH_CONTRAST_STROKE_FLOOR_PX = 2;

export function resolveHighContrastHairlineWidth(
  highContrast,
  baseWidthPx = 1
) {
  const safeBase = Number.isFinite(baseWidthPx) ? Math.max(0, baseWidthPx) : 1;
  if (!highContrast || safeBase <= 0) return safeBase;
  return Math.max(safeBase, HIGH_CONTRAST_STROKE_FLOOR_PX);
}

// Centralized tonal border suppression rule (Android PR #7880):
// When tonal cards (Material 3) are active in normal contrast, flat solid
// default borders are suppressed unless explicitly opted in via allowOnTonal.
export function shouldSuppressTonalSurfaceBorder({
  cardKind,
  layoutId,
  highContrast = false,
  allowOnTonal = false,
  isSolidBorder = true,
} = {}) {
  const isTonal =
    cardKind === "tonal" || (!cardKind && layoutId === "material3");
  return isTonal && !highContrast && !allowOnTonal && isSolidBorder;
}

// Brutalist borderless opt-out rule (Android PR #7850):
// In Brutalist layout, disabling the default border requires either an
// explicit border or explicit allowBorderlessInBrutalist: true intent.
export function resolveBrutalistBorderPolicy({
  layoutId,
  useDefaultBorder = true,
  allowBorderlessInBrutalist = false,
  hasExplicitBorder = false,
} = {}) {
  const isBrutalist = layoutId === "brutalist";
  if (!isBrutalist) {
    return {
      renderBorder: Boolean(useDefaultBorder || hasExplicitBorder),
      requiresExplicitOptOut: false,
    };
  }
  if (useDefaultBorder || hasExplicitBorder) {
    return { renderBorder: true, requiresExplicitOptOut: false };
  }
  if (allowBorderlessInBrutalist) {
    return { renderBorder: false, requiresExplicitOptOut: false };
  }
  // Unannounced borderless Brutalist surface: force hard border and flag violation.
  return { renderBorder: true, requiresExplicitOptOut: true };
}

// Centralized themed border resolver aligning Android Modifier.themedBorder:
// suppresses flat solid borders on retro bevel chrome (unless allowOnRetroBevel)
// and on tonal surfaces in normal contrast (unless allowOnTonal), and enforces
// the High Contrast stroke floor on active borders.
export function resolveThemedBorderSpec({
  V = {},
  LK = {},
  layoutId,
  color,
  widthPx = 1,
  allowOnRetroBevel = false,
  allowOnTonal = false,
  highContrast = false,
  isSolidBorder = true,
} = {}) {
  const cardKind = LK?.card || "box";
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const isRetroBevel =
    cardKind === "bevel" &&
    (V?.rp === "0px" || V?.rs === "0px" || LK?.head === "titlebar");
  const suppressForRetroBevel =
    !allowOnRetroBevel && isRetroBevel && isSolidBorder;
  const suppressForTonal = shouldSuppressTonalSurfaceBorder({
    cardKind,
    layoutId: resolvedLayoutId,
    highContrast,
    allowOnTonal,
    isSolidBorder,
  });
  const resolvedColor = color || V.outv || "transparent";
  const resolvedWidthPx =
    suppressForRetroBevel || suppressForTonal || resolvedColor === "transparent"
      ? 0
      : resolveHighContrastHairlineWidth(highContrast, widthPx);
  return {
    widthPx: resolvedWidthPx,
    width: `${resolvedWidthPx}px`,
    color: resolvedWidthPx > 0 ? resolvedColor : "transparent",
    suppressed: resolvedWidthPx === 0,
    suppressedForRetroBevel: suppressForRetroBevel,
    suppressedForTonal: suppressForTonal,
  };
}

// Authentic Windows 98 / Retro OS directional 3D bevels:
// light top/left, dark bottom/right when raised; inverted inset when active/pressed.
// Uses translucent specular highlight/shadow so bevels stay decoupled from palette hues.
export const RETRO_BEVEL_LIGHT = "rgba(255, 255, 255, 0.88)";
export const RETRO_BEVEL_DARK = "rgba(0, 0, 0, 0.62)";

export function retroBevelRaised() {
  return {
    borderTopStyle: "solid",
    borderLeftStyle: "solid",
    borderRightStyle: "solid",
    borderBottomStyle: "solid",
    borderTopWidth: "2px",
    borderLeftWidth: "2px",
    borderRightWidth: "2px",
    borderBottomWidth: "2px",
    borderTopColor: RETRO_BEVEL_LIGHT,
    borderLeftColor: RETRO_BEVEL_LIGHT,
    borderRightColor: RETRO_BEVEL_DARK,
    borderBottomColor: RETRO_BEVEL_DARK,
    boxShadow:
      "inset 1px 1px 0 rgba(255, 255, 255, 0.45), inset -1px -1px 0 rgba(0, 0, 0, 0.28)",
  };
}

export function retroBevelInset() {
  return {
    borderTopStyle: "solid",
    borderLeftStyle: "solid",
    borderRightStyle: "solid",
    borderBottomStyle: "solid",
    borderTopWidth: "2px",
    borderLeftWidth: "2px",
    borderRightWidth: "2px",
    borderBottomWidth: "2px",
    borderTopColor: RETRO_BEVEL_DARK,
    borderLeftColor: RETRO_BEVEL_DARK,
    borderRightColor: RETRO_BEVEL_LIGHT,
    borderBottomColor: RETRO_BEVEL_LIGHT,
    boxShadow:
      "inset 1px 1px 0 rgba(0, 0, 0, 0.34), inset -1px -1px 0 rgba(255, 255, 255, 0.42)",
  };
}

export function cardLooks(V, pad, options = {}) {
  const { highContrast = false, allowOnTonal = false } = options;
  const surfC = V.surfaceContainer || V.surf;
  const surfLow = V.surfaceContainerLow || V.surf;
  const isSharpBevel = V.rp === "0px" || V.rs === "0px";
  const chamferBorderWidth = `${resolveHighContrastHairlineWidth(
    highContrast,
    1
  )}px`;
  const suppressTonalBorder = shouldSuppressTonalSurfaceBorder({
    cardKind: "tonal",
    highContrast,
    allowOnTonal,
  });
  const tonalBorderWidth = `${resolveHighContrastHairlineWidth(
    highContrast,
    1
  )}px`;
  const frosted = {
    ...fullBorder("1px", V.outv || "rgba(255,255,255,0.18)"),
    borderRadius: V.rp,
    backgroundColor: surfLow,
    padding: pad,
    boxShadow:
      "0 6px 20px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.30)",
    backdropFilter: "blur(16px) saturate(160%)",
    WebkitBackdropFilter: "blur(16px) saturate(160%)",
  };
  return {
    box: {
      ...fullBorder("1px", V.outv),
      borderRadius: V.rs || V.rp,
      backgroundColor: surfC,
      padding: pad,
    },
    crt: {
      ...fullBorder("1px", V.outv),
      borderRadius: V.rs || V.rp,
      backgroundColor: surfC,
      padding: pad,
    },
    flat: {
      ...sideBorder("Left", "4px", V.pri || "transparent"),
      borderRadius: "0px",
      backgroundColor: surfLow,
      padding: pad,
    },
    bevel: isSharpBevel
      ? {
          ...retroBevelRaised(),
          borderRadius: "0px",
          backgroundColor: surfC,
          padding: pad,
        }
      : {
          ...fullBorder("1px", V.outv || "rgba(0,0,0,0.28)"),
          borderRadius: V.rp,
          backgroundColor: surfC,
          backgroundImage:
            "linear-gradient(180deg, rgba(255,255,255,.08) 0%, rgba(0,0,0,.07) 100%)",
          padding: pad,
          boxShadow:
            "0 2px 5px rgba(0,0,0,.32), 0 1px 0 rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.38), inset 0 -1px 0 rgba(0,0,0,.24)",
        },
    gloss: {
      ...fullBorder("1px", V.outv || "rgba(255,255,255,0.28)"),
      borderRadius: V.rp,
      backgroundColor: surfLow,
      backgroundImage:
        "linear-gradient(180deg, rgba(255,255,255,.22) 0%, rgba(255,255,255,.06) 46%, rgba(255,255,255,0) 50%, rgba(0,0,0,.04) 100%)",
      padding: pad,
      boxShadow:
        "0 4px 14px rgba(0,0,0,.20), inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 0 rgba(255,255,255,.14)",
      backdropFilter: "blur(6px) saturate(130%)",
      WebkitBackdropFilter: "blur(6px) saturate(130%)",
    },
    frosted,
    soft: frosted,
    rule: {
      ...sideBorder("Top", "1px", V.outv),
      borderRadius: "0px",
      backgroundColor: "transparent",
      padding: pad + " 2px",
    },
    quiet: {
      ...sideBorder("Bottom", "1px", V.outv),
      borderRadius: "0px",
      backgroundColor: "transparent",
      padding: "4px 0 " + pad,
    },
    cap: {
      ...sideBorder("Left", "10px", V.sec2 || V.pri),
      borderRadius: "0 " + (V.rp || "22px") + " " + (V.rp || "22px") + " 0",
      backgroundColor: surfC,
      padding: pad,
    },
    tonal: {
      ...(suppressTonalBorder
        ? { border: "none" }
        : fullBorder(tonalBorderWidth, V.outv)),
      borderRadius: V.rp || "16px",
      backgroundColor: V.surf2 || V.surf,
      padding: pad,
      boxShadow: "0 2px 8px rgba(0,0,0,.18)",
    },
    chamfer: {
      ...fullBorder(chamferBorderWidth, V.pri || V.outv),
      borderRadius: "0px",
      backgroundColor: surfC,
      padding: pad,
      clipPath:
        "polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))",
    },
  };
}

export function cardAccentStyle(cardKind, V, accent) {
  if (!accent) return null;
  if (cardKind === "box" || cardKind === "crt" || cardKind === "chamfer")
    return {
      borderTopColor: accent,
      borderRightColor: accent,
      borderBottomColor: accent,
      borderLeftColor: accent,
    };
  if (cardKind === "flat" || cardKind === "cap")
    return { borderLeftColor: accent };
  if (cardKind === "quiet") return { borderBottomColor: accent };
  if (cardKind === "rule") return { borderTopColor: accent };
  if (cardKind === "tonal")
    return { outline: "2px solid " + accent, outlineOffset: "-2px" };
  if (cardKind === "bevel") {
    if (V?.rp === "0px" || V?.rs === "0px") return null;
    return {
      boxShadow:
        "inset 4px 0 0 " +
        accent +
        ", 0 2px 5px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.38), inset 0 -1px 0 rgba(0,0,0,.24)",
    };
  }
  if (cardKind === "gloss")
    return {
      boxShadow:
        "inset 4px 0 0 " +
        accent +
        ", 0 4px 14px rgba(0,0,0,.20), inset 0 1px 0 rgba(255,255,255,.55)",
    };
  return {
    boxShadow:
      "inset 4px 0 0 " +
      accent +
      ", 0 6px 20px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.30)",
  };
}

export function panelLook(V, LK, pad, accent, layoutIdOrOptions, maybeOptions) {
  let layoutId;
  let options = {};
  if (layoutIdOrOptions && typeof layoutIdOrOptions === "object") {
    options = layoutIdOrOptions;
    layoutId = options.layoutId || LK?.layoutId || V?.layoutId;
  } else {
    layoutId = layoutIdOrOptions || LK?.layoutId || V?.layoutId;
    if (maybeOptions && typeof maybeOptions === "object") {
      options = maybeOptions;
    }
  }

  const {
    highContrast = false,
    useDefaultBorder = true,
    allowBorderlessInBrutalist = false,
    allowOnTonal = false,
    hasExplicitBorder = false,
    tone = "default",
    elevation = "default",
    shape = "default",
    borderStyle = "default",
  } = options;
  const cardKind = LK?.card || "box";
  const looks = cardLooks(V, pad, { highContrast, allowOnTonal });
  const base = looks[cardKind] || looks.box;
  const acc = cardAccentStyle(cardKind, V, accent);
  const result = { ...base, ...acc };

  if (!useDefaultBorder) {
    const brutalistPolicy = resolveBrutalistBorderPolicy({
      layoutId,
      useDefaultBorder,
      allowBorderlessInBrutalist,
      hasExplicitBorder,
    });
    if (!brutalistPolicy.renderBorder) {
      Object.assign(result, noBorder());
    }
  }

  const isTransparentCard = cardKind === "rule" || cardKind === "quiet";
  const isFloating = elevation === "floating";

  // 1. Semantic surface tone (preserves backgroundImage gradients and transparent rule/quiet rules)
  if (tone === "primary") {
    result.backgroundColor = V.priC || V.pri || result.backgroundColor;
    if (V.onpriC || V.onpri) {
      result.color = V.onpriC || V.onpri;
    }
  } else if (tone === "ghost") {
    result.backgroundColor = "transparent";
  } else if (tone === "recessed") {
    if (!isTransparentCard || isFloating) {
      result.backgroundColor =
        V.bg || V.surfaceContainerLowest || V.surf || result.backgroundColor;
    }
  } else if (tone === "elevated") {
    if (!isTransparentCard || isFloating) {
      result.backgroundColor =
        V.surfaceContainerHigh || V.surf2 || V.surf || result.backgroundColor;
    }
  } else if (isFloating && isTransparentCard) {
    // Floating overlays on rule/quiet layouts need an opaque fill for legibility
    result.backgroundColor =
      V.surfaceContainer || V.surf || V.bg || result.backgroundColor;
  }

  // 2. Semantic elevation (respects shadowPolicy and composes cleanly with inset accent bars)
  if (isFloating) {
    const isSharpBevel =
      cardKind === "bevel" && (V?.rp === "0px" || V?.rs === "0px");
    const shadowPolicy =
      LK?.shadowPolicy ||
      (layoutId === "brutalist" || layoutId === "metro" || layoutId === "lcars"
        ? "none"
        : isSharpBevel
          ? "bevel"
          : "elevated");

    if (shadowPolicy === "bevel") {
      const bevelDrop = "3px 3px 0 rgba(0, 0, 0, 0.36)";
      result.boxShadow =
        result.boxShadow && result.boxShadow !== "none"
          ? result.boxShadow + ", " + bevelDrop
          : bevelDrop;
    } else if (shadowPolicy !== "none") {
      const floatingShadow =
        V?.elevation?.[3] || "0 8px 24px rgba(0, 0, 0, 0.32)";
      result.boxShadow =
        result.boxShadow && result.boxShadow !== "none"
          ? result.boxShadow + ", " + floatingShadow
          : floatingShadow;
    }
  }

  // 3. Semantic shape (flattens bottom corners only on rounded layouts; preserves sharp 0px and lcars cap)
  if (shape === "sheet") {
    const isSharpRadius =
      result.borderRadius === "0px" ||
      result.borderRadius === "0" ||
      result.borderRadius === 0;
    if (cardKind !== "cap" && !isSharpRadius) {
      const topRadius = V.rl || result.borderRadius;
      if (topRadius && topRadius !== "0px" && topRadius !== "0") {
        result.borderRadius = topRadius + " " + topRadius + " 0 0";
      }
    }
  }

  // 4. Semantic borderStyle (updates only active border sides; preserves single-side & retro bevels)
  if (borderStyle === "dashed") {
    let updatedAnySide = false;
    for (const side of SIDES) {
      const styleKey = "border" + side + "Style";
      if (result[styleKey] && result[styleKey] !== "none") {
        result[styleKey] = "dashed";
        updatedAnySide = true;
      }
    }
    if (!updatedAnySide && cardKind === "tonal") {
      result.outline = "1px dashed " + (accent || V.outv || "currentColor");
      result.outlineOffset = "-1px";
    }
  }

  return result;
}

export function actionButtonStyle(V, font, a, cardKind) {
  const isSharp = V.rs === "0px";
  const isSharpBevel = cardKind === "bevel" && isSharp;
  const isBevel = cardKind === "bevel" && !isSharp;
  const isGloss = cardKind === "gloss";
  const isPill = V.rs === "999px";
  const isFlat = cardKind === "flat";
  const borderStyle = isSharpBevel
    ? retroBevelRaised()
    : isFlat
      ? { borderWidth: 0, borderStyle: "none", borderColor: "transparent" }
      : { borderWidth: "1px", borderStyle: "solid", borderColor: V.outv };
  const base = {
    flex: 1,
    height: "44px",
    minHeight: "44px",
    ...borderStyle,
    borderRadius: isSharpBevel ? "0px" : V.rs,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    font: "700 var(--ktheme-font-size-micro, 10px)/1 " + font,
    fontSize: "var(--ktheme-font-size-micro, 10px)",
    fontWeight: "700",
    lineHeight: "1",
    fontFamily: font,
    letterSpacing: isPill ? ".18em" : isSharp ? ".08em" : ".14em",
    textTransform: isPill || isSharp ? "uppercase" : "none",
    color: V.ink,
    cursor: "pointer",
    ...(isBevel
      ? {
          backgroundImage:
            "linear-gradient(180deg, rgba(255,255,255,.16) 0%, rgba(0,0,0,.12) 100%)",
          boxShadow:
            "0 2px 3px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.42), inset 0 -1px 0 rgba(0,0,0,.28)",
        }
      : isGloss
        ? {
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,.32) 0%, rgba(255,255,255,.08) 48%, rgba(255,255,255,0) 52%, rgba(0,0,0,.06) 100%)",
            boxShadow:
              "0 2px 8px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.60)",
          }
        : null),
  };
  if (a.primary)
    return {
      ...base,
      backgroundColor: V.pri,
      color: V.onpri,
      ...(isSharpBevel || isFlat ? null : { borderColor: V.pri }),
    };
  if (a.dim)
    return {
      ...base,
      backgroundColor: isSharpBevel
        ? V.surf
        : V.surfaceContainerHigh || V.surf2,
      color: V.err,
      ...(isSharpBevel || isFlat ? null : { borderColor: V.err }),
    };
  return {
    ...base,
    backgroundColor: isSharpBevel ? V.surf : V.surfaceContainerHigh || V.surf2,
  };
}

export function segLooks(V, font) {
  return {
    fill: {
      flex: 1,
      minHeight: "44px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
      padding: "12px 0",
      cursor: "pointer",
      background: V.surfaceContainer || V.surf,
      color: V.ink2,
      font: "600 var(--ktheme-font-size-small, 12px)/1 " + font,
      fontSize: "var(--ktheme-font-size-small, 12px)",
      fontWeight: "600",
      lineHeight: "1",
      fontFamily: font,
      letterSpacing: ".22em",
      borderRadius: V.rs === "999px" ? "999px" : "0",
    },
    pivot: {
      flex: "none",
      display: "flex",
      alignItems: "baseline",
      justifyContent: "flex-start",
      gap: "8px",
      padding: "8px 20px 14px 0",
      cursor: "pointer",
      background: "transparent",
      color: V.ink2,
      font: "300 var(--ktheme-font-size-h1, 28px)/1 " + font,
      fontSize: "var(--ktheme-font-size-h1, 28px)",
      fontWeight: "300",
      lineHeight: "1",
      fontFamily: font,
      textTransform: "lowercase",
      letterSpacing: "-.02em",
    },
    text: {
      flex: "none",
      minHeight: "44px",
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-start",
      gap: "6px",
      padding: "13px 20px 11px 0",
      cursor: "pointer",
      background: "transparent",
      color: V.ink2,
      font: "600 var(--ktheme-font-size-small, 12px)/1 " + font,
      fontSize: "var(--ktheme-font-size-small, 12px)",
      fontWeight: "600",
      lineHeight: "1",
      fontFamily: font,
      letterSpacing: undefined,
    },
  };
}

export function segOnLooks(V) {
  return {
    fill: { background: undefined }, // filled in by caller with `on` shared style
    pivot: { color: V.pri, fontWeight: 400 },
    text: { color: V.pri, boxShadow: "inset 0 -2px 0 " + V.pri },
  };
}

export function bottomTabBarStyle(V, LK, layoutId) {
  const cardKind = LK?.card || "box";
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const isCrt = cardKind === "crt";
  const isTitlebarBevel = cardKind === "bevel" && LK?.head === "titlebar";
  const isFrosted =
    cardKind === "frosted" ||
    cardKind === "soft" ||
    (!LK?.card && resolvedLayoutId === "modern_glass");
  const isTonal =
    cardKind === "tonal" || (!LK?.card && resolvedLayoutId === "material3");
  const isBevel = cardKind === "bevel" && !isTitlebarBevel;
  const isGloss = cardKind === "gloss";

  const base = {
    flex: "none",
    display: "flex",
    backgroundColor: isCrt || isBevel ? V.surf2 || V.surf : V.surf,
  };

  if (isFrosted) {
    return {
      ...base,
      gap: "4px",
      border: "1px solid " + V.outv,
      borderRadius: "999px",
      margin: "0 12px 12px",
      paddingTop: "6px",
      paddingRight: "4px",
      paddingLeft: "4px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      boxShadow:
        "0 6px 20px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.30)",
    };
  }
  if (isCrt) {
    return {
      ...base,
      gap: "6px",
      borderTop: "3px solid " + V.outv,
      paddingTop: "10px",
      paddingRight: "10px",
      paddingLeft: "10px",
      paddingBottom: "calc(12px + env(safe-area-inset-bottom, 0px))",
      boxShadow: "inset 0 2px 6px rgba(0,0,0,.45)",
    };
  }
  if (isTitlebarBevel) {
    return {
      ...base,
      gap: "4px",
      borderTop: "2px solid " + RETRO_BEVEL_LIGHT,
      paddingTop: "6px",
      paddingRight: "8px",
      paddingLeft: "8px",
      paddingBottom: "calc(8px + env(safe-area-inset-bottom, 0px))",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
    };
  }
  if (isBevel) {
    return {
      ...base,
      gap: "4px",
      borderTop: "1px solid " + V.outv,
      backgroundImage:
        "linear-gradient(180deg, rgba(255,255,255,.10) 0%, rgba(0,0,0,.14) 100%)",
      paddingTop: "6px",
      paddingRight: "6px",
      paddingLeft: "6px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      boxShadow:
        "inset 0 1px 0 rgba(255,255,255,.32), 0 -2px 6px rgba(0,0,0,.22)",
    };
  }
  if (isGloss) {
    return {
      ...base,
      gap: "4px",
      borderTop: "1px solid " + (V.outv || "rgba(255,255,255,.28)"),
      backgroundImage:
        "linear-gradient(180deg, rgba(255,255,255,.24) 0%, rgba(255,255,255,.04) 48%, rgba(0,0,0,.04) 100%)",
      paddingTop: "6px",
      paddingRight: "4px",
      paddingLeft: "4px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      backdropFilter: "blur(6px) saturate(130%)",
      WebkitBackdropFilter: "blur(6px) saturate(130%)",
      boxShadow:
        "inset 0 1px 0 rgba(255,255,255,.55), 0 -2px 10px rgba(0,0,0,.16)",
    };
  }
  if (isTonal) {
    return {
      ...base,
      gap: "4px",
      backgroundColor: V.surf2 || V.surf,
      borderTop: "none",
      paddingTop: "8px",
      paddingRight: "8px",
      paddingLeft: "8px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
    };
  }
  return {
    ...base,
    borderTop: "1px solid " + V.outv,
    paddingTop: "6px",
    paddingRight: "0px",
    paddingLeft: "0px",
    paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
  };
}

export function bottomTabItemStyle(V, LK, active, layoutId, options = {}) {
  const cardKind = LK?.card || "box";
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const isCrt = cardKind === "crt";
  const isTitlebarBevel = cardKind === "bevel" && LK?.head === "titlebar";
  const isFrosted =
    cardKind === "frosted" ||
    cardKind === "soft" ||
    (!LK?.card && resolvedLayoutId === "modern_glass");
  const isTonal =
    cardKind === "tonal" || (!LK?.card && resolvedLayoutId === "material3");
  const isBevel = cardKind === "bevel" && !isTitlebarBevel;
  const isGloss = cardKind === "gloss";

  const base = {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    minHeight: "64px",
    padding: "8px 0",
    cursor: "pointer",
    color: active ? V.pri : V.ink2,
    position: "relative",
  };

  if (isCrt) {
    return {
      ...base,
      padding: "9px 2px 7px",
      border: "2px solid " + (active ? V.pri : V.outv),
      borderRadius: V.navr || "2px",
      background: active ? V.priC : V.surf,
      color: active ? V.onpriC : V.ink2,
      transform:
        active && !options.reducedMotion ? "translateY(1px)" : undefined,
      boxShadow: active
        ? "inset 0 5px 0 " +
          V.pri +
          ", inset 0 -1px 0 rgba(0,0,0,.35), 0 0 8px rgba(0,0,0,.45)"
        : "inset 0 1px 0 rgba(255,255,255,.16), 0 3px 0 rgba(0,0,0,.55)",
    };
  }
  if (isTitlebarBevel) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: "0px",
      background: active ? V.priC : V.surf,
      color: active ? V.onpriC : V.ink,
      ...(active ? retroBevelInset() : retroBevelRaised()),
    };
  }
  if (isBevel) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: V.navr || "8px",
      border: active ? "1px solid " + V.outv : "1px solid transparent",
      backgroundColor: active ? V.priC : "transparent",
      backgroundImage: active
        ? "linear-gradient(180deg, rgba(0,0,0,.10) 0%, rgba(255,255,255,.08) 100%)"
        : undefined,
      color: active ? V.onpriC : V.ink2,
      boxShadow: active
        ? "inset 0 2px 4px rgba(0,0,0,.32), inset 0 -1px 0 rgba(255,255,255,.25)"
        : undefined,
    };
  }
  if (isGloss) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: V.navr || "12px",
      backgroundColor: active ? V.priC : "transparent",
      backgroundImage: active
        ? "linear-gradient(180deg, rgba(255,255,255,.32) 0%, rgba(255,255,255,.04) 52%, rgba(0,0,0,.04) 100%)"
        : undefined,
      color: active ? V.onpriC : V.ink2,
      boxShadow: active
        ? "inset 0 1px 0 rgba(255,255,255,.60), 0 2px 6px rgba(0,0,0,.16)"
        : undefined,
    };
  }
  if (isTonal) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: V.navr || "999px",
      background: active ? V.priC : "transparent",
      color: active ? V.onpriC : V.ink2,
    };
  }
  if (isFrosted) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: "999px",
      background: active ? V.priC : "transparent",
      color: active ? V.onpriC : V.ink2,
    };
  }
  return base;
}

export function floaterWindowChromeStyle(V, LK, options = {}) {
  const {
    isActive = false,
    isShaded = false,
    isSweepDesk = false,
    isStargateDesk = false,
    layoutId,
  } = options;
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const isStargate =
    !isSweepDesk && (isStargateDesk || resolvedLayoutId === "stargate");
  const shadowPolicy =
    LK?.shadowPolicy ||
    (LK?.head === "titlebar"
      ? "bevel"
      : isSweepDesk ||
          resolvedLayoutId === "brutalist" ||
          resolvedLayoutId === "metro" ||
          resolvedLayoutId === "lcars"
        ? "none"
        : "elevated");

  if (shadowPolicy === "bevel") {
    return {
      ...retroBevelRaised(),
      borderRadius: "0px",
      boxShadow: isActive
        ? "3px 3px 0 rgba(0,0,0,.45), inset 1px 1px 0 rgba(255,255,255,.45), inset -1px -1px 0 rgba(0,0,0,.28)"
        : "2px 2px 0 rgba(0,0,0,.32), inset 1px 1px 0 rgba(255,255,255,.45), inset -1px -1px 0 rgba(0,0,0,.28)",
    };
  }

  const boxShadow =
    shadowPolicy === "none"
      ? "none"
      : isActive
        ? "0 18px 48px rgba(0,0,0,.65)"
        : "0 6px 18px rgba(0,0,0,.34)";

  if (isStargate) {
    const cut = isShaded ? "6px" : "10px";
    return {
      border: "1px solid " + (isActive ? V.pri : V.outv),
      borderRadius: "0px",
      clipPath: `polygon(0 0, calc(100% - ${cut}) 0, 100% ${cut}, 100% 100%, ${cut} 100%, 0 calc(100% - ${cut}))`,
      boxShadow,
    };
  }

  return {
    border:
      (isSweepDesk ? "2px solid " : "1px solid ") + (isActive ? V.pri : V.outv),
    borderRadius: isSweepDesk
      ? isShaded
        ? "22px"
        : "22px 22px 14px 14px"
      : isShaded
        ? V.rs
        : V.rp,
    boxShadow,
  };
}

// Cache is reached from Settings and has no nav entry of its own, so it keeps the
// Settings/MORE item lit rather than leaving the whole nav unhighlighted.
export const navActive = (screen, id) =>
  screen === id || (id === "Settings" && screen === "Cache");

// Attach to globalThis for browser script tag / x-dc inclusion
if (typeof globalThis !== "undefined") {
  const api = {
    sideBorder,
    fullBorder,
    noBorder,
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
    floaterWindowChromeStyle,
    navActive,
  };
  globalThis.LinkpointLook = api;
  if (typeof window !== "undefined") {
    window.LinkpointLook = api;
  }
}
