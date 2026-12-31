import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import PreviewHost from "../preview/PreviewHost.jsx";

describe("WearableStatePreview in PreviewHost", () => {
  it("toggles connected/offline gating, freshness/empty cues, mixed-script BiDi names, and palettes", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1440,
    });
    render(<PreviewHost />);

    // Open Wearable States preview from PreviewHost header
    fireEvent.click(screen.getByRole("button", { name: "Wearable States" }));
    const preview = screen.getByTestId("wearable-state-preview");
    expect(preview).toBeInTheDocument();

    // Default connected + fresh state
    expect(
      screen.queryByTestId("wear-disconnected-banner")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("wear-freshness-overview")).toHaveTextContent(
      "Updated just now"
    );
    expect(screen.getByTestId("wear-freshness-tile")).toHaveTextContent(
      "Updated just now"
    );

    // Switch to Offline -> disconnected banner appears and mutating button is disabled
    fireEvent.click(screen.getByRole("button", { name: "Offline" }));
    expect(screen.getByTestId("wear-disconnected-banner")).toHaveTextContent(
      /Phone disconnected/i
    );
    expect(screen.getByRole("button", { name: "Voice Live" })).toBeDisabled();

    // Switch to Offers sub-screen -> Accept uses confirm role and is disabled while offline
    fireEvent.click(screen.getByRole("button", { name: "Offers" }));
    const acceptBtn = screen.getByRole("button", { name: "Accept" });
    expect(acceptBtn).toHaveAttribute("data-semantic-role", "confirm");
    expect(acceptBtn).toBeDisabled();

    // Switch back to Connected -> Accept becomes enabled
    fireEvent.click(screen.getByRole("button", { name: "Connected" }));
    expect(screen.getByRole("button", { name: "Accept" })).toBeEnabled();

    // Switch to Outfits -> Active Outfit uses active role (not voiceLive)
    fireEvent.click(within(preview).getByRole("button", { name: "Outfits" }));
    expect(
      within(preview).getByRole("button", { name: "Active Outfit" })
    ).toHaveAttribute("data-semantic-role", "active");

    // Toggle Stale and Empty freshness states
    fireEvent.click(within(preview).getByRole("button", { name: "Overview" }));
    fireEvent.click(screen.getByRole("button", { name: "Stale (12m)" }));
    expect(screen.getByTestId("wear-freshness-overview")).toHaveTextContent(
      "Stale · Updated 12m ago"
    );
    expect(screen.getByTestId("wear-freshness-tile")).toHaveTextContent(
      "Stale · Updated 12m ago"
    );

    fireEvent.click(screen.getByRole("button", { name: "Empty" }));
    expect(screen.getByText("No world snapshot yet")).toBeInTheDocument();
    expect(screen.getByText("Sync pending")).toBeInTheDocument();

    // Toggle Mixed RTL/LTR BiDi mode -> isolated mixed-script names appear
    fireEvent.click(screen.getByRole("button", { name: "Mixed RTL/LTR" }));
    const peerBdi = preview.querySelector('bdi[data-bidi-slot="peerName"]');
    expect(peerBdi).toBeInTheDocument();
    expect(peerBdi).toHaveTextContent("سارة (Sarah)");

    // Switch palette in the PreviewHost inspector sidebar
    const sidebar = screen.getByRole("complementary", {
      name: "Design System Preview Controls",
    });
    fireEvent.click(
      within(sidebar).getByRole("button", { name: "LCARS Amber" })
    );
    expect(preview).toHaveTextContent("LCARS Amber");
  });
});
