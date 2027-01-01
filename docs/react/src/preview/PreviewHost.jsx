import { useEffect, useState } from "react";
import {
  AppProvider,
  useAppActions,
  useAppStateContext,
} from "../context/AppContext.jsx";
import { ThemeProvider, useTheme } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import DeviceFrame from "../components/DeviceFrame.jsx";
import Heading from "../components/Heading.jsx";
import SkipLink from "../components/SkipLink.jsx";
import LiveRegionAnnouncer from "../components/LiveRegionAnnouncer.jsx";
import { GlobalErrorBoundary } from "../components/StateBlock.jsx";
import { PhototoolsDrawer } from "../components/WorldHudDrawerShell.jsx";
import CreativeStudioSheet from "../components/CreativeStudioSheet.jsx";
import CommerceConfirmationModal from "../components/CommerceConfirmationModal.jsx";
import ContentReaderSheet from "../components/ContentReaderSheet.jsx";
import WearableStatePreview from "./WearableStatePreview.jsx";
import { CANONICAL_ROUTES, DEVICES } from "../theme/constants.js";
import { LAYOUTS, PRIMARY_LAYOUT_KEYS } from "../theme/layouts.js";
import { FAMILIES, PALETTES } from "../theme/palettes.js";
import { DIALOGS } from "../theme/dialogs.js";

const DEVICE_KEYS = ["ios", "and", "flip", "fold", "tab", "desk"];
const DIALOG_KEYS = Object.keys(DIALOGS);
const OVERLAY_ARCHETYPES = [
  { id: "world-hud-drawer", label: "World HUD Drawer" },
  { id: "creative-studio-sheet", label: "Creative Studio Sheet" },
  { id: "commerce-confirmation-modal", label: "Commerce Modal" },
  { id: "content-reader-sheet", label: "Content Reader Sheet" },
];

function layoutDisplayLabel(key) {
  if (key === "lcars") return "Sweep Console";
  return LAYOUTS[key]?.name || key;
}

function overlayFormFactor(deviceKey) {
  if (deviceKey === "desk") return "desktop";
  if (deviceKey === "tab" || deviceKey === "fold") return "tablet";
  return "phone";
}

function PreviewShell() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t } = useTheme();
  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 900 : true
  );
  const [activeArchetype, setActiveArchetype] = useState(null);
  const [wearablePreviewOpen, setWearablePreviewOpen] = useState(false);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 900) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const lockedDevice = state.deviceOverride
    ? DEVICES[state.deviceOverride]
    : null;
  const formFactor = overlayFormFactor(state.device);

  const sectionHeadingStyle = {
    fontSize: "var(--ktheme-font-size-micro, 10px)",
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: "0.2em",
    textTransform: "uppercase",
    color: V.ink2,
    marginBottom: "8px",
  };

  const panelStyle = {
    border: "1px solid " + V.outv,
    borderRadius: "8px",
    padding: "12px",
    background: V.surf,
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  };

  const pillButtonStyle = (active) => ({
    padding: "6px 9px",
    border: "1px solid " + (active ? V.pri : V.outv),
    borderRadius: V.rs,
    background: active ? V.pri : V.bg,
    color: active ? V.onpri : V.ink,
    fontFamily: t.font,
    fontSize: "var(--ktheme-font-size-micro, 11px)",
    fontWeight: active ? 700 : 500,
    cursor: "pointer",
    textAlign: "left",
    lineHeight: 1.2,
  });

  const stageWrapStyle = {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    display: "flex",
    alignItems: lockedDevice ? "center" : "stretch",
    justifyContent: lockedDevice ? "center" : "stretch",
    overflow: "auto",
    background: V.bg,
    padding: lockedDevice ? "16px" : "0",
  };

  const frameBoxStyle = lockedDevice
    ? {
        width: `${lockedDevice.w}px`,
        height: `${lockedDevice.h}px`,
        maxWidth: "100%",
        maxHeight: "100%",
        border: "1px solid " + V.outv,
        borderRadius: V.rl,
        overflow: "hidden",
        flexShrink: 0,
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
      }
    : {
        width: "100%",
        height: "100%",
        minWidth: 0,
        minHeight: 0,
        display: "flex",
      };

  const releaseLinkStyle = {
    color: V.pri,
    textDecoration: "underline",
    display: "inline-flex",
    alignItems: "center",
    minHeight: "24px",
    minWidth: "24px",
  };

  return (
    <div
      data-preview-shell="true"
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        background: V.bg,
        color: V.ink,
        fontFamily: t.font,
        overflow: "hidden",
      }}
    >
      <SkipLink />
      <header
        aria-label="Linkpoint Design Reference Header"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          padding: "8px 14px",
          background: V.surf,
          borderBottom: "1px solid " + V.outv,
          color: V.ink,
          fontSize: "var(--ktheme-font-size-small, 12px)",
          flexShrink: 0,
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            flexWrap: "wrap",
          }}
        >
          <Heading level={1} style={{ fontWeight: 700, color: V.ink }}>
            Linkpoint Design Reference
          </Heading>
          <span aria-hidden="true" style={{ color: V.ink2 }}>
            ·
          </span>
          <nav
            aria-label="Release links"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <a
              href="https://github.com/Kaleaon/Linkpoint-Android/releases/tag/v2.0.0.11"
              style={releaseLinkStyle}
            >
              v2.0.0.11 (Android)
            </a>
            <span aria-hidden="true" style={{ color: V.ink2 }}>
              ·
            </span>
            <a
              href="https://github.com/Kaleaon/Linkpoint-Android/releases"
              style={releaseLinkStyle}
            >
              All releases
            </a>
          </nav>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            aria-pressed={wearablePreviewOpen}
            onClick={() => setWearablePreviewOpen((prev) => !prev)}
            style={pillButtonStyle(wearablePreviewOpen)}
          >
            {wearablePreviewOpen ? "App Preview" : "Wearable States"}
          </button>
          <button
            type="button"
            aria-expanded={drawerOpen}
            aria-controls="preview-inspector-sidebar"
            onClick={() => setDrawerOpen((prev) => !prev)}
            style={pillButtonStyle(drawerOpen)}
          >
            {drawerOpen ? "Hide Inspector" : "Preview Inspector"}
          </button>
        </div>
      </header>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          display: "flex",
          overflow: "hidden",
        }}
      >
        <div style={stageWrapStyle}>
          {wearablePreviewOpen ? (
            <WearableStatePreview />
          ) : (
            <div style={frameBoxStyle}>
              <DeviceFrame showSkipLink={false} />
            </div>
          )}
        </div>

        {drawerOpen ? (
          <aside
            id="preview-inspector-sidebar"
            className="sidepanels"
            aria-label="Design System Preview Controls"
            style={{
              width: "320px",
              maxWidth: "85vw",
              flexShrink: 0,
              borderLeft: "1px solid " + V.outv,
              background: V.bg,
              padding: "12px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <section className="pnl" style={panelStyle}>
              <Heading level={2} className="pnlh" style={sectionHeadingStyle}>
                Form Factor
              </Heading>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                <button
                  type="button"
                  aria-pressed={!state.deviceOverride}
                  onClick={() => actions.setDeviceOverride(null)}
                  style={pillButtonStyle(!state.deviceOverride)}
                >
                  Auto ({DEVICES[state.device]?.name || state.device})
                </button>
                {DEVICE_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={state.deviceOverride === key}
                    onClick={() => actions.setDeviceOverride(key)}
                    style={pillButtonStyle(state.deviceOverride === key)}
                  >
                    {DEVICES[key].name}
                  </button>
                ))}
              </div>
            </section>

            <section className="pnl" style={panelStyle}>
              <Heading level={2} className="pnlh" style={sectionHeadingStyle}>
                Layout Pack ({PRIMARY_LAYOUT_KEYS.length})
              </Heading>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {PRIMARY_LAYOUT_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={state.layout === key}
                    onClick={() => actions.setLayout(key)}
                    style={pillButtonStyle(state.layout === key)}
                  >
                    {layoutDisplayLabel(key)}
                  </button>
                ))}
              </div>
            </section>

            <section className="pnl" style={panelStyle}>
              <Heading level={2} className="pnlh" style={sectionHeadingStyle}>
                Colour Pack ({Object.keys(PALETTES).length})
              </Heading>
              {FAMILIES.map((family) => (
                <div
                  key={family.name}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "5px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "var(--ktheme-font-size-micro, 10px)",
                      color: V.ink2,
                      letterSpacing: "0.14em",
                    }}
                  >
                    {family.name}
                  </div>
                  <div
                    style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}
                  >
                    {family.keys.map((pKey) => (
                      <button
                        key={pKey}
                        type="button"
                        aria-pressed={state.palette === pKey}
                        onClick={() => actions.setPalette(pKey)}
                        style={pillButtonStyle(state.palette === pKey)}
                      >
                        {PALETTES[pKey]?.name || pKey}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            <section className="pnl" style={panelStyle}>
              <Heading level={2} className="pnlh" style={sectionHeadingStyle}>
                System Dialogs ({DIALOG_KEYS.length})
              </Heading>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {DIALOG_KEYS.map((dlgKey) => (
                  <button
                    key={dlgKey}
                    type="button"
                    className="tag"
                    aria-pressed={state.dialog === dlgKey}
                    onClick={() => actions.setDialog(dlgKey)}
                    style={pillButtonStyle(state.dialog === dlgKey)}
                  >
                    {dlgKey}
                  </button>
                ))}
              </div>
            </section>

            <section className="pnl" style={panelStyle}>
              <Heading level={2} className="pnlh" style={sectionHeadingStyle}>
                Overlay Archetypes (4 · 22 Overlays)
              </Heading>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {OVERLAY_ARCHETYPES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={activeArchetype === item.id}
                    onClick={() => setActiveArchetype(item.id)}
                    style={pillButtonStyle(activeArchetype === item.id)}
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={state.screen === "Teleport"}
                  onClick={() => actions.setScreen("Teleport")}
                  style={pillButtonStyle(state.screen === "Teleport")}
                >
                  Teleport Recovery
                </button>
              </div>
            </section>

            <section className="pnl" style={panelStyle}>
              <Heading level={2} className="pnlh" style={sectionHeadingStyle}>
                Canonical Screens ({CANONICAL_ROUTES.length})
              </Heading>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                {CANONICAL_ROUTES.map((route) => (
                  <button
                    key={route}
                    type="button"
                    aria-pressed={state.screen === route}
                    onClick={() => actions.setScreen(route)}
                    style={pillButtonStyle(state.screen === route)}
                  >
                    {route}
                  </button>
                ))}
              </div>
            </section>
          </aside>
        ) : null}
      </div>

      {activeArchetype === "world-hud-drawer" ? (
        <PhototoolsDrawer
          isOpen={true}
          onClose={() => setActiveArchetype(null)}
        />
      ) : null}
      {activeArchetype === "creative-studio-sheet" ? (
        <CreativeStudioSheet
          isOpen={true}
          formFactor={formFactor}
          onClose={() => setActiveArchetype(null)}
        />
      ) : null}
      {activeArchetype === "commerce-confirmation-modal" ? (
        <CommerceConfirmationModal
          isOpen={true}
          formFactor={formFactor}
          onClose={() => setActiveArchetype(null)}
        />
      ) : null}
      {activeArchetype === "content-reader-sheet" ? (
        <ContentReaderSheet
          isOpen={true}
          formFactor={formFactor}
          onClose={() => setActiveArchetype(null)}
        />
      ) : null}
    </div>
  );
}

export default function PreviewHost() {
  return (
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>
          <LiveRegionAnnouncer />
          <GlobalErrorBoundary>
            <PreviewShell />
          </GlobalErrorBoundary>
        </ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}
