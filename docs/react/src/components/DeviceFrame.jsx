import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import SkipLink from "./SkipLink.jsx";
import MenuBar from "./MenuBar.jsx";
import Shell from "./Shell.jsx";
import ConsoleFrame from "./ConsoleFrame.jsx";
import FloatersDesktop from "./FloatersDesktop.jsx";
import SystemDialog from "./SystemDialog.jsx";
import Toast from "./Toast.jsx";
import BottomTabs from "./BottomTabs.jsx";
import TileNav from "./TileNav.jsx";
import ThemeStudio from "./ThemeStudio.jsx";
import { useState } from "react";

// The React deliverable is the application itself, not the GitHub Pages
// presentation canvas. Device bezels, fake OS chrome and design pickers remain
// in docs/index.html; this root deliberately fills its host viewport.
export default function DeviceFrame() {
  const { state } = useApp();
  const { V, t, isFloat, isConsole } = useTheme();
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);

  const isPipboy = state.layout === "pipboy";
  const frameStyle = {
    position: "relative",
    overflow: "hidden",
    background: V.bg,
    color: V.ink,
    fontFamily: t.font,
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height: "100%",
    ...(isPipboy
      ? {
          border: "2px solid " + V.outv,
          borderRadius: V.rp || "2px",
          boxShadow:
            "inset 0 0 0 3px rgba(0,0,0,.62), inset 0 4px 14px rgba(0,0,0,.45)",
        }
      : null),
  };
  const cfWrap = {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
    position: "relative",
    display: "flex",
    overflow: "hidden",
    background: V.bg,
  };

  return (
    <div className="device-frame" id="app-root" data-layout={state.layout}>
      <SkipLink />
      <div style={frameStyle}>
        <MenuBar />
        <div style={cfWrap}>
          {isConsole ? (
            <ConsoleFrame />
          ) : isFloat ? (
            <FloatersDesktop />
          ) : (
            <Shell />
          )}
          <SystemDialog />
          <Toast />
        </div>
        <BottomTabs />
        <TileNav />
        <button
          type="button"
          onClick={() => setThemeStudioOpen(true)}
          aria-label="Open Theme Studio"
          title="Theme Studio"
          style={{
            position: "absolute",
            right: state.device === "desk" ? "16px" : "12px",
            top:
              state.device === "desk"
                ? "42px"
                : "calc(env(safe-area-inset-top, 0px) + 12px)",
            zIndex: 1800,
            width: "48px",
            height: "48px",
            borderRadius: "50%",
            border: "1px solid " + V.outv,
            background: V.pri,
            color: V.onpri || V.bg,
            boxShadow: "0 8px 24px rgba(0,0,0,.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "20px",
            cursor: "pointer",
          }}
        >
          ◈
        </button>
        <ThemeStudio
          open={themeStudioOpen}
          onClose={() => setThemeStudioOpen(false)}
        />
        {isPipboy ? (
          // Subtle CRT screen treatment for the Pip-Boy layout: tuned 8%
          // scanlines and soft edge vignette preserve >=4.5:1 text contrast
          // across the viewport while maintaining recessed CRT depth.
          <div
            aria-hidden="true"
            data-testid="pipboy-crt-overlay"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              zIndex: 300,
              backgroundImage:
                "repeating-linear-gradient(0deg, rgba(0,0,0,.08) 0 1px, transparent 1px 4px)",
              boxShadow:
                "inset 0 0 48px rgba(0,0,0,.22), inset 0 0 8px rgba(0,0,0,.20)",
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
