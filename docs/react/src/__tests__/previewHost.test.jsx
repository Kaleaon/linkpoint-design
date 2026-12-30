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
});
