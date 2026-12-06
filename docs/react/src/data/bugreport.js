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
