import { useContext, useState } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import SurfacePanel from "./SurfacePanel.jsx";
import ActionButton from "./ActionButton.jsx";
import AccordionSection from "./AccordionSection.jsx";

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
};

/**
 * Shared layout contract for all 5 World HUD drawers
 * (QuickPrefs, Places, Phototools, Poser, WorldAo).
 */
export const WORLD_HUD_DRAWER_CONTRACT = {
  headerHeight: "48px",
  viewportHeightCap: "58%",
  sectionGap: "12px",
  bodyPadding: "12px 14px",
  minTouchTarget: "44px",
};

export function HudDrawerSection({
  title,
  collapsible = false,
  id,
  icon,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onToggle,
  count,
  hasActiveOverride = false,
  activeBadgeText = "Active",
  testIdPrefix = "hud-drawer-accordion",
  children,
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}) };
  const t = ctx?.t || { font: "var(--ktheme-font, system-ui, sans-serif)" };
  const [uncontrolledExpanded, setUncontrolledExpanded] =
    useState(defaultExpanded);

  if (collapsible) {
    const isExpanded =
      controlledExpanded !== undefined
        ? controlledExpanded
        : uncontrolledExpanded;
    const sectionId =
      id ||
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const handleToggle = () => {
      if (onToggle) {
        onToggle(!isExpanded);
      } else {
        setUncontrolledExpanded((prev) => !prev);
      }
    };
    return (
      <AccordionSection
        id={sectionId}
        title={title}
        icon={icon}
        expanded={isExpanded}
        onToggle={handleToggle}
        count={count}
        hasActiveOverride={hasActiveOverride}
        activeBadgeText={activeBadgeText}
        testIdPrefix={testIdPrefix}
        V={V}
        t={t}
      >
        {children}
      </AccordionSection>
    );
  }

  return (
    <section
      aria-label={title}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        paddingBottom: "8px",
        borderBottom: "1px solid " + V.outv,
      }}
    >
      <div
        style={{
          ...createTypographyStyle({
            weight: "700",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1.2",
            family: t.font,
          }),
          letterSpacing: ".14em",
          textTransform: "uppercase",
          color: V.ink2,
        }}
      >
        {title}
      </div>
      {children}
    </section>
  );
}

/**
 * Standardized HUD drawer shell enforcing uniform header height, collapse
 * toggle, viewport height cap, and section spacing across all 5 drawers.
 */
export function WorldHudDrawerShell({
  drawerId,
  title,
  subtitle,
  icon = "sliders",
  initialCollapsed = false,
  onClose = () => {},
  children,
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}) };
  const t = ctx?.t || {
    font: "var(--ktheme-font, system-ui, sans-serif)",
    dfont: "var(--ktheme-display-font, monospace)",
  };

  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const bodyId = `hud-drawer-body-${drawerId}`;

  return (
    <SurfacePanel
      data-testid={`hud-drawer-${drawerId}`}
      data-drawer-shell="true"
      data-collapsed={collapsed ? "true" : "false"}
      role="region"
      aria-label={`${title} Drawer`}
      pad="0"
      accent={V.pri}
      style={{
        position: "absolute",
        left: "8px",
        right: "8px",
        bottom: "8px",
        zIndex: 10,
        borderRadius: V.rl || "8px",
        maxHeight: collapsed
          ? WORLD_HUD_DRAWER_CONTRACT.headerHeight
          : WORLD_HUD_DRAWER_CONTRACT.viewportHeightCap,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* Standardized Drawer Header */}
      <div
        data-testid={`hud-drawer-header-${drawerId}`}
        style={{
          minHeight: WORLD_HUD_DRAWER_CONTRACT.headerHeight,
          padding: "2px 8px 2px 12px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          borderBottom: collapsed ? "none" : "1px solid " + V.outv,
          background: V.surf2,
          flex: "none",
        }}
      >
        <Icon name={icon} size={17} style={{ color: V.pri }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.2",
                family: t.dfont,
              }),
              letterSpacing: ".14em",
              color: V.pri,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
        <KInteractive
          as="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          data-testid={`hud-drawer-collapse-${drawerId}`}
          label={collapsed ? `Expand ${title}` : `Collapse ${title}`}
          style={{
            minWidth: WORLD_HUD_DRAWER_CONTRACT.minTouchTarget,
            minHeight: WORLD_HUD_DRAWER_CONTRACT.minTouchTarget,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: V.rs,
            background: "transparent",
            border: "1px solid " + V.outv,
            color: V.ink,
            cursor: "pointer",
          }}
        >
          <Icon name={collapsed ? "chevron-up" : "chevron-down"} size={16} />
        </KInteractive>
        <KInteractive
          as="button"
          onClick={onClose}
          data-testid={`hud-drawer-close-${drawerId}`}
          label={`Close ${title}`}
          style={{
            minWidth: WORLD_HUD_DRAWER_CONTRACT.minTouchTarget,
            minHeight: WORLD_HUD_DRAWER_CONTRACT.minTouchTarget,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: V.rs,
            background: "transparent",
            border: "1px solid " + V.outv,
            color: V.ink,
            cursor: "pointer",
          }}
        >
          <Icon name="x" size={16} />
        </KInteractive>
      </div>

      {/* Scrollable Body with Standardized Section Spacing */}
      {!collapsed ? (
        <div
          id={bodyId}
          data-testid={`hud-drawer-body-${drawerId}`}
          style={{
            padding: WORLD_HUD_DRAWER_CONTRACT.bodyPadding,
            display: "flex",
            flexDirection: "column",
            gap: WORLD_HUD_DRAWER_CONTRACT.sectionGap,
            overflowY: "auto",
          }}
        >
          {children}
        </div>
      ) : null}
    </SurfacePanel>
  );
}

export function QuickPrefsDrawer({
  prefs = { draw: "96 m", quality: "Balanced", fps: "60 fps" },
  toggles = { shadows: false, battery: true },
  onChangePref = () => {},
  onToggle = () => {},
  onClose = () => {},
}) {
  return (
    <WorldHudDrawerShell
      drawerId="QuickPrefs"
      title="QUICK PREFS"
      subtitle="Graphics & Performance"
      icon="sliders"
      onClose={onClose}
    >
      <HudDrawerSection title="Draw Distance">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["64 m", "96 m", "128 m", "256 m"].map((opt) => (
            <ActionButton
              key={opt}
              variant={prefs.draw === opt ? "primary" : "default"}
              label={`Draw distance ${opt}`}
              onClick={() => onChangePref("draw", opt)}
              style={{ minHeight: "44px" }}
            >
              {opt}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>
      <HudDrawerSection title="Quality & Power">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Low", "Balanced", "High", "Ultra"].map((q) => (
            <ActionButton
              key={q}
              variant={prefs.quality === q ? "primary" : "default"}
              label={`Quality ${q}`}
              onClick={() => onChangePref("quality", q)}
              style={{ minHeight: "44px" }}
            >
              {q}
            </ActionButton>
          ))}
          <ActionButton
            variant={toggles.shadows ? "primary" : "default"}
            label="Toggle Shadows"
            onClick={() => onToggle("shadows")}
            style={{ minHeight: "44px" }}
          >
            Shadows: {toggles.shadows ? "ON" : "OFF"}
          </ActionButton>
          <ActionButton
            variant={toggles.battery ? "primary" : "default"}
            label="Toggle Battery Saver"
            onClick={() => onToggle("battery")}
            style={{ minHeight: "44px" }}
          >
            Battery: {toggles.battery ? "Saver" : "Full"}
          </ActionButton>
        </div>
      </HudDrawerSection>
    </WorldHudDrawerShell>
  );
}

export function PlacesDrawer({ onTeleport = () => {}, onClose = () => {} }) {
  const [tab, setTab] = useState("Landmarks");
  const items =
    tab === "Landmarks"
      ? [
          { id: "lm-1", region: "Heliotrope Plaza", coords: "128, 64, 42" },
          { id: "lm-2", region: "Bay City - Harwich", coords: "96, 144, 26" },
        ]
      : [
          { id: "his-1", region: "Sansara Ridge", coords: "212, 48, 88" },
          { id: "his-2", region: "Da Boom", coords: "128, 128, 22" },
        ];

  return (
    <WorldHudDrawerShell
      drawerId="Places"
      title="PLACES"
      subtitle="Landmarks & Teleport"
      icon="map-pin"
      onClose={onClose}
    >
      <HudDrawerSection title="View">
        <div style={{ display: "flex", gap: "6px" }}>
          {["Landmarks", "History"].map((name) => (
            <ActionButton
              key={name}
              flex={1}
              variant={tab === name ? "primary" : "default"}
              label={name}
              onClick={() => setTab(name)}
              style={{ minHeight: "44px" }}
            >
              {name}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>
      <HudDrawerSection title={tab}>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {items.map((loc) => (
            <ActionButton
              key={loc.id}
              fullWidth
              label={`Teleport to ${loc.region}`}
              onClick={() => onTeleport(loc)}
              style={{ minHeight: "44px", justifyContent: "space-between" }}
            >
              <span>{loc.region}</span>
              <span>&lt;{loc.coords}&gt;</span>
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>
    </WorldHudDrawerShell>
  );
}

export function PhototoolsDrawer({ onAction = () => {}, onClose = () => {} }) {
  const [sky, setSky] = useState("Sunset");
  const [dof, setDof] = useState(false);
  const [weather, setWeather] = useState("Clear");
  const [aurora, setAurora] = useState(false);
  const [grade, setGrade] = useState("Natural");
  const [backdrop, setBackdrop] = useState("None");

  return (
    <WorldHudDrawerShell
      drawerId="Phototools"
      title="PHOTOTOOLS"
      subtitle="Environment & Lens"
      icon="sun"
      onClose={onClose}
    >
      <HudDrawerSection title="Sky Preset">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Midday", "Sunset", "Midnight", "Region"].map((preset) => (
            <ActionButton
              key={preset}
              variant={sky === preset ? "primary" : "default"}
              label={`Sky preset ${preset}`}
              onClick={() => {
                setSky(preset);
                onAction(`Sky preset set to ${preset}`);
              }}
              style={{ minHeight: "44px" }}
            >
              {preset}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>
      <HudDrawerSection title="Lens & Capture">
        <div style={{ display: "flex", gap: "8px" }}>
          <ActionButton
            flex={1}
            variant={dof ? "primary" : "default"}
            label="Toggle Depth of Field"
            onClick={() => {
              const next = !dof;
              setDof(next);
              onAction(`Depth of Field ${next ? "enabled" : "disabled"}`);
            }}
            style={{ minHeight: "44px" }}
          >
            DoF: {dof ? "ON" : "OFF"}
          </ActionButton>
          <ActionButton
            flex={1}
            primary
            label="Capture Snapshot"
            onClick={() => onAction("Snapshot captured from Phototools")}
            style={{ minHeight: "44px" }}
          >
            <Icon name="camera" size={15} />
            <span>Snapshot</span>
          </ActionButton>
        </div>
      </HudDrawerSection>
      <HudDrawerSection
        collapsible
        id="atmosphere"
        title="Atmosphere & Weather"
        icon="sparkles"
        count={2}
        hasActiveOverride={weather !== "Clear" || aurora}
        testIdPrefix="phototools-accordion"
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Clear", "Rain", "Snow", "Fog"].map((preset) => (
            <ActionButton
              key={preset}
              data-testid={`phototools-weather-${preset.toLowerCase()}`}
              variant={weather === preset ? "primary" : "default"}
              label={`Weather ${preset}`}
              onClick={() => {
                setWeather(preset);
                onAction(`Weather set to ${preset}`);
              }}
              style={{ minHeight: "44px" }}
            >
              {preset}
            </ActionButton>
          ))}
          <ActionButton
            data-testid="phototools-aurora-toggle"
            variant={aurora ? "primary" : "default"}
            label="Toggle Sky Aurora"
            onClick={() => {
              const next = !aurora;
              setAurora(next);
              onAction(`Sky Aurora ${next ? "enabled" : "disabled"}`);
            }}
            style={{ minHeight: "44px" }}
          >
            Aurora: {aurora ? "ON" : "OFF"}
          </ActionButton>
        </div>
      </HudDrawerSection>
      <HudDrawerSection
        collapsible
        id="grading"
        title="Color Grading & Studio"
        icon="sliders"
        count={2}
        hasActiveOverride={grade !== "Natural" || backdrop !== "None"}
        testIdPrefix="phototools-accordion"
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Natural", "Cinematic", "Noir"].map((look) => (
            <ActionButton
              key={look}
              data-testid={`phototools-grade-${look.toLowerCase()}`}
              variant={grade === look ? "primary" : "default"}
              label={`Color grade ${look}`}
              onClick={() => {
                setGrade(look);
                onAction(`Color grade set to ${look}`);
              }}
              style={{ minHeight: "44px" }}
            >
              {look}
            </ActionButton>
          ))}
          {["None", "Studio Gray", "Green Screen"].map((mode) => (
            <ActionButton
              key={mode}
              data-testid={`phototools-backdrop-${mode
                .toLowerCase()
                .replace(/\s+/g, "-")}`}
              variant={backdrop === mode ? "primary" : "default"}
              label={`Backdrop ${mode}`}
              onClick={() => {
                setBackdrop(mode);
                onAction(`Backdrop set to ${mode}`);
              }}
              style={{ minHeight: "44px" }}
            >
              {mode}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>
    </WorldHudDrawerShell>
  );
}

export function PoserDrawer({ onAction = () => {}, onClose = () => {} }) {
  const [pose, setPose] = useState("Stand");

  return (
    <WorldHudDrawerShell
      drawerId="Poser"
      title="POSER"
      subtitle="Avatar Joint & Pose Controls"
      icon="accessibility"
      onClose={onClose}
    >
      <HudDrawerSection title="Pose Presets">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Stand", "Portrait", "Sit", "Heroic"].map((preset) => (
            <ActionButton
              key={preset}
              variant={pose === preset ? "primary" : "default"}
              label={`Pose ${preset}`}
              onClick={() => {
                setPose(preset);
                onAction(`Applied pose: ${preset}`);
              }}
              style={{ minHeight: "44px" }}
            >
              {preset}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>
      <HudDrawerSection title="Reset">
        <ActionButton
          fullWidth
          label="Reset Avatar Pose"
          onClick={() => {
            setPose("Stand");
            onAction("Avatar pose reset");
          }}
          style={{ minHeight: "44px" }}
        >
          <Icon name="rotate-ccw" size={15} />
          <span>Reset Pose</span>
        </ActionButton>
      </HudDrawerSection>
    </WorldHudDrawerShell>
  );
}

export function WorldAoDrawer({ onAction = () => {}, onClose = () => {} }) {
  const [aoEnabled, setAoEnabled] = useState(true);
  const [sitOverride, setSitOverride] = useState(true);
  const [activeSet, setActiveSet] = useState("Casual Bento");

  return (
    <WorldHudDrawerShell
      drawerId="WorldAo"
      title="WORLD AO"
      subtitle="Animation Overrider"
      icon="sparkles"
      onClose={onClose}
    >
      <HudDrawerSection title="Master Controls">
        <div style={{ display: "flex", gap: "8px" }}>
          <ActionButton
            flex={1}
            variant={aoEnabled ? "primary" : "default"}
            label="Toggle Animation Overrider"
            onClick={() => {
              const next = !aoEnabled;
              setAoEnabled(next);
              onAction(`AO ${next ? "enabled" : "paused"}`);
            }}
            style={{ minHeight: "44px" }}
          >
            AO: {aoEnabled ? "ON" : "OFF"}
          </ActionButton>
          <ActionButton
            flex={1}
            variant={sitOverride ? "primary" : "default"}
            label="Toggle Sit Override"
            onClick={() => {
              const next = !sitOverride;
              setSitOverride(next);
              onAction(`Sit override ${next ? "enabled" : "disabled"}`);
            }}
            style={{ minHeight: "44px" }}
          >
            Sit: {sitOverride ? "ON" : "OFF"}
          </ActionButton>
        </div>
      </HudDrawerSection>
      <HudDrawerSection title="Active AO Set">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Casual Bento", "Cyber Walk", "Formal"].map((setName) => (
            <ActionButton
              key={setName}
              variant={activeSet === setName ? "primary" : "default"}
              label={`Select AO set ${setName}`}
              onClick={() => {
                setActiveSet(setName);
                onAction(`Active AO set: ${setName}`);
              }}
              style={{ minHeight: "44px" }}
            >
              {setName}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>
    </WorldHudDrawerShell>
  );
}

export const WORLD_HUD_DRAWERS = {
  QuickPrefs: QuickPrefsDrawer,
  Places: PlacesDrawer,
  Phototools: PhototoolsDrawer,
  Poser: PoserDrawer,
  WorldAo: WorldAoDrawer,
};

export default WorldHudDrawerShell;
