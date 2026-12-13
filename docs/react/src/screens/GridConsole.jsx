import React from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import KInteractive from "../components/KInteractive.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";

export default function GridConsole() {
  const { state, actions } = useApp();
  const { V } = useTheme();

  const logs = (state.consoleLogs || []).filter((entry) => {
    if (state.consoleQuery) {
      const q = state.consoleQuery.toLowerCase();
      return (
        entry.msg.toLowerCase().includes(q) ||
        entry.tag.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalCount = (state.consoleLogs || []).length;
  const warnCount = (state.consoleLogs || []).filter(
    (e) => e.level === "WARN"
  ).length;
  const errorCount = (state.consoleLogs || []).filter(
    (e) => e.level === "ERROR" || e.level === "FATAL"
  ).length;

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        padding: "12px",
        gap: "10px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "8px",
          padding: "10px",
          border: "1px solid var(--ktheme-outv)",
          borderRadius: "var(--ktheme-rp)",
          background: "var(--ktheme-surf)",
        }}
      >
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          <span
            style={{
              padding: "4px 8px",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-surf2)",
              font: "700 10px/1 var(--ktheme-font, system-ui, sans-serif)",
              color: "var(--ktheme-ink)",
            }}
          >
            ENTRIES: {totalCount}
          </span>
          <span
            style={{
              padding: "4px 8px",
              borderRadius: "var(--ktheme-rs)",
              background: V.warn,
              font: "700 10px/1 var(--ktheme-font, system-ui, sans-serif)",
              color: V.onwarn || "var(--onwarn, #1F1F1F)",
            }}
          >
            WARN: {warnCount}
          </span>
          <span
            style={{
              padding: "4px 8px",
              borderRadius: "var(--ktheme-rs)",
              font: "700 10px/1 var(--ktheme-font, system-ui, sans-serif)",
              background: errorCount > 0 ? V.err : "var(--ktheme-surf2)",
              color:
                errorCount > 0
                  ? V.onerr || "var(--onerr, #fff)"
                  : "var(--ktheme-ink2)",
            }}
          >
            ERRORS: {errorCount}
          </span>
        </div>
        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            maxWidth: "100%",
          }}
        >
          <FormInput
            aria-label="Filter console logs"
            value={state.consoleQuery || ""}
            onChange={(e) => actions.setConsoleQuery(e.target.value)}
            placeholder="filter logs..."
            style={{
              height: "44px",
              minWidth: 0,
              padding: "0 8px",
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-bg)",
              color: "var(--ktheme-ink)",
              font: "400 11px/1 var(--ktheme-font, system-ui, sans-serif)",
            }}
          />
          <KInteractive
            onClick={actions.copyConsoleLogs}
            style={{
              height: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "6px 10px",
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-surf2)",
              font: "700 10px/1 var(--ktheme-font, system-ui, sans-serif)",
              color: "var(--ktheme-pri)",
              cursor: "pointer",
            }}
            label="Copy logs"
          >
            COPY
          </KInteractive>
          <KInteractive
            onClick={actions.downloadConsoleLogs}
            style={{
              height: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "6px 10px",
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-surf2)",
              font: "700 10px/1 var(--ktheme-font, system-ui, sans-serif)",
              color: "var(--ktheme-pri)",
              cursor: "pointer",
            }}
            label="Download logs"
          >
            DOWNLOAD
          </KInteractive>
          <KInteractive
            onClick={actions.clearConsoleLogs}
            style={{
              height: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "6px 10px",
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-surf2)",
              font: "700 10px/1 var(--ktheme-font, system-ui, sans-serif)",
              color: "var(--ktheme-err)",
              cursor: "pointer",
            }}
            label="Clear logs"
          >
            CLEAR
          </KInteractive>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          padding: "10px",
          border: "1px solid var(--ktheme-outv)",
          borderRadius: "var(--ktheme-rp)",
          background: "var(--ktheme-bg)",
          fontFamily: "var(--ktheme-font, 'JetBrains Mono', monospace)",
        }}
      >
        {logs.length === 0 ? (
          <div
            data-testid="console-empty-state"
            role="status"
            aria-live="polite"
            style={{
              minHeight: "320px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "12px",
              padding: "24px 16px",
              textAlign: "center",
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "var(--ktheme-rp)",
                border: "1px solid var(--ktheme-outv)",
                background: "var(--ktheme-surf2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--ktheme-pri)",
              }}
            >
              <Icon name={totalCount > 0 ? "search-x" : "terminal"} size={22} />
            </div>
            <div
              style={{
                font: "700 13px/1.3 var(--ktheme-font, system-ui, sans-serif)",
                letterSpacing: "0.08em",
                color: "var(--ktheme-ink)",
              }}
            >
              {totalCount > 0 ? "NO MATCHING LOGS" : "CONSOLE BUFFER EMPTY"}
            </div>
            <div
              style={{
                maxWidth: "320px",
                font: "400 12px/1.6 var(--ktheme-font, system-ui, sans-serif)",
                color: "var(--ktheme-ink2)",
              }}
            >
              {totalCount > 0
                ? `No log entries match "${state.consoleQuery}". Clear the active filter to inspect all ${totalCount} buffered entries.`
                : "No grid console logs are currently buffered. Restore the initial session logs to inspect simulator activity."}
            </div>
            {totalCount > 0 ? (
              <KInteractive
                onClick={() => actions.setConsoleQuery?.("")}
                style={{
                  minHeight: "44px",
                  padding: "0 18px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  border: "1px solid var(--ktheme-outv)",
                  borderRadius: "var(--ktheme-rs)",
                  background: "var(--ktheme-surf2)",
                  font: "700 11px/1 var(--ktheme-font, system-ui, sans-serif)",
                  letterSpacing: "0.12em",
                  color: "var(--ktheme-pri)",
                  cursor: "pointer",
                }}
                label="Clear filter"
              >
                CLEAR FILTER
              </KInteractive>
            ) : (
              <KInteractive
                onClick={() => actions.restoreConsoleLogs?.()}
                style={{
                  minHeight: "44px",
                  padding: "0 18px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  border: "1px solid var(--ktheme-outv)",
                  borderRadius: "var(--ktheme-rs)",
                  background: "var(--ktheme-surf2)",
                  font: "700 11px/1 var(--ktheme-font, system-ui, sans-serif)",
                  letterSpacing: "0.12em",
                  color: "var(--ktheme-pri)",
                  cursor: "pointer",
                }}
                label="Restore console logs"
              >
                RESTORE LOGS
              </KInteractive>
            )}
          </div>
        ) : (
          logs.map((cl, i) => {
            let col = "var(--ktheme-ink2)";
            if (cl.level === "INFO") col = "var(--ktheme-pri)";
            if (cl.level === "WARN") col = "var(--ktheme-warn)";
            if (cl.level === "ERROR" || cl.level === "FATAL")
              col = "var(--ktheme-err)";
            return (
              <div
                key={i}
                style={{
                  font: "400 11px/1.5 var(--ktheme-font, system-ui, sans-serif)",
                  color: col,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  padding: "2px 0",
                  borderBottom: "1px solid var(--ktheme-surf2)",
                }}
              >
                <span style={{ flex: "none", color: V.muted || V.ink2 }}>
                  [{cl.ts}]
                </span>
                <span style={{ fontWeight: 700, flex: "none", width: "52px" }}>
                  {cl.level}
                </span>
                <span style={{ color: "var(--ktheme-pri)", flex: "none" }}>
                  {cl.tag}
                </span>
                <span
                  style={{
                    flex: "1 1 100px",
                    minWidth: "0",
                    overflowWrap: "anywhere",
                  }}
                >
                  {cl.msg}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
