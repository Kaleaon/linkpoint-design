import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import Settings from "../screens/Settings.jsx";
import {
  SETTINGS_BACKUP_FORMAT_ID,
  SETTINGS_BACKUP_SCHEMA_VERSION,
  exportSettingsBackupV2,
  validateAndDecodeBackupV2,
} from "../utils/settingsBackupV2.js";

function renderSettings() {
  return render(
    <AppProvider>
      <ThemeProvider>
        <Settings />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("Settings Backup & Restore (Schema v2)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("exports canonical schema v2 envelope and excludes security-critical RLV toggle", () => {
    const envelope = exportSettingsBackupV2({
      prefs: { draw: "256 m", quality: "Ultra", volume: "50%" },
      toggles: { shadows: true, rlv: true, voice: false },
      dense: true,
      customGrids: [
        { id: "osgrid", name: "OSGrid", host: "https://login.osgrid.org/" },
      ],
    });

    expect(envelope.formatIdentifier).toBe(SETTINGS_BACKUP_FORMAT_ID);
    expect(envelope.schemaVersion).toBe(SETTINGS_BACKUP_SCHEMA_VERSION);
    expect(envelope.sourcePlatform).toBe("web");
    expect(envelope.portablePreferences.rendering.draw).toEqual({
      type: "string",
      value: "256 m",
    });
    expect(envelope.portablePreferences.rendering.shadows).toEqual({
      type: "boolean",
      value: "true",
    });
    expect(envelope.portablePreferences.appearance_ui.dense).toEqual({
      type: "boolean",
      value: "true",
    });
    expect(envelope.customGrids).toHaveLength(1);
    expect(JSON.stringify(envelope)).not.toContain('"rlv"');
  });

  it("fails closed on forbidden security keys, wrong schema version, and path traversal", () => {
    const withForbiddenKey = JSON.stringify({
      formatIdentifier: SETTINGS_BACKUP_FORMAT_ID,
      schemaVersion: 2,
      sourcePlatform: "android",
      appVersion: "2.9.0",
      exportedAtUtc: "2026-01-15T00:00:00Z",
      portablePreferences: {
        privacy_safety: {
          rlva_enabled: { type: "boolean", value: "true" },
        },
      },
    });
    const res1 = validateAndDecodeBackupV2(withForbiddenKey);
    expect(res1.ok).toBe(false);
    expect(res1.error).toMatch(/forbidden/i);

    const withWrongVersion = JSON.stringify({
      formatIdentifier: SETTINGS_BACKUP_FORMAT_ID,
      schemaVersion: 99,
      portablePreferences: {},
    });
    const res2 = validateAndDecodeBackupV2(withWrongVersion);
    expect(res2.ok).toBe(false);
    expect(res2.error).toMatch(/schema version/i);

    const withTraversal = JSON.stringify({
      formatIdentifier: SETTINGS_BACKUP_FORMAT_ID,
      schemaVersion: 2,
      portablePreferences: {},
      accountFiles: [
        {
          category: "camera",
          accountDirectory: "../evil",
          fileName: "a.txt",
          content: "",
        },
      ],
    });
    const res3 = validateAndDecodeBackupV2(withTraversal);
    expect(res3.ok).toBe(false);
    expect(res3.error).toMatch(/unsafe file path/i);
  });

  it("renders BACKUP & RESTORE category and supports export, import validation, reset confirmation, and undo", () => {
    renderSettings();

    // Switch to BACKUP & RESTORE category
    fireEvent.click(screen.getByRole("button", { name: "BACKUP & RESTORE" }));
    expect(
      screen.getByTestId("settings-panel-body-backup_restore")
    ).toBeTruthy();

    // 1. Export v2 JSON
    fireEvent.click(screen.getByTestId("backup-export-v2-btn"));
    const previewPre = screen.getByTestId("backup-export-preview");
    expect(previewPre.textContent).toContain('"schemaVersion": 2');
    expect(previewPre.textContent).toContain(SETTINGS_BACKUP_FORMAT_ID);

    // 2. Reject hostile import payload in UI
    const importInput = screen.getByTestId("backup-import-input");
    fireEvent.change(importInput, {
      target: {
        value: JSON.stringify({
          formatIdentifier: SETTINGS_BACKUP_FORMAT_ID,
          schemaVersion: 2,
          portablePreferences: {
            rendering: {
              lovense_api_token: { type: "string", value: "secret" },
            },
          },
        }),
      },
    });
    fireEvent.click(screen.getByTestId("backup-validate-import-btn"));
    expect(screen.getByTestId("backup-status-banner").textContent).toMatch(
      /Import rejected/i
    );

    // 3. Load exported valid JSON, preview, and apply restore
    fireEvent.click(screen.getByTestId("backup-load-exported-btn"));
    fireEvent.click(screen.getByTestId("backup-validate-import-btn"));
    expect(screen.getByTestId("backup-import-preview")).toBeTruthy();
    fireEvent.click(screen.getByTestId("backup-apply-restore-btn"));
    expect(screen.getByTestId("backup-status-banner").textContent).toMatch(
      /Restored/i
    );

    // 4. Global reset with confirmation and one-step Undo
    fireEvent.click(screen.getByTestId("backup-reset-all-btn"));
    expect(screen.getByTestId("backup-reset-confirm-dialog")).toBeTruthy();
    fireEvent.click(screen.getByTestId("backup-confirm-reset-btn"));
    expect(screen.getByTestId("backup-status-banner").textContent).toMatch(
      /Reset 6 settings category/i
    );

    const undoBtn = screen.getByTestId("backup-undo-reset-btn");
    expect(undoBtn).toBeTruthy();
    fireEvent.click(undoBtn);
    expect(screen.getByTestId("backup-status-banner").textContent).toMatch(
      /undo snapshot/i
    );
  });
});
