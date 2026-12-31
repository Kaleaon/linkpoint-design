import { ICON_REGISTRY } from "./iconRegistry.js";

// The mockup renders icons by looking up a kebab-case lucide name (e.g.
// "message-square") against the explicit PascalCase icon registry so
// Rollup/Vite can tree-shake unused lucide-react icons.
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
  const Cmp = Object.prototype.hasOwnProperty.call(ICON_REGISTRY, key)
    ? ICON_REGISTRY[key]
    : null;
  cache.set(name, Cmp);
  return Cmp;
}

export default function Icon({
  name,
  size = 18,
  style,
  className,
  strokeWidth,
  ...rest
}) {
  const Cmp = resolve(name);
  if (!Cmp)
    return (
      <span
        className={className}
        style={{ width: size, height: size, display: "inline-block", ...style }}
      />
    );
  return (
    <Cmp
      className={className}
      width={style?.width ?? size}
      height={style?.height ?? size}
      strokeWidth={strokeWidth}
      style={{ display: "inline-flex", flexShrink: 0, ...style }}
      {...rest}
    />
  );
}
