import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import Icon from "../components/Icon.jsx";

const INITIAL_FLAGS = [
  {
    id: "wireframe",
    label: "Renderer Wireframe Overlay",
    group: "Renderer",
    enabled: false,
  },
  {
    id: "bbox",
    label: "Show Object Bounding Boxes",
    group: "Renderer",
    enabled: false,
  },
  {
    id: "udp-trace",
    label: "UDP Circuit Packet Trace",
    group: "Network",
    enabled: true,
  },
  {
    id: "pbr-exp",
    label: "Experimental GLTF PBR Pipeline",
    group: "Experimental",
    enabled: true,
  },
];

export default function DeveloperSettings() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";
  const [flags, setFlags] = useState(INITIAL_FLAGS);

  const toggleFlag = (id) => {
    setFlags((prev) =>
      prev.map((f) => (f.id === id ? { ...f, enabled: !f.enabled } : f))
    );
  };

  const resetFlags = () => {
    setFlags(INITIAL_FLAGS.map((f) => ({ ...f, enabled: false })));
    actions.notify("Reset all developer debug flags to defaults");
  };

  return (
    <ScreenContainer>
      <SurfacePanel
        accent={V.warn}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon name="wrench" size={18} style={{ color: V.warn || V.pri }} />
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
              Developer Settings
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
              }}
            >
              Advanced diagnostics & renderer flags — may affect frame rate
            </div>
          </div>
        </div>
        <ActionButton compact onClick={resetFlags}>
          RESET FLAGS
        </ActionButton>
      </SurfacePanel>

      <SurfacePanel style={{ display: "flex", flexDirection: "column", gap }}>
        {flags.map((flag) => (
          <div
            key={flag.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap,
              paddingTop: "6px",
              borderTop: "1px solid " + V.outv,
            }}
          >
            <div>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: "var(--ktheme-font-size-small, 12px)",
                  color: V.ink,
                }}
              >
                {flag.label}
              </div>
              <div
                style={{
                  fontSize: "var(--ktheme-font-size-micro, 10px)",
                  color: V.ink2,
                }}
              >
                {flag.group}
              </div>
            </div>
            <ActionButton
              compact
              primary={flag.enabled}
              onClick={() => toggleFlag(flag.id)}
            >
              {flag.enabled ? "ON" : "OFF"}
            </ActionButton>
          </div>
        ))}
      </SurfacePanel>
    </ScreenContainer>
  );
}
