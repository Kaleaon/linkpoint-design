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

  it("validates the live repository with zero errors across 14 layouts and 45 palettes", async () => {
    const result = await validateV2Contracts(REPO_ROOT);
    assert.equal(
      result.valid,
      true,
      `Unexpected errors:\n${result.errors.join("\n")}`
    );
    assert.equal(result.counts.layouts, 14);
    assert.equal(result.counts.palettes, 45);
    assert.equal(result.counts.vanillaFiles, 14);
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
});
