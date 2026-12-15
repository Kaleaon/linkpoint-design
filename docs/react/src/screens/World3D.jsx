import { useState, useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { NAV_ALL, formatBadge, badgeAria } from "../data/content.js";
import {
  HUDS,
  HUD_PAD_PRESETS,
  hudSeat,
  AO_PANEL,
  AO_SLOTS,
  POSER_PANEL,
  POSER_POSES,
  PHOTO_TOOLS_PANEL,
  PHOTO_TOOLS,
  MATERIAL_EDITOR_PANEL,
  MATERIAL_EDITOR,
  MATERIAL_FACTOR_STEPS,
  GEOMETRY_PANEL,
  GEOMETRY_ROWS,
  GEOMETRY_STEPS,
  HOLD_PADS_PANEL,
  HOLD_PADS,
  HOLD_PAD_ACTIONS,
  HOLD_PAD_GROUND_NAMES,
  AREA_SEARCH_PANEL,
  AREA_SEARCH_RESULTS,
  filterAreaSearch,
  BLACKLIST_PANEL,
  BLACKLIST_ENTRIES,
  filterBlacklist,
  AUTOMATION_PANEL,
  AUTOMATION_RULES,
  TEXT_MODE_PANEL,
  TEXT_MODE_OBJECTS,
  TEXT_MODE_LANDMARKS,
  CAMERA_PANEL,
  VOICE_PANEL,
  voiceChannelName,
  voiceSpeaking,
  voiceModeLabel,
  voiceBarHeights,
  DEVICES,
  TARGETS,
  CSUB,
  subView,
  setSub,
  CPAD,
  CPADR,
} from "../theme/constants.js";
import { GESTURES_ACTIVE, GESTURES_INVENTORY } from "../data/gestures.js";
import { payTargetFromPie } from "../data/payment.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import FormSwitch from "../components/FormSwitch.jsx";
import RadialPieMenu from "../components/RadialPieMenu.jsx";

const HUD_CELLS = { row: 6, grid: 9, list: 4, bar: 3, pad: 4 };
// GFX taps cycle the same preferences the Settings screen sets, so the two
// surfaces can never drift apart.
const GFX_STRIP = [
  ["DRAW", "draw", ["64 m", "96 m", "128 m", "192 m", "256 m"]],
  // D251 (A6): the 7-tier Android GraphicsPreset ladder — the strip cycles
  // the same values the Settings quality select offers.
  ["QUALITY", "quality", ["Low", "Low-Mid", "Mid", "Mid-High", "High", "High-Ultra", "Ultra"]],
  ["FPS", "fps", ["30 fps", "45 fps", "60 fps", "Uncapped"]],
];

function Readout({ V, t, label, value, onClick }) {
  return (
    <KInteractive
      onClick={onClick}
      label={`${label}: ${value}`}
      style={{
        padding: "6px 10px",
        borderRadius: V.rs,
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "3px",
        background: "rgba(0,0,0,.42)",
        border: "1px solid " + V.outv,
      }}
    >
      <span
        style={{
          font: "600 8px/1 " + t.font,
          letterSpacing: ".18em",
          color: V.ink2,
        }}
      >
        {label}
      </span>
      <span
        style={{
          font: "700 10px/1 " + t.font,
          letterSpacing: ".08em",
          color: V.pri,
        }}
      >
        {value}
      </span>
    </KInteractive>
  );
}
const HUD_COLS = { row: 6, grid: 3, list: 1, bar: 3, pad: 2 };

// D250 (A5): the Gestures sheet row — Android WorldGesturesSheet.kt at
// f1b4c402. Active-section info is Android's trigger line; inventory
// info is "Active" (pri) / desc / "Inactive gesture". Play notifies;
// the power toggle flips the active set. Both buttons are 44x44, the
// house touch floor. Mirrors the vanilla mkGestureRow in docs/index.html.
function gestureInfoText(g) {
  const bits = [];
  if (g.trigger) bits.push("Trigger: " + g.trigger);
  if (g.replaceWith) bits.push("\u2192 " + g.replaceWith);
  return (
    (bits.length ? bits.join(" ") + " \u00b7 " : "") +
    (g.loaded ? g.steps + " step" + (g.steps === 1 ? "" : "s") : "loading asset\u2026")
  );
}

function GestureRow({ V, t, ink, g, section, isActive, actions }) {
  const info =
    section === "active"
      ? gestureInfoText(g)
      : isActive
        ? "Active"
        : g.desc || "Inactive gesture";
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "11px",
        minHeight: "48px",
        padding: "0 2px",
        borderBottom: "1px solid " + V.outv,
        color: V.ink,
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            font: "500 13px/1.25 " + t.font,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {g.name}
        </div>
        <div
          style={{
            font: "400 10px/1.4 " + t.font,
            color:
              section === "active" ? V.ink2 : isActive ? V.pri : V.ink2,
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {info}
        </div>
      </div>
      <KInteractive
        label={"Play " + g.name}
        onClick={() => actions.playGesture(g.name)}
        style={{
          width: "44px",
          height: "44px",
          flex: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: V.rs,
          background: V.sec2,
          color: ink(V.sec2, [V.bg, V.onpri, V.ink]),
          cursor: "pointer",
        }}
      >
        <Icon name="play" size={17} />
      </KInteractive>
      <KInteractive
        label={(isActive ? "Deactivate " : "Activate ") + g.name}
        onClick={() => actions.toggleGestureActive(g)}
        style={{
          width: "44px",
          height: "44px",
          flex: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: V.rs,
          background: "transparent",
          color: isActive ? V.pri : V.ink2,
          cursor: "pointer",
        }}
      >
        <Icon name="power" size={17} />
      </KInteractive>
    </div>
  );
}

// Ported from the `isWorld` <sc-if> block (standalone 3D view, used by every
// nav model except the LCARS pack's own scene — see ConsoleScene.jsx for
// that one). Includes worn-HUD overlay + picker sheet and the crosshair
// target picker, both Lumiya-style overlays on the render.
export default function World3D() {
  const { state, actions } = useApp();
  const { V, t, ink } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const [pieMenu, setPieMenu] = useState(null);
  const isAdvanced = state.prefs?.telemetryVerbosity === "advanced";
  const curSub = subView(state, "3D View");
  const overlayBtn = {
    width: "46px",
    height: "46px",
    borderRadius: V.rs,
    background: V.surf,
    border: "1px solid " + V.outv,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: V.pri,
    cursor: "pointer",
    position: "relative",
  };
  const sheetStyle = {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    background: V.surf,
    borderTop: "1px solid " + V.pri,
    borderRadius: V.rl + " " + V.rl + " 0 0",
    padding: "16px 16px 20px",
    maxHeight: "62%",
    overflowY: "auto",
  };
  const tgt = TARGETS.find((x) => x.id === state.target) || null;
  const hudPanels = HUDS.filter((h) => state.hudOn[h.id]);
  // D250 (A5): the Gestures sheet lists — Active is every gesture whose
  // id is on in state.gestureActive (the GESTURES_ACTIVE pair first,
  // then any activated inventory gesture); Inventory is the whole
  // GESTURES_INVENTORY list with its live active flag.
  const gestureActiveCount = Object.values(state.gestureActive || {}).filter(
    Boolean
  ).length;
  const gestureActiveRows = [...GESTURES_ACTIVE, ...GESTURES_INVENTORY].filter(
    (g) => state.gestureActive && state.gestureActive[g.id]
  );

  const openPieMenu = (target, e) => {
    e.preventDefault();
    e.stopPropagation();
    const container = e.currentTarget.closest('[style*="relative"]');
    const parentRect = container
      ? container.getBoundingClientRect()
      : e.currentTarget.getBoundingClientRect();
    // D42: keyboard activation carries no pointer position (clientX/Y are 0),
    // so centre the menu on the figure itself instead of clamping to (115,115).
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX || rect.left + rect.width / 2;
    const py = e.clientY || rect.top + rect.height / 2;
    const x = px - parentRect.left;
    const y = py - parentRect.top;
    setPieMenu({
      target,
      x: Math.max(115, Math.min(parentRect.width - 115, x)),
      y: Math.max(115, Math.min(parentRect.height - 115, y)),
    });
  };

  const handlePieSelect = (actionId, target) => {
    setPieMenu(null);
    if (actionId === "touch") actions.notify(`Touched ${target.name}`);
    else if (actionId === "pay")
      // D252 (P5): was a one-shot dialog with a "PAY L$ 50" primary
      // button — Android's LindenPaymentModal forbids sending on a
      // single tap. Now opens the two-step confirmed payment modal.
      actions.openPayment(payTargetFromPie(target));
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

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, var(--md-sys-color-surface-variant, var(--ktheme-sky1)) 0%, var(--ktheme-sky2) 46%, var(--ktheme-gnd1) 46%, var(--md-sys-color-background, var(--ktheme-gnd2)) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "-20%",
          right: "-20%",
          top: "46%",
          bottom: 0,
          backgroundImage:
            "linear-gradient(90deg,rgba(255,255,255,.1) 1px,transparent 1px),linear-gradient(rgba(255,255,255,.1) 1px,transparent 1px)",
          backgroundSize: "58px 36px",
          transform: "perspective(300px) rotateX(64deg)",
          transformOrigin: "top center",
        }}
      />
      <div
        onClick={(e) =>
          openPieMenu({ name: "Sunset Lamp v3", type: "object" }, e)
        }
        onContextMenu={(e) =>
          openPieMenu({ name: "Sunset Lamp v3", type: "object" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Sunset Lamp v3"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Sunset Lamp v3"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Sunset Lamp v3", type: "object" }, e);
          }
        }}
        className="world-pick"
        style={{
          position: "absolute",
          left: "20%",
          top: "36%",
          width: "36px",
          height: "82px",
          "--pick-inset": "0 -4px",
          background: V.surf2,
          border: "1px solid " + V.outv,
          cursor: "pointer",
        }}
      />
      <div
        onClick={(e) =>
          openPieMenu({ name: "Roof Access Door", type: "object" }, e)
        }
        onContextMenu={(e) =>
          openPieMenu({ name: "Roof Access Door", type: "object" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Roof Access Door"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Roof Access Door"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Roof Access Door", type: "object" }, e);
          }
        }}
        style={{
          position: "absolute",
          left: "56%",
          top: "31%",
          width: "54px",
          height: "100px",
          background: V.surf,
          border: "1px solid " + V.outv,
          cursor: "pointer",
        }}
      />
      <div
        onClick={(e) => openPieMenu({ name: "Nyx Vaher", type: "avatar" }, e)}
        onContextMenu={(e) =>
          openPieMenu({ name: "Nyx Vaher", type: "avatar" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Nyx Vaher"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Nyx Vaher"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Nyx Vaher", type: "avatar" }, e);
          }
        }}
        className="world-pick"
        style={{
          position: "absolute",
          left: "37%",
          top: "52%",
          width: "19px",
          height: "42px",
          "--pick-inset": "-1px -13px",
          background: V.pri,
          opacity: 0.85,
          cursor: "pointer",
        }}
      />
      <div
        onClick={(e) =>
          openPieMenu({ name: "Kit Sandalwood", type: "avatar" }, e)
        }
        onContextMenu={(e) =>
          openPieMenu({ name: "Kit Sandalwood", type: "avatar" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Kit Sandalwood"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Kit Sandalwood"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Kit Sandalwood", type: "avatar" }, e);
          }
        }}
        className="world-pick"
        style={{
          position: "absolute",
          left: "70%",
          top: "56%",
          width: "17px",
          height: "38px",
          "--pick-inset": "-3px -14px",
          background: V.sec2,
          opacity: 0.85,
          cursor: "pointer",
        }}
      />
      <div
        onClick={(e) =>
          openPieMenu({ name: "Sim Center Beacon", type: "object" }, e)
        }
        onContextMenu={(e) =>
          openPieMenu({ name: "Sim Center Beacon", type: "object" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Sim Center Beacon"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Sim Center Beacon"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Sim Center Beacon", type: "object" }, e);
          }
        }}
        className="world-pick"
        style={{
          position: "absolute",
          left: "50%",
          top: "44%",
          width: "26px",
          height: "26px",
          margin: "-13px 0 0 -13px",
          "--pick-inset": "-9px -4px -9px -14px",
          border: "1px solid " + V.pri,
          borderRadius: "50%",
          opacity: 0.8,
          cursor: "pointer",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "70px",
          top: "12px",
          padding: "6px 8px",
          background: V.surf,
          border: "1px solid " + V.outv,
          font: "400 10px/1.45 " + t.font,
          color: V.ink2,
        }}
      >
        {isAdvanced ? (
          <>
            Heliotrope &lt;128,64,42&gt;
            <br />
            draw 96m · 34 fps
          </>
        ) : (
          <>
            Heliotrope (Center)
            <br />
            View distance 96m · Smooth (34 fps)
          </>
        )}
      </div>

      <KInteractive
        label="Open navigation menu"
        onClick={() => actions.setNavPeek(true)}
        style={{
          position: "absolute",
          left: "14px",
          top: "14px",
          zIndex: 7,
          width: "46px",
          height: "46px",
          borderRadius: V.rs,
          background: V.surf,
          border: "1px solid " + V.outv,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: V.pri,
          cursor: "pointer",
        }}
      >
        <Icon name="menu" size={21} />
      </KInteractive>
      {state.navPeek ? (
        <>
          <div
            onClick={() => actions.setNavPeek(false)}
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,.5)",
              zIndex: 9,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: "156px",
              zIndex: 10,
              background: V.surf,
              borderRight: "1px solid " + V.pri,
              padding: "14px 10px",
              display: "flex",
              flexDirection: "column",
              gap: "5px",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "0 8px 12px",
              }}
            >
              <span
                style={{
                  flex: 1,
                  font: "700 12px/1.1 " + t.dfont,
                  letterSpacing: ".2em",
                  color: V.pri,
                }}
              >
                Linkpoint
              </span>
              <KInteractive
                as="span"
                onClick={() => actions.setNavPeek(false)}
                aria-label="Close navigation menu"
                style={{ cursor: "pointer", color: V.ink2, display: "flex" }}
              >
                <Icon name="x" size={16} />
              </KInteractive>
            </div>
            {NAV_ALL.map((n) => {
              const active = state.screen === n.id;
              return (
                <KInteractive
                  key={n.id}
                  onClick={() => {
                    actions.setScreen(n.id);
                    actions.setNavPeek(false);
                  }}
                  label={badgeAria(n.label, n.badge)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    minHeight: "44px",
                    padding: "0 10px",
                    cursor: "pointer",
                    borderRadius: V.rs,
                    background: active ? V.pri : "transparent",
                    color: active ? V.onpri : V.ink,
                    font: "600 11px/1 " + t.font,
                    letterSpacing: ".12em",
                  }}
                >
                  <Icon name={n.icon} size={18} />
                  <span>{n.label}</span>
                  {n.badge ? (
                    <span
                      aria-hidden="true"
                      style={{
                        marginLeft: "auto",
                        minWidth: "16px",
                        height: "16px",
                        padding: "0 4px",
                        borderRadius: "8px",
                        background: V.bdg,
                        color: V.onbdg,
                        font: "700 9px/16px " + t.font,
                        textAlign: "center",
                      }}
                    >
                      {formatBadge(n.badge)}
                    </span>
                  ) : null}
                </KInteractive>
              );
            })}
          </div>
        </>
      ) : null}

      <KInteractive
        label="Open target picker"
        onClick={() => actions.setTargetPicker(true)}
        style={{
          position: "absolute",
          right: "12px",
          top: "12px",
          width: "46px",
          height: "46px",
          border: "1px solid " + V.outv,
          background: V.surf,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: V.pri,
          cursor: "pointer",
          zIndex: 7,
        }}
      >
        <Icon name="crosshair" size={21} />
      </KInteractive>
      {tgt ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "26%",
            transform: "translate(-50%,-50%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "6px",
            zIndex: 8,
          }}
        >
          <div
            style={{
              width: "54px",
              height: "54px",
              border: "2px solid " + V.pri,
              borderRadius: "50%",
              boxShadow: "0 0 0 1px rgba(0,0,0,.5)",
            }}
          />
          <div
            style={{
              padding: "3px 8px",
              background: V.pri,
              color: V.onpri,
              font: "700 10px/1.4 " + t.font,
              letterSpacing: ".1em",
              whiteSpace: "nowrap",
            }}
          >
            {tgt.name}
          </div>
          <KInteractive
            onClick={() => actions.setTarget(null)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.setTarget(null);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Clear target"
            style={{
              padding: "3px 7px",
              background: V.bg,
              border: "1px solid " + V.outv,
              font: "400 9.5px/1.3 " + t.font,
              color: V.ink2,
              letterSpacing: ".08em",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {tgt.meta} · CLEAR
          </KInteractive>
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          right: "12px",
          top: "66px",
          width: "88px",
          height: "88px",
          border: "1px solid " + V.outv,
          background: V.surf,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(" +
              V.outv +
              " 1px,transparent 1px),linear-gradient(90deg," +
              V.outv +
              " 1px,transparent 1px)",
            backgroundSize: "22px 22px",
            opacity: 0.55,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: "6px",
            height: "6px",
            margin: "-3px 0 0 -3px",
            borderRadius: "3px",
            background: V.pri,
          }}
        />
      </div>
      {/* 3D View is immersive: there is no header to hang a tab strip under, so
          its CAM/GFX sub-views switch from a pill inside the scene, right above
          the strip they control. The LCARS rail drives the same state. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: "196px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "6px",
        }}
      >
        <div style={{ display: "flex", gap: "5px" }}>
          {(CSUB["3D View"] || []).map(([label]) => (
            <KInteractive
              key={label}
              onClick={() => setSub(actions, "3D View", label)}
              label={label}
              style={{
                padding: "6px 12px",
                borderRadius: V.rs,
                cursor: "pointer",
                font: "700 9.5px/1 " + t.font,
                letterSpacing: ".18em",
                background: curSub === label ? V.pri : "rgba(0,0,0,.42)",
                color: curSub === label ? V.onpri : V.ink,
                border: "1px solid " + (curSub === label ? V.pri : V.outv),
              }}
            >
              {label}
            </KInteractive>
          ))}
        </div>
        {curSub === "GFX" ? (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "6px",
              flexWrap: "wrap",
              maxWidth: "88%",
            }}
          >
            {GFX_STRIP.map(([label, key, opts]) => {
              const displayLabel = !isAdvanced
                ? label === "DRAW"
                  ? "VIEW DISTANCE"
                  : label === "QUALITY"
                    ? "GRAPHICS"
                    : label === "FPS"
                      ? "FRAME RATE"
                      : label
                : label;
              return (
                <Readout
                  key={label}
                  V={V}
                  t={t}
                  label={displayLabel}
                  value={state.prefs[key]}
                  onClick={() => {
                    const next =
                      opts[(opts.indexOf(state.prefs[key]) + 1) % opts.length];
                    actions.setPref(key, next);
                    actions.notify(displayLabel + " \u2014 " + next);
                  }}
                />
              );
            })}
            <Readout
              V={V}
              t={t}
              label="SHADOWS"
              value={
                state.toggles.shadows
                  ? isAdvanced
                    ? "ON"
                    : "Enabled"
                  : isAdvanced
                    ? "OFF"
                    : "Disabled"
              }
              onClick={() => actions.toggleSetting("shadows")}
            />
            <Readout
              V={V}
              t={t}
              label="BATTERY"
              value={
                state.toggles.battery
                  ? isAdvanced
                    ? "SAVER"
                    : "Saver Mode"
                  : isAdvanced
                    ? "FULL"
                    : "Full Power"
              }
              onClick={() => actions.toggleSetting("battery")}
            />
          </div>
        ) : (
          <div
            style={{ display: "flex", justifyContent: "center", gap: "6px" }}
          >
            {["FRONT", "ORBIT", "MOUSELOOK"].map((cp) => {
              const on = state.camPreset === cp;
              return (
                <KInteractive
                  key={cp}
                  onClick={() => {
                    actions.setCamPreset(cp);
                    actions.notify("Camera \u2014 " + cp);
                  }}
                  label={`Camera ${cp}`}
                  style={{
                    padding: "6px 10px",
                    background: on ? V.priC : V.surf,
                    border: "1px solid " + (on ? V.pri : V.outv),
                    borderRadius: V.rs,
                    font: "600 10px/1 " + t.dfont,
                    letterSpacing: ".14em",
                    color: on ? V.onpriC : V.ink2,
                    cursor: "pointer",
                  }}
                >
                  {cp}
                </KInteractive>
              );
            })}
          </div>
        )}
      </div>

      {hudPanels.map((h) => {
        const p0 = state.hudPos[h.id] || { x: h.x, y: h.y };
        const seat = hudSeat(h, p0, state.hudScale, state.hudPad, DEVICES[state.device]?.w || 393);
        const p = seat;
        const n = HUD_CELLS[h.kind] || 4;
        return (
          <div
            key={h.id}
            onPointerDown={(e) => actions.hudDrag(h.id, e)}
            onKeyDown={(e) => actions.hudNudge(h.id, e)}
            tabIndex={0}
            role="group"
            aria-label={h.name + " panel — arrow keys move it"}
            style={{
              position: "absolute",
              left: p.x + "px",
              top: p.y + "px",
              width: seat.w + "px",
              zIndex: 6,
              background: "rgba(0,0,0,.34)",
              border: "1px solid " + V.pri,
              borderRadius: V.rs,
              boxShadow: "0 6px 20px rgba(0,0,0,.5)",
              cursor: "grab",
              touchAction: "none",
              userSelect: "none",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 5px",
                background: V.pri,
                color: V.onpri,
              }}
            >
              <Icon name="grip-horizontal" size={12} />
              <span
                style={{
                  flex: 1,
                  font: "700 8.5px/1 " + t.font,
                  letterSpacing: ".08em",
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                }}
              >
                {h.name}
              </span>
              <KInteractive
                as="span"
                label={`Close ${h.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  actions.toggleHud(h.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    actions.toggleHud(h.id);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Close panel"
                style={{ cursor: "pointer", display: "flex", position: "relative" }}
              >
                <Icon name="x" size={12} />
              </KInteractive>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(" + HUD_COLS[h.kind] + ",1fr)",
                gap: "3px",
                padding: "5px",
                height: seat.bodyH + "px",
                // D115: the mockup renders this body content-box (no global
                // box-sizing rule), so its box is h-16 and the panel h+6;
                // the app's global `* { box-sizing: border-box; }` made it
                // h-26 / h-4 here — every panel 10px shorter than vanilla,
                // and the D76 close-x halo spilled 8px past the meter panel.
                boxSizing: "content-box",
              }}
            >
              {Array.from({ length: n }, (_, i) => {
                // D261: the AO attachment's first cell is pri while the
                // override is on, surf2 while off — the live state the
                // AO panel edits.
                const on0 =
                  i === 0 && !(h.id === "ao" && !state.aoEnabled);
                return (
                  <span
                    key={i}
                    style={{
                      background: on0 ? V.pri : V.surf2,
                      opacity: on0 ? 0.95 : 0.75,
                      border: "1px solid " + V.outv,
                    }}
                  />
                );
              })}
            </div>
          </div>
        );
      })}

      {/* D261: the AO panel (registry animation_override) — a floating
          docked-model panel beside the worn HUDs, under the same chrome
          contract: drag-by-title-bar, keyboard nudge, whole-panel clamp,
          24x24 close, 44px rows, focus-visible ring. It is NOT in HUDS /
          hudOn: it opens from the picker's LAYOUT PANELS section.
          Minimised collapses to the bar (the registry's 48-dp header
          strip, rendered here as the bar alone). The slot list scrolls
          inside the fixed 156px panel; the set row + enable switch stay
          visible. */}
      {state.aoPanelOpen ? (
        (() => {
          const aoDef = DEVICES[state.device]?.keypad
            ? { x: AO_PANEL.flipX, y: AO_PANEL.flipY }
            : { x: AO_PANEL.x, y: AO_PANEL.y };
          const aoPos = state.hudPos[AO_PANEL.id] || aoDef;
          return (
            <div
              data-ao-panel="true"
              onPointerDown={(e) => actions.hudDrag(AO_PANEL.id, e, aoDef)}
              onKeyDown={(e) => actions.hudNudge(AO_PANEL.id, e, aoDef)}
              tabIndex={0}
              role="group"
              aria-label={AO_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: aoPos.x + "px",
                top: aoPos.y + "px",
                width: AO_PANEL.w + "px",
                height: state.aoMinimised ? "auto" : AO_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {AO_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleAoMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleAoMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={`Close ${AO_PANEL.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleAoPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleAoPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.aoMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {AO_PANEL.set}
                    </span>
                    <FormSwitch
                      checked={state.aoEnabled}
                      onChange={(v) => actions.setAoEnabled(v)}
                      aria-label="Animation override enabled"
                    />
                  </div>
                  <div
                    style={{ flex: 1, minHeight: 0, overflowY: "auto" }}
                  >
                    {AO_SLOTS.map((sl) => {
                      const active = state.aoActiveSlot === sl.id;
                      return (
                        <div
                          key={sl.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minHeight: "44px",
                            padding: "0 8px",
                            borderBottom: "1px solid " + V.outv,
                            opacity: state.aoEnabled ? 1 : 0.55,
                          }}
                        >
                          <span
                            style={{
                              font: "700 10px/1 " + t.font,
                              letterSpacing: ".1em",
                              color: V.ink2,
                              width: "64px",
                              flex: "none",
                            }}
                          >
                            {sl.label}
                          </span>
                          <span
                            style={{
                              flex: 1,
                              font: "400 11px/1.3 " + t.font,
                              color: active ? V.pri : V.ink,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {sl.anim}
                          </span>
                          <KInteractive
                            as="span"
                            label={"Play " + sl.anim}
                            onClick={(e) => {
                              e.stopPropagation();
                              actions.playAoSlot(sl);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                e.stopPropagation();
                                actions.playAoSlot(sl);
                              }
                            }}
                            role="button"
                            aria-disabled={!state.aoEnabled}
                            tabIndex={0}
                            style={{
                              width: "44px",
                              height: "44px",
                              flex: "none",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: V.rs,
                              background: active ? V.pri : V.sec2,
                              color: active
                                ? V.onpri
                                : ink(V.sec2, [V.bg, V.onpri, V.ink]),
                              opacity: state.aoEnabled ? 1 : 0.45,
                              cursor: "pointer",
                            }}
                          >
                            <Icon name="play" size={16} />
                          </KInteractive>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D664 (mirror 582 / Android PR #645): modal-vs-docked input
          gate, derived from the open surfaces, never stored. Only a
          MODAL sheet blocks world input; a docked tool leaves
          locomotion live; text entry suppresses it. Unknown surfaces
          fail closed as modal. role=status announces the change.
          D665: seated top:64px, below the region readout/nav-peek
          stack it covered at top:12px (rotation-29 Frutiger QA). */}
      {(() => {
        const modalOpen = !!(
          state.dialog || state.softKeyMenu || state.sendPicker ||
          state.buyPicker || state.bindTarget || state.bindConflict ||
          state.payTarget || state.balOpen || state.updateOpen ||
          state.bugOpen || state.crashOpen || state.uploadStudioOpen ||
          state.offlineAccountModal
        );
        const gate = modalOpen
          ? { kind: "modal", label: "INPUT GATE · BLOCKED — MODAL SHEET", aria: "World input blocked: a modal sheet is open. Escape closes it and returns focus." }
          : state.textEntry
            ? { kind: "text", label: "INPUT GATE · TEXT ENTRY — LOCOMOTION OFF", aria: "Text entry focused: keyboard and gamepad locomotion are suppressed." }
            : (state.aoDetent || "peek") !== "peek"
              ? { kind: "docked", label: "INPUT GATE · LIVE — DOCKED TOOL", aria: "Docked tool open: locomotion stays live while the viewport holds focus." }
              : { kind: "live", label: "INPUT GATE · LIVE — VIEWPORT", aria: "Viewport focused: locomotion is live." };
        return (
          <div
            data-input-gate={gate.kind}
            role="status"
            aria-label={gate.aria}
            style={{
              position: "absolute", left: "12px", top: "64px", zIndex: 8,
              padding: "6px 10px", borderRadius: V.rs, background: V.surf,
              border: "1px solid " + (gate.kind === "modal" ? V.err : V.pri),
              color: V.ink, font: "700 9px/1.3 var(--font,'JetBrains Mono')",
              letterSpacing: ".06em", pointerEvents: "none",
            }}
          >
            {gate.label}
          </div>
        );
      })()}

      {/* D666 (mirror 591 / Android PR #796): RLVa run+sit lock
          audit — every active lock named in text, sit-distance limit
          shown in metres, EMERGENCY CLEAR always enabled (no lock
          may lock away the way out). Seat top:144px, below the
          Combat Meter default (y96 h40), clear of the AO default. */}
      {(() => {
        const rlva = state.rlvaLocks || {};
        const names = [
          rlva.alwaysRun ? "ALWAYS RUN" : null,
          rlva.tempRun ? "TEMP RUN" : null,
          rlva.sitGround ? "GROUND SIT" : null,
          rlva.sitDistanceM != null ? "SIT \u2264" + rlva.sitDistanceM + "m" : null,
        ].filter(Boolean);
        const clear = () => {
          actions.clearRlvaLocks();
          actions.notify("RLVa locks cleared");
        };
        return (
          <div
            data-rlva-locks={names.length}
            role="region"
            aria-label={
              names.length
                ? "RLVa locks active: " + names.join(", ") + ". Emergency clear is always available."
                : "No RLVa locks active. Run and sit are unrestricted."
            }
            style={{
              position: "absolute", left: "12px", top: "144px", zIndex: 8,
              width: "min(280px, calc(100% - 24px))", display: "flex",
              alignItems: "stretch", gap: "8px", padding: "8px",
              borderRadius: V.rs, background: V.surf,
              border: "1px solid " + (names.length ? V.warn : V.pri),
              color: V.ink,
            }}
          >
            <div role="status" style={{ flex: 1, minWidth: 0 }}>
              <div style={{ font: "700 9px/1.3 var(--font,'JetBrains Mono')", letterSpacing: ".06em" }}>
                {"RLVA LOCKS \u00b7 " + (names.length ? names.length + " ACTIVE" : "NONE")}
              </div>
              <div style={{ font: "400 10px/1.45 var(--font,'JetBrains Mono')", color: V.ink2 }}>
                {names.length ? names.join(" \u00b7 ") : "Run and sit are unrestricted"}
              </div>
            </div>
            <div
              data-rlva-clear="true"
              onClick={clear}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); clear(); }
              }}
              role="button"
              tabIndex={0}
              aria-disabled={false}
              aria-label="Emergency clear all RLVa locks"
              style={{
                flex: "none", minHeight: "44px", display: "flex", alignItems: "center",
                padding: "0 10px", borderRadius: V.rs, background: V.surf2,
                border: "1px solid " + V.err, color: V.ink, cursor: "pointer",
                font: "700 9px/1.3 var(--font,'JetBrains Mono')",
                letterSpacing: ".06em", textAlign: "center",
              }}
            >
              EMERGENCY CLEAR
            </div>
          </div>
        );
      })()}


      {/* D668 (mirror 592 / Android PR #815): touch-surface readout.
          UV is a transformed mapping, not raw surface coordinates:
          ST (raw) and UV (TE repeat/offset/rotation applied) are
          labelled separately, neither clamped into the other.
          Normal/binormal carry provenance (measured vs unknown) —
          never fabricated. Degrab only while grabbed/updated.
          Seat right top:216px, below RLVA LOCKS (top:144), clear
          of the AO HUD default (x12 y250) and Combat Meter. */}
      {(() => {
        const ts = state.touchSurface || {};
        const phase = ts.phase || "idle";
        const action = phase === "idle" ? "GRAB" : phase === "grabbed" ? "UPDATE" : "DEGRAB";
        const cycle = () => {
          actions.cycleTouchSurface();
          actions.notify(phase === "idle" ? "Touch surface grabbed \u2014 frame stored"
            : phase === "grabbed" ? "Touch surface updated" : "Touch surface degrabbed");
        };
        return (
          <div
            data-touch-surface={phase}
            role="region"
            aria-label={"Touch surface, face " + ts.face + ". Raw ST " + ts.st[0] + ", " + ts.st[1]
              + ". TE-transformed UV " + ts.uv[0] + ", " + ts.uv[1] + ", unclamped. Normal "
              + ts.normal + ", binormal " + ts.binormal + ", not fabricated. State " + phase + "."}
            style={{
              position: "absolute", boxSizing: "border-box", right: "12px", top: "216px", zIndex: 8,
              width: "min(200px, calc(100% - 178px))", display: "flex",
              flexDirection: "column", gap: "8px", padding: "8px",
              borderRadius: V.rs, background: V.surf,
              border: "1px solid " + V.pri, color: V.ink,
            }}
          >
            <div role="status" style={{ minWidth: 0 }}>
              <div style={{ font: "700 9px/1.3 var(--font,'JetBrains Mono')", letterSpacing: ".06em" }}>
                {"TOUCH SURFACE \u00b7 FACE " + ts.face}
              </div>
              <div style={{ font: "400 10px/1.45 var(--font,'JetBrains Mono')", color: V.ink2 }}>
                {"ST RAW " + ts.st[0].toFixed(2) + ", " + ts.st[1].toFixed(2)
                  + " \u00b7 UV TE " + ts.uv[0].toFixed(2) + ", " + ts.uv[1].toFixed(2)
                  + " \u00b7 NORMAL " + String(ts.normal).toUpperCase()
                  + " \u00b7 BINORMAL " + String(ts.binormal).toUpperCase() + " \u2014 NOT FABRICATED"
                  + " \u00b7 " + (phase === "idle" ? "IDLE \u2014 NO GRAB FRAME"
                    : phase === "grabbed" ? "GRABBED \u2014 FRAME STORED" : "UPDATED \u2014 FRAME STORED")}
              </div>
            </div>
            <div
              data-touch-cycle="true"
              onClick={cycle}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cycle(); }
              }}
              role="button"
              tabIndex={0}
              aria-label={phase === "idle" ? "Grab touch surface"
                : phase === "grabbed" ? "Update grabbed touch surface" : "Degrab touch surface"}
              style={{
                minHeight: "44px", display: "flex", alignItems: "center",
                justifyContent: "center", padding: "0 10px", borderRadius: V.rs,
                background: V.surf2, border: "1px solid " + V.pri, color: V.ink,
                cursor: "pointer", font: "700 9px/1.3 var(--font,'JetBrains Mono')",
                letterSpacing: ".06em", textAlign: "center",
              }}
            >
              {action}
            </div>
          </div>
        );
      })()}

      {/* D673 (mirror 595 / Android PR #842): unified HUD. One
          transform serves render, pick, a11y and hovertext; the
          authored seat/scale are kept — never auto-fitted,
          recentred, or collapsed to origin. Seat right
          top:384px, below TOUCH SURFACE (top:216). */}
      {(() => {
        const mode = (state.unifiedHud || {}).mode || "native";
        const next = mode === "native" ? "offscreen" : mode === "offscreen" ? "snapshot"
          : mode === "snapshot" ? "stereo" : "native";
        const copy = {
          native: ["UNIFIED HUD \u00b7 NATIVE SCALE",
            "1m = viewport height \u00b7 authored size/position kept, no auto-fit \u00b7 user scale 1.00\u00d7 (0.05\u201310) \u00b7 animated texture isolated per prim \u00b7 hovertext projected, front-most only"],
          offscreen: ["UNIFIED HUD \u00b7 OFFSCREEN \u2014 RECOVER",
            "Authored seat is off-viewport and stays as authored \u2014 pan, edit, or user-scale to recover; nothing recentres it for you."],
          snapshot: ["UNIFIED HUD \u00b7 SNAPSHOT SUPPRESSED",
            "Hidden from the snapshot as one atomic state, named here \u2014 never a silent no-op. Restore returns only HUDs that were active; detached ones stay detached."],
          stereo: ["UNIFIED HUD \u00b7 STEREO INPUT GUARDED",
            "Stereo preview: HUD tap/grab is guarded so a preview eye cannot steal input \u2014 exit stereo to interact. A non-finite transform is rejected, never collapsed to origin."],
        }[mode];
        const cycle = () => {
          actions.cycleUnifiedHud();
          actions.notify("Unified HUD: " + next + " state");
        };
        return (
          <div
            data-unified-hud={mode}
            role="region"
            aria-label={copy[0] + ". " + copy[1]}
            style={{
              position: "absolute", boxSizing: "border-box", right: "12px", top: "384px", zIndex: 8,
              width: "min(200px, calc(100% - 178px))", display: "flex",
              flexDirection: "column", gap: "8px", padding: "8px",
              borderRadius: V.rs, background: V.surf,
              border: "1px solid " + (mode === "native" ? V.pri : V.warn), color: V.ink,
            }}
          >
            <div role="status" style={{ minWidth: 0 }}>
              <div style={{ font: "700 9px/1.3 var(--font,'JetBrains Mono')", letterSpacing: ".06em" }}>
                {copy[0]}
              </div>
              <div style={{ font: "400 10px/1.45 var(--font,'JetBrains Mono')", color: V.ink2 }}>
                {copy[1]}
              </div>
            </div>
            <div
              data-unified-hud-cycle="true"
              onClick={cycle}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); cycle(); }
              }}
              role="button"
              tabIndex={0}
              aria-label={"Show unified HUD " + next + " state"}
              style={{
                minHeight: "44px", display: "flex", alignItems: "center",
                justifyContent: "center", padding: "0 10px", borderRadius: V.rs,
                background: V.surf2, border: "1px solid " + V.pri, color: V.ink,
                cursor: "pointer", font: "700 9px/1.3 var(--font,'JetBrains Mono')",
                letterSpacing: ".06em", textAlign: "center",
              }}
            >
              {"REVIEW " + next.toUpperCase()}
            </div>
          </div>
        );
      })()}

      {/* D651: the AO docked detent host (mirror 569/573) — AO is a
          docked viewport tool, not a modal sheet: peek / compact /
          expanded detents, handle + dots + chevron in sync, scene
          stays live behind it (non-modal). Handle is a full 44px
          target; Escape collapses one detent, never dismisses. */}
      {(() => {
        const detent = state.aoDetent || "peek";
        const detentIdx = ["peek", "compact", "expanded"].indexOf(detent);
        const rows = AO_SLOTS.slice(
          0,
          detent === "peek" ? 0 : detent === "compact" ? 3 : 9
        );
        return (
          <div
            data-ao-dock="true"
            data-detent={detent}
            role="region"
            aria-label="Animation override docked tool"
            style={{
              position: "absolute",
              left: "50%",
              transform: "translateX(-50%)",
              bottom: "12px",
              width: "min(220px, calc(100% - 24px))",
              zIndex: 8,
              display: "flex",
              flexDirection: "column",
              height:
                detent === "peek"
                  ? "52px"
                  : detent === "compact"
                    ? "188px"
                    : "284px",
              background: V.surf,
              border: "1px solid " + V.pri,
              borderRadius: V.rs,
              boxShadow: "0 6px 20px rgba(0,0,0,.5)",
              overflow: "hidden",
            }}
          >
            <KInteractive
              as="div"
              label={
                "Animation override dock, " +
                detent +
                " — activate to change detent, arrow keys step, Escape collapses"
              }
              onClick={() => actions.cycleAoDetent()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.cycleAoDetent();
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  actions.stepAoDetent(1);
                } else if (e.key === "ArrowDown" || e.key === "Escape") {
                  e.preventDefault();
                  actions.stepAoDetent(-1);
                }
              }}
              role="button"
              tabIndex={0}
              aria-expanded={detent !== "peek"}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                minHeight: "44px",
                padding: "0 8px",
                cursor: "pointer",
                flex: "none",
                borderBottom: "1px solid " + V.outv,
              }}
            >
              <span
                style={{
                  width: "28px",
                  height: "4px",
                  borderRadius: "2px",
                  background: V.ink2,
                  flex: "none",
                }}
              />
              <span
                style={{
                  flex: 1,
                  font: "700 9px/1.3 " + t.font,
                  letterSpacing: ".06em",
                  color: V.ink,
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                }}
              >
                {"AO · " + detent.toUpperCase()}
              </span>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    width: "7px",
                    height: "7px",
                    borderRadius: "4px",
                    flex: "none",
                    background: i === detentIdx ? V.pri : V.surf2,
                    border: "1px solid " + V.outv,
                  }}
                />
              ))}
              <span
                aria-hidden="true"
                style={{
                  font: "700 14px/1 " + t.font,
                  color: V.pri,
                  width: "24px",
                  textAlign: "center",
                }}
              >
                {detent === "expanded" ? "⌄" : "⌃"}
              </span>
            </KInteractive>
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
              {rows.map((sl) => (
                <div
                  key={sl.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    minHeight: "44px",
                    padding: "0 8px",
                    borderBottom: "1px solid " + V.outv,
                    opacity: state.aoEnabled ? 1 : 0.55,
                  }}
                >
                  <span
                    style={{
                      font: "700 10px/1 " + t.font,
                      letterSpacing: ".1em",
                      color: V.ink2,
                      width: "64px",
                      flex: "none",
                    }}
                  >
                    {sl.label}
                  </span>
                  <span
                    style={{
                      flex: 1,
                      font: "400 11px/1.3 " + t.font,
                      color: state.aoActiveSlot === sl.id ? V.pri : V.ink,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {sl.anim}
                  </span>
                </div>
              ))}
              {detent === "expanded" ? (
                <div
                  style={{
                    padding: "8px",
                    font: "400 10px/1.45 " + t.font,
                    color: V.ink2,
                  }}
                >
                  Live preview — the scene stays interactive behind this
                  dock. Escape collapses one detent; it never dismisses
                  as a modal.
                </div>
              ) : null}
            </div>
          </div>
        );
      })()}

      {/* D262: the POSER panel (registry poser) — a floating docked-model
          panel beside the worn HUDs, under the same chrome contract:
          drag-by-title-bar, keyboard nudge, whole-panel clamp, 24x24
          close, 44px rows, focus-visible ring. It is NOT in HUDS /
          hudOn: it opens from the picker's LAYOUT PANELS section.
          Minimised collapses to the bar (the registry's 48-dp header
          strip, rendered here as the bar alone). The pose list scrolls
          inside the fixed 156px panel; the set row + freeze switch stay
          visible. */}
      {state.poserPanelOpen ? (
        (() => {
          const poserDef = DEVICES[state.device]?.keypad
            ? { x: POSER_PANEL.flipX, y: POSER_PANEL.flipY }
            : { x: POSER_PANEL.x, y: POSER_PANEL.y };
          const poserPos = state.hudPos[POSER_PANEL.id] || poserDef;
          return (
            <div
              data-poser-panel="true"
              onPointerDown={(e) => actions.hudDrag(POSER_PANEL.id, e, poserDef)}
              onKeyDown={(e) => actions.hudNudge(POSER_PANEL.id, e, poserDef)}
              tabIndex={0}
              role="group"
              aria-label={POSER_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: poserPos.x + "px",
                top: poserPos.y + "px",
                width: POSER_PANEL.w + "px",
                height: state.poserMinimised ? "auto" : POSER_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {POSER_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.togglePoserMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.togglePoserMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={`Close ${POSER_PANEL.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.togglePoserPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.togglePoserPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.poserMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {POSER_PANEL.set}
                    </span>
                    <FormSwitch
                      checked={state.poserFrozen}
                      onChange={(v) => actions.setPoserFrozen(v)}
                      aria-label="Freeze avatar in pose"
                    />
                  </div>
                  <div
                    style={{ flex: 1, minHeight: 0, overflowY: "auto" }}
                  >
                    {POSER_POSES.map((p) => {
                      const active = state.poserActivePose === p.id;
                      return (
                        <div
                          key={p.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minHeight: "44px",
                            padding: "0 8px",
                            borderBottom: "1px solid " + V.outv,
                            opacity: state.poserFrozen ? 1 : 0.55,
                          }}
                        >
                          <span
                            style={{
                              font: "700 10px/1 " + t.font,
                              letterSpacing: ".1em",
                              color: V.ink2,
                              width: "64px",
                              flex: "none",
                            }}
                          >
                            {p.label}
                          </span>
                          <span
                            style={{
                              flex: 1,
                              font: "400 11px/1.3 " + t.font,
                              color: active ? V.pri : V.ink,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {p.pose}
                          </span>
                          <KInteractive
                            as="span"
                            label={"Apply " + p.pose}
                            onClick={(e) => {
                              e.stopPropagation();
                              actions.applyPoserPose(p);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                e.stopPropagation();
                                actions.applyPoserPose(p);
                              }
                            }}
                            role="button"
                            aria-disabled={!state.poserFrozen}
                            tabIndex={0}
                            style={{
                              width: "44px",
                              height: "44px",
                              flex: "none",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: V.rs,
                              background: active ? V.pri : V.sec2,
                              color: active
                                ? V.onpri
                                : ink(V.sec2, [V.bg, V.onpri, V.ink]),
                              opacity: state.poserFrozen ? 1 : 0.45,
                              cursor: "pointer",
                            }}
                          >
                            <Icon name="play" size={16} />
                          </KInteractive>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D263: the PHOTO TOOLS panel (registry photo_tools) — a floating
          docked-model panel beside the worn HUDs, under the same chrome
          contract: drag-by-title-bar, keyboard nudge, whole-panel clamp,
          24x24 close, 44px rows, focus-visible ring. It is NOT in HUDS /
          hudOn: it opens from the picker's LAYOUT PANELS section.
          Minimised collapses to the bar (the registry's 48-dp header
          strip, rendered here as the bar alone). The effect list scrolls
          inside the fixed 156px panel; the set row + RESET stay visible. */}
      {state.photoPanelOpen ? (
        (() => {
          const photoDef = DEVICES[state.device]?.keypad
            ? { x: PHOTO_TOOLS_PANEL.flipX, y: PHOTO_TOOLS_PANEL.flipY }
            : { x: PHOTO_TOOLS_PANEL.x, y: PHOTO_TOOLS_PANEL.y };
          const photoPos = state.hudPos[PHOTO_TOOLS_PANEL.id] || photoDef;
          return (
            <div
              data-photo-panel="true"
              onPointerDown={(e) => actions.hudDrag(PHOTO_TOOLS_PANEL.id, e, photoDef)}
              onKeyDown={(e) => actions.hudNudge(PHOTO_TOOLS_PANEL.id, e, photoDef)}
              tabIndex={0}
              role="group"
              aria-label={PHOTO_TOOLS_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: photoPos.x + "px",
                top: photoPos.y + "px",
                width: PHOTO_TOOLS_PANEL.w + "px",
                height: state.photoMinimised ? "auto" : PHOTO_TOOLS_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {PHOTO_TOOLS_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.togglePhotoMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.togglePhotoMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={`Close ${PHOTO_TOOLS_PANEL.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.togglePhotoPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.togglePhotoPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.photoMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {PHOTO_TOOLS_PANEL.set}
                    </span>
                    <KInteractive
                      as="span"
                      label="Reset photo setup"
                      onClick={(e) => {
                        e.stopPropagation();
                        actions.resetPhotoTools();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          actions.resetPhotoTools();
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Reset photo setup"
                      style={{
                        flex: "none",
                        display: "flex",
                        position: "relative",
                        alignItems: "center",
                        height: "44px",
                        padding: "0 8px",
                        font: "600 11px/1 " + t.font,
                        color: V.pri,
                        cursor: "pointer",
                      }}
                    >
                      RESET
                    </KInteractive>
                  </div>
                  <div
                    style={{ flex: 1, minHeight: 0, overflowY: "auto" }}
                  >
                    {PHOTO_TOOLS.map((t) => {
                      const on = !!state.photoTools[t.id];
                      return (
                        <div
                          key={t.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minHeight: "44px",
                            padding: "0 8px",
                            borderBottom: "1px solid " + V.outv,
                          }}
                        >
                          <span
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: "flex",
                              flexDirection: "column",
                              gap: "2px",
                            }}
                          >
                            <span
                              style={{
                                font: "600 11px/1.3 " + t.font,
                                color: on ? V.pri : V.ink,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {t.name}
                            </span>
                            <span
                              style={{
                                font: "400 10px/1.3 " + t.font,
                                color: V.ink2,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {t.summary}
                            </span>
                          </span>
                          <FormSwitch
                            checked={on}
                            onChange={(v) => actions.setPhotoTool(t.id, v)}
                            aria-label={t.name + " enabled"}
                          />
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D264: the MATERIAL EDITOR panel (registry material_editor) — a floating
          docked-model panel beside the worn HUDs, under the same chrome
          contract: drag-by-title-bar, keyboard nudge, whole-panel clamp,
          24x24 close, 44px rows, focus-visible ring. It is NOT in HUDS /
          hudOn: it opens from the picker's LAYOUT PANELS section.
          Minimised collapses to the bar (the registry's 48-dp header
          strip, rendered here as the bar alone). The factor list scrolls
          inside the fixed 156px panel; the set row + RESET stay visible. */}
      {state.materialPanelOpen ? (
        (() => {
          const materialDef = DEVICES[state.device]?.keypad
            ? { x: MATERIAL_EDITOR_PANEL.flipX, y: MATERIAL_EDITOR_PANEL.flipY }
            : { x: MATERIAL_EDITOR_PANEL.x, y: MATERIAL_EDITOR_PANEL.y };
          const materialPos = state.hudPos[MATERIAL_EDITOR_PANEL.id] || materialDef;
          const panelSelectStyle = {
            marginLeft: "10px",
            background: V.surf2,
            color: V.ink,
            border: "1px solid " + V.outv,
            borderRadius: "4px",
            padding: "4px 8px",
            font: "400 12px/1 " + t.font,
            maxWidth: "84px",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            overflow: "hidden",
          };
          return (
            <div
              data-material-panel="true"
              onPointerDown={(e) => actions.hudDrag(MATERIAL_EDITOR_PANEL.id, e, materialDef)}
              onKeyDown={(e) => actions.hudNudge(MATERIAL_EDITOR_PANEL.id, e, materialDef)}
              tabIndex={0}
              role="group"
              aria-label={MATERIAL_EDITOR_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: materialPos.x + "px",
                top: materialPos.y + "px",
                width: MATERIAL_EDITOR_PANEL.w + "px",
                height: state.materialMinimised ? "auto" : MATERIAL_EDITOR_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {MATERIAL_EDITOR_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleMaterialMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleMaterialMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={`Close ${MATERIAL_EDITOR_PANEL.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleMaterialPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleMaterialPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.materialMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {MATERIAL_EDITOR_PANEL.set}
                    </span>
                    <KInteractive
                      as="span"
                      label="Reset material to defaults"
                      onClick={(e) => {
                        e.stopPropagation();
                        actions.resetMaterial();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          actions.resetMaterial();
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Reset material to defaults"
                      style={{
                        flex: "none",
                        display: "flex",
                        position: "relative",
                        alignItems: "center",
                        height: "44px",
                        padding: "0 8px",
                        font: "600 11px/1 " + t.font,
                        color: V.pri,
                        cursor: "pointer",
                      }}
                    >
                      RESET
                    </KInteractive>
                  </div>
                  <div
                    style={{ flex: 1, minHeight: 0, overflowY: "auto" }}
                  >
                    {MATERIAL_EDITOR.filter((row) => !row.gate || state.material.alphaMode === row.gate).map((row) => {
                      const rowStyle = {
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        minHeight: "44px",
                        padding: "0 8px",
                        borderBottom: "1px solid " + V.outv,
                      };
                      const nameCol = (
                        <span
                          style={{
                            flex: 1,
                            minWidth: 0,
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                          }}
                        >
                          <span
                            style={{
                              font: "600 11px/1.3 " + t.font,
                              color: row.kind === "switch" && state.material.doubleSided ? V.pri : V.ink,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {row.name}
                          </span>
                          <span
                            style={{
                              font: "400 10px/1.3 " + t.font,
                              color: V.ink2,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {row.summary}
                          </span>
                        </span>
                      );
                      if (row.kind === "select") {
                        const cur = state.material[row.id];
                        const options = row.id === "alphaMode" ? ["OPAQUE", "MASK", "BLEND"] : MATERIAL_FACTOR_STEPS;
                        return (
                          <div key={row.id} style={rowStyle}>
                            {nameCol}
                            <select
                              value={cur}
                              onChange={(e) => actions.setMaterialFactor(row.id, e.target.value)}
                              style={panelSelectStyle}
                              aria-label={row.name}
                            >
                              {options.map((v) => (
                                <option key={v} value={v}>{v}</option>
                              ))}
                            </select>
                          </div>
                        );
                      }
                      if (row.kind === "switch") {
                        const on = !!state.material.doubleSided;
                        return (
                          <div key={row.id} style={rowStyle}>
                            {nameCol}
                            <FormSwitch
                              checked={on}
                              onChange={(v) => actions.setMaterialDoubleSided(v)}
                              aria-label={row.name + " enabled"}
                            />
                          </div>
                        );
                      }
                      return (
                        <div key={row.id} style={rowStyle}>
                          {nameCol}
                          <span
                            style={{
                              flex: "none",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              font: "600 11px/1.3 " + t.font,
                              color: V.ink2,
                            }}
                          >
                            {row.swatch ? (
                              <span
                                style={{
                                  width: "16px",
                                  height: "16px",
                                  flex: "none",
                                  border: "1px solid " + V.outv,
                                  background: row.swatch,
                                }}
                              />
                            ) : null}
                            {row.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D623: the PRIM GEOMETRY panel (app-to-design intake, Android PR #545) —
          same chrome contract as the material panel; seam + winding are
          derived display rows, MIRROR / INVERT switches, TAPER / SHEAR /
          PATH SCALE stepped selects. Opens from picker LAYOUT PANELS. */}
      {state.geometryPanelOpen ? (
        (() => {
          const geometryDef = DEVICES[state.device]?.keypad
            ? { x: GEOMETRY_PANEL.flipX, y: GEOMETRY_PANEL.flipY }
            : { x: GEOMETRY_PANEL.x, y: GEOMETRY_PANEL.y };
          const geometryPos = state.hudPos[GEOMETRY_PANEL.id] || geometryDef;
          const panelSelectStyle = {
            marginLeft: "10px",
            background: V.surf2,
            color: V.ink,
            border: "1px solid " + V.outv,
            borderRadius: "4px",
            padding: "4px 8px",
            font: "400 12px/1 " + t.font,
            maxWidth: "84px",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            overflow: "hidden",
          };
          return (
            <div
              data-geometry-panel="true"
              onPointerDown={(e) => actions.hudDrag(GEOMETRY_PANEL.id, e, geometryDef)}
              onKeyDown={(e) => actions.hudNudge(GEOMETRY_PANEL.id, e, geometryDef)}
              tabIndex={0}
              role="group"
              aria-label={GEOMETRY_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: geometryPos.x + "px",
                top: geometryPos.y + "px",
                width: GEOMETRY_PANEL.w + "px",
                height: state.geometryMinimised ? "auto" : GEOMETRY_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {GEOMETRY_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleGeometryMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleGeometryMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={`Close ${GEOMETRY_PANEL.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleGeometryPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleGeometryPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.geometryMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {GEOMETRY_PANEL.set}
                    </span>
                    <KInteractive
                      as="span"
                      label="Reset geometry to neutral"
                      onClick={(e) => {
                        e.stopPropagation();
                        actions.resetGeometry();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          actions.resetGeometry();
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Reset geometry to neutral"
                      style={{
                        flex: "none",
                        display: "flex",
                        position: "relative",
                        alignItems: "center",
                        height: "44px",
                        padding: "0 8px",
                        font: "600 11px/1 " + t.font,
                        color: V.pri,
                        cursor: "pointer",
                      }}
                    >
                      RESET
                    </KInteractive>
                  </div>
                  <div
                    style={{ flex: 1, minHeight: 0, overflowY: "auto" }}
                  >
                    {GEOMETRY_ROWS.map((row) => {
                      const rowStyle = {
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        minHeight: "44px",
                        padding: "0 8px",
                        borderBottom: "1px solid " + V.outv,
                      };
                      const nameCol = (
                        <span
                          style={{
                            flex: 1,
                            minWidth: 0,
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                          }}
                        >
                          <span
                            style={{
                              font: "600 11px/1.3 " + t.font,
                              color: row.kind === "switch" && state.geometry[row.id] ? V.pri : V.ink,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {row.name}
                          </span>
                          <span
                            style={{
                              font: "400 10px/1.3 " + t.font,
                              color: V.ink2,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {row.summary}
                          </span>
                        </span>
                      );
                      if (row.kind === "select") {
                        const cur = state.geometry[row.id];
                        const options = GEOMETRY_STEPS[row.id];
                        return (
                          <div key={row.id} style={rowStyle}>
                            {nameCol}
                            <select
                              value={cur}
                              onChange={(e) => actions.setGeometryFactor(row.id, e.target.value)}
                              style={panelSelectStyle}
                              aria-label={row.name}
                            >
                              {options.map((v) => (
                                <option key={v} value={v}>{v}</option>
                              ))}
                            </select>
                          </div>
                        );
                      }
                      if (row.kind === "switch") {
                        const on = !!state.geometry[row.id];
                        return (
                          <div key={row.id} style={rowStyle}>
                            {nameCol}
                            <FormSwitch
                              checked={on}
                              onChange={(v) => actions.setGeometryFlag(row.id, v)}
                              aria-label={row.name + " enabled"}
                            />
                          </div>
                        );
                      }
                      return (
                        <div key={row.id} style={rowStyle}>
                          {nameCol}
                          <span
                            style={{
                              flex: "none",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              font: "600 11px/1.3 " + t.font,
                              color: V.ink2,
                            }}
                          >
                            {row.swatch ? (
                              <span
                                style={{
                                  width: "16px",
                                  height: "16px",
                                  flex: "none",
                                  border: "1px solid " + V.outv,
                                  background: row.swatch,
                                }}
                              />
                            ) : null}
                            {row.id === "winding" ? (state.geometry.mirror !== state.geometry.invert ? "reversed" : "forward") : row.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D625: the PLANET HOLD PADS panel (app-to-design intake, Android
          PR #574) — 8 hold pads, Leave/Fly outlined, Jump filled; status
          is a polite atomic live region; release is total. */}
      {state.holdPadsPanelOpen ? (
        (() => {
          const holdPadsDef = DEVICES[state.device]?.keypad
            ? { x: HOLD_PADS_PANEL.flipX, y: HOLD_PADS_PANEL.flipY }
            : { x: HOLD_PADS_PANEL.x, y: HOLD_PADS_PANEL.y };
          const holdPadsPos = state.hudPos[HOLD_PADS_PANEL.id] || holdPadsDef;
          const chromeBtn = {
            cursor: "pointer", display: "flex", position: "relative",
            alignItems: "center", justifyContent: "center",
            width: "24px", height: "24px", flex: "none",
          };
          return (
            <div
              data-hold-pads-panel="true"
              onPointerDown={(e) => {
                if (e.target.closest && e.target.closest("[data-hold-pad],[role=button]")) return;
                actions.hudDrag(HOLD_PADS_PANEL.id, e, holdPadsDef);
              }}
              onKeyDown={(e) => {
                if (e.target.closest && e.target.closest("[data-hold-pad]")) return;
                actions.hudNudge(HOLD_PADS_PANEL.id, e, holdPadsDef);
              }}
              tabIndex={0}
              role="group"
              aria-label={HOLD_PADS_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute", boxSizing: "border-box",
                left: holdPadsPos.x + "px", top: holdPadsPos.y + "px",
                width: HOLD_PADS_PANEL.w + "px",
                height: state.holdPadsMinimised ? "auto" : HOLD_PADS_PANEL.h + "px",
                display: "flex", flexDirection: "column", zIndex: 7,
                background: "rgba(0,0,0,.34)", border: "1px solid " + V.pri,
                borderRadius: V.rs, boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab", touchAction: "none", userSelect: "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "5px", padding: "4px 5px", background: V.pri, color: V.onpri, flex: "none" }}>
                <Icon name="grip-horizontal" size={12} />
                <span style={{ flex: 1, font: "700 8.5px/1 " + t.font, letterSpacing: ".08em", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                  {HOLD_PADS_PANEL.name}
                </span>
                <KInteractive as="span" label="Minimise panel"
                  onClick={(e) => { e.stopPropagation(); actions.toggleHoldPadsMinimise(); }}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); actions.toggleHoldPadsMinimise(); } }}
                  role="button" tabIndex={0} aria-label="Minimise panel" style={chromeBtn}>
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive as="span" label={`Close ${HOLD_PADS_PANEL.name}`}
                  onClick={(e) => { e.stopPropagation(); actions.toggleHoldPadsPanel(false); }}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); actions.toggleHoldPadsPanel(false); } }}
                  role="button" tabIndex={0} aria-label="Close panel" style={chromeBtn}>
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.holdPadsMinimised ? (
                <>
                  <div data-hold-pad-status="true"
                    style={{ display: "flex", alignItems: "center", flex: "none", minHeight: "44px", padding: "0 8px", borderBottom: "1px solid " + V.outv, font: "600 11px/1.3 " + t.font, color: V.ink }}>
                    <span role="status" aria-live="polite" aria-atomic="true" style={{ flex: 1 }}>
                      {HOLD_PAD_GROUND_NAMES[state.holdPadGround] + " · " + state.holdPadStatus}
                    </span>
                    {state.holdPadGround === "airborne" ? (
                      <span data-hold-pad-land="true" role="button" tabIndex={0}
                        aria-label="Land — snap to terrain"
                        onClick={(e) => { e.stopPropagation(); actions.holdPadLand(); }}
                        onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); e.stopPropagation(); actions.holdPadLand(); } }}
                        style={{ flex: "none", minHeight: "44px", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 10px", marginLeft: "8px", cursor: "pointer", border: "1px solid " + V.pri, borderRadius: V.rs, background: "transparent", color: V.ink, font: "700 11px/1 " + t.font, letterSpacing: ".1em" }}>
                        LAND
                      </span>
                    ) : null}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", padding: "8px", borderBottom: "1px solid " + V.outv }}>
                    {HOLD_PADS.map((pad) => {
                      const held = !!state.holdPadsHeld[pad.id];
                      const release = () => actions.setHoldPad(pad.id, false);
                      return (
                        <span key={pad.id} data-hold-pad={pad.id}
                          onPointerDown={(e) => { e.stopPropagation(); actions.setHoldPad(pad.id, true); }}
                          onPointerUp={release} onPointerLeave={release}
                          onPointerCancel={release} onBlur={release}
                          onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); e.stopPropagation(); actions.setHoldPad(pad.id, true); } }}
                          onKeyUp={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); release(); } }}
                          role="button" aria-pressed={held}
                          aria-label={"Hold " + pad.label.toLowerCase()} tabIndex={0}
                          style={{ flex: "1 1 44%", minHeight: "44px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2px", border: "1px solid " + (held ? V.pri : V.outv), borderRadius: V.rs, cursor: "pointer", background: held ? V.pri : V.surf, color: held ? V.onpri : V.ink, font: "700 11px/1.2 " + t.font, letterSpacing: ".06em" }}>
                          <span>{pad.name}</span>
                          <span style={{ font: "400 9px/1.2 " + t.font, color: held ? V.onpri : V.ink2 }}>
                            {(held ? "HELD · " : "hold · ") + pad.value}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                  <div style={{ display: "flex", gap: "6px", padding: "8px" }}>
                    {HOLD_PAD_ACTIONS.map((a) => (
                      <KInteractive key={a.id} as="span" label={a.label}
                        data-hold-pad-action={a.id}
                        onClick={(e) => { e.stopPropagation(); actions.holdPadAction(a.id); }}
                        onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); e.stopPropagation(); actions.holdPadAction(a.id); } }}
                        role="button" tabIndex={0}
                        aria-pressed={a.id === "fly" ? state.holdPadGround === "flying" : false}
                        aria-label={a.id === "jump" && state.holdPadGround !== "grounded" ? "Jump unavailable — needs ground contact" : a.id === "fly" ? (state.holdPadGround === "flying" ? "Fly off" : "Fly on") : a.label}
                        style={{ flex: 1, minHeight: "44px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", border: "1px solid " + (a.filled ? V.pri : V.outv), borderRadius: V.rs, background: a.filled ? V.pri : "transparent", color: a.filled ? V.onpri : V.ink, font: "700 11px/1 " + t.font, letterSpacing: ".1em" }}>
                        {a.name}
                      </KInteractive>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D266: the AREA SEARCH panel (registry area_search) — a floating
          docked-model panel beside the worn HUDs, under the same chrome
          contract: drag-by-title-bar, keyboard nudge, whole-panel clamp,
          24x24 close, 44px rows, focus-visible ring. It is NOT in HUDS /
          hudOn: it opens from the picker's LAYOUT PANELS section.
          Minimised collapses to the bar (the registry's 48-dp header
          strip, rendered here as the bar alone). The search row + filter
          row stay visible; the results scroll inside the fixed 232px
          panel. The drag/nudge handlers stand down when the event starts
          in the search field: hudDrag's preventDefault would steal input
          focus (and hudNudge's would steal the caret arrows) — the first
          panel with a text field, so the guard lives here, not in the
          shared hudDrag/hudNudge. */}
      {state.areaSearchPanelOpen ? (
        (() => {
          const areaSearchDef = DEVICES[state.device]?.keypad
            ? { x: AREA_SEARCH_PANEL.flipX, y: AREA_SEARCH_PANEL.flipY }
            : { x: AREA_SEARCH_PANEL.x, y: AREA_SEARCH_PANEL.y };
          const areaSearchPos = state.hudPos[AREA_SEARCH_PANEL.id] || areaSearchDef;
          const areaSearchResults = filterAreaSearch(
            AREA_SEARCH_RESULTS,
            state.areaSearchQuery,
            state.areaSearchFilter
          );
          const areaSearchSelected =
            areaSearchResults.find((r) => r.id === state.areaSearchSelected) || null;
          const inField = (e) =>
            e.target && e.target.closest && e.target.closest("input,select,textarea");
          return (
            <div
              data-area-search-panel="true"
              onPointerDown={(e) => {
                if (inField(e)) return;
                actions.hudDrag(AREA_SEARCH_PANEL.id, e, areaSearchDef);
              }}
              onKeyDown={(e) => {
                if (inField(e)) return;
                actions.hudNudge(AREA_SEARCH_PANEL.id, e, areaSearchDef);
              }}
              tabIndex={0}
              role="group"
              aria-label={AREA_SEARCH_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: areaSearchPos.x + "px",
                top: areaSearchPos.y + "px",
                width: AREA_SEARCH_PANEL.w + "px",
                height: state.areaSearchMinimised ? "auto" : AREA_SEARCH_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {AREA_SEARCH_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleAreaSearchMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleAreaSearchMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={"Close " + AREA_SEARCH_PANEL.name}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleAreaSearchPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleAreaSearchPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.areaSearchMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <Icon name="search" size={15} style={{ opacity: 0.55, flex: "none" }} />
                    <input
                      value={state.areaSearchQuery}
                      onChange={(e) => actions.setAreaSearchQuery(e.target.value)}
                      placeholder="Search nearby…"
                      aria-label="Search nearby objects and avatars"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        border: 0,
                        outline: "none",
                        background: "transparent",
                        color: V.ink,
                        font: "400 12px/1 " + t.font,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      flex: "none",
                      padding: "4px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    {["all", "object", "avatar"].map((f) => {
                      const active = state.areaSearchFilter === f;
                      const label =
                        f === "all" ? "ALL" : f === "object" ? "OBJECTS" : "AVATARS";
                      return (
                        <KInteractive
                          as="span"
                          key={f}
                          label={"Show " + label}
                          onClick={() => actions.setAreaSearchFilter(f)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              actions.setAreaSearchFilter(f);
                            }
                          }}
                          role="button"
                          aria-pressed={active}
                          tabIndex={0}
                          style={{
                            flex: 1,
                            minHeight: "44px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: V.rs,
                            border: "1px solid " + (active ? V.pri : V.outv),
                            background: active ? V.pri : "transparent",
                            color: active ? V.onpri : V.ink2,
                            font: "700 10px/1 " + t.font,
                            letterSpacing: ".08em",
                            cursor: "pointer",
                          }}
                        >
                          {label}
                        </KInteractive>
                      );
                    })}
                  </div>
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
                    {areaSearchResults.map((r) => {
                      const selected = !!(
                        areaSearchSelected && areaSearchSelected.id === r.id
                      );
                      return (
                        <div
                          key={r.id}
                          onClick={() => actions.setAreaSearchSelected(r.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              actions.setAreaSearchSelected(r.id);
                            }
                          }}
                          role="button"
                          tabIndex={0}
                          aria-label={"Select " + r.name}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minHeight: "44px",
                            padding: "0 8px",
                            borderBottom: "1px solid " + V.outv,
                            cursor: "pointer",
                          }}
                        >
                          <Icon
                            name={r.kind === "avatar" ? "user" : "box"}
                            size={16}
                            style={{ color: V.ink2, flex: "none" }}
                          />
                          <span
                            style={{
                              flex: 1,
                              font: "400 11px/1.3 " + t.font,
                              color: selected ? V.pri : V.ink,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {r.name}
                          </span>
                          <span
                            style={{
                              flex: "none",
                              font: "400 10px/1.3 " + t.font,
                              color: V.ink2,
                            }}
                          >
                            {r.dist + " m"}
                          </span>
                          <KInteractive
                            as="span"
                            label={"Teleport to " + r.name}
                            onClick={(e) => {
                              e.stopPropagation();
                              actions.teleportAreaSearchResult(r);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                e.stopPropagation();
                                actions.teleportAreaSearchResult(r);
                              }
                            }}
                            role="button"
                            tabIndex={0}
                            aria-label={"Teleport to " + r.name}
                            style={{
                              width: "44px",
                              height: "44px",
                              flex: "none",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              borderRadius: V.rs,
                              background: selected ? V.pri : V.sec2,
                              color: selected
                                ? V.onpri
                                : ink(V.sec2, [V.bg, V.onpri, V.ink]),
                              font: "700 10px/1 " + t.font,
                              cursor: "pointer",
                            }}
                          >
                            TP
                          </KInteractive>
                        </div>
                      );
                    })}
                    {areaSearchResults.length === 0 ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          minHeight: "44px",
                          padding: "0 8px",
                          font: "400 11px/1.3 " + t.font,
                          color: V.ink2,
                        }}
                      >
                        No matches nearby
                      </div>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D267: the BLACKLIST panel — a floating docked-model panel
          (registry blacklist), rendered beside the worn HUDs under the
          same chrome contract: drag-by-title-bar, keyboard nudge,
          whole-panel clamp, 24x24 close, 44px rows, focus-visible ring.
          It is NOT in HUDS/hudOn: it opens from the picker's LAYOUT
          PANELS section. Minimised collapses to the bar (the registry's
          48-dp header strip, rendered here as the bar alone). The rows
          are inert — UNMUTE is the only action — so the row carries no
          click handler; the count line is the Mute List screen's own
          header copy, recomputed from what is left. No text field, so
          no D266 drag/nudge guard is needed here. */}
      {state.blacklistPanelOpen ? (
        (() => {
          const blacklistDef = DEVICES[state.device]?.keypad
            ? { x: BLACKLIST_PANEL.flipX, y: BLACKLIST_PANEL.flipY }
            : { x: BLACKLIST_PANEL.x, y: BLACKLIST_PANEL.y };
          const blacklistPos = state.hudPos[BLACKLIST_PANEL.id] || blacklistDef;
          const blacklistRemaining = filterBlacklist(
            BLACKLIST_ENTRIES,
            state.blacklistUnmuted,
            "all"
          );
          const blacklistResidents = blacklistRemaining.filter(
            (r) => r.kind === "avatar"
          ).length;
          const blacklistObjects =
            blacklistRemaining.length - blacklistResidents;
          const blacklistCount =
            blacklistRemaining.length === 0
              ? "Nobody blocked"
              : blacklistRemaining.length +
                " blocked · " +
                blacklistResidents +
                " resident" +
                (blacklistResidents === 1 ? "" : "s") +
                " / " +
                blacklistObjects +
                " object" +
                (blacklistObjects === 1 ? "" : "s");
          const blacklistRows = filterBlacklist(
            BLACKLIST_ENTRIES,
            state.blacklistUnmuted,
            state.blacklistFilter
          );
          const blacklistEmptyText =
            blacklistRemaining.length === 0
              ? "Nobody blocked"
              : state.blacklistFilter === "avatar"
                ? "No blocked residents"
                : "No blocked objects";
          return (
            <div
              data-blacklist-panel="true"
              onPointerDown={(e) => {
                actions.hudDrag(BLACKLIST_PANEL.id, e, blacklistDef);
              }}
              onKeyDown={(e) => {
                actions.hudNudge(BLACKLIST_PANEL.id, e, blacklistDef);
              }}
              tabIndex={0}
              role="group"
              aria-label={BLACKLIST_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: blacklistPos.x + "px",
                top: blacklistPos.y + "px",
                width: BLACKLIST_PANEL.w + "px",
                height: state.blacklistMinimised ? "auto" : BLACKLIST_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {BLACKLIST_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleBlacklistMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleBlacklistMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={"Close " + BLACKLIST_PANEL.name}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleBlacklistPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleBlacklistPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.blacklistMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      flex: "none",
                      minHeight: "28px",
                      padding: "0 8px",
                      borderBottom: "1px solid " + V.outv,
                      font: "400 10px/1.3 " + t.font,
                      color: V.ink2,
                    }}
                  >
                    {blacklistCount}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: "6px",
                      flex: "none",
                      padding: "4px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    {["all", "avatar", "object"].map((f) => {
                      const active = state.blacklistFilter === f;
                      const label =
                        f === "all"
                          ? "ALL"
                          : f === "avatar"
                            ? "RESIDENTS"
                            : "OBJECTS";
                      return (
                        <KInteractive
                          as="span"
                          key={f}
                          label={"Show " + label}
                          onClick={() => actions.setBlacklistFilter(f)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              actions.setBlacklistFilter(f);
                            }
                          }}
                          role="button"
                          aria-pressed={active}
                          tabIndex={0}
                          style={{
                            flex: 1,
                            minHeight: "44px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: V.rs,
                            border: "1px solid " + (active ? V.pri : V.outv),
                            background: active ? V.pri : "transparent",
                            color: active ? V.onpri : V.ink2,
                            font: "700 10px/1 " + t.font,
                            letterSpacing: ".08em",
                            cursor: "pointer",
                          }}
                        >
                          {label}
                        </KInteractive>
                      );
                    })}
                  </div>
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
                    {blacklistRows.map((r) => (
                      <div
                        key={r.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          minHeight: "44px",
                          padding: "4px 8px",
                          borderBottom: "1px solid " + V.outv,
                        }}
                      >
                        <Icon
                          name={r.kind === "avatar" ? "volume-x" : "box"}
                          size={16}
                          style={{ color: V.ink2, flex: "none" }}
                        />
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span
                            style={{
                              display: "block",
                              font: "400 11px/1.3 " + t.font,
                              color: V.ink,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {r.name}
                          </span>
                          <span
                            style={{
                              display: "block",
                              font: "400 10px/1.3 " + t.font,
                              color: V.ink2,
                              overflow: "hidden",
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {r.scope + " · " + r.date}
                          </span>
                        </span>
                        <KInteractive
                          as="span"
                          label={"Unmute " + r.name}
                          onClick={(e) => {
                            e.stopPropagation();
                            actions.unmuteBlacklist(r);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              actions.unmuteBlacklist(r);
                            }
                          }}
                          role="button"
                          tabIndex={0}
                          aria-label={"Unmute " + r.name}
                          style={{
                            minWidth: "44px",
                            height: "44px",
                            flex: "none",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "0 8px",
                            borderRadius: V.rs,
                            background: V.sec2,
                            color: ink(V.sec2, [V.bg, V.onpri, V.ink]),
                            font: "700 10px/1 " + t.font,
                            letterSpacing: ".08em",
                            cursor: "pointer",
                          }}
                        >
                          UNMUTE
                        </KInteractive>
                      </div>
                    ))}
                    {blacklistRows.length === 0 ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          minHeight: "44px",
                          padding: "0 8px",
                          font: "400 11px/1.3 " + t.font,
                          color: V.ink2,
                        }}
                      >
                        {blacklistEmptyText}
                      </div>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D268: the AUTOMATION panel — a floating docked-model panel
          (registry automation), rendered beside the worn HUDs under the
          same chrome contract: drag-by-title-bar, keyboard nudge,
          whole-panel clamp, 24x24 close, 44px rows, focus-visible ring.
          It is NOT in HUDS/hudOn: it opens from the picker's LAYOUT
          PANELS section. Minimised collapses to the bar (the registry's
          48-dp header strip, rendered here as the bar alone). The master
          switch in the set row gates all six rules (a rule toggle is a
          no-op while the master is off, in the action and via
          FormSwitch disabled); master off dims the rows to 0.55 (the AO
          enable precedent) and the count line reads "Automation off".
          Toggling a rule is silent (the PHOTO TOOLS precedent); the rule
          list scrolls inside the fixed 232px panel. No text field, so
          no D266 drag/nudge guard is needed here. */}
      {state.automationPanelOpen ? (
        (() => {
          const automationDef = DEVICES[state.device]?.keypad
            ? { x: AUTOMATION_PANEL.flipX, y: AUTOMATION_PANEL.flipY }
            : { x: AUTOMATION_PANEL.x, y: AUTOMATION_PANEL.y };
          const automationPos = state.hudPos[AUTOMATION_PANEL.id] || automationDef;
          const automationOnCount = AUTOMATION_RULES.filter(
            (t) => !!state.automationRules[t.id]
          ).length;
          const automationCount = !state.automationEnabled
            ? "Automation off"
            : automationOnCount + " of 6 rules on";
          return (
            <div
              data-automation-panel="true"
              onPointerDown={(e) => {
                actions.hudDrag(AUTOMATION_PANEL.id, e, automationDef);
              }}
              onKeyDown={(e) => {
                actions.hudNudge(AUTOMATION_PANEL.id, e, automationDef);
              }}
              tabIndex={0}
              role="group"
              aria-label={AUTOMATION_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: automationPos.x + "px",
                top: automationPos.y + "px",
                width: AUTOMATION_PANEL.w + "px",
                height: state.automationMinimised ? "auto" : AUTOMATION_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {AUTOMATION_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleAutomationMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleAutomationMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={"Close " + AUTOMATION_PANEL.name}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleAutomationPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleAutomationPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.automationMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {AUTOMATION_PANEL.set}
                    </span>
                    <FormSwitch
                      checked={state.automationEnabled}
                      onChange={(v) => actions.setAutomationEnabled(v)}
                      aria-label="Automation enabled"
                    />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      flex: "none",
                      minHeight: "28px",
                      padding: "0 8px",
                      borderBottom: "1px solid " + V.outv,
                      font: "400 10px/1.3 " + t.font,
                      color: V.ink2,
                    }}
                  >
                    {automationCount}
                  </div>
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
                    {AUTOMATION_RULES.map((t) => {
                      const on = state.automationEnabled && !!state.automationRules[t.id];
                      return (
                        <div
                          key={t.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minHeight: "44px",
                            padding: "0 8px",
                            borderBottom: "1px solid " + V.outv,
                            opacity: state.automationEnabled ? 1 : 0.55,
                          }}
                        >
                          <span
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: "flex",
                              flexDirection: "column",
                              gap: "2px",
                            }}
                          >
                            <span
                              style={{
                                font: "600 11px/1.3 " + t.font,
                                color: on ? V.pri : V.ink,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {t.name}
                            </span>
                            <span
                              style={{
                                font: "400 10px/1.3 " + t.font,
                                color: V.ink2,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {t.summary}
                            </span>
                          </span>
                          <FormSwitch
                            checked={on}
                            disabled={!state.automationEnabled}
                            onChange={(v) => actions.setAutomationRule(t.id, v)}
                            aria-label={t.name + " enabled"}
                          />
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D269 (A-list item 11, piece 9): the O1 registry's text_mode panel
          (DESIGN_LANGUAGE §4.10) — the U-60 Radegast text-only mode
          surface: the core no-asset-fetch gate plus the three verb
          families the PC shell's TextModePanel wires to the live session
          (nearby objects, landmarks, gestures/animations). Rendered
          beside the worn HUDs under the same chrome contract:
          drag-by-title-bar, keyboard nudge, whole-panel clamp, 24x24
          close, 44px rows, focus-visible ring. It is NOT in HUDS/hudOn:
          it opens from the picker's LAYOUT PANELS section. Minimised
          collapses to the bar (the registry's 48-dp header strip,
          rendered here as the bar alone). The set row carries the gate
          and the status line (role=status, aria-live=polite) carries the
          last verb result; the body scrolls inside the fixed 360px
          panel and shows exactly the NEARBY OBJECTS section at rest.
          The drag/nudge handlers stand down in text fields (the D266
          guard — this panel has three). Verbs go through the pure
          textMode*Verb functions in constants.js; the actions only
          write the returned status + held/created into state. No SIT
          verb (spec §13 gap G7). */}
      {state.textModePanelOpen ? (
        (() => {
          const textModeDef = DEVICES[state.device]?.keypad
            ? { x: TEXT_MODE_PANEL.flipX, y: TEXT_MODE_PANEL.flipY }
            : { x: TEXT_MODE_PANEL.x, y: TEXT_MODE_PANEL.y };
          const textModePos = state.hudPos[TEXT_MODE_PANEL.id] || textModeDef;
          const textModeLandmarks = TEXT_MODE_LANDMARKS.concat(
            state.textModeCreated.map((c) => ({ id: c.id, name: c.name, desc: c.desc }))
          );
          const inField = (e) =>
            e.target && e.target.closest && e.target.closest("input,select,textarea");
          const verbStyle = {
            flex: 1,
            minHeight: "44px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: V.rs,
            background: V.sec2,
            color: ink(V.sec2, [V.bg, V.onpri, V.ink]),
            font: "700 10px/1 " + t.font,
            letterSpacing: ".06em",
            cursor: "pointer",
          };
          const sectionLabelStyle = {
            display: "flex",
            alignItems: "center",
            flex: "none",
            minHeight: "24px",
            padding: "0 8px",
            font: "700 9px/1 " + t.font,
            letterSpacing: ".12em",
            color: V.pri,
          };
          const inputStyle = {
            flex: 1,
            minWidth: 0,
            border: 0,
            outline: "none",
            background: "transparent",
            color: V.ink,
            font: "400 12px/1 " + t.font,
          };
          const verbKey = (e, fn) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              fn();
            }
          };
          return (
            <div
              data-text-mode-panel="true"
              onPointerDown={(e) => {
                if (inField(e)) return;
                actions.hudDrag(TEXT_MODE_PANEL.id, e, textModeDef);
              }}
              onKeyDown={(e) => {
                if (inField(e)) return;
                actions.hudNudge(TEXT_MODE_PANEL.id, e, textModeDef);
              }}
              tabIndex={0}
              role="group"
              aria-label={TEXT_MODE_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: textModePos.x + "px",
                top: textModePos.y + "px",
                width: TEXT_MODE_PANEL.w + "px",
                height: state.textModeMinimised ? "auto" : TEXT_MODE_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {TEXT_MODE_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleTextModeMinimise();
                  }}
                  onKeyDown={(e) => verbKey(e, () => actions.toggleTextModeMinimise())}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={"Close " + TEXT_MODE_PANEL.name}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleTextModePanel(false);
                  }}
                  onKeyDown={(e) => verbKey(e, () => actions.toggleTextModePanel(false))}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.textModeMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {TEXT_MODE_PANEL.set}
                    </span>
                    <FormSwitch
                      checked={state.textModeNoFetch}
                      onChange={(v) => actions.setTextModeNoFetch(v)}
                      aria-label="No asset fetch"
                    />
                  </div>
                  <div
                    role="status"
                    aria-live="polite"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      flex: "none",
                      minHeight: "28px",
                      padding: "0 8px",
                      borderBottom: "1px solid " + V.outv,
                      font: "400 10px/1.3 " + t.font,
                      color: V.ink2,
                    }}
                  >
                    {state.textModeStatus}
                  </div>
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
                    <div style={sectionLabelStyle}>NEARBY OBJECTS</div>
                    {TEXT_MODE_OBJECTS.map((o) => {
                      const selected = state.textModeSelectedObject === o.id;
                      const held = state.textModeHeldObject === o.localId;
                      return (
                        <div
                          key={o.id}
                          onClick={() => actions.setTextModeSelectedObject(o.id)}
                          onKeyDown={(e) =>
                            verbKey(e, () => actions.setTextModeSelectedObject(o.id))
                          }
                          role="button"
                          tabIndex={0}
                          aria-label={"Select " + o.name}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minHeight: "44px",
                            padding: "0 8px",
                            borderBottom: "1px solid " + V.outv,
                            cursor: "pointer",
                          }}
                        >
                          <Icon name="box" size={16} style={{ color: V.ink2, flex: "none" }} />
                          <span
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: "flex",
                              flexDirection: "column",
                              gap: "2px",
                            }}
                          >
                            <span
                              style={{
                                font: "600 11px/1.3 " + t.font,
                                color: selected ? V.pri : V.ink,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {o.name}
                            </span>
                            <span
                              style={{
                                font: "400 10px/1.3 " + t.font,
                                color: V.ink2,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {"object " + o.localId + " — (" + o.x + ", " + o.y + ", " + o.z + ")"}
                            </span>
                          </span>
                          {held ? (
                            <span
                              style={{
                                flex: "none",
                                font: "700 9px/1 " + t.font,
                                letterSpacing: ".08em",
                                color: V.pri,
                              }}
                            >
                              HELD
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        flex: "none",
                        padding: "4px 8px",
                        borderBottom: "1px solid " + V.outv,
                      }}
                    >
                      <KInteractive
                        as="span"
                        label="Touch selected object"
                        onClick={() => actions.textModeTouch()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModeTouch())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        TOUCH
                      </KInteractive>
                      <KInteractive
                        as="span"
                        label="Grab selected object"
                        onClick={() => actions.textModeGrab()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModeGrab())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        GRAB
                      </KInteractive>
                      <KInteractive
                        as="span"
                        label="Release held object"
                        onClick={() => actions.textModeRelease()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModeRelease())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        RELEASE
                      </KInteractive>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        flex: "none",
                        padding: "4px 8px",
                        borderBottom: "1px solid " + V.outv,
                      }}
                    >
                      {["-X", "+X", "-Y", "+Y"].map((d) => {
                        const dx = d === "-X" ? -0.5 : d === "+X" ? 0.5 : 0;
                        const dy = d === "-Y" ? -0.5 : d === "+Y" ? 0.5 : 0;
                        return (
                          <KInteractive
                            as="span"
                            key={d}
                            label={"Move held object " + d + ", 0.5 metres"}
                            onClick={() => actions.textModeNudge(dx, dy)}
                            onKeyDown={(e) =>
                              verbKey(e, () => actions.textModeNudge(dx, dy))
                            }
                            role="button"
                            tabIndex={0}
                            style={verbStyle}
                          >
                            {d}
                          </KInteractive>
                        );
                      })}
                    </div>
                    <div style={sectionLabelStyle}>LANDMARKS</div>
                    {textModeLandmarks.map((l) => {
                      const selected = state.textModeSelectedLandmark === l.id;
                      return (
                        <div
                          key={l.id}
                          onClick={() => actions.setTextModeSelectedLandmark(l.id)}
                          onKeyDown={(e) =>
                            verbKey(e, () => actions.setTextModeSelectedLandmark(l.id))
                          }
                          role="button"
                          tabIndex={0}
                          aria-label={"Select landmark " + l.name}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            minHeight: "44px",
                            padding: "0 8px",
                            borderBottom: "1px solid " + V.outv,
                            cursor: "pointer",
                          }}
                        >
                          <Icon
                            name="map-pin"
                            size={16}
                            style={{ color: V.ink2, flex: "none" }}
                          />
                          <span
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: "flex",
                              flexDirection: "column",
                              gap: "2px",
                            }}
                          >
                            <span
                              style={{
                                font: "600 11px/1.3 " + t.font,
                                color: selected ? V.pri : V.ink,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {l.name}
                            </span>
                            <span
                              style={{
                                font: "400 10px/1.3 " + t.font,
                                color: V.ink2,
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {l.desc || ""}
                            </span>
                          </span>
                        </div>
                      );
                    })}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flex: "none",
                        minHeight: "44px",
                        padding: "6px 8px",
                        borderBottom: "1px solid " + V.outv,
                      }}
                    >
                      <input
                        value={state.textModeLandmarkName}
                        onChange={(e) => actions.setTextModeLandmarkName(e.target.value)}
                        placeholder="Landmark name"
                        aria-label="New landmark name"
                        style={inputStyle}
                      />
                      <KInteractive
                        as="span"
                        label="Create landmark here"
                        onClick={() => actions.textModeCreateLandmark()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModeCreateLandmark())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        CREATE
                      </KInteractive>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        flex: "none",
                        padding: "4px 8px",
                        borderBottom: "1px solid " + V.outv,
                      }}
                    >
                      <KInteractive
                        as="span"
                        label="Teleport to selected landmark"
                        onClick={() => actions.textModeTeleportLandmark()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModeTeleportLandmark())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        TELEPORT TO LANDMARK
                      </KInteractive>
                    </div>
                    <div style={sectionLabelStyle}>GESTURES + ANIMATIONS</div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flex: "none",
                        minHeight: "44px",
                        padding: "6px 8px",
                        borderBottom: "1px solid " + V.outv,
                      }}
                    >
                      <input
                        value={state.textModeGestureUuid}
                        onChange={(e) => actions.setTextModeGestureUuid(e.target.value)}
                        placeholder="Gesture item UUID"
                        aria-label="Gesture item UUID"
                        style={inputStyle}
                      />
                      <KInteractive
                        as="span"
                        label="Play gesture"
                        onClick={() => actions.textModePlayGesture()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModePlayGesture())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        PLAY
                      </KInteractive>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flex: "none",
                        minHeight: "44px",
                        padding: "6px 8px",
                        borderBottom: "1px solid " + V.outv,
                      }}
                    >
                      <input
                        value={state.textModeAnimUuid}
                        onChange={(e) => actions.setTextModeAnimUuid(e.target.value)}
                        placeholder="Animation UUID"
                        aria-label="Animation UUID"
                        style={inputStyle}
                      />
                      <KInteractive
                        as="span"
                        label="Start animation"
                        onClick={() => actions.textModeStartAnim()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModeStartAnim())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        START
                      </KInteractive>
                      <KInteractive
                        as="span"
                        label="Stop animation"
                        onClick={() => actions.textModeStopAnim()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModeStopAnim())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        STOP
                      </KInteractive>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "6px",
                        flex: "none",
                        padding: "4px 8px",
                      }}
                    >
                      <KInteractive
                        as="span"
                        label="Stop all animations"
                        onClick={() => actions.textModeStopAllAnims()}
                        onKeyDown={(e) => verbKey(e, () => actions.textModeStopAllAnims())}
                        role="button"
                        tabIndex={0}
                        style={verbStyle}
                      >
                        STOP ALL ANIMATIONS
                      </KInteractive>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D270 (A-list item 11, piece 9): the CAMERA panel — a floating
          docked-model panel (registry camera), rendered beside the worn
          HUDs under the same chrome contract: drag-by-title-bar, keyboard
          nudge, whole-panel clamp, 24x24 close, 44px rows, focus-visible
          ring. It is NOT in HUDS/hudOn: it opens from the picker's LAYOUT
          PANELS section. Minimised collapses to the bar (the registry's
          48-dp header strip, rendered here as the bar alone). The body is
          fixed height, no scroll: set row + mode pills + heading row +
          pitch row = 32 + 56 + 56 + 44 + 44 = 232. The mode pills,
          heading and pitch readouts share the CAM HUD's state (cCam /
          cHdg / cPitch); heading displays normalised 0-359 and pitch
          carries the region readout's DN / UP / LVL tag. */}
      {state.cameraPanelOpen ? (
        (() => {
          const cameraDef = DEVICES[state.device]?.keypad
            ? { x: CAMERA_PANEL.flipX, y: CAMERA_PANEL.flipY }
            : { x: CAMERA_PANEL.x, y: CAMERA_PANEL.y };
          const cameraPos = state.hudPos[CAMERA_PANEL.id] || cameraDef;
          const cameraHdgText =
            String(((Math.round(state.cHdg) % 360) + 360) % 360).padStart(3, "0") + "°";
          const cameraPitchText =
            Math.round(state.cPitch) +
            "° · " +
            (state.cPitch > 2 ? "DN" : state.cPitch < -2 ? "UP" : "LVL");
          const nudgeStyle = {
            width: "44px",
            height: "44px",
            flex: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: V.rs,
            background: V.sec2,
            color: ink(V.sec2, [V.bg, V.onpri, V.ink]),
            font: "700 12px/1 " + t.font,
            cursor: "pointer",
          };
          return (
            <div
              data-camera-panel="true"
              onPointerDown={(e) => actions.hudDrag(CAMERA_PANEL.id, e, cameraDef)}
              onKeyDown={(e) => actions.hudNudge(CAMERA_PANEL.id, e, cameraDef)}
              tabIndex={0}
              role="group"
              aria-label={CAMERA_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: cameraPos.x + "px",
                top: cameraPos.y + "px",
                width: CAMERA_PANEL.w + "px",
                height: state.cameraMinimised ? "auto" : CAMERA_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {CAMERA_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleCameraMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleCameraMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={`Close ${CAMERA_PANEL.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleCameraPanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleCameraPanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.cameraMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {CAMERA_PANEL.set}
                    </span>
                    <KInteractive
                      as="span"
                      label="Reset camera to default framing"
                      onClick={() => actions.cameraReset()}
                      onKeyDown={(e) => verbKey(e, () => actions.cameraReset())}
                      role="button"
                      tabIndex={0}
                      aria-label="Reset camera to default framing"
                      style={{
                        flex: "none",
                        minHeight: "44px",
                        padding: "0 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: V.rs,
                        background: V.sec2,
                        color: ink(V.sec2, [V.bg, V.onpri, V.ink]),
                        font: "700 10px/1 " + t.font,
                        letterSpacing: ".08em",
                        cursor: "pointer",
                      }}
                    >
                      RESET
                    </KInteractive>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "6px 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    {["ORBIT", "MOUSELOOK"].map((m) => {
                      const active = state.cCam === m;
                      return (
                        <KInteractive
                          as="span"
                          key={m}
                          label={"Camera mode " + m}
                          onClick={() => actions.setCameraMode(m)}
                          onKeyDown={(e) => verbKey(e, () => actions.setCameraMode(m))}
                          role="button"
                          tabIndex={0}
                          aria-pressed={active}
                          aria-label={"Camera mode " + m}
                          style={{
                            flex: "1",
                            minHeight: "44px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: V.rs,
                            border: "1px solid " + (active ? V.pri : V.outv),
                            background: active ? V.pri : "transparent",
                            color: active ? V.onpri : V.ink2,
                            font: "700 10px/1 " + t.font,
                            letterSpacing: ".08em",
                            cursor: "pointer",
                          }}
                        >
                          {m}
                        </KInteractive>
                      );
                    })}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "0 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        font: "700 10px/1 " + t.font,
                        letterSpacing: ".1em",
                        color: V.ink2,
                        width: "64px",
                        flex: "none",
                      }}
                    >
                      HEADING
                    </span>
                    <span style={{ flex: 1, font: "600 12px/1 " + t.font, color: V.ink }}>
                      {cameraHdgText}
                    </span>
                    <KInteractive
                      as="span"
                      label="Heading minus 15 degrees"
                      onClick={() => actions.cameraNudgeHdg(-1)}
                      onKeyDown={(e) => verbKey(e, () => actions.cameraNudgeHdg(-1))}
                      role="button"
                      tabIndex={0}
                      aria-label="Heading minus 15 degrees"
                      style={nudgeStyle}
                    >
                      ◄
                    </KInteractive>
                    <KInteractive
                      as="span"
                      label="Heading plus 15 degrees"
                      onClick={() => actions.cameraNudgeHdg(1)}
                      onKeyDown={(e) => verbKey(e, () => actions.cameraNudgeHdg(1))}
                      role="button"
                      tabIndex={0}
                      aria-label="Heading plus 15 degrees"
                      style={nudgeStyle}
                    >
                      ►
                    </KInteractive>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "0 8px",
                    }}
                  >
                    <span
                      style={{
                        font: "700 10px/1 " + t.font,
                        letterSpacing: ".1em",
                        color: V.ink2,
                        width: "64px",
                        flex: "none",
                      }}
                    >
                      PITCH
                    </span>
                    <span style={{ flex: 1, font: "600 12px/1 " + t.font, color: V.ink }}>
                      {cameraPitchText}
                    </span>
                    <KInteractive
                      as="span"
                      label="Pitch up 10 degrees"
                      onClick={() => actions.cameraNudgePitch(-1)}
                      onKeyDown={(e) => verbKey(e, () => actions.cameraNudgePitch(-1))}
                      role="button"
                      tabIndex={0}
                      aria-label="Pitch up 10 degrees"
                      style={nudgeStyle}
                    >
                      ▲
                    </KInteractive>
                    <KInteractive
                      as="span"
                      label="Pitch down 10 degrees"
                      onClick={() => actions.cameraNudgePitch(1)}
                      onKeyDown={(e) => verbKey(e, () => actions.cameraNudgePitch(1))}
                      role="button"
                      tabIndex={0}
                      aria-label="Pitch down 10 degrees"
                      style={nudgeStyle}
                    >
                      ▼
                    </KInteractive>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: "none", minHeight: "44px", padding: "0 8px", borderTop: "1px solid " + V.outv }}>
                    <span style={{ font: "700 10px/1 " + t.font, letterSpacing: ".1em", color: V.ink2, width: "64px", flex: "none" }}>SIT CAM</span>
                    <span style={{ flex: 1, font: "600 12px/1 " + t.font, color: V.ink }}>{(state.cSitCam || "off").toUpperCase()}</span>
                    <KInteractive as="span"
                      label={state.cSitCam === "active" ? "Stand up and discard sit camera framing" : state.cSitCam === "saved" ? "Return to saved sit camera framing" : "Activate sit camera framing"}
                      onClick={() => actions.sitCameraToggle()}
                      onKeyDown={(e) => verbKey(e, () => actions.sitCameraToggle())}
                      role="button" tabIndex={0}
                      aria-label={state.cSitCam === "active" ? "Stand up and discard sit camera framing" : state.cSitCam === "saved" ? "Return to saved sit camera framing" : "Activate sit camera framing"}
                      style={{ flex: "none", minHeight: "44px", padding: "0 14px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: V.rs, background: V.sec2, color: ink(V.sec2, [V.bg, V.onpri, V.ink]), font: "700 10px/1 " + t.font, letterSpacing: ".08em", cursor: "pointer" }}>
                      {state.cSitCam === "active" ? "STAND" : state.cSitCam === "saved" ? "RETURN" : "SIT"}
                    </KInteractive>
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      {/* D271: the VOICE panel (registry voice) — the editor for the voice
          state the VoiceChatBar drives; the bar stays the compact control
          and this panel edits the same state with full readouts. Channel
          follows the Chat tab via the shared voiceChannelName; speaking is
          the bar's derived state; the wave bars are the bar's five. The
          body is fixed height, no scroll; minimise collapses to the bar. */}
      {state.voicePanelOpen ? (
        (() => {
          const voiceDef = DEVICES[state.device]?.keypad
            ? { x: VOICE_PANEL.flipX, y: VOICE_PANEL.flipY }
            : { x: VOICE_PANEL.x, y: VOICE_PANEL.y };
          const voicePos = state.hudPos[VOICE_PANEL.id] || voiceDef;
          const voiceChannel = voiceChannelName(state.tabs.Chat, state.chip);
          const voiceSpeakingNow = voiceSpeaking(
            state.voiceMode,
            state.voicePttHeld
          );
          const voiceModeColor = voiceSpeakingNow
            ? V.ok
            : state.voiceMode === "ptt"
              ? V.warn
              : V.err;
          const voiceBarColor = voiceSpeakingNow ? voiceModeColor : V.outv;
          const voiceBars = voiceBarHeights(voiceSpeakingNow, reducedMotion);
          const holdDisabled = state.voiceMode !== "ptt";
          return (
            <div
              data-voice-panel="true"
              onPointerDown={(e) => actions.hudDrag(VOICE_PANEL.id, e, voiceDef)}
              onKeyDown={(e) => actions.hudNudge(VOICE_PANEL.id, e, voiceDef)}
              tabIndex={0}
              role="group"
              aria-label={VOICE_PANEL.name + " panel — arrow keys move it"}
              style={{
                position: "absolute",
                boxSizing: "border-box",
                left: voicePos.x + "px",
                top: voicePos.y + "px",
                width: VOICE_PANEL.w + "px",
                height: state.voiceMinimised ? "auto" : VOICE_PANEL.h + "px",
                display: "flex",
                flexDirection: "column",
                zIndex: 7,
                background: "rgba(0,0,0,.34)",
                border: "1px solid " + V.pri,
                borderRadius: V.rs,
                boxShadow: "0 6px 20px rgba(0,0,0,.5)",
                cursor: "grab",
                touchAction: "none",
                userSelect: "none",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  padding: "4px 5px",
                  background: V.pri,
                  color: V.onpri,
                  flex: "none",
                }}
              >
                <Icon name="grip-horizontal" size={12} />
                <span
                  style={{
                    flex: 1,
                    font: "700 8.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {VOICE_PANEL.name}
                </span>
                <KInteractive
                  as="span"
                  label="Minimise panel"
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleVoiceMinimise();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleVoiceMinimise();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Minimise panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="minus" size={12} />
                </KInteractive>
                <KInteractive
                  as="span"
                  label={`Close ${VOICE_PANEL.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    actions.toggleVoicePanel(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      actions.toggleVoicePanel(false);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label="Close panel"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    position: "relative",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "24px",
                    height: "24px",
                    flex: "none",
                  }}
                >
                  <Icon name="x" size={12} />
                </KInteractive>
              </div>
              {!state.voiceMinimised ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "0 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        font: "600 11px/1.3 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {VOICE_PANEL.set}
                    </span>
                    <KInteractive
                      as="span"
                      label="Reset voice to muted"
                      onClick={() => actions.voiceReset()}
                      onKeyDown={(e) => verbKey(e, () => actions.voiceReset())}
                      role="button"
                      tabIndex={0}
                      aria-label="Reset voice to muted"
                      style={{
                        flex: "none",
                        minHeight: "44px",
                        padding: "0 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: V.rs,
                        background: V.sec2,
                        color: ink(V.sec2, [V.bg, V.onpri, V.ink]),
                        font: "700 10px/1 " + t.font,
                        letterSpacing: ".08em",
                        cursor: "pointer",
                      }}
                    >
                      RESET
                    </KInteractive>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "0 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    {[
                      { id: "muted", label: "MUTED" },
                      { id: "active", label: "OPEN MIC" },
                      { id: "ptt", label: "PTT" },
                    ].map((m) => {
                      const active = state.voiceMode === m.id;
                      return (
                        <KInteractive
                          as="span"
                          key={m.id}
                          label={"Voice mode " + m.label}
                          onClick={() => actions.setVoiceMode(m.id)}
                          onKeyDown={(e) =>
                            verbKey(e, () => actions.setVoiceMode(m.id))
                          }
                          role="button"
                          tabIndex={0}
                          aria-pressed={active}
                          aria-label={"Voice mode " + m.label}
                          style={{
                            flex: "1",
                            minHeight: "44px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: V.rs,
                            border: "1px solid " + (active ? V.pri : V.outv),
                            background: active ? V.pri : "transparent",
                            color: active ? V.onpri : V.ink2,
                            font: "700 10px/1 " + t.font,
                            letterSpacing: ".08em",
                            cursor: "pointer",
                          }}
                        >
                          {m.label}
                        </KInteractive>
                      );
                    })}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "0 8px",
                      borderBottom: "1px solid " + V.outv,
                    }}
                  >
                    <div
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: "3px",
                      }}
                    >
                      <span
                        style={{
                          font: "500 11px/1.2 " + t.font,
                          color: V.ink2,
                          overflow: "hidden",
                          whiteSpace: "nowrap",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {voiceChannel}
                      </span>
                      <span
                        style={{
                          font: "700 10px/1 " + t.font,
                          letterSpacing: ".1em",
                          color: voiceModeColor,
                        }}
                      >
                        {voiceModeLabel(state.voiceMode, state.voicePttHeld)}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "2px",
                        height: "16px",
                        flex: "none",
                      }}
                    >
                      {voiceBars.map((h, i) => (
                        <span
                          key={i}
                          style={{
                            width: "2.5px",
                            height: h + "px",
                            background: voiceBarColor,
                            borderRadius: "1px",
                            flex: "none",
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      flex: "none",
                      minHeight: "44px",
                      padding: "0 8px",
                    }}
                  >
                    <KInteractive
                      as="button"
                      label="Hold to talk"
                      disabled={holdDisabled}
                      onPointerDown={() => {
                        if (state.voiceMode === "ptt") actions.setVoicePttHeld(true);
                      }}
                      onPointerUp={() => actions.setVoicePttHeld(false)}
                      onPointerLeave={() => actions.setVoicePttHeld(false)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (state.voiceMode === "ptt") actions.setVoicePttHeld(true);
                        }
                      }}
                      onKeyUp={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          actions.setVoicePttHeld(false);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label="Hold to talk"
                      style={{
                        flex: "none",
                        minHeight: "44px",
                        padding: "0 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: V.rs,
                        background: state.voicePttHeld ? V.pri : V.surf2,
                        color: state.voicePttHeld
                          ? ink(V.pri, [V.bg, V.onpri, V.ink])
                          : V.ink,
                        border:
                          "1px solid " + (state.voicePttHeld ? V.pri : V.outv),
                        font: "700 10px/1 " + t.font,
                        letterSpacing: ".14em",
                        cursor: "pointer",
                        opacity: holdDisabled ? 0.5 : 1,
                        userSelect: "none",
                      }}
                    >
                      HOLD TO TALK
                    </KInteractive>
                  </div>
                </>
              ) : null}
            </div>
          );
        })()
      ) : null}

      <KInteractive
        label="Open HUD picker"
        onClick={() => actions.setHudPicker(true)}
        style={{
          ...overlayBtn,
          position: "absolute",
          left: "14px",
          bottom: "14px",
          zIndex: 7,
        }}
      >
        <Icon name="layers" size={21} />
        {hudPanels.length ? (
          <span
            style={{
              position: "absolute",
              top: "-6px",
              right: "-6px",
              minWidth: "18px",
              height: "18px",
              padding: "0 5px",
              borderRadius: "9px",
              background: V.bdg,
              color: V.onbdg,
              font: "700 9.5px/18px " + t.font,
              textAlign: "center",
            }}
          >
            {hudPanels.length}
          </span>
        ) : null}
      </KInteractive>

      {/* D250 (A5): the Gestures sheet chip — Android's world_gestures_chip
          in WorldScreen's HUD cockpit. Right of the right-hand fly /
          snapshot column (right:72px): the bottom-left cluster is the
          move pad / HUD picker, so the right cluster is the free cockpit
          spot, mirroring the vanilla gesturesBtnStyle. */}
      <KInteractive
        label="Open gestures"
        onClick={() => actions.setGesturesOpen(true)}
        style={{
          ...overlayBtn,
          position: "absolute",
          right: "72px",
          bottom: "14px",
          zIndex: 7,
        }}
      >
        <Icon name="sparkles" size={21} />
        {gestureActiveCount ? (
          <span
            style={{
              position: "absolute",
              top: "-6px",
              right: "-6px",
              minWidth: "18px",
              height: "18px",
              padding: "0 5px",
              borderRadius: "9px",
              background: V.bdg,
              color: V.onbdg,
              font: "700 9.5px/18px " + t.font,
              textAlign: "center",
            }}
          >
            {gestureActiveCount}
          </span>
        ) : null}
      </KInteractive>

      {/* D307: the touch-only joystick is hidden on the keypad device —
          on the 320x404 flip scene it overlapped the AO panel by
          6,944px^2 (d307 probe) and its drag surface is dead weight
          without touch; flip movement stays on the pad grid below,
          which gains the chevrons' Enter/Space handling here. */}
      {!DEVICES[state.device]?.keypad && <VirtualJoystick />}
      <div
        style={{
          position: "absolute",
          right: "14px",
          bottom: "14px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        <KInteractive
          label="Fly up"
          aria-label="Fly up"
          role="button"
          tabIndex={0}
          onMouseDown={actions.flyUpDown}
          onMouseUp={actions.flyRelease}
          onMouseLeave={actions.flyRelease}
          onTouchStart={actions.flyUpDown}
          onTouchEnd={actions.flyRelease}
          onTouchCancel={actions.flyRelease}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.flyUpDown();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.flyRelease();
            }
          }}
          onClick={() => {
            actions.flyUpDown();
            actions.flyRelease();
          }}
          style={{
            width: "46px",
            height: "46px",
            borderRadius: V.rs,
            background: state.cHeld === "up" ? V.pri : V.surf,
            border: "1px solid " + V.outv,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: state.cHeld === "up" ? V.onpri : V.pri,
            cursor: "pointer",
          }}
        >
          <Icon name="arrow-up-from-line" size={20} />
        </KInteractive>
        <KInteractive
          label="Fly down"
          aria-label="Fly down"
          role="button"
          tabIndex={0}
          onMouseDown={actions.flyDnDown}
          onMouseUp={actions.flyRelease}
          onMouseLeave={actions.flyRelease}
          onTouchStart={actions.flyDnDown}
          onTouchEnd={actions.flyRelease}
          onTouchCancel={actions.flyRelease}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.flyDnDown();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.flyRelease();
            }
          }}
          onClick={() => {
            actions.flyDnDown();
            actions.flyRelease();
          }}
          style={{
            width: "46px",
            height: "46px",
            borderRadius: V.rs,
            background: state.cHeld === "dn" ? V.pri : V.surf,
            border: "1px solid " + V.outv,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: state.cHeld === "dn" ? V.onpri : V.pri,
            cursor: "pointer",
          }}
        >
          <Icon name="arrow-down-from-line" size={20} />
        </KInteractive>
        <KInteractive
          label="Take snapshot"
          aria-label="Take snapshot"
          role="button"
          tabIndex={0}
          onClick={() => actions.notify("Snapshot captured to inventory")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.notify("Snapshot captured to inventory");
            }
          }}
          style={{
            width: "46px",
            height: "46px",
            borderRadius: V.rs,
            background: V.pri,
            color: V.onpri,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <Icon name="camera" size={20} />
        </KInteractive>
      </div>

      {state.hudPicker ? (
        <div
          data-picker-sheet="hud"
          onClick={() => actions.setHudPicker(false)}
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,.55)",
            zIndex: 9,
          }}
        >
          <div style={sheetStyle} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "9px",
                marginBottom: "6px",
              }}
            >
              <Icon name="layers" size={17} style={{ color: V.pri }} />
              <span
                style={{
                  flex: 1,
                  font: "600 12px/1 " + t.font,
                  letterSpacing: ".2em",
                  color: V.pri,
                }}
              >
                WORN HUDS
              </span>
              <KInteractive
                as="span"
                onClick={() => actions.setHudPicker(false)}
                label="Done picking HUDs"
                style={{
                  position: "relative",
                  font: "400 11px/1 " + t.font,
                  color: V.ink2,
                  cursor: "pointer",
                }}
              >
                DONE
              </KInteractive>
            </div>
            <div
              style={{
                font: "400 11px/1.6 " + t.font,
                color: V.ink2,
                marginBottom: "6px",
              }}
            >
              Tick a HUD to paint it over the world view. Drag anywhere on the panel
              — or focus it and use the arrow keys — to move it.
            </div>
            <div style={{ font: "600 11px/1.6 " + t.font, letterSpacing: ".14em", color: V.ink2 }}>
              {"HUD SCALE · " + state.hudScale.toFixed(2) + "×"}
            </div>
            <input
              aria-label="HUD scale"
              type="range"
              min="0.5"
              max="1.75"
              step="0.05"
              value={state.hudScale}
              onChange={(e) => actions.setHudScale(Math.min(1.75, Math.max(0.5, parseFloat(e.target.value) || 1)))}
              style={{ width: "100%", minHeight: "44px" }}
            />
            <div style={{ font: "600 11px/1.6 " + t.font, letterSpacing: ".14em", color: V.ink2 }}>
              {"EDGE PADDING · " + (state.hudPadPreset === "custom" ? "Custom" : HUD_PAD_PRESETS.find((pp) => pp.id === state.hudPadPreset).label) + " · " + state.hudPad + "px"}
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {HUD_PAD_PRESETS.map((pp) => (
                <KInteractive
                  key={pp.id}
                  onClick={() => { actions.setHudPadPreset(pp.id); actions.setHudPad(pp.pad); }}
                  label={pp.label}
                  aria-pressed={state.hudPadPreset === pp.id}
                  style={{
                    display: "flex", alignItems: "center", minHeight: "44px", padding: "0 12px", cursor: "pointer",
                    border: "1px solid " + (state.hudPadPreset === pp.id ? V.pri : V.outv), borderRadius: V.rs,
                    background: state.hudPadPreset === pp.id ? V.pri : "transparent",
                    color: state.hudPadPreset === pp.id ? V.onpri : V.ink2,
                    font: "600 11px/1 " + t.font,
                  }}
                >
                  {pp.label}
                </KInteractive>
              ))}
            </div>
            <input
              aria-label="HUD edge padding"
              type="range"
              min="0"
              max="40"
              step="2"
              value={state.hudPad}
              onChange={(e) => { actions.setHudPad(parseInt(e.target.value, 10) || 0); actions.setHudPadPreset("custom"); }}
              style={{ width: "100%", minHeight: "44px" }}
            />
            <div role="status" style={{ font: "400 11px/1.6 " + t.font, color: V.ink2, marginBottom: "6px" }}>
              {"Scale " + state.hudScale.toFixed(2) + "× (0.50–1.75) · edge padding " + state.hudPad + "px — edge HUDs stop at centre, centred HUDs recentre."}
            </div>
            {HUDS.map((h) => {
              const on = !!state.hudOn[h.id];
              return (
                <KInteractive
                  key={h.id}
                  onClick={() => actions.toggleHud(h.id)}
                  label={h.name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "11px",
                    minHeight: "48px",
                    padding: "0 2px",
                    cursor: "pointer",
                    borderBottom: "1px solid " + V.outv,
                    color: on ? V.ink : V.ink2,
                  }}
                >
                  <span
                    style={{
                      width: "22px",
                      height: "22px",
                      flex: "none",
                      borderRadius: "3px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid " + (on ? V.pri : V.outv),
                      background: on ? V.pri : "transparent",
                      color: V.onpri,
                    }}
                  >
                    {on ? <Icon name="check" size={14} /> : null}
                  </span>
                  <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                    {h.name}
                  </span>
                  <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                    {h.attach + " · " + h.w + "×" + h.h + "px"}
                  </span>
                </KInteractive>
              );
            })}
            {/* D261: LAYOUT PANELS — floating panels from the layout
                registry, not worn HUDs. They open over the world view
                with the same drag, clamp and close chrome; the row is a
                navigation (it opens the panel and closes this sheet),
                not a toggle. */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "9px",
                margin: "12px 0 6px",
              }}
            >
              <Icon name="layout-grid" size={17} style={{ color: V.pri }} />
              <span
                style={{
                  flex: 1,
                  font: "600 12px/1 " + t.font,
                  letterSpacing: ".2em",
                  color: V.pri,
                }}
              >
                LAYOUT PANELS
              </span>
            </div>
            <div
              style={{
                font: "400 11px/1.6 " + t.font,
                color: V.ink2,
                marginBottom: "6px",
              }}
            >
              Panels from the layout registry — floating editors, not
              attachments. Tap one to open it over the world view.
            </div>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleAoPanel();
              }}
              label={
                state.aoPanelOpen
                  ? "Close animation override panel"
                  : "Open animation override panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.aoPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="person-standing"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                ANIMATION OVERRIDE
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.aoPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.togglePoserPanel();
              }}
              label={
                state.poserPanelOpen
                  ? "Close poser panel"
                  : "Open poser panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.poserPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="accessibility"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                POSER
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.poserPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.togglePhotoPanel();
              }}
              label={
                state.photoPanelOpen
                  ? "Close photo tools panel"
                  : "Open photo tools panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.photoPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="aperture"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                PHOTO TOOLS
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.photoPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleMaterialPanel();
              }}
              label={
                state.materialPanelOpen
                  ? "Close material editor panel"
                  : "Open material editor panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.materialPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="palette"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                MATERIAL EDITOR
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.materialPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleGeometryPanel();
              }}
              label={
                state.geometryPanelOpen
                  ? "Close prim geometry panel"
                  : "Open prim geometry panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.geometryPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="box"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                PRIM GEOMETRY
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.geometryPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleHoldPadsPanel();
              }}
              label={
                state.holdPadsPanelOpen
                  ? "Close planet hold pads panel"
                  : "Open planet hold pads panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.holdPadsPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="gamepad-2"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                PLANET HOLD PADS
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.holdPadsPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleAreaSearchPanel();
              }}
              label={
                state.areaSearchPanelOpen
                  ? "Close area search panel"
                  : "Open area search panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.areaSearchPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="search"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                AREA SEARCH
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.areaSearchPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleBlacklistPanel();
              }}
              label={
                state.blacklistPanelOpen
                  ? "Close blacklist panel"
                  : "Open blacklist panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.blacklistPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="volume-x"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                BLACKLIST
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.blacklistPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleAutomationPanel();
              }}
              label={
                state.automationPanelOpen
                  ? "Close automation panel"
                  : "Open automation panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.automationPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="bot"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                AUTOMATION
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.automationPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleTextModePanel();
              }}
              label={
                state.textModePanelOpen
                  ? "Close text mode panel"
                  : "Open text mode panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.textModePanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="type"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                TEXT MODE
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.textModePanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleCameraPanel();
              }}
              label={
                state.cameraPanelOpen
                  ? "Close camera panel"
                  : "Open camera panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.cameraPanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="video"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                CAMERA
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.cameraPanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
            <KInteractive
              onClick={() => {
                actions.setHudPicker(false);
                actions.toggleVoicePanel();
              }}
              label={
                state.voicePanelOpen
                  ? "Close voice panel"
                  : "Open voice panel"
              }
              style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                minHeight: "48px",
                padding: "0 2px",
                cursor: "pointer",
                borderBottom: "1px solid " + V.outv,
                color: state.voicePanelOpen ? V.ink : V.ink2,
              }}
            >
              <Icon
                name="mic"
                size={17}
                style={{ color: V.pri, flex: "none" }}
              />
              <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                VOICE
              </span>
              <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                {state.voicePanelOpen ? "OPEN" : "FLOATING · closed"}
              </span>
            </KInteractive>
          </div>
        </div>
      ) : null}

      {state.targetPicker ? (
        <div
          data-picker-sheet="target"
          onClick={() => actions.setTargetPicker(false)}
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,.55)",
            zIndex: 9,
          }}
        >
          <div style={sheetStyle} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "9px",
                marginBottom: "6px",
              }}
            >
              <Icon name="crosshair" size={17} style={{ color: V.pri }} />
              <span
                style={{
                  flex: 1,
                  font: "600 12px/1 " + t.font,
                  letterSpacing: ".2em",
                  color: V.pri,
                }}
              >
                PICK A TARGET
              </span>
              <KInteractive
                as="span"
                onClick={() => actions.setTargetPicker(false)}
                label="Close target picker"
                style={{
                  position: "relative",
                  font: "400 11px/1 " + t.font,
                  color: V.ink2,
                  cursor: "pointer",
                }}
              >
                CLOSE
              </KInteractive>
            </div>
            <div
              style={{
                font: "400 11px/1.6 " + t.font,
                color: V.ink2,
                marginBottom: "6px",
              }}
            >
              Touch, sit, or IM whatever you select — precise picking without
              pixel-hunting the scene.
            </div>
            {TARGETS.map((x) => (
              <KInteractive
                key={x.id}
                onClick={() => {
                  actions.setTarget(x.id);
                  actions.setTargetPicker(false);
                }}
                label={x.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "11px",
                  minHeight: "48px",
                  padding: "0 2px",
                  cursor: "pointer",
                  borderBottom: "1px solid " + V.outv,
                  color: state.target === x.id ? V.pri : V.ink,
                }}
              >
                <Icon name={x.icon} size={17} style={{ color: V.pri }} />
                <span style={{ flex: 1, font: "500 13px/1.25 " + t.font }}>
                  {x.name}
                </span>
                <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
                  {x.meta}
                </span>
              </KInteractive>
            ))}
          </div>
        </div>
      ) : null}

      {/* D250 (A5): the Gestures sheet — Android WorldGesturesSheet.kt at
          f1b4c402 (ThemedToolPanel: Active + Inventory sections, play +
          activate/deactivate). Same picker-sheet shape as the HUD / target
          pickers, but the inner sheet stops propagation so playing or
          toggling a gesture does NOT close the sheet — several gestures
          are played in one visit. */}
      {state.gesturesOpen ? (
        <div
          data-picker-sheet="gestures"
          onClick={() => actions.setGesturesOpen(false)}
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0,0,0,.55)",
            zIndex: 9,
          }}
        >
          <div style={sheetStyle} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "9px",
                marginBottom: "6px",
              }}
            >
              <Icon name="sparkles" size={17} style={{ color: V.pri }} />
              <span
                style={{
                  flex: 1,
                  font: "600 12px/1 " + t.font,
                  letterSpacing: ".2em",
                  color: V.pri,
                }}
              >
                GESTURES
              </span>
              <KInteractive
                as="span"
                onClick={() => actions.setGesturesOpen(false)}
                label="Done with gestures"
                style={{
                  position: "relative",
                  font: "400 11px/1 " + t.font,
                  color: V.ink2,
                  cursor: "pointer",
                }}
              >
                DONE
              </KInteractive>
            </div>
            <div
              style={{
                font: "400 11px/1.6 " + t.font,
                color: V.ink2,
                marginBottom: "6px",
              }}
            >
              {gestureActiveCount} active · tap play to use a gesture
              in-world
            </div>
            <div
              style={{
                font: "600 11px/1 " + t.font,
                letterSpacing: ".18em",
                color: V.pri,
                margin: "10px 0 2px",
              }}
            >
              ACTIVE GESTURES ({gestureActiveCount})
            </div>
            {gestureActiveRows.length === 0 ? (
              <div
                style={{
                  font: "400 11px/1.6 " + t.font,
                  color: V.ink2,
                  padding: "6px 0",
                }}
              >
                No active gestures yet. Activate one from your inventory
                below.
              </div>
            ) : (
              gestureActiveRows.map((g) => (
                <GestureRow
                  key={g.id}
                  V={V}
                  t={t}
                  ink={ink}
                  g={g}
                  section="active"
                  isActive
                  actions={actions}
                />
              ))
            )}
            <div
              style={{
                font: "600 11px/1 " + t.font,
                letterSpacing: ".18em",
                color: V.pri,
                margin: "10px 0 2px",
              }}
            >
              INVENTORY GESTURES ({GESTURES_INVENTORY.length})
            </div>
            {GESTURES_INVENTORY.length === 0 ? (
              <div
                style={{
                  font: "400 11px/1.6 " + t.font,
                  color: V.ink2,
                  padding: "6px 0",
                }}
              >
                Open your Gestures folder in Inventory if your gestures have
                not loaded yet.
              </div>
            ) : (
              GESTURES_INVENTORY.map((g) => (
                <GestureRow
                  key={g.id}
                  V={V}
                  t={t}
                  ink={ink}
                  g={g}
                  section="inv"
                  isActive={!!(state.gestureActive && state.gestureActive[g.id])}
                  actions={actions}
                />
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* On-Screen Touch Movement D-Pad Pod */}
      {state.cPad ? (
        <div
          style={{
            position: "absolute",
            left: "14px",
            bottom: "14px",
            display: "flex",
            alignItems: "flex-end",
            gap: "8px",
            zIndex: 6,
          }}
        >
          {/* 3x3 Movement D-Pad */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 44px)",
              gridTemplateRows: "repeat(3, 44px)",
              gap: "4px",
              background: "rgba(0,0,0,0.55)",
              padding: "4px",
              borderRadius: V.rp,
              backdropFilter: "blur(6px)",
              border: "1px solid " + V.outv,
            }}
          >
            {CPAD.map((p, i) => {
              if (!p.k)
                return <div key={i} style={{ background: "transparent" }} />;
              const active = p.k === "cam" ? false : state.cHeld === p.k;
              const bg = active ? V.pri : p.k === "cam" ? V.surf : V.surf2;
              return (
                <KInteractive
                  key={i}
                  as="button"
                  onMouseDown={() =>
                    p.k === "cam"
                      ? actions.setCamPreset(
                          state.cCam === "ORBIT" ? "MOUSE" : "ORBIT"
                        )
                      : actions.cHold(p.k)
                  }
                  onMouseUp={() => p.k !== "cam" && actions.holdEnd()}
                  onTouchStart={() =>
                    p.k === "cam"
                      ? actions.setCamPreset(
                          state.cCam === "ORBIT" ? "MOUSE" : "ORBIT"
                        )
                      : actions.cHold(p.k)
                  }
                  onTouchEnd={() => p.k !== "cam" && actions.holdEnd()}
                  // D307: the pad grid is the flip device's movement
                  // control once the joystick hides there, so the four
                  // direction buttons take the chevrons' Enter/Space
                  // handling (hold on keydown, release on keyup). The
                  // cam cell keeps its pointer-only toggle: the joystick
                  // has no camera control to mirror.
                  onKeyDown={(e) => {
                    if (p.k === "cam") return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.cHold(p.k);
                    }
                  }}
                  onKeyUp={(e) => {
                    if (p.k === "cam") return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      if (actions.holdEnd) actions.holdEnd();
                      actions.cHold("");
                    }
                  }}
                  aria-label={
                    p.k === "cam" ? "Toggle camera mode" : `Move ${p.k}`
                  }
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                    cursor: "pointer",
                    background: bg,
                    color: active
                      ? typeof ink === "function"
                        ? ink(V.pri, [V.bg, V.onpri, V.ink])
                        : V.onpri
                      : V.ink,
                    borderRadius: CPADR[i] || V.rs,
                    border: "1px solid " + V.outv,
                    font: "700 8px/1 " + t.dfont,
                    letterSpacing: ".08em",
                    width: "44px",
                    height: "44px",
                  }}
                >
                  <Icon name={p.icon} size={16} />
                  {p.k === "cam" && (
                    <span>{state.cCam === "ORBIT" ? "ORBIT" : "FREE"}</span>
                  )}
                </KInteractive>
              );
            })}
          </div>

          {/* Altitude (Fly Up/Dn) and Run toggle strip */}
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <KInteractive
              as="button"
              onMouseDown={actions.flyUpDown}
              onMouseUp={actions.flyRelease}
              onTouchStart={actions.flyUpDown}
              onTouchEnd={actions.flyRelease}
              aria-label="Fly up"
              style={{
                width: "44px",
                height: "44px",
                background: state.cHeld === "up" ? V.pri : V.surf,
                color:
                  state.cHeld === "up"
                    ? typeof ink === "function"
                      ? ink(V.pri, [V.bg, V.onpri, V.ink])
                      : V.onpri
                    : V.ink,
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Icon name="chevron-up" size={16} />
            </KInteractive>

            <KInteractive
              as="button"
              onMouseDown={actions.flyDnDown}
              onMouseUp={actions.flyRelease}
              onTouchStart={actions.flyDnDown}
              onTouchEnd={actions.flyRelease}
              aria-label="Fly down"
              style={{
                width: "44px",
                height: "44px",
                background: state.cHeld === "dn" ? V.pri : V.surf,
                color:
                  state.cHeld === "dn"
                    ? typeof ink === "function"
                      ? ink(V.pri, [V.bg, V.onpri, V.ink])
                      : V.onpri
                    : V.ink,
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Icon name="chevron-down" size={16} />
            </KInteractive>

            <KInteractive
              as="button"
              onClick={actions.toggleRun}
              aria-label="Toggle run"
              style={{
                width: "44px",
                height: "44px",
                background: state.cRun ? V.ok || "#22c55e" : V.surf,
                color: state.cRun
                  ? V.onok || V.onpri || "var(--onok, #fff)"
                  : V.ink,
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                font: "700 8.5px/1 " + t.dfont,
              }}
            >
              RUN
            </KInteractive>

            <KInteractive
              as="button"
              onClick={actions.togglePad}
              aria-label="Hide touch movement controls"
              style={{
                width: "44px",
                height: "44px",
                background: V.surf2,
                color: V.ink2,
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Icon name="eye-off" size={12} />
            </KInteractive>
          </div>
        </div>
      ) : (
        <KInteractive
          as="button"
          onClick={actions.togglePad}
          aria-label="Show touch movement controls"
          style={{
            position: "absolute",
            left: "14px",
            bottom: "14px",
            height: "44px",
            padding: "0 12px",
            background: "rgba(0,0,0,0.65)",
            border: "1px solid " + V.outv,
            borderLeft: "4px solid " + V.pri,
            borderRadius: V.rs,
            display: "flex",
            alignItems: "center",
            gap: "6px",
            color: V.ink,
            font: "700 10px/1 " + t.dfont,
            letterSpacing: ".1em",
            cursor: "pointer",
            zIndex: 6,
          }}
        >
          <Icon name="navigation" size={12} style={{ color: V.pri }} />
          <span>CONTROLS</span>
        </KInteractive>
      )}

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

export function VirtualJoystick() {
  const { actions, state = {} } = useApp();
  const { V } = useTheme();
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);

  const RADIUS = 40;

  const updatePosition = (clientX, clientY) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = clientX - centerX;
    let dy = clientY - centerY;

    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > RADIUS && distance > 0) {
      dx = (dx / distance) * RADIUS;
      dy = (dy / distance) * RADIUS;
    }

    setPosition({ x: dx, y: dy });

    const normX = dx / RADIUS;
    const normY = dy / RADIUS;

    if (actions.handleJoystickMove) {
      actions.handleJoystickMove(normX, normY);
    } else {
      if (Math.abs(normX) < 0.15 && Math.abs(normY) < 0.15) {
        actions.cHold("");
      } else if (Math.abs(normY) >= Math.abs(normX)) {
        actions.cHold(normY < 0 ? "fwd" : "bck");
      } else {
        actions.cHold(normX < 0 ? "lft" : "rgt");
      }
    }
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (_) {
        /* ignore pointer capture error */
      }
    }
    updatePosition(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    updatePosition(e.clientX, e.clientY);
  };

  const resetJoystick = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (
      e &&
      e.currentTarget &&
      e.currentTarget.releasePointerCapture &&
      e.currentTarget.hasPointerCapture?.(e.pointerId)
    ) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch (_) {
        /* ignore pointer release error */
      }
    }
    setPosition({ x: 0, y: 0 });
    if (actions.handleJoystickMove) {
      actions.handleJoystickMove(0, 0);
    } else {
      actions.cHold("");
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="virtual-joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetJoystick}
      onPointerCancel={resetJoystick}
      onLostPointerCapture={resetJoystick}
      style={{
        position: "absolute",
        left: "14px",
        bottom: "72px",
        width: "112px",
        height: "112px",
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        cursor: "grab",
        zIndex: 7,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          border: "1px solid " + V.outv,
          borderRadius: "50%",
          background: V.surf,
          opacity: 0.8,
          pointerEvents: "none",
        }}
      />
      <KInteractive
        label="Move forward"
        className="dpad-btn"
        aria-label="Move forward"
        role="button"
        tabIndex={0}
        onMouseDown={() => actions.cHold("fwd")}
        onMouseUp={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onMouseLeave={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchStart={() => actions.cHold("fwd")}
        onTouchEnd={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchCancel={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.cHold("fwd");
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (actions.holdEnd) actions.holdEnd();
            actions.cHold("");
          }
        }}
        onClick={() => {
          actions.cHold("fwd");
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        style={{
          position: "absolute",
          left: "50%",
          top: "5px",
          transform: "translateX(-50%)",
          color: state.cHeld === "fwd" ? V.onpri : V.pri,
          background: state.cHeld === "fwd" ? V.pri : "transparent",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        <Icon name="chevron-up" size={24} />
      </KInteractive>
      <KInteractive
        label="Move backward"
        className="dpad-btn"
        aria-label="Move backward"
        role="button"
        tabIndex={0}
        onMouseDown={() => actions.cHold("bck")}
        onMouseUp={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onMouseLeave={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchStart={() => actions.cHold("bck")}
        onTouchEnd={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchCancel={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.cHold("bck");
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (actions.holdEnd) actions.holdEnd();
            actions.cHold("");
          }
        }}
        onClick={() => {
          actions.cHold("bck");
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        style={{
          position: "absolute",
          left: "50%",
          bottom: "5px",
          transform: "translateX(-50%)",
          color: state.cHeld === "bck" ? V.onpri : V.pri,
          background: state.cHeld === "bck" ? V.pri : "transparent",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        <Icon name="chevron-down" size={24} />
      </KInteractive>
      <KInteractive
        label="Move left"
        className="dpad-btn"
        aria-label="Move left"
        role="button"
        tabIndex={0}
        onMouseDown={() => actions.cHold("lft")}
        onMouseUp={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onMouseLeave={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchStart={() => actions.cHold("lft")}
        onTouchEnd={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchCancel={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.cHold("lft");
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (actions.holdEnd) actions.holdEnd();
            actions.cHold("");
          }
        }}
        onClick={() => {
          actions.cHold("lft");
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        style={{
          position: "absolute",
          top: "50%",
          left: "5px",
          transform: "translateY(-50%)",
          color: state.cHeld === "lft" ? V.onpri : V.pri,
          background: state.cHeld === "lft" ? V.pri : "transparent",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        <Icon name="chevron-left" size={24} />
      </KInteractive>
      <KInteractive
        label="Move right"
        className="dpad-btn"
        aria-label="Move right"
        role="button"
        tabIndex={0}
        onMouseDown={() => actions.cHold("rgt")}
        onMouseUp={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onMouseLeave={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchStart={() => actions.cHold("rgt")}
        onTouchEnd={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchCancel={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.cHold("rgt");
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (actions.holdEnd) actions.holdEnd();
            actions.cHold("");
          }
        }}
        onClick={() => {
          actions.cHold("rgt");
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        style={{
          position: "absolute",
          top: "50%",
          right: "5px",
          transform: "translateY(-50%)",
          color: state.cHeld === "rgt" ? V.onpri : V.pri,
          background: state.cHeld === "rgt" ? V.pri : "transparent",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        <Icon name="chevron-right" size={24} />
      </KInteractive>

      <div
        data-testid="joystick-knob"
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: "44px",
          height: "44px",
          marginTop: "-22px",
          marginLeft: "-22px",
          borderRadius: "50%",
          background: V.pri,
          opacity: isDragging ? 0.9 : 0.6,
          border: "2px solid " + V.onpri,
          boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
          transform: `translate(${position.x}px, ${position.y}px)`,
          transition: isDragging ? "none" : "transform 0.15s ease-out",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

// Ported from the `actionBar` footer strip shown below the 3D view.
export function World3DActionBar() {
  const { actions } = useApp();
  const { V, t } = useTheme();
  const [voiceOn, setVoiceOn] = useState(false);

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    actions.notify(
      next ? "Spatial Voice active (Open Mic)" : "Spatial Voice muted"
    );
  };

  const handleAction = (label) => {
    if (label === "SIT") actions.cHold("sit");
    else if (label === "RUN") actions.toggleRun();
    else if (label === "FLY") actions.cPress("fly");
    else if (label === "TOUCH") actions.notify("Touched selected object");
    else if (label === "VOICE") toggleVoice();
  };

  const actionBar = [
    { icon: "armchair", label: "SIT" },
    { icon: "footprints", label: "RUN" },
    { icon: "plane", label: "FLY" },
    { icon: "hand", label: "TOUCH" },
    { icon: voiceOn ? "mic" : "mic-off", label: "VOICE", active: voiceOn },
  ];

  return (
    <div
      style={{
        flex: "none",
        display: "flex",
        gap: "6px",
        padding: "10px 12px",
        borderTop: "1px solid " + V.outv,
        background: V.surf,
      }}
    >
      {actionBar.map((a) => (
        <div
          key={a.label}
          onClick={() => handleAction(a.label)}
          role="button"
          tabIndex={0}
          aria-label={a.label}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleAction(a.label);
            }
          }}
          style={{
            flex: 1,
            height: "46px",
            border: "1px solid " + (a.active ? V.pri : V.outv),
            borderRadius: V.rs,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "3px",
            color: a.active ? V.onpriC : V.ink,
            background: a.active ? V.priC : "transparent",
            cursor: "pointer",
          }}
        >
          <Icon
            name={a.icon}
            size={17}
            style={{ color: a.active ? V.pri : "currentColor" }}
          />
          <span style={{ font: "600 9px/1 " + t.font, letterSpacing: ".12em" }}>
            {a.label}
          </span>
        </div>
      ))}
    </div>
  );
}
