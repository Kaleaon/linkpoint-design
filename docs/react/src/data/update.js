// D253 (M4, item 8): the app self-update flow — Android
// UpdateChecker / UpdateController / UpdateGate / UpdateInfo.kt at
// 93fcd098. Mirrors the vanilla constants in docs/index.html
// (UPDATE_SAMPLE_RELEASE / updateRunFromVersion /
// updateIsAvailable); check.py asserts they agree. The sample
// release is DESIGN-SIDE sample data, not a live check: v2.0.0.97
// genuinely never shipped (the run after the mockup's installed
// 2.0.0.96) — the mockup demonstrates the flow against it, and
// DESIGN_LANGUAGE says so plainly.

export const UPDATE_SAMPLE_RELEASE = {
  tag: "v2.0.0.97",
  name: "Linkpoint 2.0.0.97",
  run: 97,
  sizeBytes: 19293798,
  sizeText: "18.4 MB",
};

export const UPDATE_CHECK_FAILURE =
  "Couldn't check for updates — GitHub didn't answer. Check your connection and try again.";

// Android UpdateController / UpdateGate, verbatim: the auto-check
// runs once per launch, throttled to at most once per 6 hours, and
// is fully silent on failure; the manual check ignores the throttle
// and the skip list and reports "up to date" as a state.
export const UPDATE_AUTO_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

export function updateRunFromVersion(tag) {
  const parts = String(tag || "").replace(/^v/, "").split(".");
  const run = parseInt(parts[parts.length - 1], 10);
  return Number.isNaN(run) ? 0 : run;
}

// Android UpdateGate.isUpdateAvailable, verbatim: the release run
// must be strictly newer than the installed run, the release must
// carry an APK, and the user must not have skipped exactly this
// tag. A newer release has a different tag, so a skip never hides
// a future release.
export function updateIsAvailable(release, installedVersion, skippedTag) {
  if (!release || !release.tag) return false;
  if (skippedTag && skippedTag === release.tag) return false;
  return (
    updateRunFromVersion(release.tag) >
    updateRunFromVersion(installedVersion)
  );
}

// The Settings ABOUT row's status line, per state — the same strings
// the vanilla updateStatusText() returns; check.py asserts they agree.
export function updateStatusText(updateState, updateRelease, updateProgress, updateError, viewerVersion) {
  if (updateState === "checking") return "Checking for updates…";
  if (updateState === "uptodate")
    return "You're on the latest version — v" + viewerVersion;
  if (updateState === "available" && updateRelease)
    return "Update available — Linkpoint " + updateRelease.tag;
  if (updateState === "downloading" && updateRelease)
    return (
      "Downloading Linkpoint " + updateRelease.tag + " — " + updateProgress + "%"
    );
  if (updateState === "permission" && updateRelease)
    return "Downloaded — waiting for the install permission";
  if (updateState === "failed") return updateError || UPDATE_CHECK_FAILURE;
  return "Automatic checks run once per launch, at most every 6 hours — or check now.";
}
