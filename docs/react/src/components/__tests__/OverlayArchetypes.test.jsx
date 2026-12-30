import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { useEffect } from "react";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import { FocusStackProvider } from "../../context/FocusStackContext.jsx";
import WorldHudDrawer, { WORLD_HUD_DRAWERS } from "../WorldHudDrawer.jsx";
import CreativeStudioSheet, {
  CREATIVE_STUDIOS,
} from "../CreativeStudioSheet.jsx";
import CommerceConfirmationModal, {
  COMMERCE_MODALS,
} from "../CommerceConfirmationModal.jsx";
import ContentReaderSheet, {
  CONTENT_READER_SHEETS,
} from "../ContentReaderSheet.jsx";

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
  it("renders WorldHudDrawer across all 5 mapped Android drawers with interactive controls", () => {
    const onClose = vi.fn();
    render(
      <ThemeHarness layout="terminal" palette="ink">
        <WorldHudDrawer inline={true} formFactor="phone" onClose={onClose} />
      </ThemeHarness>
    );

    expect(WORLD_HUD_DRAWERS).toHaveLength(5);
    expect(screen.getByText(/PhototoolsDrawer\.kt/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Poser" }));
    expect(screen.getByText(/PoserDrawer\.kt/i)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Close World HUD Drawer" })
    );
    expect(onClose).toHaveBeenCalledTimes(1);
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
});
