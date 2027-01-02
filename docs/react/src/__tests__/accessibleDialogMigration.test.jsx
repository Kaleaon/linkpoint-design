import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KthemeProvider } from "@ktheme/react";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import SoundSheet from "../components/SoundSheet.jsx";
import Settings from "../screens/Settings.jsx";
import Map from "../screens/Map.jsx";
import Radar from "../screens/Radar.jsx";
import Teleport from "../screens/Teleport.jsx";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SRC_ROOT = path.resolve(__dirname, "..");

// Pre-existing specialized popovers / live-assertive recovery banner with
// dedicated Escape + focus handling outside the six migrated dialogs.
// Any newly introduced raw role="dialog" or role="alertdialog" anywhere in
// docs/react/src/ will fail the guardrail below.
const LEGACY_RAW_DIALOG_ALLOWLIST = {
  "components/FloaterWindow.jsx": 1,
  "components/TeleportRecoverySheet.jsx": 1,
  "screens/World3D.jsx": 1,
};

function collectSourceFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__" || entry.name === "node_modules") continue;
      results.push(...collectSourceFiles(fullPath));
    } else if (
      /\.(jsx?|tsx?)$/.test(entry.name) &&
      !/\.test\.(jsx?|tsx?)$/.test(entry.name)
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

function findRawDialogTags(source) {
  // Match JSX opening tags that contain role="dialog" or role="alertdialog"
  // and whose tag name is NOT AccessibleDialogPortal.
  const tagPattern =
    /<([A-Za-z][A-Za-z0-9._-]*)((?:[^<>"{}]|\{[^}]*\}|"[^"]*"|'[^']*')*?)>/g;
  const rolePattern =
    /\brole\s*=\s*(?:"(?:dialog|alertdialog)"|'(?:dialog|alertdialog)'|\{\s*["'](?:dialog|alertdialog)["']\s*\})/;
  const matches = [];
  let match;
  while ((match = tagPattern.exec(source)) !== null) {
    const [, tagName, attrs] = match;
    if (tagName === "AccessibleDialogPortal") continue;
    if (rolePattern.test(attrs)) {
      const lineNumber = source.slice(0, match.index).split("\n").length;
      matches.push({ tagName, lineNumber });
    }
  }
  return matches;
}

function Providers({ children }) {
  return (
    <AppProvider>
      <FocusStackProvider>
        <KthemeProvider themeId="navy-gold">
          <ThemeProvider>
            <div id="app-root">{children}</div>
          </ThemeProvider>
        </KthemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

function SoundSheetHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        data-testid="sound-trigger-btn"
        onClick={() => setOpen(true)}
      >
        Open Sound
      </button>
      <SoundSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

describe("AccessibleDialogPortal Migration & Guardrail Contracts (WCAG 2.2 Level A)", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="modal-root"></div>';
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  describe("Static guardrail: no raw role='dialog' or role='alertdialog' outside AccessibleDialogPortal", () => {
    it("flags any raw dialog or alertdialog JSX element outside AccessibleDialogPortal.jsx", () => {
      const files = collectSourceFiles(SRC_ROOT);
      const found = {};

      for (const filePath of files) {
        const relPath = path.relative(SRC_ROOT, filePath).replace(/\\/g, "/");
        if (relPath === "components/AccessibleDialogPortal.jsx") continue;
        const source = fs.readFileSync(filePath, "utf8");
        const rawDialogs = findRawDialogTags(source);
        if (rawDialogs.length > 0) {
          found[relPath] = rawDialogs;
        }
      }

      // All five migrated files must have zero raw dialog/alertdialog elements
      for (const migratedFile of [
        "components/SoundSheet.jsx",
        "screens/Settings.jsx",
        "screens/Map.jsx",
        "screens/Radar.jsx",
        "screens/Teleport.jsx",
      ]) {
        expect(found[migratedFile]).toBeUndefined();
      }

      // No unexpected file or extra raw dialog occurrence may exist
      const unexpected = {};
      for (const [relPath, occurrences] of Object.entries(found)) {
        const allowedCount = LEGACY_RAW_DIALOG_ALLOWLIST[relPath] || 0;
        if (occurrences.length > allowedCount) {
          unexpected[relPath] = occurrences;
        }
      }
      expect(unexpected).toEqual({});
    });
  });

  describe("Modal portal dialogs (SoundSheet & Settings reset confirmation)", () => {
    it("SoundSheet mounts in #modal-root, sets #app-root inert/aria-hidden, traps focus, dismisses on Escape and backdrop click, and restores focus", () => {
      render(
        <Providers>
          <SoundSheetHarness />
        </Providers>
      );

      const appRoot = document.getElementById("app-root");
      const modalRoot = document.getElementById("modal-root");
      const trigger = screen.getByTestId("sound-trigger-btn");

      trigger.focus();
      expect(document.activeElement).toBe(trigger);

      fireEvent.click(trigger);

      const sheet = screen.getByTestId("sound-sheet");
      expect(modalRoot.contains(sheet)).toBe(true);
      expect(appRoot.contains(sheet)).toBe(false);

      const dialog = modalRoot.querySelector(
        '[role="dialog"][aria-modal="true"][aria-label="Sound Controls"]'
      );
      expect(dialog).toBeTruthy();
      expect(appRoot.getAttribute("aria-hidden")).toBe("true");
      expect(appRoot.hasAttribute("inert")).toBe(true);

      // Focus moved inside the modal dialog
      expect(dialog.contains(document.activeElement)).toBe(true);

      // Focus sentinels wrap Tab focus inside modal
      const startSentinel = modalRoot.querySelector('[data-sentinel="start"]');
      const endSentinel = modalRoot.querySelector('[data-sentinel="end"]');
      expect(startSentinel).toBeTruthy();
      expect(endSentinel).toBeTruthy();

      fireEvent.focus(startSentinel);
      expect(dialog.contains(document.activeElement)).toBe(true);
      fireEvent.focus(endSentinel);
      expect(document.activeElement).toBe(
        screen.getByTestId("sound-sheet-close")
      );

      // Escape dismisses and restores focus to trigger
      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByTestId("sound-sheet")).toBeNull();
      expect(appRoot.hasAttribute("inert")).toBe(false);
      expect(appRoot.getAttribute("aria-hidden")).toBeNull();
      expect(document.activeElement).toBe(trigger);

      // Backdrop click also dismisses and restores focus
      fireEvent.click(trigger);
      expect(screen.getByTestId("sound-sheet")).toBeTruthy();
      fireEvent.click(screen.getByTestId("sound-sheet-backdrop"));
      expect(screen.queryByTestId("sound-sheet")).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });

    it("Settings reset confirmation mounts in #modal-root as alertdialog, focuses safe CANCEL action, traps focus, dismisses on Escape, and restores focus", () => {
      render(
        <Providers>
          <Settings />
        </Providers>
      );

      const appRoot = document.getElementById("app-root");
      const modalRoot = document.getElementById("modal-root");

      fireEvent.click(screen.getByRole("button", { name: "BACKUP & RESTORE" }));
      const resetAllBtn = screen.getByTestId("backup-reset-all-btn");
      resetAllBtn.focus();
      expect(document.activeElement).toBe(resetAllBtn);

      fireEvent.click(resetAllBtn);

      const confirmDialog = screen.getByTestId("backup-reset-confirm-dialog");
      expect(modalRoot.contains(confirmDialog)).toBe(true);
      expect(appRoot.contains(confirmDialog)).toBe(false);

      const alertDialog = modalRoot.querySelector(
        '[role="alertdialog"][aria-modal="true"][aria-label="Confirm settings reset"]'
      );
      expect(alertDialog).toBeTruthy();
      expect(appRoot.getAttribute("aria-hidden")).toBe("true");
      expect(appRoot.hasAttribute("inert")).toBe(true);

      // Initial focus lands on the safe CANCEL button via data-primary="true"
      const cancelBtn = screen.getByTestId("backup-cancel-reset-btn");
      const confirmBtn = screen.getByTestId("backup-confirm-reset-btn");
      expect(cancelBtn.getAttribute("data-primary")).toBe("true");
      expect(document.activeElement).toBe(cancelBtn);

      // Sentinels wrap focus between confirm and cancel buttons
      const startSentinel = modalRoot.querySelector('[data-sentinel="start"]');
      const endSentinel = modalRoot.querySelector('[data-sentinel="end"]');
      expect(startSentinel).toBeTruthy();
      expect(endSentinel).toBeTruthy();

      fireEvent.focus(endSentinel);
      expect(document.activeElement).toBe(confirmBtn);
      fireEvent.focus(startSentinel);
      expect(document.activeElement).toBe(cancelBtn);

      // Escape dismisses modal and restores focus to RESET ALL trigger
      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByTestId("backup-reset-confirm-dialog")).toBeNull();
      expect(appRoot.hasAttribute("inert")).toBe(false);
      expect(appRoot.getAttribute("aria-hidden")).toBeNull();
      expect(document.activeElement).toBe(resetAllBtn);
    });
  });

  describe("Inline non-modal sheets (Map, Radar, Teleport)", () => {
    it("Map controls sheet and share menu render inline, expose aria-expanded, stack Escape dismissal, and restore focus", () => {
      render(
        <Providers>
          <Map />
        </Providers>
      );

      const appRoot = document.getElementById("app-root");
      const modalRoot = document.getElementById("modal-root");
      const controlsBtn = screen.getByTestId("map-controls-button");
      const shareBtn = screen.getByTestId("map-share-button");

      expect(controlsBtn.getAttribute("aria-expanded")).toBe("false");
      expect(shareBtn.getAttribute("aria-expanded")).toBe("false");

      // Open map-controls-sheet inline
      controlsBtn.focus();
      fireEvent.click(controlsBtn);
      expect(controlsBtn.getAttribute("aria-expanded")).toBe("true");

      const controlsSheet = screen.getByTestId("map-controls-sheet");
      expect(controlsSheet.getAttribute("role")).toBe("dialog");
      expect(controlsSheet.getAttribute("aria-label")).toBe("Map controls");
      expect(controlsSheet.getAttribute("aria-modal")).toBeNull();
      expect(appRoot.contains(controlsSheet)).toBe(true);
      expect(modalRoot.contains(controlsSheet)).toBe(false);
      expect(appRoot.hasAttribute("inert")).toBe(false);
      expect(controlsSheet.contains(document.activeElement)).toBe(true);

      // Open map-share-menu on top while map-controls-sheet stays open
      shareBtn.focus();
      fireEvent.click(shareBtn);
      expect(shareBtn.getAttribute("aria-expanded")).toBe("true");

      const shareMenu = screen.getByTestId("map-share-menu");
      expect(shareMenu.getAttribute("role")).toBe("dialog");
      expect(shareMenu.getAttribute("aria-label")).toBe("Share location");
      expect(shareMenu.getAttribute("aria-modal")).toBeNull();
      expect(appRoot.contains(shareMenu)).toBe(true);
      expect(modalRoot.contains(shareMenu)).toBe(false);
      expect(shareMenu.contains(document.activeElement)).toBe(true);

      // First Escape closes only the top overlay (map-share-menu) and restores focus to shareBtn
      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByTestId("map-share-menu")).toBeNull();
      expect(shareBtn.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(shareBtn);
      expect(screen.getByTestId("map-controls-sheet")).toBeTruthy();

      // Second Escape closes map-controls-sheet and restores focus to controlsBtn
      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByTestId("map-controls-sheet")).toBeNull();
      expect(controlsBtn.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(controlsBtn);
    });

    it("Radar overflow sheet renders inline, exposes aria-expanded, moves focus, dismisses on Escape, and restores focus", () => {
      render(
        <Providers>
          <Radar />
        </Providers>
      );

      const appRoot = document.getElementById("app-root");
      const modalRoot = document.getElementById("modal-root");

      // Open first avatar's action bar
      fireEvent.click(screen.getByLabelText("Nyx Vaher"));
      const moreBtn = screen.getByTestId("radar-action-more");
      expect(moreBtn.getAttribute("aria-expanded")).toBe("false");

      moreBtn.focus();
      fireEvent.click(moreBtn);
      expect(moreBtn.getAttribute("aria-expanded")).toBe("true");

      const overflowSheet = screen.getByTestId("radar-overflow-sheet");
      expect(overflowSheet.getAttribute("role")).toBe("dialog");
      expect(overflowSheet.getAttribute("aria-label")).toBe(
        "More actions for Nyx Vaher"
      );
      expect(overflowSheet.getAttribute("aria-modal")).toBeNull();
      expect(appRoot.contains(overflowSheet)).toBe(true);
      expect(modalRoot.contains(overflowSheet)).toBe(false);
      expect(appRoot.hasAttribute("inert")).toBe(false);
      expect(overflowSheet.contains(document.activeElement)).toBe(true);

      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByTestId("radar-overflow-sheet")).toBeNull();
      expect(moreBtn.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(moreBtn);
    });

    it("Teleport places-share-menu renders inline, exposes aria-expanded, moves focus, dismisses on Escape, and restores focus", () => {
      render(
        <Providers>
          <Teleport />
        </Providers>
      );

      const appRoot = document.getElementById("app-root");
      const modalRoot = document.getElementById("modal-root");
      const shareBtn = screen.getByTestId("places-share-button");

      expect(shareBtn.getAttribute("aria-expanded")).toBe("false");

      shareBtn.focus();
      fireEvent.click(shareBtn);
      expect(shareBtn.getAttribute("aria-expanded")).toBe("true");

      const shareMenu = screen.getByTestId("places-share-menu");
      expect(shareMenu.getAttribute("role")).toBe("dialog");
      expect(shareMenu.getAttribute("aria-label")).toBe("Share place");
      expect(shareMenu.getAttribute("aria-modal")).toBeNull();
      expect(appRoot.contains(shareMenu)).toBe(true);
      expect(modalRoot.contains(shareMenu)).toBe(false);
      expect(appRoot.hasAttribute("inert")).toBe(false);
      expect(shareMenu.contains(document.activeElement)).toBe(true);

      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByTestId("places-share-menu")).toBeNull();
      expect(shareBtn.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(shareBtn);
    });
  });
});
