import { useState } from "react";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import { TabGroup, TabList, Tab, TabPanel } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export const CREATIVE_STUDIOS = [
  {
    id: "build-studio-sheet",
    label: "Build Studio",
    androidSource: "BuildStudioSheet.kt",
    icon: "hammer",
    tabs: ["Object", "Texture", "Features"],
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

  const activeIndex = Math.max(
    0,
    CREATIVE_STUDIOS.findIndex((s) => s.id === studioId)
  );
  const studio = CREATIVE_STUDIOS[activeIndex];
  const activeTab = studio.tabs[activeTabIndex] || studio.tabs[0];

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
            onClick={onClose}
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
              {studio.fields.map((field) => (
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
          onClick={() => {
            setDirty(false);
            if (onClose) onClose();
          }}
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
      onClose={onClose}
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
