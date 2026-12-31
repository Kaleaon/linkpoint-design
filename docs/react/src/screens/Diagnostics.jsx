import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useTelemetryTick } from "../hooks/useTelemetryTick.js";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

export default function Diagnostics() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const curSub = subView(state, "Diagnostics") || "AGNI";
  const telemetryPaused = Boolean(
    state.telemetryPaused ?? state.toggles?.telemetryPaused
  );
  const tick = useTelemetryTick({ intervalMs: 2500, paused: telemetryPaused });

  // Deterministic simulated telemetry drift derived from the shared pausable tick
  const simFps = +(44.4 + ((tick * 3 + 4) % 7) * 0.1).toFixed(1);
  const timeDilation = +(0.994 + ((tick * 5 + 4) % 7) * 0.001).toFixed(3);
  const packetLoss = +(((tick * 2 + 2) % 6) * 0.01).toFixed(2);
  const ping = 45 + ((tick * 3 + 3) % 8);

  return (
    <ScreenContainer>
      {/* Header Banner */}
      <SurfacePanel
        accent={V.ok}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: V.rs,
                background: V.surf2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: V.ok || "#22c55e",
                border: "1px solid " + V.outv,
                flexShrink: 0,
              }}
            >
              <Icon name="activity" size={22} />
            </div>
            <div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".18em",
                  color: V.sec2 || V.pri,
                }}
              >
                [SYS-01-1701] SIMULATOR CORE TELEMETRY
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-base, 15px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  color: V.ink,
                  marginTop: "2px",
                }}
              >
                Simulator Telemetry & Diagnostics
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                  color: V.ink2,
                  marginTop: "2px",
                }}
              >
                Connected grid:{" "}
                <span style={{ color: V.pri, fontWeight: 700 }}>
                  {curSub} (
                  {curSub === "AGNI"
                    ? "Production Main Grid"
                    : "Beta Test Grid"}
                  )
                </span>{" "}
                · Region: Da Boom
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              flexWrap: "wrap",
            }}
          >
            <ActionButton
              onClick={() =>
                actions.toggleTelemetryPaused
                  ? actions.toggleTelemetryPaused()
                  : actions.toggleSetting("telemetryPaused")
              }
              aria-pressed={telemetryPaused}
              aria-label={
                telemetryPaused
                  ? "Resume live telemetry"
                  : "Pause live telemetry"
              }
            >
              <Icon name={telemetryPaused ? "play" : "pause"} size={13} />
              <span>
                {telemetryPaused ? "RESUME TELEMETRY" : "PAUSE TELEMETRY"}
              </span>
            </ActionButton>
            <ActionButton
              onClick={() =>
                actions.notify("Diagnostics snapshot dumped to log file")
              }
              aria-label="Dump logs"
            >
              <Icon name="file-text" size={13} />
              <span>COPY TELEMETRY</span>
            </ActionButton>
          </div>
        </div>
      </SurfacePanel>

      {/* Real-time KPI Cards Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: LK.gap ?? "10px",
        }}
      >
        {/* Simulator FPS */}
        <SurfacePanel
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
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
                color: V.sec2 || V.pri,
              }}
            >
              [ENG-01-FPS45]
            </span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".1em",
              }}
            >
              SIMULATOR FPS
            </span>
          </div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-xlarge, 24px)",
                lineHeight: "1.1",
                family: t.mfont || t.font,
              }),
              color: simFps >= 40 ? V.ok || "#22c55e" : V.warn || "#f59e0b",
            }}
          >
            {simFps}{" "}
            <span
              style={{
                fontSize: "var(--ktheme-font-size-small, 12px)",
                color: V.ink2,
              }}
            >
              / 45.0
            </span>
          </div>
          <SegmentedMeter
            value={simFps}
            max={45}
            segments={15}
            height={8}
            gap={2}
            label="Simulator FPS"
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            Target 45 Hz physics loop
          </span>
        </SurfacePanel>

        {/* Time Dilation */}
        <SurfacePanel
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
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
                color: V.sec2 || V.pri,
              }}
            >
              [ENG-01-TD100]
            </span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".1em",
              }}
            >
              TIME DILATION
            </span>
          </div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-xlarge, 24px)",
                lineHeight: "1.1",
                family: t.mfont || t.font,
              }),
              color:
                timeDilation >= 0.95 ? V.ok || "#22c55e" : V.err || "#dc2626",
            }}
          >
            {timeDilation}
          </div>
          <SegmentedMeter
            value={timeDilation * 100}
            max={100}
            segments={15}
            height={8}
            gap={2}
            label="Time Dilation"
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            1.000 = Real-time sync
          </span>
        </SurfacePanel>

        {/* Ping / Latency */}
        <SurfacePanel
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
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
                color: V.sec2 || V.pri,
              }}
            >
              [COM-01-PING]
            </span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".1em",
              }}
            >
              PING / RTT
            </span>
          </div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-xlarge, 24px)",
                lineHeight: "1.1",
                family: t.mfont || t.font,
              }),
              color: ping < 80 ? V.ok || "#22c55e" : V.warn || "#f59e0b",
            }}
          >
            {ping} ms
          </div>
          <SegmentedMeter
            value={Math.min(150, ping)}
            max={150}
            segments={15}
            height={8}
            gap={2}
            label="Ping RTT"
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            Linden Lab Dallas Host
          </span>
        </SurfacePanel>

        {/* Packet Loss */}
        <SurfacePanel
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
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
                color: V.sec2 || V.pri,
              }}
            >
              [COM-01-LOSS]
            </span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".1em",
              }}
            >
              PACKET LOSS
            </span>
          </div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-xlarge, 24px)",
                lineHeight: "1.1",
                family: t.mfont || t.font,
              }),
              color: packetLoss < 0.1 ? V.ok || "#22c55e" : V.err || "#dc2626",
            }}
          >
            {packetLoss}%
          </div>
          <SegmentedMeter
            value={Math.min(5, packetLoss * 10)}
            max={5}
            segments={15}
            height={8}
            gap={2}
            label="Packet Loss"
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            UDP reliability channel
          </span>
        </SurfacePanel>
      </div>

      {/* Detailed Diagnostics Breakdown */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: LK.gap ?? "10px",
        }}
      >
        {/* Simulator & Physics Metrics */}
        <SurfacePanel
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".16em",
                color: V.sec2 || V.pri,
              }}
            >
              [ENG-02-9042] HAVOK PHYSICS ENGINE
            </div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".1em",
                marginTop: "2px",
              }}
            >
              SIMULATOR &amp; PHYSICS ENGINE
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.4",
                family: t.font,
              }),
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: V.ink2 }}>Physics Engine:</span>
              <span style={{ fontWeight: 600, color: V.ink }}>
                Havok 2026.1 Sub-step
              </span>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: V.ink2 }}>Total In-World Prims:</span>
                <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                  14 280 / 15 000 (95.2%)
                </span>
              </div>
              <SegmentedMeter
                value={14280}
                max={15000}
                segments={20}
                height={6}
                gap={2}
                label="In-world prims"
              />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: V.ink2 }}>Active Script Count:</span>
              <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                1 204 running
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: V.ink2 }}>Script Engine Frame Time:</span>
              <span style={{ fontFamily: t.mfont || t.font, color: V.pri }}>
                0.82 ms / 22.2 ms
              </span>
            </div>
          </div>
        </SurfacePanel>

        {/* Network & Protocol Telemetry */}
        <SurfacePanel
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".16em",
                color: V.sec2 || V.pri,
              }}
            >
              [COM-02-2804] UDP PROTOCOL PIPELINE
            </div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".1em",
                marginTop: "2px",
              }}
            >
              NETWORK &amp; PROTOCOL STACK
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.4",
                family: t.font,
              }),
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: V.ink2 }}>Simulator Host:</span>
              <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                sim10428.agni.lindenlab.com
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: V.ink2 }}>UDP Inbound Bandwidth:</span>
              <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                128.4 kbps
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: V.ink2 }}>UDP Outbound Bandwidth:</span>
              <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                18.2 kbps
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: V.ink2 }}>Server Software Channel:</span>
              <span style={{ fontWeight: 600, color: V.ink }}>
                Second Life Server 2026-09-28
              </span>
            </div>
          </div>
        </SurfacePanel>
      </div>
    </ScreenContainer>
  );
}
