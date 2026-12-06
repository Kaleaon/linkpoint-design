import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { LAYOUTS } from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import {
  buildBugMailto,
  bugFormatTime,
  bugSeverityAccent,
  bugSeverityLabel,
  bugStatusLabel,
} from "../data/bugreport.js";

// D255 (M5 piece 2): one captured report — Android BugReportUi.kt's
// BugReportCard. Title + "severity · status · xN · time" subtitle
// with the severity accent on the left edge; the message clamps to
// ~3 lines collapsed and opens fully; the Includes line, the last
// upload error, and the expanded block (device/region/theme line,
// notes, snapshot dimensions, stack trace and scene preview capped
// and scrollable like Android's 180/220dp caps, breadcrumbs) are
// Android's layout. The primary action is "Send bug report" via a
// mailto: anchor — the C3 email transport, never GitHub — and the
// icon row is Upload (only with a valid endpoint and an unsent
// report), Save to Downloads, Copy, Share, Delete, all 48px like
// Android's IconButtons. D256 (M5 piece 3): a dismissed crash report
// also carries REOPEN — Android's reopenCrashPrompt flips it back to
// pending and reopens the dialog. The mockup holds no bitmap, so the
// snapshot renders as a dimensions line, not an image.
export default function BugReportCard({
  report,
  expanded,
  canUpload,
  onToggleExpand,
  onUpload,
  onSave,
  onCopy,
  onShare,
  onDelete,
  onReopen,
}) {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const { viewerVersion, loginGrid, layout, palette } = state;

  const gridLabel =
    (actions.allGrids().find((g) => g.key === loginGrid) || {}).label ||
    "Agni (Main)";
  const layoutName = (LAYOUTS[layout] || {}).name || "Terminal";
  const paletteName = (PALETTES[palette] || {}).name || "Ink Terminal";
  const accentKey = bugSeverityAccent(report.severity);
  const accent = V[accentKey] || V.pri;
  const mailto = buildBugMailto(
    report.title,
    report.userNotes || report.message,
    report.hasScene,
    report.hasSnapshot,
    viewerVersion,
    gridLabel,
    layoutName,
    paletteName
  );

  const attach = [];
  if (report.hasScene)
    attach.push(
      "3D Scene (" +
        report.sceneDrawnCount +
        "/" +
        report.sceneObjectCount +
        " objs)"
    );
  if (report.hasSnapshot)
    attach.push(
      "Snapshot (" + report.snapshotWidthPx + "x" + report.snapshotHeightPx + ")"
    );

  const iconBtn = (danger) => ({
    width: "48px",
    height: "48px",
    flex: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: V.rs,
    border: "1px solid " + V.outv,
    background: "transparent",
    color: danger ? V.err : V.ink,
    cursor: "pointer",
  });
  const keyBtn = (text, onClick, primary) => (
    <div
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      style={{
        minHeight: "48px",
        display: "flex",
        alignItems: "center",
        padding: "0 12px",
        color: V.ink,
        font: "700 11px/1 " + t.font,
        letterSpacing: ".14em",
        cursor: "pointer",
      }}
    >
      {text}
    </div>
  );

  return (
    <div
      data-bugreport-card={report.fingerprint}
      style={{
        border: "1px solid " + V.outv,
        borderRadius: V.rp,
        background: V.surf2,
        padding: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
    >
      <div
        style={{ borderLeft: "4px solid " + accent, paddingLeft: "10px" }}
      >
        <div style={{ font: "600 13px/1.25 " + t.font, color: V.ink }}>
          {report.title}
        </div>
        <div
          style={{
            font: "400 11px/1.5 " + t.font,
            color: V.ink2,
            marginTop: "4px",
          }}
        >
          {bugSeverityLabel(report.severity)} ·{" "}
          {bugStatusLabel(report.status)} · x{report.occurrenceCount} ·{" "}
          {bugFormatTime(report.timestampMs)}
        </div>
      </div>
      <div
        style={{
          font: "400 12px/1.6 " + t.font,
          color: V.ink,
          marginTop: "8px",
          maxHeight: expanded ? "none" : "58px",
          overflow: "hidden",
        }}
      >
        {report.message}
      </div>
      {attach.length > 0 ? (
        <div style={{ font: "400 11px/1.5 " + t.font, color: V.pri }}>
          Includes: {attach.join(" · ")}
        </div>
      ) : null}
      {report.lastUploadError ? (
        <div style={{ font: "400 11px/1.5 " + t.font, color: V.err }}>
          Last upload error: {report.lastUploadError}
        </div>
      ) : null}
      {expanded ? (
        <>
          <div
            style={{
              font: "400 11px/1.6 " + t.font,
              color: V.ink2,
              whiteSpace: "pre-line",
            }}
          >
            {"Device: " +
              report.deviceModel +
              " · Android " +
              report.androidVersion +
              " · " +
              report.abi +
              "\nRegion: " +
              report.regionName +
              " · Theme: " +
              report.layoutPack +
              "/" +
              report.paletteName +
              " · Materials: " +
              report.materialCount}
          </div>
          {report.userNotes ? (
            <div style={{ font: "400 12px/1.6 " + t.font, color: V.ink }}>
              Notes: {report.userNotes}
            </div>
          ) : null}
          {report.hasSnapshot ? (
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              Snapshot: {report.snapshotWidthPx}x{report.snapshotHeightPx}{" "}
              JPEG — preview unavailable in the mockup, no bitmap is
              attached.
            </div>
          ) : null}
          {report.stackTrace ? (
            <div
              style={{
                maxHeight: "180px",
                overflowY: "auto",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.bg,
                padding: "8px",
                font: "400 10px/1.5 " + t.font,
                color: V.ink,
                whiteSpace: "pre-wrap",
              }}
            >
              {report.stackTrace}
            </div>
          ) : null}
          {report.hasScene ? (
            <>
              <div style={{ font: "400 11px/1.5 " + t.font, color: V.pri }}>
                Full 3D Scene Report ({report.sceneObjectCount} scene objs ·{" "}
                {report.sceneDrawnCount} drawn):
              </div>
              <div
                style={{
                  maxHeight: "220px",
                  overflowY: "auto",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.bg,
                  padding: "8px",
                  font: "400 10px/1.5 " + t.font,
                  color: V.ink,
                  whiteSpace: "pre-wrap",
                }}
              >
                {report.sceneReport}
              </div>
            </>
          ) : null}
          {report.breadcrumbs.length > 0 ? (
            <div
              style={{
                font: "400 11px/1.6 " + t.font,
                color: V.ink2,
                whiteSpace: "pre-line",
              }}
            >
              {"Recent Breadcrumbs:\n" +
                report.breadcrumbs
                  .slice(-8)
                  .map((b) => "• [" + b.category + "] " + b.message)
                  .join("\n")}
            </div>
          ) : null}
        </>
      ) : null}
      <a
        href={mailto}
        data-bugreport-card-mailto
        style={{
          minHeight: "48px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          border: "1px solid " + V.pri,
          borderRadius: V.rs,
          background: V.pri,
          color: V.onpri,
          font: "700 11px/1 " + t.font,
          letterSpacing: ".14em",
          textDecoration: "none",
          textAlign: "center",
          padding: "0 8px",
        }}
      >
        <Icon name="bug" size={13} />
        Send bug report
      </a>
      {/* D280 (B2 piece 3, §15 item 13): the footer row scrolls horizontally
          at narrow widths — Details + up to 5 48px icons need ~301px and the
          flip card is 232px, so Share/Delete ran off the card. overflowX auto
          is the D201/D257 scrollable-strip precedent; the flex:1 spacer still
          absorbs slack where it fits. */}
      <div style={{ display: "flex", alignItems: "center", gap: "4px", overflowX: "auto" }}>
        {keyBtn(expanded ? "Hide Details" : "Details", onToggleExpand)}
        {report.status === "dismissed" &&
        (report.severity === "fatal_crash" ||
          report.severity === "native_anr") &&
        onReopen ? (
          <div
            onClick={onReopen}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onReopen();
              }
            }}
            role="button"
            tabIndex={0}
            style={{
              minHeight: "48px",
              display: "flex",
              alignItems: "center",
              padding: "0 12px",
              color: V.pri,
              font: "700 11px/1 " + t.font,
              letterSpacing: ".14em",
              cursor: "pointer",
            }}
          >
            REOPEN
          </div>
        ) : null}
        <span style={{ flex: 1 }} />
        {canUpload ? (
          <KInteractive
            as="button"
            onClick={onUpload}
            style={iconBtn(false)}
            aria-label="Upload report to reporting endpoint"
          >
            <Icon name="cloud-upload" size={18} />
          </KInteractive>
        ) : null}
        <KInteractive
          as="button"
          onClick={onSave}
          style={iconBtn(false)}
          aria-label="Save report to Downloads"
        >
          <Icon name="download" size={18} />
        </KInteractive>
        <KInteractive
          as="button"
          onClick={onCopy}
          style={iconBtn(false)}
          aria-label="Copy report"
        >
          <Icon name="copy" size={18} />
        </KInteractive>
        <KInteractive
          as="button"
          onClick={onShare}
          style={iconBtn(false)}
          aria-label="Share report"
        >
          <Icon name="share-2" size={18} />
        </KInteractive>
        <KInteractive
          as="button"
          onClick={onDelete}
          style={iconBtn(true)}
          aria-label="Delete report"
        >
          <Icon name="trash-2" size={18} />
        </KInteractive>
      </div>
    </div>
  );
}
