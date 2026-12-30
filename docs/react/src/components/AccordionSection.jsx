import { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";

const FALLBACK_V = {
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  priC: "var(--ktheme-priC, var(--ktheme-pri))",
  onpriC: "var(--ktheme-onpriC, var(--ktheme-onpri))",
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  bg: "var(--ktheme-bg)",
  outv: "var(--ktheme-outv)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
  err: "var(--ktheme-err)",
  warn: "var(--ktheme-warn)",
  rs: "4px",
  rl: "8px",
};

/**
 * Shared accessible collapsible accordion section used across WorldActionSheet,
 * WorldToolsMenu, and WorldHudDrawerShell (PhototoolsDrawer).
 *
 * Enforces WCAG 2.2 SC 4.1.2 (aria-expanded / aria-controls), 44px minimum touch
 * target, optional item count badge, and active-override indicator.
 */
export function AccordionSection({
  id,
  title,
  icon,
  expanded,
  onToggle,
  danger = false,
  count,
  hasActiveOverride = false,
  activeBadgeText = "Active",
  testIdPrefix = "accordion",
  containerTestId,
  V: vOverride,
  t: tOverride,
  children,
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}), ...(vOverride || {}) };
  const t = tOverride ||
    ctx?.t || {
      font: "var(--ktheme-font, system-ui, sans-serif)",
      dfont: "var(--ktheme-display-font, monospace)",
    };

  const panelId = `${testIdPrefix}-panel-${id}`;
  const accentColor = danger ? V.err || V.pri : V.ink;

  return (
    <div
      data-testid={containerTestId || `${testIdPrefix}-${id}`}
      style={{
        borderTop: "1px solid " + (V.outv || "var(--ktheme-outv)"),
        paddingTop: "4px",
      }}
    >
      <KInteractive
        as="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        data-testid={`${testIdPrefix}-toggle-${id}`}
        label={`${expanded ? "Collapse" : "Expand"} ${title}`}
        style={{
          width: "100%",
          minHeight: "44px",
          padding: "6px 4px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: "transparent",
          border: "none",
          color: accentColor,
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        {icon ? (
          <Icon
            name={icon}
            size={16}
            style={{ color: danger ? V.err || V.pri : V.pri }}
          />
        ) : null}
        <span
          style={{
            flex: 1,
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1.2",
              family: t.font,
            }),
            letterSpacing: ".08em",
          }}
        >
          {title}
        </span>
        {hasActiveOverride ? (
          <span
            data-testid={`${testIdPrefix}-active-${id}`}
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              padding: "2px 6px",
              borderRadius: V.rs,
              background: V.priC || V.pri,
              color: V.onpriC || V.onpri,
              letterSpacing: ".06em",
              textTransform: "uppercase",
            }}
          >
            {activeBadgeText}
          </span>
        ) : null}
        {typeof count === "number" ? (
          <span
            data-testid={`${testIdPrefix}-count-${id}`}
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            {count}
          </span>
        ) : null}
        <Icon
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          style={{ color: V.ink2 }}
        />
      </KInteractive>
      {expanded ? (
        <div
          id={panelId}
          role="region"
          aria-label={title}
          style={{ padding: "6px 0 10px" }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

export default AccordionSection;
