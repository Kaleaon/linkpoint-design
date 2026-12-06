// D254 (M5 piece 1, item 8): the manual bug-report flow — Android
// BugReportUi.kt at main (DiagnosticsAndBugReportsContent's "Report a
// Bug" panel + CrashDetectedDialog), 1,771 lines. Mirrors the vanilla
// constants in docs/index.html (BUG_REPORT_EMAIL / BUG_MAX_TITLE /
// BUG_MAX_NOTES / bugReportSubject / bugReportBody / buildBugMailto /
// bugReportCanSend); check.py asserts they agree. The manual form
// carries Android's fields verbatim: Short summary (120 chars),
// Steps to reproduce & what happened (1500 chars), Attach Full 3D
// Scene Report (on), Attach Viewport / Photo Snapshot (on). The transport is
// EMAIL, not GitHub: C3 (Joe, Dec 4, 2026) — "Use email for Linkpoint
// bug reports too", tinker-ai@muse.ai; the design presents the report
// as going to Tinker's collection either way, never to GitHub. The
// mockup composes a mailto: link (the user's mail app sends it); the
// scene figures are the mockup's sample scene (1,204 objects, 812
// drawn — the 3D View stall sample), and the snapshot toggle adds an
// attach-a-screenshot line because the mockup cannot attach files
// itself. The redacted-item list is Android's CrashDetectedDialog
// copy, verbatim; the tense is adapted — Android's sentence is
// past-tense post-crash ("were redacted automatically"), the
// compose-time form says "are redacted automatically".

export const BUG_REPORT_EMAIL = "tinker-ai@muse.ai";
export const BUG_MAX_TITLE = 120;
export const BUG_MAX_NOTES = 1500;
export const BUG_SCENE_OBJECTS = 1204;
export const BUG_SCENE_DRAWN = 812;
export const BUG_REDACTION_LINE =
  "Passwords, auth tokens, session IDs, capability URLs, and public IPs are redacted automatically.";

export function bugReportSubject(title) {
  const t = String(title || "").trim();
  return "Linkpoint bug report" + (t ? ": " + t : "");
}

export function bugReportBody(
  title,
  notes,
  scene,
  snap,
  version,
  gridLabel,
  layoutName,
  paletteName
) {
  const t = String(title || "").trim();
  const n = String(notes || "").trim();
  const lines = [];
  lines.push(n || t);
  lines.push("");
  lines.push("---");
  lines.push(
    "Linkpoint " + version + " · " + gridLabel + " · " + layoutName + " / " + paletteName
  );
  if (scene)
    lines.push(
      "Scene: full 3D scene report (" +
        BUG_SCENE_OBJECTS.toLocaleString("en-US") +
        " objects, " +
        BUG_SCENE_DRAWN +
        " drawn)"
    );
  if (snap)
    lines.push("Snapshot: please attach a screenshot of the 3D view to this email.");
  lines.push(BUG_REDACTION_LINE);
  return lines.join("\n");
}

export function buildBugMailto(
  title,
  notes,
  scene,
  snap,
  version,
  gridLabel,
  layoutName,
  paletteName
) {
  return (
    "mailto:" +
    BUG_REPORT_EMAIL +
    "?subject=" +
    encodeURIComponent(bugReportSubject(title)) +
    "&body=" +
    encodeURIComponent(
      bugReportBody(title, notes, scene, snap, version, gridLabel, layoutName, paletteName)
    )
  );
}

// Android's endpoint-send enable rule, adapted for email: the report
// needs words — a summary or steps. The attach toggles alone are not
// content in an email (the mockup cannot attach files), so they do
// not satisfy the gate the way they do Android's endpoint send.
export function bugReportCanSend(title, notes) {
  return !!(String(title || "").trim() || String(notes || "").trim());
}

// D255 (M5 piece 2): Save Snapshot + Captured Reports list + the
// Automatic Bug Reporting settings panel — Android BugReportUi.kt's
// DiagnosticsAndBugReportsContent "bug_reporting_settings" panel,
// "reports_header" + BugReportCard list, and the manual panel's
// "Save Snapshot" submit (which captures into the list, it does not
// send mail). Labels, the default endpoint and the validation rule
// are Android verbatim, from BugReportModels.kt (BugReportSeverity /
// BugReportStatus labels, BugReportFormatter.DEFAULT_ENDPOINT) and
// AutoBugReporter.isValidEndpoint. The accent column is the
// BugReportCard mapping (fatal/native -> err, renderer/network ->
// warn, non-fatal -> tertiary, user -> primary); the design's
// tertiary slot is sec2. MAX_STORED_REPORTS = 50 caps the list.
export const BUG_SEVERITIES = [
  { key: "fatal_crash", label: "Fatal Crash", accent: "err" },
  { key: "native_anr", label: "Native / ANR", accent: "err" },
  { key: "renderer_error", label: "Renderer / Shader", accent: "warn" },
  { key: "network_error", label: "Network / Grid", accent: "warn" },
  { key: "non_fatal", label: "Non-Fatal Error", accent: "sec2" },
  { key: "user_feedback", label: "User Report", accent: "pri" },
];
export const BUG_STATUSES = [
  { key: "pending", label: "Pending" },
  { key: "sent", label: "Sent" },
  { key: "failed", label: "Send Failed" },
  { key: "dismissed", label: "Dismissed" },
];
export const BUG_DEFAULT_ENDPOINT =
  "https://bug-report-endpoint.kalaeon.workers.dev/report";
export const BUG_MAX_STORED_REPORTS = 50;
// Android's AutoBugReporter.isValidEndpoint, verbatim rule: trim;
// empty or any whitespace fails; no user-info; https needs a host
// with a dot (or localhost); http needs 127.0.0.1 or localhost.
export function bugIsValidEndpoint(raw) {
  const t = String(raw || "").trim();
  if (!t || /\s/.test(t)) return false;
  let u;
  try {
    u = new URL(t);
  } catch {
    return false;
  }
  if (u.username || u.password) return false;
  const host = (u.hostname || "").toLowerCase();
  if (!host) return false;
  if (u.protocol === "https:")
    return host.includes(".") || host === "localhost";
  if (u.protocol === "http:")
    return host === "127.0.0.1" || host === "localhost";
  return false;
}
// Android's formatReportTime is "yyyy-MM-dd HH:mm:ss" in the system
// zone; the mockup pins UTC so both renderers agree exactly.
export function bugFormatTime(ms) {
  const d = new Date(Number(ms) || 0);
  const p = (n) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear() +
    "-" +
    p(d.getUTCMonth() + 1) +
    "-" +
    p(d.getUTCDate()) +
    " " +
    p(d.getUTCHours()) +
    ":" +
    p(d.getUTCMinutes()) +
    ":" +
    p(d.getUTCSeconds())
  );
}
export function bugSeverityLabel(key) {
  return (BUG_SEVERITIES.find((s) => s.key === key) || {}).label || key;
}
export function bugStatusLabel(key) {
  return (BUG_STATUSES.find((s) => s.key === key) || {}).label || key;
}
export function bugSeverityAccent(key) {
  return (BUG_SEVERITIES.find((s) => s.key === key) || {}).accent || "pri";
}
// The mockup's sample captured reports — the same three in both
// renderers (check.py asserts them identical). R1 is the previous
// session's fatal crash (the piece-3 dialog's report, pending); R2
// is a sent test capture; R3 is the live event-queue HTTP 500
// failure (failed, x3, with Android's exact upload-error shape).
// Device/region/layout/palette are the mockup's sample session.
export const BUG_SAMPLE_REPORTS = [
  {
    id: "bug-r1",
    fingerprint: "c41f9a02",
    title: "Linkpoint crashed during your previous session",
    message: "Fatal crash captured at startup from the previous session.",
    severity: "fatal_crash",
    status: "pending",
    occurrenceCount: 1,
    timestampMs: 1796462062000,
    sceneObjectCount: 1204,
    sceneDrawnCount: 812,
    hasScene: true,
    hasSnapshot: true,
    snapshotWidthPx: 393,
    snapshotHeightPx: 852,
    lastUploadError: null,
    userNotes: "",
    deviceModel: "Pixel 8",
    androidVersion: "15",
    abi: "arm64-v8a",
    regionName: "Da Boom",
    layoutPack: "terminal",
    paletteName: "ink",
    materialCount: 3,
    stackTrace:
      "java.lang.RuntimeException: Filament engine destroyed while a frame was in flight\n\tat app.linkpoint.viewer.world.WorldView.onDestroy(WorldView.kt:214)\n\tat app.linkpoint.viewer.MainActivity.onDestroy(MainActivity.kt:96)",
    sceneReport:
      "# Full 3D Scene Report\n- Objects: 1,204 (812 drawn)\n- Attachments: 14 worn\n- Render filters: none active",
    breadcrumbs: [
      { category: "lifecycle", message: "App backgrounded" },
      { category: "render", message: "Filament frame 18,204 submitted" },
      { category: "crash", message: "Uncaught RuntimeException on main" },
    ],
  },
  {
    id: "bug-r2",
    fingerprint: "7d2e51b8",
    title: "Diagnostic test bug report",
    message:
      "Triggered manually from Diagnostics to verify automatic bug capture and sanitization.",
    severity: "non_fatal",
    status: "sent",
    occurrenceCount: 1,
    timestampMs: 1796457731000,
    sceneObjectCount: 0,
    sceneDrawnCount: 0,
    hasScene: false,
    hasSnapshot: false,
    snapshotWidthPx: 0,
    snapshotHeightPx: 0,
    lastUploadError: null,
    userNotes: "",
    deviceModel: "Pixel 8",
    androidVersion: "15",
    abi: "arm64-v8a",
    regionName: "Da Boom",
    layoutPack: "terminal",
    paletteName: "ink",
    materialCount: 0,
    stackTrace: "",
    sceneReport: "",
    breadcrumbs: [],
  },
  {
    id: "bug-r3",
    fingerprint: "9a04c6e1",
    title: "Event queue HTTP 500",
    message:
      "The grid event queue returned HTTP 500 — session error, retrying.",
    severity: "network_error",
    status: "failed",
    occurrenceCount: 3,
    timestampMs: 1796424423000,
    sceneObjectCount: 1204,
    sceneDrawnCount: 812,
    hasScene: true,
    hasSnapshot: false,
    snapshotWidthPx: 0,
    snapshotHeightPx: 0,
    lastUploadError: "Endpoint unreachable — timeout after 30s",
    userNotes:
      "Happens on every login to Agni after the 22:40 region restart.",
    deviceModel: "Pixel 8",
    androidVersion: "15",
    abi: "arm64-v8a",
    regionName: "Da Boom",
    layoutPack: "terminal",
    paletteName: "ink",
    materialCount: 3,
    stackTrace: "",
    sceneReport:
      "# Full 3D Scene Report\n- Objects: 1,204 (812 drawn)",
    breadcrumbs: [
      { category: "network", message: "Event queue POST -> 500" },
      { category: "network", message: "Retry 1/3 after 5s" },
    ],
  },
];
// Android's manual-panel submit ("Save Snapshot") capture: the
// composed title, or "Scene Snapshot (N objs)" when blank; the
// message is the notes or the title. The fingerprint derives from
// the timestamp so a capture is deterministic for a given moment.
export function bugCaptureFromCompose(title, notes, scene, snap, nowMs) {
  const t = String(title || "").trim();
  const n = String(notes || "").trim();
  const sceneCount = scene ? BUG_SCENE_OBJECTS : 0;
  const sceneDrawn = scene ? BUG_SCENE_DRAWN : 0;
  return {
    id: "bug-" + String(nowMs),
    fingerprint: (Number(nowMs) % 0xffffffff).toString(16).padStart(8, "0"),
    title: t || "Scene Snapshot (" + sceneCount.toLocaleString("en-US") + " objs)",
    message: n || t || "Scene Snapshot (" + sceneCount.toLocaleString("en-US") + " objs)",
    severity: "user_feedback",
    status: "pending",
    occurrenceCount: 1,
    timestampMs: Number(nowMs) || 0,
    sceneObjectCount: sceneCount,
    sceneDrawnCount: sceneDrawn,
    hasScene: !!scene,
    hasSnapshot: !!snap,
    snapshotWidthPx: snap ? 393 : 0,
    snapshotHeightPx: snap ? 852 : 0,
    lastUploadError: null,
    userNotes: n,
    deviceModel: "Pixel 8",
    androidVersion: "15",
    abi: "arm64-v8a",
    regionName: "Da Boom",
    layoutPack: "terminal",
    paletteName: "ink",
    materialCount: 3,
    stackTrace: "",
    sceneReport: scene
      ? "# Full 3D Scene Report\n- Objects: " +
        sceneCount.toLocaleString("en-US") +
        " (" +
        sceneDrawn +
        " drawn)"
      : "",
    breadcrumbs: [],
  };
}
// D256 (M5 piece 3): CrashDetectedDialog + PostCrashLoginBanner —
// Android BugReportUi.kt's CrashDetectedDialog (line 112) and
// PostCrashLoginBanner (line 376), driven by AutoBugReporter
// pendingCrashPrompt. The pending crash is the first report with a
// crash severity (fatal JVM crash or Android 11+ native/ANR) whose
// status is still pending — the list is newest-first, so the first
// match is the most recent unacknowledged crash. The dialog's notes
// field caps at 1000 (Android's notes.take(1000)); the redaction
// sentence is Android's past-tense post-crash copy, verbatim — the
// compose-time form keeps the present-tense BUG_REDACTION_LINE
// (D254). Mirrors the vanilla helpers in docs/index.html exactly;
// check.py asserts the two agree.
export const BUG_CRASH_NOTES_MAX = 1000;
export const BUG_CRASH_SENTENCE =
  "Linkpoint crashed during your previous session. Passwords, auth tokens, session IDs, capability URLs, and public IPs were redacted automatically.";
export function bugPendingCrash(reps) {
  const list = Array.isArray(reps) ? reps : [];
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    if (
      r &&
      (r.severity === "fatal_crash" || r.severity === "native_anr") &&
      r.status === "pending"
    )
      return r;
  }
  return null;
}
// Android's manual-panel submit enable rule: a title, or the scene
// toggle, or a snapshot attached. Notes alone do not satisfy it.
export function bugCanSaveSnapshot(title, scene, snap) {
  return !!(String(title || "").trim() || scene || snap);
}
