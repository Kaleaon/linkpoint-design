import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import Icon from "../components/Icon.jsx";
import Heading from "../components/Heading.jsx";
import KInteractive from "../components/KInteractive.jsx";
import ThemeStudio from "../components/ThemeStudio.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormField from "../components/FormField.jsx";
import FormInput from "../components/FormInput.jsx";
import FormSelect from "../components/FormSelect.jsx";
import FormSwitch from "../components/FormSwitch.jsx";
import { isSettingsPanelExpanded } from "../theme/declutterContracts.js";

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
  const { state, actions } = useApp();
  const {
    V,
    t,
    LK = {},
    ink,
    bleed,
    pad = "var(--ktheme-pad, 12px)",
  } = useTheme();

  const { prefs, toggles, dense } = state;
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [manualOverrides, setManualOverrides] = useState({});
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);
  const [saveError, setSaveError] = useState(false);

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
  ];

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
            ...createTypographyStyle(
              600,
              "var(--ktheme-font-size-xs)",
              1.3,
              t.font
            ),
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
        <div
          data-testid="settings-category-pills"
          style={{
            display: "flex",
            flexWrap: "nowrap",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            overflowX: "auto",
            flexShrink: 0,
            paddingBottom: "2px",
          }}
        >
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <ActionButton
                compact
                primary={active}
                key={cat}
                onClick={() => selectCategory(cat)}
                style={{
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
                }}
              >
                {cat}
              </ActionButton>
            );
          })}
        </div>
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

      <ThemeStudio
        open={themeStudioOpen}
        onClose={() => setThemeStudioOpen(false)}
      />
    </ScreenContainer>
  );
}
