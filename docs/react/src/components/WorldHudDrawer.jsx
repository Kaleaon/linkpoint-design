import { useState } from "react";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import FormSwitch from "./FormSwitch.jsx";
import Icon from "./Icon.jsx";
import { TabGroup, TabList, Tab, TabPanel } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export const WORLD_HUD_DRAWERS = [
  {
    id: "phototools-drawer",
    label: "Phototools",
    androidSource: "PhototoolsDrawer.kt",
    icon: "camera",
    summary:
      "Depth of field, exposure, and sun angle controls over the 3D scene.",
    sliders: [
      {
        key: "fov",
        label: "Field of View",
        min: 25,
        max: 95,
        defaultVal: 60,
        unit: "°",
      },
      {
        key: "sun",
        label: "Sun Elevation",
        min: 0,
        max: 90,
        defaultVal: 38,
        unit: "°",
      },
    ],
    toggles: [
      { key: "dof", label: "Depth of Field", defaultOn: true },
      { key: "shadows", label: "Projector Shadows", defaultOn: true },
    ],
  },
  {
    id: "places-drawer",
    label: "Places",
    androidSource: "PlacesDrawer.kt",
    icon: "map-pin",
    summary: "Quick teleport favorites, landmarks, and recent regions.",
    sliders: [
      {
        key: "draw",
        label: "Parcel Radar Radius",
        min: 32,
        max: 256,
        defaultVal: 96,
        unit: "m",
      },
    ],
    toggles: [
      { key: "favorites", label: "Pin Favorites Strip", defaultOn: true },
      { key: "history", label: "Show Recent Regions", defaultOn: false },
    ],
  },
  {
    id: "poser-drawer",
    label: "Poser",
    androidSource: "PoserDrawer.kt",
    icon: "person-standing",
    summary:
      "Live avatar bone rotation and expression presets over the 3D view.",
    sliders: [
      {
        key: "headYaw",
        label: "Head Yaw",
        min: -45,
        max: 45,
        defaultVal: 12,
        unit: "°",
      },
      {
        key: "torsoTilt",
        label: "Torso Tilt",
        min: -30,
        max: 30,
        defaultVal: 0,
        unit: "°",
      },
    ],
    toggles: [
      { key: "mirror", label: "Mirror Left/Right Joints", defaultOn: false },
      { key: "lockRoot", label: "Lock Ground Root", defaultOn: true },
    ],
  },
  {
    id: "quick-prefs-drawer",
    label: "Quick Prefs",
    androidSource: "QuickPrefsDrawer.kt",
    icon: "sliders-horizontal",
    summary:
      "Fast graphics, LOD factor, and bandwidth tweaks without leaving 3D.",
    sliders: [
      {
        key: "drawDist",
        label: "Draw Distance",
        min: 32,
        max: 512,
        defaultVal: 128,
        unit: "m",
      },
      {
        key: "lod",
        label: "Mesh LOD Factor",
        min: 1,
        max: 4,
        defaultVal: 2,
        unit: "x",
      },
    ],
    toggles: [
      { key: "alm", label: "PBR Materials", defaultOn: true },
      { key: "particles", label: "Max Particles", defaultOn: true },
    ],
  },
  {
    id: "world-ao-drawer",
    label: "World AO",
    androidSource: "WorldAoDrawer.kt",
    icon: "activity",
    summary:
      "Animation Overrider sets, stand cycling, and sit override toggles.",
    sliders: [
      {
        key: "cycle",
        label: "Stand Cycle Interval",
        min: 10,
        max: 120,
        defaultVal: 35,
        unit: "s",
      },
    ],
    toggles: [
      { key: "aoActive", label: "Animation Overrider", defaultOn: true },
      {
        key: "sitOverride",
        label: "Override Sit Animations",
        defaultOn: false,
      },
    ],
  },
];

// Interactive reference view for the World HUD Drawer overlay archetype.
// Supports all 5 Android World HUD drawers across phone, tablet, and desktop breakpoints.
export default function WorldHudDrawer({
  isOpen = true,
  inline = false,
  formFactor = "phone",
  initialDrawerId = WORLD_HUD_DRAWERS[0].id,
  onClose,
}) {
  const { V, t } = useThemeTokens();
  const [activeId, setActiveId] = useState(initialDrawerId);
  const [sliderValues, setSliderValues] = useState({});
  const [toggleValues, setToggleValues] = useState({});

  const activeIndex = Math.max(
    0,
    WORLD_HUD_DRAWERS.findIndex((d) => d.id === activeId)
  );
  const drawer = WORLD_HUD_DRAWERS[activeIndex];

  const getSliderVal = (s) =>
    sliderValues[`${drawer.id}:${s.key}`] ?? s.defaultVal;
  const getToggleVal = (tg) =>
    toggleValues[`${drawer.id}:${tg.key}`] ?? tg.defaultOn;

  const isPhone = formFactor === "phone";
  const isTablet = formFactor === "tablet";

  const panelStyle = {
    width: isPhone ? "100%" : isTablet ? "340px" : "360px",
    maxWidth: "100%",
    maxHeight: isPhone ? "55vh" : isTablet ? "100%" : "78vh",
    background: V.surf,
    color: V.ink,
    border: "1px solid " + V.outv,
    borderTop: "2px solid " + V.pri,
    borderRadius: isPhone ? `${V.rp} ${V.rp} 0 0` : V.rp,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    boxSizing: "border-box",
  };

  const body = (
    <section
      aria-label={`World HUD Drawer: ${drawer.label}`}
      data-archetype="world-hud-drawer"
      data-form-factor={formFactor}
      style={panelStyle}
    >
      {isPhone ? (
        <div
          aria-hidden="true"
          style={{
            display: "flex",
            justifyContent: "center",
            padding: "8px 0 4px",
          }}
        >
          <span
            style={{
              width: "36px",
              height: "4px",
              borderRadius: V.rs,
              background: V.outv,
            }}
          />
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 14px",
          borderBottom: "1px solid " + V.outv,
        }}
      >
        <Icon name={drawer.icon} size={18} style={{ color: V.pri }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            id="world-hud-drawer-title"
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-body, 14px)",
                lineHeight: "1.2",
                family: t.dfont,
              }),
              color: V.ink,
            }}
          >
            {drawer.label}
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
            {drawer.androidSource} · non-blocking HUD
          </div>
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close World HUD Drawer"
            style={{
              minWidth: "44px",
              minHeight: "44px",
              padding: "0 10px",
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
          const item = WORLD_HUD_DRAWERS[idx];
          if (item) setActiveId(item.id);
        }}
      >
        <TabList
          aria-label="World HUD Drawer variants"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            padding: "8px 14px",
            borderBottom: "1px solid " + V.outv,
            background: V.surf2,
          }}
        >
          {WORLD_HUD_DRAWERS.map((item, idx) => {
            const active = item.id === drawer.id;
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
            overflowY: "auto",
            padding: "12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <p
            style={{
              margin: 0,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.4",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            {drawer.summary}
          </p>

          {drawer.sliders.map((s) => {
            const val = getSliderVal(s);
            return (
              <label
                key={s.key}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                }}
              >
                <span
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.2",
                      family: t.font,
                    }),
                    color: V.ink,
                  }}
                >
                  <span>{s.label}</span>
                  <span style={{ color: V.pri }}>
                    {val}
                    {s.unit}
                  </span>
                </span>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={val}
                  aria-label={s.label}
                  onChange={(e) =>
                    setSliderValues((prev) => ({
                      ...prev,
                      [`${drawer.id}:${s.key}`]: Number(e.target.value),
                    }))
                  }
                  style={{
                    width: "100%",
                    minHeight: "24px",
                    accentColor: V.pri,
                  }}
                />
              </label>
            );
          })}

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {drawer.toggles.map((tg) => {
              const on = getToggleVal(tg);
              const labelId = `world-hud-toggle-${drawer.id}-${tg.key}-label`;
              const setToggle = (next) =>
                setToggleValues((prev) => ({
                  ...prev,
                  [`${drawer.id}:${tg.key}`]: next,
                }));
              return (
                <div
                  key={tg.key}
                  onClick={(e) => {
                    if (e.target.closest(".form-switch")) return;
                    setToggle(!on);
                  }}
                  style={{
                    minHeight: "44px",
                    padding: "0 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    border: "1px solid " + (on ? V.pri : V.outv),
                    borderRadius: V.rs,
                    background: V.surf2,
                    color: V.ink,
                    cursor: "pointer",
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.2",
                      family: t.font,
                    }),
                  }}
                >
                  <span id={labelId}>{tg.label}</span>
                  <FormSwitch
                    checked={on}
                    onChange={setToggle}
                    aria-labelledby={labelId}
                  />
                </div>
              );
            })}
          </div>
        </TabPanel>
      </TabGroup>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          padding: "10px 14px",
          borderTop: "1px solid " + V.outv,
          background: V.surf2,
        }}
      >
        <button
          type="button"
          onClick={() => {
            setSliderValues({});
            setToggleValues({});
          }}
          style={{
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
          RESET PRESET
        </button>
        <span
          style={{
            ...createTypographyStyle({
              weight: "500",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.2",
              family: t.font,
            }),
            color: V.ink2,
          }}
        >
          LIVE 3D PREVIEW ACTIVE
        </span>
      </div>
    </section>
  );

  if (inline) return isOpen ? body : null;

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={false}
      closeOnEscape={true}
      onClose={onClose}
      ariaLabelledby="world-hud-drawer-title"
    >
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 960,
          pointerEvents: "none",
          display: "flex",
          alignItems: isPhone ? "flex-end" : "stretch",
          justifyContent: isPhone ? "center" : "flex-end",
          padding: isPhone ? 0 : "12px",
        }}
      >
        <div style={{ pointerEvents: "auto" }}>{body}</div>
      </div>
    </AccessibleDialogPortal>
  );
}
