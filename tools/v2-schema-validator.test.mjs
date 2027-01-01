import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  classifyDensityProfile,
  validateJsonAgainstSchema,
  validateV2Contracts,
} from "./v2-schema-validator.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function makeTempDocsRepo() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "linkpoint-v2-test-"));
  const docsDest = path.join(tmpRoot, "docs");
  fs.mkdirSync(docsDest, { recursive: true });
  for (const entry of fs.readdirSync(path.join(REPO_ROOT, "docs"), {
    withFileTypes: true,
  })) {
    if (
      entry.isFile() &&
      (entry.name.endsWith(".json") || entry.name.endsWith(".js"))
    ) {
      fs.copyFileSync(
        path.join(REPO_ROOT, "docs", entry.name),
        path.join(docsDest, entry.name)
      );
    }
  }
  copyDirRecursive(
    path.join(REPO_ROOT, "docs", "react", "src", "theme"),
    path.join(docsDest, "react", "src", "theme")
  );
  copyDirRecursive(
    path.join(REPO_ROOT, "docs", "shared"),
    path.join(docsDest, "shared")
  );
  return tmpRoot;
}

describe("v2 schema and density parity validator", () => {
  it("classifies pad/gap pairs monotonically across COMPACT, STANDARD, and COMFORTABLE", () => {
    assert.equal(classifyDensityProfile(8, 4), "COMPACT");
    assert.equal(classifyDensityProfile(11, 0), "COMPACT");
    assert.equal(classifyDensityProfile(14, 2), "COMPACT");
    assert.equal(classifyDensityProfile(12, 8), "STANDARD");
    assert.equal(classifyDensityProfile(12, 10), "STANDARD");
    assert.equal(classifyDensityProfile(14, 10), "COMFORTABLE");
    assert.equal(classifyDensityProfile(16, 16), "COMFORTABLE");
  });

  it("validates the live repository with zero errors across 21 layouts and 64 palettes", async () => {
    const result = await validateV2Contracts(REPO_ROOT);
    assert.equal(
      result.valid,
      true,
      `Unexpected errors:\n${result.errors.join("\n")}`
    );
    assert.equal(result.counts.layouts, 21);
    assert.equal(result.counts.palettes, 64);
    assert.equal(result.counts.sharedLayouts, 21);
  });

  it("fails when a deliberate density inversion is introduced", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const lvPath = path.join(tmpRoot, "docs", "layout-variations.json");
      const lv = JSON.parse(fs.readFileSync(lvPath, "utf8"));
      const swiss = lv.layouts.find((l) => l.id === "swiss");
      swiss.densityProfile = "COMPACT";
      fs.writeFileSync(lvPath, JSON.stringify(lv, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("densityParity[swiss]")),
        `Expected densityParity[swiss] error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a required schema field is missing from layout-variations.json", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const lvPath = path.join(tmpRoot, "docs", "layout-variations.json");
      const lv = JSON.parse(fs.readFileSync(lvPath, "utf8"));
      delete lv.layouts[0].navModel;
      fs.writeFileSync(lvPath, JSON.stringify(lv, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes('missing required property "navModel"')
        ),
        `Expected missing navModel error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a palette JSON is missing a required field or fails palette-schema.v2.json", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const palPath = path.join(tmpRoot, "docs", "lcars.json");
      const pal = JSON.parse(fs.readFileSync(palPath, "utf8"));
      delete pal.colorScheme.primary;
      fs.writeFileSync(palPath, JSON.stringify(pal, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/lcars.json") &&
            e.includes('missing required property "primary"')
        ),
        `Expected missing primary error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when two layouts share an identical 7-tuple in layout-variations.json", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const lvPath = path.join(tmpRoot, "docs", "layout-variations.json");
      const lv = JSON.parse(fs.readFileSync(lvPath, "utf8"));
      const pipboy = lv.layouts.find((l) => l.id === "pipboy");
      pipboy.cardLook = "box";
      fs.writeFileSync(lvPath, JSON.stringify(lv, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("structuralUniqueness[pipboy]")),
        `Expected structuralUniqueness[pipboy] error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("rejects additionalProperties and invalid patterns in validateJsonAgainstSchema", () => {
    const schema = {
      type: "object",
      additionalProperties: false,
      required: ["id"],
      properties: {
        id: { type: "string", pattern: "^[a-z]+$" },
      },
    };
    assert.equal(validateJsonAgainstSchema({ id: "abc" }, schema).length, 0);
    assert.ok(validateJsonAgainstSchema({ id: "ABC" }, schema).length > 0);
    assert.ok(
      validateJsonAgainstSchema({ id: "abc", extra: 1 }, schema).length > 0
    );
  });

  it("fails when a glass-tagged manifest omits effects.blur or effects.overlays", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const palPath = path.join(tmpRoot, "docs", "liquid-glass.json");
      const pal = JSON.parse(fs.readFileSync(palPath, "utf8"));
      delete pal.effects.blur;
      delete pal.effects.overlays;
      fs.writeFileSync(palPath, JSON.stringify(pal, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/liquid-glass.json") &&
            e.includes("manifestCoherence[glass-effects]") &&
            e.includes("effects.blur")
        ),
        `Expected missing glass blur error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/liquid-glass.json") &&
            e.includes("manifestCoherence[glass-effects]") &&
            e.includes("effects.overlays")
        ),
        `Expected missing glass overlays error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a daylight non-terminal manifest uses headerStyle terminal-bar", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const palPath = path.join(tmpRoot, "docs", "bauhaus.json");
      const pal = JSON.parse(fs.readFileSync(palPath, "utf8"));
      pal.adaptation.desktopAdaptation.windowChrome.headerStyle =
        "terminal-bar";
      fs.writeFileSync(palPath, JSON.stringify(pal, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/bauhaus.json") &&
            e.includes("manifestCoherence[terminal-bar]")
        ),
        `Expected terminal-bar coherence error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a non-LCARS manifest enables showElbowBar", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const palPath = path.join(tmpRoot, "docs", "paper-ink.json");
      const pal = JSON.parse(fs.readFileSync(palPath, "utf8"));
      pal.adaptation.desktopAdaptation.sweep.showElbowBar = true;
      fs.writeFileSync(palPath, JSON.stringify(pal, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/paper-ink.json") &&
            e.includes("manifestCoherence[showElbowBar]")
        ),
        `Expected showElbowBar coherence error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when an LCARS or Metro sibling diverges from its anchor manifest", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const lcarsPath = path.join(tmpRoot, "docs", "lcars-blue.json");
      const lcars = JSON.parse(fs.readFileSync(lcarsPath, "utf8"));
      lcars.adaptation.desktopAdaptation.sweep.elbowWidth = 30;
      fs.writeFileSync(lcarsPath, JSON.stringify(lcars, null, 2));

      const metroPath = path.join(tmpRoot, "docs", "metro-cyan.json");
      const metro = JSON.parse(fs.readFileSync(metroPath, "utf8"));
      delete metro.adaptation.icons;
      fs.writeFileSync(metroPath, JSON.stringify(metro, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/lcars-blue.json") &&
            e.includes("manifestCoherence[sibling-parity:lcars]") &&
            e.includes("adaptation.desktopAdaptation")
        ),
        `Expected LCARS sibling parity error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/metro-cyan.json") &&
            e.includes("manifestCoherence[sibling-parity:metro]") &&
            e.includes("adaptation.icons")
        ),
        `Expected Metro sibling parity error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when retro-os omits directional 3D bevel componentOverrides", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const palPath = path.join(tmpRoot, "docs", "retro-os.json");
      const pal = JSON.parse(fs.readFileSync(palPath, "utf8"));
      delete pal.adaptation.componentOverrides;
      fs.writeFileSync(palPath, JSON.stringify(pal, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/retro-os.json") &&
            e.includes("manifestCoherence[retro-os-bevels]")
        ),
        `Expected retro-os-bevels error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when metadata.family is missing, invalid, or violates darkMode invariant", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const metroPath = path.join(tmpRoot, "docs", "windows-phone-metro.json");
      const metro = JSON.parse(fs.readFileSync(metroPath, "utf8"));
      delete metro.metadata.family;
      fs.writeFileSync(metroPath, JSON.stringify(metro, null, 2));

      const noirPath = path.join(tmpRoot, "docs", "neo-noir-neon.json");
      const noir = JSON.parse(fs.readFileSync(noirPath, "utf8"));
      noir.metadata.family = "UNKNOWN FAMILY";
      fs.writeFileSync(noirPath, JSON.stringify(noir, null, 2));

      const paperPath = path.join(tmpRoot, "docs", "paper-ink.json");
      const paper = JSON.parse(fs.readFileSync(paperPath, "utf8"));
      paper.metadata.family = "MODERN DARK";
      fs.writeFileSync(paperPath, JSON.stringify(paper, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/windows-phone-metro.json") &&
            e.includes('missing required property "family"')
        ),
        `Expected missing family error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/neo-noir-neon.json") && e.includes("not in enum")
        ),
        `Expected invalid family enum error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/paper-ink.json") &&
            e.includes("manifestCoherence[family-mode]")
        ),
        `Expected family-mode error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a light palette omits dark mappings or falls back to linkpoint-cobalt", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const bauhausPath = path.join(tmpRoot, "docs", "bauhaus.json");
      const bauhaus = JSON.parse(fs.readFileSync(bauhausPath, "utf8"));
      bauhaus.adaptation.wearableAdaptation.darkCounterpartId = null;
      bauhaus.adaptation.wearableAdaptation.derivedDarkTokens = null;
      fs.writeFileSync(bauhausPath, JSON.stringify(bauhaus, null, 2));

      const solarpunkPath = path.join(tmpRoot, "docs", "solarpunk-civic.json");
      const solarpunk = JSON.parse(fs.readFileSync(solarpunkPath, "utf8"));
      solarpunk.adaptation.wearableAdaptation.darkCounterpartId =
        "linkpoint-cobalt";
      solarpunk.adaptation.wearableAdaptation.derivedDarkTokens = null;
      fs.writeFileSync(solarpunkPath, JSON.stringify(solarpunk, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/bauhaus.json") &&
            e.includes("wearableAdaptation[light-mapping]")
        ),
        `Expected missing light-mapping error for bauhaus, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/solarpunk-civic.json") &&
            e.includes("linkpoint-cobalt")
        ),
        `Expected forbidden linkpoint-cobalt fallback error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when wearable ambientAod violates luminance ratio or WCAG 4.5:1 contrast", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const palPath = path.join(tmpRoot, "docs", "win95-classic.json");
      const pal = JSON.parse(fs.readFileSync(palPath, "utf8"));
      pal.adaptation.wearableAdaptation.ambientAod.maxOnPixelRatio = 0.25;
      pal.adaptation.wearableAdaptation.ambientAod.textHex = "#FFFFFF";
      pal.adaptation.wearableAdaptation.ambientAod.accentHex = "#222222";
      fs.writeFileSync(palPath, JSON.stringify(pal, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/win95-classic.json") &&
            e.includes("maxOnPixelRatio")
        ),
        `Expected maxOnPixelRatio error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/win95-classic.json") &&
            e.includes("textHex") &&
            e.includes("maxLuminance")
        ),
        `Expected textHex luminance cap error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/win95-classic.json") &&
            e.includes("accentHex") &&
            e.includes("4.5:1")
        ),
        `Expected accentHex contrast error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a palette violates pure-black OLED canvas or surface elevation bounds", async () => {
    const tmpRoot = makeTempDocsRepo();
    try {
      const palPath = path.join(tmpRoot, "docs", "linkpoint-cobalt.json");
      const pal = JSON.parse(fs.readFileSync(palPath, "utf8"));
      pal.adaptation.wearableAdaptation.oledCanvas = "#101010";
      pal.adaptation.wearableAdaptation.derivedDarkTokens.surface = "#808080";
      fs.writeFileSync(palPath, JSON.stringify(pal, null, 2));

      const result = await validateV2Contracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/linkpoint-cobalt.json") && e.includes("oledCanvas")
        ),
        `Expected oledCanvas error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/linkpoint-cobalt.json") &&
            e.includes("surfaceElevationBounds.maxLuminance")
        ),
        `Expected surface luminance bound error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
