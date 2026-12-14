import { useState, useMemo, useEffect, useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import FormInput from "./FormInput.jsx";
import { LAYOUTS } from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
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
import { parShift } from "./ConsoleFrame.jsx";
import ScreenBody from "./ScreenBody.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import RadialPieMenu from "./RadialPieMenu.jsx";
import KInteractive from "./KInteractive.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import { retroBevelRaised } from "../theme/look.js";
import FocusableScrollRegion from "./FocusableScrollRegion.jsx";

// Ported from the `isFloat` block: desktop SL isn't a screen stack, it's N
// resizable windows over one scene (the `FLOATERS` window model — position,
// size, z-order and minimise all live in state). The currently-focused
// floater's real interactive screen content is overlaid on top of its
// window chrome via `shellStyle`; every other open floater just shows a
// read-only preview list built from the same data (`FBODY` in the source).
export default function FloatersDesktop() {
  const { state, actions } = useApp();
  const { V, t, ink, isSweepDesk } = useTheme();
  const isRetroOs = state.layout === "retro_os";
  const retroTitleBarH = isRetroOs ? 32 : FBAR;
  const reducedMotion = usePrefersReducedMotion();
  const [quickMsg, setQuickMsg] = useState("");
  const [showCamHud, setShowCamHud] = useState(true);
  const [pieMenu, setPieMenu] = useState(null);

  const openPieMenu = (target, e) => {
    e.preventDefault();
    e.stopPropagation();
    setPieMenu({
      target,
      x: Math.max(120, Math.min(window.innerWidth - 120, e.clientX)),
      y: Math.max(120, Math.min(window.innerHeight - 120, e.clientY)),
    });
  };

  const handlePieSelect = (actionId, target) => {
    setPieMenu(null);
    if (actionId === "touch") actions.notify(`Touched ${target.name}`);
    else if (actionId === "pay")
      actions.setDialog({
        icon: "banknote",
        kind: "PAY L$",
        title: `Pay ${target.name}`,
        body: `Enter L$ amount to transfer.`,
        meta: "Current Balance: L$ 4,250",
        buttons: [{ label: "CANCEL" }, { label: "PAY L$ 50", primary: true }],
      });
    else if (actionId === "profile") {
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
        layoutName: LAYOUTS[state.layout].name,
        paletteName: PALETTES[state.palette].name,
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
    () => buildFBody(state, cardsByScreen),
    [state, cardsByScreen]
  );

  const flScene = {
    position: "absolute",
    inset: 0,
    overflow: "hidden",
    cursor: state.cDrag ? "grabbing" : "grab",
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
  // Bounded parallax (see parShift in ConsoleFrame.jsx): the heading is
  // wrapped and the shift capped, so the layers start near centre and
  // can never slide far enough to expose a flat edge.
  const par = reducedMotion
    ? { x: 0, y: 0 }
    : parShift(state.cHdg, state.cPitch);
  const flHorizon = {
    position: "absolute",
    inset: "-20% -40%",
    transform:
      "translate(" + par.x.toFixed(1) + "px," + par.y.toFixed(1) + "px)",
    transition:
      reducedMotion || state.cDrag ? "none" : "transform .35s ease-out",
    opacity: 0.45,
    backgroundImage:
      "repeating-linear-gradient(90deg," +
      V.outv +
      " 0 1px,transparent 1px 104px)",
  };
  // The desktop scene was a bare gradient — no horizon forms, no avatar.
  // Same layered hills + centred avatar as the console scene, so desktop
  // reads as the same world.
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
      reducedMotion || state.cDrag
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
      reducedMotion || state.cDrag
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
    String(Math.round(((state.cHdg % 360) + 360) % 360)).padStart(3, "0") +
    "° " +
    (state.cPitch > 2 ? "DN" : state.cPitch < -2 ? "UP" : "LVL");

  const openFloaters = FLOATERS.filter(
    (f) => state.flOpen[f.id] && !state.flMin[f.id]
  );
  const screenMeta = getScreenMeta(state.screen);
  const isOverlayScreen = screenMeta?.desktopMode === "overlay";
  const activeFloaterId =
    !isOverlayScreen &&
    state.flOpen[state.screen] &&
    !state.flMin[state.screen] &&
    !state.flShade?.[state.screen]
      ? state.screen
      : null;
  const focusedFloaterRef = useRef(null);
  const focusedBodyRef = useRef(null);

  useEffect(() => {
    if (!activeFloaterId || !focusedBodyRef.current) return;
    const activeEl =
      typeof document !== "undefined" ? document.activeElement : null;
    if (
      focusedFloaterRef.current &&
      activeEl &&
      focusedFloaterRef.current.contains(activeEl)
    ) {
      return;
    }
    if (typeof focusedBodyRef.current.focus === "function") {
      focusedBodyRef.current.focus({ preventScroll: true });
    }
  }, [activeFloaterId]);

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
      data-floater-workspace="true"
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: V.bg,
      }}
    >
      <div
        onMouseDown={actions.sceneDown}
        onMouseMove={actions.sceneMove}
        onMouseUp={actions.sceneUp}
        onMouseLeave={actions.sceneUp}
        onClick={() => state.menu && actions.setMenu(null)}
        onContextMenu={(e) =>
          openPieMenu({ name: "Heliotrope Land", type: "parcel" }, e)
        }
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
            height: "24px",
            padding: "0 11px",
            background: V.surf,
            color: V.ink2,
            font: "500 10px/1 " + t.font,
            letterSpacing: ".08em",
            borderLeft: "5px solid " + V.sec2,
          }}
        >
          {regionRead}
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
                (isSweepDesk ? V.pri : V.outv),
              borderRadius: isSweepDesk ? "18px" : V.rp,
              boxShadow:
                isSweepDesk || t.nav === "TILES"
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
                  font: "600 9px/1 " + t.dfont,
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
                  fontSize: "12px",
                  lineHeight: 1,
                }}
              >
                &times;
              </KInteractive>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(3, ${
                  V.touchTargetMinDesktop ||
                  "var(--ktheme-touch-target-min-desktop, 24px)"
                })`,
                gap: "3px",
                justifyContent: "center",
              }}
            >
              <button
                type="button"
                onClick={() => actions.orbitCamera(0, -10)}
                style={{
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  color: V.ink,
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Orbit Up"
              >
                <Icon name="chevron-up" size={12} />
              </button>
              <button
                type="button"
                onClick={() => {
                  actions.cHold("cam");
                }}
                style={{
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  background: V.pri,
                  border: "1px solid " + V.pri,
                  color: ink(V.pri, [V.bg, V.onpri, V.ink]),
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  font: "600 8px/1 " + t.dfont,
                }}
                aria-label="Toggle Mode"
              >
                {state.cCam === "ORBIT" ? "ORB" : "LOOK"}
              </button>
              <button
                type="button"
                onClick={() => actions.orbitCamera(0, 10)}
                style={{
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  color: V.ink,
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Orbit Down"
              >
                <Icon name="chevron-down" size={12} />
              </button>
              <button
                type="button"
                onClick={() => actions.orbitCamera(-15, 0)}
                style={{
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  color: V.ink,
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Orbit Left"
              >
                <Icon name="chevron-left" size={12} />
              </button>
              <button
                type="button"
                onClick={() => actions.resetCamera()}
                style={{
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  color: V.ink,
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Reset View"
              >
                <Icon name="rotate-ccw" size={11} />
              </button>
              <button
                type="button"
                onClick={() => actions.orbitCamera(15, 0)}
                style={{
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  color: V.ink,
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Orbit Right"
              >
                <Icon name="chevron-right" size={12} />
              </button>
            </div>
          </div>
        )}
      </div>

      {openFloaters.map((f) => {
        const r = actions.flR(f.id);
        const act = f.id === state.screen;
        const isShaded = !!state.flShade?.[f.id];
        const rows = act || isShaded ? null : fBody[f.id] || [];
        return (
          <div
            key={f.id}
            ref={act ? focusedFloaterRef : null}
            onPointerDown={() => actions.flFocus(f.id)}
            onKeyDown={(e) => {
              if (act && (e.key === "Escape" || e.key === "Esc")) {
                if (pieMenu || state.dialog || state.menu) return;
                e.preventDefault();
                e.stopPropagation();
                actions.dispatchIntent("FLOATER_CLOSE", { id: f.id });
                return;
              }
              actions.flMove(f.id, e);
            }}
            tabIndex={0}
            role="group"
            aria-label={`Move ${f.title} window — arrow keys move it`}
            style={{
              position: "absolute",
              left: r.x + "px",
              top: r.y + "px",
              width: r.w + "px",
              height: (isShaded ? retroTitleBarH : r.h) + "px",
              zIndex: `calc(var(--ktheme-z-window, ${
                V.z?.window ?? 10
              }) + ${Math.max(0, state.flZ.indexOf(f.id))})`,
              display: "flex",
              flexDirection: "column",
              background: V.surf,
              ...(isRetroOs
                ? {
                    ...retroBevelRaised(),
                    borderRadius: "0px",
                    boxShadow: act
                      ? "3px 3px 0 rgba(0,0,0,.45), inset 1px 1px 0 rgba(255,255,255,.45), inset -1px -1px 0 rgba(0,0,0,.28)"
                      : "2px 2px 0 rgba(0,0,0,.32), inset 1px 1px 0 rgba(255,255,255,.45), inset -1px -1px 0 rgba(0,0,0,.28)",
                  }
                : {
                    border:
                      (isSweepDesk ? "2px solid " : "1px solid ") +
                      (act ? V.pri : V.outv),
                    borderRadius: isSweepDesk
                      ? isShaded
                        ? "22px"
                        : "22px 22px 14px 14px"
                      : isShaded
                        ? V.rs
                        : V.rp,
                    boxShadow:
                      isSweepDesk || t.nav === "TILES"
                        ? "none"
                        : act
                          ? "0 18px 48px rgba(0,0,0,.65)"
                          : "0 6px 18px rgba(0,0,0,.34)",
                  }),
              overflow: "hidden",
            }}
          >
            <div
              onPointerDown={(e) => actions.flDrag(f.id, e, "move")}
              onDoubleClick={() =>
                actions.dispatchIntent("FLOATER_SHADE", { id: f.id })
              }
              style={{
                flex: "none",
                height: retroTitleBarH + "px",
                display: "flex",
                alignItems: "center",
                gap: isRetroOs ? "4px" : "7px",
                padding: isSweepDesk
                  ? "0 5px 0 0"
                  : isRetroOs
                    ? "0 3px 0 8px"
                    : "0 5px 0 9px",
                background: act ? V.pri : isRetroOs ? V.sec : V.surf2,
                color: act
                  ? ink(V.pri, [V.onpri, V.bg, V.ink])
                  : isRetroOs
                    ? ink(V.sec, [V.onsec, V.ink, V.bg])
                    : V.ink2,
                font: "700 10.5px/1 " + t.dfont,
                letterSpacing: isRetroOs ? ".04em" : ".14em",
                cursor: "move",
                userSelect: "none",
                touchAction: "none",
              }}
            >
              {isSweepDesk && (
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    height: "100%",
                    padding: "0 8px",
                    background: act ? V.sec : V.sec2,
                    color: act ? V.onsec : ink(V.sec2, [V.bg, V.onsec, V.ink]),
                    borderRadius: "20px 0 0 0",
                    font: "700 9.5px/1 " + t.dfont,
                    letterSpacing: ".1em",
                    flex: "none",
                    marginRight: "4px",
                  }}
                >
                  {act ? "LCARS" : "SYS"}
                </span>
              )}
              <Icon name={f.icon} size={13} />
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  font: "inherit",
                  letterSpacing: "inherit",
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                }}
              >
                {f.title}
              </span>
              <KInteractive
                as="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  actions.dispatchIntent("FLOATER_SHADE", { id: f.id });
                }}
                label={isShaded ? "Unshade (Expand)" : "Shade (Rollup)"}
                aria-label={isShaded ? "Unshade (Expand)" : "Shade (Rollup)"}
                className={isRetroOs ? "retro-bevel-btn" : undefined}
                style={{
                  width:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  flex: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...(isRetroOs
                    ? {
                        width: "28px",
                        height: "28px",
                        background: V.surf,
                        color: V.ink,
                        borderRadius: "0px",
                        ...retroBevelRaised(),
                      }
                    : {
                        border: "1px solid currentColor",
                        borderRadius: isSweepDesk ? "999px" : V.rs,
                        opacity: 0.85,
                      }),
                  font: "700 11px/1 " + t.dfont,
                  cursor: "pointer",
                }}
              >
                <Icon
                  name={isShaded ? "chevron-down" : "chevron-up"}
                  size={11}
                />
              </KInteractive>
              <KInteractive
                as="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  actions.dispatchIntent("FLOATER_MINIMIZE", { id: f.id });
                }}
                label="Minimize"
                aria-label="Minimize"
                className={isRetroOs ? "retro-bevel-btn" : undefined}
                style={{
                  width:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  flex: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...(isRetroOs
                    ? {
                        width: "28px",
                        height: "28px",
                        background: V.surf,
                        color: V.ink,
                        borderRadius: "0px",
                        ...retroBevelRaised(),
                      }
                    : {
                        border: "1px solid currentColor",
                        borderRadius: isSweepDesk ? "999px" : V.rs,
                        opacity: 0.85,
                      }),
                  font: "700 11px/1 " + t.dfont,
                  cursor: "pointer",
                }}
              >
                &minus;
              </KInteractive>
              <KInteractive
                as="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  actions.dispatchIntent("FLOATER_CLOSE", { id: f.id });
                }}
                label="Close"
                aria-label="Close"
                className={isRetroOs ? "retro-bevel-btn" : undefined}
                style={{
                  width:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  flex: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...(isRetroOs
                    ? {
                        width: "28px",
                        height: "28px",
                        background: V.surf,
                        color: V.ink,
                        borderRadius: "0px",
                        ...retroBevelRaised(),
                      }
                    : {
                        border: "1px solid currentColor",
                        borderRadius: isSweepDesk ? "999px" : V.rs,
                        opacity: 0.85,
                      }),
                  font: "700 11px/1 " + t.dfont,
                  cursor: "pointer",
                }}
              >
                &times;
              </KInteractive>
            </div>
            {!isShaded && (
              <>
                {rows ? (
                  <FocusableScrollRegion
                    ariaLabel={`${f.title} preview list`}
                    style={{
                      flex: 1,
                      minHeight: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: "1px",
                      background: V.bg,
                    }}
                  >
                    {rows.map((row, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          minHeight: "26px",
                          padding: "0 10px",
                          background: V.surf,
                        }}
                      >
                        <span
                          style={{
                            flex: 1,
                            minWidth: 0,
                            font: "400 11.5px/1.2 " + t.font,
                            color: V.ink,
                            overflow: "hidden",
                            whiteSpace: "nowrap",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {row.a}
                        </span>
                        <span
                          style={{
                            flex: "none",
                            font: "400 10px/1 " + t.font,
                            color: V.ink2,
                          }}
                        >
                          {row.b}
                        </span>
                      </div>
                    ))}
                  </FocusableScrollRegion>
                ) : (
                  <div
                    ref={focusedBodyRef}
                    role="region"
                    aria-label={`${f.title} Floater`}
                    tabIndex={-1}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      minHeight: 0,
                      display: "flex",
                      overflow: "hidden",
                      background: V.surf,
                      outline: "none",
                    }}
                  >
                    <ScreenBody />
                  </div>
                )}
                <div
                  onPointerDown={(e) => actions.flDrag(f.id, e, "size")}
                  onKeyDown={(e) => actions.flResize(f.id, e)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Resize ${f.title} window — arrow keys resize it`}
                  style={{
                    position: "absolute",
                    right: 0,
                    bottom: 0,
                    width: "15px",
                    height: "15px",
                    zIndex: 10,
                    cursor: "nwse-resize",
                    touchAction: "none",
                    background:
                      "linear-gradient(135deg,transparent 0 52%," +
                      (act ? V.pri : V.outv) +
                      " 52% 100%)",
                  }}
                />
              </>
            )}
          </div>
        );
      })}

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
                    font: "700 11px/1 " + t.dfont,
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
                    font: "600 10px/1 " + t.dfont,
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
                <ScreenBody />
              </div>
            </div>
          </div>
        </AccessibleDialogPortal>
      ) : null}
      {/* Firestorm Desktop Taskbar & Nearby Quick-Chat Dock */}
      <div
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
            (isSweepDesk ? "2px solid " : "1px solid ") +
            (isSweepDesk ? V.pri : V.outv),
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
                font: "400 11px/1 " + t.font,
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
              font: "700 9.5px/1 " + t.dfont,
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
          return (
            <KInteractive
              as="button"
              key={f.id}
              id={`taskbar-btn-${f.id}`}
              label={f.title}
              aria-pressed={act}
              onClick={() =>
                actions.dispatchIntent("FLOATER_TOGGLE", { id: f.id })
              }
              aria-label={f.title}
              onKeyDown={(e) => {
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
                cursor: "pointer",
                background: act ? V.pri : min ? "transparent" : V.surf2,
                color: act ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink2,
                border: "1px solid " + (min ? V.outv : "transparent"),
                borderRadius: isSweepDesk ? "999px" : V.rs,
                font: isSweepDesk
                  ? "700 10px/1 " + t.dfont
                  : "500 10px/1 " + t.font,
                letterSpacing: isSweepDesk ? ".12em" : ".08em",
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
            cursor: "pointer",
            font: "600 9.5px/1 " + t.dfont,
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
                cursor: dis ? "not-allowed" : "pointer",
                font: "600 9.5px/1 " + t.dfont,
                letterSpacing: ".1em",
                whiteSpace: "nowrap",
              }}
            >
              <Icon name={b.icon} size={13} />
              {b.label}
            </KInteractive>
          );
        })}
      </div>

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
  const invNodes = INVENTORY_SOURCE.map(([name, icon, depth, parent, ver]) => ({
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
