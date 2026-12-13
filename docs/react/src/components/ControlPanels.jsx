import { useApp } from "../context/AppContext.jsx";
import {
  useThemeTokens,
  createTypographyStyle,
} from "../context/ThemeContext.jsx";
import { hexToRgba } from "../theme/color.js";
import {
  LAYOUTS,
  PRIMARY_LAYOUT_KEYS,
  LAYOUT_ALIASES,
} from "../theme/layouts.js";
import { PALETTES, FAMILIES } from "../theme/palettes.js";
import { DEVICES, SCREENS } from "../theme/constants.js";
import { DIALOGS } from "../theme/dialogs.js";
import ThemeStudio from "./ThemeStudio.jsx";

// Ported from the "1a" picker column (`layoutList`/`paletteFams`/`deviceList`/
// `screenList`/`condList`/`dialogList`) — the controls used to drive every
// palette/layout/device/screen/condition/dialog combination.
export default function ControlPanels() {
  const { state, actions } = useApp();

  let V = {};
  try {
    const themeCtx = useThemeTokens();
    if (themeCtx) {
      V = themeCtx.V || {};
    }
  } catch (e) {
    // Fallback if rendered outside ThemeProvider
  }
  const priColor = V.pri || "#6CFF9A";

  return (
    <aside
      className="sidepanels"
      aria-label="Prototype controls"
      style={{ position: "relative", zIndex: 70 }}
    >
      <div className="pnl">
        <div className="pnlh">LAYOUT PACK</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {PRIMARY_LAYOUT_KEYS.map((k) => {
            const x = LAYOUTS[k];
            const active =
              state.layout === k ||
              LAYOUT_ALIASES[state.layout] === k ||
              (LAYOUT_ALIASES[k] && state.layout === LAYOUT_ALIASES[k]);
            return (
              <button
                key={k}
                className="pick"
                aria-pressed={active}
                onClick={() => actions.setLayout(k)}
              >
                <span
                  style={{
                    width: "22px",
                    height: "22px",
                    flex: "none",
                    borderRadius:
                      x.s.rs === "999px" ? "11px 2px 11px 2px" : x.s.rs,
                    border:
                      "1px solid " +
                      (active ? priColor : "rgba(255,255,255,.3)"),
                    background: active ? priColor : "rgba(255,255,255,.08)",
                  }}
                />
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.3",
                      family: "'JetBrains Mono',monospace",
                    }),
                    color: "rgba(255,255,255,.85)",
                    flex: 1,
                  }}
                >
                  {x.name}
                </span>
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: "'JetBrains Mono',monospace",
                    }),
                    letterSpacing: ".14em",
                    color: "rgba(255,255,255,.5)",
                  }}
                >
                  {x.nav}
                </span>
              </button>
            );
          })}
        </div>

        <div className="pnlh" style={{ margin: "16px 0 10px" }}>
          COLOUR PACK
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {FAMILIES.map((fm) => (
            <div key={fm.name}>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: "'JetBrains Mono',monospace",
                  }),
                  letterSpacing: ".18em",
                  color: "rgba(255,255,255,.5)",
                  margin: "9px 0 3px",
                }}
              >
                {fm.name}
              </div>
              {fm.keys
                .filter((k) => PALETTES[k])
                .map((k) => {
                  const x = PALETTES[k];
                  return (
                    <button
                      key={k}
                      className="pick"
                      aria-pressed={state.palette === k}
                      onClick={() => actions.setPalette(k)}
                    >
                      <span
                        style={{
                          width: "34px",
                          height: "18px",
                          flex: "none",
                          display: "flex",
                          overflow: "hidden",
                          borderRadius: "3px",
                          outline:
                            state.palette === k
                              ? "2px solid " + x.c.pri
                              : "1px solid rgba(255,255,255,.2)",
                          outlineOffset: "1px",
                        }}
                      >
                        <span style={{ flex: 1, background: x.c.bg }} />
                        <span style={{ flex: 1, background: x.c.pri }} />
                        <span style={{ flex: 1, background: x.c.sec2 }} />
                      </span>
                      <span
                        style={{
                          ...createTypographyStyle({
                            weight: "500",
                            size: "var(--ktheme-font-size-small, 12px)",
                            lineHeight: "1.3",
                            family: "'JetBrains Mono',monospace",
                          }),
                          color: "rgba(255,255,255,.85)",
                          flex: 1,
                        }}
                      >
                        {x.name}
                      </span>
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
        <ThemeStudio />
      </div>

      <div className="pnl">
        <div className="pnlh">DEVICE</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {Object.entries(DEVICES).map(([k, x]) => (
            <button
              key={k}
              className="pick"
              aria-pressed={state.device === k}
              onClick={() => actions.setDevice(k)}
            >
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "500",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: "'JetBrains Mono',monospace",
                  }),
                  color: "rgba(255,255,255,.85)",
                  flex: 1,
                }}
              >
                {x.name}
              </span>
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: "'JetBrains Mono',monospace",
                  }),
                  color: "rgba(255,255,255,.5)",
                }}
              >
                {x.dims}
              </span>
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: "6px", marginTop: "12px" }}>
          <button
            className="tag"
            aria-pressed={!state.dense}
            style={{ flex: 1, textAlign: "center" }}
            onClick={() => actions.setDense(false)}
          >
            COMFORTABLE
          </button>
          <button
            className="tag"
            aria-pressed={state.dense}
            style={{ flex: 1, textAlign: "center" }}
            onClick={() => actions.setDense(true)}
          >
            COMPACT
          </button>
        </div>
      </div>

      <div className="pnl">
        <div className="pnlh">SCREEN</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
          {SCREENS.map((s) => {
            const active = state.screen === s;
            return (
              <button
                key={s}
                className="tag"
                aria-pressed={active}
                onClick={() => actions.setScreen(s)}
                style={
                  active
                    ? {
                        borderColor: priColor,
                        color: priColor,
                        background: hexToRgba(priColor, 0.12),
                      }
                    : undefined
                }
              >
                {s}
              </button>
            );
          })}
        </div>
        <div className="pnlh" style={{ margin: "16px 0 10px" }}>
          SCREEN STATE
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
          {[
            ["normal", "NORMAL"],
            ["loading", "LOADING"],
            ["empty", "EMPTY"],
            ["error", "ERROR"],
          ].map(([k, n]) => (
            <button
              key={k}
              className="tag"
              aria-pressed={state.cond === k}
              onClick={() => actions.setCond(k)}
              style={{
                borderColor:
                  state.cond === k ? priColor : "rgba(255,255,255,.18)",
                color: state.cond === k ? priColor : "rgba(255,255,255,.6)",
                borderRadius: "4px",
                padding: "6px 9px",
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: "'JetBrains Mono',monospace",
                }),
                letterSpacing: ".12em",
                cursor: "pointer",
              }}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="pnlh" style={{ margin: "16px 0 10px" }}>
          SL SYSTEM MOMENTS
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
          {Object.keys(DIALOGS).map((n) => (
            <button
              key={n}
              className="tag"
              style={{ borderStyle: "dashed" }}
              onClick={() => actions.setDialog(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
