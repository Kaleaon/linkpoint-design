import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  GAMEPAD_ACTIONS,
  GAMEPAD_BUTTONS,
  GAMEPAD_CATEGORIES,
  GAMEPAD_PRESETS,
} from "../data/gamepad.js";

// D247 (A4 piece 2): the visual controller diagram — Android
// VisualGameControllerPanel (ControllerMappingDiagram.kt, 738b1860):
// preset strip + summary, shoulder row (LT LB RB RT), contoured deck
// (D-pad · centre · face diamond, then twin analog sticks with live
// pucks), left-stick mode radios, and the assign panel for the selected
// button. Mirrors the vanilla diagram in docs/index.html; the mockup
// has no live hardware, so pucks rest centred, a tap previews travel
// for 800ms (gamepadDemo), and the assign panel renders in-flow under
// the diagram (the D230 idiom) instead of Android's AlertDialog.
export default function GamepadDiagram() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const { prefs, toggles, gamepadBindings, gamepadSel, gamepadAssignCat, gamepadDemo, gamepadPresetMatch } =
    state;
  const bindings = gamepadBindings || {};
  const actionFor = (key) => (key ? GAMEPAD_ACTIONS.find((a) => a.key === key) : null);

  const hotspot = (id, minH, extraStyle) => {
    const b = GAMEPAD_BUTTONS.find((x) => x.id === id);
    const a = actionFor(bindings[id]);
    const sel = gamepadSel === id;
    const bound = !!a;
    return (
      <div
        key={id}
        data-gamepad-button={id}
        onClick={() => actions.selectGamepadButton(id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.selectGamepadButton(id);
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={`${b.name}: ${a ? a.label : "Unbound"}`}
        style={{
          minWidth: "56px",
          minHeight: minH,
          borderRadius: "14px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "2px",
          padding: "4px 6px",
          cursor: "pointer",
          background: sel ? V.pri : bound ? V.surf2 : V.surf,
          border: (sel ? "2px solid " : "1px solid ") + (sel ? V.pri : bound ? V.pri : V.outv),
          color: sel ? V.onpri : V.ink,
          ...(extraStyle || {}),
        }}
      >
        <span
          style={{
            font: "700 13px/1 " + t.font,
            color: sel ? V.onpri : bound ? V.pri : V.ink2,
          }}
        >
          {b.glyph}
        </span>
        <span
          style={{
            font: "400 10px/1.1 " + t.font,
            color: sel ? V.onpri : bound ? V.ink : V.ink2,
            textAlign: "center",
            display: "block",
            maxWidth: "100%",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {a ? a.short : "Unbound"}
        </span>
      </div>
    );
  };

  const stickCard = (which, title, clickId) => {
    const demo = gamepadDemo && gamepadDemo.stick === which ? gamepadDemo : null;
    const active = !!demo;
    const tx = demo ? Math.round(demo.x * 10) : 0;
    const ty = demo ? Math.round(demo.y * 10) : 0;
    const role =
      which === "left"
        ? prefs.leftStickMode === "SL Classic (Move & Turn)"
          ? "Move & Turn"
          : "Move & Strafe"
        : "Camera Rotate" +
          (toggles.invertLookX || toggles.invertLookY
            ? " (Inv" + (toggles.invertLookX ? " X" : "") + (toggles.invertLookY ? " Y" : "") + ")"
            : "");
    return (
      <div
        key={which}
        style={{
          flex: 1,
          minWidth: 0,
          border: "1px solid " + V.outv,
          borderRadius: "14px",
          background: V.surf,
          padding: "8px",
          display: "flex",
          gap: "8px",
          alignItems: "center",
        }}
      >
        <div
          data-gamepad-stick={which}
          onClick={() => actions.demoGamepadStick(which)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.demoGamepadStick(which);
            }
          }}
          role="button"
          tabIndex={0}
          aria-label={`${title} — activate to preview stick travel`}
          style={{
            position: "relative",
            flex: "none",
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            background: V.surf2,
            border: "1.5px solid " + (active ? V.pri : V.outv),
            cursor: "pointer",
          }}
        >
          <div
            data-gamepad-puck={which}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: "18px",
              height: "18px",
              marginLeft: "-9px",
              marginTop: "-9px",
              borderRadius: "50%",
              background: active ? V.pri : V.sec2,
              transform: `translate(${tx}px, ${ty}px)`,
              transition: "transform .18s ease",
            }}
          />
        </div>
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
        >
          <div style={{ font: "700 11px/1 " + t.font, color: V.ink }}>{title}</div>
          <div style={{ font: "400 10px/1.3 " + t.font, color: V.pri }}>{role}</div>
          {hotspot(clickId, "48px", { minWidth: 0, maxWidth: "100%", alignSelf: "flex-start" })}
        </div>
      </div>
    );
  };

  const selButton = gamepadSel ? GAMEPAD_BUTTONS.find((x) => x.id === gamepadSel) : null;
  const selAction = selButton ? actionFor(bindings[gamepadSel]) : null;
  const assignActions = selButton
    ? GAMEPAD_ACTIONS.filter((a) => !gamepadAssignCat || a.cat === gamepadAssignCat).map((a) => {
        const owner = Object.keys(bindings).find((k) => bindings[k] === a.key);
        const note =
          selAction && a.key === selAction.key
            ? "Currently bound to " + selButton.glyph
            : owner
              ? a.cat +
                " · Currently on " +
                (GAMEPAD_BUTTONS.find((x) => x.id === owner) || {}).glyph +
                " (will reassign)"
              : a.cat + " · Unbound";
        const selected = selAction && selAction.key === a.key;
        return (
          <div
            key={a.key}
            onClick={() => actions.bindGamepadAction(a.key)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.bindGamepadAction(a.key);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={"Bind " + a.label}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "2px",
              minHeight: "44px",
              padding: "8px 10px",
              borderRadius: V.rs,
              cursor: "pointer",
              border: "1px solid " + (selected ? V.pri : V.outv),
              background: selected ? V.pri : "transparent",
              color: selected ? V.onpri : V.ink,
            }}
          >
            <span style={{ font: "600 12px/1.3 " + t.font }}>{a.label}</span>
            <span style={{ font: "400 10px/1.4 " + t.font, opacity: 0.8 }}>{note}</span>
          </div>
        );
      })
    : null;

  const actBtn = {
    minHeight: "48px",
    padding: "0 14px",
    display: "flex",
    alignItems: "center",
    borderRadius: V.rs,
    border: "1px solid " + V.outv,
    color: V.ink,
    font: "700 11px/1 " + t.font,
    cursor: "pointer",
  };

  return (
    <div
      data-gamepad-diagram
      style={{
        border: "1px solid " + V.outv,
        borderRadius: V.rp,
        background: V.surf,
        padding: "14px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div>
        <div
          style={{
            font: "700 12px/1 " + t.font,
            letterSpacing: ".08em",
            color: V.ink,
          }}
        >
          Visual Controller Mapping
        </div>
        <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2, marginTop: "6px" }}>
          {!toggles.gamepadEnabled
            ? "Controller disabled above · Tap any button to pre-configure SL bindings"
            : "No controller connected · Tap any physical button below to assign jumping, camera, or movement"}
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px", overflowX: "auto" }}>
        {Object.keys(GAMEPAD_PRESETS).map((label) => {
          const selected = gamepadPresetMatch === label;
          return (
            <div
              key={label}
              onClick={() => actions.applyGamepadPreset(label)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.applyGamepadPreset(label);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={"Apply preset " + label}
              style={{
                minHeight: "48px",
                padding: "0 14px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                borderRadius: V.rs,
                cursor: "pointer",
                border: "1px solid " + (selected ? V.pri : V.outv),
                background: selected ? V.pri : "transparent",
                color: selected ? V.onpri : V.ink,
                font: "700 11px/1 " + t.font,
                whiteSpace: "nowrap",
              }}
            >
              {label}
            </div>
          );
        })}
        <div
          onClick={() => actions.clearGamepadBindings()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.clearGamepadBindings();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Clear all gamepad bindings"
          style={{ ...actBtn, gap: "6px", whiteSpace: "nowrap" }}
        >
          ✕ Clear Pad
        </div>
      </div>

      <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
        {gamepadPresetMatch
          ? GAMEPAD_PRESETS[gamepadPresetMatch].summary
          : "Custom mapping — tap any controller button on the diagram to edit or swap."}
      </div>

      <div style={{ display: "flex", gap: "8px" }}>
        {["LT", "LB", "RB", "RT"].map((id) => hotspot(id, "52px", { flex: 1 }))}
      </div>

      <div
        style={{
          position: "relative",
          border: "1px solid " + V.outv,
          borderRadius: "24px",
          background: V.surf2,
          padding: "14px 10px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          overflow: "hidden",
        }}
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "8px",
            top: "8px",
            width: "calc(100% - 16px)",
            height: "calc(100% - 16px)",
            pointerEvents: "none",
          }}
        >
          <path
            d="M14 8 L86 8 C96 8 99 42 94 88 C90 98 76 96 68 80 L32 80 C24 96 10 98 6 88 C1 42 4 8 14 8 Z"
            style={{
              fill: V.surf,
              fillOpacity: 0.35,
              stroke: V.outv,
              strokeOpacity: 0.25,
              strokeWidth: 0.5,
            }}
          />
          <line
            x1="50"
            y1="12"
            x2="50"
            y2="74"
            style={{ stroke: V.outv, strokeOpacity: 0.25, strokeWidth: 0.4 }}
          />
        </svg>
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "4px",
          }}
        >
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <div
              style={{
                font: "600 9px/1 " + t.font,
                letterSpacing: ".08em",
                color: V.ink2,
              }}
            >
              D-PAD
            </div>
            {[["UP"], ["LEFT", "RIGHT"], ["DOWN"]].map((row, i) => (
              <div key={i} style={{ display: "flex", gap: "4px", width: "100%", justifyContent: "center", minWidth: 0 }}>
                {row.map((id) => hotspot(id, "48px", { flex: 1, minWidth: 0, maxWidth: "64px" }))}
              </div>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              padding: "0 4px",
            }}
          >
            {["VIEW", "MENU"].map((id) => hotspot(id, "48px"))}
          </div>
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <div
              style={{
                font: "600 9px/1 " + t.font,
                letterSpacing: ".08em",
                color: V.ink2,
              }}
            >
              ACTIONS
            </div>
            {[["Y"], ["X", "B"], ["A"]].map((row, i) => (
              <div key={i} style={{ display: "flex", gap: "4px", width: "100%", justifyContent: "center", minWidth: 0 }}>
                {row.map((id) => hotspot(id, "48px", { flex: 1, minWidth: 0, maxWidth: "64px" }))}
              </div>
            ))}
          </div>
        </div>
        <div
          style={{
            position: "relative",
            height: "1px",
            background: V.outv,
            opacity: 0.35,
          }}
        />
        <div style={{ position: "relative", display: "flex", gap: "10px" }}>
          {stickCard("left", "Left Stick", "L3")}
          {stickCard("right", "Right Stick", "R3")}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
        <div style={{ font: "600 11px/1 " + t.font, color: V.ink }}>
          Left Stick Horizontal Axis
        </div>
        {[
          ["Twin-Stick (Move & Strafe)", "Left stick moves & strafes; Right stick rotates camera"],
          ["SL Classic (Move & Turn)", "Left stick moves & turns like W/A/S/D; Right stick orbits camera"],
        ].map(([label, summary]) => {
          const selected = prefs.leftStickMode === label;
          return (
            <div
              key={label}
              onClick={() => actions.setPref("leftStickMode", label)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.setPref("leftStickMode", label);
                }
              }}
              role="radio"
              aria-checked={selected}
              tabIndex={0}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                minHeight: "44px",
                padding: "0 10px",
                borderRadius: V.rs,
                cursor: "pointer",
                border: "1px solid " + (selected ? V.pri : V.outv),
                background: selected ? V.pri : "transparent",
                color: selected ? V.onpri : V.ink,
              }}
            >
              <span style={{ font: "600 11px/1.3 " + t.font }}>{label}</span>
              <span style={{ font: "400 10px/1.3 " + t.font, opacity: 0.8 }}>{summary}</span>
            </div>
          );
        })}
      </div>

      {selButton && (
        <div
          data-gamepad-assign
          role="region"
          aria-label="Bind controller button"
          style={{
            borderTop: "1px solid " + V.outv,
            paddingTop: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div>
            <div style={{ font: "600 13px/1.35 " + t.font, color: V.ink }}>
              {"Bind " + selButton.name}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2, marginTop: "4px" }}>
              {"SL Default: " + selButton.hint + " · Current: " + (selAction ? selAction.label : "Unbound")}
            </div>
          </div>
          <div style={{ display: "flex", gap: "6px", overflowX: "auto" }}>
            {[null, ...GAMEPAD_CATEGORIES].map((c) => {
              const selected = gamepadAssignCat === c;
              return (
                <div
                  key={c || "All"}
                  onClick={() => actions.setGamepadAssignCat(c)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.setGamepadAssignCat(c);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={"Filter actions: " + (c || "All")}
                  style={{
                    minHeight: "44px",
                    padding: "0 12px",
                    display: "flex",
                    alignItems: "center",
                    borderRadius: V.rs,
                    cursor: "pointer",
                    border: "1px solid " + (selected ? V.pri : V.outv),
                    background: selected ? V.pri : "transparent",
                    color: selected ? V.onpri : V.ink,
                    font: "700 10.5px/1 " + t.font,
                    letterSpacing: ".08em",
                    whiteSpace: "nowrap",
                  }}
                >
                  {c || "All"}
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              maxHeight: "320px",
              overflowY: "auto",
            }}
          >
            {assignActions}
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {selAction && (
              <div
                onClick={() => actions.unbindGamepadButton()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.unbindGamepadButton();
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Unbind this button"
                style={actBtn}
              >
                Unbind
              </div>
            )}
            <div
              onClick={() => actions.resetGamepadButtonDefault()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.resetGamepadButtonDefault();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Restore SL default binding"
              style={actBtn}
            >
              SL Default
            </div>
            <div
              onClick={() => actions.closeGamepadAssign()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.closeGamepadAssign();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Close bind panel"
              style={{ ...actBtn, color: V.ink2 }}
            >
              Cancel
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
