import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { useEffect } from "react";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";
import { WORLD_HUD_DRAWERS } from "../WorldHudDrawerShell.jsx";
import CreativeStudioSheet, {
  CREATIVE_STUDIOS,
} from "../CreativeStudioSheet.jsx";
import {
  getBuildStudioContract,
  getBuildStudioTabContract,
} from "../../theme/declutterContracts.js";
import CommerceConfirmationModal, {
  COMMERCE_MODALS,
} from "../CommerceConfirmationModal.jsx";
import ContentReaderSheet, {
  CONTENT_READER_SHEETS,
} from "../ContentReaderSheet.jsx";
import TopOverlayStack, {
  RegionRestartCountdownBadge,
  TOP_OVERLAY_SPEC,
} from "../TopOverlayStack.jsx";

function ThemeHarness({ layout = "terminal", palette = "ink", children }) {
  return (
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>
          <Configurator layout={layout} palette={palette} />
          {children}
        </ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

function Configurator({ layout, palette }) {
  const { actions } = useApp();
  useEffect(() => {
    actions.setLayout(layout);
    actions.setPalette(palette);
  }, [layout, palette]);
  return null;
}

describe("Overlay Archetype Reference Views", () => {
  it("renders all 5 World HUD drawers through WorldHudDrawerShell in inline and non-modal portal modes", () => {
    const drawerEntries = Object.entries(WORLD_HUD_DRAWERS);
    expect(drawerEntries).toHaveLength(5);

    for (const [drawerId, DrawerComponent] of drawerEntries) {
      const onClose = vi.fn();
      const { container, unmount } = render(
        <ThemeHarness layout="terminal" palette="ink">
          <DrawerComponent inline={true} onClose={onClose} />
        </ThemeHarness>
      );

      const shell = screen.getByTestId(`hud-drawer-${drawerId}`);
      expect(shell).toBeInTheDocument();
      expect(container.contains(shell)).toBe(true);
      expect(shell).toHaveStyle({ zIndex: "100" });

      fireEvent.click(screen.getByTestId(`hud-drawer-close-${drawerId}`));
      expect(onClose).toHaveBeenCalledTimes(1);
      unmount();
    }

    // Default portal mode renders non-modal in #modal-root at V.z.overlay (100) and closes on Escape
    const onPortalClose = vi.fn();
    const { unmount } = render(
      <div id="app-root">
        <ThemeHarness layout="terminal" palette="ink">
          <WORLD_HUD_DRAWERS.Phototools onClose={onPortalClose} />
        </ThemeHarness>
      </div>
    );

    const modalRoot = document.getElementById("modal-root");
    const portalLayer = screen.getByTestId("hud-drawer-portal-Phototools");
    expect(modalRoot).toContainElement(portalLayer);
    expect(portalLayer).toHaveStyle({ zIndex: "100", pointerEvents: "none" });
    expect(document.getElementById("app-root")).not.toHaveAttribute("inert");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onPortalClose).toHaveBeenCalledTimes(1);
    unmount();
  });

  it("renders CreativeStudioSheet across all 6 mapped Android studios with mode tabs and save", () => {
    const onSave = vi.fn();
    render(
      <ThemeHarness layout="metro" palette="metro_cyan">
        <CreativeStudioSheet
          inline={true}
          formFactor="tablet"
          onSave={onSave}
        />
      </ThemeHarness>
    );

    expect(CREATIVE_STUDIOS).toHaveLength(6);
    expect(screen.getByText(/BuildStudioSheet\.kt/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "LSL Editor" }));
    expect(screen.getByText(/LslScriptEditorDialog\.kt/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "APPLY CHANGES" }));
    expect(onSave).toHaveBeenCalledWith("lsl-script-editor");
  });

  it("models all 8 Build Studio tabs and collapsible accordions per declutter-contracts.v1.json", () => {
    const contract = getBuildStudioContract();
    expect(contract.maxDefaultExpandedSectionsPerTab).toBe(1);
    expect(contract.showActiveBadgeWhenCollapsed).toBe(true);
    expect(contract.preserveExpandedStateAcrossTabSwitches).toBe(true);
    expect(contract.resetExpandedStateOnSheetClose).toBe(true);

    const expectedTabs = [
      "Create",
      "Object",
      "Permissions",
      "Shape",
      "Texture",
      "Contents",
      "Features",
      "Align",
    ];
    expect(contract.tabs.map((tab) => tab.label)).toEqual(expectedTabs);
    for (const tab of contract.tabs) {
      const defaultExpandedCount = tab.sections.filter(
        (section) => section.defaultExpanded
      ).length;
      expect(defaultExpandedCount).toBeLessThanOrEqual(1);
    }

    const buildStudio = CREATIVE_STUDIOS.find(
      (s) => s.id === "build-studio-sheet"
    );
    expect(buildStudio.tabs).toEqual(expectedTabs);

    const onClose = vi.fn();
    render(
      <ThemeHarness layout="terminal" palette="ink">
        <CreativeStudioSheet
          inline={true}
          formFactor="phone"
          onClose={onClose}
        />
      </ThemeHarness>
    );

    for (const tabLabel of expectedTabs) {
      expect(
        screen.getByRole("button", { name: tabLabel })
      ).toBeInTheDocument();
    }

    // Switch to Shape tab: Core Shape expanded, secondary groups collapsed with active badges
    fireEvent.click(screen.getByRole("button", { name: "Shape" }));
    expect(
      screen.getByTestId("build-studio-accordion-toggle-shape_core")
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByTestId("build-studio-accordion-body-shape_core")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("build-studio-accordion-toggle-shape_path_cut")
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByTestId("build-studio-accordion-badge-shape_path_cut")
    ).toHaveTextContent("1 active");

    // Expand Path Cut and verify state persists across tab switch to Features and back
    fireEvent.click(
      screen.getByTestId("build-studio-accordion-toggle-shape_path_cut")
    );
    expect(
      screen.getByTestId("build-studio-accordion-toggle-shape_path_cut")
    ).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByTestId("build-studio-accordion-body-shape_path_cut")
    ).toBeInTheDocument();

    // Switch to Features tab: all 7 feature sections collapsed by default, active features badged
    fireEvent.click(screen.getByRole("button", { name: "Features" }));
    const featuresContract = getBuildStudioTabContract("features");
    expect(featuresContract.sections).toHaveLength(7);
    for (const section of featuresContract.sections) {
      expect(
        screen.getByTestId(`build-studio-accordion-toggle-${section.id}`)
      ).toHaveAttribute("aria-expanded", "false");
    }
    expect(
      screen.getByTestId("build-studio-accordion-badge-features_point_light")
    ).toHaveTextContent("1 active");

    // Switch back to Shape: Path Cut remains expanded within the same session
    fireEvent.click(screen.getByRole("button", { name: "Shape" }));
    expect(
      screen.getByTestId("build-studio-accordion-toggle-shape_path_cut")
    ).toHaveAttribute("aria-expanded", "true");

    // Closing resets expanded state back to contract defaults
    fireEvent.click(
      screen.getByRole("button", { name: "Close Creative Studio Sheet" })
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(
      screen.getByTestId("build-studio-accordion-toggle-shape_path_cut")
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("renders CommerceConfirmationModal across all 4 mapped Android commerce modals", () => {
    const onConfirm = vi.fn();
    render(
      <ThemeHarness layout="lcars" palette="lcars">
        <CommerceConfirmationModal
          inline={true}
          formFactor="desktop"
          onConfirm={onConfirm}
        />
      </ThemeHarness>
    );

    expect(COMMERCE_MODALS).toHaveLength(4);
    expect(screen.getByText(/BuyLandModal\.kt/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Pay L$" }));
    expect(screen.getByText(/LindenPaymentModal\.kt/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /PAY L\$ 250/i }));
    expect(onConfirm).toHaveBeenCalledWith("linden-payment-modal");
  });

  it("renders ContentReaderSheet across all 7 mapped Android content sheets with text scaling", () => {
    const onAction = vi.fn();
    render(
      <ThemeHarness layout="aero" palette="frutiger_aero">
        <ContentReaderSheet
          inline={true}
          formFactor="tablet"
          onAction={onAction}
        />
      </ThemeHarness>
    );

    expect(CONTENT_READER_SHEETS).toHaveLength(7);
    expect(screen.getByText(/NotecardViewerSheet\.kt/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Landmark" }));
    expect(screen.getByText(/LandmarkDetailSheet\.kt/i)).toBeInTheDocument();

    const textScaleBtn = screen.getByRole("button", { name: "Aa NORMAL" });
    fireEvent.click(textScaleBtn);
    expect(
      screen.getByRole("button", { name: "Aa LARGE" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "TELEPORT HERE" }));
    expect(onAction).toHaveBeenCalledWith("landmark-detail-sheet");
  });

  it("supports Notecard Read/Edit mode, draft status, Save/Discard, and interactive Embedded Items shelf", () => {
    const onAction = vi.fn();
    render(
      <ThemeHarness layout="terminal" palette="ink">
        <ContentReaderSheet
          inline={true}
          formFactor="desktop"
          initialSheetId="notecard-viewer-sheet"
          onAction={onAction}
        />
      </ThemeHarness>
    );

    expect(screen.getByTestId("notecard-draft-status")).toHaveTextContent(
      "Read-only"
    );
    expect(
      screen.getByRole("region", { name: "Embedded items" })
    ).toBeInTheDocument();
    expect(screen.getByText("Embedded Items (3)")).toBeInTheDocument();

    // Opening an embedded item in read mode reports status
    fireEvent.click(
      screen.getByRole("button", { name: /Bay City Pier Landmark/i })
    );
    expect(
      screen.getByText(/Opened embedded landmark: Bay City Pier Landmark/i)
    ).toBeInTheDocument();

    // Switch to Edit mode and modify body
    fireEvent.click(screen.getByRole("button", { name: "EDIT" }));
    expect(screen.getByTestId("notecard-draft-status")).toHaveTextContent(
      "Editing draft"
    );

    const textarea = screen.getByRole("textbox", {
      name: "Notecard body editor",
    });
    const originalBody = textarea.value;
    fireEvent.change(textarea, {
      target: { value: "Updated orientation notecard instructions." },
    });
    expect(screen.getByTestId("notecard-draft-status")).toHaveTextContent(
      "Unsaved changes"
    );

    // Discard reverts draft and exits Edit mode
    fireEvent.click(screen.getByRole("button", { name: "DISCARD" }));
    expect(screen.getByTestId("notecard-draft-status")).toHaveTextContent(
      "Read-only"
    );
    expect(
      screen.getByText(/Welcome to Bay City Builders/i)
    ).toBeInTheDocument();

    // Re-enter Edit mode, edit body, attach and remove embedded items, then Save
    fireEvent.click(screen.getByRole("button", { name: "EDIT" }));
    const editBox = screen.getByRole("textbox", {
      name: "Notecard body editor",
    });
    expect(editBox).toHaveValue(originalBody);
    fireEvent.change(editBox, {
      target: { value: "Saved gallery rules v2." },
    });

    fireEvent.click(screen.getByRole("button", { name: "ATTACH ITEM" }));
    expect(screen.getByText("Embedded Items (4)")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Remove Bay City Pier Landmark" })
    );
    expect(screen.getByText("Embedded Items (3)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "SAVE" }));
    expect(onAction).toHaveBeenCalledWith("notecard-save");
    expect(screen.getByTestId("notecard-draft-status")).toHaveTextContent(
      "Read-only"
    );
    expect(screen.getByText("Saved gallery rules v2.")).toBeInTheDocument();
  });

  it("renders TopOverlayStack with sticky restart banner, unified capsule badge, and collapsed-first quick reply", () => {
    const onTeleportHome = vi.fn();
    const onStay = vi.fn();
    const onOpenConversation = vi.fn();
    let shouldSendSucceed = false;
    const onSendQuickReply = vi.fn(() => shouldSendSucceed);

    render(
      <ThemeHarness layout="terminal" palette="ink">
        <TopOverlayStack
          inline={true}
          onTeleportHome={onTeleportHome}
          onStay={onStay}
          onOpenConversation={onOpenConversation}
          onSendQuickReply={onSendQuickReply}
        />
      </ThemeHarness>
    );

    expect(TOP_OVERLAY_SPEC.maxWidthPx).toBe(460);
    expect(TOP_OVERLAY_SPEC.horizontalInsetPx).toBe(16);

    const banner = screen.getByTestId("sticky-restart-banner");
    const toastStack = screen.getByTestId("unified-toast-stack");
    expect(banner).toBeInTheDocument();
    expect(toastStack).toBeInTheDocument();
    expect(
      banner.compareDocumentPosition(toastStack) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    const badge = screen.getByTestId("region-restart-countdown-badge");
    expect(badge).toHaveTextContent("04:32");
    expect(badge).not.toHaveAttribute("aria-live", "assertive");

    // Quick-reply card starts collapsed with tap-body-to-open
    expect(
      screen.queryByTestId("top-overlay-reply-row-toast-dm-1")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("top-overlay-toast-toast-dm-1")).toHaveAttribute(
      "data-auto-dismiss-paused",
      "false"
    );

    // Expanding quick reply pauses auto-dismiss
    fireEvent.click(screen.getByTestId("top-overlay-reply-toggle-toast-dm-1"));
    expect(
      screen.getByTestId("top-overlay-reply-row-toast-dm-1")
    ).toBeInTheDocument();
    expect(screen.getByTestId("top-overlay-toast-toast-dm-1")).toHaveAttribute(
      "data-auto-dismiss-paused",
      "true"
    );

    // Failed send preserves draft and surfaces polite error
    const input = screen.getByRole("textbox", {
      name: /Reply to Ada Resident/i,
    });
    fireEvent.change(input, { target: { value: "On my way" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSendQuickReply).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue("On my way");
    expect(screen.getByText(/Could not send reply/i)).toBeInTheDocument();

    // Retry succeeds and dismisses toast
    shouldSendSucceed = true;
    fireEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(
      screen.queryByTestId("top-overlay-toast-toast-dm-1")
    ).not.toBeInTheDocument();

    // Tap body of group toast opens conversation
    fireEvent.click(screen.getByTestId("top-overlay-open-toast-group-1"));
    expect(onOpenConversation).toHaveBeenCalledTimes(1);

    // Sticky restart banner actions work
    fireEvent.click(screen.getByRole("button", { name: "Teleport Home" }));
    expect(onTeleportHome).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Stay" }));
    expect(onStay).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByTestId("sticky-restart-banner")
    ).not.toBeInTheDocument();
  });

  it("renders standalone RegionRestartCountdownBadge with tabular numerals and fallback", () => {
    render(
      <ThemeHarness layout="terminal" palette="ink">
        <RegionRestartCountdownBadge remainingSeconds={65} />
      </ThemeHarness>
    );
    const badge = screen.getByTestId("region-restart-countdown-badge");
    expect(badge).toHaveTextContent("01:05");
    expect(badge).toHaveStyle({ fontVariantNumeric: "tabular-nums" });
  });
});
