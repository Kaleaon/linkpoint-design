import { useContext, useEffect, useRef, useState } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import SurfacePanel from "./SurfacePanel.jsx";
import ActionButton from "./ActionButton.jsx";
import AccordionSection from "./AccordionSection.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import { MAX_PRIMARY_ACTIONS } from "./WorldActionSheet.jsx";

export { MAX_PRIMARY_ACTIONS };

export const QUICK_TOOLS_IDS = [
  "phototools",
  "snapshot",
  "places",
  "world_map",
  "poser",
  "quick_prefs",
];

const FALLBACK_V = {
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  bg: "var(--ktheme-bg)",
  outv: "var(--ktheme-outv)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
  rs: "4px",
  rl: "8px",
  z: {
    overlay: 100,
    modal: 500,
  },
};

/**
 * Canonical 4-category TOOLS_MENU organizing all 12 world tools by workflow,
 * replacing the flat 12-chip grid and inline teleport history dropdown.
 */
export const TOOLS_MENU_CATEGORIES = [
  {
    id: "camera_photo",
    label: "Camera & Photo",
    icon: "camera",
    tools: [
      {
        id: "phototools",
        label: "Phototools",
        icon: "sun",
        drawerId: "Phototools",
        testTag: "tool-phototools",
      },
      {
        id: "snapshot",
        label: "Snapshot",
        icon: "camera",
        testTag: "tool-snapshot",
      },
      {
        id: "camera_presets",
        label: "Camera Presets",
        icon: "video",
        testTag: "tool-camera-presets",
      },
    ],
  },
  {
    id: "avatar_appearance",
    label: "Avatar & Appearance",
    icon: "user",
    tools: [
      {
        id: "poser",
        label: "Poser",
        icon: "accessibility",
        drawerId: "Poser",
        testTag: "tool-poser",
      },
      {
        id: "world_ao",
        label: "World AO",
        icon: "sparkles",
        drawerId: "WorldAo",
        testTag: "tool-world-ao",
      },
      {
        id: "outfits",
        label: "Outfits",
        icon: "shirt",
        testTag: "tool-outfits",
      },
    ],
  },
  {
    id: "navigation_world",
    label: "Navigation & World",
    icon: "compass",
    tools: [
      {
        id: "places",
        label: "Places",
        icon: "map-pin",
        drawerId: "Places",
        testTag: "tool-places",
      },
      {
        id: "world_map",
        label: "World Map",
        icon: "map",
        testTag: "tool-world-map",
      },
      {
        id: "teleport_history",
        label: "Teleport History",
        icon: "history",
        opensSubPanel: "teleport_history",
        testTag: "tool-teleport-history",
      },
    ],
  },
  {
    id: "diagnostics",
    label: "Diagnostics",
    icon: "activity",
    requiresDeveloperMode: true,
    tools: [
      {
        id: "quick_prefs",
        label: "Quick Prefs",
        icon: "sliders",
        drawerId: "QuickPrefs",
        testTag: "tool-quick-prefs",
      },
      {
        id: "statistics",
        label: "Statistics",
        icon: "bar-chart-2",
        testTag: "tool-statistics",
      },
      {
        id: "cache_assets",
        label: "Cache & Assets",
        icon: "hard-drive",
        testTag: "tool-cache-assets",
      },
    ],
  },
];

export const DEFAULT_TELEPORT_HISTORY = [
  { id: "tp-1", region: "Heliotrope", coords: "128, 64, 42", ago: "Now" },
  {
    id: "tp-2",
    region: "Bay City - Harwich",
    coords: "96, 144, 26",
    ago: "12m ago",
  },
  { id: "tp-3", region: "Sansara Ridge", coords: "212, 48, 88", ago: "1h ago" },
  { id: "tp-4", region: "Da Boom", coords: "128, 128, 22", ago: "Yesterday" },
];

export default function WorldToolsMenu({
  isOpen = true,
  activeDrawer = null,
  developerMode = false,
  teleportHistory = DEFAULT_TELEPORT_HISTORY,
  onSelectTool = () => {},
  onTeleport = () => {},
  onClose = () => {},
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = {
    ...FALLBACK_V,
    ...(ctx?.V || {}),
    z: { ...FALLBACK_V.z, ...(ctx?.V?.z || {}) },
  };
  const t = ctx?.t || {
    font: "var(--ktheme-font, system-ui, sans-serif)",
    dfont: "var(--ktheme-display-font, monospace)",
  };

  const [subPanel, setSubPanel] = useState(null);
  const [expandedCategories, setExpandedCategories] = useState({});
  const subPanelBackRef = useRef(null);
  const closeBtnRef = useRef(null);
  const prevSubPanelRef = useRef(null);

  useEffect(() => {
    const prev = prevSubPanelRef.current;
    prevSubPanelRef.current = subPanel;
    if (subPanel === "teleport_history") {
      if (
        subPanelBackRef.current &&
        typeof subPanelBackRef.current.focus === "function"
      ) {
        subPanelBackRef.current.focus();
      }
    } else if (prev === "teleport_history") {
      if (
        closeBtnRef.current &&
        typeof closeBtnRef.current.focus === "function"
      ) {
        closeBtnRef.current.focus();
      }
    }
  }, [subPanel]);

  const handlePortalEscape = () => {
    if (subPanel === "teleport_history") {
      setSubPanel(null);
      return;
    }
    onClose();
  };

  const toggleCategory = (categoryId) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const allToolsById = new Map(
    TOOLS_MENU_CATEGORIES.flatMap((category) =>
      category.tools.map((tool) => [tool.id, tool])
    )
  );
  const quickTools = QUICK_TOOLS_IDS.map((id) => allToolsById.get(id))
    .filter(Boolean)
    .slice(0, MAX_PRIMARY_ACTIONS);

  const handleToolClick = (tool) => {
    if (tool.opensSubPanel) {
      setSubPanel(tool.opensSubPanel);
      return;
    }
    onSelectTool(tool);
  };

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={true}
      closeOnEscape={true}
      onClose={handlePortalEscape}
      ariaLabel={
        subPanel === "teleport_history"
          ? "Teleport History"
          : "World Tools Menu"
      }
    >
      <div
        data-testid="world-tools-menu-backdrop"
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,.55)",
          zIndex: V.z?.modal ?? 500,
        }}
      >
        <SurfacePanel
          data-testid="world-tools-menu"
          pad="14px 16px 18px"
          accent={V.pri}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: (V.rl || "8px") + " " + (V.rl || "8px") + " 0 0",
            maxHeight: "66%",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              minHeight: "44px",
            }}
          >
            {subPanel ? (
              <KInteractive
                ref={subPanelBackRef}
                as="button"
                onClick={() => setSubPanel(null)}
                label="Back to World Tools"
                data-testid="tools-subpanel-back"
                style={{
                  minWidth: "44px",
                  minHeight: "44px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: V.rs,
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  color: V.ink,
                  cursor: "pointer",
                }}
              >
                <Icon name="arrow-left" size={16} />
              </KInteractive>
            ) : (
              <Icon name="wrench" size={18} style={{ color: V.pri }} />
            )}
            <span
              style={{
                flex: 1,
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.dfont,
                }),
                letterSpacing: ".18em",
                color: V.pri,
              }}
            >
              {subPanel === "teleport_history"
                ? "TELEPORT HISTORY"
                : "WORLD TOOLS"}
            </span>
            <KInteractive
              ref={closeBtnRef}
              as="button"
              onClick={onClose}
              label="Close World Tools"
              data-testid="world-tools-menu-close"
              style={{
                minWidth: "44px",
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: V.rs,
                background: V.surf2,
                border: "1px solid " + V.outv,
                color: V.ink,
                cursor: "pointer",
              }}
            >
              <Icon name="x" size={16} />
            </KInteractive>
          </div>

          {subPanel === "teleport_history" ? (
            <div
              data-testid="tools-teleport-history-panel"
              style={{ display: "flex", flexDirection: "column", gap: "6px" }}
            >
              {teleportHistory.map((entry) => (
                <KInteractive
                  key={entry.id}
                  as="button"
                  label={`Teleport to ${entry.region}`}
                  onClick={() => onTeleport(entry)}
                  style={{
                    minHeight: "48px",
                    padding: "8px 10px",
                    borderRadius: V.rs,
                    background: V.surf2,
                    border: "1px solid " + V.outv,
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    color: V.ink,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <Icon name="map-pin" size={16} style={{ color: V.pri }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-body, 13px)",
                          lineHeight: "1.2",
                          family: t.font,
                        }),
                      }}
                    >
                      {entry.region}
                    </div>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "400",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.3",
                          family: t.font,
                        }),
                        color: V.ink2,
                      }}
                    >
                      &lt;{entry.coords}&gt; · {entry.ago}
                    </div>
                  </div>
                  <Icon name="zap" size={15} style={{ color: V.pri }} />
                </KInteractive>
              ))}
            </div>
          ) : (
            <div
              style={{ display: "flex", flexDirection: "column", gap: "10px" }}
            >
              {/* Pinned Quick Tools primary group (<= MAX_PRIMARY_ACTIONS) */}
              <section
                aria-label="Quick Tools"
                data-testid="world-tools-quick-tools"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: V.ink2,
                  }}
                >
                  <Icon name="zap" size={13} style={{ color: V.pri }} />
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1.2",
                        family: t.font,
                      }),
                      letterSpacing: ".14em",
                      textTransform: "uppercase",
                    }}
                  >
                    Quick Tools
                  </span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "8px",
                  }}
                >
                  {quickTools.map((tool) => {
                    const isActive =
                      !!tool.drawerId && activeDrawer === tool.drawerId;
                    return (
                      <ActionButton
                        key={`quick-${tool.id}`}
                        data-testid={tool.testTag}
                        pressed={tool.drawerId ? isActive : undefined}
                        label={tool.label}
                        onClick={() => handleToolClick(tool)}
                        style={{
                          minHeight: "48px",
                          flexDirection: "column",
                          padding: "6px 8px",
                          gap: "4px",
                          whiteSpace: "normal",
                        }}
                      >
                        <Icon name={tool.icon} size={16} />
                        <span
                          style={{
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1.1",
                              family: t.font,
                            }),
                          }}
                        >
                          {tool.label}
                        </span>
                      </ActionButton>
                    );
                  })}
                </div>
              </section>

              {/* Collapsible Category Accordions */}
              {TOOLS_MENU_CATEGORIES.filter(
                (category) => !category.requiresDeveloperMode || developerMode
              ).map((category) => {
                const hasActiveTool = category.tools.some(
                  (tool) => !!tool.drawerId && activeDrawer === tool.drawerId
                );
                return (
                  <AccordionSection
                    key={category.id}
                    id={category.id}
                    title={category.label}
                    icon={category.icon}
                    expanded={!!expandedCategories[category.id]}
                    onToggle={() => toggleCategory(category.id)}
                    count={category.tools.length}
                    hasActiveOverride={hasActiveTool}
                    testIdPrefix="tools-accordion"
                    containerTestId={`tools-category-${category.id}`}
                    V={V}
                    t={t}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                        gap: "8px",
                      }}
                    >
                      {category.tools.map((tool) => {
                        const isActive =
                          !!tool.drawerId && activeDrawer === tool.drawerId;
                        return (
                          <ActionButton
                            key={tool.id}
                            data-testid={tool.testTag}
                            pressed={tool.drawerId ? isActive : undefined}
                            label={tool.label}
                            onClick={() => handleToolClick(tool)}
                            style={{
                              minHeight: "48px",
                              flexDirection: "column",
                              padding: "6px 8px",
                              gap: "4px",
                              whiteSpace: "normal",
                            }}
                          >
                            <Icon name={tool.icon} size={16} />
                            <span
                              style={{
                                ...createTypographyStyle({
                                  weight: "600",
                                  size: "var(--ktheme-font-size-micro, 10px)",
                                  lineHeight: "1.1",
                                  family: t.font,
                                }),
                              }}
                            >
                              {tool.label}
                            </span>
                          </ActionButton>
                        );
                      })}
                    </div>
                  </AccordionSection>
                );
              })}
            </div>
          )}
        </SurfacePanel>
      </div>
    </AccessibleDialogPortal>
  );
}
