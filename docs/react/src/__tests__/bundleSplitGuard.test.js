import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const HOSTED_ASSETS_DIR = path.resolve(__dirname, "../../../app/assets");
const APP_ENTRY_PATH = path.join(HOSTED_ASSETS_DIR, "app.js");

const LAZY_SCREEN_NAMES = [
  "Radar",
  "Map",
  "World3D",
  "Inventory",
  "Profile",
  "Login",
  "Search",
  "OfflineGrid",
  "GridConsole",
  "Outfits",
  "Parcel",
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
  "MoreHub",
  "ContactsScreen",
  "AssetBlacklist",
  "Destinations",
  "RoutinesAndRules",
  "Gestures",
  "AssetUpload",
  "Controls",
  "Sound",
  "Calendar",
  "McpAgent",
  "HelpGridStatus",
  "ReportAbuse",
  "DeveloperSettings",
];

describe("Hosted bundle split and entry contract guard", () => {
  it("keeps stable entry assets and hashes split vendor/screen chunks", () => {
    const files = fs.readdirSync(HOSTED_ASSETS_DIR);
    expect(files).toContain("app.js");
    expect(files).toContain("index.css");
    expect(files).not.toContain("screens.js");
    expect(files).not.toContain("lucide-vendor.js");

    const lucideChunk = files.find((f) =>
      /^lucide-vendor-[A-Za-z0-9_-]+\.js$/.test(f)
    );
    expect(lucideChunk).toBeDefined();

    const lucideSize = fs.statSync(
      path.join(HOSTED_ASSETS_DIR, lucideChunk)
    ).size;
    expect(lucideSize).toBeLessThan(120 * 1024);
  });

  it("lazy-loads the 35 non-default screens via dynamic import() instead of static imports", () => {
    const appSrc = fs.readFileSync(APP_ENTRY_PATH, "utf8");

    // Static top-level imports should not include any lazy screen chunk or monolithic screens.js
    const staticImports = [
      ...appSrc.matchAll(
        /import\s*(?:[^;"']+\s+from\s*)?["'](\.\/[^"']+)["']/g
      ),
    ].map((m) => m[1]);
    expect(staticImports.some((imp) => /screens\.js$/.test(imp))).toBe(false);
    for (const screenName of LAZY_SCREEN_NAMES) {
      expect(
        staticImports.some((imp) =>
          new RegExp(`/${screenName}-[A-Za-z0-9_-]+\\.js$`).test(imp)
        ),
        `Expected ${screenName} not to be statically imported by app.js`
      ).toBe(false);
    }

    // Dynamic imports should exist for each of the 35 lazy screens
    const dynamicImports = [
      ...appSrc.matchAll(/import\(\s*["'](\.\/[^"']+)["']\s*\)/g),
    ].map((m) => m[1]);
    for (const screenName of LAZY_SCREEN_NAMES) {
      expect(
        dynamicImports.some((imp) =>
          new RegExp(`/${screenName}-[A-Za-z0-9_-]+\\.js$`).test(imp)
        ),
        `Expected ${screenName} to be dynamically imported by app.js`
      ).toBe(true);
    }
  });
});
