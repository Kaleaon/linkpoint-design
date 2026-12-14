import { useState, useEffect } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import { panelLook } from "../theme/look.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";
import FormInput from "../components/FormInput.jsx";
import FormSwitch from "../components/FormSwitch.jsx";
import BugReportCard from "../components/BugReportCard.jsx";
import {
  BUG_DEFAULT_ENDPOINT,
  BUG_SEVERITIES,
  bugIsValidEndpoint,
} from "../data/bugreport.js";

export default function Diagnostics() {
  const { state, actions } = useApp();
  const { V, t, LK, bleed, pad, ink } = useTheme();
  const curSub = subView(state, "Diagnostics") || "AGNI";
  // D645 (mirror 565 / Android PR #540): freshness is part of the
  // reading. Only the grid with a live circuit is LIVE; any other
  // grid's figures are STALE history and lose their ok colour.
  const simStale = curSub !== "AGNI";
  const cardStyle = (accent) => panelLook(V, LK, pad, accent);

  const [simFps, setSimFps] = useState(44.8);
  const [timeDilation, setTimeDilation] = useState(0.998);
  const [packetLoss, setPacketLoss] = useState(0.02);
  const [ping, setPing] = useState(48);

  // Slight live telemetry drift for authentic feel
  useEffect(() => {
    const timer = setInterval(() => {
      setSimFps((prev) => +(44.4 + Math.random() * 0.6).toFixed(1));
      setTimeDilation((prev) => +(0.994 + Math.random() * 0.006).toFixed(3));
      setPacketLoss((prev) => +(Math.random() * 0.05).toFixed(2));
      setPing((prev) => Math.floor(45 + Math.random() * 8));
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  const actBtn = (primary = false) => ({
    minHeight: "44px",
    padding: "0 12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    cursor: "pointer",
    background: primary ? V.pri : V.surf2,
    color: primary ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink,
    border: "1px solid " + (primary ? V.pri : V.outv),
    borderRadius: V.rs,
    font: "700 10.5px/1 " + t.dfont,
    letterSpacing: ".1em",
    whiteSpace: "nowrap",
  });

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: bleed ? "6px" : "10px",
        padding: bleed ? "8px 0 16px" : "8px 16px 16px",
      }}
    >
      {/* Header Banner */}
      <div
        style={{
          ...cardStyle(V.ok || "#22c55e"),
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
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
                  font: "700 9px/1 " + t.dfont,
                  letterSpacing: ".18em",
                  color: V.sec2 || V.pri,
                }}
              >
                [SYS-01-1701] SIMULATOR CORE TELEMETRY
              </div>
              <div
                style={{
                  font: "700 15px/1.2 " + t.dfont,
                  color: V.ink,
                  marginTop: "2px",
                }}
              >
                Simulator Telemetry & Diagnostics
              </div>
              <div
                style={{
                  font: "400 11px/1.3 " + t.font,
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
              <div
                role="status"
                data-simstats-freshness={simStale ? "stale" : "live"}
                style={{
                  font: "700 11px/1.3 " + t.font,
                  color: simStale ? V.ink2 : V.ok || "#22c55e",
                  marginTop: "4px",
                }}
              >
                {simStale
                  ? "STALE — no live circuit on this grid; figures below are last known, not current telemetry"
                  : "LIVE — SimStats updated 2s ago · source: SimStats + circuit RTT"}
              </div>
            </div>
          </div>

          <KInteractive
            as="button"
            onClick={() =>
              actions.notify("Diagnostics snapshot dumped to log file")
            }
            style={actBtn(false)}
            aria-label="Dump logs"
          >
            <Icon name="file-text" size={13} />
            <span>COPY TELEMETRY</span>
          </KInteractive>
          {/* D254 (M5 piece 1): Android's Diagnostics screen hosts
              the manual "Report a Bug" panel — this is the design's
              equivalent entry point, opening the same flow modal as
              the Help menu and the Settings ABOUT card. */}
          <KInteractive
            as="button"
            onClick={() => actions.openBugReport()}
            style={actBtn(true)}
            aria-label="Report a bug"
          >
            <Icon name="bug" size={13} />
            <span>REPORT A BUG</span>
          </KInteractive>
        </div>
      </div>

      {/* Real-time KPI Cards Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: bleed ? "6px" : "10px",
        }}
      >
        {/* Simulator FPS */}
        <div
          style={{
            ...cardStyle(),
            display: "flex",
            flexDirection: "column",
            gap: "6px",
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
                font: "700 8.5px/1 " + t.dfont,
                letterSpacing: ".14em",
                color: V.sec2 || V.pri,
              }}
            >
              [ENG-01-FPS45]
            </span>
            <span
              style={{
                font: "700 10.5px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".1em",
              }}
            >
              SIMULATOR FPS
            </span>
          </div>
          <div
            style={{
              font: "700 22px/1.1 " + (t.mfont || t.font),
              color: simFps >= 40 ? V.ok || "#22c55e" : V.warn || "#f59e0b",
            }}
          >
            {simFps}{" "}
            <span style={{ fontSize: "12px", color: V.ink2 }}>/ 45.0</span>
          </div>
          <SegmentedMeter
            value={simFps}
            max={45}
            segments={15}
            height={8}
            gap={2}
            label="Simulator FPS"
          />
          <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
            Target 45 Hz physics loop
          </span>
        </div>

        {/* Time Dilation */}
        <div
          style={{
            ...cardStyle(),
            display: "flex",
            flexDirection: "column",
            gap: "6px",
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
                font: "700 8.5px/1 " + t.dfont,
                letterSpacing: ".14em",
                color: V.sec2 || V.pri,
              }}
            >
              [ENG-01-TD100]
            </span>
            <span
              style={{
                font: "700 10.5px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".1em",
              }}
            >
              TIME DILATION
            </span>
          </div>
          <div
            style={{
              font: "700 22px/1.1 " + (t.mfont || t.font),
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
          <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
            1.000 = Real-time sync
          </span>
        </div>

        {/* Ping / Latency */}
        <div
          style={{
            ...cardStyle(),
            display: "flex",
            flexDirection: "column",
            gap: "6px",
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
                font: "700 8.5px/1 " + t.dfont,
                letterSpacing: ".14em",
                color: V.sec2 || V.pri,
              }}
            >
              [COM-01-PING]
            </span>
            <span
              style={{
                font: "700 10.5px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".1em",
              }}
            >
              PING / RTT
            </span>
          </div>
          <div
            style={{
              font: "700 22px/1.1 " + (t.mfont || t.font),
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
          <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
            Linden Lab Dallas Host
          </span>
        </div>

        {/* Packet Loss */}
        <div
          style={{
            ...cardStyle(),
            display: "flex",
            flexDirection: "column",
            gap: "6px",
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
                font: "700 8.5px/1 " + t.dfont,
                letterSpacing: ".14em",
                color: V.sec2 || V.pri,
              }}
            >
              [COM-01-LOSS]
            </span>
            <span
              style={{
                font: "700 10.5px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".1em",
              }}
            >
              PACKET LOSS
            </span>
          </div>
          <div
            style={{
              font: "700 22px/1.1 " + (t.mfont || t.font),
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
          <span style={{ font: "400 10px/1 " + t.font, color: V.ink2 }}>
            UDP reliability channel
          </span>
        </div>
      </div>

      {/* Detailed Diagnostics Breakdown */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: bleed ? "6px" : "10px",
        }}
      >
        {/* Simulator & Physics Metrics */}
        <div
          style={{
            ...cardStyle(),
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div>
            <div
              style={{
                font: "700 8.5px/1 " + t.dfont,
                letterSpacing: ".16em",
                color: V.sec2 || V.pri,
              }}
            >
              [ENG-02-9042] HAVOK PHYSICS ENGINE
            </div>
            <div
              style={{
                font: "700 11px/1 " + t.dfont,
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
              gap: "6px",
              font: "400 12px/1.4 " + t.font,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: V.ink2 }}>Physics Engine:</span>
              <span style={{ fontWeight: 600, color: V.ink }}>
                Havok 2026.1 Sub-step
              </span>
            </div>
            <div
              style={{ display: "flex", flexDirection: "column", gap: "3px" }}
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
        </div>

        {/* Network & Protocol Telemetry */}
        <div
          style={{
            ...cardStyle(),
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div>
            <div
              style={{
                font: "700 8.5px/1 " + t.dfont,
                letterSpacing: ".16em",
                color: V.sec2 || V.pri,
              }}
            >
              [COM-02-2804] UDP PROTOCOL PIPELINE
            </div>
            <div
              style={{
                font: "700 11px/1 " + t.dfont,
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
              gap: "6px",
              font: "400 12px/1.4 " + t.font,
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
        </div>
      </div>

      {/* D255 (M5 piece 2): Automatic Bug Reporting + Captured Reports —
          Android BugReportUi.kt's DiagnosticsAndBugReportsContent
          "bug_reporting_settings" panel, "reports_header" + BugReportCard
          list. Every string is Android verbatim; the upload is simulated
          (the mockup has no endpoint to POST to), the snapshot renders
          as a dimensions line, and the Downloads export names the file
          Android would write. */}
      <div
        data-bugreports
        style={{
          ...cardStyle(),
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div>
          <div
            style={{
              font: "700 12px/1 " + t.dfont,
              letterSpacing: ".08em",
              color: V.ink,
            }}
          >
            Automatic Bug Reporting
          </div>
          <div
            style={{
              font: "400 11px/1.5 " + t.font,
              color: V.ink2,
              marginTop: "6px",
            }}
          >
            {(() => {
              const reps = state.bugReports || [];
              const p = reps.filter((r) => r.status === "pending").length;
              const s = reps.filter((r) => r.status === "sent").length;
              const f = reps.filter((r) => r.status === "failed").length;
              return (
                reps.length +
                " captured · " +
                p +
                " pending · " +
                s +
                " sent · " +
                f +
                " failed"
              );
            })()}
          </div>
        </div>
        {[
          {
            title: "Automatic Crash, ANR & Error Capture",
            summary:
              "Captures uncaught exceptions, Android 11+ native/ANR exits, coroutine failures, and shader errors automatically.",
            checked: state.bugAutoCapture,
            onChange: (v) => actions.setBugAutoCapture(v),
          },
          {
            title: "Auto-Save Reports to Downloads",
            summary:
              "Automatically saves sanitized Markdown copies to Downloads/Linkpoint when crashes or errors are captured (Android 10+).",
            checked: state.bugAutoSave,
            onChange: (v) => actions.setBugAutoSave(v),
          },
          {
            title: "Auto-Upload to Logging / Reporting Endpoint",
            summary:
              "Automatically POSTs sanitized Schema v1 JSON bug reports in the background at launch, after capture, on login, and when connectivity returns.",
            checked: state.bugAutoUpload,
            onChange: (v) => actions.setBugAutoUpload(v),
          },
        ].map((sw) => (
          <div
            key={sw.title}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              minHeight: "44px",
              cursor: "pointer",
            }}
            onClick={() => sw.onChange(!sw.checked)}
          >
            <FormSwitch
              checked={sw.checked}
              onChange={sw.onChange}
              aria-label={sw.title}
            />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span
                style={{
                  display: "block",
                  font: "600 12px/1.35 " + t.font,
                  color: V.ink,
                }}
              >
                {sw.title}
              </span>
              <span
                style={{
                  display: "block",
                  font: "400 11px/1.4 " + t.font,
                  color: V.ink2,
                  marginTop: "2px",
                }}
              >
                {sw.summary}
              </span>
            </span>
          </div>
        ))}
        <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
          Ingest key: not configured in this build — reports stay queued
          safely on device.
        </div>
        <div>
          <div
            style={{
              font: "600 10px/1.4 " + t.font,
              letterSpacing: ".2em",
              color: V.ink2,
            }}
          >
            Bug Collector HTTPS Endpoint
          </div>
          <FormInput
            value={state.bugEndpointDraft}
            onChange={(e) =>
              actions.setBugEndpointDraft(String(e.target.value || ""))
            }
            type="text"
            placeholder={BUG_DEFAULT_ENDPOINT}
            aria-label="Bug Collector HTTPS Endpoint"
            style={{
              width: "100%",
              boxSizing: "border-box",
              height: "44px",
              padding: "0 8px",
              marginTop: "8px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.bg,
              font: "400 12px/1 " + t.font,
              color: V.ink,
            }}
          />
          {String(state.bugEndpointDraft || "").trim() !== "" &&
          !bugIsValidEndpoint(state.bugEndpointDraft) ? (
            <div
              style={{
                font: "400 11px/1.5 " + t.font,
                color: V.err,
                marginTop: "6px",
              }}
            >
              {"Endpoint must be a valid https:// URL (or http://localhost for local testing)."}
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <KInteractive
            as="button"
            onClick={() => actions.saveBugEndpoint()}
            style={{ ...actBtn(false), flex: 1 }}
            aria-label="Save bug reporting endpoint"
          >
            Save Endpoint
          </KInteractive>
          <KInteractive
            as="button"
            onClick={() => actions.testBugCapture()}
            style={{ ...actBtn(false), flex: 1 }}
            aria-label="Capture a test bug report"
          >
            <Icon name="bug" size={13} />
            <span>Test Capture</span>
          </KInteractive>
        </div>
        {bugIsValidEndpoint(state.bugEndpoint) ? (
          <KInteractive
            as="button"
            onClick={() => actions.sendBugPending()}
            style={{
              ...actBtn(true),
              opacity:
                state.bugUploading ||
                (state.bugReports || []).filter(
                  (r) => r.status === "pending" || r.status === "failed"
                ).length === 0
                  ? 0.5
                  : 1,
            }}
            aria-label="Send pending bug reports to configured logging endpoint now"
          >
            <Icon name="cloud-upload" size={13} />
            <span>
              {state.bugUploading
                ? "Sending Reports..."
                : "Send Pending Reports Now (" +
                  (state.bugReports || []).filter(
                    (r) => r.status === "pending" || r.status === "failed"
                  ).length +
                  ")"}
            </span>
          </KInteractive>
        ) : null}
        {state.bugLastUpload ? (
          <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
            Reporting: {state.bugLastUpload}
          </div>
        ) : null}
        {state.bugLastExport ? (
          <div
            style={{ font: "400 11px/1.5 " + t.font, color: V.ok || "#22c55e" }}
          >
            Downloads: {state.bugLastExport}
          </div>
        ) : null}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <span
            style={{
              flex: 1,
              font: "700 12px/1 " + t.dfont,
              letterSpacing: ".08em",
              color: V.ink,
            }}
          >
            Captured Reports (
            {(() => {
              const reps = state.bugReports || [];
              return state.bugSeverityFilter
                ? reps.filter((r) => r.severity === state.bugSeverityFilter)
                    .length
                : reps.length;
            })()}
            )
          </span>
          {(state.bugReports || []).length > 0 ? (
            <>
              <KInteractive
                as="button"
                onClick={() => actions.saveAllBugReports()}
                style={{
                  ...actBtn(false),
                  border: "none",
                  background: "transparent",
                }}
                aria-label="Save all captured bug reports to Downloads folder"
              >
                <Icon name="download" size={13} />
                <span>Save All</span>
              </KInteractive>
              <KInteractive
                as="button"
                onClick={() => actions.clearBugReports()}
                style={{
                  ...actBtn(false),
                  border: "none",
                  background: "transparent",
                  color: V.err,
                }}
                aria-label="Clear all captured bug reports"
              >
                <span>Clear All</span>
              </KInteractive>
            </>
          ) : null}
        </div>
        <div style={{ display: "flex", gap: "6px", overflowX: "auto" }}>
          {(() => {
            const reps = state.bugReports || [];
            const chips = [
              {
                key: null,
                label: "All (" + reps.length + ")",
                active: !state.bugSeverityFilter,
              },
            ].concat(
              BUG_SEVERITIES.filter((sev) =>
                reps.some((r) => r.severity === sev.key)
              ).map((sev) => ({
                key: sev.key,
                label:
                  sev.label +
                  " (" +
                  reps.filter((r) => r.severity === sev.key).length +
                  ")",
                active: state.bugSeverityFilter === sev.key,
              }))
            );
            return chips.map((c) => (
              <KInteractive
                key={c.key || "all"}
                as="button"
                onClick={() =>
                  actions.setBugSeverityFilter(
                    state.bugSeverityFilter === c.key ? null : c.key
                  )
                }
                style={{
                  minHeight: "48px",
                  display: "flex",
                  alignItems: "center",
                  padding: "0 12px",
                  borderRadius: V.rs,
                  border: "1px solid " + (c.active ? V.pri : V.outv),
                  background: c.active ? V.pri : "transparent",
                  color: c.active ? V.onpri : V.ink,
                  font: "700 11px/1 " + t.font,
                  letterSpacing: ".1em",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
                aria-label={"Filter reports: " + c.label}
              >
                {c.label}
              </KInteractive>
            ));
          })()}
        </div>
        {(() => {
          const reps = state.bugReports || [];
          const filtered = state.bugSeverityFilter
            ? reps.filter((r) => r.severity === state.bugSeverityFilter)
            : reps;
          if (filtered.length === 0)
            return (
              <div style={{ font: "400 12px/1.6 " + t.font, color: V.ink2 }}>
                No bug reports captured yet. Any crash, ANR, shader error,
                or network failure will appear here automatically.
              </div>
            );
          return filtered.map((r) => (
            <BugReportCard
              key={r.id}
              report={r}
              expanded={state.bugExpandedId === r.id}
              canUpload={
                bugIsValidEndpoint(state.bugEndpoint) && r.status !== "sent"
              }
              onToggleExpand={() =>
                actions.setBugExpandedId(
                  state.bugExpandedId === r.id ? null : r.id
                )
              }
              onUpload={() => actions.uploadBugReport(r.id)}
              onSave={() => actions.saveBugReport(r.id)}
              onCopy={() => actions.copyBugReport(r.id)}
              onShare={() => actions.shareBugReport(r.id)}
              onDelete={() => actions.deleteBugReport(r.id)}
              onReopen={() => actions.reopenCrashPrompt(r.id)}
            />
          ));
        })()}
      </div>
    </div>
  );
}
