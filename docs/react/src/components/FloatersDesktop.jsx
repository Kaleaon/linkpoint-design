import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useAppActions,
  useAppStateContext,
  useInteraction,
} from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  clampFloaterRectWithBounds,
  getFloaterWorkspaceBoundsFromElement,
} from "../hooks/useAppState.js";
import FormInput from "./FormInput.jsx";
import { resolveLayout } from "../theme/layouts.js";
import { resolvePalette } from "../theme/palettes.js";
import { FLOATERS, FBAR, CBTN, getScreenMeta } from "../theme/constants.js";
import {
  LOCAL_MSGS,
  RADAR_AVATARS,
  FRIEND_ROWS,
  INVENTORY_SOURCE,
  REGIONS,
  buildCards,
} from "../data/content.js";
import Icon from "./Icon.jsx";
import Heading from "./Heading.jsx";
import { parShift } from "./ConsoleFrame.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import RadialPieMenu, { RADIAL_PIE_GEOMETRY } from "./RadialPieMenu.jsx";
import KInteractive, { KButton } from "./KInteractive.jsx";
import DirectionalPad from "./DirectionalPad.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import FloaterWindow from "./FloaterWindow.jsx";
import ScreenBody from "./ScreenBody.jsx";
import {
  resolveChromeProfile,
  resolveTactileBevelStyle,
  stargateChamferStyle,
  stargateDesktopControlStyle,
  stargateTaskbarControlStyle,
} from "../theme/look.js";

const EMPTY_ROWS = [];

const SR_ONLY_STYLE = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};

const DesktopScene = memo(function DesktopScene({
  V,
  t,
  LK,
  ink,
  isSweepDesk,
  isStargateDesk,
  layoutId,
  reducedMotion,
  cCam,
  menuOpen,
  showCamHud,
  setShowCamHud,
  openPieMenu,
  actions,
}) {
  const { cHdg, cPitch, cDrag } = useInteraction();

  const flScene = {
    position: "absolute",
    inset: 0,
    overflow: "hidden",
    cursor: cDrag ? "grabbing" : "grab",
    background:
      "linear-gradient(180deg," +
      V.sky1 +
      " 0%," +
      V.sky2 +
      " 52%," +
      V.gnd +
      " 52%," +
      V.gnd2 +
      " 100%)",
  };
  const par = reducedMotion ? { x: 0, y: 0 } : parShift(cHdg, cPitch);
  const flHorizon = {
    position: "absolute",
    inset: "-20% -40%",
    transform:
      "translate(" + par.x.toFixed(1) + "px," + par.y.toFixed(1) + "px)",
    transition: reducedMotion || cDrag ? "none" : "transform .35s ease-out",
    opacity: 0.45,
    backgroundImage:
      "repeating-linear-gradient(90deg," +
      V.outv +
      " 0 1px,transparent 1px 104px)",
  };
  const flHillFar = {
    position: "absolute",
    left: "calc(-20% + " + (par.x * 0.45).toFixed(1) + "px)",
    bottom: "34%",
    width: "140%",
    height: "110px",
    background: V.surf,
    clipPath:
      "polygon(0 100%,14% 38%,31% 62%,52% 12%,74% 54%,100% 30%,100% 100%)",
    transform: "translateY(" + (par.y * 0.5).toFixed(1) + "px)",
    transition:
      reducedMotion || cDrag
        ? "none"
        : "left .35s ease-out, transform .35s ease-out",
  };
  const flHillNear = {
    position: "absolute",
    left: "calc(-10% + " + par.x.toFixed(1) + "px)",
    bottom: "37%",
    width: "120%",
    height: "80px",
    background: V.gnd2,
    opacity: 0.9,
    clipPath: "polygon(0 100%,18% 44%,44% 70%,68% 22%,100% 58%,100% 100%)",
    transform: "translateY(" + par.y.toFixed(1) + "px)",
    transition:
      reducedMotion || cDrag
        ? "none"
        : "left .35s ease-out, transform .35s ease-out",
  };
  const flAvatar = {
    position: "absolute",
    left: "50%",
    top: "55%",
    width: "14px",
    height: "34px",
    marginLeft: "-7px",
    background: V.pri,
    borderRadius: "7px",
  };
  const flAvatarShadow = {
    position: "absolute",
    left: "50%",
    top: "55%",
    width: "62px",
    height: "10px",
    margin: "26px 0 0 -31px",
    background: "rgba(0,0,0,.36)",
    borderRadius: "50%",
  };
  const regionRead =
    "HELIOTROPE · 128,64,42 · HDG " +
    String(Math.round(((cHdg % 360) + 360) % 360)).padStart(3, "0") +
    "° " +
    (cPitch > 2 ? "DN" : cPitch < -2 ? "UP" : "LVL");

  return (
    <div
      tabIndex={0}
      aria-label="Desktop 3D Scene — Heliotrope Land"
      onMouseDown={actions.sceneDown}
      onMouseMove={actions.sceneMove}
      onMouseUp={actions.sceneUp}
      onMouseLeave={actions.sceneUp}
      onClick={() => menuOpen && actions.setMenu(null)}
      onContextMenu={(e) =>
        openPieMenu({ name: "Heliotrope Land", type: "parcel" }, e)
      }
      onKeyDown={(e) => {
        if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
          openPieMenu({ name: "Heliotrope Land", type: "parcel" }, e);
        }
      }}
      style={flScene}
    >
      <div style={flHorizon} />
      <div style={flHillFar} />
      <div style={flHillNear} />
      <div style={flAvatar} />
      <div style={flAvatarShadow} />
      <div
        style={{
          position: "absolute",
          left: "14px",
          bottom: "52px",
          display: "flex",
          alignItems: "center",
          gap: "6px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: "24px",
            padding: "0 11px",
            background: V.surf,
            color: V.ink2,
            ...createTypographyStyle({
              weight: "500",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".08em",
            borderLeft: "5px solid " + V.sec2,
          }}
        >
          {regionRead}
        </div>
        <KButton
          data-testid="desktop-scene-context-trigger"
          label="Open scene context menu for Heliotrope Land"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) =>
            openPieMenu({ name: "Heliotrope Land", type: "parcel" }, e)
          }
          style={{
            height: "24px",
            minHeight:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            padding: "0 9px",
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            background: V.surf,
            color: V.pri,
            border: "1px solid " + V.outv,
            borderRadius: isSweepDesk ? "999px" : V.rs,
            ...(isStargateDesk
              ? stargateDesktopControlStyle(V, {
                  layoutId: layoutId || "stargate",
                  LK,
                  variant: "compact",
                  borderColor: V.pri || V.outv,
                })
              : null),
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".08em",
          }}
        >
          <Icon name="crosshair" size={12} />
          <span>SCENE MENU</span>
        </KButton>
      </div>

      {/* Firestorm Camera & Orbit HUD Overlay */}
      {showCamHud && (
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            right: "16px",
            bottom: "52px",
            padding: "8px",
            background: V.surf,
            border:
              (isSweepDesk ? "2px solid " : "1px solid ") +
              (isSweepDesk || isStargateDesk ? V.pri : V.outv),
            borderRadius: isSweepDesk ? "18px" : V.rp,
            ...(isStargateDesk
              ? stargateChamferStyle(V, {
                  layoutId,
                  LK,
                  variant: "hud",
                })
              : null),
            boxShadow:
              isSweepDesk || layoutId === "metro"
                ? "none"
                : "0 12px 32px rgba(0,0,0,0.5)",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            zIndex: V.z?.dock ?? "var(--ktheme-z-dock, 20)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              borderBottom: "1px solid " + V.outv,
              paddingBottom: "4px",
            }}
          >
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CAMERA CONTROLS
            </span>
            <KInteractive
              as="button"
              onClick={() => setShowCamHud(false)}
              label="Close Camera HUD"
              aria-label="Close Camera HUD"
              style={{
                width:
                  V.touchTargetMinDesktop ||
                  "var(--ktheme-touch-target-min-desktop, 24px)",
                height:
                  V.touchTargetMinDesktop ||
                  "var(--ktheme-touch-target-min-desktop, 24px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: V.ink2,
                ...(isStargateDesk
                  ? stargateDesktopControlStyle(V, {
                      layoutId: layoutId || "stargate",
                      LK,
                      variant: "compact",
                      borderColor: V.outv,
                    })
                  : null),
                fontSize: "var(--ktheme-font-size-small, 12px)",
                lineHeight: 1,
              }}
            >
              &times;
            </KInteractive>
          </div>
          <DirectionalPad
            round={isSweepDesk}
            groupLabel="Camera orbit controls"
            testIdPrefix="desktop-camera-pad"
            gap="3px"
            onUp={() => actions.orbitCamera(0, -10)}
            onDown={() => actions.orbitCamera(0, 10)}
            onLeft={() => actions.orbitCamera(-15, 0)}
            onRight={() => actions.orbitCamera(15, 0)}
            onReset={() => actions.resetCamera()}
            labels={{
              up: "Orbit Up",
              down: "Orbit Down",
              left: "Orbit Left",
              right: "Orbit Right",
              reset: "Reset View",
            }}
            style={{ justifyContent: "center" }}
          />
          <KInteractive
            as="button"
            onClick={() => {
              actions.cHold("cam");
            }}
            label="Toggle Mode"
            aria-label="Toggle Mode"
            style={{
              minHeight:
                V.touchTargetMinDesktop ||
                "var(--ktheme-touch-target-min-desktop, 24px)",
              height:
                V.touchTargetMinDesktop ||
                "var(--ktheme-touch-target-min-desktop, 24px)",
              width: "100%",
              background: V.pri,
              border: "1px solid " + V.pri,
              color: ink(V.pri, [V.bg, V.onpri, V.ink]),
              borderRadius: isSweepDesk ? "999px" : V.rs,
              ...(isStargateDesk
                ? stargateTaskbarControlStyle(V, {
                    layoutId,
                    LK,
                    variant: "compact",
                  })
                : null),
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
            }}
          >
            {cCam === "ORBIT" ? "ORB" : "LOOK"}
          </KInteractive>
        </div>
      )}
    </div>
  );
});

const FloaterLayer = memo(function FloaterLayer({
  openFloaters,
  workspaceBounds,
  activeScreen,
  flZ,
  flShade,
  fBody,
  titleBarHeight,
  isTitlebarChrome,
  isSweepDesk,
  isStargateDesk,
  layoutId,
  highContrast = false,
  disabled = false,
  V,
  t,
  LK,
  ink,
  actions,
}) {
  const { flRect } = useInteraction();

  return openFloaters.map((f) => {
    const r = clampFloaterRectWithBounds(flRect[f.id] || f, workspaceBounds);
    const isActive = f.id === activeScreen;
    const isTopZ = flZ[flZ.length - 1] === f.id;
    const isShaded = !!flShade?.[f.id];
    const rows = isActive || isShaded ? null : fBody[f.id] || EMPTY_ROWS;
    return (
      <FloaterWindow
        key={f.id}
        floater={f}
        rect={r}
        isActive={isActive}
        isTopZ={isTopZ}
        isShaded={isShaded}
        zIndexOffset={Math.max(0, flZ.indexOf(f.id))}
        rows={rows}
        titleBarHeight={titleBarHeight}
        isTitlebarChrome={isTitlebarChrome}
        isSweepDesk={isSweepDesk}
        isStargateDesk={isStargateDesk}
        layoutId={layoutId}
        highContrast={highContrast}
        disabled={disabled}
        V={V}
        t={t}
        LK={LK}
        ink={ink}
        actions={actions}
      />
    );
  });
});

// Ported from the `isFloat` block: desktop SL isn't a screen stack, it's N
// resizable windows over one scene (the `FLOATERS` window model — position,
// size, z-order and minimise all live in state). The currently-focused
// floater's real interactive screen content is overlaid on top of its
// window chrome via `shellStyle`; every other open floater just shows a
// read-only preview list built from the same data (`FBODY` in the source).
export default function FloatersDesktop({
  highContrast = false,
  disabled = false,
} = {}) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK, ink, isSweepDesk, isStargateDesk } = useTheme();
  const isTitlebarChrome = LK?.head === "titlebar";
  const isSkeuomorphDesk =
    resolveChromeProfile(state.layout, LK, V) === "SKEUOMORPH";
  const effectiveHighContrast = Boolean(highContrast || V?.highContrast);
  const effectiveDisabled = Boolean(disabled);
  const retroTitleBarH = isTitlebarChrome ? 32 : FBAR;
  const reducedMotion = usePrefersReducedMotion();
  const [quickMsg, setQuickMsg] = useState("");
  const [showCamHud, setShowCamHud] = useState(true);
  const [pieMenu, setPieMenu] = useState(null);
  const workspaceRef = useRef(null);
  const [workspaceBounds, setWorkspaceBounds] = useState(() =>
    getFloaterWorkspaceBoundsFromElement(null)
  );

  useEffect(() => {
    const el = workspaceRef.current;
    const syncBounds = () => {
      const next = getFloaterWorkspaceBoundsFromElement(el);
      setWorkspaceBounds((prev) =>
        prev.w === next.w && prev.h === next.h ? prev : next
      );
    };
    syncBounds();
    if (typeof ResizeObserver !== "undefined" && el) {
      const observer = new ResizeObserver(syncBounds);
      observer.observe(el);
      return () => observer.disconnect();
    }
    if (typeof window !== "undefined") {
      window.addEventListener("resize", syncBounds);
      return () => window.removeEventListener("resize", syncBounds);
    }
    return undefined;
  }, []);

  const openPieMenu = useCallback((target, e) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget?.getBoundingClientRect?.();
    const rawX =
      e.clientX ||
      (rect && rect.width > 0
        ? rect.left + rect.width / 2
        : window.innerWidth / 2);
    const rawY =
      e.clientY ||
      (rect && rect.height > 0
        ? rect.top + rect.height / 2
        : window.innerHeight / 2);
    const margin = RADIAL_PIE_GEOMETRY.safeMargin;
    setPieMenu({
      target,
      x: Math.max(margin, Math.min(window.innerWidth - margin, rawX)),
      y: Math.max(margin, Math.min(window.innerHeight - margin, rawY)),
    });
  }, []);

  const handlePieSelect = (actionId, target) => {
    setPieMenu(null);
    if (actionId === "touch") actions.notify(`Touched ${target.name}`);
    else if (actionId === "pay") {
      const currentBalance =
        typeof state.lindenBalance === "number" ? state.lindenBalance : 4250;
      actions.setDialog({
        icon: "banknote",
        kind: "PAY L$",
        title: `Pay ${target.name}`,
        body: `Enter L$ amount to transfer.`,
        meta: `Current Balance: L$ ${currentBalance.toLocaleString("en-US")}`,
        buttons: [
          { label: "CANCEL" },
          {
            label: "PAY L$ 50",
            primary: true,
            pick: () => {
              if (currentBalance >= 50) {
                actions.setLindenBalance((b) => Math.max(0, b - 50));
                actions.notify(`Paid L$ 50 to ${target.name}`);
              } else {
                actions.notify("Insufficient L$ balance");
              }
            },
          },
        ],
      });
    } else if (actionId === "profile") {
      actions.setScreen("Profile");
      actions.notify(`Opened profile: ${target.name}`);
    } else if (actionId === "mute") actions.notify(`Muted ${target.name}`);
    else if (actionId === "inspect") {
      actions.setScreen("Objects");
      actions.setTab("Objects", "INSPECT");
    } else if (actionId === "track")
      actions.notify(`Tracking beacon placed on ${target.name}`);
    else if (actionId === "take")
      actions.notify(`Took ${target.name} into inventory`);
    else if (actionId === "sit") {
      actions.cHold("sit");
      actions.notify(`Sitting on ${target.name}`);
    }
  };

  const cardsByScreen = useMemo(
    () =>
      buildCards({
        state,
        actions,
        layoutName: resolveLayout(state.layout).name,
        paletteName: resolvePalette(state.palette).name,
      }),
    [
      state.layout,
      state.palette,
      state.dismissed,
      state.toggles,
      state.pinned,
      state.dense,
      state.prefs,
      state.cacheCleared,
      actions,
    ]
  );
  const fBody = useMemo(
    () =>
      buildFBody(
        {
          invOpen: state.invOpen,
          offlineRunning: state.offlineRunning,
          offlineUser: state.offlineUser,
          oarRegionName: state.oarRegionName,
          consoleLogs: state.consoleLogs,
        },
        cardsByScreen
      ),
    [
      state.invOpen,
      state.offlineRunning,
      state.offlineUser,
      state.oarRegionName,
      state.consoleLogs,
      cardsByScreen,
    ]
  );

  const openFloaters = useMemo(
    () => FLOATERS.filter((f) => state.flOpen[f.id] && !state.flMin[f.id]),
    [state.flOpen, state.flMin]
  );
  const hasActiveFloater = openFloaters.some((f) => f.id === state.screen);
  const screenMeta = getScreenMeta(state.screen);
  const isOverlayScreen = screenMeta?.desktopMode === "overlay";

  const handleReturnFromOverlay = () => {
    if (typeof actions.returnFromOverlay === "function") {
      actions.returnFromOverlay();
    } else {
      actions.setScreen("Chat");
    }
  };

  const sendQuickChat = (e) => {
    e?.preventDefault();
    if (!quickMsg.trim()) return;
    actions.dispatchIntent("QUICK_CHAT_SUBMIT", { message: quickMsg.trim() });
    setQuickMsg("");
  };

  return (
    <div
      ref={workspaceRef}
      data-floater-workspace="true"
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: V.bg,
      }}
    >
      <main
        id="main-content"
        tabIndex={-1}
        aria-label="Main Content"
        style={{
          position: "absolute",
          inset: 0,
          overflow: "hidden",
        }}
      >
        {!hasActiveFloater && (
          <Heading level={1} className="sr-only" style={SR_ONLY_STYLE}>
            {screenMeta?.label || state.screen || "Linkpoint Desktop Workspace"}
          </Heading>
        )}
        <DesktopScene
          V={V}
          t={t}
          LK={LK}
          ink={ink}
          isSweepDesk={isSweepDesk}
          isStargateDesk={isStargateDesk}
          layoutId={state.layout}
          reducedMotion={reducedMotion}
          cCam={state.cCam}
          menuOpen={Boolean(state.menu)}
          showCamHud={showCamHud}
          setShowCamHud={setShowCamHud}
          openPieMenu={openPieMenu}
          actions={actions}
        />

        <FloaterLayer
          openFloaters={openFloaters}
          workspaceBounds={workspaceBounds}
          activeScreen={state.screen}
          flZ={state.flZ}
          flShade={state.flShade}
          fBody={fBody}
          titleBarHeight={retroTitleBarH}
          isTitlebarChrome={isTitlebarChrome}
          isSweepDesk={isSweepDesk}
          isStargateDesk={isStargateDesk}
          layoutId={state.layout}
          highContrast={effectiveHighContrast}
          disabled={effectiveDisabled}
          V={V}
          t={t}
          LK={LK}
          ink={ink}
          actions={actions}
        />
      </main>

      {isOverlayScreen ? (
        <AccessibleDialogPortal
          isOpen={true}
          isModal={true}
          onClose={handleReturnFromOverlay}
          ariaLabel={`${screenMeta?.label || state.screen} Overlay`}
          role="dialog"
        >
          <div
            data-testid="desktop-screen-overlay"
            style={{
              position: "fixed",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "24px 16px",
              background: "rgba(0, 0, 0, 0.58)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              zIndex: V.z?.modal ?? "var(--ktheme-z-modal, 120)",
            }}
          >
            <div
              style={{
                width: "min(460px, calc(100vw - 32px))",
                maxHeight: "calc(100vh - 64px)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                background: V.bg,
                color: V.ink,
                border: "1px solid " + V.pri,
                borderRadius: isSweepDesk ? "16px" : V.rp,
                ...(isStargateDesk
                  ? stargateChamferStyle(V, {
                      layoutId: state.layout,
                      LK,
                      variant: "frame",
                    })
                  : null),
                boxShadow: "0 18px 48px rgba(0, 0, 0, 0.55)",
              }}
            >
              <div
                style={{
                  flex: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  minHeight: "40px",
                  padding: "6px 12px",
                  background: V.surf,
                  borderBottom: "1px solid " + V.outv,
                }}
              >
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    letterSpacing: ".14em",
                    textTransform: "uppercase",
                    color: V.pri,
                  }}
                >
                  {screenMeta?.label || state.screen}
                </span>
                <KInteractive
                  as="button"
                  label="Return to Workspace"
                  onClick={handleReturnFromOverlay}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    minHeight: "28px",
                    padding: "0 10px",
                    background: V.surf2 || V.bg,
                    color: V.ink,
                    border: "1px solid " + V.outv,
                    borderRadius: isSweepDesk ? "999px" : V.rs,
                    ...(isStargateDesk
                      ? stargateTaskbarControlStyle(V, {
                          layoutId: state.layout,
                          LK,
                          variant: "compact",
                        })
                      : null),
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    letterSpacing: ".1em",
                    cursor: "pointer",
                  }}
                >
                  <span>RETURN TO WORKSPACE</span>
                  <span aria-hidden="true">&times;</span>
                </KInteractive>
              </div>
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: "flex",
                  overflow: "hidden",
                }}
              >
                <ScreenBody as="div" />
              </div>
            </div>
          </div>
        </AccessibleDialogPortal>
      ) : null}
      {/* Firestorm Desktop Taskbar & Nearby Quick-Chat Dock */}
      <footer
        aria-label="Desktop Taskbar"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "40px",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "0 8px",
          background: V.surf,
          borderTop:
            (isSweepDesk || isStargateDesk ? "2px solid " : "1px solid ") +
            (isSweepDesk || isStargateDesk ? V.pri : V.outv),
          zIndex: V.z?.taskbar ?? "var(--ktheme-z-taskbar, 50)",
        }}
      >
        {/* Persistent Firestorm Nearby Quick Chat Input Bar */}
        <form
          onSubmit={sendQuickChat}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            minWidth: "260px",
            maxWidth: "340px",
          }}
        >
          <div style={{ position: "relative", flex: 1 }}>
            <FormInput
              type="text"
              aria-label="Nearby chat message"
              value={quickMsg}
              onChange={(e) => setQuickMsg(e.target.value)}
              placeholder="Nearby Chat..."
              style={{
                width: "100%",
                height: "26px",
                padding: "0 8px",
                background: V.bg,
                color: V.ink,
                border: "1px solid " + V.outv,
                borderRadius: isSweepDesk ? "999px" : V.rs,
                ...(isStargateDesk
                  ? stargateTaskbarControlStyle(V, {
                      layoutId: state.layout,
                      LK,
                      variant: "compact",
                    })
                  : null),
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
              }}
            />
          </div>
          <button
            type="submit"
            style={{
              height: "26px",
              padding: "0 10px",
              background: V.pri,
              color: ink(V.pri, [V.bg, V.onpri, V.ink]),
              border: "none",
              borderRadius: isSweepDesk ? "999px" : V.rs,
              ...(isStargateDesk
                ? stargateTaskbarControlStyle(V, {
                    layoutId: state.layout,
                    LK,
                    variant: "compact",
                  })
                : null),
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".12em",
              cursor: "pointer",
              flex: "none",
            }}
          >
            SAY
          </button>
        </form>

        <div
          style={{
            width: "1px",
            height: "20px",
            background: V.outv,
            margin: "0 2px",
          }}
        />

        {FLOATERS.filter((f) => state.flOpen[f.id]).map((f) => {
          const min = !!state.flMin[f.id];
          const act = f.id === state.screen && !min;
          const isTaskbarDisabled = Boolean(effectiveDisabled || f.disabled);
          const skeuoTaskbarBevel = isSkeuomorphDesk
            ? resolveTactileBevelStyle({
                polarity: act ? "sunken" : "raised",
                V,
                highContrast: effectiveHighContrast,
                disabled: isTaskbarDisabled,
              })
            : null;
          return (
            <KInteractive
              as="button"
              key={f.id}
              id={`taskbar-btn-${f.id}`}
              label={f.title}
              aria-pressed={act}
              disabled={isTaskbarDisabled}
              aria-disabled={isTaskbarDisabled || undefined}
              data-tactile-bevel={
                skeuoTaskbarBevel ? skeuoTaskbarBevel.polarity : undefined
              }
              onClick={() => {
                if (isTaskbarDisabled) return;
                actions.dispatchIntent("FLOATER_TOGGLE", { id: f.id });
              }}
              aria-label={f.title}
              onKeyDown={(e) => {
                if (isTaskbarDisabled) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.dispatchIntent("FLOATER_TOGGLE", { id: f.id });
                }
              }}
              style={{
                flex: "none",
                height: "26px",
                display: "flex",
                alignItems: "center",
                padding: "0 10px",
                cursor: isTaskbarDisabled ? "not-allowed" : "pointer",
                backgroundColor: act ? V.pri : min ? "transparent" : V.surf2,
                color: act ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink2,
                border: "1px solid " + (min ? V.outv : "transparent"),
                borderRadius: isSweepDesk ? "999px" : V.rs,
                ...(skeuoTaskbarBevel
                  ? {
                      border: `${skeuoTaskbarBevel.rimWidth}px solid ${
                        act ? V.pri : V.outv
                      }`,
                      borderRadius: V.rControl || V.rs || "10px",
                      backgroundImage: skeuoTaskbarBevel.backgroundImage,
                      boxShadow: skeuoTaskbarBevel.boxShadow,
                    }
                  : null),
                ...(isStargateDesk
                  ? stargateTaskbarControlStyle(V, {
                      layoutId: state.layout,
                      LK,
                      variant: "compact",
                      active: act,
                    })
                  : null),
                ...(isTaskbarDisabled ? { opacity: 0.55 } : null),
                ...createTypographyStyle({
                  weight: isSweepDesk || isStargateDesk ? "700" : "500",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: isSweepDesk || isStargateDesk ? t.dfont : t.font,
                }),
                letterSpacing:
                  isSweepDesk || isStargateDesk ? ".12em" : ".08em",
                whiteSpace: "nowrap",
              }}
            >
              {f.title}
            </KInteractive>
          );
        })}

        <div style={{ flex: 1, minWidth: "8px" }} />

        {/* Toggle Camera HUD Button */}
        <button
          type="button"
          onClick={() => setShowCamHud((v) => !v)}
          style={{
            flex: "none",
            height: "26px",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            padding: "0 8px",
            background: showCamHud ? V.pri : V.surf2,
            color: showCamHud ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink2,
            border: "1px solid " + (showCamHud ? V.pri : V.outv),
            borderRadius: isSweepDesk ? "999px" : V.rs,
            ...(isStargateDesk
              ? stargateTaskbarControlStyle(V, {
                  layoutId: state.layout,
                  LK,
                  variant: "compact",
                  active: showCamHud,
                })
              : null),
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".08em",
          }}
          title="Toggle Camera HUD"
        >
          <Icon name="video" size={12} />
          CAM HUD
        </button>

        {state.cDock.map((k) => {
          const b = CBTN[k],
            lit = !!state.cTog[k],
            dis = !!b.off;
          const bg = lit ? V.pri : V.surf2;
          return (
            <KInteractive
              as="button"
              key={k}
              label={b.label}
              disabled={dis}
              aria-pressed={lit}
              onClick={() => actions.cPress(k)}
              aria-label={b.label}
              style={{
                flex: "none",
                height: "26px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "0 9px",
                background: dis ? "transparent" : bg,
                color: dis ? V.ink2 : ink(bg, [V.bg, V.onpri, V.ink]),
                border: "1px solid " + (dis ? V.outv : "transparent"),
                borderRadius: V.rs,
                ...(isStargateDesk
                  ? stargateTaskbarControlStyle(V, {
                      layoutId: state.layout,
                      LK,
                      variant: "compact",
                      active: lit,
                    })
                  : null),
                cursor: dis ? "not-allowed" : "pointer",
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".1em",
                whiteSpace: "nowrap",
              }}
            >
              <Icon name={b.icon} size={13} />
              {b.label}
            </KInteractive>
          );
        })}
      </footer>

      {pieMenu && (
        <RadialPieMenu
          target={pieMenu.target}
          x={pieMenu.x}
          y={pieMenu.y}
          onSelect={handlePieSelect}
          onClose={() => setPieMenu(null)}
        />
      )}
    </div>
  );
}

// Ported from `FBODY` — unfocused floaters keep ticking with real data, not
// placeholders.
function buildFBody(state, cardsByScreen) {
  const invNodes = INVENTORY_SOURCE.map(([name, , depth, parent, ver]) => ({
    name,
    ver,
    parent,
    depth,
  })).filter(
    (n) => n.depth === 0 || (n.parent && state.invOpen[n.parent] !== false)
  );
  return {
    Chat: LOCAL_MSGS.slice(-6).map((m) => ({ a: m.sender, b: m.ts })),
    Radar: RADAR_AVATARS.slice()
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 8)
      .map((r) => ({ a: r.name, b: r.distance + "m" })),
    Friends: FRIEND_ROWS.map((r) => ({ a: r[0], b: r[1].split(" · ")[0] })),
    Inventory: invNodes.map((n) => ({ a: n.name, b: n.ver })),
    Map: REGIONS.map(([name, meta]) => ({ a: name, b: meta })),
    Profile: [
      { a: "Nyx Vaher", b: "online" },
      { a: "Region", b: "Da Boom" },
      { a: "Rezzed", b: "2007-03-14" },
      { a: "Groups", b: "12" },
    ],
    Groups: (cardsByScreen.Groups || []).map((c) => ({
      a: c.title,
      b: c.right || "",
    })),
    Notices: (cardsByScreen.Notices || []).map((c) => ({
      a: c.title,
      b: c.right || "",
    })),
    Teleport: (cardsByScreen.Teleport || []).map((c) => ({
      a: c.title,
      b: c.right || "",
    })),
    Settings: (cardsByScreen.Settings || []).map((c) => ({
      a: c.title,
      b: c.right || "",
    })),
    Cache: (cardsByScreen.Cache || [])
      .filter((c) => !c.sect)
      .map((c) => ({
        a: c.title,
        b: c.right || "",
      })),
    Diagnostics: (cardsByScreen.Diagnostics || []).map((c) => ({
      a: c.title,
      b: c.right || "",
    })),
    "Offline Grid": [
      {
        a: "Local Grid Engine",
        b: state.offlineRunning ? "ONLINE" : "OFFLINE",
      },
      {
        a: "Active User",
        b:
          ((state.offlineUser && state.offlineUser.firstName) || "Jane") +
          " " +
          ((state.offlineUser && state.offlineUser.lastName) || "Doe"),
      },
      { a: "Local IP/Port", b: "127.0.0.1:9000" },
      { a: "OAR Region", b: state.oarRegionName || "Welcome Island" },
    ],
    "Grid Console": [
      { a: "Total Entries", b: String((state.consoleLogs || []).length) },
      {
        a: "Warnings",
        b: String(
          (state.consoleLogs || []).filter((e) => e.level === "WARN").length
        ),
      },
      {
        a: "Errors",
        b: String(
          (state.consoleLogs || []).filter(
            (e) => e.level === "ERROR" || e.level === "FATAL"
          ).length
        ),
      },
    ],
    Search: [
      { a: "Friends", b: String(FRIEND_ROWS.length) + " contacts" },
      { a: "Nearby", b: String(RADAR_AVATARS.length) + " in region" },
      { a: "Grid Directory", b: "Search residents" },
    ],
  };
}
