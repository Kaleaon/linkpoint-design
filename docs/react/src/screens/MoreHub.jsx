import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  EXTENDED_SCREEN_REGISTRY,
  MORE_CATEGORIES,
  SCREEN_REGISTRY,
} from "../theme/constants.js";
import {
  DESIGN_MORE_HUB_IDS,
  DEVELOPER_MORE_HUB_IDS,
} from "../../../shared/navigationTaxonomy.js";
import { isMoreCategoryDefaultExpanded } from "../theme/declutterContracts.js";
import Icon from "../components/Icon.jsx";
import Heading from "../components/Heading.jsx";
import KInteractive from "../components/KInteractive.jsx";
import FocusableScrollRegion from "../components/FocusableScrollRegion.jsx";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

const DESIGN_MORE_HUB_SET = new Set(DESIGN_MORE_HUB_IDS);
const DEVELOPER_MORE_HUB_SET = new Set(DEVELOPER_MORE_HUB_IDS);

// Categorized More hub exposing all secondary and system workflows under
// plain-language headings while inheriting active theme tokens (V, t, LK).
export default function MoreHub() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const isRetroOs = state.layout === "retro_os";
  const isSharp = V.rs === "0px";
  const gap = LK?.gap || "12px";
  const developerMode = Boolean(state.toggles?.developerMode);
  const [expandedCategories, setExpandedCategories] = useState(() =>
    Object.fromEntries(
      MORE_CATEGORIES.map((category) => [
        category,
        isMoreCategoryDefaultExpanded(category),
      ])
    )
  );

  const hubScreens = SCREEN_REGISTRY.filter(
    (s) =>
      s.inMoreHub &&
      (DESIGN_MORE_HUB_SET.has(s.id) ||
        (s.id === "Teleport" && DESIGN_MORE_HUB_SET.has("Places"))) &&
      (developerMode || !DEVELOPER_MORE_HUB_SET.has(s.id))
  );

  const extendedScreens = EXTENDED_SCREEN_REGISTRY.filter(
    (s) =>
      (s.sourceKind === "standalone-screen" || DESIGN_MORE_HUB_SET.has(s.id)) &&
      (developerMode || !DEVELOPER_MORE_HUB_SET.has(s.id))
  );

  const toggleCategory = (category) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !(prev[category] ?? true),
    }));
  };

  const handleOpen = (entry) => {
    if (entry.id === "Search") {
      actions.openSearch("More", "SEARCH");
    } else {
      actions.setScreen(entry.id);
    }
  };

  return (
    <ScreenContainer
      as={FocusableScrollRegion}
      ariaLabel="More screens directory"
      padding={pad}
      gap={`calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 1.5)`}
      style={{
        background: V.bg,
      }}
    >
      {MORE_CATEGORIES.map((category) => {
        const entries = hubScreens.filter((s) => s.category === category);
        if (!entries.length) return null;
        const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const headingId = "more-cat-" + slug;
        const panelId = "more-panel-" + slug;
        const isExpanded = expandedCategories[category] ?? true;
        return (
          <SurfacePanel
            as="section"
            key={category}
            aria-labelledby={headingId}
            data-testid={`more-section-${slug}`}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: isExpanded ? LK?.gap || "var(--ktheme-gap, 8px)" : 0,
            }}
          >
            <KInteractive
              as="button"
              type="button"
              aria-expanded={isExpanded}
              aria-controls={panelId}
              data-testid={`more-section-toggle-${slug}`}
              onClick={() => toggleCategory(category)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
                minHeight: "48px",
                padding: `${pad} 0`,
                background: "transparent",
                border: "none",
                borderBottom: isExpanded ? "1px solid " + V.outv : "none",
                cursor: "pointer",
                textAlign: "left",
                color: V.pri,
              }}
            >
              <Heading
                id={headingId}
                level={2}
                style={{
                  margin: 0,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  letterSpacing: ".16em",
                  textTransform: "uppercase",
                  color: V.pri,
                }}
              >
                {category}
              </Heading>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span
                  data-testid={`more-section-count-${slug}`}
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink2,
                  }}
                >
                  {entries.length}
                </span>
                <Icon
                  name={isExpanded ? "chevron-up" : "chevron-down"}
                  size={14}
                  style={{ color: V.ink2 }}
                />
              </span>
            </KInteractive>
            {isExpanded ? (
              <div
                id={panelId}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(156px, 1fr))",
                  gap,
                }}
              >
                {entries.map((entry) => (
                  <ActionButton
                    as="button"
                    key={entry.id}
                    label={entry.label}
                    onClick={() => handleOpen(entry)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-start",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      minHeight: "56px",
                      padding: `${pad} ${pad}`,
                      width: "100%",
                      textAlign: "left",
                      textTransform: "none",
                      letterSpacing: "normal",
                      whiteSpace: "normal",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        flex: "none",
                        width: "32px",
                        height: "32px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: isSharp || isRetroOs ? "0px" : V.rs,
                        background: V.surf2 || V.bg,
                        color: V.pri,
                      }}
                    >
                      <Icon name={entry.icon} size={18} />
                    </span>
                    <span
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: `calc(${
                          LK?.gap || "var(--ktheme-gap, 8px)"
                        } * 0.5)`,
                      }}
                    >
                      <span
                        style={{
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-body, 13px)",
                            lineHeight: "1.2",
                            family: t.font,
                          }),
                          color: V.ink,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {entry.label}
                      </span>
                      <span
                        style={{
                          ...createTypographyStyle({
                            weight: "400",
                            size: "var(--ktheme-font-size-micro, 10px)",
                            lineHeight: "1.25",
                            family: t.font,
                          }),
                          color: V.ink2,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {entry.description}
                      </span>
                    </span>
                  </ActionButton>
                ))}
              </div>
            ) : null}
          </SurfacePanel>
        );
      })}
      {extendedScreens.length > 0 &&
        (() => {
          const category = "Cross-Platform Prototypes";
          const slug = "cross-platform-prototypes";
          const headingId = "more-cat-" + slug;
          const panelId = "more-panel-" + slug;
          const isExpanded = expandedCategories[category] ?? false;
          return (
            <SurfacePanel
              as="section"
              aria-labelledby={headingId}
              data-testid={`more-section-${slug}`}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: isExpanded ? LK?.gap || "var(--ktheme-gap, 8px)" : 0,
              }}
            >
              <KInteractive
                as="button"
                type="button"
                aria-expanded={isExpanded}
                aria-controls={panelId}
                data-testid={`more-section-toggle-${slug}`}
                onClick={() => toggleCategory(category)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "100%",
                  minHeight: "48px",
                  padding: `${pad} 0`,
                  background: "transparent",
                  border: "none",
                  borderBottom: isExpanded ? "1px solid " + V.outv : "none",
                  cursor: "pointer",
                  textAlign: "left",
                  color: V.pri,
                }}
              >
                <Heading
                  id={headingId}
                  level={2}
                  style={{
                    margin: 0,
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.2",
                      family: t.dfont,
                    }),
                    letterSpacing: ".16em",
                    textTransform: "uppercase",
                    color: V.pri,
                  }}
                >
                  {category}
                </Heading>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <span
                    data-testid={`more-section-count-${slug}`}
                    style={{
                      ...createTypographyStyle({
                        weight: "500",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: V.ink2,
                    }}
                  >
                    {extendedScreens.length}
                  </span>
                  <Icon
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={14}
                    style={{ color: V.ink2 }}
                  />
                </span>
              </KInteractive>
              {isExpanded ? (
                <div
                  id={panelId}
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fill, minmax(156px, 1fr))",
                    gap,
                  }}
                >
                  {extendedScreens.map((entry) => (
                    <ActionButton
                      as="button"
                      key={entry.id}
                      label={entry.label}
                      onClick={() => handleOpen(entry)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "flex-start",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        minHeight: "56px",
                        padding: `${pad} ${pad}`,
                        width: "100%",
                        textAlign: "left",
                        textTransform: "none",
                        letterSpacing: "normal",
                        whiteSpace: "normal",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          flex: "none",
                          width: "32px",
                          height: "32px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          borderRadius: isSharp || isRetroOs ? "0px" : V.rs,
                          background: V.surf2 || V.bg,
                          color: V.pri,
                        }}
                      >
                        <Icon name={entry.icon} size={18} />
                      </span>
                      <span
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: "flex",
                          flexDirection: "column",
                          gap: `calc(${
                            LK?.gap || "var(--ktheme-gap, 8px)"
                          } * 0.5)`,
                        }}
                      >
                        <span
                          style={{
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-body, 13px)",
                              lineHeight: "1.2",
                              family: t.font,
                            }),
                            color: V.ink,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {entry.label}
                        </span>
                        <span
                          style={{
                            ...createTypographyStyle({
                              weight: "400",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1.25",
                              family: t.font,
                            }),
                            color: V.ink2,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {entry.description}
                        </span>
                      </span>
                    </ActionButton>
                  ))}
                </div>
              ) : null}
            </SurfacePanel>
          );
        })()}
    </ScreenContainer>
  );
}
