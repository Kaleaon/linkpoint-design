import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import Icon from "../components/Icon.jsx";

const GRID_NOTICES = [
  {
    id: "n-1",
    title: "Agni Main Grid — All Systems Operational",
    time: "Updated 5m ago",
    severity: "OK",
  },
  {
    id: "n-2",
    title: "Scheduled Rolling Restarts (RC Magnum)",
    time: "Tomorrow 05:00 SLT",
    severity: "INFO",
  },
];

export default function HelpGridStatus() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";
  const [checkedAt, setCheckedAt] = useState("14:32 SLT");

  return (
    <ScreenContainer>
      <SurfacePanel
        accent={V.ok || V.pri}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon name="info" size={18} style={{ color: V.pri }} />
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
              Help & Grid Status
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
              }}
            >
              Grid status: Operational · Last checked {checkedAt}
            </div>
          </div>
        </div>
        <ActionButton
          compact
          onClick={() => {
            setCheckedAt("Just now");
            actions.notify("Refreshed live grid status feed");
          }}
        >
          REFRESH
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
          STATUS NOTICES
        </div>
        {GRID_NOTICES.map((n) => (
          <div
            key={n.id}
            style={{ paddingTop: "6px", borderTop: "1px solid " + V.outv }}
          >
            <div
              style={{
                fontWeight: 600,
                fontSize: "var(--ktheme-font-size-small, 12px)",
                color: V.ink,
              }}
            >
              [{n.severity}] {n.title}
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
              }}
            >
              {n.time}
            </div>
          </div>
        ))}
      </SurfacePanel>

      <SurfacePanel
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap,
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            fontSize: "var(--ktheme-font-size-micro, 11px)",
            color: V.ink2,
            fontFamily: t.mfont,
          }}
        >
          Linkpoint Viewer · Protocol v4 · Region: Da Boom
        </div>
        <ActionButton
          compact
          onClick={() => actions.notify("Copied viewer diagnostics summary")}
        >
          COPY DIAGNOSTICS
        </ActionButton>
      </SurfacePanel>
    </ScreenContainer>
  );
}
