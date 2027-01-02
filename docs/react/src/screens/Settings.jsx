import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import Icon from "../components/Icon.jsx";
import Heading from "../components/Heading.jsx";
import KInteractive from "../components/KInteractive.jsx";
import ThemeStudio from "../components/ThemeStudio.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import TogglePillGroup from "../components/TogglePillGroup.jsx";
import FormField from "../components/FormField.jsx";
import FormInput from "../components/FormInput.jsx";
import FormSelect from "../components/FormSelect.jsx";
import FormSwitch from "../components/FormSwitch.jsx";
import AccessibleDialogPortal from "../components/AccessibleDialogPortal.jsx";
import { isSettingsPanelExpanded } from "../theme/declutterContracts.js";
import { DEFAULT_PREFS, DEFAULT_TOGGLES } from "../hooks/useAppState.js";
import {
  BACKUP_CATEGORIES,
  applyBackupV2ToState,
  computeResetState,
  exportSettingsBackupV2,
  validateAndDecodeBackupV2,
} from "../utils/settingsBackupV2.js";

const SETTINGS_PANELS = [
  {
    id: "appearance",
    category: "THEMES",
    title: "APPEARANCE & THEMES",
    keywords: "appearance themes theme studio palette colors skin",
  },
  {
    id: "graphics",
    category: "GRAPHICS",
    title: "RENDER QUALITY & DRAW DISTANCE",
    keywords:
      "graphics draw distance quality preset framerate fps complexity shadows battery telemetry pause live",
  },
  {
    id: "audio",
    category: "AUDIO & VOICE",
    title: "VOLUME & SPATIAL AUDIO",
    keywords: "audio voice volume spatial vivox media autoplay parcel music",
  },
  {
    id: "network",
    category: "NETWORK",
    title: "BANDWIDTH & CONNECTION LIMITS",
    keywords: "network bandwidth disk cache capacity storage",
  },
  {
    id: "general",
    category: "GENERAL",
    title: "CONTENT RATINGS & PRIVACY",
    keywords: "general maturity rating privacy rlv restrainedlove",
  },
  {
    id: "developer",
    category: "GENERAL",
    title: "DEVELOPER MODE",
    keywords: "developer mode diagnostics beacons grid console debug",
  },
  {
    id: "ui_density",
    category: "UI & DENSITY",
    title: "LAYOUT PACK & THEME DENSITY",
    keywords: "ui density compact large type high contrast accessibility",
  },
  {
    id: "backup_restore",
    category: "BACKUP & RESTORE",
    title: "BACKUP, RESTORE & RESET",
    keywords:
      "backup restore reset export import json v2 undo rollback schema defaults",
  },
];

export const SETTINGS_PANEL_DEFAULTS = Object.fromEntries(
  SETTINGS_PANELS.map((panel) => [
    panel.id,
    isSettingsPanelExpanded({ panelId: panel.id }),
  ])
);

function SettingsAccordionPanel({
  id,
  title,
  subtitle,
  expanded,
  onToggle,
  V,
  t,
  LK,
  children,
}) {
  const headingId = `settings-panel-heading-${id}`;
  const bodyId = `settings-panel-body-${id}`;
  return (
    <SurfacePanel
      as="section"
      aria-labelledby={headingId}
      data-testid={`settings-panel-${id}`}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: expanded ? LK?.gap || "var(--ktheme-gap, 8px)" : 0,
      }}
    >
      <KInteractive
        as="button"
        type="button"
        aria-expanded={expanded}
        aria-controls={bodyId}
        data-testid={`settings-panel-toggle-${id}`}
        onClick={onToggle}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          width: "100%",
          minHeight: "48px",
          padding: 0,
          background: "transparent",
          border: "none",
          borderBottom: expanded ? "1px solid " + V.outv : "none",
          cursor: "pointer",
          textAlign: "left",
          color: V.ink,
        }}
      >
        <span style={{ flex: 1, minWidth: 0 }}>
          <Heading
            id={headingId}
            level={2}
            style={{
              margin: 0,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.2",
                family: t.dfont,
              }),
              color: V.ink2,
              letterSpacing: ".08em",
            }}
          >
            {title}
          </Heading>
          {subtitle ? (
            <span
              style={{
                display: "block",
                marginTop: "3px",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.3",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              {subtitle}
            </span>
          ) : null}
        </span>
        <Icon
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          style={{ color: V.ink2, flexShrink: 0 }}
        />
      </KInteractive>
      {expanded ? (
        <div
          id={bodyId}
          data-testid={`settings-panel-body-${id}`}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          {children}
        </div>
      ) : null}
    </SurfacePanel>
  );
}

export default function Settings() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const {
    V,
    t,
    LK = {},
    ink,
    bleed,
    pad = "var(--ktheme-pad, 12px)",
  } = useTheme();

  const { prefs, toggles, dense, customGrids = [] } = state;
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [manualOverrides, setManualOverrides] = useState({});
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [exportedJson, setExportedJson] = useState("");
  const [importJsonInput, setImportJsonInput] = useState("");
  const [importPreview, setImportPreview] = useState(null);
  const [importSelectedCategories, setImportSelectedCategories] = useState(() =>
    BACKUP_CATEGORIES.map((c) => c.id)
  );
  const [resetSelectedCategories, setResetSelectedCategories] = useState(() =>
    BACKUP_CATEGORIES.map((c) => c.id)
  );
  const [pendingResetCategories, setPendingResetCategories] = useState(null);
  const [lastResetSnapshot, setLastResetSnapshot] = useState(null);
  const [backupBanner, setBackupBanner] = useState(null);

  const selectedCategory = activeCategory === "ALL" ? null : activeCategory;

  const panelExpanded = (panelId) =>
    isSettingsPanelExpanded({
      panelId,
      selectedCategory,
      searchQuery,
      manualOverrides,
    });

  const togglePanel = (panelId) => {
    const currentlyExpanded = panelExpanded(panelId);
    setManualOverrides((prev) => ({
      ...prev,
      [panelId]: !currentlyExpanded,
    }));
  };

  const selectCategory = (cat) => {
    setActiveCategory(cat);
    setManualOverrides({});
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visiblePanels = SETTINGS_PANELS.filter((panel) => {
    if (selectedCategory && panel.category !== selectedCategory) return false;
    if (!normalizedQuery) return true;
    const haystack =
      `${panel.title} ${panel.category} ${panel.keywords}`.toLowerCase();
    return normalizedQuery
      .split(/\s+/)
      .every((token) => haystack.includes(token));
  });
  const isPanelVisible = (panelId) =>
    visiblePanels.some((p) => p.id === panelId);

  const handleSavePreferences = () => {
    const ok = actions.savePreferences();
    setSaveError(ok === false);
  };

  const selectStyle = {
    minHeight: "44px",
    padding: `0 ${pad}`,
    borderRadius: V.rs,
    background: V.surf2,
    color: V.ink,
    border: "1px solid " + V.outv,
    ...createTypographyStyle({
      weight: "600",
      size: "var(--ktheme-font-size-small, 12px)",
      lineHeight: "1",
      family: t.font,
    }),
    cursor: "pointer",
  };

  const categories = [
    "ALL",
    "THEMES",
    "GRAPHICS",
    "AUDIO & VOICE",
    "NETWORK",
    "GENERAL",
    "UI & DENSITY",
    "BACKUP & RESTORE",
  ];

  const handleExportV2 = () => {
    const envelope = exportSettingsBackupV2({
      prefs,
      toggles,
      dense,
      customGrids,
    });
    const serialized = JSON.stringify(envelope, null, 2);
    setExportedJson(serialized);
    setBackupBanner({
      isError: false,
      text: "Exported canonical Settings Backup v2 JSON (credentials & RLVa excluded).",
      canUndo: false,
    });
  };

  const handleCopyExportedJson = async () => {
    if (!exportedJson) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(exportedJson);
      }
      setBackupBanner({
        isError: false,
        text: "Copied Settings Backup v2 JSON to clipboard.",
        canUndo: false,
      });
    } catch {
      setBackupBanner({
        isError: true,
        text: "Clipboard access unavailable — copy the JSON from the preview.",
        canUndo: false,
      });
    }
  };

  const handleValidateImport = () => {
    const result = validateAndDecodeBackupV2(importJsonInput);
    if (!result.ok) {
      setImportPreview(null);
      setBackupBanner({
        isError: true,
        text: `Import rejected: ${result.error}`,
        canUndo: false,
      });
      return;
    }
    setImportPreview(result);
    setImportSelectedCategories(
      result.summary.availableCategories.length > 0
        ? result.summary.availableCategories
        : BACKUP_CATEGORIES.map((c) => c.id)
    );
    setBackupBanner({
      isError: false,
      text: `Validated v${result.summary.schemaVersion} backup from ${result.summary.sourcePlatform} (${result.summary.totalEntries} entries).`,
      canUndo: false,
    });
  };

  const toggleImportCategory = (categoryId) => {
    setImportSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleApplyRestore = () => {
    if (!importPreview || importSelectedCategories.length === 0) return;
    const nextState = applyBackupV2ToState({
      envelope: importPreview.envelope,
      selectedCategories: importSelectedCategories,
      currentPrefs: prefs,
      currentToggles: toggles,
      currentDense: dense,
      currentCustomGrids: customGrids,
    });
    actions.applySettingsSnapshot(
      nextState,
      `Restored ${importSelectedCategories.length} settings category(ies) from v2 backup`
    );
    setImportPreview(null);
    setImportJsonInput("");
    setBackupBanner({
      isError: false,
      text: `Restored ${importSelectedCategories.length} category(ies) from Settings Backup v2.`,
      canUndo: false,
    });
  };

  const toggleResetCategory = (categoryId) => {
    setResetSelectedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleConfirmReset = () => {
    if (!pendingResetCategories || pendingResetCategories.length === 0) return;
    const rollbackSnapshot = {
      prefs: { ...prefs },
      toggles: { ...toggles },
      dense,
      customGrids: Array.isArray(customGrids) ? [...customGrids] : [],
    };
    const nextState = computeResetState({
      selectedCategories: pendingResetCategories,
      currentPrefs: prefs,
      currentToggles: toggles,
      currentDense: dense,
      currentCustomGrids: customGrids,
      defaultPrefs: DEFAULT_PREFS,
      defaultToggles: DEFAULT_TOGGLES,
    });
    setLastResetSnapshot(rollbackSnapshot);
    actions.applySettingsSnapshot(
      nextState,
      `Reset ${pendingResetCategories.length} settings category(ies) to defaults`
    );
    setBackupBanner({
      isError: false,
      text: `Reset ${pendingResetCategories.length} settings category(ies) to defaults. Security controls remain untouched.`,
      canUndo: true,
    });
    setPendingResetCategories(null);
  };

  const handleUndoReset = () => {
    if (!lastResetSnapshot) return;
    actions.applySettingsSnapshot(
      lastResetSnapshot,
      "Restored settings from undo snapshot"
    );
    setLastResetSnapshot(null);
    setBackupBanner({
      isError: false,
      text: "Restored settings from pre-reset undo snapshot.",
      canUndo: false,
    });
  };

  return (
    <ScreenContainer>
      {/* Header Banner (non-collapsible overview) */}
      <SurfacePanel
        accent={V.pri}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: V.rs,
              background: V.surf2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: V.pri,
              border: "1px solid " + V.outv,
              flexShrink: 0,
            }}
          >
            <Icon name="settings" size={22} />
          </div>
          <div>
            <div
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
              Viewer Preferences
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
                marginTop: "2px",
              }}
            >
              Configure rendering quality, audio mixing, network limits, and
              privacy controls
            </div>
          </div>
        </div>

        <ActionButton
          primary
          onClick={handleSavePreferences}
          aria-label="Save preferences"
        >
          <Icon name="save" size={13} />
          <span>SAVE CHANGES</span>
        </ActionButton>
      </SurfacePanel>

      {saveError && (
        <div
          role="alert"
          style={{
            padding: `${pad} ${pad}`,
            borderRadius: bleed ? 0 : V.rs,
            background: V.surf2,
            border: "1px solid " + (V.err || "var(--ktheme-err)"),
            color: V.err || "var(--ktheme-err)",
            ...createTypographyStyle({
              weight: 600,
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: 1.3,
              family: t.font,
            }),
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <Icon name="alert-triangle" size={15} />
          <span>
            Unable to save preferences to browser storage. Changes remain active
            for this session only.
          </span>
        </div>
      )}

      {/* Search + Single-row Category Pills */}
      <div
        data-testid="settings-filter-header"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          flexShrink: 0,
        }}
      >
        <FormInput
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setManualOverrides({});
          }}
          placeholder="Search settings…"
          aria-label="Search settings"
          data-testid="settings-search-input"
          style={{ width: "100%" }}
        />
        <TogglePillGroup
          data-testid="settings-category-pills"
          ariaLabel="Preference categories"
          options={categories}
          value={activeCategory}
          onChange={selectCategory}
          compact
          wrap={false}
          gap={LK?.gap || "var(--ktheme-gap, 8px)"}
          style={{
            flexShrink: 0,
            paddingBottom: "2px",
          }}
          buttonStyle={(_opt, active) => ({
            minHeight: "36px",
            padding: `0 ${pad}`,
            borderRadius: V.rs,
            background: active ? V.pri : V.surf2,
            color: active ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink2,
            border: "1px solid " + (active ? V.pri : V.outv),
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".08em",
            cursor: "pointer",
            whiteSpace: "nowrap",
          })}
        />
      </div>

      {/* APPEARANCE / THEMES (starts expanded by default) */}
      {isPanelVisible("appearance") && (
        <SettingsAccordionPanel
          id="appearance"
          title="APPEARANCE"
          subtitle={state.customTheme?.name || "Current theme"}
          expanded={panelExpanded("appearance")}
          onToggle={() => togglePanel("appearance")}
          V={V}
          t={t}
          LK={LK}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                ...createTypographyStyle({
                  weight: "500",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              {state.customTheme?.name || "Current theme"}
            </div>
            <ActionButton
              primary
              type="button"
              onClick={() => setThemeStudioOpen(true)}
              style={{ minWidth: "164px" }}
            >
              <Icon name="settings" size={18} />
              Open Theme Studio
            </ActionButton>
          </div>
        </SettingsAccordionPanel>
      )}

      {/* GRAPHICS PREFERENCES */}
      {isPanelVisible("graphics") && (
        <SettingsAccordionPanel
          id="graphics"
          title="RENDER QUALITY & DRAW DISTANCE"
          expanded={panelExpanded("graphics")}
          onToggle={() => togglePanel("graphics")}
          V={V}
          t={t}
          LK={LK}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <FormField
              id="pref-draw"
              label="Draw Distance"
              labelStyle={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                letterSpacing: "normal",
                color: V.ink,
                margin: 0,
              }}
            >
              <FormSelect
                id="pref-draw"
                value={prefs.draw}
                onChange={(e) => actions.setPref("draw", e.target.value)}
                style={selectStyle}
              >
                <option value="64 m">64 meters (Indoor / Low Lag)</option>
                <option value="96 m">96 meters (Standard Mainland)</option>
                <option value="128 m">128 meters (High Vista)</option>
                <option value="256 m">256 meters (Ultra Scenic)</option>
                <option value="512 m">512 meters (Full Sim)</option>
              </FormSelect>
            </FormField>

            <FormField
              id="pref-quality"
              label="Quality Preset"
              labelStyle={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                letterSpacing: "normal",
                color: V.ink,
                margin: 0,
              }}
            >
              <FormSelect
                id="pref-quality"
                value={prefs.quality}
                onChange={(e) => actions.setPref("quality", e.target.value)}
                style={selectStyle}
              >
                <option value="Low">Low (Maximum Performance)</option>
                <option value="Balanced">Balanced (Recommended)</option>
                <option value="High">High (Fitted Mesh & ALM)</option>
                <option value="Ultra">Ultra (Shadows & Full Shaders)</option>
              </FormSelect>
            </FormField>

            <FormField
              id="pref-fps"
              label="Target Framerate"
              labelStyle={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                letterSpacing: "normal",
                color: V.ink,
                margin: 0,
              }}
            >
              <FormSelect
                id="pref-fps"
                value={prefs.fps}
                onChange={(e) => actions.setPref("fps", e.target.value)}
                style={selectStyle}
              >
                <option value="30 fps">30 FPS (Power Saver)</option>
                <option value="60 fps">60 FPS (Smooth)</option>
                <option value="120 fps">120 FPS (High Refresh)</option>
                <option value="Uncapped">Uncapped (Benchmark)</option>
              </FormSelect>
            </FormField>

            <FormField
              id="pref-complexity"
              label="Max Avatar Complexity (ARC)"
              labelStyle={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                letterSpacing: "normal",
                color: V.ink,
                margin: 0,
              }}
            >
              <FormSelect
                id="pref-complexity"
                value={prefs.complexity}
                onChange={(e) => actions.setPref("complexity", e.target.value)}
                style={selectStyle}
              >
                <option value="35 000">35,000 ARC (Jellydoll Crowds)</option>
                <option value="80 000">80,000 ARC (Standard)</option>
                <option value="150 000">150,000 ARC (High)</option>
                <option value="No Limit">No Limit (Render All)</option>
              </FormSelect>
            </FormField>
          </div>

          <div
            style={{
              display: "flex",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              borderTop: "1px solid " + V.outv,
              paddingTop: "10px",
              flexWrap: "wrap",
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "center",
                minHeight: "44px",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "500",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink,
              }}
            >
              <FormSwitch
                checked={toggles.shadows}
                onChange={() => actions.toggleSetting("shadows")}
                aria-label="Real-Time Atmospheric Shadows"
              />
              <span>Real-Time Atmospheric Shadows</span>
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                minHeight: "44px",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "500",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink,
              }}
            >
              <FormSwitch
                checked={toggles.battery}
                onChange={() => actions.toggleSetting("battery")}
                aria-label="Battery & Thermal Throttle Protection"
              />
              <span>Battery &amp; Thermal Throttle Protection</span>
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                minHeight: "44px",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "500",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink,
              }}
            >
              <FormSwitch
                checked={Boolean(
                  state.telemetryPaused ?? toggles.telemetryPaused
                )}
                onChange={() =>
                  actions.toggleTelemetryPaused
                    ? actions.toggleTelemetryPaused()
                    : actions.toggleSetting("telemetryPaused")
                }
                aria-label="Pause live telemetry"
              />
              <span>Pause live telemetry</span>
            </label>
          </div>
        </SettingsAccordionPanel>
      )}

      {/* AUDIO & VOICE PREFERENCES */}
      {isPanelVisible("audio") && (
        <SettingsAccordionPanel
          id="audio"
          title="VOLUME & SPATIAL AUDIO"
          expanded={panelExpanded("audio")}
          onToggle={() => togglePanel("audio")}
          V={V}
          t={t}
          LK={LK}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <FormField
              id="pref-volume"
              label="Master Volume"
              labelStyle={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                letterSpacing: "normal",
                color: V.ink,
                margin: 0,
              }}
            >
              <FormSelect
                id="pref-volume"
                value={prefs.volume}
                onChange={(e) => actions.setPref("volume", e.target.value)}
                style={selectStyle}
              >
                <option value="Muted">Muted</option>
                <option value="25%">25%</option>
                <option value="50%">50%</option>
                <option value="70%">70% (Default)</option>
                <option value="100%">100% (Maximum)</option>
              </FormSelect>
            </FormField>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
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
                Voice Chat System
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "44px",
                }}
              >
                <FormSwitch
                  id="pref-voice"
                  checked={toggles.voice}
                  onChange={() => actions.toggleSetting("voice")}
                  aria-label="Spatial Voice Chat"
                />
                <label
                  htmlFor="pref-voice"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    minHeight: "44px",
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink,
                    cursor: "pointer",
                  }}
                >
                  Enable Spatial 3D Voice Audio (Vivox)
                </label>
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              borderTop: "1px solid " + V.outv,
              paddingTop: "10px",
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "center",
                minHeight: "44px",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "500",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink,
              }}
            >
              <FormSwitch
                checked={toggles.mediaAuto}
                onChange={() => actions.toggleSetting("mediaAuto")}
                aria-label="Autoplay Parcel Music & Shared Media (MOAP)"
              />
              <span>Autoplay Parcel Music & Shared Media (MOAP)</span>
            </label>
          </div>
        </SettingsAccordionPanel>
      )}

      {/* NETWORK PREFERENCES */}
      {isPanelVisible("network") && (
        <SettingsAccordionPanel
          id="network"
          title="BANDWIDTH & CONNECTION LIMITS"
          expanded={panelExpanded("network")}
          onToggle={() => togglePanel("network")}
          V={V}
          t={t}
          LK={LK}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <FormField
              id="pref-bandwidth"
              label="Maximum Bandwidth"
              labelStyle={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                letterSpacing: "normal",
                color: V.ink,
                margin: 0,
              }}
            >
              <FormSelect
                id="pref-bandwidth"
                value={prefs.bandwidth}
                onChange={(e) => actions.setPref("bandwidth", e.target.value)}
                style={selectStyle}
              >
                <option value="500 kbps">500 kbps (Mobile Hotspot)</option>
                <option value="1 500 kbps">1,500 kbps (Standard Cable)</option>
                <option value="3 000 kbps">3,000 kbps (Broadband Fiber)</option>
                <option value="10 000 kbps">10,000 kbps (Uncapped LAN)</option>
              </FormSelect>
            </FormField>

            <FormField
              id="pref-cacheLimit"
              label="Disk Cache Capacity"
              labelStyle={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                letterSpacing: "normal",
                color: V.ink,
                margin: 0,
              }}
            >
              <FormSelect
                id="pref-cacheLimit"
                value={prefs.cacheLimit}
                onChange={(e) =>
                  actions.setPref("cacheLimit", Number(e.target.value))
                }
                style={selectStyle}
              >
                <option value={256}>256 MB</option>
                <option value={512}>512 MB (Default)</option>
                <option value={1024}>1,024 MB (1 GB)</option>
                <option value={2048}>2,048 MB (2 GB)</option>
              </FormSelect>
            </FormField>
          </div>

          <div
            style={{
              display: "flex",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              borderTop: "1px solid " + V.outv,
              paddingTop: "10px",
            }}
          >
            <ActionButton onClick={() => actions.setScreen("Cache")}>
              <Icon name="hard-drive" size={13} />
              <span>OPEN ADVANCED CACHE MANAGER...</span>
            </ActionButton>
          </div>
        </SettingsAccordionPanel>
      )}

      {/* GENERAL PREFERENCES */}
      {isPanelVisible("general") && (
        <SettingsAccordionPanel
          id="general"
          title="CONTENT RATINGS & PRIVACY"
          expanded={panelExpanded("general")}
          onToggle={() => togglePanel("general")}
          V={V}
          t={t}
          LK={LK}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <FormField
              id="pref-maturity"
              label="Maturity Rating Access"
              labelStyle={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                letterSpacing: "normal",
                color: V.ink,
                margin: 0,
              }}
            >
              <FormSelect
                id="pref-maturity"
                value={prefs.maturity}
                onChange={(e) => actions.setPref("maturity", e.target.value)}
                style={selectStyle}
              >
                <option value="General">General (PG only)</option>
                <option value="Moderate">General & Moderate (PG/M)</option>
                <option value="Adult">
                  General, Moderate & Adult (PG/M/A)
                </option>
              </FormSelect>
            </FormField>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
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
                RestrainedLove (RLV) Protocol
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "44px",
                }}
              >
                <FormSwitch
                  id="pref-rlv"
                  checked={toggles.rlv}
                  onChange={() => actions.toggleSetting("rlv")}
                  aria-label="RestrainedLove Viewer (RLV) API"
                />
                <label
                  htmlFor="pref-rlv"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    minHeight: "44px",
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink,
                    cursor: "pointer",
                  }}
                >
                  Enable RLV Script API Extensions
                </label>
              </div>
            </div>
          </div>
        </SettingsAccordionPanel>
      )}

      {isPanelVisible("developer") && (
        <SettingsAccordionPanel
          id="developer"
          title="DEVELOPER MODE"
          subtitle="Reveal diagnostics in World Tools, Quick Prefs beacons, and More hub"
          expanded={panelExpanded("developer")}
          onToggle={() => togglePanel("developer")}
          V={V}
          t={t}
          LK={LK}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              minHeight: "48px",
            }}
          >
            <FormSwitch
              id="pref-developer-mode"
              data-testid="settings-developer-mode-toggle"
              checked={Boolean(toggles.developerMode)}
              onChange={() => actions.toggleSetting("developerMode")}
              aria-label="Developer Mode"
            />
            <label
              htmlFor="pref-developer-mode"
              style={{
                display: "flex",
                alignItems: "center",
                minHeight: "48px",
                ...createTypographyStyle({
                  weight: "500",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.25",
                  family: t.font,
                }),
                color: V.ink,
                cursor: "pointer",
              }}
            >
              Enable Developer Mode (Diagnostics, Beacons, and Grid Console)
            </label>
          </div>
        </SettingsAccordionPanel>
      )}

      {/* UI & DENSITY PREFERENCES */}
      {isPanelVisible("ui_density") && (
        <SettingsAccordionPanel
          id="ui_density"
          title="LAYOUT PACK & THEME DENSITY"
          expanded={panelExpanded("ui_density")}
          onToggle={() => togglePanel("ui_density")}
          V={V}
          t={t}
          LK={LK}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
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
                Interface Density
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "44px",
                }}
              >
                <FormSwitch
                  id="pref-dense"
                  checked={dense}
                  onChange={(next) => actions.setDense(next)}
                  aria-label="Compact Density Mode (Tighter Margins)"
                />
                <label
                  htmlFor="pref-dense"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    minHeight: "44px",
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink,
                    cursor: "pointer",
                  }}
                >
                  Compact Density Mode (Tighter Margins)
                </label>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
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
                Large type &amp; high contrast
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "44px",
                }}
              >
                <FormInput
                  type="checkbox"
                  id="pref-largetype"
                  checked={toggles.largeType}
                  onChange={() => actions.toggleSetting("largeType")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <label
                  htmlFor="pref-largetype"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    minHeight: "44px",
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink,
                    cursor: "pointer",
                  }}
                >
                  Scales body to 18px, forces AA contrast, disables shimmer
                </label>
              </div>
            </div>
          </div>
        </SettingsAccordionPanel>
      )}

      {isPanelVisible("backup_restore") && (
        <SettingsAccordionPanel
          id="backup_restore"
          title="BACKUP, RESTORE & RESET"
          subtitle="Unified Schema v2 JSON export, selective import, and scoped/global reset with undo"
          expanded={panelExpanded("backup_restore")}
          onToggle={() => togglePanel("backup_restore")}
          V={V}
          t={t}
          LK={LK}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            {backupBanner && (
              <SurfacePanel
                data-testid="backup-status-banner"
                role={backupBanner.isError ? "alert" : "status"}
                accent={backupBanner.isError ? V.err : V.ok}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    color: backupBanner.isError ? V.err : V.ink,
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.35",
                      family: t.font,
                    }),
                  }}
                >
                  <Icon
                    name={
                      backupBanner.isError ? "alert-triangle" : "circle-check"
                    }
                    size={16}
                    style={{
                      color: backupBanner.isError ? V.err : V.ok,
                      flexShrink: 0,
                    }}
                  />
                  <span>{backupBanner.text}</span>
                </div>
                {backupBanner.canUndo && lastResetSnapshot && (
                  <div>
                    <ActionButton
                      variant="secondary"
                      data-testid="backup-undo-reset-btn"
                      onClick={handleUndoReset}
                    >
                      <Icon name="undo-2" size={14} />
                      <span>UNDO RESET</span>
                    </ActionButton>
                  </div>
                )}
              </SurfacePanel>
            )}

            <SurfacePanel
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.2",
                    family: t.font,
                  }),
                  color: V.ink,
                }}
              >
                <Icon name="download" size={15} style={{ color: V.pri }} />
                <span>EXPORT BACKUP (SCHEMA V2)</span>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  color: V.ink2,
                  ...createTypographyStyle({
                    weight: "500",
                    size: "var(--ktheme-font-size-micro, 11px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                }}
              >
                <Icon name="shield" size={14} style={{ flexShrink: 0 }} />
                <span>
                  Exports portable viewer preferences and custom grids in
                  canonical v2 JSON. Credentials, tokens, and security toggles
                  (such as RLVa) are never included.
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <ActionButton
                  variant="primary"
                  data-testid="backup-export-v2-btn"
                  onClick={handleExportV2}
                >
                  <Icon name="download" size={14} />
                  <span>EXPORT V2 JSON</span>
                </ActionButton>
                {exportedJson && (
                  <ActionButton
                    variant="secondary"
                    data-testid="backup-copy-v2-btn"
                    onClick={handleCopyExportedJson}
                  >
                    <Icon name="copy" size={14} />
                    <span>COPY JSON</span>
                  </ActionButton>
                )}
              </div>
              {exportedJson && (
                <pre
                  data-testid="backup-export-preview"
                  style={{
                    margin: 0,
                    padding: pad,
                    borderRadius: V.rs,
                    background: V.surf2,
                    border: "1px solid " + V.outv,
                    color: V.ink,
                    maxHeight: "180px",
                    overflow: "auto",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 11px)",
                      lineHeight: "1.35",
                      family: t.mono,
                    }),
                  }}
                >
                  {exportedJson}
                </pre>
              )}
            </SurfacePanel>

            <SurfacePanel
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.2",
                    family: t.font,
                  }),
                  color: V.ink,
                }}
              >
                <Icon name="upload" size={15} style={{ color: V.pri }} />
                <span>IMPORT &amp; SELECTIVE RESTORE</span>
              </div>
              <FormField
                label="Backup v2 JSON payload"
                htmlFor="backup-import-json"
              >
                <FormInput
                  id="backup-import-json"
                  data-testid="backup-import-input"
                  type="text"
                  value={importJsonInput}
                  onChange={(e) => setImportJsonInput(e.target.value)}
                  placeholder='{"formatIdentifier":"app.linkpoint.settings-backup","schemaVersion":2,...}'
                />
              </FormField>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <ActionButton
                  variant="secondary"
                  data-testid="backup-validate-import-btn"
                  onClick={handleValidateImport}
                >
                  <Icon name="upload" size={14} />
                  <span>VALIDATE &amp; PREVIEW</span>
                </ActionButton>
                {exportedJson && (
                  <ActionButton
                    variant="secondary"
                    data-testid="backup-load-exported-btn"
                    onClick={() => setImportJsonInput(exportedJson)}
                  >
                    <span>LOAD EXPORTED JSON</span>
                  </ActionButton>
                )}
              </div>
              {importPreview && (
                <div
                  data-testid="backup-import-preview"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    padding: pad,
                    borderRadius: V.rs,
                    background: V.surf2,
                    border: "1px solid " + V.outv,
                  }}
                >
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1.3",
                        family: t.font,
                      }),
                      color: V.ink,
                    }}
                  >
                    Preview: v{importPreview.summary.schemaVersion} ·{" "}
                    {importPreview.summary.sourcePlatform} · App{" "}
                    {importPreview.summary.appVersion}
                  </div>
                  {BACKUP_CATEGORIES.map((cat) => {
                    const count =
                      importPreview.summary.categoryCounts[cat.id] ?? 0;
                    const checked = importSelectedCategories.includes(cat.id);
                    return (
                      <div
                        key={`import-${cat.id}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                          minHeight: "44px",
                        }}
                      >
                        <label
                          htmlFor={`import-cat-${cat.id}`}
                          style={{
                            ...createTypographyStyle({
                              weight: "500",
                              size: "var(--ktheme-font-size-small, 12px)",
                              lineHeight: "1.2",
                              family: t.font,
                            }),
                            color: V.ink,
                            cursor: "pointer",
                          }}
                        >
                          {cat.label} ({count})
                        </label>
                        <FormSwitch
                          id={`import-cat-${cat.id}`}
                          checked={checked}
                          onChange={() => toggleImportCategory(cat.id)}
                          aria-label={`Restore ${cat.label}`}
                        />
                      </div>
                    );
                  })}
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    <ActionButton
                      variant="primary"
                      data-testid="backup-apply-restore-btn"
                      disabled={importSelectedCategories.length === 0}
                      onClick={handleApplyRestore}
                    >
                      <span>APPLY RESTORE</span>
                    </ActionButton>
                    <ActionButton
                      variant="secondary"
                      data-testid="backup-cancel-preview-btn"
                      onClick={() => setImportPreview(null)}
                    >
                      <span>CANCEL</span>
                    </ActionButton>
                  </div>
                </div>
              )}
            </SurfacePanel>

            <SurfacePanel
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.2",
                    family: t.font,
                  }),
                  color: V.ink,
                }}
              >
                <Icon name="rotate-ccw" size={15} style={{ color: V.err }} />
                <span>RESET SETTINGS TO DEFAULTS</span>
              </div>
              <div
                style={{
                  color: V.ink2,
                  ...createTypographyStyle({
                    weight: "500",
                    size: "var(--ktheme-font-size-micro, 11px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                }}
              >
                Reset selected categories or all settings back to defaults.
                Credentials and security controls are never modified, and you
                can immediately undo the last reset.
              </div>
              {BACKUP_CATEGORIES.map((cat) => {
                const checked = resetSelectedCategories.includes(cat.id);
                return (
                  <div
                    key={`reset-${cat.id}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      minHeight: "44px",
                    }}
                  >
                    <label
                      htmlFor={`reset-cat-${cat.id}`}
                      style={{
                        ...createTypographyStyle({
                          weight: "500",
                          size: "var(--ktheme-font-size-small, 12px)",
                          lineHeight: "1.2",
                          family: t.font,
                        }),
                        color: V.ink,
                        cursor: "pointer",
                      }}
                    >
                      {cat.label}
                    </label>
                    <FormSwitch
                      id={`reset-cat-${cat.id}`}
                      checked={checked}
                      onChange={() => toggleResetCategory(cat.id)}
                      aria-label={`Include ${cat.label} in reset`}
                    />
                  </div>
                );
              })}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <ActionButton
                  variant="secondary"
                  data-testid="backup-reset-selected-btn"
                  disabled={resetSelectedCategories.length === 0}
                  onClick={() =>
                    setPendingResetCategories([...resetSelectedCategories])
                  }
                >
                  <Icon name="rotate-ccw" size={14} />
                  <span>RESET SELECTED</span>
                </ActionButton>
                <ActionButton
                  variant="secondary"
                  data-testid="backup-reset-all-btn"
                  onClick={() =>
                    setPendingResetCategories(
                      BACKUP_CATEGORIES.map((c) => c.id)
                    )
                  }
                >
                  <Icon name="trash" size={14} />
                  <span>RESET ALL</span>
                </ActionButton>
              </div>
              <AccessibleDialogPortal
                isOpen={Boolean(pendingResetCategories)}
                isModal={true}
                closeOnEscape={true}
                onClose={() => setPendingResetCategories(null)}
                role="alertdialog"
                ariaLabel="Confirm settings reset"
              >
                {pendingResetCategories && (
                  <div
                    data-testid="backup-reset-confirm-backdrop"
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        setPendingResetCategories(null);
                      }
                    }}
                    style={{
                      position: "fixed",
                      inset: 0,
                      zIndex: 1000,
                      background: "rgba(0, 0, 0, 0.62)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: LK?.pad || "var(--ktheme-pad, 12px)",
                    }}
                  >
                    <SurfacePanel
                      data-testid="backup-reset-confirm-dialog"
                      accent={V.err}
                      pad="18px 16px"
                      elevation="floating"
                      style={{
                        width: "100%",
                        maxWidth: "380px",
                        display: "flex",
                        flexDirection: "column",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      }}
                    >
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "700",
                            size: "var(--ktheme-font-size-small, 12px)",
                            lineHeight: "1.3",
                            family: t.font,
                          }),
                          color: V.err,
                        }}
                      >
                        Confirm reset of {pendingResetCategories.length}{" "}
                        category(ies)?
                      </div>
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "500",
                            size: "var(--ktheme-font-size-micro, 11px)",
                            lineHeight: "1.35",
                            family: t.font,
                          }),
                          color: V.ink2,
                        }}
                      >
                        Selected settings will revert to defaults. Credentials
                        and security toggles remain untouched. You can undo
                        immediately.
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        }}
                      >
                        <ActionButton
                          variant="primary"
                          data-testid="backup-confirm-reset-btn"
                          onClick={handleConfirmReset}
                        >
                          <span>CONFIRM RESET</span>
                        </ActionButton>
                        <ActionButton
                          variant="secondary"
                          data-testid="backup-cancel-reset-btn"
                          data-primary="true"
                          onClick={() => setPendingResetCategories(null)}
                        >
                          <span>CANCEL</span>
                        </ActionButton>
                      </div>
                    </SurfacePanel>
                  </div>
                )}
              </AccessibleDialogPortal>
            </SurfacePanel>
          </div>
        </SettingsAccordionPanel>
      )}

      <ThemeStudio
        open={themeStudioOpen}
        onClose={() => setThemeStudioOpen(false)}
      />
    </ScreenContainer>
  );
}
