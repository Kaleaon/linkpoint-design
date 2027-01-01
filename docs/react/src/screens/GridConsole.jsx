import { useEffect, useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import FormInput from "../components/FormInput.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "../components/Icon.jsx";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

const DEFAULT_ACTIVE_LEVELS = {
  INFO: true,
  WARN: true,
  ERROR: true,
};

function normalizeLevel(level) {
  return level === "FATAL" ? "ERROR" : level;
}

export default function GridConsole() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const [activeLevels, setActiveLevels] = useState(DEFAULT_ACTIVE_LEVELS);
  const [isPaused, setIsPaused] = useState(false);
  const logContainerRef = useRef(null);

  const allLogs = state.consoleLogs || [];
  const anyLevelActive = Object.values(activeLevels).some(Boolean);

  const logs = allLogs.filter((entry) => {
    const levelKey = normalizeLevel(entry.level);
    const levelMatches =
      levelKey in activeLevels ? activeLevels[levelKey] : anyLevelActive;
    if (!levelMatches) {
      return false;
    }
    if (state.consoleQuery) {
      const q = state.consoleQuery.toLowerCase();
      return (
        (entry.msg || "").toLowerCase().includes(q) ||
        (entry.tag || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  useEffect(() => {
    if (isPaused) return;
    const container = logContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [allLogs, logs.length, isPaused]);

  const totalCount = allLogs.length;
  const infoCount = allLogs.filter((e) => e.level === "INFO").length;
  const warnCount = allLogs.filter((e) => e.level === "WARN").length;
  const errorCount = allLogs.filter(
    (e) => e.level === "ERROR" || e.level === "FATAL"
  ).length;

  const toggleLevel = (level) => {
    setActiveLevels((prev) => ({
      ...prev,
      [level]: !prev[level],
    }));
  };

  const resetFilters = () => {
    setActiveLevels({ ...DEFAULT_ACTIVE_LEVELS });
    actions.setConsoleQuery?.("");
  };

  const handleRestoreLogs = () => {
    setActiveLevels({ ...DEFAULT_ACTIVE_LEVELS });
    actions.restoreConsoleLogs?.();
  };

  const allLevelsActive =
    activeLevels.INFO && activeLevels.WARN && activeLevels.ERROR;

  const getEmptyMessage = () => {
    if (totalCount === 0) {
      return "No grid console logs are currently buffered. Restore the initial session logs to inspect simulator activity.";
    }
    if (!anyLevelActive && !state.consoleQuery) {
      return `All severity filters (INFO, WARN, ERROR) are turned off. Clear the active filter to inspect all ${totalCount} buffered entries.`;
    }
    if (state.consoleQuery && !allLevelsActive) {
      return `No log entries match "${state.consoleQuery}" with the active severity filters. Clear the active filter to inspect all ${totalCount} buffered entries.`;
    }
    if (state.consoleQuery) {
      return `No log entries match "${state.consoleQuery}". Clear the active filter to inspect all ${totalCount} buffered entries.`;
    }
    return `No log entries match the active severity filters. Clear the active filter to inspect all ${totalCount} buffered entries.`;
  };

  const inactiveToggleStyle = {
    background: "var(--ktheme-surf2)",
    color: "var(--ktheme-ink2)",
    borderColor: "var(--ktheme-outv)",
  };

  const severityButtons = [
    {
      level: "INFO",
      text: `INFO: ${infoCount}`,
      label: `Filter INFO logs (${infoCount})`,
      primary: activeLevels.INFO,
      activeStyle: undefined,
    },
    {
      level: "WARN",
      text: `WARN: ${warnCount}`,
      label: `Filter WARN logs (${warnCount})`,
      primary: false,
      activeStyle: {
        background: V.warn,
        color: V.onwarn || "var(--ktheme-onwarn, #1F1F1F)",
        borderColor: V.warn,
      },
    },
    {
      level: "ERROR",
      text: `ERROR: ${errorCount}`,
      label: `Filter ERROR logs (${errorCount})`,
      primary: false,
      activeStyle: {
        background: V.err,
        color: V.onerr || "var(--ktheme-onerr, #fff)",
        borderColor: V.err,
      },
    },
  ];

  return (
    <ScreenContainer style={{ overflowY: "hidden" }}>
      <SurfacePanel
        pad="10px"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          role="group"
          aria-label="Log severity filters"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            alignItems: "center",
          }}
        >
          <span
            style={{
              padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-surf2)",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: "var(--ktheme-font, system-ui, sans-serif)",
              }),
              color: "var(--ktheme-ink)",
            }}
          >
            ENTRIES: {totalCount}
          </span>
          {severityButtons.map(
            ({ level, text, label, primary, activeStyle }) => {
              const isActive = activeLevels[level];
              return (
                <ActionButton
                  key={level}
                  primary={primary}
                  aria-pressed={isActive}
                  onClick={() => toggleLevel(level)}
                  label={label}
                  style={{
                    padding: `0 calc(${pad} * 0.85)`,
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: "var(--ktheme-font, system-ui, sans-serif)",
                    }),
                    ...(isActive ? activeStyle : inactiveToggleStyle),
                  }}
                >
                  {text}
                </ActionButton>
              );
            }
          )}
        </div>
        <div
          style={{
            marginLeft: "auto",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
              padding: `0 calc(${pad} * 0.65)`,
              border: "1px solid var(--ktheme-outv)",
              borderRadius: "var(--ktheme-rs)",
              background: "var(--ktheme-bg)",
              color: "var(--ktheme-ink)",
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: "var(--ktheme-font, system-ui, sans-serif)",
              }),
            }}
          />
          <ActionButton
            primary={isPaused}
            aria-pressed={isPaused}
            onClick={() => setIsPaused((prev) => !prev)}
            label={isPaused ? "Resume log stream" : "Pause log stream"}
          >
            {isPaused ? "RESUME" : "PAUSE"}
          </ActionButton>
          <ActionButton onClick={actions.copyConsoleLogs} label="Copy logs">
            COPY
          </ActionButton>
          <ActionButton
            onClick={actions.downloadConsoleLogs}
            label="Download logs"
          >
            DOWNLOAD
          </ActionButton>
          <ActionButton
            danger
            onClick={actions.clearConsoleLogs}
            label="Clear logs"
          >
            CLEAR
          </ActionButton>
        </div>
      </SurfacePanel>

      <SurfacePanel
        ref={logContainerRef}
        data-testid="console-log-stream"
        data-scroll-paused={isPaused ? "true" : "false"}
        pad="10px"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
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
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              padding: `calc(${pad} * 2) calc(${pad} * 1.35)`,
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
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.3",
                  family: "var(--ktheme-font, system-ui, sans-serif)",
                }),
                letterSpacing: "0.08em",
                color: "var(--ktheme-ink)",
              }}
            >
              {totalCount > 0 ? "NO MATCHING LOGS" : "CONSOLE BUFFER EMPTY"}
            </div>
            <div
              style={{
                maxWidth: "320px",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.6",
                  family: "var(--ktheme-font, system-ui, sans-serif)",
                }),
                color: "var(--ktheme-ink2)",
              }}
            >
              {getEmptyMessage()}
            </div>
            {totalCount > 0 ? (
              <ActionButton
                onClick={resetFilters}
                style={{ padding: `0 calc(${pad} * 1.35)` }}
                label="Clear filter"
              >
                CLEAR FILTER
              </ActionButton>
            ) : (
              <ActionButton
                onClick={handleRestoreLogs}
                style={{ padding: `0 calc(${pad} * 1.35)` }}
                label="Restore console logs"
              >
                RESTORE LOGS
              </ActionButton>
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
                  ...createTypographyStyle({
                    weight: 400,
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: 1.5,
                    family: "var(--ktheme-font, system-ui, sans-serif)",
                  }),
                  color: col,
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  padding: `calc(${pad} * 0.25) 0`,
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
      </SurfacePanel>
    </ScreenContainer>
  );
}
