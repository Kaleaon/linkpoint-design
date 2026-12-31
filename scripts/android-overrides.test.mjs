import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  applyOverrides,
  difference,
  findRedundantOverrides,
  overlay,
  validateOverrides,
} from "./android-overrides.mjs";
import {
  exportAndroidTokens,
  loadAndroidOverrides,
  serializeAndroidTokenBundle,
  validateAndroidTokenBundle,
} from "./export-android-tokens.mjs";
import {
  computeOverridesFromBundles,
  mergeIconRegistry,
} from "./sync-android.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

describe("Android design token overrides", () => {
  it("computes minimal recursive diffs and overlays them without mutating inputs", () => {
    const base = {
      a: 1,
      nested: { x: 10, y: 20, keep: "same" },
      arr: [1, 2, 3],
    };
    const android = {
      a: 1,
      nested: { x: 10, y: 99, keep: "same", added: "#AABBCC" },
      arr: [1, 2, 4],
    };

    const diff = difference(base, android);
    assert.deepEqual(diff, {
      nested: { y: 99, added: "#AABBCC" },
      arr: [1, 2, 4],
    });
    assert.equal(difference(base, structuredClone(base)), undefined);

    const merged = overlay(base, diff);
    assert.deepEqual(merged, android);
    assert.equal(base.nested.y, 20, "base must not be mutated by overlay");
  });

  it("guards against prototype pollution via __proto__, constructor, and prototype keys", () => {
    const malicious = JSON.parse(
      '{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"prototype":{"polluted":true},"safe":42}'
    );
    const merged = overlay({ safe: 1 }, malicious);
    assert.equal(merged.safe, 42);
    assert.equal({}.polluted, undefined);
    assert.equal(merged.polluted, undefined);
    assert.equal(
      Object.prototype.hasOwnProperty.call(merged, "__proto__"),
      false
    );
    assert.equal(
      Object.prototype.hasOwnProperty.call(merged, "constructor"),
      false
    );
    assert.equal(
      Object.prototype.hasOwnProperty.call(merged, "prototype"),
      false
    );
  });

  it("applies overrides keyed by canonicalId across reordered palettes and throws on unknown IDs", () => {
    const payload = {
      desktopAdaptation: { windowChrome: { titleBarHeightDp: 26 } },
      layoutAliases: { sweep: "lcars" },
      paletteAliases: { pipboy: "pipboy_green" },
      layouts: [
        { canonicalId: "terminal", borderWidthDp: 1 },
        { canonicalId: "lcars", borderWidthDp: 0 },
      ],
      palettes: [
        {
          canonicalId: "win95_classic",
          desktopAdaptation: { windowChrome: { titleBarHeightDp: 28 } },
        },
        {
          canonicalId: "aero_aurora",
          desktopAdaptation: { windowChrome: { headerStyle: "STANDARD" } },
        },
      ],
    };

    // Apply overrides in reverse order relative to payload.palettes
    const overrides = {
      desktopAdaptation: { windowChrome: { titleBarHeightDp: 30 } },
      layoutAliases: { custom: "terminal" },
      paletteAliases: { custom_pal: "aero_aurora" },
      layouts: {
        lcars: { borderWidthDp: 2 },
      },
      palettes: {
        aero_aurora: {
          desktopAdaptation: { windowChrome: { headerStyle: "GLASS" } },
        },
        win95_classic: {
          desktopAdaptation: { windowChrome: { titleBarHeightDp: 32 } },
        },
      },
    };

    const applied = applyOverrides(payload, overrides);
    assert.deepEqual(
      applied.palettes.map((p) => p.canonicalId),
      ["win95_classic", "aero_aurora"],
      "Palette order from base payload must be preserved"
    );
    assert.equal(applied.desktopAdaptation.windowChrome.titleBarHeightDp, 30);
    assert.equal(applied.layoutAliases.custom, "terminal");
    assert.equal(applied.paletteAliases.custom_pal, "aero_aurora");
    assert.equal(applied.layouts[1].borderWidthDp, 2);
    assert.equal(
      applied.palettes[0].desktopAdaptation.windowChrome.titleBarHeightDp,
      32
    );
    assert.equal(
      applied.palettes[1].desktopAdaptation.windowChrome.headerStyle,
      "GLASS"
    );

    assert.throws(
      () =>
        applyOverrides(payload, {
          palettes: { nonexistent_palette: { name: "Nope" } },
        }),
      /Unknown palette canonicalId/
    );

    assert.throws(
      () =>
        applyOverrides(payload, {
          layouts: { nonexistent_layout: { borderWidthDp: 4 } },
        }),
      /Unknown layout canonicalId/
    );
  });

  it("retains Design-only icons when merging icon-registry.v1.json on promote", () => {
    const designRegistry = {
      icons: [
        { key: "nav.home", lucide: "home" },
        { key: "design.only_icon", lucide: "sparkles" },
      ],
      androidSystemDrawables: [{ resourceName: "ic_launcher_foreground" }],
    };
    const androidRegistry = {
      icons: [
        { key: "nav.home", lucide: "home" },
        { key: "android.new_icon", lucide: "zap" },
      ],
      androidSystemDrawables: [{ resourceName: "ic_launcher_foreground" }],
    };
    const { merged, retainedDesignIconCount } = mergeIconRegistry(
      designRegistry,
      androidRegistry
    );
    assert.equal(retainedDesignIconCount, 1);
    assert.deepEqual(
      merged.icons.map((i) => i.key),
      ["nav.home", "android.new_icon", "design.only_icon"]
    );
  });

  it("exports schema v6 bundle with Android overrides and rejects invalid colorScheme colors", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    const validation = validateAndroidTokenBundle(bundle);
    assert.equal(
      validation.valid,
      true,
      `Schema v6 validation errors:\n${validation.errors.join("\n")}`
    );

    // All 64 palettes carry Material 3 colorScheme overrides
    const withColorScheme = bundle.palettes.filter(
      (p) => p.colorScheme && typeof p.colorScheme === "object"
    );
    assert.equal(withColorScheme.length, 64);

    // aero_aurora GLASS header preserved
    const aeroAurora = bundle.palettes.find(
      (p) => p.canonicalId === "aero_aurora"
    );
    assert.ok(aeroAurora, "Missing aero_aurora palette");
    assert.equal(
      aeroAurora.desktopAdaptation.windowChrome.headerStyle,
      "GLASS"
    );

    // win95_classic 32dp titleBarHeightDp and 0 blurRadiusDp shadow preserved
    const win95Classic = bundle.palettes.find(
      (p) => p.canonicalId === "win95_classic"
    );
    assert.ok(win95Classic, "Missing win95_classic palette");
    assert.equal(
      win95Classic.desktopAdaptation.windowChrome.titleBarHeightDp,
      32
    );
    assert.equal(
      win95Classic.desktopAdaptation.windowChrome.shadow.blurRadiusDp,
      0
    );

    // Base export without Android overrides omits Android-side desktopAdaptation overrides
    const baseBundle = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      includeAndroidOverrides: false,
    });
    const baseAeroAurora = baseBundle.palettes.find(
      (p) => p.canonicalId === "aero_aurora"
    );
    // Canonical aero-aurora desktopAdaptation is GLASS since the Frutiger
    // Aero alignment (#246), so the base export carries it without overrides.
    assert.equal(
      baseAeroAurora.desktopAdaptation.windowChrome.headerStyle,
      "GLASS",
      "Base export must carry canonical aero_aurora GLASS headerStyle"
    );
    const baseWin95Classic = baseBundle.palettes.find(
      (p) => p.canonicalId === "win95_classic"
    );
    // Canonical win95-classic titleBarHeight is 32 since the retro-os
    // alignment (#249), so the base export carries it without overrides.
    assert.equal(
      baseWin95Classic.desktopAdaptation.windowChrome.titleBarHeightDp,
      32,
      "Base export must carry canonical win95_classic 32dp titleBarHeightDp"
    );

    // Invalid hex color in colorScheme must be rejected by schema v6
    const invalidColorBundle = structuredClone(bundle);
    invalidColorBundle.palettes[0].colorScheme.outline = "not-a-hex-color";
    const invalidResult = validateAndroidTokenBundle(invalidColorBundle);
    assert.equal(
      invalidResult.valid,
      false,
      "Expected schema v6 to reject invalid colorScheme hex color"
    );
  });

  it("rejects redundant no-op overrides, empty override containers, unknown IDs, and unused exceptions", () => {
    const basePayload = {
      desktopAdaptation: { windowChrome: { titleBarHeightDp: 26 } },
      layoutAliases: { sweep: "lcars" },
      paletteAliases: { pipboy: "pipboy_green" },
      layouts: [{ canonicalId: "terminal", borderWidthDp: 1 }],
      palettes: [
        {
          canonicalId: "ink",
          colors: { surf2: "#1B2A2D" },
          colorScheme: {
            surfaceVariant: "#1B2A2D",
            outline: "#6E8D82",
          },
        },
      ],
    };

    // Valid non-redundant override passes
    const validOverride = {
      schemaVersion: 6,
      palettes: {
        ink: {
          colorScheme: {
            outline: "#779988",
          },
        },
      },
    };
    assert.deepEqual(findRedundantOverrides(basePayload, validOverride), []);
    assert.equal(validateOverrides(basePayload, validOverride).valid, true);

    // Redundant leaf matching base value fails
    const redundantLeaf = {
      schemaVersion: 6,
      palettes: {
        ink: {
          colorScheme: {
            surfaceVariant: "#1B2A2D",
          },
        },
      },
    };
    const redundantRes = validateOverrides(basePayload, redundantLeaf);
    assert.equal(redundantRes.valid, false);
    assert.ok(
      redundantRes.errors.some((e) =>
        e.includes("palettes.ink.colorScheme.surfaceVariant")
      ),
      `Expected error naming palettes.ink.colorScheme.surfaceVariant, got: ${redundantRes.errors.join(
        "; "
      )}`
    );

    // Empty override containers fail
    assert.equal(validateOverrides(basePayload, { palettes: {} }).valid, false);
    assert.equal(
      validateOverrides(basePayload, { palettes: { ink: {} } }).valid,
      false
    );
    assert.equal(
      validateOverrides(basePayload, { palettes: { ink: { colorScheme: {} } } })
        .valid,
      false
    );

    // Unknown canonical IDs fail
    assert.equal(
      validateOverrides(basePayload, {
        palettes: { nonexistent: { colorScheme: { outline: "#112233" } } },
      }).valid,
      false
    );
    assert.equal(
      validateOverrides(basePayload, {
        layouts: { nonexistent: { borderWidthDp: 2 } },
      }).valid,
      false
    );

    // Unused or blank surfaceVariantExceptions fail
    assert.equal(
      validateOverrides(basePayload, {
        surfaceVariantExceptions: {
          ink: "Documented exception without matching override",
        },
      }).valid,
      false
    );
    assert.equal(
      validateOverrides(basePayload, {
        palettes: {
          ink: { colorScheme: { surfaceVariant: "#112233" } },
        },
        surfaceVariantExceptions: {
          ink: "   ",
        },
      }).valid,
      false
    );

    // Valid documented surfaceVariantException passes override validation
    assert.equal(
      validateOverrides(basePayload, {
        palettes: {
          ink: { colorScheme: { surfaceVariant: "#112233" } },
        },
        surfaceVariantExceptions: {
          ink: "Reviewed Android elevation contrast adjustment",
        },
      }).valid,
      true
    );
  });

  it("keeps docs/shared/android-overrides.json free of redundant overrides and byte-for-byte equal to base export", async () => {
    const fixedCommit = "0123456789abcdef0123456789abcdef01234567";
    const baseBundle = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
      includeAndroidOverrides: false,
    });
    const defaultBundle = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
      includeAndroidOverrides: true,
    });
    const overrides = loadAndroidOverrides(REPO_ROOT);

    assert.ok(
      overrides,
      "Expected docs/shared/android-overrides.json to exist"
    );
    assert.equal(overrides.schemaVersion, 6);
    assert.equal(
      Object.prototype.hasOwnProperty.call(overrides, "palettes"),
      false,
      "Expected pruned docs/shared/android-overrides.json to omit empty palettes map"
    );

    const overrideCheck = validateOverrides(baseBundle, overrides);
    assert.equal(
      overrideCheck.valid,
      true,
      `Redundant override errors:\n${overrideCheck.errors.join("\n")}`
    );

    assert.equal(
      defaultBundle.contentHash,
      baseBundle.contentHash,
      "Default export contentHash must match base export when no active overrides exist"
    );
    assert.equal(
      serializeAndroidTokenBundle(defaultBundle),
      serializeAndroidTokenBundle(baseBundle),
      "Default export must match base export byte-for-byte when no active overrides exist"
    );

    // computeOverridesFromBundles omits redundant entries and produces clean minimal diffs
    const computedNoDiff = computeOverridesFromBundles(baseBundle, baseBundle);
    assert.equal(
      Object.prototype.hasOwnProperty.call(computedNoDiff, "palettes"),
      false
    );
    assert.equal(validateOverrides(baseBundle, computedNoDiff).valid, true);
  });
});
