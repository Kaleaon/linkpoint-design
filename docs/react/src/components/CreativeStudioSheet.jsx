import { useState } from "react";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import { TabGroup, TabList, Tab, TabPanel } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import {
  getBuildStudioContract,
  getBuildStudioDefaultExpandedSectionIds,
  getBuildStudioTabContract,
} from "../theme/declutterContracts.js";

const BUILD_STUDIO_CONTRACT = getBuildStudioContract();
const BUILD_STUDIO_TABS = (BUILD_STUDIO_CONTRACT?.tabs || []).map(
  (tab) => tab.label
);

export const BUILD_STUDIO_SECTION_FIELDS = {
  create_rez_prim: {
    activeCount: 0,
    fields: [
      { key: "preset", label: "Prim Preset", value: "Box · Cylinder · Torus" },
      { key: "platform", label: "Rez Platform", value: "5.0m" },
    ],
  },
  create_foliage: {
    activeCount: 0,
    fields: [{ key: "species", label: "Foliage Species", value: "Pine 1" }],
  },
  create_selection_linking: {
    activeCount: 1,
    fields: [
      { key: "multiSelect", label: "Multi-Select", value: "Enabled" },
      { key: "filterOwned", label: "Owned Only", value: "Off" },
    ],
  },
  create_selected_actions: {
    activeCount: 0,
    fields: [
      { key: "copySelection", label: "Copy Selection", value: "Off" },
      {
        key: "linkAction",
        label: "Linkset Actions",
        value: "Duplicate · Delink",
      },
    ],
  },
  object_transform: {
    activeCount: 0,
    fields: [
      { key: "posX", label: "Position X", value: "128.40m" },
      { key: "scaleZ", label: "Scale Z", value: "2.50m" },
      { key: "landImpact", label: "Land Impact", value: "3 LI" },
    ],
  },
  object_metadata: {
    activeCount: 0,
    fields: [
      { key: "locked", label: "Locked", value: "Off" },
      { key: "phantom", label: "Phantom", value: "Off" },
    ],
  },
  permissions_next_owner: {
    activeCount: 0,
    fields: [
      { key: "nextMod", label: "Modify", value: "Allowed" },
      { key: "nextCopy", label: "Copy", value: "Allowed" },
      { key: "nextTrans", label: "Transfer", value: "Restricted" },
    ],
  },
  permissions_sharing: {
    activeCount: 0,
    fields: [
      { key: "groupShare", label: "Share with Group", value: "Off" },
      { key: "everyoneCopy", label: "Anyone Can Copy", value: "Off" },
    ],
  },
  shape_core: {
    activeCount: 1,
    fields: [
      { key: "primType", label: "Prim Type", value: "Torus" },
      { key: "hollow", label: "Hollow", value: "25%" },
      { key: "hollowShape", label: "Hollow Shape", value: "Circle" },
    ],
  },
  shape_circular_path: {
    activeCount: 1,
    fields: [
      { key: "holeSizeX", label: "Hole Size X", value: "1.00" },
      { key: "holeSizeY", label: "Hole Size Y", value: "0.35" },
      { key: "revolutions", label: "Revolutions", value: "1.00" },
    ],
  },
  shape_path_cut: {
    activeCount: 1,
    fields: [
      { key: "pathBegin", label: "Path Cut Begin", value: "0.15" },
      { key: "pathEnd", label: "Path Cut End", value: "1.00" },
      { key: "profileBegin", label: "Profile Cut Begin", value: "0.00" },
    ],
  },
  shape_twist_taper: {
    activeCount: 0,
    fields: [
      { key: "twist", label: "Twist", value: "0.00" },
      { key: "taperX", label: "Taper X", value: "0.00" },
    ],
  },
  shape_shear: {
    activeCount: 0,
    fields: [
      { key: "shearX", label: "Top Shear X", value: "0.00" },
      { key: "shearY", label: "Top Shear Y", value: "0.00" },
    ],
  },
  texture_base: {
    activeCount: 0,
    fields: [
      { key: "face", label: "Target Face", value: "All Faces" },
      { key: "diffuseMap", label: "Diffuse Texture", value: "Plywood" },
    ],
  },
  texture_uv_offsets: {
    activeCount: 1,
    fields: [
      { key: "offsetU", label: "Offset U", value: "0.25" },
      { key: "offsetV", label: "Offset V", value: "0.00" },
      { key: "rotation", label: "Rotation", value: "0°" },
    ],
  },
  texture_glow_opacity: {
    activeCount: 0,
    fields: [
      { key: "glow", label: "Glow", value: "0.00" },
      { key: "opacity", label: "Opacity", value: "100%" },
    ],
  },
  texture_legacy_material: {
    activeCount: 0,
    fields: [
      { key: "bumpiness", label: "Bumpiness", value: "None" },
      { key: "shininess", label: "Shininess", value: "None" },
    ],
  },
  texture_pbr_parameters: {
    activeCount: 1,
    fields: [
      { key: "metallic", label: "Metallic Factor", value: "0.85" },
      { key: "roughness", label: "Roughness Factor", value: "0.30" },
    ],
  },
  contents_inventory: {
    activeCount: 2,
    fields: [
      { key: "script", label: "door_controller.lsl", value: "Running" },
      { key: "notecard", label: "README", value: "Notecard" },
    ],
  },
  features_reflection_probe: {
    activeCount: 0,
    fields: [{ key: "probeEnabled", label: "Reflection Probe", value: "Off" }],
  },
  features_animesh: {
    activeCount: 0,
    fields: [{ key: "animeshEnabled", label: "Animated Mesh", value: "Off" }],
  },
  features_point_light: {
    activeCount: 1,
    fields: [
      { key: "lightEnabled", label: "Point Light", value: "On" },
      { key: "lightRadius", label: "Radius", value: "10.0m" },
    ],
  },
  features_light_projector: {
    activeCount: 0,
    fields: [
      { key: "projectorTex", label: "Projector Texture", value: "None" },
    ],
  },
  features_flexible_path: {
    activeCount: 0,
    fields: [{ key: "flexEnabled", label: "Flexible Path", value: "Off" }],
  },
  features_physics: {
    activeCount: 1,
    fields: [
      { key: "physicsShape", label: "Physics Shape", value: "Convex Hull" },
      { key: "material", label: "Physical Material", value: "Metal" },
    ],
  },
  features_pathfinding: {
    activeCount: 0,
    fields: [{ key: "navMesh", label: "Pathfinding Type", value: "Walkable" }],
  },
  align_controls: {
    activeCount: 0,
    fields: [
      { key: "axis", label: "Axis", value: "X · Y · Z" },
      { key: "mode", label: "Mode", value: "Align Edge" },
    ],
  },
};

export const CREATIVE_STUDIOS = [
  {
    id: "build-studio-sheet",
    label: "Build Studio",
    androidSource: "BuildStudioSheet.kt",
    icon: "hammer",
    tabs: BUILD_STUDIO_TABS,
    fields: [
      { key: "posX", label: "Position X", value: "128.40m" },
      { key: "scaleZ", label: "Scale Z", value: "2.50m" },
      { key: "landImpact", label: "Land Impact", value: "3 LI" },
    ],
  },
  {
    id: "body-shape-studio",
    label: "Body Shape",
    androidSource: "BodyShapeStudio.kt",
    icon: "user",
    tabs: ["Body", "Head", "Torso"],
    fields: [
      { key: "height", label: "Avatar Height", value: "1.82m" },
      { key: "shoulders", label: "Shoulder Width", value: "54%" },
      { key: "stance", label: "Posture Offset", value: "0.02m" },
    ],
  },
  {
    id: "bom-layer-manager",
    label: "BoM Layers",
    androidSource: "BomLayerManagerTab.kt",
    icon: "layers",
    tabs: ["Skin", "Tattoo", "Universal"],
    fields: [
      { key: "bakeChannel", label: "Active Bake", value: "UPPER_BODY" },
      { key: "alphaMask", label: "Alpha Cuts", value: "2 active" },
      { key: "resolution", label: "Composite Size", value: "1024×1024" },
    ],
  },
  {
    id: "lsl-script-editor",
    label: "LSL Editor",
    androidSource: "LslScriptEditorDialog.kt",
    icon: "code",
    tabs: ["Source", "Compiler", "Events"],
    fields: [
      { key: "scriptName", label: "Script", value: "door_controller.lsl" },
      { key: "runtime", label: "VM Target", value: "Mono" },
      { key: "memory", label: "Memory Usage", value: "14.2 KB / 64 KB" },
    ],
  },
  {
    id: "eep-editor-dialog",
    label: "EEP Editor",
    androidSource: "EepEditorDialog.kt",
    icon: "sun",
    tabs: ["Sky", "Water", "Day Cycle"],
    fields: [
      { key: "preset", label: "Environment", value: "Bay City Golden Hour" },
      { key: "clouds", label: "Cloud Coverage", value: "34%" },
      { key: "haze", label: "Atmospheric Haze", value: "0.42" },
    ],
  },
  {
    id: "custom-theme-studio",
    label: "Theme Studio",
    androidSource: "CustomThemeStudioSection.kt",
    icon: "palette",
    tabs: ["Palette", "Layout", "Tokens"],
    fields: [
      { key: "contrast", label: "WCAG AA Floor", value: "4.5:1 verified" },
      { key: "radius", label: "Control Radius", value: "Tokenized V.rs" },
      { key: "density", label: "Spacing Profile", value: "STANDARD" },
    ],
  },
];

// Interactive reference view for the Creative Studio Sheet overlay archetype.
// Covers all 6 Android creative studios with mode tabs, live inspector, and commit toolbar.
export default function CreativeStudioSheet({
  isOpen = true,
  inline = false,
  formFactor = "tablet",
  initialStudioId = CREATIVE_STUDIOS[0].id,
  onSave,
  onClose,
}) {
  const { V, t } = useThemeTokens();
  const [studioId, setStudioId] = useState(initialStudioId);
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [expandedSections, setExpandedSections] = useState(() =>
    getBuildStudioDefaultExpandedSectionIds()
  );

  const activeIndex = Math.max(
    0,
    CREATIVE_STUDIOS.findIndex((s) => s.id === studioId)
  );
  const studio = CREATIVE_STUDIOS[activeIndex];
  const activeTab = studio.tabs[activeTabIndex] || studio.tabs[0];
  const isBuildStudio = studio.id === "build-studio-sheet";
  const buildTabContract = isBuildStudio
    ? getBuildStudioTabContract(activeTab)
    : null;

  const toggleSection = (sectionId) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  const handleClose = () => {
    setDirty(false);
    setExpandedSections(getBuildStudioDefaultExpandedSectionIds());
    if (onClose) onClose();
  };

  const isPhone = formFactor === "phone";
  const isTablet = formFactor === "tablet";

  const panelStyle = {
    width: isPhone
      ? "100%"
      : isTablet
        ? "min(720px, 92vw)"
        : "min(860px, 90vw)",
    maxWidth: "100%",
    maxHeight: isPhone ? "94vh" : isTablet ? "88vh" : "84vh",
    background: V.surf,
    color: V.ink,
    border: "1px solid " + V.outv,
    borderTop: "2px solid " + V.pri,
    borderRadius: isPhone ? `${V.rl} ${V.rl} 0 0` : V.rl,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    boxSizing: "border-box",
  };

  const content = (
    <section
      aria-label={`Creative Studio Sheet: ${studio.label}`}
      data-archetype="creative-studio-sheet"
      data-form-factor={formFactor}
      style={panelStyle}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "12px 16px",
          borderBottom: "1px solid " + V.outv,
        }}
      >
        <Icon name={studio.icon} size={18} style={{ color: V.pri }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            id="creative-studio-title"
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-base, 15px)",
                lineHeight: "1.2",
                family: t.dfont,
              }),
              color: V.ink,
            }}
          >
            {studio.label}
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
            {studio.androidSource} · {dirty ? "Unsaved edits" : "Synced"}
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close Creative Studio Sheet"
            style={{
              minWidth: "44px",
              minHeight: "44px",
              padding: "0 12px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.surf2,
              color: V.ink,
              cursor: "pointer",
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
            }}
          >
            CLOSE
          </button>
        ) : null}
      </div>

      <TabGroup
        as={null}
        activeIndex={activeIndex}
        onSelect={(idx) => {
          const item = CREATIVE_STUDIOS[idx];
          if (item) {
            setStudioId(item.id);
            setActiveTabIndex(0);
          }
        }}
      >
        <TabList
          aria-label="Creative Studio variants"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            padding: "8px 16px",
            borderBottom: "1px solid " + V.outv,
            background: V.surf2,
          }}
        >
          {CREATIVE_STUDIOS.map((item, idx) => {
            const active = item.id === studio.id;
            return (
              <Tab
                key={item.id}
                as="button"
                type="button"
                index={idx}
                style={{
                  minHeight: "44px",
                  padding: "0 10px",
                  border: "1px solid " + (active ? V.pri : V.outv),
                  borderRadius: V.rs,
                  background: active ? V.pri : V.surf,
                  color: active ? V.onpri : V.ink,
                  cursor: "pointer",
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 11px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              >
                {item.label}
              </Tab>
            );
          })}
        </TabList>

        <TabPanel
          index={activeIndex}
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              padding: "10px 16px 0",
            }}
          >
            {studio.tabs.map((tab, idx) => {
              const selected = idx === activeTabIndex;
              return (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveTabIndex(idx)}
                  style={{
                    minHeight: "44px",
                    padding: "0 12px",
                    border: "1px solid " + (selected ? V.pri : V.outv),
                    borderRadius: V.rs,
                    background: selected ? V.priC : V.bg,
                    color: selected ? V.onpriC : V.ink2,
                    cursor: "pointer",
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "14px 16px",
              display: "grid",
              gridTemplateColumns: isPhone ? "1fr" : "1fr 1fr",
              gap: "12px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                padding: "12px",
                border: "1px solid " + V.outv,
                borderRadius: V.rp,
                background: V.bg,
              }}
            >
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: V.pri,
                }}
              >
                {activeTab} Inspector
              </div>
              {buildTabContract
                ? buildTabContract.sections.map((section) => {
                    const isExpanded = expandedSections.has(section.id);
                    const sectionMeta = BUILD_STUDIO_SECTION_FIELDS[
                      section.id
                    ] || {
                      activeCount: 0,
                      fields: studio.fields,
                    };
                    const showActiveBadge =
                      BUILD_STUDIO_CONTRACT?.showActiveBadgeWhenCollapsed &&
                      !isExpanded &&
                      sectionMeta.activeCount > 0;
                    return (
                      <div
                        key={section.id}
                        data-testid={`build-studio-accordion-${section.id}`}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "6px",
                          border: "1px solid " + V.outv,
                          borderRadius: V.rs,
                          background: V.surf,
                          overflow: "hidden",
                        }}
                      >
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          data-testid={`build-studio-accordion-toggle-${section.id}`}
                          onClick={() => toggleSection(section.id)}
                          style={{
                            minHeight: "44px",
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "8px",
                            padding: "8px 10px",
                            border: "none",
                            background: V.surf2,
                            color: V.ink,
                            cursor: "pointer",
                            textAlign: "left",
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-small, 12px)",
                              lineHeight: "1.2",
                              family: t.font,
                            }),
                          }}
                        >
                          <span>{section.label}</span>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            {showActiveBadge ? (
                              <span
                                data-testid={`build-studio-accordion-badge-${section.id}`}
                                style={{
                                  padding: "2px 6px",
                                  borderRadius: V.rs,
                                  background: V.priC,
                                  color: V.onpriC,
                                  ...createTypographyStyle({
                                    weight: "700",
                                    size: "var(--ktheme-font-size-micro, 10px)",
                                    lineHeight: "1.2",
                                    family: t.font,
                                  }),
                                }}
                              >
                                {sectionMeta.activeCount} active
                              </span>
                            ) : null}
                            <span aria-hidden="true">
                              {isExpanded ? "▾" : "▸"}
                            </span>
                          </span>
                        </button>
                        {isExpanded ? (
                          <div
                            data-testid={`build-studio-accordion-body-${section.id}`}
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "6px",
                              padding: "8px 10px",
                            }}
                          >
                            {sectionMeta.fields.map((field) => (
                              <div
                                key={field.key}
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  padding: "6px 8px",
                                  border: "1px solid " + V.outv,
                                  borderRadius: V.rs,
                                  background: V.bg,
                                }}
                              >
                                <span
                                  style={{
                                    ...createTypographyStyle({
                                      weight: "500",
                                      size: "var(--ktheme-font-size-small, 12px)",
                                      lineHeight: "1.2",
                                      family: t.font,
                                    }),
                                    color: V.ink2,
                                  }}
                                >
                                  {field.label}
                                </span>
                                <span
                                  style={{
                                    ...createTypographyStyle({
                                      weight: "600",
                                      size: "var(--ktheme-font-size-small, 12px)",
                                      lineHeight: "1.2",
                                      family: t.font,
                                    }),
                                    color: V.ink,
                                  }}
                                >
                                  {field.value}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                : studio.fields.map((field) => (
                    <div
                      key={field.key}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 10px",
                        border: "1px solid " + V.outv,
                        borderRadius: V.rs,
                        background: V.surf2,
                      }}
                    >
                      <span
                        style={{
                          ...createTypographyStyle({
                            weight: "500",
                            size: "var(--ktheme-font-size-small, 12px)",
                            lineHeight: "1.2",
                            family: t.font,
                          }),
                          color: V.ink2,
                        }}
                      >
                        {field.label}
                      </span>
                      <span
                        style={{
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-small, 12px)",
                            lineHeight: "1.2",
                            family: t.font,
                          }),
                          color: V.ink,
                        }}
                      >
                        {field.value}
                      </span>
                    </div>
                  ))}
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: "12px",
                border: "1px solid " + V.outv,
                borderRadius: V.rp,
                background: V.surf2,
                minHeight: "140px",
              }}
            >
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  letterSpacing: ".14em",
                  textTransform: "uppercase",
                  color: V.pri,
                }}
              >
                Live Preview Canvas
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.45",
                    family: t.font,
                  }),
                  color: V.ink2,
                }}
              >
                Active workspace: {studio.label} ({activeTab}). Backdrop
                dismissal is disabled to prevent accidental loss of authoring
                state.
              </div>
              <button
                type="button"
                onClick={() => setDirty(true)}
                style={{
                  alignSelf: "flex-start",
                  minHeight: "44px",
                  padding: "0 12px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.surf,
                  color: V.ink,
                  cursor: "pointer",
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 11px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              >
                STAGE EDIT
              </button>
            </div>
          </div>
        </TabPanel>
      </TabGroup>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: "8px",
          padding: "12px 16px",
          borderTop: "1px solid " + V.outv,
          background: V.surf2,
        }}
      >
        <button
          type="button"
          onClick={handleClose}
          style={{
            minHeight: "44px",
            padding: "0 14px",
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            background: V.surf,
            color: V.ink,
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1",
              family: t.font,
            }),
          }}
        >
          DISCARD
        </button>
        <button
          type="button"
          data-primary="true"
          onClick={() => {
            setDirty(false);
            if (onSave) onSave(studio.id);
          }}
          style={{
            minHeight: "44px",
            padding: "0 16px",
            border: "1px solid " + V.pri,
            borderRadius: V.rs,
            background: V.pri,
            color: V.onpri,
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1",
              family: t.font,
            }),
          }}
        >
          APPLY CHANGES
        </button>
      </div>
    </section>
  );

  if (inline) return isOpen ? content : null;

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={formFactor !== "desktop"}
      closeOnEscape={true}
      onClose={handleClose}
      ariaLabelledby="creative-studio-title"
    >
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 980,
          background:
            formFactor === "desktop" ? "transparent" : V.scrim || V.bg,
          display: "flex",
          alignItems: isPhone ? "flex-end" : "center",
          justifyContent: "center",
          padding: isPhone ? 0 : "16px",
        }}
      >
        {content}
      </div>
    </AccessibleDialogPortal>
  );
}
