import { useState } from "react";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import AccordionSection from "./AccordionSection.jsx";
import Icon from "./Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { isEepSectionDefaultExpanded } from "../theme/declutterContracts.js";

export const EEP_TAB_GROUPS = {
  Sky: [
    {
      id: "sun_moon_geometry",
      title: "Sun & Moon Geometry",
      icon: "sun",
      collapsible: true,
      controls: [
        {
          key: "sunAzimuth",
          label: "Sun Azimuth",
          min: 0,
          max: 360,
          step: 1,
          defaultValue: 135,
          unit: "°",
        },
        {
          key: "sunElevation",
          label: "Sun Elevation",
          min: -45,
          max: 88,
          step: 1,
          defaultValue: 32,
          unit: "°",
        },
        {
          key: "moonBrightness",
          label: "Moon Brightness",
          min: 0,
          max: 2,
          step: 0.05,
          defaultValue: 0.5,
          unit: "",
        },
        {
          key: "starBrightness",
          label: "Star Brightness",
          min: 0,
          max: 500,
          step: 5,
          defaultValue: 120,
          unit: "",
        },
      ],
    },
    {
      id: "sunlight_horizon",
      title: "Sunlight & Horizon Colors",
      icon: "sparkles",
      collapsible: true,
      controls: [
        {
          key: "sunlightR",
          label: "Sunlight Red",
          min: 0,
          max: 1.5,
          step: 0.05,
          defaultValue: 1.0,
          unit: "",
        },
        {
          key: "sunlightG",
          label: "Sunlight Green",
          min: 0,
          max: 1.5,
          step: 0.05,
          defaultValue: 0.92,
          unit: "",
        },
        {
          key: "sunlightB",
          label: "Sunlight Blue",
          min: 0,
          max: 1.5,
          step: 0.05,
          defaultValue: 0.84,
          unit: "",
        },
        {
          key: "ambientLevel",
          label: "Ambient Light",
          min: 0,
          max: 1,
          step: 0.05,
          defaultValue: 0.35,
          unit: "",
        },
        {
          key: "blueHorizonR",
          label: "Horizon Red",
          min: 0,
          max: 1.2,
          step: 0.05,
          defaultValue: 0.45,
          unit: "",
        },
        {
          key: "blueHorizonG",
          label: "Horizon Green",
          min: 0,
          max: 1.2,
          step: 0.05,
          defaultValue: 0.62,
          unit: "",
        },
        {
          key: "blueHorizonB",
          label: "Horizon Blue",
          min: 0,
          max: 1.2,
          step: 0.05,
          defaultValue: 0.88,
          unit: "",
        },
      ],
    },
    {
      id: "atmosphere_clouds_ibl",
      title: "Atmosphere, Clouds & IBL",
      icon: "cloud",
      collapsible: true,
      controls: [
        {
          key: "hazeHorizon",
          label: "Haze Horizon",
          min: 0,
          max: 2,
          step: 0.05,
          defaultValue: 0.42,
          unit: "",
        },
        {
          key: "hazeDensity",
          label: "Haze Density",
          min: 0,
          max: 3,
          step: 0.05,
          defaultValue: 0.7,
          unit: "",
        },
        {
          key: "cloudShadow",
          label: "Cloud Coverage",
          min: 0,
          max: 1,
          step: 0.05,
          defaultValue: 0.34,
          unit: "",
        },
        {
          key: "cloudScale",
          label: "Cloud Scale",
          min: 0.1,
          max: 3,
          step: 0.05,
          defaultValue: 0.42,
          unit: "",
        },
        {
          key: "gamma",
          label: "Sky Gamma",
          min: 0.4,
          max: 3,
          step: 0.05,
          defaultValue: 1.0,
          unit: "",
        },
        {
          key: "probeAmbiance",
          label: "Probe Ambiance",
          min: 0,
          max: 2,
          step: 0.05,
          defaultValue: 1.0,
          unit: "",
        },
      ],
    },
  ],
  Water: [
    {
      id: "water_absorption_fog",
      title: "Water Absorption & Fog",
      icon: "droplets",
      collapsible: true,
      controls: [
        {
          key: "fogR",
          label: "Water Fog Red",
          min: 0,
          max: 1,
          step: 0.05,
          defaultValue: 0.12,
          unit: "",
        },
        {
          key: "fogG",
          label: "Water Fog Green",
          min: 0,
          max: 1,
          step: 0.05,
          defaultValue: 0.34,
          unit: "",
        },
        {
          key: "fogB",
          label: "Water Fog Blue",
          min: 0,
          max: 1,
          step: 0.05,
          defaultValue: 0.42,
          unit: "",
        },
        {
          key: "waterFogDensity",
          label: "Fog Density",
          min: 0,
          max: 10,
          step: 0.1,
          defaultValue: 2.0,
          unit: "",
        },
        {
          key: "underwaterFogMod",
          label: "Underwater Fog Mod",
          min: 0.05,
          max: 2,
          step: 0.05,
          defaultValue: 0.25,
          unit: "",
        },
      ],
    },
    {
      id: "surface_reflections",
      title: "Surface Reflections & Waves",
      icon: "compass",
      collapsible: true,
      controls: [
        {
          key: "fresnelScale",
          label: "Fresnel Scale",
          min: 0,
          max: 1,
          step: 0.05,
          defaultValue: 0.4,
          unit: "",
        },
        {
          key: "fresnelOffset",
          label: "Fresnel Offset",
          min: 0,
          max: 1,
          step: 0.05,
          defaultValue: 0.5,
          unit: "",
        },
        {
          key: "blurMultiplier",
          label: "Blur Multiplier",
          min: 0,
          max: 0.25,
          step: 0.01,
          defaultValue: 0.04,
          unit: "",
        },
        {
          key: "waveSpeed",
          label: "Wave Speed",
          min: -3,
          max: 3,
          step: 0.1,
          defaultValue: 0.6,
          unit: "",
        },
      ],
    },
  ],
  "Day Cycle": [
    {
      id: "day_cycle_scrubber",
      title: "Day Cycle Mode & Scrubber",
      icon: "clock",
      collapsible: false,
      controls: [
        {
          key: "timeOfDayFraction",
          label: "Time of Day Scrub",
          min: 0,
          max: 1,
          step: 0.01,
          defaultValue: 0.5,
          unit: "",
        },
        {
          key: "dayLengthHours",
          label: "Day Length",
          min: 1,
          max: 24,
          step: 1,
          defaultValue: 4,
          unit: "h",
        },
      ],
    },
  ],
};

function buildInitialEepValues() {
  const values = {};
  for (const groups of Object.values(EEP_TAB_GROUPS)) {
    for (const group of groups) {
      for (const control of group.controls) {
        values[control.key] = control.defaultValue;
      }
    }
  }
  return values;
}

function buildInitialEepExpanded() {
  const expanded = {};
  for (const groups of Object.values(EEP_TAB_GROUPS)) {
    for (const group of groups) {
      expanded[group.id] = isEepSectionDefaultExpanded(group.id);
    }
  }
  return expanded;
}

const EEP_BASELINE_VALUES = buildInitialEepValues();

function formatEepValue(control, value) {
  if (control.unit === "°" || control.unit === "h" || control.step >= 1) {
    return `${Math.round(value)}${control.unit}`;
  }
  return `${Number(value).toFixed(2)}${control.unit}`;
}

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
    tabGroups: EEP_TAB_GROUPS,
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
  const [eepExpanded, setEepExpanded] = useState(buildInitialEepExpanded);
  const [eepValues, setEepValues] = useState(buildInitialEepValues);
  const [eepDayCycleMode, setEepDayCycleMode] = useState("fixed");
  const [eepOverflowOpen, setEepOverflowOpen] = useState(false);
  const [eepStatus, setEepStatus] = useState("");

  const studio =
    CREATIVE_STUDIOS.find((s) => s.id === studioId) || CREATIVE_STUDIOS[0];
  const activeTab = studio.tabs[activeTabIndex] || studio.tabs[0];
  const isEepStudio = studio.id === "eep-editor-dialog";
  const activeEepGroups = isEepStudio ? EEP_TAB_GROUPS[activeTab] || [] : [];

  const toggleEepGroup = (groupId) => {
    setEepExpanded((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleEepSliderChange = (key, nextVal) => {
    setEepValues((prev) => ({ ...prev, [key]: nextVal }));
    setDirty(true);
    setEepStatus("");
  };

  const hasGroupOverride = (group) =>
    group.controls.some(
      (ctrl) =>
        Math.abs((eepValues[ctrl.key] ?? ctrl.defaultValue) - EEP_BASELINE_VALUES[ctrl.key]) >
        0.001
    );

  const handleEepRevert = () => {
    setEepValues(buildInitialEepValues());
    setEepDayCycleMode("fixed");
    setDirty(false);
    setEepOverflowOpen(false);
    setEepStatus("Reverted to region/parcel baseline.");
  };

  const renderEepSlider = (control) => {
    const val = eepValues[control.key] ?? control.defaultValue;
    return (
      <label
        key={control.key}
        data-testid={`eep-slider-row-${control.key}`}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "4px",
          padding: "6px 8px",
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf2,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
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
            {control.label}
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
            {formatEepValue(control, val)}
          </span>
        </div>
        <input
          type="range"
          aria-label={control.label}
          data-testid={`eep-slider-${control.key}`}
          min={control.min}
          max={control.max}
          step={control.step}
          value={val}
          onChange={(e) =>
            handleEepSliderChange(control.key, Number(e.target.value))
          }
          style={{
            width: "100%",
            minHeight: "28px",
            accentColor: V.pri,
            cursor: "pointer",
          }}
        />
      </label>
    );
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

      <div
        role="tablist"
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
        {CREATIVE_STUDIOS.map((item) => {
          const active = item.id === studio.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStudioId(item.id);
                setActiveTabIndex(0);
                setEepOverflowOpen(false);
              }}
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
            </button>
          );
        })}
      </div>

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
          {isEepStudio ? (
            <div
              data-testid="eep-inspector-groups"
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              {activeEepGroups.map((group) =>
                group.collapsible ? (
                  <AccordionSection
                    key={group.id}
                    id={group.id}
                    title={group.title}
                    icon={group.icon}
                    expanded={Boolean(eepExpanded[group.id])}
                    onToggle={() => toggleEepGroup(group.id)}
                    count={group.controls.length}
                    hasActiveOverride={hasGroupOverride(group)}
                    testIdPrefix="eep-section"
                    V={V}
                    t={t}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      {group.controls.map(renderEepSlider)}
                    </div>
                  </AccordionSection>
                ) : (
                  <div
                    key={group.id}
                    data-testid={`eep-section-${group.id}`}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-small, 12px)",
                          lineHeight: "1.2",
                          family: t.font,
                        }),
                        color: V.ink,
                      }}
                    >
                      <Icon
                        name={group.icon}
                        size={16}
                        style={{ color: V.pri }}
                      />
                      <span>{group.title}</span>
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {[
                        { id: "fixed", label: "Fixed Sky + Water" },
                        { id: "cycle", label: "4-Phase Day Cycle" },
                      ].map((mode) => {
                        const selected = eepDayCycleMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              setEepDayCycleMode(mode.id);
                              setDirty(true);
                            }}
                            style={{
                              minHeight: "44px",
                              padding: "0 10px",
                              border:
                                "1px solid " + (selected ? V.pri : V.outv),
                              borderRadius: V.rs,
                              background: selected ? V.priC : V.surf2,
                              color: selected ? V.onpriC : V.ink,
                              cursor: "pointer",
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-micro, 11px)",
                                lineHeight: "1",
                                family: t.font,
                              }),
                            }}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      {group.controls.map(renderEepSlider)}
                    </div>
                  </div>
                )
              )}
            </div>
          ) : (
            studio.fields.map((field) => (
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
            ))
          )}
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
            Active workspace: {studio.label} ({activeTab}). Backdrop dismissal
            is disabled to prevent accidental loss of authoring state.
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

      {isEepStudio ? (
        <div
          data-testid="eep-compact-footer"
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
            padding: "10px 16px",
            borderTop: "1px solid " + V.outv,
            background: V.surf2,
          }}
        >
          {eepStatus ? (
            <span
              role="status"
              data-testid="eep-footer-status"
              style={{
                ...createTypographyStyle({
                  weight: "500",
                  size: "var(--ktheme-font-size-micro, 11px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.pri,
                marginRight: "auto",
              }}
            >
              {eepStatus}
            </span>
          ) : null}
          <button
            type="button"
            data-primary="true"
            data-testid="eep-footer-apply"
            onClick={() => {
              setDirty(false);
              setEepOverflowOpen(false);
              setEepStatus("Applied EEP environment.");
              if (onSave) onSave(studio.id);
            }}
            style={{
              flex: 1,
              minHeight: "44px",
              padding: "0 14px",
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
            APPLY
          </button>
          <button
            type="button"
            data-testid="eep-footer-save"
            onClick={() => {
              setDirty(false);
              setEepOverflowOpen(false);
              setEepStatus("Saved Settings asset to Inventory.");
              if (onSave) onSave(studio.id);
            }}
            style={{
              flex: 1,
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
            SAVE
          </button>
          <div style={{ position: "relative" }}>
            <button
              type="button"
              data-testid="eep-footer-overflow-toggle"
              aria-label="More EEP actions"
              aria-haspopup="menu"
              aria-expanded={eepOverflowOpen}
              onClick={() => setEepOverflowOpen((prev) => !prev)}
              style={{
                minWidth: "44px",
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.surf,
                color: V.ink,
                cursor: "pointer",
              }}
            >
              <Icon name="more-vertical" size={16} />
            </button>
            {eepOverflowOpen ? (
              <div
                role="menu"
                aria-label="EEP secondary actions"
                data-testid="eep-footer-overflow-menu"
                style={{
                  position: "absolute",
                  right: 0,
                  bottom: "50px",
                  minWidth: "200px",
                  display: "flex",
                  flexDirection: "column",
                  padding: "4px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.surf,
                  zIndex: 20,
                  boxShadow: "0 6px 18px rgba(0, 0, 0, 0.28)",
                }}
              >
                {[
                  {
                    id: "apply-parcel",
                    label: "Apply to Parcel",
                    icon: "map-pin",
                    onClick: () => {
                      setDirty(false);
                      setEepOverflowOpen(false);
                      setEepStatus("Applied EEP to parcel.");
                      if (onSave) onSave(studio.id);
                    },
                  },
                  {
                    id: "apply-region",
                    label: "Apply to Region",
                    icon: "globe",
                    onClick: () => {
                      setDirty(false);
                      setEepOverflowOpen(false);
                      setEepStatus("Applied EEP to region.");
                      if (onSave) onSave(studio.id);
                    },
                  },
                  {
                    id: "load",
                    label: "Load from Inventory",
                    icon: "folder-open",
                    onClick: () => {
                      setEepOverflowOpen(false);
                      setEepStatus("Opened Inventory Settings picker.");
                    },
                  },
                  {
                    id: "revert",
                    label: "Revert",
                    icon: "rotate-ccw",
                    onClick: handleEepRevert,
                  },
                ].map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    role="menuitem"
                    data-testid={`eep-overflow-${action.id}`}
                    onClick={action.onClick}
                    style={{
                      minHeight: "44px",
                      padding: "0 10px",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      border: "none",
                      borderRadius: V.rs,
                      background: "transparent",
                      color: V.ink,
                      cursor: "pointer",
                      textAlign: "left",
                      ...createTypographyStyle({
                        weight: "500",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1.2",
                        family: t.font,
                      }),
                    }}
                  >
                    <Icon name={action.icon} size={15} />
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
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
      )}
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
