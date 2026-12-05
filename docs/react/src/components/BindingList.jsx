import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  GAMEPAD_ACTIONS,
  GAMEPAD_CATEGORIES,
  GAMEPAD_LABELS,
} from "../data/gamepad.js";

// D248 (A4 piece 3): the 24-row action list — Android BindingRow
// (ControlsSettingsScreen.kt): a section per ActionCategory, one row
// per action with the label on its own line and three 44px chips below
// it (primary key, secondary key showing "+ Alt" when unbound, gamepad
// chip showing "Pad —" when unbound). A bound chip carries the pri
// border + surf2 fill; an unbound chip stays outv + ink2. Mirrors the
// vanilla list in docs/index.html (data-bindings-list).
export default function BindingList() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const { keyBindings, gamepadBindings } = state;
  const kb = keyBindings || {};
  const gb = gamepadBindings || {};

  const padButtonFor = (actionKey) => {
    for (const [b, a] of Object.entries(gb)) if (a === actionKey) return b;
    return null;
  };

  const chip = (actionKey, slot, label, bound, aria) => {
    const flex = slot === 0 ? 1 : slot === 1 ? 0.85 : 0.95;
    return (
      <div
        key={slot}
        data-bind-chip={`${actionKey}:${slot === "pad" ? "pad" : slot === 0 ? "primary" : "secondary"}`}
        onClick={() => actions.openBind(actionKey, slot)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.openBind(actionKey, slot);
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={aria}
        style={{
          flex,
          minHeight: "44px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "4px",
          padding: "0 6px",
          borderRadius: V.rs,
          cursor: "pointer",
          textAlign: "center",
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
          border: "1px solid " + (bound ? V.pri : V.outv),
          background: bound ? V.surf2 : "transparent",
          color: bound ? V.ink : V.ink2,
          font: "700 11px/1 " + t.font,
        }}
      >
        {label}
      </div>
    );
  };

  return (
    <div
      data-bindings-list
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
      <div
        style={{
          font: "700 12px/1 " + t.font,
          letterSpacing: ".08em",
          color: V.ink,
        }}
      >
        KEY BINDINGS
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <div style={{ flex: 1, font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
          Tap any key or controller button chip to rebind
        </div>
        <div
          onClick={() => actions.resetBindings()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.resetBindings();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Reset all bindings to SL defaults"
          style={{
            minHeight: "44px",
            padding: "0 14px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            borderRadius: V.rs,
            border: "1px solid " + V.outv,
            color: V.ink,
            font: "700 11px/1 " + t.font,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Reset SL Defaults
        </div>
      </div>
      {GAMEPAD_CATEGORIES.map((cat) => (
        <div key={cat}>
          <div
            style={{
              font: "700 10px/1.4 " + t.font,
              letterSpacing: ".26em",
              color: V.ink2,
              textTransform: "uppercase",
              margin: "4px 0 6px",
            }}
          >
            {cat}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {GAMEPAD_ACTIONS.filter((a) => a.cat === cat).map((a) => {
              const chords = kb[a.key] || [null, null];
              const pad = padButtonFor(a.key);
              return (
                <div
                  key={a.key}
                  data-binding-row={a.key}
                  style={{
                    border: "1px solid " + V.outv,
                    borderRadius: V.rp,
                    background: V.surf2,
                    padding: "10px 12px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  <div style={{ font: "600 13px/1.25 " + t.font, color: V.ink }}>
                    {a.label}
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {chip(
                      a.key,
                      0,
                      chords[0] || "Unbound",
                      !!chords[0],
                      `Rebind ${a.label} Primary Key`
                    )}
                    {chip(
                      a.key,
                      1,
                      chords[1] || "+ Alt",
                      !!chords[1],
                      `Rebind ${a.label} Alternate Key`
                    )}
                    {chip(
                      a.key,
                      "pad",
                      pad ? GAMEPAD_LABELS[pad] : "Pad —",
                      !!pad,
                      `Rebind ${a.label} Controller Button`
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
