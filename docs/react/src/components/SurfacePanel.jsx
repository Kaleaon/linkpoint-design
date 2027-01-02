import React, { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import {
  panelLook,
  resolveChromeProfile,
  resolveCyberpunkTacticalFrameColors,
  resolveHighContrastHairlineWidth,
} from "../theme/look.js";
import CyberpunkTacticalFrameOverlay from "./CyberpunkTacticalFrameOverlay.jsx";

const FALLBACK_V = {
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  bg: "var(--ktheme-bg)",
  outv: "var(--ktheme-outv)",
  pri: "var(--ktheme-pri)",
  priC: "var(--ktheme-priC)",
  onpriC: "var(--ktheme-onpriC)",
  rp: "var(--ktheme-rp)",
  rs: "var(--ktheme-rs)",
  rl: "var(--ktheme-rl)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
};

export const SurfacePanel = React.forwardRef(function SurfacePanel(
  {
    as: Component = "div",
    accent,
    pad: padOverride,
    tone = "default",
    elevation = "default",
    shape = "default",
    borderStyle = "default",
    useDefaultBorder = true,
    allowBorderlessInBrutalist = false,
    allowOnTonal = false,
    highContrast = false,
    disabled = false,
    topSurfaceColor = null,
    style,
    className,
    children,
    ...props
  },
  ref
) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = ctx?.V || FALLBACK_V;
  const LK = ctx?.LK || { card: "box" };
  const pad = ctx?.pad || "12px";
  const layoutId = ctx?.layoutId || V?.layoutId;
  const effectivePad = padOverride !== undefined ? padOverride : pad;
  const effectiveHighContrast = Boolean(
    highContrast || ctx?.highContrast || V?.highContrast
  );
  const effectiveDisabled = Boolean(
    disabled ||
      props["aria-disabled"] === true ||
      props["aria-disabled"] === "true"
  );
  const lookStyle = panelLook(V, LK, effectivePad, accent, {
    layoutId,
    highContrast: effectiveHighContrast,
    disabled: effectiveDisabled,
    useDefaultBorder,
    allowBorderlessInBrutalist,
    allowOnTonal,
    tone,
    elevation,
    shape,
    borderStyle,
  });

  const chromeProfile = resolveChromeProfile(layoutId, LK, V);
  const isCyberpunkOverlay =
    chromeProfile === "CYBERPUNK" && Boolean(useDefaultBorder);
  const cyberpunkStrokeWidth = resolveHighContrastHairlineWidth(
    effectiveHighContrast,
    1
  );
  const cyberpunkFrameColors = isCyberpunkOverlay
    ? resolveCyberpunkTacticalFrameColors({
        accentColor: accent || V.pri || V.outv,
        containerColor:
          style?.backgroundColor ||
          style?.background ||
          V.surfaceContainer ||
          V.surf,
        fallbackSurface: V.bg || V.surf,
        topSurfaceColor,
        highContrast: effectiveHighContrast,
      })
    : null;

  const mergedStyle = {
    ...lookStyle,
    ...(isCyberpunkOverlay && !style?.position
      ? { position: "relative" }
      : null),
    ...(effectiveDisabled ? { opacity: 0.68, cursor: "not-allowed" } : null),
    ...style,
  };
  const overlayInsetPx =
    mergedStyle.overflow === "hidden" ? 0 : -cyberpunkStrokeWidth;

  return (
    <Component
      ref={ref}
      className={className}
      data-surface-panel="true"
      data-card-look={LK?.card || "box"}
      data-chrome-profile={chromeProfile}
      data-disabled={effectiveDisabled ? "true" : undefined}
      aria-disabled={effectiveDisabled || undefined}
      style={mergedStyle}
      {...props}
    >
      {children}
      {isCyberpunkOverlay && cyberpunkFrameColors && (
        <CyberpunkTacticalFrameOverlay
          topBorderColor={cyberpunkFrameColors.topBorderColor}
          bottomBorderColor={cyberpunkFrameColors.bottomBorderColor}
          topTickColor={cyberpunkFrameColors.tickColor}
          bottomTickColor={cyberpunkFrameColors.bottomBorderColor}
          cutSize={8}
          strokeWidth={cyberpunkStrokeWidth}
          highContrast={effectiveHighContrast}
          insetPx={overlayInsetPx}
        />
      )}
    </Component>
  );
});

export default SurfacePanel;
