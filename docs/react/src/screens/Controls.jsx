import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";

const CONTROL_STYLES = ["Virtual Joystick", "Tap-to-Walk", "Classic Pad"];
const GAMEPAD_PRESETS = [
  "Standard Dual-Stick",
  "Accessibility One-Hand",
  "Flight Camera",
];

export default function Controls() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [style, setStyle] = useState("Virtual Joystick");
  const [sensitivity, setSensitivity] = useState(65);
  const [invertY, setInvertY] = useState(false);
  const [preset, setPreset] = useState("Standard Dual-Stick");

  return (
    <ScreenContainer>
      <SurfacePanel
        accent={V.pri}
        style={{ display: "flex", flexDirection: "column", gap }}
      >
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon name="sliders" size={18} style={{ color: V.pri }} />
          <div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-base, 15px)",
                  lineHeight: "1.2",
                  family: t.dfont,
                }),
                color: V.ink,
              }}
            >
              Input & Controls
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
              }}
            >
              Movement: {style} · Sensitivity: {sensitivity}%
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
          {CONTROL_STYLES.map((s) => (
            <ActionButton
              key={s}
              compact
              primary={style === s}
              onClick={() => {
                setStyle(s);
                actions.notify(`Movement style: ${s}`);
              }}
            >
              {s}
            </ActionButton>
          ))}
        </div>
      </SurfacePanel>

      <SurfacePanel style={{ display: "flex", flexDirection: "column", gap }}>
        <label
          style={{
            display: "flex",
            flexDirection: "column",
            gap,
            color: V.ink,
            fontSize: "var(--ktheme-font-size-small, 12px)",
          }}
        >
          <span>Camera Orbit Sensitivity: {sensitivity}%</span>
          <FormInput
            type="range"
            min={20}
            max={100}
            value={sensitivity}
            onChange={(e) => setSensitivity(Number(e.target.value))}
            aria-label="Camera orbit sensitivity"
          />
        </label>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap,
          }}
        >
          <span
            style={{
              fontSize: "var(--ktheme-font-size-small, 12px)",
              color: V.ink,
            }}
          >
            Invert Camera Y-Axis
          </span>
          <ActionButton
            compact
            primary={invertY}
            onClick={() => setInvertY((v) => !v)}
          >
            {invertY ? "INVERTED" : "STANDARD"}
          </ActionButton>
        </div>
      </SurfacePanel>

      <SurfacePanel style={{ display: "flex", flexDirection: "column", gap }}>
        <div
          style={{
            fontSize: "var(--ktheme-font-size-micro, 11px)",
            fontWeight: 700,
            color: V.pri,
            letterSpacing: ".12em",
          }}
        >
          HARDWARE GAMEPAD PRESET
        </div>
        <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
          {GAMEPAD_PRESETS.map((p) => (
            <ActionButton
              key={p}
              compact
              primary={preset === p}
              onClick={() => {
                setPreset(p);
                actions.notify(`Gamepad preset: ${p}`);
              }}
            >
              {p}
            </ActionButton>
          ))}
        </div>
      </SurfacePanel>
    </ScreenContainer>
  );
}
