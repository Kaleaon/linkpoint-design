import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PreviewHost from "../preview/PreviewHost.jsx";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("Hosted PreviewHost & Production Boundary", () => {
  it("preserves the production boundary: App.jsx and DeviceFrame.jsx never import preview chrome", () => {
    const appSrc = fs.readFileSync(
      path.resolve(__dirname, "../App.jsx"),
      "utf8"
    );
    const frameSrc = fs.readFileSync(
      path.resolve(__dirname, "../components/DeviceFrame.jsx"),
      "utf8"
    );

    expect(appSrc).not.toContain("PreviewHost");
    expect(appSrc).not.toContain("preview/");
    expect(frameSrc).not.toContain("PreviewHost");
    expect(frameSrc).not.toContain("preview/");
  });

  it("renders form-factor switcher, layout picker, color picker, system dialogs, and overlay archetypes", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1440,
    });
    render(<PreviewHost />);

    expect(
      screen.getByRole("complementary", {
        name: "Design System Preview Controls",
      })
    ).toBeInTheDocument();

    // Form-factor switcher
    fireEvent.click(screen.getByRole("button", { name: "iPhone 15 Pro" }));

    // Layout pack picker (Sweep Console = lcars)
    fireEvent.click(screen.getByRole("button", { name: "Sweep Console" }));

    // Color pack picker (LCARS Amber)
    fireEvent.click(screen.getByRole("button", { name: "LCARS Amber" }));

    // System Dialog trigger (.tag with Permissions)
    const permBtn = screen.getByRole("button", { name: "Permissions" });
    expect(permBtn).toHaveClass("tag");
    fireEvent.click(permBtn);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    // Overlay archetype launcher
    fireEvent.click(screen.getByRole("button", { name: "World HUD Drawer" }));
    expect(screen.getByText(/WORLD HUD/i)).toBeInTheDocument();
  });

  it("exposes a valid heading outline (h1 in header and six h2 inspector headings)", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1440,
    });
    render(<PreviewHost />);

    const header = screen.getByRole("banner", {
      name: "Linkpoint Design Reference Header",
    });
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(header).toContainElement(h1s[0]);
    expect(h1s[0]).toHaveTextContent("Linkpoint Design Reference");

    const aside = screen.getByRole("complementary", {
      name: "Design System Preview Controls",
    });
    const h2s = Array.from(aside.querySelectorAll("h2.pnlh"));
    expect(h2s).toHaveLength(6);
    expect(h2s.map((h) => h.textContent)).toEqual([
      "Form Factor",
      expect.stringMatching(/^Layout Pack \(\d+\)$/),
      expect.stringMatching(/^Colour Pack \(\d+\)$/),
      expect.stringMatching(/^System Dialogs \(\d+\)$/),
      "Overlay Archetypes (4 · 22 Overlays)",
      expect.stringMatching(/^Canonical Screens \(\d+\)$/),
    ]);
  });

  it("exposes aria-pressed on all 126 inspector selector buttons and updates pressed state on click", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1440,
    });
    render(<PreviewHost />);

    const aside = screen.getByRole("complementary", {
      name: "Design System Preview Controls",
    });
    const inspectorButtons = Array.from(
      aside.querySelectorAll('button[type="button"]')
    );
    expect(inspectorButtons).toHaveLength(126);

    for (const btn of inspectorButtons) {
      expect(["true", "false"]).toContain(btn.getAttribute("aria-pressed"));
    }

    const iphoneBtn = screen.getByRole("button", { name: "iPhone 15 Pro" });
    expect(iphoneBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(iphoneBtn);
    expect(iphoneBtn).toHaveAttribute("aria-pressed", "true");

    const sweepBtn = screen.getByRole("button", { name: "Sweep Console" });
    fireEvent.click(sweepBtn);
    expect(sweepBtn).toHaveAttribute("aria-pressed", "true");

    const worldHudBtn = screen.getByRole("button", {
      name: "World HUD Drawer",
    });
    expect(worldHudBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(worldHudBtn);
    expect(worldHudBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("styles both header release links as inline-flex controls with >= 24x24px minimum target size", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1440,
    });
    render(<PreviewHost />);

    const releaseLink = screen.getByRole("link", {
      name: "v2.0.0.11 (Android)",
    });
    const allReleasesLink = screen.getByRole("link", { name: "All releases" });

    for (const link of [releaseLink, allReleasesLink]) {
      expect(link.style.display).toBe("inline-flex");
      expect(link.style.alignItems).toBe("center");
      expect(link.style.minHeight).toBe("24px");
      expect(link.style.minWidth).toBe("24px");
    }
  });

  it("renders a single SkipLink as the first focusable element before header controls and focuses #main-content", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1440,
    });
    const { container } = render(<PreviewHost />);

    const skipLinks = screen.getAllByRole("link", {
      name: "Skip to main content",
    });
    expect(skipLinks).toHaveLength(1);

    const firstFocusable = container.querySelector(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    expect(firstFocusable).toBe(skipLinks[0]);

    const main = document.getElementById("main-content");
    expect(main).not.toBeNull();
    fireEvent.click(skipLinks[0]);
    expect(document.activeElement).toBe(main);
  });

  it("keeps a single #app-root ID and marks it aria-hidden and inert when opening a modal", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1440,
    });
    render(
      <>
        <div id="app-root">
          <div id="root" data-preview-host="true">
            <PreviewHost />
          </div>
        </div>
        <div id="modal-root" />
      </>
    );

    const appRoots = document.querySelectorAll("#app-root");
    expect(appRoots).toHaveLength(1);
    const appRoot = appRoots[0];
    expect(appRoot).not.toHaveAttribute("aria-hidden");
    expect(appRoot).not.toHaveAttribute("inert");

    fireEvent.click(screen.getByRole("button", { name: "Permissions" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(appRoot).toHaveAttribute("aria-hidden", "true");
    expect(appRoot).toHaveAttribute("inert");
  });
});
