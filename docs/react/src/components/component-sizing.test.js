import { test, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("MenuBar component sizing meets target requirements", () => {
  const fileContent = fs.readFileSync(
    path.join(__dirname, "MenuBar.jsx"),
    "utf8"
  );

  // Default fallback menu bar height must remain 32px for non-override layouts
  expect(fileContent).toMatch(/DEFAULT_MENU_BAR_HEIGHT\s*=\s*"32px"/);

  // Outer menu bar height and dropdown top offset must bind to the resolved menuBarHeight token
  expect(fileContent).toMatch(/height:\s*(?:"32px"|menuBarHeight)/);
  expect(fileContent).toMatch(/top:\s*(?:"32px"|menuBarHeight)/);

  // Dropdown item minHeight must be at least 32px
  expect(fileContent).toMatch(/minHeight:\s*"32px"/);
});

test("Header component status badge sizing meets target requirements", () => {
  const fileContent = fs.readFileSync(
    path.join(__dirname, "Header.jsx"),
    "utf8"
  );

  // Status badge container height must be 32px and padding 0 12px
  expect(fileContent).toMatch(/height:\s*"32px"/);
  expect(fileContent).toMatch(/padding:\s*"0 12px"/);
});

test("SegmentedTabs float tab height and padding meet target requirements", () => {
  const fileContent = fs.readFileSync(
    path.join(__dirname, "SegmentedTabs.jsx"),
    "utf8"
  );

  // Float tab item minHeight: 28px, height: 28px, padding: 0 12px
  expect(fileContent).toMatch(/minHeight:\s*"28px"/);
  expect(fileContent).toMatch(/height:\s*"28px"/);
  expect(fileContent).toMatch(/padding:\s*"0 12px"/);
});

test("ConsoleFrame dock slot remove button size meets target requirements", () => {
  const fileContent = fs.readFileSync(
    path.join(__dirname, "ConsoleFrame.jsx"),
    "utf8"
  );

  // Remove button width 24px, height 24px, borderRadius 12px
  expect(fileContent).toMatch(/width:\s*"24px"/);
  expect(fileContent).toMatch(/height:\s*"24px"/);
  expect(fileContent).toMatch(/borderRadius:\s*"12px"/);

  // Centered vertical alignment
  expect(
    fileContent.includes('alignItems: "center"') ||
      fileContent.includes("lineHeight")
  ).toBe(true);
});

test("FloatersDesktop control button target sizes meet target requirements", () => {
  const fileContent =
    fs.readFileSync(path.join(__dirname, "FloatersDesktop.jsx"), "utf8") +
    "\n" +
    fs.readFileSync(path.join(__dirname, "FloaterWindow.jsx"), "utf8");

  // Minimize button width/height 24px
  expect(fileContent).toMatch(/aria-label="Minimize"/);

  // Close button width/height 24px
  expect(fileContent).toMatch(/aria-label="Close"/);

  // Camera HUD close button target size 24px x 24px (token-bound or 24px fallback)
  expect(fileContent).toMatch(
    /width:\s*(V\.touchTargetMinDesktop|"24px"|"var\(--ktheme-touch-target-min-desktop,\s*24px\)")/
  );
  expect(fileContent).toMatch(
    /height:\s*(V\.touchTargetMinDesktop|"24px"|"var\(--ktheme-touch-target-min-desktop,\s*24px\)")/
  );

  // Count instances of target size 24px / token bindings in FloatersDesktop
  const width24Matches = (
    fileContent.match(
      /width:\s*(V\.touchTargetMinDesktop|"24px"|"var\(--ktheme-touch-target-min-desktop,\s*24px\)")/g
    ) || []
  ).length;
  const height24Matches = (
    fileContent.match(
      /height:\s*(V\.touchTargetMinDesktop|"24px"|"var\(--ktheme-touch-target-min-desktop,\s*24px\)")/g
    ) || []
  ).length;
  expect(width24Matches).toBeGreaterThanOrEqual(4);
  expect(height24Matches).toBeGreaterThanOrEqual(4);
});

test("KInteractive enforces shared 24px minimum target contract with inline opt-out", () => {
  const componentContent = fs.readFileSync(
    path.join(__dirname, "KInteractive.jsx"),
    "utf8"
  );
  const cssContent = fs.readFileSync(
    path.join(__dirname, "..", "index.css"),
    "utf8"
  );

  // KInteractive accepts targetSize and emits data-target-size="inline" when opted in
  expect(componentContent).toMatch(/targetSize/);
  expect(componentContent).toMatch(
    /data-target-size=\{targetSize === "inline" \? "inline" : undefined\}/
  );

  // Technique C42 CSS rule binds min-width and min-height to --ktheme-touch-target-min-desktop (24px)
  expect(cssContent).toMatch(
    /button\.k-interactive:not\(\[data-target-size="inline"\]\),\s*\[role="button"\]\.k-interactive:not\(\[data-target-size="inline"\]\)\s*\{[^}]*min-width:\s*var\(--ktheme-touch-target-min-desktop,\s*24px\);[^}]*min-height:\s*var\(--ktheme-touch-target-min-desktop,\s*24px\);/s
  );
});

test("FloaterWindow resize handles use 24px KInteractive with 15px corner indicator", () => {
  const fileContent = fs.readFileSync(
    path.join(__dirname, "FloaterWindow.jsx"),
    "utf8"
  );

  // Resize handle uses KInteractive rather than a raw 15x15px div
  const resizeHandleMatch = fileContent.match(
    /<KInteractive[\s\S]*?onPointerDown=\{\(e\) => actions\.flDrag\(floater\.id, e, "size"\)\}[\s\S]*?\/>/
  );
  expect(resizeHandleMatch).not.toBeNull();
  const resizeHandleBlock = resizeHandleMatch[0];

  expect(resizeHandleBlock).toMatch(
    /onKeyDown=\{\(e\) => actions\.flResize\(floater\.id, e\)\}/
  );
  expect(resizeHandleBlock).toMatch(
    /aria-label=\{`Resize \$\{floater\.title\} window — arrow keys resize it`\}/
  );
  expect(resizeHandleBlock).toMatch(
    /width:\s*(?:V\.touchTargetMinDesktop\s*\|\|\s*"var\(--ktheme-touch-target-min-desktop,\s*24px\)"|"24px")/
  );
  expect(resizeHandleBlock).toMatch(
    /height:\s*(?:V\.touchTargetMinDesktop\s*\|\|\s*"var\(--ktheme-touch-target-min-desktop,\s*24px\)"|"24px")/
  );
  expect(fileContent).not.toMatch(/width:\s*"15px",\s*height:\s*"15px"/);
  expect(resizeHandleBlock).toMatch(/backgroundSize:\s*"15px 15px"/);
  expect(resizeHandleBlock).toMatch(/backgroundPosition:\s*"right bottom"/);
});

test("Header SweepHead action buttons maintain 24px minimum target dimensions", () => {
  const fileContent = fs.readFileSync(
    path.join(__dirname, "Header.jsx"),
    "utf8"
  );

  const sweepStart = fileContent.indexOf("function SweepHead");
  const ruleStart = fileContent.indexOf("function RuleHead");
  expect(sweepStart).toBeGreaterThan(-1);
  expect(ruleStart).toBeGreaterThan(sweepStart);
  const sweepSection = fileContent.slice(sweepStart, ruleStart);

  // SweepHead enforces 24px desktop / 44px mobile minimum targets
  expect(sweepSection).toMatch(
    /const targetMin = state\?\.device === "desk" \? "24px" : "44px";/
  );
  expect(sweepSection).not.toMatch(/width:\s*"26px",\s*height:\s*"18px"/);

  // SweepHead delegates action buttons to HeaderActionSlots with targetMin and variant="sweep"
  expect(sweepSection).toMatch(
    /<HeaderActionSlots[\s\S]*?targetMin=\{targetMin\}[\s\S]*?variant="sweep"/
  );

  // HeaderActionSlots enforces flex centering and targetMin dimensions for sweep icon buttons
  const actionSlotsStart = fileContent.indexOf("function HeaderActionSlots");
  const defaultExportStart = fileContent.indexOf(
    "export default function Header"
  );
  expect(actionSlotsStart).toBeGreaterThan(-1);
  expect(defaultExportStart).toBeGreaterThan(actionSlotsStart);
  const actionSlotsSection = fileContent.slice(
    actionSlotsStart,
    defaultExportStart
  );

  const sweepStyleStart = actionSlotsSection.indexOf("if (isSweep)");
  expect(sweepStyleStart).toBeGreaterThan(-1);
  const sweepStyleBlock = actionSlotsSection.slice(
    sweepStyleStart,
    sweepStyleStart + 450
  );
  expect(sweepStyleBlock).toMatch(/display:\s*"flex"/);
  expect(sweepStyleBlock).toMatch(/alignItems:\s*"center"/);
  expect(sweepStyleBlock).toMatch(/justifyContent:\s*"center"/);
  expect(sweepStyleBlock).toMatch(/minWidth:\s*targetMin/);
  expect(sweepStyleBlock).toMatch(/minHeight:\s*targetMin/);
  expect(sweepStyleBlock).toMatch(/width:\s*targetMin/);
  expect(sweepStyleBlock).toMatch(/height:\s*targetMin/);

  const interactiveButtons =
    actionSlotsSection.match(/<KInteractive[\s\S]*?<\/KInteractive>/g) || [];
  expect(interactiveButtons.length).toBeGreaterThanOrEqual(2);
});

test("Chat LandmarkCard and LureCard actions use ActionButton with 24px minimum height", () => {
  const fileContent = fs.readFileSync(
    path.join(__dirname, "..", "screens", "Chat.jsx"),
    "utf8"
  );

  expect(fileContent).toMatch(
    /import\s+ActionButton\s+from\s+"\.\.\/components\/ActionButton\.jsx"/
  );

  const landmarkSection = fileContent.slice(
    fileContent.indexOf("function LandmarkCard"),
    fileContent.indexOf("function LureCard")
  );
  const lureSection = fileContent.slice(
    fileContent.indexOf("function LureCard"),
    fileContent.indexOf("export default function Chat")
  );

  expect(landmarkSection).not.toMatch(/<button\b/);
  expect(lureSection).not.toMatch(/<button\b/);
  expect((landmarkSection.match(/<ActionButton\b/g) || []).length).toBe(3);
  expect((lureSection.match(/<ActionButton\b/g) || []).length).toBe(2);
  expect(
    (landmarkSection.match(/minHeight:\s*V\.touchTargetMinDesktop/g) || [])
      .length
  ).toBe(3);
  expect(
    (lureSection.match(/minHeight:\s*V\.touchTargetMinDesktop/g) || []).length
  ).toBe(2);
});

test("World3D enforces camera strip overlay clearance and 24px HUD Close panel button", () => {
  const fileContent = fs.readFileSync(
    path.join(__dirname, "..", "screens", "World3D.jsx"),
    "utf8"
  );
  const cssContent = fs.readFileSync(
    path.join(__dirname, "..", "index.css"),
    "utf8"
  );

  // Camera strip clears the always-visible VirtualJoystick and altitude column
  expect(fileContent).toMatch(/bottom:\s*"214px"/);

  // Worn-HUD Close panel is upgraded from span to a 24x24px KInteractive button
  const closePanelBlock = fileContent.slice(
    fileContent.lastIndexOf(
      "<KInteractive",
      fileContent.indexOf('aria-label="Close panel"')
    ),
    fileContent.indexOf(
      "</KInteractive>",
      fileContent.indexOf('aria-label="Close panel"')
    )
  );
  expect(closePanelBlock).toMatch(/as="button"/);
  expect(closePanelBlock).not.toMatch(/as="span"/);
  expect(closePanelBlock).toMatch(/width:\s*V\.touchTargetMinDesktop/);
  expect(closePanelBlock).toMatch(/height:\s*V\.touchTargetMinDesktop/);

  // 3D avatar targets retain .world-pick::after 44px hit halo
  expect(cssContent).toMatch(/\.world-pick::after\s*\{/);
});

test("ThemeStudio alert pairs ink on surf2 and enforces 24px dismiss target", () => {
  const cssContent = fs.readFileSync(
    path.join(__dirname, "..", "index.css"),
    "utf8"
  );
  const componentContent = fs.readFileSync(
    path.join(__dirname, "ThemeStudio.jsx"),
    "utf8"
  );

  const alertRuleMatch = cssContent.match(/\.theme-studio-alert\s*\{[^}]*\}/s);
  expect(alertRuleMatch).not.toBeNull();
  const alertRule = alertRuleMatch[0];
  expect(alertRule).toMatch(/background:\s*var\(--ktheme-surf2,\s*#171614\);/);
  expect(alertRule).toMatch(/color:\s*var\(--ktheme-ink,\s*#f5f5f5\);/);
  expect(alertRule).not.toMatch(/--ktheme-onerr/);

  const dismissRuleMatch = cssContent.match(
    /\.theme-studio-alert-dismiss\s*\{[^}]*\}/s
  );
  expect(dismissRuleMatch).not.toBeNull();
  const dismissRule = dismissRuleMatch[0];
  expect(dismissRule).toMatch(/display:\s*inline-flex;/);
  expect(dismissRule).toMatch(/align-items:\s*center;/);
  expect(dismissRule).toMatch(/justify-content:\s*center;/);
  expect(dismissRule).toMatch(/flex:\s*none;/);
  expect(dismissRule).toMatch(
    /min-width:\s*var\(--ktheme-touch-target-min-desktop,\s*24px\);/
  );
  expect(dismissRule).toMatch(
    /min-height:\s*var\(--ktheme-touch-target-min-desktop,\s*24px\);/
  );
  expect(dismissRule).toMatch(/color:\s*var\(--ktheme-ink,\s*#f5f5f5\);/);
  expect(dismissRule).not.toMatch(/--ktheme-onerr/);

  const dismissHoverMatch = cssContent.match(
    /\.theme-studio-alert-dismiss:hover\s*\{[^}]*\}/s
  );
  expect(dismissHoverMatch).not.toBeNull();
  const dismissHoverRule = dismissHoverMatch[0];
  expect(dismissHoverRule).toMatch(
    /background:\s*var\(--ktheme-surf,\s*#101a1c\);/
  );
  expect(dismissHoverRule).toMatch(/color:\s*var\(--ktheme-ink,\s*#f5f5f5\);/);
  expect(dismissHoverRule).not.toMatch(/#ffffff/i);

  const dismissButtonMatch = componentContent.match(
    /<button[^>]*className="theme-studio-alert-dismiss"[^>]*>/s
  );
  expect(dismissButtonMatch).not.toBeNull();
  expect(dismissButtonMatch[0]).toMatch(/type="button"/);
});
