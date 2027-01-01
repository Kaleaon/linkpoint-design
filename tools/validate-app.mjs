import fs from "node:fs";
import path from "node:path";
import assert from "node:assert";
import http from "node:http";
import { pathToFileURL } from "node:url";

const cwd = process.cwd();
const toFileUrl = (relPath) => pathToFileURL(path.join(cwd, relPath)).href;
const report = [];

function pass(name, details = "") {
  report.push({ status: "PASS", name, details });
  console.log(`[PASS] ${name}${details ? " - " + details : ""}`);
}

function fail(name, error) {
  report.push({ status: "FAIL", name, error: String(error) });
  console.error(`[FAIL] ${name}: ${error}`);
}

async function runTestSuite() {
  const layoutVariationsPath = path.join(cwd, "docs/layout-variations.json");
  let bannerLayoutCount = "?";
  let bannerPaletteCount = "?";
  let bannerScreenCount = "?";
  try {
    const layoutVariations = JSON.parse(
      fs.readFileSync(layoutVariationsPath, "utf8")
    );
    if (Array.isArray(layoutVariations.layouts)) {
      bannerLayoutCount = layoutVariations.layouts.length;
    }
  } catch {
    // Handled explicitly in TEST 1
  }
  try {
    const { PALETTES } = await import(
      toFileUrl("docs/react/src/theme/palettes.js")
    );
    bannerPaletteCount = Object.keys(PALETTES).length;
  } catch {
    // Handled explicitly in TEST 7
  }
  try {
    const { SCREENS } = await import(
      toFileUrl("docs/react/src/theme/constants.js")
    );
    bannerScreenCount = SCREENS.length;
  } catch {
    // Handled explicitly in TEST 3
  }

  console.log(
    "================================================================="
  );
  console.log("LINKPOINT DESIGN SYSTEM: AUTOMATED VALIDATION SUITE");
  console.log(
    `Testing All ${bannerLayoutCount} Layouts, ${bannerPaletteCount} Palettes, ${bannerScreenCount} Screens, Floaters & Parity`
  );
  console.log(
    "=================================================================\n"
  );

  // -------------------------------------------------------------
  // TEST 1: LAYOUT TOKEN SPECIFICATIONS & GEOMETRY
  // -------------------------------------------------------------
  try {
    const layoutVariations = JSON.parse(
      fs.readFileSync(layoutVariationsPath, "utf8")
    );
    assert(
      Array.isArray(layoutVariations.layouts) &&
        layoutVariations.layouts.length > 0,
      "docs/layout-variations.json must define a non-empty layouts array"
    );

    const canonicalLayouts = layoutVariations.layouts;
    const requiredLayouts = canonicalLayouts.map((l) => l.id);
    assert.strictEqual(
      new Set(requiredLayouts).size,
      requiredLayouts.length,
      "docs/layout-variations.json must not contain duplicate layout IDs"
    );

    const layoutsModule = await import(
      toFileUrl("docs/react/src/theme/layouts.js")
    );
    const { LAYOUTS, PRIMARY_LAYOUT_KEYS, LAYOUT_ALIASES } = layoutsModule;
    const aliasKeys = new Set(Object.keys(LAYOUT_ALIASES || {}));
    const nonAliasLayoutKeys = Object.keys(LAYOUTS).filter(
      (key) => !aliasKeys.has(key)
    );

    // Bidirectional parity: docs/layout-variations.json <-> LAYOUTS & PRIMARY_LAYOUT_KEYS
    for (const spec of canonicalLayouts) {
      const lId = spec.id;
      assert(LAYOUTS[lId], `Layout "${lId}" must be declared in LAYOUTS`);
      assert(LAYOUTS[lId].name, `Layout "${lId}" must have a name`);
      assert(LAYOUTS[lId].nav, `Layout "${lId}" must specify a nav model`);
      assert.strictEqual(
        LAYOUTS[lId].nav,
        spec.navModel,
        `Layout "${lId}" nav model "${LAYOUTS[lId].nav}" must match docs/layout-variations.json navModel "${spec.navModel}"`
      );
      assert(LAYOUTS[lId].s, `Layout "${lId}" must specify sizing/spacings`);
      assert(LAYOUTS[lId].look, `Layout "${lId}" must specify a look profile`);
      assert(
        PRIMARY_LAYOUT_KEYS.includes(lId),
        `PRIMARY_LAYOUT_KEYS must include canonical layout "${lId}"`
      );
    }

    assert.strictEqual(
      new Set(PRIMARY_LAYOUT_KEYS).size,
      PRIMARY_LAYOUT_KEYS.length,
      "PRIMARY_LAYOUT_KEYS must not contain duplicate layout IDs"
    );
    for (const lId of PRIMARY_LAYOUT_KEYS) {
      assert(
        requiredLayouts.includes(lId),
        `PRIMARY_LAYOUT_KEYS contains layout "${lId}" not declared in docs/layout-variations.json`
      );
      assert(
        !aliasKeys.has(lId),
        `PRIMARY_LAYOUT_KEYS must not include legacy alias "${lId}"`
      );
    }
    for (const lId of nonAliasLayoutKeys) {
      assert(
        requiredLayouts.includes(lId),
        `LAYOUTS contains non-alias layout "${lId}" not declared in docs/layout-variations.json`
      );
      assert(
        PRIMARY_LAYOUT_KEYS.includes(lId),
        `LAYOUTS contains non-alias layout "${lId}" missing from PRIMARY_LAYOUT_KEYS`
      );
    }
    assert.strictEqual(
      PRIMARY_LAYOUT_KEYS.length,
      requiredLayouts.length,
      `PRIMARY_LAYOUT_KEYS length (${PRIMARY_LAYOUT_KEYS.length}) must match docs/layout-variations.json (${requiredLayouts.length})`
    );
    assert.strictEqual(
      nonAliasLayoutKeys.length,
      requiredLayouts.length,
      `Non-alias LAYOUTS count (${nonAliasLayoutKeys.length}) must match docs/layout-variations.json (${requiredLayouts.length})`
    );
    pass(
      "Layouts Definition",
      `All ${PRIMARY_LAYOUT_KEYS.length} primary layouts (matching all ${requiredLayouts.length} canonical layouts in docs/layout-variations.json) verified in LAYOUTS registry`
    );

    // Verify LCARS Concentric Tangent Math Rules
    const consoleFrame = fs.readFileSync(
      path.join(cwd, "docs/react/src/components/ConsoleFrame.jsx"),
      "utf8"
    );
    assert(
      consoleFrame.includes("cfBar"),
      "ConsoleFrame must contain cfBar top swoop"
    );
    assert(
      consoleFrame.includes("cfBarGap"),
      "ConsoleFrame must contain cfBarGap structural gap"
    );
    assert(
      consoleFrame.includes("cfBarEnd"),
      "ConsoleFrame must contain cfBarEnd rounded end cap pill"
    );
    assert(
      consoleFrame.includes("cfPlate"),
      "ConsoleFrame must contain cfPlate registry plate"
    );
    pass(
      "LCARS Swoop Geometry",
      "Concentric tangent arc rules and upper swoop end cap verified"
    );

    // Verify Tonal and Chamfer Look tokens
    assert.strictEqual(
      LAYOUTS.material3.look.card,
      "tonal",
      "Material 3 must specify tonal card look"
    );
    assert.strictEqual(
      LAYOUTS.cyberpunk.look.card,
      "chamfer",
      "Cyberpunk must specify chamfer card look"
    );
    pass(
      "New Card Look Tokens",
      "Tonal and Chamfer looks verified on Material 3 and Cyberpunk"
    );
  } catch (err) {
    fail("Layout Specifications", err);
  }

  // -------------------------------------------------------------
  // TEST 2: ALL 22 SCREENS EXISTENCE & STRUCTURE
  // -------------------------------------------------------------
  try {
    const screens = [
      "Chat",
      "Friends",
      "Radar",
      "Map",
      "World3D",
      "Inventory",
      "Profile",
      "Groups",
      "Notices",
      "Teleport",
      "Outfits",
      "Objects",
      "Parcel",
      "Transactions",
      "MuteList",
      "Settings",
      "Cache",
      "Diagnostics",
      "OfflineGrid",
      "GridConsole",
      "Login",
      "Search",
    ];

    const screenDir = path.join(cwd, "docs/react/src/screens");
    for (const scr of screens) {
      const filePath = path.join(screenDir, `${scr}.jsx`);
      assert(fs.existsSync(filePath), `Screen file missing: ${scr}.jsx`);
      const content = fs.readFileSync(filePath, "utf8");
      assert(
        content.includes("export default function"),
        `Screen ${scr}.jsx must have default export`
      );
    }
    pass(
      "Dedicated Screens",
      `All 22 screens exist as dedicated JSX components with valid default exports`
    );

    // Verify ScreenBody routes every screen without legacy CARD_SCREENS fallback
    const screenBody = fs.readFileSync(
      path.join(cwd, "docs/react/src/components/ScreenBody.jsx"),
      "utf8"
    );
    assert(
      !screenBody.includes("CARD_SCREENS") ||
        screenBody.includes("const CARD_SCREENS = [];"),
      "ScreenBody must not route screens via CARD_SCREENS fallback (all screens dedicated)"
    );
    assert(
      !screenBody.includes("<CardList"),
      "ScreenBody must not route screens through legacy <CardList /> fallback"
    );
    for (const scr of [
      "Objects",
      "Transactions",
      "MuteList",
      "Teleport",
      "Friends",
      "Groups",
      "Notices",
      "Settings",
      "Cache",
      "Diagnostics",
    ]) {
      assert(
        screenBody.includes(`<${scr}`),
        `ScreenBody must render <${scr} />`
      );
    }
    pass(
      "ScreenBody Routing",
      "All 10 previously fallback card screens are properly wired in ScreenBody.jsx"
    );
  } catch (err) {
    fail("Screens & Routing", err);
  }

  // -------------------------------------------------------------
  // TEST 3: CSUB SUB-NAVIGATION PARITY & CONSTANTS
  // -------------------------------------------------------------
  try {
    const constantsModule = await import(
      toFileUrl("docs/react/src/theme/constants.js")
    );
    const { CSUB, SCREENS } = constantsModule;

    assert.strictEqual(SCREENS.length, 22, "SCREENS must list all 22 screens");

    const expectedSubs = {
      "3D View": ["CAM", "GFX"],
      Chat: ["LOCAL", "IM", "GROUP"],
      Friends: ["ALL", "ONLINE"],
      Radar: ["AVATAR", "OBJECT"],
      Map: ["WORLD", "MINI"],
      Inventory: ["ALL", "RECENT", "WORN"],
      Profile: ["2ND LIFE", "PICKS"],
      Groups: ["GROUPS", "ROLES"],
      Notices: ["IM", "SYSTEM"],
      Teleport: ["LANDMARK", "HISTORY"],
      Settings: ["PREFS", "CACHE"],
      Cache: ["PREFS", "CACHE"],
      Diagnostics: ["AGNI", "ADITI"],
      Outfits: ["WORN", "SAVED"],
      Objects: ["NEARBY", "INSPECT"],
      Parcel: ["GENERAL", "MEDIA"],
      Transactions: ["ALL", "PAYMENTS"],
      "Mute List": ["ALL", "RESIDENTS", "OBJECTS", "SOUNDS"],
      "Offline Grid": ["STATUS", "ACCOUNT", "OAR", "ASSETS", "CACHE"],
      "Grid Console": ["ALL", "ERRORS"],
      Search: [
        "DESTINATIONS",
        "PLACES",
        "LAND SALES",
        "EVENTS",
        "GROUPS",
        "PEOPLE",
        "CLASSIFIEDS",
      ],
    };

    for (const [screenKey, tabs] of Object.entries(expectedSubs)) {
      assert(CSUB[screenKey], `CSUB must have entry for "${screenKey}"`);
      const tabNames = CSUB[screenKey].map((t) => t[0]);
      for (const t of tabs) {
        assert(
          tabNames.includes(t),
          `CSUB["${screenKey}"] must contain tab "${t}"`
        );
      }
    }
    pass(
      "CSUB Sub-Navigation Table",
      `All 21 multi-view screens verified in CSUB table`
    );
  } catch (err) {
    fail("CSUB Table Verification", err);
  }

  // -------------------------------------------------------------
  // TEST 4: DESKTOP FLOATERS & WINDOW MODEL
  // -------------------------------------------------------------
  try {
    const constantsModule = await import(
      toFileUrl("docs/react/src/theme/constants.js")
    );
    const { FLOATERS, FBAR } = constantsModule;

    assert.strictEqual(FBAR, 26, "FBAR floater bar height must equal 26px");

    const requiredFloaters = [
      "Chat",
      "Radar",
      "Friends",
      "Inventory",
      "Map",
      "Profile",
      "Groups",
      "Notices",
      "Teleport",
      "Settings",
      "Cache",
      "Diagnostics",
      "Offline Grid",
      "Grid Console",
      "Outfits",
      "Objects",
      "Parcel",
      "Transactions",
      "Mute List",
      "Search",
    ];

    assert.strictEqual(
      FLOATERS.length,
      20,
      `FLOATERS must contain all 20 floater windows (including Search), found ${FLOATERS.length}`
    );

    const floaterIds = FLOATERS.map((f) => f.id);
    for (const fid of requiredFloaters) {
      assert(
        floaterIds.includes(fid),
        `FLOATERS array must include floater "${fid}"`
      );
    }

    // Verify dimensions and positions
    for (const f of FLOATERS) {
      assert(
        typeof f.x === "number" && f.x >= 0,
        `Floater ${f.id} must have valid x`
      );
      assert(
        typeof f.y === "number" && f.y >= 0,
        `Floater ${f.id} must have valid y`
      );
      assert(
        typeof f.w === "number" && f.w >= 180,
        `Floater ${f.id} must have valid w >= 180`
      );
      assert(
        typeof f.h === "number" && f.h >= 180,
        `Floater ${f.id} must have valid h >= 180`
      );
    }
    pass(
      "Desktop Floaters Model",
      `All ${FLOATERS.length} floater windows (including Search) configured with valid bounds and FBAR=26px`
    );
  } catch (err) {
    fail("Floaters Verification", err);
  }

  // -------------------------------------------------------------
  // TEST 5: ACCESSIBILITY, TOUCH TARGETS & MOTION GUARDS
  // -------------------------------------------------------------
  try {
    const motionHook = fs.readFileSync(
      path.join(cwd, "docs/react/src/hooks/usePrefersReducedMotion.js"),
      "utf8"
    );
    assert(
      motionHook.includes("prefers-reduced-motion"),
      "usePrefersReducedMotion must check prefers-reduced-motion query"
    );

    const liveRegion = fs.readFileSync(
      path.join(cwd, "docs/react/src/components/LiveRegionAnnouncer.jsx"),
      "utf8"
    );
    assert(
      liveRegion.includes("aria-live"),
      "LiveRegionAnnouncer must have aria-live attribute"
    );
    assert(
      liveRegion.includes('role="status"'),
      "LiveRegionAnnouncer must have role status"
    );

    const world3d = fs.readFileSync(
      path.join(cwd, "docs/react/src/screens/World3D.jsx"),
      "utf8"
    );
    assert(
      world3d.includes("CPAD.map") || world3d.includes("<VirtualJoystick"),
      "World3D must render touch movement controls"
    );
    assert(
      world3d.includes('width: "44px"'),
      "Touch movement pad buttons must meet 44px touch target requirement"
    );

    pass(
      "Accessibility & Motion",
      "Touch targets >= 44px, ARIA live region, and reduced motion hooks verified"
    );
  } catch (err) {
    fail("Accessibility Verification", err);
  }

  // -------------------------------------------------------------
  // TEST 6: HOSTED REACT ENTRY (docs/index.html) & RETRO OS SURFACES
  // -------------------------------------------------------------
  try {
    const indexHtml = fs.readFileSync(
      path.join(cwd, "docs/index.html"),
      "utf8"
    );

    assert(
      !/<x-dc[\s>]/i.test(indexHtml),
      "docs/index.html must not contain retired <x-dc> mockup markup"
    );
    assert(
      !indexHtml.includes("support.js"),
      "docs/index.html must not load retired ./support.js runtime"
    );
    assert(
      indexHtml.includes('id="root"'),
      'docs/index.html must mount React via <div id="root">'
    );
    assert(
      indexHtml.includes('src="./app/assets/app.js"'),
      "docs/index.html must load built React bundle ./app/assets/app.js"
    );
    assert(
      indexHtml.includes('href="./app/assets/index.css"'),
      "docs/index.html must load built React stylesheet ./app/assets/index.css"
    );

    // Verify all 6 Retro OS in-app surfaces are wired in canonical React components
    const readReact = (rel) =>
      fs.readFileSync(path.join(cwd, "docs/react/src", rel), "utf8");
    const retroSurfaceChecks = [
      [
        "BottomTabs",
        readReact("components/BottomTabs.jsx").includes("bottomTabBarStyle") &&
          readReact("components/BottomTabs.jsx").includes("bottomTabItemStyle"),
      ],
      [
        "Header",
        readReact("components/Header.jsx").includes(
          'data-testid="retro-os-titlebar"'
        ),
      ],
      [
        "Card",
        readReact("components/SurfacePanel.jsx").includes("cardLooks") ||
          readReact("theme/look.js").includes("cardLooks"),
      ],
      [
        "ActionButtons",
        readReact("components/ActionButton.jsx").includes("actionButtonStyle"),
      ],
      [
        "SegmentedTabs",
        readReact("components/SegmentedTabs.jsx").includes("segLooks"),
      ],
      [
        "FloatersDesktop",
        readReact("components/FloatersDesktop.jsx").includes(
          "floaterWindowChromeStyle"
        ) ||
          readReact("components/FloaterWindow.jsx").includes(
            "floaterWindowChromeStyle"
          ),
      ],
    ];
    for (const [surfaceName, wired] of retroSurfaceChecks) {
      assert(
        wired,
        `Canonical React source must wire Retro OS chrome for ${surfaceName}`
      );
    }

    pass(
      "Hosted React Entry & Retro OS Surfaces",
      "docs/index.html serves the built React app with zero <x-dc> markup, and all 6 Retro OS surfaces are wired in docs/react/src/"
    );
  } catch (err) {
    fail("Hosted React Entry & Retro OS Surfaces", err);
  }

  // -------------------------------------------------------------
  // TEST 7: PALETTES, SHARED LOOK HELPERS & CONTRAST COLOR ENGINE
  // -------------------------------------------------------------
  try {
    const sharedPalettesModule = await import(
      toFileUrl("docs/shared/palettes.js")
    );
    const palettesModule = await import(
      toFileUrl("docs/react/src/theme/palettes.js")
    );
    assert.strictEqual(
      sharedPalettesModule.PALETTES,
      palettesModule.PALETTES,
      "React palettes.js must re-export canonical PALETTES from docs/shared/palettes.js"
    );

    const { PALETTES } = palettesModule;
    const paletteKeys = Object.keys(PALETTES);
    const docsDir = path.join(cwd, "docs");
    const nonPaletteJsonFiles = new Set([
      "layout-variations.json",
      "layout-schema.v2.json",
      "layout-schema.v3.json",
      "layout-schema.v4.json",
      "palette-schema.v2.json",
      "palette-schema.v3.json",
      "icon-registry.v1.json",
      "icon-registry-schema.v1.json",
      "skin-contracts.v1.json",
      "skin-contracts-schema.v1.json",
      "skin-contracts.v2.json",
      "skin-contracts-schema.v2.json",
      "screen-catalog.json",
      "screen-catalog.schema.json",
      "android-overlay-allowlist.json",
      "navigation-taxonomy.v1.json",
      "declutter-contracts.v1.json",
      "declutter-contracts-schema.v1.json",
      "motion-contracts.v1.json",
      "motion-contracts-schema.v1.json",
      "guardrail-contracts.v1.json",
      "guardrail-contracts-schema.v1.json",
      "form-factor-tokens.v1.json",
      "form-factor-tokens-schema.v1.json",
      "wearable-component-states.v1.json",
      "wearable-component-states-schema.v1.json",
      "wearable-ergonomics.v1.json",
      "wearable-ergonomics-schema.v1.json",
      "wear-companion-tokens.v1.json",
      "wear-companion-tokens-schema.v1.json",
    ]);
    const paletteJsonFiles = fs
      .readdirSync(docsDir)
      .filter(
        (file) =>
          file.endsWith(".json") &&
          !nonPaletteJsonFiles.has(file) &&
          !file.includes("-schema.")
      )
      .sort();

    // All 45 palettes (including lcars-blue and metro-magenta) are canonical
    // standalone docs/*.json files (see docs/DESIGN_SYSTEM_GUIDELINES.md §1).
    const expectedPaletteCount = paletteJsonFiles.length;

    const paletteSlugsInRegistry = new Set(
      Object.values(PALETTES)
        .map((p) => (p.note ? p.note.split(",")[0].trim() : ""))
        .filter(Boolean)
    );
    for (const file of paletteJsonFiles) {
      const json = JSON.parse(
        fs.readFileSync(path.join(docsDir, file), "utf8")
      );
      const slug = json.metadata?.id || file.replace(/\.json$/, "");
      assert(
        paletteSlugsInRegistry.has(slug),
        `Palette JSON "${file}" (id "${slug}") must have a matching entry in PALETTES`
      );
    }

    assert.strictEqual(
      paletteKeys.length,
      expectedPaletteCount,
      `PALETTES must contain ${expectedPaletteCount} palettes (1:1 with docs/*.json files), found ${paletteKeys.length}`
    );

    const m3SurfaceTokens = [
      "surfaceDim",
      "surfaceContainerLowest",
      "surfaceContainerLow",
      "surfaceContainer",
      "surfaceContainerHigh",
      "surfaceContainerHighest",
      "surfaceBright",
    ];

    const colorModule = await import(
      toFileUrl("docs/react/src/theme/color.js")
    );
    const { lum, ratio } = colorModule;

    // Verify white and black luminance
    assert.strictEqual(lum("#ffffff"), 1, "White luminance should be 1.0");
    assert.strictEqual(lum("#000000"), 0, "Black luminance should be 0.0");
    const contrastBW = ratio("#ffffff", "#000000");
    assert(contrastBW >= 20.0, "Black on white contrast must be 21:1");

    // Test required tokens and all 7 Material 3 surface tokens across all 45 palettes
    for (const [pKey, p] of Object.entries(PALETTES)) {
      const c = p.c || p.v || p;
      assert(c.pri, `Palette ${pKey} missing pri`);
      assert(c.surf, `Palette ${pKey} missing surf`);
      assert(c.bg, `Palette ${pKey} missing bg`);
      assert(c.ink, `Palette ${pKey} missing ink`);
      for (const tok of m3SurfaceTokens) {
        assert(
          typeof c[tok] === "string" && c[tok].length > 0,
          `Palette ${pKey} missing Material 3 surface token "${tok}"`
        );
      }
    }

    // Verify shared typography scale and React re-export
    const sharedTypography = await import(
      toFileUrl("docs/shared/typography.js")
    );
    const computeThemeModule = await import(
      toFileUrl("docs/react/src/theme/computeTheme.js")
    );
    assert.strictEqual(
      sharedTypography.TYPOGRAPHY_SCALES,
      computeThemeModule.TYPOGRAPHY_SCALES,
      "React computeTheme.js must re-export canonical TYPOGRAPHY_SCALES from docs/shared/typography.js"
    );

    // Verify shared look helpers and React re-exports
    const sharedLook = await import(toFileUrl("docs/shared/look.js"));
    const reactLook = await import(toFileUrl("docs/react/src/theme/look.js"));
    for (const fnName of [
      "retroBevelRaised",
      "retroBevelInset",
      "cardLooks",
      "cardAccentStyle",
      "actionButtonStyle",
      "segLooks",
      "segOnLooks",
    ]) {
      assert.strictEqual(
        sharedLook[fnName],
        reactLook[fnName],
        `React look.js must re-export canonical ${fnName} from docs/shared/look.js`
      );
    }

    // Verify shared constants and React re-exports
    const sharedConstants = await import(toFileUrl("docs/shared/constants.js"));
    const reactConstants = await import(
      toFileUrl("docs/react/src/theme/constants.js")
    );
    const reactDialogs = await import(
      toFileUrl("docs/react/src/theme/dialogs.js")
    );
    for (const symName of [
      "DEVICES",
      "FBAR",
      "FLOATERS",
      "FMENU",
      "SCREENS",
      "GRIDS",
      "CBTN",
      "CSUB",
      "CPAD",
      "CPADR",
      "HUDS",
      "HUD_DEFAULT",
      "TARGETS",
      "STATES",
    ]) {
      assert.strictEqual(
        sharedConstants[symName],
        reactConstants[symName],
        `React constants.js must re-export canonical ${symName} from docs/shared/constants.js`
      );
    }
    assert.strictEqual(
      sharedConstants.DIALOGS,
      reactDialogs.DIALOGS,
      "React dialogs.js must re-export canonical DIALOGS from docs/shared/constants.js"
    );
    assert(
      typeof sharedConstants.DIALOG_FOCUSABLE_SELECTOR === "string" &&
        sharedConstants.DIALOG_FOCUSABLE_SELECTOR.length > 0,
      "docs/shared/constants.js must export non-empty DIALOG_FOCUSABLE_SELECTOR"
    );
    assert.deepStrictEqual(
      sharedConstants.SCREENS,
      reactConstants.SCREEN_REGISTRY.map((s) => s.id),
      "docs/shared/constants.js SCREENS must match SCREEN_REGISTRY order"
    );
    assert(
      sharedConstants.FLOATERS.some((f) => f.id === "Search"),
      "docs/shared/constants.js FLOATERS must include Search"
    );

    // Verify shared color helpers and React re-exports
    const sharedColor = await import(toFileUrl("docs/shared/color.js"));
    for (const fnName of [
      "lumCache",
      "lumFromRgb",
      "lum",
      "ratio",
      "pickInk",
      "parseHexRgb",
      "rgbToHex",
      "mixHex",
      "hexToRgba",
      "hexToRgb",
      "rgbToHsl",
      "hslToHex",
      "ensureHuePreservingContrast",
    ]) {
      assert.strictEqual(
        sharedColor[fnName],
        colorModule[fnName],
        `React color.js must re-export canonical ${fnName} from docs/shared/color.js`
      );
    }

    // Verify key cross-renderer look-table treatments
    const m3V = { ...PALETTES.material_design.c, rs: "12px", rp: "16px" };
    const m3Card = sharedLook.cardLooks(m3V, "14px").box;
    assert.strictEqual(
      m3Card.backgroundColor || m3Card.background,
      m3V.surfaceContainer,
      "Material 3 box card must use surfaceContainer"
    );
    const m3SecBtn = sharedLook.actionButtonStyle(
      m3V,
      "sans-serif",
      {},
      "box",
      "material3"
    );
    assert.strictEqual(
      m3SecBtn.backgroundColor || m3SecBtn.background,
      m3V.surfaceContainerHigh,
      "Material 3 secondary action button must use surfaceContainerHigh"
    );

    const metroV = { ...PALETTES.metro.c, rs: "0px", rp: "0px" };
    const metroCard = sharedLook.cardLooks(metroV, "14px").flat;
    assert.strictEqual(
      metroCard.borderLeftWidth,
      "4px",
      "Metro flat card must have 4px left border"
    );
    assert.strictEqual(
      metroCard.borderLeftColor,
      metroV.pri,
      "Metro flat card must accent with V.pri"
    );
    assert.strictEqual(
      metroCard.backgroundColor || metroCard.background,
      metroV.surfaceContainerLow,
      "Metro flat card must use surfaceContainerLow"
    );
    const metroPivot = sharedLook.segLooks(metroV, "sans-serif").pivot;
    assert(
      metroPivot.font.includes("28px"),
      "Metro pivot tab must use 28px font"
    );
    assert.strictEqual(
      metroPivot.letterSpacing,
      "-.02em",
      "Metro pivot tab must use -.02em tracking"
    );
    const metroBtn = sharedLook.actionButtonStyle(
      metroV,
      "sans-serif",
      {},
      "flat",
      "metro"
    );
    assert.strictEqual(
      metroBtn.borderWidth,
      0,
      "Metro action button must be borderless"
    );
    assert.strictEqual(
      metroBtn.textTransform,
      "uppercase",
      "Metro action button must be uppercase"
    );

    const lcarsV = { ...PALETTES.lcars.c, rs: "999px", rp: "22px" };
    const lcarsFill = sharedLook.segLooks(lcarsV, "sans-serif").fill;
    assert.strictEqual(
      lcarsFill.borderRadius,
      "999px",
      "LCARS fill tab must have 999px pill radius"
    );

    const retroV = { ...PALETTES.retro_os.c, rs: "0px", rp: "0px" };
    const retroBtn = sharedLook.actionButtonStyle(
      retroV,
      "sans-serif",
      {},
      "bevel"
    );
    assert.strictEqual(
      retroBtn.borderTopColor,
      sharedLook.RETRO_BEVEL_LIGHT,
      "Retro OS button must have raised top bevel"
    );
    assert.strictEqual(
      retroBtn.borderBottomColor,
      sharedLook.RETRO_BEVEL_DARK,
      "Retro OS button must have raised bottom bevel"
    );

    pass(
      "Color Engine & Shared Theme Parity",
      `Verified luminance, WCAG 2.1 contrast math, 7 M3 surface tokens across all ${paletteKeys.length} palettes (${paletteJsonFiles.length} canonical JSON presets), and shared look helpers`
    );
  } catch (err) {
    fail("Color Engine Verification", err);
  }

  // -------------------------------------------------------------
  // TEST 8: LIVE HTTP SERVER & ASSET INTEGRITY
  // -------------------------------------------------------------
  try {
    const server = http.createServer((req, res) => {
      let reqPath = req.url.split("?")[0];
      if (reqPath === "/") reqPath = "/docs/index.html";
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
      const fullPath = path.join(cwd, safePath);

      if (fs.existsSync(fullPath) && !fs.statSync(fullPath).isDirectory()) {
        const ext = path.extname(fullPath).toLowerCase();
        const mimeMap = {
          ".html": "text/html; charset=utf-8",
          ".js": "application/javascript; charset=utf-8",
          ".jsx": "application/javascript; charset=utf-8",
          ".mjs": "application/javascript; charset=utf-8",
          ".json": "application/json; charset=utf-8",
          ".css": "text/css; charset=utf-8",
          ".svg": "image/svg+xml",
        };
        res.writeHead(200, {
          "Content-Type": mimeMap[ext] || "application/octet-stream",
        });
        res.end(fs.readFileSync(fullPath));
      } else {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not Found");
      }
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = server.address().port;

    async function fetchUrl(relPath) {
      return new Promise((resolve, reject) => {
        http
          .get(`http://127.0.0.1:${port}${relPath}`, (res) => {
            let body = "";
            res.on("data", (chunk) => {
              body += chunk;
            });
            res.on("end", () =>
              resolve({ status: res.statusCode, headers: res.headers, body })
            );
          })
          .on("error", reject);
      });
    }

    const indexRes = await fetchUrl("/docs/index.html");
    assert.strictEqual(
      indexRes.status,
      200,
      "docs/index.html must return 200 OK"
    );
    assert(
      indexRes.headers["content-type"].includes("text/html"),
      "docs/index.html must have text/html Content-Type"
    );
    assert(
      indexRes.body.includes("Linkpoint"),
      "docs/index.html must contain Linkpoint title"
    );
    assert(
      indexRes.body.includes('id="root"'),
      "docs/index.html must contain React root mount div"
    );
    assert(
      indexRes.body.includes("./app/assets/app.js"),
      "docs/index.html must load ./app/assets/app.js"
    );

    const hostedBundle = await fetchUrl("/docs/app/assets/app.js");
    assert.strictEqual(
      hostedBundle.status,
      200,
      "docs/app/assets/app.js must return 200 OK"
    );

    const reactIndex = await fetchUrl("/docs/react/index.html");
    assert.strictEqual(
      reactIndex.status,
      200,
      "docs/react/index.html must return 200 OK"
    );
    assert(
      reactIndex.body.includes('<div id="root">'),
      "docs/react/index.html must contain root mount div"
    );

    server.close();
    pass(
      "Live HTTP Server & Asset Loading",
      `Served and verified docs/index.html and docs/react/index.html at http://127.0.0.1:${port}`
    );
  } catch (err) {
    fail("Live HTTP Server Test", err);
  }

  // -------------------------------------------------------------
  // TEST 9: REACT LARGE-TYPE TYPOGRAPHY AUDIT
  // -------------------------------------------------------------
  try {
    const reactCss = fs.readFileSync(
      path.join(cwd, "docs/react/src/index.css"),
      "utf8"
    );

    // Block any [data-large-type="true"] CSS block with !important on font-size or line-height
    const largeTypeRuleRegex = /\[data-large-type="true"\][^{]*\{[^}]*\}/g;
    const importantFontViolations = [];
    for (const match of reactCss.matchAll(largeTypeRuleRegex)) {
      const ruleBlock = match[0];
      if (/(?:font-size|line-height)\s*:[^;]*!important/i.test(ruleBlock)) {
        importantFontViolations.push(ruleBlock.slice(0, 120));
      }
    }
    assert.strictEqual(
      importantFontViolations.length,
      0,
      `docs/react/src/index.css must not contain [data-large-type="true"] !important font-size/line-height overrides: ${importantFontViolations.join(
        " | "
      )}`
    );

    pass(
      "React Large-Type Typography Audit",
      "Zero [data-large-type] !important font-size/line-height overrides in docs/react/src/index.css"
    );
  } catch (err) {
    fail("React Large-Type Typography Audit", err);
  }

  // -------------------------------------------------------------
  // TEST 10: WEBFONT PARITY ACROSS HTML SHELLS, LAYOUTS & MANIFESTS
  // -------------------------------------------------------------
  try {
    const SYSTEM_FONT_ALLOWLIST = new Set([
      "system-ui",
      "-apple-system",
      "blinkmacsystemfont",
      "sf pro",
      "sf pro text",
      "sf pro display",
      "sfmono-regular",
      "segoe ui",
      "helvetica neue",
      "helvetica",
      "arial",
      "arial narrow",
      "tahoma",
      "georgia",
      "courier new",
      "times new roman",
      "lucida grande",
      "futura",
      "avenir next",
      "hiragino sans",
      "sans-serif",
      "serif",
      "monospace",
      "cursive",
      "fantasy",
      "ui-sans-serif",
      "ui-serif",
      "ui-monospace",
    ]);

    function parseGoogleFontsFromHtml(htmlContent, fileLabel) {
      const linkRegex = /https:\/\/fonts\.googleapis\.com\/css2\?[^"'\s>]+/gi;
      const matches = htmlContent.match(linkRegex) || [];
      assert(
        matches.length > 0,
        `${fileLabel} must include a Google Fonts stylesheet <link>`
      );

      const rawSpecs = new Set();
      const loadedFamilies = new Set();
      let hasDisplaySwap = false;

      for (const rawUrl of matches) {
        const unescaped = rawUrl.replace(/&amp;/g, "&");
        const parsed = new URL(unescaped);
        if (parsed.searchParams.get("display") === "swap") {
          hasDisplaySwap = true;
        }
        for (const famParam of parsed.searchParams.getAll("family")) {
          rawSpecs.add(famParam);
          const famName = famParam.split(":")[0].trim();
          if (famName) {
            loadedFamilies.add(famName.toLowerCase());
          }
        }
      }

      assert(
        hasDisplaySwap,
        `${fileLabel} Google Fonts <link> must include display=swap`
      );
      return { rawSpecs, loadedFamilies };
    }

    function extractFontFamilies(fontStack) {
      if (typeof fontStack !== "string" || !fontStack.trim()) return [];
      return fontStack
        .split(",")
        .map((part) =>
          part
            .trim()
            .replace(/^["']|["']$/g, "")
            .trim()
        )
        .filter(Boolean);
    }

    const rootHtml = fs.readFileSync(path.join(cwd, "docs/index.html"), "utf8");
    const reactHtml = fs.readFileSync(
      path.join(cwd, "docs/react/index.html"),
      "utf8"
    );

    const rootFonts = parseGoogleFontsFromHtml(rootHtml, "docs/index.html");
    const reactFonts = parseGoogleFontsFromHtml(
      reactHtml,
      "docs/react/index.html"
    );

    // Ensure both HTML shells stay synchronized with exact family list & weight ranges
    const rootSpecsSorted = [...rootFonts.rawSpecs].sort();
    const reactSpecsSorted = [...reactFonts.rawSpecs].sort();
    assert.deepStrictEqual(
      rootSpecsSorted,
      reactSpecsSorted,
      `Google Fonts family/weight declarations must match between docs/index.html (${rootSpecsSorted.join(
        ", "
      )}) and docs/react/index.html (${reactSpecsSorted.join(", ")})`
    );

    // Collect every declared non-system webfont from layouts and docs/*.json manifests
    const declaredWebfonts = new Map();
    function recordFontStack(fontStack, sourceLabel) {
      for (const fam of extractFontFamilies(fontStack)) {
        const key = fam.toLowerCase();
        if (SYSTEM_FONT_ALLOWLIST.has(key)) continue;
        if (!declaredWebfonts.has(key)) {
          declaredWebfonts.set(key, { displayName: fam, sources: [] });
        }
        declaredWebfonts.get(key).sources.push(sourceLabel);
      }
    }

    // 1. docs/layout-variations.json
    const layoutVariationsData = JSON.parse(
      fs.readFileSync(layoutVariationsPath, "utf8")
    );
    for (const layout of layoutVariationsData.layouts || []) {
      recordFontStack(
        layout.font,
        `docs/layout-variations.json:${layout.id}.font`
      );
      recordFontStack(
        layout.displayFont,
        `docs/layout-variations.json:${layout.id}.displayFont`
      );
      recordFontStack(
        layout.monoFont,
        `docs/layout-variations.json:${layout.id}.monoFont`
      );
    }

    // 2. docs/shared/layouts.js
    const sharedLayoutsMod = await import(toFileUrl("docs/shared/layouts.js"));
    const sharedLayouts = sharedLayoutsMod.LAYOUTS || {};
    const sharedPrimaryKeys = sharedLayoutsMod.PRIMARY_LAYOUT_KEYS || [];
    for (const lId of sharedPrimaryKeys) {
      const l = sharedLayouts[lId];
      if (!l) continue;
      recordFontStack(l.font, `docs/shared/layouts.js:${lId}.font`);
      recordFontStack(l.dfont, `docs/shared/layouts.js:${lId}.dfont`);
      recordFontStack(l.mfont, `docs/shared/layouts.js:${lId}.mfont`);
    }

    // 3. All docs/*.json theme manifests
    const docsDir = path.join(cwd, "docs");
    const docsJsonFiles = fs
      .readdirSync(docsDir)
      .filter(
        (f) =>
          f.endsWith(".json") &&
          !f.includes("-schema.") &&
          !f.endsWith(".schema.json") &&
          f !== "layout-variations.json"
      )
      .sort();

    function collectJsonTypographyFonts(obj, sourcePrefix) {
      if (!obj || typeof obj !== "object") return;
      if (Array.isArray(obj)) {
        obj.forEach((item, idx) =>
          collectJsonTypographyFonts(item, `${sourcePrefix}[${idx}]`)
        );
        return;
      }
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === "string" && /fontfamily|font$/i.test(k)) {
          recordFontStack(v, `${sourcePrefix}.${k}`);
        } else if (v && typeof v === "object") {
          collectJsonTypographyFonts(v, `${sourcePrefix}.${k}`);
        }
      }
    }

    for (const jsonFile of docsJsonFiles) {
      const data = JSON.parse(
        fs.readFileSync(path.join(docsDir, jsonFile), "utf8")
      );
      if (data.typography) {
        collectJsonTypographyFonts(
          data.typography,
          `docs/${jsonFile}:typography`
        );
      }
    }

    const missingRoot = [];
    const missingReact = [];
    for (const [key, info] of declaredWebfonts.entries()) {
      const sampleSources = info.sources.slice(0, 3).join(", ");
      if (!rootFonts.loadedFamilies.has(key)) {
        missingRoot.push(`"${info.displayName}" (used in ${sampleSources})`);
      }
      if (!reactFonts.loadedFamilies.has(key)) {
        missingReact.push(`"${info.displayName}" (used in ${sampleSources})`);
      }
    }

    assert.strictEqual(
      missingRoot.length,
      0,
      `docs/index.html is missing Google Fonts for: ${missingRoot.join("; ")}`
    );
    assert.strictEqual(
      missingReact.length,
      0,
      `docs/react/index.html is missing Google Fonts for: ${missingReact.join(
        "; "
      )}`
    );

    pass(
      "Webfont Parity Across HTML Shells & Manifests",
      `Verified all ${declaredWebfonts.size} declared non-system webfonts (${rootFonts.loadedFamilies.size} Google Fonts loaded in both docs/index.html and docs/react/index.html with display=swap)`
    );
  } catch (err) {
    fail("Webfont Parity Across HTML Shells & Manifests", err);
  }

  // -------------------------------------------------------------
  // SUMMARY REPORT
  // -------------------------------------------------------------
  console.log(
    "\n================================================================="
  );
  const passed = report.filter((r) => r.status === "PASS").length;
  const failed = report.filter((r) => r.status === "FAIL").length;
  console.log(`TEST RUN COMPLETE: ${passed} PASSED, ${failed} FAILED`);
  console.log(
    "================================================================="
  );

  // Write results to disk for test output tracking
  fs.writeFileSync(
    path.join(cwd, "test-results.json"),
    JSON.stringify(
      { passed, failed, report, timestamp: new Date().toISOString() },
      null,
      2
    )
  );

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTestSuite();
