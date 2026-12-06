import { describe, it, expect } from "vitest";
import {
  UPDATE_AUTO_CHECK_INTERVAL_MS,
  UPDATE_CHECK_FAILURE,
  UPDATE_SAMPLE_RELEASE,
  updateIsAvailable,
  updateRunFromVersion,
  updateStatusText,
} from "../data/update.js";

// D253 (M4, item 8): the self-update helpers — Android
// UpdateChecker / UpdateController / UpdateGate / UpdateInfo.kt at
// 93fcd098. The sample release is design-side: v2.0.0.97 genuinely
// never shipped (the run after the mockup's installed 2.0.0.96).
// Mirrors the vanilla helpers in docs/index.html; check.py asserts
// they agree.
describe("update helpers", () => {
  it("parses the CI run out of a 2.0.0.<run> tag", () => {
    expect(updateRunFromVersion("v2.0.0.96")).toBe(96);
    expect(updateRunFromVersion("v2.0.0.97")).toBe(97);
    expect(updateRunFromVersion("2.0.0.102")).toBe(102);
    // A v2.0.1-style tag parses to run 1 — it never offers, which is
    // why the sample tag keeps the 2.0.0.<run> form.
    expect(updateRunFromVersion("v2.0.1")).toBe(1);
    expect(updateRunFromVersion("")).toBe(0);
  });

  it("offers the sample release over the installed 2.0.0.96", () => {
    expect(updateIsAvailable(UPDATE_SAMPLE_RELEASE, "2.0.0.96", null)).toBe(
      true
    );
    // A skip hides exactly this tag, never a newer release.
    expect(
      updateIsAvailable(UPDATE_SAMPLE_RELEASE, "2.0.0.96", "v2.0.0.97")
    ).toBe(false);
    expect(
      updateIsAvailable(
        { ...UPDATE_SAMPLE_RELEASE, tag: "v2.0.0.98" },
        "2.0.0.96",
        "v2.0.0.97"
      )
    ).toBe(true);
    // Installed is already this release — no offer.
    expect(updateIsAvailable(UPDATE_SAMPLE_RELEASE, "2.0.0.97", null)).toBe(
      false
    );
    expect(updateIsAvailable(null, "2.0.0.96", null)).toBe(false);
  });

  it("throttles the auto-check to once per 6 hours", () => {
    expect(UPDATE_AUTO_CHECK_INTERVAL_MS).toBe(6 * 60 * 60 * 1000);
  });

  it("reports the Settings status line per state", () => {
    expect(updateStatusText("idle", null, 0, null, "2.0.0.96")).toBe(
      "Automatic checks run once per launch, at most every 6 hours — or check now."
    );
    expect(updateStatusText("checking", null, 0, null, "2.0.0.96")).toBe(
      "Checking for updates…"
    );
    expect(updateStatusText("uptodate", null, 0, null, "2.0.0.97")).toBe(
      "You're on the latest version — v2.0.0.97"
    );
    expect(
      updateStatusText("available", UPDATE_SAMPLE_RELEASE, 0, null, "2.0.0.96")
    ).toBe("Update available — Linkpoint v2.0.0.97");
    expect(
      updateStatusText("downloading", UPDATE_SAMPLE_RELEASE, 42, null, "2.0.0.96")
    ).toBe("Downloading Linkpoint v2.0.0.97 — 42%");
    expect(
      updateStatusText("permission", UPDATE_SAMPLE_RELEASE, 100, null, "2.0.0.96")
    ).toBe("Downloaded — waiting for the install permission");
    expect(updateStatusText("failed", null, 0, UPDATE_CHECK_FAILURE, "2.0.0.96")).toBe(
      UPDATE_CHECK_FAILURE
    );
  });
});
