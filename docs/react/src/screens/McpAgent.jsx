import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import Icon from "../components/Icon.jsx";

const INITIAL_SCOPES = [
  { id: "read-chat", label: "Read Local Chat & Radar", granted: true },
  {
    id: "teleport",
    label: "Request Teleport (Approval Required)",
    granted: true,
  },
  { id: "inventory", label: "Inspect Inventory Folders", granted: false },
];

export default function McpAgent() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [killSwitch, setKillSwitch] = useState(false);
  const [scopes, setScopes] = useState(INITIAL_SCOPES);

  const toggleScope = (id) => {
    setScopes((prev) =>
      prev.map((s) => (s.id === id ? { ...s, granted: !s.granted } : s))
    );
  };

  return (
    <ScreenContainer>
      <SurfacePanel
        accent={killSwitch ? V.err : V.pri}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon
            name="terminal"
            size={18}
            style={{ color: killSwitch ? V.err : V.pri }}
          />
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
              MCP Agent Control Center
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
                fontFamily: t.mfont,
              }}
            >
              Bridge: http://127.0.0.1:4190 ·{" "}
              {killSwitch ? "HALTED" : "CONNECTED"}
            </div>
          </div>
        </div>
        <ActionButton
          primary={killSwitch}
          compact
          onClick={() => {
            setKillSwitch((v) => !v);
            actions.notify(
              killSwitch ? "MCP bridge resumed" : "MCP kill-switch engaged"
            );
          }}
        >
          {killSwitch ? "RESUME BRIDGE" : "KILL-SWITCH"}
        </ActionButton>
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
          TOOL PERMISSIONS
        </div>
        {scopes.map((s) => (
          <div
            key={s.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap,
              paddingTop: "6px",
              borderTop: "1px solid " + V.outv,
            }}
          >
            <span
              style={{
                fontSize: "var(--ktheme-font-size-small, 12px)",
                color: V.ink,
              }}
            >
              {s.label}
            </span>
            <ActionButton
              compact
              primary={s.granted && !killSwitch}
              onClick={() => toggleScope(s.id)}
            >
              {s.granted ? "ALLOWED" : "DENIED"}
            </ActionButton>
          </div>
        ))}
      </SurfacePanel>
    </ScreenContainer>
  );
}
