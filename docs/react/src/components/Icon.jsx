import { useContext } from "react";
import * as LucideIcons from "lucide-react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { DEFAULT_ICON_STYLE } from "../theme/computeTheme.js";

// The mockup renders icons by looking up a kebab-case lucide name (e.g.
// "message-square") against window.lucide.icons[PascalCase]. lucide-react
// exports the same icon set as named PascalCase components, so this just
// does the same kebab -> Pascal conversion and looks the component up.
function pascal(name) {
  return String(name || "").replace(/(^|-)([a-z0-9])/g, (_, __, c) =>
    c.toUpperCase()
  );
}

const cache = new Map();
function resolve(name) {
  if (!name) return null;
  if (cache.has(name)) return cache.get(name);
  const key = pascal(name);
  const Cmp = LucideIcons[key] || null;
  cache.set(name, Cmp);
  return Cmp;
}

const DUOTONE_FILL_OPACITY = 0.24;
const FILLED_FALLBACK_STROKE_WIDTH = 1.25;

export default function Icon({
  name,
  size = 18,
  style,
  className,
  strokeWidth,
  fill,
  fillOpacity,
  strokeLinecap,
  strokeLinejoin,
  ...rest
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const legacyCtx = useContext(ThemeContext);
  const themeIcons = (tokensCtx || legacyCtx)?.icons || DEFAULT_ICON_STYLE;

  const iconStyle = themeIcons.style || DEFAULT_ICON_STYLE.style;
  const cornerStyle = themeIcons.cornerStyle || DEFAULT_ICON_STYLE.cornerStyle;
  const sizeScale =
    typeof themeIcons.sizeScale === "number" && themeIcons.sizeScale > 0
      ? themeIcons.sizeScale
      : DEFAULT_ICON_STYLE.sizeScale;
  const scaledSize =
    typeof size === "number" ? Math.round(size * sizeScale * 100) / 100 : size;

  const Cmp = resolve(name);
  if (!Cmp)
    return (
      <span
        className={className}
        style={{
          width: style?.width ?? scaledSize,
          height: style?.height ?? scaledSize,
          display: "inline-block",
          ...style,
        }}
      />
    );

  const defaultLinecap = cornerStyle === "sharp" ? "square" : "round";
  const defaultLinejoin = cornerStyle === "sharp" ? "miter" : "round";

  let defaultFill = "none";
  let defaultFillOpacity;
  let defaultStrokeWidth =
    typeof themeIcons.strokeWidth === "number"
      ? themeIcons.strokeWidth
      : DEFAULT_ICON_STYLE.strokeWidth;

  if (iconStyle === "filled") {
    defaultFill = "currentColor";
    defaultFillOpacity = 1;
    // Lucide includes open-stroke glyphs (e.g. chevrons, arrows, close "x")
    // that have no interior area; keep a minimal stroke when canonical
    // strokeWidth is 0 unless the caller explicitly specifies strokeWidth.
    if (defaultStrokeWidth <= 0) {
      defaultStrokeWidth = FILLED_FALLBACK_STROKE_WIDTH;
    }
  } else if (iconStyle === "duotone") {
    defaultFill = "currentColor";
    defaultFillOpacity = DUOTONE_FILL_OPACITY;
  }

  const resolvedFill = fill !== undefined ? fill : defaultFill;
  const resolvedFillOpacity =
    fillOpacity !== undefined ? fillOpacity : defaultFillOpacity;
  const resolvedStrokeWidth =
    strokeWidth !== undefined ? strokeWidth : defaultStrokeWidth;
  const resolvedLinecap =
    strokeLinecap !== undefined ? strokeLinecap : defaultLinecap;
  const resolvedLinejoin =
    strokeLinejoin !== undefined ? strokeLinejoin : defaultLinejoin;

  return (
    <Cmp
      className={className}
      width={style?.width ?? scaledSize}
      height={style?.height ?? scaledSize}
      strokeWidth={resolvedStrokeWidth}
      fill={resolvedFill}
      fillOpacity={resolvedFillOpacity}
      strokeLinecap={resolvedLinecap}
      strokeLinejoin={resolvedLinejoin}
      data-icon-style={iconStyle}
      data-icon-corner={cornerStyle}
      style={{ display: "inline-flex", flexShrink: 0, ...style }}
      {...rest}
    />
  );
}
