import { useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import SkipLink from "./SkipLink.jsx";
import MenuBar from "./MenuBar.jsx";
import Shell from "./Shell.jsx";
import ConsoleFrame from "./ConsoleFrame.jsx";
import StargateCommandFrame from "./StargateCommandFrame.jsx";
import FloatersDesktop from "./FloatersDesktop.jsx";
import SystemDialog from "./SystemDialog.jsx";
import Toast from "./Toast.jsx";
import BottomTabs from "./BottomTabs.jsx";
import TileNav from "./TileNav.jsx";
import XmbNav from "./XmbNav.jsx";
import ThemeStudio from "./ThemeStudio.jsx";
import { resolveChromeProfile } from "../theme/look.js";
import { useCallback, useMemo, useState } from "react";
import { ShellContext } from "../context/ShellContext.jsx";

// The React deliverable is the application itself, not the GitHub Pages
// presentation canvas. Device bezels, fake OS chrome and design pickers remain
// in docs/index.html; this root deliberately fills its host viewport.
export default function DeviceFrame({ showSkipLink = true } = {}) {
  const { state } = useAppStateContext();
  const { V, t, LK, isFloat, isConsole, isStargateConsole } = useTheme();
  const [themeStudioOpen, setThemeStudioOpen] = useState(false);
  const openThemeStudio = useCallback(() => setThemeStudioOpen(true), []);
  const shellValue = useMemo(() => ({ openThemeStudio }), [openThemeStudio]);

  const chromeProfile = resolveChromeProfile(state.layout, LK, V);
  const isCrt = LK?.card === "crt";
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
    ...(isCrt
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
    <ShellContext.Provider value={shellValue}>
      <div
        className="device-frame"
        id="app-root"
        data-layout={state.layout}
        data-card-look={LK?.card}
        data-head-look={LK?.head}
        data-chrome-profile={chromeProfile}
      >
        {showSkipLink ? <SkipLink /> : null}
        <div style={frameStyle}>
          <MenuBar />
          <div style={cfWrap} data-cf-wrap="true">
            {isConsole ? (
              <ConsoleFrame />
            ) : isStargateConsole ? (
              <StargateCommandFrame />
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
          <XmbNav />
          {themeStudioOpen ? (
            <ThemeStudio
              open={themeStudioOpen}
              onClose={() => setThemeStudioOpen(false)}
            />
          ) : null}
          {isCrt ? (
            // Subtle CRT screen treatment: tuned 8% scanlines and soft edge
            // vignette preserve >=4.5:1 text contrast across the viewport while
            // maintaining recessed CRT depth.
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
    </ShellContext.Provider>
  );
}
