import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import React, { useRef } from "react";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import Profile from "../Profile.jsx";

function ProfileIntegrationHarness({
  residentName = "Nyx Vaher",
  offlineMode = false,
}) {
  const { state, actions } = useApp();
  const didInit = useRef(false);
  React.useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    actions.setScreen("Profile");
    if (residentName) actions.setChip(residentName);
    if (offlineMode) actions.setLoginMode("offline");
  }, [actions, offlineMode, residentName]);

  return (
    <div>
      <div data-testid="screen">{state.screen}</div>
      <div data-testid="chat-tab">{state.tabs.Chat}</div>
      <div data-testid="chip">{state.chip}</div>
      <div data-testid="toast">{state.toast}</div>
      <Profile />
    </div>
  );
}

function renderProfile(props = {}) {
  return render(
    <AppProvider>
      <ThemeProvider>
        <ProfileIntegrationHarness {...props} />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("Profile screen interactive action handlers", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("navigates to IM thread in Chat when clicking IM on an online resident", () => {
    renderProfile({ residentName: "Nyx Vaher" });

    expect(
      screen.getByText(/nyx\.vaher · online · Da Boom/)
    ).toBeInTheDocument();

    const imBtn = screen.getByRole("button", { name: "Send IM" });
    expect(imBtn).toHaveClass("k-interactive");

    fireEvent.click(imBtn);

    expect(screen.getByTestId("screen").textContent).toBe("Chat");
    expect(screen.getByTestId("chat-tab").textContent).toBe("IM");
    expect(screen.getByTestId("chip").textContent).toBe("Nyx Vaher");
  });

  it("dispatches teleport offer toast when clicking OFFER TP on an online resident", () => {
    renderProfile({ residentName: "Kit Sandalwood" });

    const tpBtn = screen.getByRole("button", { name: "Offer Teleport" });
    expect(tpBtn).toHaveClass("k-interactive");
    expect(tpBtn).not.toHaveAttribute("aria-disabled", "true");

    fireEvent.click(tpBtn);

    expect(screen.getByTestId("toast").textContent).toBe(
      "Kit Sandalwood — TELEPORT OFFER SENT"
    );
    expect(screen.getByTestId("screen").textContent).toBe("Profile");
  });

  it("supports keyboard activation via Enter and Space on IM and OFFER TP buttons", () => {
    renderProfile({ residentName: "Nyx Vaher" });

    const tpBtn = screen.getByRole("button", { name: "Offer Teleport" });
    fireEvent.keyDown(tpBtn, { key: " " });
    expect(screen.getByTestId("toast").textContent).toBe(
      "Nyx Vaher — TELEPORT OFFER SENT"
    );

    const imBtn = screen.getByRole("button", { name: "Send IM" });
    fireEvent.keyDown(imBtn, { key: "Enter" });
    expect(screen.getByTestId("screen").textContent).toBe("Chat");
    expect(screen.getByTestId("chat-tab").textContent).toBe("IM");
  });

  it("renders Add Friend, Mute, and Share Profile options in the overflow menu", () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    renderProfile({ residentName: "Nyx Vaher" });

    const moreBtn = screen.getByRole("button", { name: "More options" });
    expect(moreBtn).toHaveClass("k-interactive");
    expect(moreBtn).toHaveAttribute("aria-haspopup", "menu");
    expect(moreBtn).toHaveAttribute("aria-expanded", "false");

    // Add Friend
    fireEvent.click(moreBtn);
    expect(moreBtn).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("menuitem", { name: "Add Friend" }));
    expect(screen.getByTestId("toast").textContent).toBe(
      "Friend request sent to Nyx Vaher"
    );
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    // Verify Add Friend toggles to Friend Request Sent
    fireEvent.click(moreBtn);
    expect(
      screen.getByRole("menuitem", { name: "Friend Request Sent" })
    ).toBeInTheDocument();

    // Share Profile
    fireEvent.click(screen.getByRole("menuitem", { name: "Share Profile" }));
    expect(writeText).toHaveBeenCalledWith(
      "secondlife:///app/agent/nyx.vaher/about"
    );
    expect(screen.getByTestId("toast").textContent).toBe(
      "Shared profile: Nyx Vaher"
    );

    // Mute & Unmute Resident
    fireEvent.click(moreBtn);
    fireEvent.click(screen.getByRole("menuitem", { name: "Mute Resident" }));
    expect(screen.getByTestId("toast").textContent).toBe(
      "Muted resident: Nyx Vaher"
    );

    fireEvent.click(moreBtn);
    fireEvent.click(screen.getByRole("menuitem", { name: "Unmute Resident" }));
    expect(screen.getByTestId("toast").textContent).toBe(
      "Unmuted resident: Nyx Vaher"
    );
  });

  it("handles offline resident status when attempting OFFER TP and IM", () => {
    renderProfile({ residentName: "Sable Ashgrove" });

    expect(screen.getByText(/sable\.ashgrove · offline/)).toBeInTheDocument();

    // OFFER TP should notify that resident is offline and not claim offer sent
    const tpBtn = screen.getByRole("button", { name: "Offer Teleport" });
    expect(tpBtn).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(tpBtn);
    expect(screen.getByTestId("toast").textContent).toBe(
      "Sable Ashgrove is offline — cannot send teleport offer"
    );

    // IM should open IM thread and notify that the IM will be queued
    const imBtn = screen.getByRole("button", { name: "Send IM" });
    fireEvent.click(imBtn);
    expect(screen.getByTestId("screen").textContent).toBe("Chat");
    expect(screen.getByTestId("chat-tab").textContent).toBe("IM");
    expect(screen.getByTestId("chip").textContent).toBe("Sable Ashgrove");
    expect(screen.getByTestId("toast").textContent).toBe(
      "Sable Ashgrove is offline — IM will be queued"
    );
  });

  it("blocks IM and OFFER TP with offline notices when viewer is in offline mode", () => {
    renderProfile({ residentName: "Nyx Vaher", offlineMode: true });

    expect(
      screen.getByText(/nyx\.vaher · offline · Local Grid/)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Offer Teleport" }));
    expect(screen.getByTestId("toast").textContent).toBe(
      "Cannot offer teleport while offline"
    );

    fireEvent.click(screen.getByRole("button", { name: "Send IM" }));
    expect(screen.getByTestId("toast").textContent).toBe(
      "Cannot send IM while offline"
    );
    expect(screen.getByTestId("screen").textContent).toBe("Profile");
  });
});
