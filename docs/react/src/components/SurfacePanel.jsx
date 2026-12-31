import React, { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { panelLook, resolveChromeProfile } from "../theme/look.js";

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
  const lookStyle = panelLook(V, LK, effectivePad, accent, {
    layoutId,
    highContrast,
    useDefaultBorder,
    allowBorderlessInBrutalist,
    allowOnTonal,
    tone,
    elevation,
    shape,
    borderStyle,
  });

  const chromeProfile = resolveChromeProfile(layoutId, LK, V);

  return (
    <Component
      ref={ref}
      className={className}
      data-surface-panel="true"
      data-card-look={LK?.card || "box"}
      data-chrome-profile={chromeProfile}
      style={{ ...lookStyle, ...style }}
      {...props}
    >
      {children}
    </Component>
  );
});

export default SurfacePanel;
