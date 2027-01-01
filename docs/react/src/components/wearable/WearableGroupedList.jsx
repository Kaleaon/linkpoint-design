import { useContext } from "react";
import iconRegistry from "../../../../icon-registry.v1.json";
import wearableErgonomics from "../../../../wearable-ergonomics.v1.json";
import {
  ThemeContext,
  ThemeTokensContext,
} from "../../context/ThemeContext.jsx";
import WearableActionChip from "./WearableActionChip.jsx";

const FALLBACK_V = {
  ink2: "var(--ktheme-ink2)",
  pri: "var(--ktheme-pri)",
};

const LUCIDE_BY_ICON_KEY = new Map(
  (iconRegistry.icons || []).map((entry) => [entry.key, entry.lucide])
);

/**
 * Resolves a canonical icon registry key (e.g. "comms.chat") to its Lucide
 * name for <Icon /> rendering.
 */
export function resolveWearableLucideIcon(iconKey, fallback = "circle-dot") {
  if (!iconKey) return fallback;
  return LUCIDE_BY_ICON_KEY.get(iconKey) || iconKey;
}

/**
 * Builds default Overview sections from docs/wearable-ergonomics.v1.json.
 */
export function getDefaultWearableOverviewSections() {
  return wearableErgonomics.overviewGroups.sections.map((section) => ({
    id: section.id,
    title: section.title,
    items: section.items.map((item) => ({
      id: item.actionId,
      label: item.label,
      icon: resolveWearableLucideIcon(item.iconKey),
      iconKey: item.iconKey,
    })),
  }));
}

/**
 * Grouped smartwatch Overview list enforcing semantic ListHeader sections
 * above leading-icon action chips.
 */
export default function WearableGroupedList({
  headerCard = null,
  sections = getDefaultWearableOverviewSections(),
  onSelectAction,
  testId = "wearable-grouped-list",
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}) };
  const t = ctx?.t || {
    dfont: "var(--ktheme-display-font, system-ui, sans-serif)",
  };

  return (
    <div
      data-testid={testId}
      data-require-section-headers={String(
        wearableErgonomics.overviewGroups.requireSectionHeaders
      )}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: `${wearableErgonomics.roundSafeInsets.sectionGapDp}px`,
        width: "100%",
      }}
    >
      {headerCard ? (
        <div data-testid={`${testId}-header-card`}>{headerCard}</div>
      ) : null}
      {sections.map((section) => {
        const headingId = `${testId}-heading-${section.id}`;
        return (
          <section
            key={section.id}
            aria-labelledby={headingId}
            data-testid={`wearable-section-${section.id}`}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: `${wearableErgonomics.roundSafeInsets.itemGapDp}px`,
            }}
          >
            <h3
              id={headingId}
              data-testid={`wearable-section-header-${section.id}`}
              style={{
                margin: "2px 0 0 0",
                padding: "0 8px",
                textAlign: "center",
                fontFamily: t.dfont,
                fontSize: "var(--ktheme-font-size-micro, 10px)",
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: V.pri,
              }}
            >
              {section.title}
            </h3>
            {section.items.map((item) => (
              <WearableActionChip
                key={item.id}
                icon={item.icon || resolveWearableLucideIcon(item.iconKey)}
                label={item.label}
                secondaryLabel={item.secondaryLabel}
                tone={item.tone || "default"}
                disabled={Boolean(item.disabled)}
                testId={`wearable-action-${item.id}`}
                onClick={
                  item.onClick ||
                  (onSelectAction ? () => onSelectAction(item) : undefined)
                }
              />
            ))}
          </section>
        );
      })}
    </div>
  );
}
