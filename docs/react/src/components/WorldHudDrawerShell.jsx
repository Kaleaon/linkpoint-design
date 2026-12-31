import { useContext, useState } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import SurfacePanel from "./SurfacePanel.jsx";
import ActionButton from "./ActionButton.jsx";
import AccordionSection from "./AccordionSection.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import {
  getPoserDrawerDefaultCollapsedSections,
  isPoserSectionDefaultExpanded,
} from "../theme/declutterContracts.js";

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

function slugifySectionId(title) {
  return String(title || "section")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function HudDrawerSection({
  title,
  summary,
  collapsible = false,
  id,
  sectionId,
  icon,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onToggle,
  count,
  hasActiveOverride = false,
  activeBadgeText = "Active",
  testId,
  testIdPrefix,
  children,
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}) };
  const t = ctx?.t || { font: "var(--ktheme-font, system-ui, sans-serif)" };
  const [uncontrolledExpanded, setUncontrolledExpanded] =
    useState(defaultExpanded);
  const isControlled = typeof controlledExpanded === "boolean";
  const isExpanded = collapsible
    ? isControlled
      ? controlledExpanded
      : uncontrolledExpanded
    : true;
  const resolvedId = sectionId || id || slugifySectionId(title);
  const bodyId = `hud-drawer-section-body-${resolvedId}`;
  const handleToggle = () => {
    const next = !isExpanded;
    if (!isControlled) {
      setUncontrolledExpanded(next);
    }
    if (onToggle) {
      onToggle(next);
    }
  };

  if (
    collapsible &&
    (testIdPrefix ||
      icon !== undefined ||
      count !== undefined ||
      hasActiveOverride)
  ) {
    return (
      <AccordionSection
        id={resolvedId}
        title={title}
        icon={icon}
        expanded={isExpanded}
        onToggle={handleToggle}
        count={count}
        hasActiveOverride={hasActiveOverride}
        activeBadgeText={activeBadgeText}
        testIdPrefix={testIdPrefix || "hud-drawer-accordion"}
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
      data-testid={testId || `hud-drawer-section-${resolvedId}`}
      data-collapsible={collapsible ? "true" : "false"}
      data-expanded={isExpanded ? "true" : "false"}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        paddingBottom: "8px",
        borderBottom: "1px solid " + V.outv,
      }}
    >
      {collapsible ? (
        <KInteractive
          as="button"
          onClick={handleToggle}
          aria-expanded={isExpanded}
          aria-controls={bodyId}
          data-testid={`hud-drawer-section-toggle-${resolvedId}`}
          label={`${title}${summary ? `, ${summary}` : ""}`}
          style={{
            minHeight: WORLD_HUD_DRAWER_CONTRACT.minTouchTarget,
            width: "100%",
            padding: "6px 10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
            borderRadius: V.rs,
            background: V.surf2,
            border: "1px solid " + V.outv,
            color: V.ink,
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <span
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2px",
              flex: 1,
              minWidth: 0,
            }}
          >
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
                color: V.ink,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </span>
            {summary ? (
              <span
                data-testid={`hud-drawer-section-summary-${resolvedId}`}
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.font,
                  }),
                  color: V.ink2,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {summary}
              </span>
            ) : null}
          </span>
          <Icon name={isExpanded ? "chevron-up" : "chevron-down"} size={16} />
        </KInteractive>
      ) : (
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
      )}
      {isExpanded ? (
        <div
          id={bodyId}
          data-testid={`hud-drawer-section-body-${resolvedId}`}
          style={{ display: "flex", flexDirection: "column", gap: "8px" }}
        >
          {children}
        </div>
      ) : null}
    </section>
  );
}

/**
 * Standardized HUD drawer shell enforcing uniform header height, collapse
 * toggle, viewport height cap, and section spacing across all 5 drawers.
 */
export function WorldHudDrawerShell({
  isOpen = true,
  inline = false,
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
  const V = {
    ...FALLBACK_V,
    ...(ctx?.V || {}),
    z: { ...FALLBACK_V.z, ...(ctx?.V?.z || {}) },
  };
  const t = ctx?.t || {
    font: "var(--ktheme-font, system-ui, sans-serif)",
    dfont: "var(--ktheme-display-font, monospace)",
  };

  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const bodyId = `hud-drawer-body-${drawerId}`;
  const overlayZ = V.z?.overlay ?? 100;

  const panel = (
    <SurfacePanel
      data-testid={`hud-drawer-${drawerId}`}
      data-drawer-shell="true"
      data-collapsed={collapsed ? "true" : "false"}
      role={inline ? "region" : undefined}
      aria-label={inline ? `${title} Drawer` : undefined}
      pad="0"
      accent={V.pri}
      style={{
        pointerEvents: "auto",
        width: "100%",
        maxWidth: "100%",
        position: inline ? "relative" : undefined,
        zIndex: inline ? overlayZ : undefined,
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

  if (inline) {
    return isOpen ? panel : null;
  }

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={false}
      closeOnEscape={true}
      onClose={onClose}
      role="region"
      ariaLabel={`${title} Drawer`}
    >
      <div
        data-testid={`hud-drawer-portal-${drawerId}`}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: overlayZ,
          pointerEvents: "none",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          padding: "8px",
        }}
      >
        {panel}
      </div>
    </AccessibleDialogPortal>
  );
}

export const QUICK_PREFS_SECONDARY_SECTIONS = [
  "lookat-privacy",
  "audio-chimes-radar",
  "sky-presets",
  "quality-power",
  "camera-motion",
  "touch-input",
  "labels",
  "parcel-ban-lines",
  "beacons-highlights",
];

export function QuickPrefsDrawer({
  isOpen = true,
  inline = false,
  prefs = {
    draw: "96 m",
    quality: "Balanced",
    fps: "60 fps",
    presence: "Online",
    sky: "Region",
  },
  toggles = {
    shadows: false,
    battery: true,
    privacyShield: false,
    masterMuted: false,
    uiChimes: true,
    hideLookAt: false,
    gyroLook: false,
    alwaysRun: false,
    hoverText: true,
    propertyLines: false,
    highlightTransparent: false,
  },
  onChangePref = () => {},
  onToggle = () => {},
  onOpenHudLayout = () => {},
  onClose = () => {},
}) {
  return (
    <WorldHudDrawerShell
      isOpen={isOpen}
      inline={inline}
      drawerId="QuickPrefs"
      title="QUICK PREFS"
      subtitle="Routines, Essentials & Collapsible Controls"
      icon="sliders"
      onClose={onClose}
    >
      <HudDrawerSection title="Quick Routines" sectionId="quick-routines">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Club Mode", "Quiet Focus", "Photo Session"].map((routine) => (
            <ActionButton
              key={routine}
              variant={prefs.routine === routine ? "primary" : "default"}
              label={`Run routine ${routine}`}
              onClick={() => onChangePref("routine", routine)}
              style={{ minHeight: "44px" }}
            >
              {routine}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>

      <HudDrawerSection title="Essentials" sectionId="essentials">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            variant={toggles.privacyShield ? "primary" : "default"}
            label="Toggle Privacy Shield"
            onClick={() => onToggle("privacyShield")}
            style={{ minHeight: "44px" }}
          >
            Privacy Shield: {toggles.privacyShield ? "ON" : "OFF"}
          </ActionButton>
          <ActionButton
            variant={toggles.masterMuted ? "primary" : "default"}
            label="Toggle Master Mute"
            onClick={() => onToggle("masterMuted")}
            style={{ minHeight: "44px" }}
          >
            Master Audio: {toggles.masterMuted ? "Muted" : "On"}
          </ActionButton>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Online", "Away", "Busy"].map((status) => (
            <ActionButton
              key={status}
              variant={
                (prefs.presence || "Online") === status ? "primary" : "default"
              }
              label={`Presence ${status}`}
              onClick={() => onChangePref("presence", status)}
              style={{ minHeight: "44px" }}
            >
              {status}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>

      <HudDrawerSection title="Draw Distance" sectionId="draw-distance">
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

      <HudDrawerSection
        title="LookAt Privacy"
        sectionId="lookat-privacy"
        summary={
          toggles.hideLookAt ? "Hidden from others" : "Standard broadcast"
        }
        collapsible
        defaultExpanded={false}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            variant={toggles.hideLookAt ? "primary" : "default"}
            label="Hide LookAt from others"
            onClick={() => onToggle("hideLookAt")}
            style={{ minHeight: "44px" }}
          >
            Hide LookAt: {toggles.hideLookAt ? "ON" : "OFF"}
          </ActionButton>
        </div>
      </HudDrawerSection>

      <HudDrawerSection
        title="Audio Chimes & Radar"
        sectionId="audio-chimes-radar"
        summary={toggles.uiChimes === false ? "UI chimes off" : "UI chimes on"}
        collapsible
        defaultExpanded={false}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            variant={toggles.uiChimes === false ? "default" : "primary"}
            label="Toggle UI Chimes"
            onClick={() => onToggle("uiChimes")}
            style={{ minHeight: "44px" }}
          >
            UI Chimes: {toggles.uiChimes === false ? "OFF" : "ON"}
          </ActionButton>
        </div>
      </HudDrawerSection>

      <HudDrawerSection
        title="Sky Presets"
        sectionId="sky-presets"
        summary={prefs.sky || "Region"}
        collapsible
        defaultExpanded={false}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Region", "Midday", "Sunset", "Midnight"].map((preset) => (
            <ActionButton
              key={preset}
              variant={
                (prefs.sky || "Region") === preset ? "primary" : "default"
              }
              label={`Sky preset ${preset}`}
              onClick={() => onChangePref("sky", preset)}
              style={{ minHeight: "44px" }}
            >
              {preset}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>

      <HudDrawerSection
        title="Quality & Power"
        sectionId="quality-power"
        summary={`${prefs.quality || "Balanced"} · ${
          toggles.battery ? "Battery Saver" : "Full"
        }`}
        collapsible
        defaultExpanded={false}
      >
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

      <HudDrawerSection
        title="Camera Motion"
        sectionId="camera-motion"
        summary={toggles.gyroLook ? "Gyro Look on" : "Standard"}
        collapsible
        defaultExpanded={false}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            variant={toggles.gyroLook ? "primary" : "default"}
            label="Toggle Gyro Look"
            onClick={() => onToggle("gyroLook")}
            style={{ minHeight: "44px" }}
          >
            Gyro Look: {toggles.gyroLook ? "ON" : "OFF"}
          </ActionButton>
        </div>
      </HudDrawerSection>

      <HudDrawerSection
        title="Touch Input"
        sectionId="touch-input"
        summary={toggles.alwaysRun ? "Always Run on" : "Walk default"}
        collapsible
        defaultExpanded={false}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            variant={toggles.alwaysRun ? "primary" : "default"}
            label="Toggle Always Run"
            onClick={() => onToggle("alwaysRun")}
            style={{ minHeight: "44px" }}
          >
            Always Run: {toggles.alwaysRun ? "ON" : "OFF"}
          </ActionButton>
        </div>
      </HudDrawerSection>

      <HudDrawerSection
        title="Labels"
        sectionId="labels"
        summary={
          toggles.hoverText === false ? "Hover text off" : "Hover text on"
        }
        collapsible
        defaultExpanded={false}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            variant={toggles.hoverText === false ? "default" : "primary"}
            label="Toggle Hover Text"
            onClick={() => onToggle("hoverText")}
            style={{ minHeight: "44px" }}
          >
            Hover Text: {toggles.hoverText === false ? "OFF" : "ON"}
          </ActionButton>
        </div>
      </HudDrawerSection>

      <HudDrawerSection
        title="Parcel & Ban Lines"
        sectionId="parcel-ban-lines"
        summary={toggles.propertyLines ? "Property lines on" : "Hidden"}
        collapsible
        defaultExpanded={false}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            variant={toggles.propertyLines ? "primary" : "default"}
            label="Toggle Property Lines"
            onClick={() => onToggle("propertyLines")}
            style={{ minHeight: "44px" }}
          >
            Property Lines: {toggles.propertyLines ? "ON" : "OFF"}
          </ActionButton>
        </div>
      </HudDrawerSection>

      <HudDrawerSection
        title="Beacons & Highlights"
        sectionId="beacons-highlights"
        summary={
          toggles.highlightTransparent
            ? "Transparent highlighted"
            : "None active"
        }
        collapsible
        defaultExpanded={false}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            variant={toggles.highlightTransparent ? "primary" : "default"}
            label="Toggle Highlight Transparent"
            onClick={() => onToggle("highlightTransparent")}
            style={{ minHeight: "44px" }}
          >
            Highlight Transparent: {toggles.highlightTransparent ? "ON" : "OFF"}
          </ActionButton>
        </div>
      </HudDrawerSection>

      <HudDrawerSection title="HUD Layout" sectionId="hud-layout">
        <ActionButton
          fullWidth
          label="Open HUD Overlay Layout Settings"
          onClick={onOpenHudLayout}
          data-testid="quick-prefs-hud-layout-row"
          style={{ minHeight: "44px", justifyContent: "space-between" }}
        >
          <span>HUD Overlay Layout</span>
          <Icon name="chevron-right" size={16} />
        </ActionButton>
      </HudDrawerSection>
    </WorldHudDrawerShell>
  );
}

export function PlacesDrawer({
  isOpen = true,
  inline = false,
  onTeleport = () => {},
  onClose = () => {},
}) {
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
      isOpen={isOpen}
      inline={inline}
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

export function PhototoolsDrawer({
  isOpen = true,
  inline = false,
  onAction = () => {},
  onClose = () => {},
}) {
  const [sky, setSky] = useState("Sunset");
  const [dof, setDof] = useState(false);
  const [weather, setWeather] = useState("Clear");
  const [aurora, setAurora] = useState(false);
  const [grade, setGrade] = useState("Natural");
  const [backdrop, setBackdrop] = useState("None");

  return (
    <WorldHudDrawerShell
      isOpen={isOpen}
      inline={inline}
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

export const POSER_SECONDARY_SECTIONS =
  getPoserDrawerDefaultCollapsedSections();

export function PoserDrawer({
  isOpen = true,
  inline = false,
  onAction = () => {},
  onClose = () => {},
}) {
  const [pose, setPose] = useState("Stand");
  const [keyframes, setKeyframes] = useState(1);
  const [timelinePlaying, setTimelinePlaying] = useState(false);
  const [timelineLoop, setTimelineLoop] = useState(false);
  const [spatialOffsetX, setSpatialOffsetX] = useState(0);
  const [groupPreset, setGroupPreset] = useState(null);

  const hasActivePoseBones = pose !== "Stand" || keyframes > 1;
  const hasTimelineOverride = keyframes > 1 || timelinePlaying;
  const hasSpatialOverride = spatialOffsetX !== 0;
  const hasGroupPresetOverride = groupPreset !== null;

  return (
    <WorldHudDrawerShell
      isOpen={isOpen}
      inline={inline}
      drawerId="Poser"
      title="POSER"
      subtitle="Avatar Joint & Pose Controls"
      icon="accessibility"
      onClose={onClose}
    >
      <HudDrawerSection title="Quick Presets">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Stand", "Portrait", "Sit", "Heroic"].map((preset) => (
            <ActionButton
              key={preset}
              data-testid={`poser-preset-${preset.toLowerCase()}`}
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
          data-testid="poser-reset-pose"
          label="Reset Avatar Pose"
          onClick={() => {
            setPose("Stand");
            setKeyframes(1);
            setTimelinePlaying(false);
            setTimelineLoop(false);
            setSpatialOffsetX(0);
            setGroupPreset(null);
            onAction("Avatar pose reset");
          }}
          style={{ minHeight: "44px" }}
        >
          <Icon name="rotate-ccw" size={15} />
          <span>Reset Pose</span>
        </ActionButton>
      </HudDrawerSection>
      <HudDrawerSection
        collapsible
        id="publish_capture"
        title="Publish & Capture"
        icon="camera"
        count={3}
        defaultExpanded={isPoserSectionDefaultExpanded("publish_capture")}
        hasActiveOverride={hasActivePoseBones}
        testIdPrefix="poser-accordion"
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            data-testid="poser-capture-pose"
            label="Capture Pose"
            onClick={() => {
              setPose("Portrait");
              onAction("Captured pose from camera");
            }}
            style={{ minHeight: "44px" }}
          >
            <Icon name="camera" size={15} />
            <span>Capture Pose</span>
          </ActionButton>
          <ActionButton
            data-testid="poser-publish-anim"
            variant={hasActivePoseBones ? "primary" : "default"}
            label="Publish Animation"
            onClick={() => onAction("Opened Publish Animation dialog")}
            style={{ minHeight: "44px" }}
          >
            <Icon name="upload" size={15} />
            <span>Publish .anim</span>
          </ActionButton>
          <ActionButton
            data-testid="poser-export-anim"
            label="Export Animation"
            onClick={() => onAction("Exported pose .anim")}
            style={{ minHeight: "44px" }}
          >
            <Icon name="download" size={15} />
            <span>Export .anim</span>
          </ActionButton>
        </div>
      </HudDrawerSection>
      <HudDrawerSection
        collapsible
        id="timeline"
        title="Timeline"
        icon="play"
        count={3}
        defaultExpanded={isPoserSectionDefaultExpanded("timeline")}
        hasActiveOverride={hasTimelineOverride}
        testIdPrefix="poser-accordion"
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            data-testid="poser-timeline-play"
            variant={timelinePlaying ? "primary" : "default"}
            label={timelinePlaying ? "Pause Timeline" : "Play Timeline"}
            onClick={() => {
              const next = !timelinePlaying;
              setTimelinePlaying(next);
              onAction(next ? "Timeline playing" : "Timeline paused");
            }}
            style={{ minHeight: "44px" }}
          >
            <Icon name="play" size={15} />
            <span>{timelinePlaying ? "Pause" : "Play"}</span>
          </ActionButton>
          <ActionButton
            data-testid="poser-timeline-add-keyframe"
            label="Add Keyframe"
            onClick={() => {
              const next = keyframes + 1;
              setKeyframes(next);
              onAction(`Added keyframe ${next}`);
            }}
            style={{ minHeight: "44px" }}
          >
            <span>+ Keyframe ({keyframes})</span>
          </ActionButton>
          <ActionButton
            data-testid="poser-timeline-loop"
            variant={timelineLoop ? "primary" : "default"}
            label="Toggle Timeline Loop"
            onClick={() => {
              const next = !timelineLoop;
              setTimelineLoop(next);
              onAction(`Timeline loop ${next ? "enabled" : "disabled"}`);
            }}
            style={{ minHeight: "44px" }}
          >
            <span>Loop: {timelineLoop ? "ON" : "OFF"}</span>
          </ActionButton>
        </div>
      </HudDrawerSection>
      <HudDrawerSection
        collapsible
        id="spatial_alignment"
        title="Spatial Alignment"
        icon="move"
        count={3}
        defaultExpanded={isPoserSectionDefaultExpanded("spatial_alignment")}
        hasActiveOverride={hasSpatialOverride}
        testIdPrefix="poser-accordion"
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          <ActionButton
            data-testid="poser-spatial-nudge-left"
            label="Nudge X -0.1m"
            onClick={() => {
              const next = Number((spatialOffsetX - 0.1).toFixed(1));
              setSpatialOffsetX(next);
              onAction(`Spatial X offset: ${next}m`);
            }}
            style={{ minHeight: "44px" }}
          >
            <span>X -0.1m</span>
          </ActionButton>
          <ActionButton
            data-testid="poser-spatial-nudge-right"
            label="Nudge X +0.1m"
            onClick={() => {
              const next = Number((spatialOffsetX + 0.1).toFixed(1));
              setSpatialOffsetX(next);
              onAction(`Spatial X offset: ${next}m`);
            }}
            style={{ minHeight: "44px" }}
          >
            <span>X +0.1m</span>
          </ActionButton>
          <ActionButton
            data-testid="poser-spatial-reset"
            label="Reset Spatial Offset"
            onClick={() => {
              setSpatialOffsetX(0);
              onAction("Spatial offset reset");
            }}
            style={{ minHeight: "44px" }}
          >
            <span>Reset ({spatialOffsetX.toFixed(1)}m)</span>
          </ActionButton>
        </div>
      </HudDrawerSection>
      <HudDrawerSection
        collapsible
        id="group_presets"
        title="Group Presets"
        icon="users"
        count={2}
        defaultExpanded={isPoserSectionDefaultExpanded("group_presets")}
        hasActiveOverride={hasGroupPresetOverride}
        testIdPrefix="poser-accordion"
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {["Couple Portrait", "Trio Circle"].map((preset) => (
            <ActionButton
              key={preset}
              data-testid={`poser-group-preset-${preset
                .toLowerCase()
                .replace(/\s+/g, "-")}`}
              variant={groupPreset === preset ? "primary" : "default"}
              label={`Group preset ${preset}`}
              onClick={() => {
                setGroupPreset(preset);
                onAction(`Applied group preset: ${preset}`);
              }}
              style={{ minHeight: "44px" }}
            >
              {preset}
            </ActionButton>
          ))}
        </div>
      </HudDrawerSection>
    </WorldHudDrawerShell>
  );
}

export function WorldAoDrawer({
  isOpen = true,
  inline = false,
  onAction = () => {},
  onClose = () => {},
}) {
  const [aoEnabled, setAoEnabled] = useState(true);
  const [sitOverride, setSitOverride] = useState(true);
  const [activeSet, setActiveSet] = useState("Casual Bento");

  return (
    <WorldHudDrawerShell
      isOpen={isOpen}
      inline={inline}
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
