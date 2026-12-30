import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { KthemeProvider } from "@ktheme/react";
import Login, { PRE_LOGIN_HEADER_CONTRACT } from "../screens/Login.jsx";

const __dirname = dirname(fileURLToPath(import.meta.url));
const guidelinesPath = resolve(
  __dirname,
  "../../../DESIGN_SYSTEM_GUIDELINES.md"
);

function renderLogin() {
  return render(
    <AppProvider>
      <KthemeProvider themeId="navy-gold">
        <ThemeProvider>
          <Login />
        </ThemeProvider>
      </KthemeProvider>
    </AppProvider>
  );
}

describe("Pre-login header audio control contract", () => {
  it("exports the single-audio-control pre-login header contract from Login.jsx", () => {
    expect(PRE_LOGIN_HEADER_CONTRACT).toEqual({
      maxAudioControls: 1,
      allowedAudioControl: "master-mute",
      allowSeparateSoundButton: false,
      fullAudioSettingsRoute: "Settings",
    });
  });

  it("renders no duplicate Sound button and at most one audio control on Login", () => {
    const { container } = renderLogin();
    const interactiveControls = Array.from(
      container.querySelectorAll("button, [role='button']")
    );

    const soundButtons = interactiveControls.filter((el) => {
      const text = (el.textContent || "").trim();
      const label = (el.getAttribute("aria-label") || "").trim();
      const title = (el.getAttribute("title") || "").trim();
      return (
        /^sound$/i.test(text) ||
        /\bopen sound\b/i.test(label) ||
        /^sound$/i.test(title)
      );
    });
    expect(soundButtons).toHaveLength(0);

    const audioControls = interactiveControls.filter((el) => {
      const text = `${el.textContent || ""} ${
        el.getAttribute("aria-label") || ""
      } ${el.getAttribute("title") || ""}`;
      return /\b(mute|audio|sound|volume)\b/i.test(text);
    });
    expect(audioControls.length).toBeLessThanOrEqual(
      PRE_LOGIN_HEADER_CONTRACT.maxAudioControls
    );
  });

  it("documents the pre-login header audio control contract in DESIGN_SYSTEM_GUIDELINES.md", () => {
    const guidelines = readFileSync(guidelinesPath, "utf8");
    expect(guidelines).toMatch(/Pre-Login Header Audio Control Contract/i);
    expect(guidelines).toMatch(/at most one.*audio control/i);
    expect(guidelines).toMatch(/master mute/i);
    expect(guidelines).toMatch(/must not.*render a separate `Sound` button/i);
    expect(guidelines).toMatch(/routed through `Settings`/i);
  });
});
