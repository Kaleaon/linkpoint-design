export default function ElevationBadge({
  zDelta,
  compact = false,
  style = {},
}) {
  const delta = typeof zDelta === "number" && !isNaN(zDelta) ? zDelta : 0;
  const isUp = delta > 0;
  const isDown = delta < 0;

  const label = isUp ? `+${delta}m` : `${delta}m`;

  const color = isUp
    ? "var(--ktheme-sec2, #38bdf8)"
    : isDown
      ? "var(--ktheme-warn, #fb923c)"
      : "var(--ktheme-ink2, #94a3b8)";
  const bg = isUp
    ? "color-mix(in srgb, var(--ktheme-sec2, #38bdf8) 15%, transparent)"
    : isDown
      ? "color-mix(in srgb, var(--ktheme-warn, #fb923c) 15%, transparent)"
      : "color-mix(in srgb, var(--ktheme-ink2, #94a3b8) 15%, transparent)";
  const border = isUp
    ? "color-mix(in srgb, var(--ktheme-sec2, #38bdf8) 35%, transparent)"
    : isDown
      ? "color-mix(in srgb, var(--ktheme-warn, #fb923c) 35%, transparent)"
      : "color-mix(in srgb, var(--ktheme-ink2, #94a3b8) 25%, transparent)";

  const badgeStyle = compact
    ? {
        display: "inline-flex",
        alignItems: "center",
        gap: "2px",
        padding: "1px 4px",
        borderRadius: "var(--ktheme-r-indicator, 3px)",
        fontSize: "var(--ktheme-font-size-micro, 10px)",
        fontWeight: 600,
        lineHeight: 1,
        whiteSpace: "nowrap",
        color,
        background: bg,
        border: `1px solid ${border}`,
        boxShadow: "0 1px 2px rgba(0,0,0,0.4)",
        pointerEvents: "none",
        ...style,
      }
    : {
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        padding: "3px 7px",
        borderRadius: "var(--ktheme-r-badge, 4px)",
        fontSize: "var(--ktheme-font-size-micro, 10px)",
        fontWeight: 600,
        lineHeight: 1,
        whiteSpace: "nowrap",
        color,
        background: bg,
        border: `1px solid ${border}`,
        flexShrink: 0,
        ...style,
      };

  const svgSize = compact ? 8 : 11;

  return (
    <span style={badgeStyle} title={`Altitude relative to viewer: ${label}`}>
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0 }}
      >
        {isUp ? (
          <path d="M12 19V5M5 12l7-7 7 7" />
        ) : isDown ? (
          <path d="M12 5v14M5 12l7 7 7-7" />
        ) : (
          <path d="M5 12h14" />
        )}
      </svg>
      <span>{label}</span>
    </span>
  );
}
