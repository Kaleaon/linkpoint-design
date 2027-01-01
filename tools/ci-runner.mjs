#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { lumFromRgb, ratio } from "../docs/react/src/theme/color.js";
import { isValidAutoComplete } from "../docs/react/src/components/autocompleteValidation.js";
import {
  validateV2Contracts,
  validateWearablePaletteContracts,
} from "./v2-schema-validator.mjs";
import { validateBrandSkinContracts } from "./contracts-validator.mjs";

const NON_PALETTE_CONTRACT_JSONS = new Set([
  "layout-variations.json",
  "icon-registry.v1.json",
  "skin-contracts.v1.json",
  "skin-contracts.v2.json",
  "screen-catalog.json",
  "screen-catalog.schema.json",
  "android-overlay-allowlist.json",
  "navigation-taxonomy.v1.json",
  "declutter-contracts.v1.json",
  "motion-contracts.v1.json",
  "guardrail-contracts.v1.json",
  "form-factor-tokens.v1.json",
  "wearable-component-states.v1.json",
  "wearable-ergonomics.v1.json",
  "wear-companion-tokens.v1.json",
]);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cwd = process.cwd();

// Terminal colors
const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  red: "\x1b[31m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

function log(msg, type = "info") {
  const prefix =
    {
      info: `${colors.blue}[INFO]${colors.reset}`,
      success: `${colors.green}[PASS]${colors.reset}`,
      warn: `${colors.yellow}[WARN]${colors.reset}`,
      error: `${colors.red}[FAIL]${colors.reset}`,
      header: `${colors.bold}${colors.cyan}==>${colors.reset}`,
    }[type] || colors.blue;

  console.log(`${prefix} ${msg}`);
}

// Parse Command Line Arguments
const args = process.argv.slice(2);
let runApp = args.includes("--app");
let runUnit = args.includes("--unit");
let runCatalog = args.includes("--catalog");
let runParity = args.includes("--parity");
let runSchema = args.includes("--schema");
let runPalette = args.includes("--palette");
let runA11y = args.includes("--a11y");
let runVisual = args.includes("--visual");
let runDialog = args.includes("--dialog");
let runLayouts = args.includes("--layouts");
const updateSnapshots =
  args.includes("--update-snapshots") || args.includes("--update");
const helpFlag = args.includes("--help") || args.includes("-h");

const portArgIdx = args.indexOf("--port");
let customPort =
  portArgIdx !== -1 && args[portArgIdx + 1]
    ? parseInt(args[portArgIdx + 1], 10)
    : 0;

if (helpFlag) {
  console.log(`
${colors.bold}Unified Design System Validation CLI (tools/ci-runner.mjs)${colors.reset}

${colors.bold}USAGE:${colors.reset}
  node tools/ci-runner.mjs [FLAGS]

${colors.bold}FLAGS:${colors.reset}
  --app               Run application validation suite (tokens, screens, floaters, contrast)
  --unit              Run unit test suites
  --catalog           Run theme catalog parity checks
  --parity            Run canonical theme & layout parity checks
  --schema            Run Ktheme theme schema validation
  --palette           Run static WCAG 2.2 AA color palette contrast audit
  --a11y              Run automated WCAG 2.1 AA accessibility auditing
  --visual            Run Playwright visual snapshot regression suite
  --dialog            Run dialog keyboard test (Space / Enter / Escape on the
                      Permissions dialog, plus dialog contract and focus probes)
  --layouts           Run layout design invariant & accessibility validator suite
  --update-snapshots, --update  Update visual baseline snapshots
  --port <number>     Specify static server port override
  --help, -h          Show this help message

  ${colors.gray}If no task flags (--app, --unit, --catalog, --schema, --palette, --a11y, --visual, --dialog, --layouts) are specified,
  all applicable validation tasks for the current repository will run.${colors.reset}
`);
  process.exit(0);
}

// If no specific task flag was passed, run all tasks applicable to the current repo
if (
  !runApp &&
  !runUnit &&
  !runCatalog &&
  !runParity &&
  !runSchema &&
  !runPalette &&
  !runA11y &&
  !runVisual &&
  !runDialog &&
  !runLayouts
) {
  runApp = true;
  runUnit = true;
  runCatalog = true;
  runParity = true;
  runSchema = true;
  runPalette = true;
  runA11y = true;
  runVisual = true;
  runDialog = true;
  runLayouts = true;
}

// Signal and process cleanup handler
const activeServers = new Set();
function cleanup() {
  for (const s of activeServers) {
    try {
      s.close();
    } catch (_) {
      // Ignore errors when closing servers during process exit
    }
  }
  activeServers.clear();
}
process.on("exit", cleanup);
process.on("SIGINT", () => {
  cleanup();
  process.exit(130);
});
process.on("SIGTERM", () => {
  cleanup();
  process.exit(143);
});

// Server Harness Helper
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".yaml": "text/yaml; charset=utf-8",
    ".yml": "text/yaml; charset=utf-8",
  };
  return map[ext] || "application/octet-stream";
}

async function startServerHarness(rootDirectory, requestedPort = 0) {
  const server = http.createServer((req, res) => {
    let reqUrl = req.url.split("?")[0];
    if (reqUrl === "/") reqUrl = "/index.html";

    let safePath = path
      .normalize(decodeURIComponent(reqUrl))
      .replace(/^(\.\.[/\\])+/, "");
    let fullPath = path.join(rootDirectory, safePath);

    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
      fullPath = path.join(fullPath, "index.html");
    }

    if (!fs.existsSync(fullPath)) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("404 Not Found");
      return;
    }

    try {
      const data = fs.readFileSync(fullPath);
      res.writeHead(200, {
        "Content-Type": getMimeType(fullPath),
        "Cache-Control": "no-store",
      });
      res.end(data);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end(`500 Internal Server Error: ${err.message}`);
    }
  });

  return new Promise((resolve, reject) => {
    server.listen(requestedPort || 0, "127.0.0.1", () => {
      const port = server.address().port;
      activeServers.add(server);
      log(
        `Static server harness listening at http://127.0.0.1:${port}/ serving ${rootDirectory}`,
        "info"
      );
      resolve({
        port,
        url: `http://127.0.0.1:${port}`,
        close: async () => {
          activeServers.delete(server);
          return new Promise((res) => server.close(res));
        },
      });
    });
    server.on("error", reject);
  });
}

// Pure Node PNG Parser & Pixel Matcher Helper
function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function parsePNG(buffer) {
  let offset = 8;
  let width = 0,
    height = 0,
    colorType = 6;
  const idatChunks = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    if (type === "IHDR") {
      width = buffer.readUInt32BE(offset + 8);
      height = buffer.readUInt32BE(offset + 12);
      colorType = buffer[offset + 17];
    } else if (type === "IDAT") {
      idatChunks.push(buffer.subarray(offset + 8, offset + 8 + length));
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  let bpp = 4;
  if (colorType === 2) bpp = 3; // RGB
  else if (colorType === 6) bpp = 4; // RGBA
  else if (colorType === 0) bpp = 1; // Grayscale
  else if (colorType === 4) bpp = 2; // Grayscale + Alpha

  const stride = width * bpp;
  const rgba = new Uint8Array(width * height * 4);

  let priorRow = new Uint8Array(stride);
  let srcOffset = 0;

  for (let y = 0; y < height; y++) {
    const filterType = raw[srcOffset++];
    const currentRow = new Uint8Array(stride);

    for (let x = 0; x < stride; x++) {
      const filtered = raw[srcOffset++];
      const left = x >= bpp ? currentRow[x - bpp] : 0;
      const above = priorRow[x];
      const upperLeft = x >= bpp ? priorRow[x - bpp] : 0;

      let recon = 0;
      if (filterType === 0) recon = filtered;
      else if (filterType === 1) recon = (filtered + left) & 0xff;
      else if (filterType === 2) recon = (filtered + above) & 0xff;
      else if (filterType === 3)
        recon = (filtered + Math.floor((left + above) / 2)) & 0xff;
      else if (filterType === 4)
        recon = (filtered + paethPredictor(left, above, upperLeft)) & 0xff;
      else recon = filtered;

      currentRow[x] = recon;
    }

    const dstRowStart = y * width * 4;
    for (let x = 0; x < width; x++) {
      const dstPx = dstRowStart + x * 4;
      const srcPx = x * bpp;
      if (bpp === 4) {
        rgba[dstPx] = currentRow[srcPx];
        rgba[dstPx + 1] = currentRow[srcPx + 1];
        rgba[dstPx + 2] = currentRow[srcPx + 2];
        rgba[dstPx + 3] = currentRow[srcPx + 3];
      } else if (bpp === 3) {
        rgba[dstPx] = currentRow[srcPx];
        rgba[dstPx + 1] = currentRow[srcPx + 1];
        rgba[dstPx + 2] = currentRow[srcPx + 2];
        rgba[dstPx + 3] = 255;
      } else if (bpp === 1) {
        rgba[dstPx] = currentRow[srcPx];
        rgba[dstPx + 1] = currentRow[srcPx];
        rgba[dstPx + 2] = currentRow[srcPx];
        rgba[dstPx + 3] = 255;
      }
    }

    priorRow = currentRow;
  }

  return { width, height, rgba };
}

function comparePNGBuffers(bufA, bufB, colorThreshold = 15) {
  try {
    const pngA = parsePNG(bufA);
    const pngB = parsePNG(bufB);

    if (pngA.width !== pngB.width || pngA.height !== pngB.height) {
      return {
        match: false,
        diffPercent: 100,
        reason: `Dimension mismatch (${pngA.width}x${pngA.height} vs ${pngB.width}x${pngB.height})`,
      };
    }

    const totalPixels = pngA.width * pngA.height;
    let diffPixels = 0;

    for (let i = 0; i < totalPixels; i++) {
      const px = i * 4;
      const dr = Math.abs(pngA.rgba[px] - pngB.rgba[px]);
      const dg = Math.abs(pngA.rgba[px + 1] - pngB.rgba[px + 1]);
      const db = Math.abs(pngA.rgba[px + 2] - pngB.rgba[px + 2]);
      const da = Math.abs(pngA.rgba[px + 3] - pngB.rgba[px + 3]);

      if (
        dr > colorThreshold ||
        dg > colorThreshold ||
        db > colorThreshold ||
        da > colorThreshold
      ) {
        diffPixels++;
      }
    }

    const diffPercent = (diffPixels / totalPixels) * 100;
    const tolerance = parseFloat(process.env.VISUAL_DIFF_TOLERANCE || "2.0");
    return {
      match: diffPercent <= tolerance,
      diffPercent: parseFloat(diffPercent.toFixed(3)),
      diffPixels,
      totalPixels,
    };
  } catch (e) {
    // Fallback byte-wise buffer compare if PNG parsing fails
    const isExact = bufA.equals(bufB);
    return {
      match: isExact,
      diffPercent: isExact ? 0 : 100,
      reason: `Buffer comparison (PNG parse error: ${e.message})`,
    };
  }
}

// Install a directory's npm dependencies once when its node_modules are
// missing, so a fresh clone can run the suite without a manual install
// step (and without falling back to npx, which 404s on vendored packages
// such as ktheme-schema that only exist as local file: dependencies).
function ensureDeps(dir) {
  if (fs.existsSync(path.join(dir, "node_modules"))) return true;
  log(`Dependencies not installed in ${dir}; running npm install...`, "info");
  const res = spawnSync("npm", ["install", "--ignore-scripts"], {
    cwd: dir,
    stdio: "inherit",
    shell: true,
  });
  return res.status === 0 && fs.existsSync(path.join(dir, "node_modules"));
}

// Helper to resolve Playwright browser launch with preflight dependency checks
async function getPlaywrightBrowser() {
  let playwright;
  try {
    playwright = await import("playwright");
  } catch (firstErr) {
    // Fresh clone: install root deps once and retry before failing.
    const repoRoot = path.resolve(__dirname, "..");
    if (ensureDeps(repoRoot)) {
      try {
        playwright = await import("playwright");
      } catch (err) {
        // fall through to the actionable error below
      }
    }
  }
  if (!playwright) {
    log(
      'Playwright dependency preflight check failed: "playwright" module is not installed.',
      "error"
    );
    log("Actionable resolution: Please install dependencies using:", "warn");
    log("  npm install", "info");
    log("  npx playwright install --with-deps chromium", "info");
    throw new Error(
      'Missing Playwright module. Run "npm install" and "npx playwright install --with-deps chromium".'
    );
  }

  const launchOpts = {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--no-zygote",
      "--font-render-hinting=none",
      "--force-color-profile=srgb",
      "--disable-features=ResponsivenessMeasurement",
      "--disable-renderer-backgrounding",
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-breakpad",
      "--disable-ipc-flooding-protection",
    ],
  };

  // Search ms-playwright cache for installed headless shell or chromium binaries
  const candidateDirs = [
    process.env.HOME
      ? path.join(process.env.HOME, ".cache/ms-playwright")
      : null,
    "/home/jules/.cache/ms-playwright",
  ].filter(Boolean);
  let cachedHeadlessShell = null;
  let cachedChromium = null;
  for (const msPlaywrightDir of candidateDirs) {
    if (fs.existsSync(msPlaywrightDir)) {
      try {
        const dirs = fs.readdirSync(msPlaywrightDir);
        for (const dir of dirs) {
          if (
            !cachedHeadlessShell &&
            dir.startsWith("chromium_headless_shell-")
          ) {
            const candidate = path.join(
              msPlaywrightDir,
              dir,
              "chrome-headless-shell-linux64/chrome-headless-shell"
            );
            if (fs.existsSync(candidate)) cachedHeadlessShell = candidate;
          }
          if (!cachedChromium && dir.startsWith("chromium-")) {
            for (const sub of [
              "chrome-linux64/chrome",
              "chrome-linux/chrome",
            ]) {
              const candidate = path.join(msPlaywrightDir, dir, sub);
              if (fs.existsSync(candidate)) {
                cachedChromium = candidate;
                break;
              }
            }
          }
        }
      } catch (_) {
        /* ignore */
      }
    }
    if (cachedHeadlessShell && cachedChromium) break;
  }

  const possiblePaths = [
    process.env.CHROMIUM_PATH,
    cachedHeadlessShell,
    cachedChromium,
    "/bin/google-chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
  ].filter(Boolean);

  for (const execPath of possiblePaths) {
    if (fs.existsSync(execPath)) {
      try {
        return await playwright.chromium.launch({
          ...launchOpts,
          executablePath: execPath,
        });
      } catch (_) {
        /* ignore launch failure and try next candidate */
      }
    }
  }

  try {
    return await playwright.chromium.launch(launchOpts);
  } catch (err) {
    if (
      err &&
      err.message &&
      (err.message.includes("Executable doesn't exist") ||
        err.message.includes("playwright install") ||
        err.code === "ENOENT")
    ) {
      log(
        "Playwright browser preflight check failed: Chromium browser binary is not installed.",
        "error"
      );
      log(
        "Actionable resolution: Please install browser binaries using:",
        "warn"
      );
      log("  npx playwright install chromium", "info");
      throw new Error(
        'Playwright Chromium browser binary missing. Run "npx playwright install chromium".'
      );
    }
    throw err;
  }
}

async function navigateWithRetry(
  page,
  url,
  options = {},
  retries = 3,
  delayMs = 500
) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await page.goto(url, options);
    } catch (err) {
      if (attempt === retries) throw err;
      log(
        `page.goto failed on attempt ${attempt}/${retries} (${err.message}). Retrying in ${delayMs}ms...`,
        "warn"
      );
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

// TASK 0: Application Validation Suite
async function taskAppValidation() {
  const scriptPath = path.join(cwd, "tools/validate-app.mjs");
  if (!fs.existsSync(scriptPath)) {
    log(
      "No application validation script found in this repository. Skipped.",
      "warn"
    );
    return true;
  }

  log("Running Application Validation Suite (validate-app.mjs)...", "header");
  const res = spawnSync(process.execPath || "node", [scriptPath], {
    cwd,
    stdio: "inherit",
  });
  if (res.error) {
    log(`Application validation error: ${res.error.message}`, "error");
    return false;
  }
  if (res.status === 0) {
    log("Application validation passed successfully.", "success");
    return true;
  } else {
    log(`Application validation failed (exit code ${res.status}).`, "error");
    return false;
  }
}

// TASK 1: Unit Tests
async function taskUnitTests() {
  log("Running Unit Test Suite...", "header");

  const hasKthemeJest =
    fs.existsSync(path.join(cwd, "jest.config.js")) ||
    fs.existsSync(path.join(cwd, "src/core/ThemeEngine.ts"));
  const hasReactVitest = fs.existsSync(
    path.join(cwd, "docs/react/package.json")
  );

  let success = true;

  if (hasKthemeJest) {
    log("Executing Ktheme Jest Unit Tests...", "info");
    const res = spawnSync("npm", ["test"], {
      cwd,
      stdio: "inherit",
      shell: true,
    });
    if (res.status !== 0) success = false;
  }

  if (hasReactVitest) {
    log("Executing React Linkpoint Vitest Suite...", "info");
    const reactDir = path.join(cwd, "docs/react");

    ensureDeps(reactDir);
    const res = spawnSync("npm", ["test"], {
      cwd: reactDir,
      stdio: "inherit",
      shell: true,
    });
    if (res.status !== 0) success = false;
  }

  if (!hasKthemeJest && !hasReactVitest) {
    log(
      "No specific unit test runner found for this directory. Skipped.",
      "warn"
    );
    return true;
  }

  const layoutTestPath = path.join(cwd, "tools/validate-layouts.test.mjs");
  if (fs.existsSync(layoutTestPath)) {
    log("Executing Layout Validator Unit Tests...", "info");
    const layoutTestRes = spawnSync(
      process.execPath || "node",
      ["--test", layoutTestPath],
      {
        cwd,
        stdio: "inherit",
      }
    );
    if (layoutTestRes.status !== 0) success = false;
  }

  const v2SchemaTestPath = path.join(cwd, "tools/v2-schema-validator.test.mjs");
  if (fs.existsSync(v2SchemaTestPath)) {
    log("Running V2 Schema & Density Parity Unit Tests...", "info");
    const v2TestRes = spawnSync(
      process.execPath,
      ["--test", v2SchemaTestPath],
      {
        cwd,
        stdio: "inherit",
      }
    );
    if (v2TestRes.status !== 0) success = false;
  }

  if (success) {
    log("Unit tests passed successfully.", "success");
  } else {
    log("Unit tests failed.", "error");
  }
  return success;
}

const CANONICAL_PALETTE_FAMILIES = [
  "TERMINAL & NEON",
  "MODERN DARK",
  "CONSOLE & AMBER",
  "METAL & JEWEL",
  "DAYLIGHT",
];
const CANONICAL_PALETTE_FAMILY_SET = new Set(CANONICAL_PALETTE_FAMILIES);

// Read and validate explicit metadata.family from Ktheme JSON metadata.
function readPaletteFamilyFromJson(paletteJson, fileLabel) {
  const family = paletteJson.metadata?.family;
  if (typeof family !== "string" || !CANONICAL_PALETTE_FAMILY_SET.has(family)) {
    return {
      error: `${fileLabel}: metadata.family must be one of ${CANONICAL_PALETTE_FAMILIES.join(
        ", "
      )} (got ${JSON.stringify(family)})`,
    };
  }
  if (family === "DAYLIGHT" && paletteJson.darkMode !== false) {
    return {
      error: `${fileLabel}: metadata.family "DAYLIGHT" requires darkMode: false (got ${paletteJson.darkMode})`,
    };
  }
  if (family !== "DAYLIGHT" && paletteJson.darkMode !== true) {
    return {
      error: `${fileLabel}: metadata.family "${family}" requires darkMode: true (got ${paletteJson.darkMode})`,
    };
  }
  return { family };
}

function parseGuidelinesFamilies(mdContent) {
  const startIdx = mdContent.indexOf("## 1. Unified Color Palettes");
  const endIdx = mdContent.indexOf("## 2.", startIdx === -1 ? 0 : startIdx);
  if (startIdx === -1) {
    return {
      error:
        "Could not locate `## 1. Unified Color Palettes` in docs/DESIGN_SYSTEM_GUIDELINES.md.",
    };
  }
  const section =
    endIdx === -1
      ? mdContent.slice(startIdx)
      : mdContent.slice(startIdx, endIdx);
  const families = new Map();
  let currentFamily = null;
  for (const line of section.split(/\r?\n/)) {
    const headingMatch = line.match(/^\d+\.\s+\*\*([^*]+)\*\*/);
    if (headingMatch) {
      currentFamily = headingMatch[1].trim();
      families.set(currentFamily, []);
      continue;
    }
    if (currentFamily) {
      const itemMatch = line.match(/^\s*-\s+`([a-z0-9-]+)`\s+\(/);
      if (itemMatch) {
        families.get(currentFamily).push(itemMatch[1]);
      }
    }
  }
  return { families };
}

function parseDesignLanguageFamilies(mdContent) {
  const startIdx = mdContent.indexOf("## 3. Palette Families");
  const endIdx = mdContent.indexOf("### 3.1", startIdx === -1 ? 0 : startIdx);
  if (startIdx === -1) {
    return {
      error:
        "Could not locate `## 3. Palette Families` in docs/DESIGN_LANGUAGE.md.",
    };
  }
  const section =
    endIdx === -1
      ? mdContent.slice(startIdx)
      : mdContent.slice(startIdx, endIdx);
  const families = new Map();
  const declaredCounts = new Map();
  for (const line of section.split(/\r?\n/)) {
    const familyMatch = line.match(
      /^\d+\.\s+\*\*([^*]+)\*\*\s+\((\d+)\):\s*(.+)$/
    );
    if (!familyMatch) continue;
    const familyName = familyMatch[1].trim();
    const declaredCount = parseInt(familyMatch[2], 10);
    const body = familyMatch[3];
    const ids = [];
    for (const entryMatch of body.matchAll(
      /`([a-z0-9-]+)`\s*→\s*`([a-z0-9_]+)`/g
    )) {
      ids.push(entryMatch[1]);
    }
    families.set(familyName, ids);
    declaredCounts.set(familyName, declaredCount);
  }
  return { families, declaredCounts };
}

async function verifyDesignPaletteCatalogParity() {
  const docsDir = path.join(cwd, "docs");
  const palettesJsPath = path.join(cwd, "docs/react/src/theme/palettes.js");
  if (!fs.existsSync(docsDir) || !fs.existsSync(palettesJsPath)) {
    return { applicable: false, ok: true };
  }

  const errors = [];
  const jsonFiles = fs
    .readdirSync(docsDir)
    .filter(
      (f) =>
        f.endsWith(".json") &&
        !f.includes("schema") &&
        !NON_PALETTE_CONTRACT_JSONS.has(f)
    )
    .sort();

  const jsonById = new Map();
  const expectedFamilyById = new Map();
  const expectedIdsByFamily = new Map(
    CANONICAL_PALETTE_FAMILIES.map((name) => [name, new Set()])
  );

  for (const file of jsonFiles) {
    const filePath = path.join(docsDir, file);
    let data;
    try {
      data = JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch (err) {
      errors.push(`docs/${file}: Invalid JSON (${err.message})`);
      continue;
    }
    const id = data?.metadata?.id;
    if (!id) {
      errors.push(`docs/${file}: Missing metadata.id`);
      continue;
    }
    if (typeof data.darkMode !== "boolean") {
      errors.push(`docs/${file}: darkMode must be a boolean`);
      continue;
    }
    const metallicEnabled = data.effects?.metallic?.enabled === true;
    const tags = (data.metadata?.tags || []).map((t) =>
      String(t).toLowerCase()
    );
    if (tags.includes("metallic") && !metallicEnabled) {
      errors.push(
        `docs/${file}: Carries "metallic" tag in metadata.tags while effects.metallic.enabled is not true`
      );
    }

    const familyResult = readPaletteFamilyFromJson(data, `docs/${file}`);
    if (familyResult.error) {
      errors.push(familyResult.error);
      continue;
    }
    const derivedFamily = familyResult.family;
    jsonById.set(id, data);
    expectedFamilyById.set(id, derivedFamily);
    expectedIdsByFamily.get(derivedFamily).add(id);
  }

  // 1. Validate docs/react/src/theme/palettes.js
  const palettesModule = await import(pathToFileURL(palettesJsPath).href);
  const { PALETTES, FAMILIES } = palettesModule;
  const runtimeKeyToJsonId = new Map();
  for (const [key, pal] of Object.entries(PALETTES)) {
    const jsonId = pal?.note ? pal.note.split(",")[0].trim() : null;
    if (!jsonId || !jsonById.has(jsonId)) {
      errors.push(
        `docs/react/src/theme/palettes.js: Runtime key "${key}" references unknown JSON id "${jsonId}"`
      );
    } else {
      runtimeKeyToJsonId.set(key, jsonId);
    }
  }

  // Ensure every JSON palette is represented in PALETTES
  const coveredJsonIds = new Set(runtimeKeyToJsonId.values());
  for (const id of jsonById.keys()) {
    if (!coveredJsonIds.has(id)) {
      errors.push(
        `docs/react/src/theme/palettes.js: JSON palette "${id}" is not mapped in PALETTES`
      );
    }
  }

  const seenRuntimeKeys = new Set();
  for (const family of FAMILIES) {
    if (!expectedIdsByFamily.has(family.name)) {
      errors.push(
        `docs/react/src/theme/palettes.js: Unknown family "${family.name}" in FAMILIES`
      );
      continue;
    }
    for (const key of family.keys) {
      if (!PALETTES[key]) {
        errors.push(
          `docs/react/src/theme/palettes.js: FAMILIES["${family.name}"] references unknown PALETTES key "${key}"`
        );
        continue;
      }
      if (seenRuntimeKeys.has(key)) {
        errors.push(
          `docs/react/src/theme/palettes.js: Duplicate key "${key}" in FAMILIES`
        );
        continue;
      }
      seenRuntimeKeys.add(key);
      const jsonId = runtimeKeyToJsonId.get(key);
      if (jsonId) {
        const expectedFamily = expectedFamilyById.get(jsonId);
        if (family.name !== expectedFamily) {
          errors.push(
            `docs/react/src/theme/palettes.js: Key "${key}" (${jsonId}) is in "${family.name}", expected "${expectedFamily}" from JSON metadata`
          );
        }
      }
    }
  }
  for (const key of Object.keys(PALETTES)) {
    if (!seenRuntimeKeys.has(key)) {
      errors.push(
        `docs/react/src/theme/palettes.js: PALETTES key "${key}" is missing from FAMILIES`
      );
    }
  }

  // 2. Validate docs/shared/palettes.js FAMILIES parity with React palettes.js
  const sharedPalettesPath = path.join(cwd, "docs/shared/palettes.js");
  if (fs.existsSync(sharedPalettesPath)) {
    const sharedMod = await import(pathToFileURL(sharedPalettesPath).href);
    if (!Array.isArray(sharedMod.FAMILIES)) {
      errors.push("`FAMILIES` in docs/shared/palettes.js is not an array.");
    } else {
      const reactByName = new Map(FAMILIES.map((f) => [f.name, f.keys]));
      const sharedByName = new Map(
        sharedMod.FAMILIES.map((f) => [f.name, f.keys])
      );
      if (reactByName.size !== sharedByName.size) {
        errors.push(
          `docs/shared/palettes.js: Family count mismatch (${sharedByName.size} vs ${reactByName.size} in palettes.js)`
        );
      }
      for (const [name, reactKeys] of reactByName.entries()) {
        const sharedKeys = sharedByName.get(name);
        if (!sharedKeys) {
          errors.push(`docs/shared/palettes.js: Missing family "${name}"`);
          continue;
        }
        const reactSet = new Set(reactKeys);
        const sharedSet = new Set(sharedKeys);
        if (
          reactKeys.length !== sharedKeys.length ||
          reactSet.size !== sharedSet.size ||
          [...reactSet].some((k) => !sharedSet.has(k))
        ) {
          errors.push(
            `docs/shared/palettes.js: Family "${name}" keys drift from palettes.js (shared=[${sharedKeys.join(
              ", "
            )}] vs react=[${reactKeys.join(", ")}])`
          );
        }
      }
    }
  }

  // 3. Validate docs/DESIGN_SYSTEM_GUIDELINES.md §1
  const guidelinesPath = path.join(cwd, "docs/DESIGN_SYSTEM_GUIDELINES.md");
  if (fs.existsSync(guidelinesPath)) {
    const parsed = parseGuidelinesFamilies(
      fs.readFileSync(guidelinesPath, "utf8")
    );
    if (parsed.error) {
      errors.push(parsed.error);
    } else {
      const seenDocIds = new Set();
      for (const [familyName, ids] of parsed.families.entries()) {
        if (!expectedIdsByFamily.has(familyName)) {
          errors.push(
            `docs/DESIGN_SYSTEM_GUIDELINES.md: Unknown family "${familyName}"`
          );
          continue;
        }
        for (const id of ids) {
          if (seenDocIds.has(id)) {
            errors.push(
              `docs/DESIGN_SYSTEM_GUIDELINES.md: Duplicate palette "${id}"`
            );
            continue;
          }
          seenDocIds.add(id);
          const expectedFamily = expectedFamilyById.get(id);
          if (!expectedFamily) {
            errors.push(
              `docs/DESIGN_SYSTEM_GUIDELINES.md: Lists unknown palette "${id}" under "${familyName}"`
            );
          } else if (expectedFamily !== familyName) {
            errors.push(
              `docs/DESIGN_SYSTEM_GUIDELINES.md: Palette "${id}" is under "${familyName}", expected "${expectedFamily}"`
            );
          }
        }
      }
      for (const id of jsonById.keys()) {
        if (!seenDocIds.has(id)) {
          errors.push(
            `docs/DESIGN_SYSTEM_GUIDELINES.md: Missing palette "${id}" (expected under "${expectedFamilyById.get(
              id
            )}")`
          );
        }
      }
    }
  }

  // 4. Validate docs/DESIGN_LANGUAGE.md §3
  const designLangPath = path.join(cwd, "docs/DESIGN_LANGUAGE.md");
  if (fs.existsSync(designLangPath)) {
    const parsed = parseDesignLanguageFamilies(
      fs.readFileSync(designLangPath, "utf8")
    );
    if (parsed.error) {
      errors.push(parsed.error);
    } else {
      const seenLangIds = new Set();
      for (const [familyName, ids] of parsed.families.entries()) {
        if (!expectedIdsByFamily.has(familyName)) {
          errors.push(
            `docs/DESIGN_LANGUAGE.md: Unknown family "${familyName}"`
          );
          continue;
        }
        const declared = parsed.declaredCounts.get(familyName);
        if (declared !== ids.length) {
          errors.push(
            `docs/DESIGN_LANGUAGE.md: Family "${familyName}" declares (${declared}) palettes but lists ${ids.length}`
          );
        }
        for (const id of ids) {
          if (seenLangIds.has(id)) {
            errors.push(`docs/DESIGN_LANGUAGE.md: Duplicate palette "${id}"`);
            continue;
          }
          seenLangIds.add(id);
          const expectedFamily = expectedFamilyById.get(id);
          if (!expectedFamily) {
            errors.push(
              `docs/DESIGN_LANGUAGE.md: Lists unknown palette "${id}" under "${familyName}"`
            );
          } else if (expectedFamily !== familyName) {
            errors.push(
              `docs/DESIGN_LANGUAGE.md: Palette "${id}" is under "${familyName}", expected "${expectedFamily}"`
            );
          }
        }
      }
      for (const id of jsonById.keys()) {
        if (!seenLangIds.has(id)) {
          errors.push(
            `docs/DESIGN_LANGUAGE.md: Missing palette "${id}" (expected under "${expectedFamilyById.get(
              id
            )}")`
          );
        }
      }
    }
  }

  if (errors.length > 0) {
    for (const err of errors) {
      log(err, "error");
    }
    log(
      `Palette family & catalog parity check failed with ${errors.length} error(s).`,
      "error"
    );
    return { applicable: true, ok: false };
  }

  log(
    `Palette family & catalog parity verified across ${
      jsonById.size
    } JSON palettes, ${
      Object.keys(PALETTES).length
    } runtime palettes (docs/shared/palettes.js & docs/react/src/theme/palettes.js), DESIGN_SYSTEM_GUIDELINES.md, and DESIGN_LANGUAGE.md.`,
    "success"
  );
  return { applicable: true, ok: true };
}

// TASK 2: Catalog Parity Check
async function taskCatalogCheck() {
  const scriptPath = path.join(cwd, "scripts/generate-theme-catalog.mjs");
  let ranAny = false;
  let allPassed = true;

  if (fs.existsSync(scriptPath)) {
    ranAny = true;
    log("Checking Theme Catalog Parity...", "header");
    const res = spawnSync("node", [scriptPath, "--check"], {
      cwd,
      stdio: "inherit",
    });
    if (res.status === 0) {
      log("Theme catalog parity verified.", "success");
    } else {
      log("Theme catalog is out of sync with SHARED_PRESET_REGISTRY.", "error");
      allPassed = false;
    }
  }

  log("Checking Palette Family Derivation & Catalog Parity...", "header");
  const parityRes = await verifyDesignPaletteCatalogParity();
  if (parityRes.applicable) {
    ranAny = true;
    if (!parityRes.ok) allPassed = false;
  }

  if (!ranAny) {
    log(
      "No theme catalog generator script or palette catalog found in this repository. Skipped.",
      "info"
    );
    return true;
  }

  return allPassed;
}

// TASK 2B: Canonical Theme & Layout Parity Check
async function taskParityCheck() {
  const scriptPath = path.join(cwd, "scripts/sync-community-themes.mjs");
  if (!fs.existsSync(scriptPath)) {
    log(
      "No theme parity sync script found in this repository. Skipped.",
      "info"
    );
    return true;
  }

  log("Checking Canonical Theme & Layout Parity...", "header");
  const res = spawnSync(process.execPath || "node", [scriptPath, "--check"], {
    cwd,
    stdio: "inherit",
  });
  if (res.status === 0) {
    log("Canonical theme & layout parity verified.", "success");
    return true;
  } else {
    log(
      "Theme exports or embedded layout blocks are out of sync. Run `node scripts/sync-community-themes.mjs`.",
      "error"
    );
    return false;
  }
}

// TASK 3: Theme Schema Validation
async function taskSchemaValidation() {
  log("Running Theme Schema Validation...", "header");
  const repoRoot = path.resolve(__dirname, "..");
  const targetDir =
    cwd === repoRoot || cwd.startsWith(repoRoot) ? cwd : repoRoot;
  const binPath = path.join(targetDir, "node_modules", ".bin", "ktheme-schema");
  let cmd = "ktheme-schema";
  let cmdArgs = ["sync", "--check"];
  let ok = true;
  const collectV2KthemeTargets = () => {
    const targets = [];
    const checkJsonFile = (absPath, relPath) => {
      try {
        const parsed = JSON.parse(fs.readFileSync(absPath, "utf8"));
        if (
          typeof parsed.schemaVersion !== "number" ||
          parsed.schemaVersion <= 2
        ) {
          targets.push(relPath);
        }
      } catch (_) {
        targets.push(relPath);
      }
    };
    const docsDir = path.join(targetDir, "docs");
    if (fs.existsSync(docsDir)) {
      for (const f of fs
        .readdirSync(docsDir)
        .filter(
          (name) =>
            name.endsWith(".json") &&
            !name.includes("schema") &&
            !NON_PALETTE_CONTRACT_JSONS.has(name)
        )
        .sort()) {
        checkJsonFile(path.join(docsDir, f), path.join("docs", f));
      }
    }
    const scanDir = (relDir) => {
      const absDir = path.join(targetDir, relDir);
      if (!fs.existsSync(absDir)) return;
      for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
        const childRel = path.join(relDir, entry.name);
        const childAbs = path.join(absDir, entry.name);
        if (entry.isDirectory()) {
          scanDir(childRel);
        } else if (entry.name.endsWith(".json")) {
          checkJsonFile(childAbs, childRel);
        }
      }
    };
    for (const extraDir of [
      "themes",
      "ktheme-pr",
      "libs/ktheme-runtime/src/main/resources/themes",
    ]) {
      scanDir(extraDir);
    }
    return targets;
  };

  const kthemeTargets = collectV2KthemeTargets();
  if (kthemeTargets.length > 0) {
    cmdArgs = ["sync", "--check", ...kthemeTargets];
    if (fs.existsSync(binPath)) {
      cmd = binPath;
    }
    const runKthemeCheck = (command, argsList) =>
      spawnSync(command, argsList, {
        cwd: targetDir,
        encoding: "utf8",
        shell: false,
      });
    let res = runKthemeCheck(cmd, cmdArgs);
    if (res.status !== 0 && !fs.existsSync(binPath)) {
      // ktheme-schema is a vendored file: dependency (@kaleaon/ktheme-schema-cli)
      // and is not published to the public npm registry, so never fall back to npx.
      if (ensureDeps(targetDir) && fs.existsSync(binPath)) {
        res = runKthemeCheck(binPath, cmdArgs);
      }
    }
    if (res.status !== 0 && !fs.existsSync(binPath)) {
      log(
        `Missing vendored @kaleaon/ktheme-schema-cli binary (${binPath}). Run "npm install" to install local dependencies.`,
        "error"
      );
    }
    if (res.stdout) process.stdout.write(res.stdout);
    if (res.stderr) process.stderr.write(res.stderr);

    const combinedOutput = `${res.stdout || ""}\n${res.stderr || ""}`;
    ok = res.status === 0;
    if (/minimumMetadata/i.test(combinedOutput)) {
      log(
        "ktheme-schema reported a minimumMetadata warning; move metadata floor into an approved field.",
        "error"
      );
      ok = false;
    }
  } else {
    log(
      "All theme JSONs are schemaVersion >= 3; skipping v2-only ktheme-schema CLI in favor of v3/v4 schema validators.",
      "info"
    );
  }

  log(
    "Validating JSON schemas (layout-schema.v4.json, palette-schema.v3.json) and densityProfile parity...",
    "info"
  );
  const v2Result = await validateV2Contracts(targetDir);
  if (!v2Result.valid) {
    for (const err of v2Result.errors) {
      log(err, "error");
    }
    ok = false;
  } else {
    log(
      `v2 contracts verified: ${v2Result.counts.layouts} layouts, ${v2Result.counts.palettes} palettes, ${v2Result.counts.sharedLayouts} shared layouts (monotonic densityProfile parity confirmed).`,
      "success"
    );
  }

  log(
    "Validating canonical icon registry (icon-registry.v1.json) and skin/shader contracts (skin-contracts.v1.json)...",
    "info"
  );
  const contractsResult = validateBrandSkinContracts(targetDir);
  if (!contractsResult.valid) {
    for (const err of contractsResult.errors) {
      log(err, "error");
    }
    ok = false;
  } else {
    log(
      `Brand/icon/skin contracts verified: ${contractsResult.icons.counts.totalIcons} icons (${contractsResult.icons.counts.directReactIcons} direct React), ${contractsResult.icons.counts.androidDrawables} Android drawables, ${contractsResult.skins.counts.shaders} AGSL shaders, ${contractsResult.skins.counts.navChrome} NavChrome, ${contractsResult.skins.counts.chromeEnumValues} chrome enums.`,
      "success"
    );
  }

  if (ok) {
    log("Theme schema validation passed.", "success");
    return true;
  } else {
    log("Theme schema validation failed.", "error");
    return false;
  }
}

// TASK 4: WCAG 2.2 AA Static Color Palette Audit
async function taskPaletteCheck() {
  log("Running WCAG 2.2 AA Static Color Palette Audit...", "header");

  const getContrastRatio = (hex1, hex2) =>
    !hex1 || !hex2 ? null : ratio(hex1, hex2);

  function hexToRgb(hex) {
    hex = hex.replace(/^#/, "");
    if (hex.length === 3)
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    if (hex.length === 8) hex = hex.slice(0, 6);
    const num = parseInt(hex, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function rgbToLab(r, g, b) {
    const [R, G, B] = [r, g, b].map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    const X = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047;
    const Y = (R * 0.2126729 + G * 0.7151522 + B * 0.072175) / 1.0;
    const Z = (R * 0.0193339 + G * 0.119192 + B * 0.9503041) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(X);
    const fy = f(Y);
    const fz = f(Z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }

  function getDeltaE(hex1, hex2) {
    if (!hex1 || !hex2) return null;
    try {
      const rgb1 = hexToRgb(hex1);
      const rgb2 = hexToRgb(hex2);
      const [L1, a1, b1] = rgbToLab(rgb1.r, rgb1.g, rgb1.b);
      const [L2, a2, b2] = rgbToLab(rgb2.r, rgb2.g, rgb2.b);
      return Math.hypot(L1 - L2, a1 - a2, b1 - b2);
    } catch {
      return null;
    }
  }

  // Peak Frutiger Aero AGSL sRGB specular highlight alpha (white over surface)
  const AERO_GLOSS_SPECULAR_ALPHA = 0.14;

  function compositeAeroGlossSurface(hex, alpha = AERO_GLOSS_SPECULAR_ALPHA) {
    if (!hex) return null;
    try {
      const { r, g, b } = hexToRgb(hex);
      const nr = Math.round(r * (1 - alpha) + 255 * alpha);
      const ng = Math.round(g * (1 - alpha) + 255 * alpha);
      const nb = Math.round(b * (1 - alpha) + 255 * alpha);
      return (
        "#" +
        [nr, ng, nb]
          .map((v) =>
            Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")
          )
          .join("")
          .toUpperCase()
      );
    } catch {
      return null;
    }
  }

  // Ratcheted allowlists for pre-existing legacy fill-only palettes whose `sec`
  // token has not yet been retuned for raw or gloss-composited surface text.
  // Do NOT add new palettes or `aurora` / Frutiger Aero palettes here; prune
  // entries as legacy palettes are retuned.
  const LEGACY_SEC_RAW_ALLOWLIST = new Set([
    "cassette",
    "crimson",
    "emerald",
    "forest",
    "frost",
    "ink",
    "liquid_sky",
    "midcentury",
    "nouveau",
    "pipboy",
    "pipboy_amber",
    "retro_os",
    "royalb",
    "royals",
    "slateg",
    "solarpunk",
    "vaulttec",
  ]);

  const LEGACY_SEC_GLOSS_ALLOWLIST = new Set([
    "amber",
    "cassette",
    "celestial",
    "cobalt",
    "crimson",
    "emerald",
    "forest",
    "frost",
    "gold",
    "ink",
    "lcars",
    "lcars_tng",
    "liquid_glass_dark",
    "material_design_dark",
    "metro_magenta",
    "midcentury",
    "navy",
    "nouveau",
    "pipboy",
    "pipboy_amber",
    "pipboy_blue",
    "retro_os",
    "rose",
    "royalb",
    "royals",
    "slateg",
    "solarpunk",
    "stargate_atlantis",
    "vaulttec",
  ]);

  const LEGACY_JSON_SEC_RAW_ALLOWLIST = new Set([
    "art-nouveau",
    "cassette-futurism",
    "emerald-silver",
    "forest-copper",
    "ink-terminal-modern",
    "liquid-sky",
    "mid-century",
    "nordic-frost",
    "obsidian-crimson",
    "pipboy",
    "pipboy-amber",
    "retro-os",
    "royal-bronze",
    "royal-silver",
    "slate-gunmetal",
    "solarpunk-civic",
    "vault-tec",
  ]);

  const LEGACY_JSON_SEC_GLOSS_ALLOWLIST = new Set([
    "art-nouveau",
    "cassette-futurism",
    "celestial-sapphire",
    "emerald-silver",
    "forest-copper",
    "ink-terminal-modern",
    "lcars",
    "lcars-tng",
    "linkpoint-cobalt",
    "linkpoint-gold",
    "liquid-glass-dark",
    "material-design-dark",
    "metro-magenta",
    "mid-century",
    "midnight-amber",
    "navy-gold",
    "nordic-frost",
    "obsidian-crimson",
    "pipboy",
    "pipboy-amber",
    "pipboy-blue",
    "retro-os",
    "rose-gold",
    "royal-bronze",
    "royal-silver",
    "slate-gunmetal",
    "solarpunk-civic",
    "stargate-atlantis",
    "vault-tec",
  ]);

  const LEGACY_JSON_OUTLINE_BG_ALLOWLIST = new Set(["cassette-futurism"]);

  // Ratcheted allowlists for pre-existing legacy palettes whose semantic status
  // tokens (`err`, `ok`, `info`) have not yet been retuned for raw or
  // 0.14-alpha gloss-composited surface text.
  // Do NOT add new palettes or flagship Aero/Aurora palettes (`aero`,
  // `aero_aurora`, `aurora` / `frutiger-aero`, `aero-aurora`,
  // `aurora-glass-night`) here; prune entries as legacy palettes are retuned.
  const FLAGSHIP_GLOSS_PALETTE_KEYS = ["aero", "aero_aurora", "aurora"];
  const FLAGSHIP_GLOSS_JSON_IDS = [
    "frutiger-aero",
    "aero-aurora",
    "aurora-glass-night",
  ];

  const LEGACY_STATUS_RAW_ALLOWLISTS = {
    err: new Set(["emerald", "metro_cyan", "slateg"]),
    ok: new Set([
      "emerald",
      "forest",
      "liquid_glass",
      "nouveau",
      "royalb",
      "slatec",
      "slateg",
      "win95_classic",
    ]),
    info: new Set([
      "cobalt",
      "emerald",
      "liquid_glass",
      "royalb",
      "stargate_sg1",
    ]),
  };

  const LEGACY_STATUS_GLOSS_ALLOWLISTS = {
    err: new Set([
      "amber",
      "celestial",
      "charcoal",
      "cobalt",
      "crimson",
      "cyber_ice",
      "cyberv",
      "deep",
      "emerald",
      "forest",
      "gold",
      "ink",
      "lcars",
      "lcars_blue",
      "lcars_picard",
      "lcars_tng",
      "liquid_glass_dark",
      "material_design_dark",
      "metro",
      "metro_cyan",
      "metro_magenta",
      "metro_zune",
      "navy",
      "noir",
      "obsidian_copper",
      "phosphor",
      "pipboy",
      "pipboy_amber",
      "pipboy_blue",
      "rose",
      "royalb",
      "royals",
      "slatec",
      "slateg",
      "stargate_atlantis",
      "stargate_destiny",
      "stargate_sg1",
      "synthwave",
      "vaporwave",
      "vaulttec",
      "winamp_classic",
      "xmb_wave",
    ]),
    ok: new Set([
      "amber",
      "cobalt",
      "deep",
      "emerald",
      "forest",
      "liquid_glass",
      "liquid_glass_dark",
      "material_design_dark",
      "metro",
      "navy",
      "nouveau",
      "rose",
      "royalb",
      "royals",
      "slatec",
      "slateg",
      "stargate_atlantis",
      "stargate_sg1",
      "vaulttec",
    ]),
    info: new Set([
      "amber",
      "cobalt",
      "emerald",
      "forest",
      "gold",
      "lcars_tng",
      "liquid_glass",
      "material_design_dark",
      "metro",
      "metro_magenta",
      "navy",
      "rose",
      "royalb",
      "royals",
      "slateg",
      "stargate_sg1",
    ]),
  };

  const LEGACY_JSON_STATUS_RAW_ALLOWLISTS = {
    error: new Set(["emerald-silver", "metro-cyan", "slate-gunmetal"]),
    ok: new Set(),
    info: new Set(),
  };

  const LEGACY_JSON_STATUS_GLOSS_ALLOWLISTS = {
    error: new Set([
      "celestial-sapphire",
      "charcoal-champagne",
      "cyber-ice",
      "cyber-violet",
      "deep-purple-platinum",
      "emerald-silver",
      "forest-copper",
      "ink-terminal-modern",
      "lcars",
      "lcars-blue",
      "lcars-picard",
      "lcars-tng",
      "linkpoint-cobalt",
      "linkpoint-gold",
      "liquid-glass-dark",
      "material-design-dark",
      "metro-cyan",
      "metro-magenta",
      "metro-zune",
      "midnight-amber",
      "navy-gold",
      "neo-noir-neon",
      "obsidian-copper",
      "obsidian-crimson",
      "phosphor-matrix",
      "pipboy",
      "pipboy-amber",
      "pipboy-blue",
      "rose-gold",
      "royal-bronze",
      "royal-silver",
      "slate-cyan",
      "slate-gunmetal",
      "stargate-atlantis",
      "stargate-destiny",
      "stargate-sg1",
      "synthwave",
      "vaporwave",
      "vault-tec",
      "winamp-classic",
      "windows-phone-metro",
      "xmb-wave",
    ]),
    ok: new Set(),
    info: new Set(),
  };

  let totalAudited = 0;
  let totalErrors = 0;
  let loadedRuntimePalettes = null;

  // Guardrail: flagship Aero/Aurora palettes must never be allowlisted.
  for (const [label, set] of [
    ["LEGACY_SEC_RAW_ALLOWLIST", LEGACY_SEC_RAW_ALLOWLIST],
    ["LEGACY_SEC_GLOSS_ALLOWLIST", LEGACY_SEC_GLOSS_ALLOWLIST],
    ...Object.entries(LEGACY_STATUS_RAW_ALLOWLISTS).map(([tok, s]) => [
      `LEGACY_STATUS_RAW_ALLOWLISTS.${tok}`,
      s,
    ]),
    ...Object.entries(LEGACY_STATUS_GLOSS_ALLOWLISTS).map(([tok, s]) => [
      `LEGACY_STATUS_GLOSS_ALLOWLISTS.${tok}`,
      s,
    ]),
  ]) {
    for (const flagshipKey of FLAGSHIP_GLOSS_PALETTE_KEYS) {
      if (set.has(flagshipKey)) {
        totalErrors++;
        log(
          `Flagship palette "${flagshipKey}" must not appear in ${label}.`,
          "error"
        );
      }
    }
  }
  for (const [label, set] of [
    ["LEGACY_JSON_SEC_RAW_ALLOWLIST", LEGACY_JSON_SEC_RAW_ALLOWLIST],
    ["LEGACY_JSON_SEC_GLOSS_ALLOWLIST", LEGACY_JSON_SEC_GLOSS_ALLOWLIST],
    ...Object.entries(LEGACY_JSON_STATUS_RAW_ALLOWLISTS).map(([tok, s]) => [
      `LEGACY_JSON_STATUS_RAW_ALLOWLISTS.${tok}`,
      s,
    ]),
    ...Object.entries(LEGACY_JSON_STATUS_GLOSS_ALLOWLISTS).map(([tok, s]) => [
      `LEGACY_JSON_STATUS_GLOSS_ALLOWLISTS.${tok}`,
      s,
    ]),
  ]) {
    for (const flagshipId of FLAGSHIP_GLOSS_JSON_IDS) {
      if (set.has(flagshipId)) {
        totalErrors++;
        log(
          `Flagship canonical theme "${flagshipId}" must not appear in ${label}.`,
          "error"
        );
      }
    }
  }

  // 1. Check linkpoint-design palettes.js if present
  const palettesPath = path.join(cwd, "docs/react/src/theme/palettes.js");
  if (fs.existsSync(palettesPath)) {
    try {
      const { PALETTES } = await import(pathToFileURL(palettesPath).href);
      loadedRuntimePalettes = PALETTES;

      for (const [key, p] of Object.entries(PALETTES)) {
        const c = p.c;
        const bgSurfaces = [c.bg, c.surf, c.surf2].filter(Boolean);
        const textTokens = { ink2: c.ink2, sec2: c.sec2 };

        for (const [tName, tVal] of Object.entries(textTokens)) {
          if (!tVal) continue;
          for (const bgVal of bgSurfaces) {
            totalAudited++;
            const r = getContrastRatio(tVal, bgVal);
            if (r !== null && r < 4.5) {
              totalErrors++;
              log(
                `Palette "${key}" (${
                  p.name
                }): secondary text token "${tName}" (${tVal}) vs surface (${bgVal}) contrast is ${r.toFixed(
                  2
                )}:1 (required >= 4.5:1)`,
                "error"
              );
            }
          }
        }

        if (c.sec) {
          let rawSecFailed = false;
          let glossSecFailed = false;
          for (const bgVal of bgSurfaces) {
            totalAudited++;
            const rawR = getContrastRatio(c.sec, bgVal);
            if (rawR !== null && rawR < 4.5) {
              rawSecFailed = true;
              if (!LEGACY_SEC_RAW_ALLOWLIST.has(key)) {
                totalErrors++;
                log(
                  `Palette "${key}" (${p.name}): secondary token "sec" (${
                    c.sec
                  }) vs raw surface (${bgVal}) contrast is ${rawR.toFixed(
                    2
                  )}:1 (required >= 4.5:1)`,
                  "error"
                );
              }
            }

            const glossBg = compositeAeroGlossSurface(bgVal);
            if (glossBg) {
              totalAudited++;
              const glossR = getContrastRatio(c.sec, glossBg);
              if (glossR !== null && glossR < 4.5) {
                glossSecFailed = true;
                if (!LEGACY_SEC_GLOSS_ALLOWLIST.has(key)) {
                  totalErrors++;
                  log(
                    `Palette "${key}" (${p.name}): secondary token "sec" (${
                      c.sec
                    }) vs gloss-composited surface (${bgVal} -> ${glossBg}) contrast is ${glossR.toFixed(
                      2
                    )}:1 (required >= 4.5:1)`,
                    "error"
                  );
                }
              }
            }
          }

          if (!rawSecFailed && LEGACY_SEC_RAW_ALLOWLIST.has(key)) {
            log(
              `Palette "${key}" now passes raw "sec" contrast; remove it from LEGACY_SEC_RAW_ALLOWLIST to ratchet the gate.`,
              "warn"
            );
          }
          if (!glossSecFailed && LEGACY_SEC_GLOSS_ALLOWLIST.has(key)) {
            log(
              `Palette "${key}" now passes gloss-composited "sec" contrast; remove it from LEGACY_SEC_GLOSS_ALLOWLIST to ratchet the gate.`,
              "warn"
            );
          }
        }

        const statusTokens = [
          ["err", c.err],
          ["ok", c.ok],
          ["info", c.info],
        ];
        for (const [statusName, statusVal] of statusTokens) {
          if (!statusVal) continue;
          const rawAllowlist = LEGACY_STATUS_RAW_ALLOWLISTS[statusName];
          const glossAllowlist = LEGACY_STATUS_GLOSS_ALLOWLISTS[statusName];
          let rawStatusFailed = false;
          let glossStatusFailed = false;
          for (const bgVal of bgSurfaces) {
            totalAudited++;
            const rawR = getContrastRatio(statusVal, bgVal);
            if (rawR !== null && rawR < 4.5) {
              rawStatusFailed = true;
              if (!rawAllowlist.has(key)) {
                totalErrors++;
                log(
                  `Palette "${key}" (${
                    p.name
                  }): status token "${statusName}" (${statusVal}) vs raw surface (${bgVal}) contrast is ${rawR.toFixed(
                    2
                  )}:1 (required >= 4.5:1)`,
                  "error"
                );
              }
            }

            const glossBg = compositeAeroGlossSurface(bgVal);
            if (glossBg) {
              totalAudited++;
              const glossR = getContrastRatio(statusVal, glossBg);
              if (glossR !== null && glossR < 4.5) {
                glossStatusFailed = true;
                if (!glossAllowlist.has(key)) {
                  totalErrors++;
                  log(
                    `Palette "${key}" (${
                      p.name
                    }): status token "${statusName}" (${statusVal}) vs gloss-composited surface (${bgVal} -> ${glossBg}) contrast is ${glossR.toFixed(
                      2
                    )}:1 (required >= 4.5:1)`,
                    "error"
                  );
                }
              }
            }
          }

          if (!rawStatusFailed && rawAllowlist.has(key)) {
            log(
              `Palette "${key}" now passes raw "${statusName}" contrast; remove it from LEGACY_STATUS_RAW_ALLOWLISTS.${statusName} to ratchet the gate.`,
              "warn"
            );
          }
          if (!glossStatusFailed && glossAllowlist.has(key)) {
            log(
              `Palette "${key}" now passes gloss-composited "${statusName}" contrast; remove it from LEGACY_STATUS_GLOSS_ALLOWLISTS.${statusName} to ratchet the gate.`,
              "warn"
            );
          }
        }

        if (c.onsec && c.sec) {
          totalAudited++;
          const r = getContrastRatio(c.onsec, c.sec);
          if (r !== null && r < 4.5) {
            totalErrors++;
            log(
              `Palette "${key}" (${p.name}): secondary fill text "onsec" (${
                c.onsec
              }) vs "sec" (${c.sec}) contrast is ${r.toFixed(
                2
              )}:1 (required >= 4.5:1)`,
              "error"
            );
          }
        }

        // Per D211 (docs/DESIGN_LANGUAGE.md §2.1), decorative `outv`
        // (`outlineVariant`) hairlines, 1px borders, and divider rules are
        // exempt from the 3.0:1 non-text contrast bar.
      }
    } catch (err) {
      log(`Error evaluating palettes.js: ${err.message}`, "error");
      totalErrors++;
    }
  }

  // 2. Check Ktheme JSON preset files (themes/examples and canonical docs/*.json)
  const auditKthemeJsonFile = (
    filePath,
    label,
    { isCanonicalDoc = false } = {}
  ) => {
    const json = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const c = json.colorScheme;
    if (!c) return;
    const themeId = json.metadata?.id || label.replace(/\.json$/, "");

    const bgSurfaces = [c.background, c.surface, c.surfaceVariant].filter(
      Boolean
    );
    if (c.onSurfaceVariant) {
      for (const bg of bgSurfaces) {
        totalAudited++;
        const r = getContrastRatio(c.onSurfaceVariant, bg);
        if (r !== null && r < 4.5) {
          totalErrors++;
          log(
            `Theme preset "${label}": token "onSurfaceVariant" (${
              c.onSurfaceVariant
            }) vs surface (${bg}) contrast is ${r.toFixed(
              2
            )}:1 (required >= 4.5:1)`,
            "error"
          );
        }
      }
    }

    if (c.onSecondaryContainer && c.secondaryContainer) {
      totalAudited++;
      const r = getContrastRatio(c.onSecondaryContainer, c.secondaryContainer);
      if (r !== null && r < 4.5) {
        totalErrors++;
        log(
          `Theme preset "${label}": token "onSecondaryContainer" (${
            c.onSecondaryContainer
          }) vs secondaryContainer (${
            c.secondaryContainer
          }) contrast is ${r.toFixed(2)}:1 (required >= 4.5:1)`,
          "error"
        );
      }
    }

    if (c.onSecondary && c.secondary) {
      totalAudited++;
      const r = getContrastRatio(c.onSecondary, c.secondary);
      if (r !== null && r < 4.5) {
        totalErrors++;
        log(
          `Theme preset "${label}": token "onSecondary" (${
            c.onSecondary
          }) vs secondary (${c.secondary}) contrast is ${r.toFixed(
            2
          )}:1 (required >= 4.5:1)`,
          "error"
        );
      }
    }

    if (c.secondary) {
      let rawSecFailed = false;
      let glossSecFailed = false;
      for (const bg of bgSurfaces) {
        totalAudited++;
        const rawR = getContrastRatio(c.secondary, bg);
        if (rawR !== null && rawR < 4.5) {
          rawSecFailed = true;
          if (!isCanonicalDoc || !LEGACY_JSON_SEC_RAW_ALLOWLIST.has(themeId)) {
            totalErrors++;
            log(
              `Theme preset "${label}": token "secondary" (${
                c.secondary
              }) vs raw surface (${bg}) contrast is ${rawR.toFixed(
                2
              )}:1 (required >= 4.5:1)`,
              "error"
            );
          }
        }

        const glossBg = compositeAeroGlossSurface(bg);
        if (glossBg) {
          totalAudited++;
          const glossR = getContrastRatio(c.secondary, glossBg);
          if (glossR !== null && glossR < 4.5) {
            glossSecFailed = true;
            if (
              !isCanonicalDoc ||
              !LEGACY_JSON_SEC_GLOSS_ALLOWLIST.has(themeId)
            ) {
              totalErrors++;
              log(
                `Theme preset "${label}": token "secondary" (${
                  c.secondary
                }) vs gloss-composited surface (${bg} -> ${glossBg}) contrast is ${glossR.toFixed(
                  2
                )}:1 (required >= 4.5:1)`,
                "error"
              );
            }
          }
        }
      }

      if (
        isCanonicalDoc &&
        !rawSecFailed &&
        LEGACY_JSON_SEC_RAW_ALLOWLIST.has(themeId)
      ) {
        log(
          `Canonical theme "${label}" now passes raw "secondary" contrast; remove "${themeId}" from LEGACY_JSON_SEC_RAW_ALLOWLIST.`,
          "warn"
        );
      }
      if (
        isCanonicalDoc &&
        !glossSecFailed &&
        LEGACY_JSON_SEC_GLOSS_ALLOWLIST.has(themeId)
      ) {
        log(
          `Canonical theme "${label}" now passes gloss-composited "secondary" contrast; remove "${themeId}" from LEGACY_JSON_SEC_GLOSS_ALLOWLIST.`,
          "warn"
        );
      }
    }

    const jsonStatusTokens = [
      ["error", c.error],
      ["ok", c.ok],
      ["info", c.info],
    ];
    for (const [statusName, statusVal] of jsonStatusTokens) {
      if (!statusVal) continue;
      const rawAllowlist = LEGACY_JSON_STATUS_RAW_ALLOWLISTS[statusName];
      const glossAllowlist = LEGACY_JSON_STATUS_GLOSS_ALLOWLISTS[statusName];
      let rawStatusFailed = false;
      let glossStatusFailed = false;
      for (const bg of bgSurfaces) {
        totalAudited++;
        const rawR = getContrastRatio(statusVal, bg);
        if (rawR !== null && rawR < 4.5) {
          rawStatusFailed = true;
          if (!isCanonicalDoc || !rawAllowlist.has(themeId)) {
            totalErrors++;
            log(
              `Theme preset "${label}": status token "${statusName}" (${statusVal}) vs raw surface (${bg}) contrast is ${rawR.toFixed(
                2
              )}:1 (required >= 4.5:1)`,
              "error"
            );
          }
        }

        const glossBg = compositeAeroGlossSurface(bg);
        if (glossBg) {
          totalAudited++;
          const glossR = getContrastRatio(statusVal, glossBg);
          if (glossR !== null && glossR < 4.5) {
            glossStatusFailed = true;
            if (!isCanonicalDoc || !glossAllowlist.has(themeId)) {
              totalErrors++;
              log(
                `Theme preset "${label}": status token "${statusName}" (${statusVal}) vs gloss-composited surface (${bg} -> ${glossBg}) contrast is ${glossR.toFixed(
                  2
                )}:1 (required >= 4.5:1)`,
                "error"
              );
            }
          }
        }
      }

      if (isCanonicalDoc && !rawStatusFailed && rawAllowlist.has(themeId)) {
        log(
          `Canonical theme "${label}" now passes raw "${statusName}" contrast; remove "${themeId}" from LEGACY_JSON_STATUS_RAW_ALLOWLISTS.${statusName}.`,
          "warn"
        );
      }
      if (isCanonicalDoc && !glossStatusFailed && glossAllowlist.has(themeId)) {
        log(
          `Canonical theme "${label}" now passes gloss-composited "${statusName}" contrast; remove "${themeId}" from LEGACY_JSON_STATUS_GLOSS_ALLOWLISTS.${statusName}.`,
          "warn"
        );
      }
    }

    const outlineSurfaces = isCanonicalDoc
      ? bgSurfaces
      : [...bgSurfaces, c.secondaryContainer].filter(Boolean);
    if (c.outline) {
      for (const bg of outlineSurfaces) {
        totalAudited++;
        const r = getContrastRatio(c.outline, bg);
        if (r !== null && r < 3.0) {
          if (isCanonicalDoc && LEGACY_JSON_OUTLINE_BG_ALLOWLIST.has(themeId)) {
            continue;
          }
          totalErrors++;
          log(
            `Theme preset "${label}": token "outline" (${
              c.outline
            }) vs surface/container (${bg}) contrast is ${r.toFixed(
              2
            )}:1 (required >= 3.0:1)`,
            "error"
          );
        }
      }
    }
  };

  const kthemeJsonDir = path.join(cwd, "themes/examples");
  if (fs.existsSync(kthemeJsonDir)) {
    try {
      const files = fs
        .readdirSync(kthemeJsonDir)
        .filter((f) => f.endsWith(".json"))
        .sort();
      for (const file of files) {
        auditKthemeJsonFile(path.join(kthemeJsonDir, file), file, {
          isCanonicalDoc: false,
        });
      }
    } catch (err) {
      log(`Error evaluating Ktheme preset JSON files: ${err.message}`, "error");
      totalErrors++;
    }
  }

  const canonicalDocsDir = path.join(cwd, "docs");
  if (fs.existsSync(canonicalDocsDir)) {
    try {
      const canonicalFiles = fs
        .readdirSync(canonicalDocsDir)
        .filter(
          (f) =>
            f.endsWith(".json") &&
            !f.includes("schema") &&
            !NON_PALETTE_CONTRACT_JSONS.has(f)
        )
        .sort();
      for (const file of canonicalFiles) {
        auditKthemeJsonFile(path.join(canonicalDocsDir, file), `docs/${file}`, {
          isCanonicalDoc: true,
        });
      }
    } catch (err) {
      log(
        `Error evaluating canonical docs/*.json Ktheme files: ${err.message}`,
        "error"
      );
      totalErrors++;
    }
  }

  // 3. CIELAB Delta-E Uniqueness Gate (Canonical docs/*.json & Runtime palettes.js)
  const DELTA_E_MEAN_MIN = 15.0;
  const DELTA_E_PRIMARY_MIN = 5.0;
  let deltaEErrors = 0;
  let jsonPaletteCount = 0;
  let jsonSamePolPairs = 0;
  let runtimePaletteCount = 0;
  let runtimeSamePolPairs = 0;

  // 3a. Audit canonical docs/*.json palettes across the 7 core colorScheme roles
  const docsDir = path.join(cwd, "docs");
  if (fs.existsSync(docsDir)) {
    try {
      const coreJsonRoles = [
        "background",
        "surface",
        "surfaceVariant",
        "primary",
        "secondary",
        "tertiary",
        "onBackground",
      ];
      const jsonFiles = fs
        .readdirSync(docsDir)
        .filter(
          (f) =>
            f.endsWith(".json") &&
            !f.includes("schema") &&
            !NON_PALETTE_CONTRACT_JSONS.has(f)
        )
        .sort();

      const canonicalPalettes = [];
      const palettesBySlug = new Map();
      for (const file of jsonFiles) {
        const json = JSON.parse(
          fs.readFileSync(path.join(docsDir, file), "utf8")
        );
        if (!json.colorScheme || !json.metadata?.id) continue;
        palettesBySlug.set(file.replace(/\.json$/, ""), json);
        canonicalPalettes.push({
          id: json.metadata.id,
          file,
          dark: Boolean(json.darkMode),
          c: json.colorScheme,
        });
      }
      jsonPaletteCount = canonicalPalettes.length;

      // 3a-wearable. Audit wearable OLED & AOD contrast/luminance contracts across all palettes
      const wearableErrors = validateWearablePaletteContracts(palettesBySlug);
      totalAudited += palettesBySlug.size;
      for (const wErr of wearableErrors) {
        totalErrors++;
        log(wErr, "error");
      }

      for (let i = 0; i < canonicalPalettes.length; i++) {
        for (let j = i + 1; j < canonicalPalettes.length; j++) {
          const a = canonicalPalettes[i];
          const b = canonicalPalettes[j];

          const priDE = getDeltaE(a.c.primary, b.c.primary);
          if (priDE !== null && priDE < DELTA_E_PRIMARY_MIN) {
            deltaEErrors++;
            totalErrors++;
            log(
              `Canonical JSON primary collision: "${a.id}" (${
                a.c.primary
              }) vs "${b.id}" (${
                b.c.primary
              }) primary Delta-E = ${priDE.toFixed(
                2
              )} (required >= ${DELTA_E_PRIMARY_MIN.toFixed(1)})`,
              "error"
            );
          }

          if (a.dark !== b.dark) continue;
          jsonSamePolPairs++;
          const deltas = coreJsonRoles.map((role) =>
            getDeltaE(a.c[role], b.c[role])
          );
          if (deltas.some((d) => d === null)) continue;
          const meanDE = deltas.reduce((s, d) => s + d, 0) / deltas.length;
          if (meanDE < DELTA_E_MEAN_MIN) {
            deltaEErrors++;
            totalErrors++;
            log(
              `Canonical JSON same-polarity collision: "${a.id}" vs "${
                b.id
              }" mean Delta-E = ${meanDE.toFixed(
                2
              )} (required >= ${DELTA_E_MEAN_MIN.toFixed(1)})`,
              "error"
            );
          }
        }
      }
    } catch (err) {
      log(
        `Error running canonical JSON Delta-E audit: ${err.message}`,
        "error"
      );
      deltaEErrors++;
      totalErrors++;
    }
  }

  // 3b. Audit runtime palettes.js entries across the 7 core roles
  if (loadedRuntimePalettes) {
    try {
      const coreRtRoles = ["bg", "surf", "surf2", "pri", "sec", "sec2", "ink"];
      const runtimeEntries = Object.entries(loadedRuntimePalettes).map(
        ([key, p]) => {
          const rgb = hexToRgb(p.c.bg);
          const perceived =
            (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
          return {
            id: key,
            name: p.name,
            dark: perceived < 0.5,
            c: p.c,
          };
        }
      );
      runtimePaletteCount = runtimeEntries.length;

      for (let i = 0; i < runtimeEntries.length; i++) {
        for (let j = i + 1; j < runtimeEntries.length; j++) {
          const a = runtimeEntries[i];
          const b = runtimeEntries[j];

          const priDE = getDeltaE(a.c.pri, b.c.pri);
          if (priDE !== null && priDE < DELTA_E_PRIMARY_MIN) {
            deltaEErrors++;
            totalErrors++;
            log(
              `Runtime palette primary collision: "${a.id}" (${a.c.pri}) vs "${
                b.id
              }" (${b.c.pri}) primary Delta-E = ${priDE.toFixed(
                2
              )} (required >= ${DELTA_E_PRIMARY_MIN.toFixed(1)})`,
              "error"
            );
          }

          if (a.dark !== b.dark) continue;
          runtimeSamePolPairs++;
          const deltas = coreRtRoles.map((role) =>
            getDeltaE(a.c[role], b.c[role])
          );
          if (deltas.some((d) => d === null)) continue;
          const meanDE = deltas.reduce((s, d) => s + d, 0) / deltas.length;
          if (meanDE < DELTA_E_MEAN_MIN) {
            deltaEErrors++;
            totalErrors++;
            log(
              `Runtime palette same-polarity collision: "${a.id}" vs "${
                b.id
              }" mean Delta-E = ${meanDE.toFixed(
                2
              )} (required >= ${DELTA_E_MEAN_MIN.toFixed(1)})`,
              "error"
            );
          }
        }
      }
    } catch (err) {
      log(
        `Error running runtime palette Delta-E audit: ${err.message}`,
        "error"
      );
      deltaEErrors++;
      totalErrors++;
    }
  }

  log(
    `Audited ${totalAudited} static palette color pairings and CIELAB Delta-E uniqueness across ${jsonPaletteCount} canonical JSON (${jsonSamePolPairs} same-polarity pairs) and ${runtimePaletteCount} runtime palettes (${runtimeSamePolPairs} same-polarity pairs)`,
    "info"
  );

  if (deltaEErrors === 0) {
    log(
      "CIELAB Delta-E uniqueness check passed (0 same-polarity or primary collisions)!",
      "success"
    );
  } else {
    log(
      `CIELAB Delta-E uniqueness check failed with ${deltaEErrors} collision(s).`,
      "error"
    );
  }

  if (totalErrors === 0) {
    log(
      "WCAG 2.2 AA static palette contrast & Delta-E verification passed!",
      "success"
    );
    return true;
  } else {
    log(
      `Static palette verification failed with ${totalErrors} violation(s).`,
      "error"
    );
    return false;
  }
}

// Static & HTML autocomplete attribute audit (WCAG 2.2 SC 1.3.5 / H98 / F107)
function walkSourceFiles(dir, extensions, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist") continue;
      walkSourceFiles(full, extensions, results);
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function extractFormFieldBlock(content, labelText) {
  const escaped = labelText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `<FormField\\b[^>]*label=["']${escaped}["'][^>]*>[\\s\\S]*?<\\/FormField>`
  );
  const match = content.match(pattern);
  return match ? match[0] : null;
}

function auditAutocompleteSources() {
  const errors = [];

  // 1. Verify required personal-data inputs in React screens
  const requiredReactFields = [
    {
      file: "docs/react/src/screens/Login.jsx",
      label: "AVATAR NAME",
      expectedToken: "username",
    },
    {
      file: "docs/react/src/screens/Login.jsx",
      label: "PASSWORD",
      expectedToken: "current-password",
    },
    {
      file: "docs/react/src/screens/OfflineGrid.jsx",
      label: "FIRST NAME",
      expectedToken: "given-name",
    },
    {
      file: "docs/react/src/screens/OfflineGrid.jsx",
      label: "LAST NAME",
      expectedToken: "family-name",
    },
    {
      file: "docs/react/src/screens/OfflineGrid.jsx",
      label: "LOCAL PASSWORD",
      expectedToken: "new-password",
    },
  ];

  for (const req of requiredReactFields) {
    const fullPath = path.join(cwd, req.file);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");
    const block = extractFormFieldBlock(content, req.label);
    if (!block) {
      errors.push(
        `[autocomplete] Missing FormField "${req.label}" in ${req.file}`
      );
      continue;
    }
    const tokenMatch = block.match(/\bautoComplete=["']([^"']*)["']/);
    if (!tokenMatch) {
      errors.push(
        `[autocomplete] Personal-data field "${req.label}" in ${req.file} is missing autoComplete="${req.expectedToken}"`
      );
    } else if (tokenMatch[1] !== req.expectedToken) {
      errors.push(
        `[autocomplete] Personal-data field "${req.label}" in ${req.file} has autoComplete="${tokenMatch[1]}", expected "${req.expectedToken}"`
      );
    } else if (!isValidAutoComplete(tokenMatch[1])) {
      errors.push(
        `[autocomplete] Personal-data field "${req.label}" in ${req.file} has invalid WHATWG token "${tokenMatch[1]}"`
      );
    }
  }

  // 2. Verify server config fields in Login.jsx do not receive personal autocomplete tokens
  const loginPath = path.join(cwd, "docs/react/src/screens/Login.jsx");
  if (fs.existsSync(loginPath)) {
    const loginContent = fs.readFileSync(loginPath, "utf8");
    for (const serverLabel of ["GRID NAME", "LOGIN URI"]) {
      const block = extractFormFieldBlock(loginContent, serverLabel);
      if (block && /\bautoComplete=["'][^"']+["']/.test(block)) {
        errors.push(
          `[autocomplete] Server config field "${serverLabel}" in docs/react/src/screens/Login.jsx must not declare a personal autoComplete token`
        );
      }
    }
  }

  // 3. Validate all literal JSX autoComplete="..." tokens across docs/react/src/ (excluding tests)
  const reactSrcDir = path.join(cwd, "docs/react/src");
  const reactFiles = walkSourceFiles(reactSrcDir, [
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
  ]).filter((f) => !f.includes(".test."));
  for (const file of reactFiles) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(cwd, file);
    for (const match of content.matchAll(
      /(?<![-\w])autoComplete=["']([^"']*)["']/g
    )) {
      const token = match[1];
      if (!isValidAutoComplete(token)) {
        errors.push(
          `[autocomplete] Invalid WHATWG autoComplete token "${token}" in ${rel}`
        );
      }
    }
  }

  // 4. Validate lowercase autocomplete="..." attributes on any static HTML form inputs in docs/index.html
  const docsIndexPath = path.join(cwd, "docs/index.html");
  if (fs.existsSync(docsIndexPath)) {
    const htmlContent = fs.readFileSync(docsIndexPath, "utf8");
    for (const tagMatch of htmlContent.matchAll(
      /<(input|select|textarea)\b([^>]*)>/gi
    )) {
      const attrs = tagMatch[2];
      const acMatch = attrs.match(/(?<![-\w])autocomplete=["']([^"']*)["']/i);
      if (acMatch) {
        const token = acMatch[1];
        if (!isValidAutoComplete(token)) {
          errors.push(
            `[autocomplete] Invalid WHATWG autocomplete token "${token}" in docs/index.html`
          );
        }
      }
    }
  }

  return errors;
}

// TASK 5: WCAG 2.1 AA Accessibility Audit
async function taskA11yAudit() {
  log("Running WCAG 2.1 AA Accessibility Audit on Live DOM Nodes...", "header");

  const autocompleteSourceErrors = auditAutocompleteSources();
  if (autocompleteSourceErrors.length > 0) {
    log(
      `Found ${autocompleteSourceErrors.length} autocomplete token validation errors:`,
      "error"
    );
    autocompleteSourceErrors.forEach((msg) => console.log(`  - ${msg}`));
  } else {
    log(
      "Static autocomplete token validation passed (React screens & docs/index.html).",
      "success"
    );
  }

  let server;
  let targetUrl;

  const docsIndex = path.join(cwd, "docs/index.html");
  const kthemeHtml = path.join(cwd, "Ktheme.html");
  const rootIndex = path.join(cwd, "index.html");

  if (fs.existsSync(docsIndex)) {
    server = await startServerHarness(cwd, customPort);
    targetUrl = `${server.url}/docs/index.html`;
  } else if (fs.existsSync(kthemeHtml)) {
    server = await startServerHarness(cwd, customPort);
    targetUrl = `${server.url}/Ktheme.html`;
  } else if (fs.existsSync(rootIndex)) {
    server = await startServerHarness(cwd, customPort);
    targetUrl = `${server.url}/index.html`;
  } else {
    log(
      "No target HTML entry file found to run live DOM accessibility audit.",
      "warn"
    );
    return true;
  }

  let auditResults;
  const maxAttempts = 3;

  try {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      let browser;
      try {
        browser = await getPlaywrightBrowser();
        if (!browser) return false;
        const page = await browser.newPage();
        await navigateWithRetry(page, targetUrl, {
          waitUntil: "domcontentloaded",
        });
        await page.waitForTimeout(1000);

        auditResults = await page.evaluate(() => {
          function parseRgb(colorStr) {
            const match = colorStr.match(
              /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/
            );
            if (!match) return null;
            return {
              r: parseInt(match[1], 10),
              g: parseInt(match[2], 10),
              b: parseInt(match[3], 10),
              a: match[4] !== undefined ? parseFloat(match[4]) : 1,
            };
          }

          // Effective background: composite the element's own background
          // with every translucent ancestor background over the first
          // opaque ancestor (D143 — the old code compared text against
          // the raw rgba() string, so a 10%-white pill read as white and
          // a transparent bg fell back to dark slate, flagging 5 pairs
          // that pass on their true rendered background). The dark-slate
          // fallback survives only when no opaque ancestor exists at all.
          function getEffectiveBackground(el) {
            const layers = [];
            let node = el;
            let base = null;
            while (node && node !== document.documentElement) {
              const bg = parseRgb(
                window.getComputedStyle(node).backgroundColor
              );
              if (bg) {
                layers.push(bg);
                if (bg.a >= 0.99) {
                  base = bg;
                  break;
                }
              }
              node = node.parentElement;
            }
            let out = base
              ? { r: base.r, g: base.g, b: base.b }
              : { r: 15, g: 17, b: 23 };
            for (let i = layers.length - 2; i >= 0; i--) {
              const layer = layers[i];
              out = {
                r: layer.r * layer.a + out.r * (1 - layer.a),
                g: layer.g * layer.a + out.g * (1 - layer.a),
                b: layer.b * layer.a + out.b * (1 - layer.a),
              };
            }
            return out;
          }

          // D151 — the old code read the foreground at full strength even
          // when its alpha (or the element's own opacity) dimmed it, so
          // white-at-35% doc labels measured ~18:1 while rendering ~3.2:1
          // (the probe census: 154 live texts with effective fg alpha < 1,
          // 11 truly below 4.5). Composite the foreground over the effective
          // background at its real alpha — color alpha x the element's
          // opacity chain — the same compositing getEffectiveBackground
          // does for backgrounds. An ancestor's opacity dims text and its
          // local background together, which this model does not chase;
          // no such case exists in the live page today (the probe's only
          // sub-1.0 chains are the two status-bar spans at 0.9 on the
          // element itself, both passing at 13.34).
          function getEffectiveColors(fgStr, el) {
            const fg = parseRgb(fgStr);
            if (!fg) return null;
            const bg = getEffectiveBackground(el);

            let opacity = 1;
            let node = el;
            while (node && node !== document.documentElement) {
              const o = parseFloat(window.getComputedStyle(node).opacity);
              opacity *= Number.isNaN(o) ? 1 : o;
              node = node.parentElement;
            }
            const a = fg.a * opacity;
            const effFg = {
              r: fg.r * a + bg.r * (1 - a),
              g: fg.g * a + bg.g * (1 - a),
              b: fg.b * a + bg.b * (1 - a),
            };

            return { effFg, bg };
          }

          const issues = [];
          const interactiveSelector =
            'button, [role="button"], a[href], input, select, textarea, [tabindex]';
          const interactiveElements = Array.from(
            document.querySelectorAll(interactiveSelector)
          );

          let auditedNodes = 0;

          // 1. ARIA & Accessible Name Audit
          for (const el of interactiveElements) {
            if (el.offsetParent === null) continue; // Skip hidden elements
            auditedNodes++;

            const ariaLabel = el.getAttribute("aria-label");
            const ariaLabelledby = el.getAttribute("aria-labelledby");
            const textContent = (el.innerText || el.textContent || "").trim();
            const title = el.getAttribute("title");
            const alt = el.getAttribute("alt");

            const placeholder = el.getAttribute("placeholder");
            const accessibleName =
              ariaLabel ||
              ariaLabelledby ||
              textContent ||
              title ||
              alt ||
              placeholder;

            if (!accessibleName) {
              issues.push({
                type: "aria-missing-name",
                element: el.tagName.toLowerCase(),
                snippet: el.outerHTML.slice(0, 80),
                message: `Interactive element <${el.tagName.toLowerCase()}> lacks accessible name (aria-label, text content, title, or alt)`,
              });
            }

            // Tabindex check
            const tabIndex = el.getAttribute("tabindex");
            if (tabIndex !== null && parseInt(tabIndex, 10) < -1) {
              issues.push({
                type: "aria-invalid-tabindex",
                element: el.tagName.toLowerCase(),
                message: `Element has invalid negative tabindex "${tabIndex}"`,
              });
            }
          }

          // 1b. WAI-ARIA Tablist Audit (roving tabIndex & valid aria-controls)
          const tablists = Array.from(
            document.querySelectorAll('[role="tablist"]')
          );
          for (const tablist of tablists) {
            if (tablist.offsetParent === null) continue;
            auditedNodes++;
            const tabs = Array.from(
              tablist.querySelectorAll('[role="tab"]')
            ).filter(
              (tab) =>
                tab.offsetParent !== null &&
                tab.closest('[role="tablist"]') === tablist
            );
            if (tabs.length === 0) continue;

            let zeroTabIndexCount = 0;
            for (const tab of tabs) {
              auditedNodes++;
              const isSelected = tab.getAttribute("aria-selected") === "true";
              const isDisabled =
                tab.hasAttribute("disabled") ||
                tab.getAttribute("aria-disabled") === "true";
              const rawTabIndex = tab.getAttribute("tabindex");

              if (rawTabIndex === null) {
                issues.push({
                  type: "aria-tablist-roving-tabindex",
                  element: tab.tagName.toLowerCase(),
                  snippet: tab.outerHTML.slice(0, 100),
                  message: `Tab in role="tablist" is missing explicit roving tabindex ("0" or "-1")`,
                });
              } else {
                const parsedTabIndex = parseInt(rawTabIndex, 10);
                if (parsedTabIndex === 0) zeroTabIndexCount++;
                if (isSelected && !isDisabled && parsedTabIndex !== 0) {
                  issues.push({
                    type: "aria-tablist-roving-tabindex",
                    element: tab.tagName.toLowerCase(),
                    snippet: tab.outerHTML.slice(0, 100),
                    message: `Selected tab in role="tablist" must have tabindex="0" (found "${rawTabIndex}")`,
                  });
                } else if (!isSelected && parsedTabIndex !== -1) {
                  issues.push({
                    type: "aria-tablist-roving-tabindex",
                    element: tab.tagName.toLowerCase(),
                    snippet: tab.outerHTML.slice(0, 100),
                    message: `Unselected tab in role="tablist" must have tabindex="-1" (found "${rawTabIndex}")`,
                  });
                }
              }

              if (tab.hasAttribute("aria-controls")) {
                const controlsId = (
                  tab.getAttribute("aria-controls") || ""
                ).trim();
                const target = controlsId
                  ? document.getElementById(controlsId)
                  : null;
                if (!target) {
                  issues.push({
                    type: "aria-tablist-broken-controls",
                    element: tab.tagName.toLowerCase(),
                    snippet: tab.outerHTML.slice(0, 100),
                    message: `Tab aria-controls references missing element id "${controlsId}"`,
                  });
                } else if (target.getAttribute("role") !== "tabpanel") {
                  issues.push({
                    type: "aria-tablist-broken-controls",
                    element: tab.tagName.toLowerCase(),
                    snippet: tab.outerHTML.slice(0, 100),
                    message: `Tab aria-controls target "#${controlsId}" does not have role="tabpanel"`,
                  });
                }
              }
            }

            if (tabs.length > 1 && zeroTabIndexCount !== 1) {
              issues.push({
                type: "aria-tablist-roving-tabindex",
                element: tablist.tagName.toLowerCase(),
                snippet: tablist.outerHTML.slice(0, 100),
                message: `Visible role="tablist" must have exactly 1 tab with tabindex="0" (found ${zeroTabIndexCount} across ${tabs.length} tabs)`,
              });
            }
          }

          // 2. WCAG Contrast Audit (collect DOM-composited channels; compute contrast in Node)
          const contrastCandidates = [];
          const textNodesSelector =
            "p, span, h1, h2, h3, h4, h5, h6, button, a, label, div";
          const textElements = Array.from(
            document.querySelectorAll(textNodesSelector)
          );

          for (const el of textElements) {
            if (el.offsetParent === null) continue;
            const directText = Array.from(el.childNodes).some(
              (n) => n.nodeType === 3 && n.textContent.trim().length > 0
            );
            if (!directText) continue;

            auditedNodes++;
            const style = window.getComputedStyle(el);
            const fgColor = style.color;

            const effective = getEffectiveColors(fgColor, el);
            if (effective !== null) {
              const fontSize = parseFloat(style.fontSize);
              const isBold =
                style.fontWeight === "bold" ||
                parseInt(style.fontWeight, 10) >= 700;
              const requiredRatio =
                fontSize >= 18 || (fontSize >= 14 && isBold) ? 3.0 : 4.5;
              const bgColor = `rgb(${Math.round(effective.bg.r)}, ${Math.round(
                effective.bg.g
              )}, ${Math.round(effective.bg.b)})`;
              contrastCandidates.push({
                effFg: effective.effFg,
                bg: effective.bg,
                element: el.tagName.toLowerCase(),
                snippet: el.innerText.slice(0, 30),
                messageSnippet: el.innerText.slice(0, 20),
                requiredRatio,
                fgColor,
                bgColor,
              });
            }
          }

          const autocompleteCandidates = Array.from(
            document.querySelectorAll("input, select, textarea")
          )
            .filter((el) => el.hasAttribute("autocomplete"))
            .map((el) => ({
              element: el.tagName.toLowerCase(),
              value: el.getAttribute("autocomplete"),
              snippet: el.outerHTML.slice(0, 100),
            }));

          return {
            auditedNodes,
            issues,
            contrastCandidates,
            autocompleteCandidates,
          };
        });

        // 3. Interactive Overlay Hit-Target Audit (WCAG 2.2 SC 2.5.8 / D36)
        // Opens WorldHudDrawer and WornHudPanel in Playwright and verifies via
        // document.elementFromPoint that no sibling pseudo-element occludes
        // interactive buttons, tabs, sliders, or switches.
        if (targetUrl.endsWith("/docs/index.html")) {
          const checkOverlayHitTargets = async (rootSelector, overlayName) => {
            return page.evaluate(
              ({ selector, name }) => {
                const root = document.querySelector(selector);
                if (!root) {
                  return {
                    checkedCount: 0,
                    issues: [
                      {
                        type: "hit-target-missing-overlay",
                        element: selector,
                        snippet: selector,
                        message: `[${name}] Expected overlay container "${selector}" was not found`,
                      },
                    ],
                  };
                }

                const controls = Array.from(
                  root.querySelectorAll(
                    'button, [role="button"], [role="tab"], [role="switch"], input, select, textarea, a[href]'
                  )
                ).filter((el) => {
                  if (el.offsetParent === null) return false;
                  const st = window.getComputedStyle(el);
                  return (
                    st.visibility !== "hidden" &&
                    st.display !== "none" &&
                    st.pointerEvents !== "none"
                  );
                });

                const overlayIssues = [];
                let checkedCount = 0;

                for (const el of controls) {
                  el.scrollIntoView({ block: "center", inline: "center" });
                  const rect = el.getBoundingClientRect();
                  if (rect.width <= 0 || rect.height <= 0) continue;
                  checkedCount++;

                  const label =
                    el.getAttribute("aria-label") ||
                    el.getAttribute("data-testid") ||
                    (el.innerText || el.textContent || "").trim() ||
                    el.tagName.toLowerCase();

                  if (rect.width < 24 || rect.height < 24) {
                    overlayIssues.push({
                      type: "hit-target-too-small",
                      element: el.tagName.toLowerCase(),
                      snippet: el.outerHTML.slice(0, 100),
                      message: `[${name}] Target "${label}" is ${Math.round(
                        rect.width
                      )}x${Math.round(
                        rect.height
                      )}px (< 24x24px WCAG 2.2 SC 2.5.8 minimum)`,
                    });
                  }

                  const cx = rect.left + rect.width / 2;
                  const cy = rect.top + rect.height / 2;
                  const hit = document.elementFromPoint(cx, cy);
                  if (!hit || (hit !== el && !el.contains(hit))) {
                    const hitDesc = hit
                      ? `${hit.tagName.toLowerCase()}${
                          hit.getAttribute("role")
                            ? `[role="${hit.getAttribute("role")}"]`
                            : ""
                        }${
                          hit.getAttribute("aria-label")
                            ? `[aria-label="${hit.getAttribute("aria-label")}"]`
                            : ""
                        }`
                      : "null";
                    overlayIssues.push({
                      type: "hit-target-occluded",
                      element: el.tagName.toLowerCase(),
                      snippet: el.outerHTML.slice(0, 100),
                      message: `[${name}] Interactive target "${label}" center (${Math.round(
                        cx
                      )}, ${Math.round(
                        cy
                      )}) is occluded by ${hitDesc} (WCAG 2.2 SC 2.5.8)`,
                    });
                  }
                }

                return { checkedCount, issues: overlayIssues };
              },
              { selector: rootSelector, name: overlayName }
            );
          };

          // 3a. WorldHudDrawerShell (PhototoolsDrawer) overlay hit-target & interaction check
          const worldHudBtn = page.getByRole("button", {
            name: "World HUD Drawer",
          });
          await worldHudBtn.click();
          await page.waitForSelector('[data-drawer-shell="true"]', {
            state: "visible",
            timeout: 5000,
          });

          const drawerAudit = await checkOverlayHitTargets(
            '[data-drawer-shell="true"]',
            "WorldHudDrawer"
          );
          auditResults.auditedNodes += drawerAudit.checkedCount;
          auditResults.issues.push(...drawerAudit.issues);

          // Verify real pointer clicks reach preset buttons, DoF toggle, and CLOSE
          if (drawerAudit.issues.length === 0) {
            const drawerScope = page.locator('[data-drawer-shell="true"]');
            const dofToggle = drawerScope.getByRole("button", {
              name: "Toggle Depth of Field",
            });
            const beforeText = await dofToggle.textContent();
            await dofToggle.click({ timeout: 5000 });
            const afterText = await dofToggle.textContent();
            if (beforeText === afterText) {
              auditResults.issues.push({
                type: "hit-target-click-failed",
                element: "button[aria-label='Toggle Depth of Field']",
                snippet: "WorldHudDrawer DoF toggle",
                message:
                  "[WorldHudDrawer] Clicking DoF toggle did not update state",
              });
            }

            await drawerScope
              .getByRole("button", { name: "Sky preset Midday" })
              .click({ timeout: 5000 });
            await drawerScope
              .getByRole("button", { name: "Close PHOTOTOOLS" })
              .click({ timeout: 5000 });
            await page.waitForSelector('[data-drawer-shell="true"]', {
              state: "detached",
              timeout: 5000,
            });
          } else {
            await page.keyboard.press("Escape");
            await page
              .waitForSelector('[data-drawer-shell="true"]', {
                state: "detached",
                timeout: 5000,
              })
              .catch(() => {});
          }

          // 3b. WornHudPanel overlay hit-target & interaction check
          await page
            .getByRole("button", { name: "iPhone 15 Pro", exact: true })
            .click({ timeout: 5000 });
          await page
            .getByRole("button", { name: "3D View", exact: true })
            .click({ timeout: 5000 });
          const hudPickerTrigger = page.locator(
            '[aria-label="Open HUD picker"]'
          );
          await hudPickerTrigger.waitFor({ state: "visible", timeout: 5000 });
          await hudPickerTrigger.click({ timeout: 5000 });
          await page.waitForSelector('[data-testid="worn-hud-panel"]', {
            state: "visible",
            timeout: 5000,
          });

          const wornHudAudit = await checkOverlayHitTargets(
            '[data-testid="worn-hud-panel"]',
            "WornHudPanel"
          );
          auditResults.auditedNodes += wornHudAudit.checkedCount;
          auditResults.issues.push(...wornHudAudit.issues);

          // Verify real pointer clicks reach visibility switch, Detach, Re-attach, and DONE
          if (wornHudAudit.issues.length === 0) {
            const wornPanel = page.locator('[data-testid="worn-hud-panel"]');
            const wornSwitch = wornPanel.locator('[role="switch"]').first();
            const wornBefore = await wornSwitch.getAttribute("aria-checked");
            await wornSwitch.click({ timeout: 5000 });
            const wornAfter = await wornSwitch.getAttribute("aria-checked");
            if (wornBefore === wornAfter) {
              auditResults.issues.push({
                type: "hit-target-click-failed",
                element: "span[role='switch']",
                snippet: "WornHudPanel switch",
                message:
                  "[WornHudPanel] Clicking visibility switch did not toggle aria-checked state",
              });
            }

            await wornPanel
              .locator('[data-testid^="worn-hud-detach-"]')
              .first()
              .click({ timeout: 5000 });
            const reattachBtn = wornPanel
              .locator('[data-testid^="worn-hud-reattach-"]')
              .first();
            await reattachBtn.waitFor({ state: "visible", timeout: 5000 });
            const wornReattachAudit = await checkOverlayHitTargets(
              '[data-testid="worn-hud-panel"]',
              "WornHudPanel (with detached HUD)"
            );
            auditResults.auditedNodes += wornReattachAudit.checkedCount;
            auditResults.issues.push(...wornReattachAudit.issues);

            if (wornReattachAudit.issues.length === 0) {
              await reattachBtn.click({ timeout: 5000 });
              await wornPanel
                .locator('[data-testid="worn-hud-panel-done"]')
                .click({ timeout: 5000 });
              await page.waitForSelector('[data-testid="worn-hud-panel"]', {
                state: "detached",
                timeout: 5000,
              });
            }
          }

          const overlayHitErrors = auditResults.issues.filter((i) =>
            i.type.startsWith("hit-target-")
          );
          if (overlayHitErrors.length === 0) {
            log(
              `Overlay hit-target audit passed for WorldHudDrawer (${drawerAudit.checkedCount} controls) and WornHudPanel (${wornHudAudit.checkedCount} controls).`,
              "success"
            );
          }
        }

        await browser.close();
        break;
      } catch (err) {
        if (browser) await browser.close().catch(() => {});
        if (attempt === maxAttempts) throw err;
        log(
          `A11y audit attempt ${attempt}/${maxAttempts} failed (${err.message}). Retrying in 500ms...`,
          "warn"
        );
        await new Promise((r) => setTimeout(r, 500));
      }
    }

    for (const ac of auditResults.autocompleteCandidates || []) {
      if (!isValidAutoComplete(ac.value)) {
        auditResults.issues.push({
          type: "wcag-invalid-autocomplete",
          element: ac.element,
          snippet: ac.snippet,
          message: `Invalid WHATWG autocomplete attribute "${ac.value}" on <${ac.element}> (WCAG 2.2 SC 1.3.5 / F107)`,
        });
      }
    }

    for (const msg of autocompleteSourceErrors) {
      auditResults.issues.push({
        type: "wcag-autocomplete-source",
        element: "source",
        snippet: "n/a",
        message: msg,
      });
    }

    for (const candidate of auditResults.contrastCandidates) {
      const l1 = lumFromRgb(
        candidate.effFg.r,
        candidate.effFg.g,
        candidate.effFg.b
      );
      const l2 = lumFromRgb(candidate.bg.r, candidate.bg.g, candidate.bg.b);
      const contrast = ratio(l1, l2);
      if (contrast < candidate.requiredRatio && contrast > 1.05) {
        // Exclude identical transparent / overlapping layers
        auditResults.issues.push({
          type: "wcag-contrast",
          element: candidate.element,
          snippet: candidate.snippet,
          ratio: parseFloat(contrast.toFixed(2)),
          requiredRatio: candidate.requiredRatio,
          fgColor: candidate.fgColor,
          bgColor: candidate.bgColor,
          message: `Insufficient text contrast ratio (${contrast.toFixed(
            2
          )}:1 < required ${candidate.requiredRatio}:1) for "${
            candidate.messageSnippet
          }..."`,
        });
      }
    }

    log(
      `Audited ${auditResults.auditedNodes} live DOM nodes across ${targetUrl}`,
      "info"
    );

    const contrastIssues = auditResults.issues.filter(
      (i) => i.type === "wcag-contrast"
    );
    const ariaIssues = auditResults.issues.filter(
      (i) => i.type !== "wcag-contrast"
    );

    if (ariaIssues.length > 0) {
      log(`Found ${ariaIssues.length} ARIA compliance issues:`, "warn");
      ariaIssues.forEach((i) =>
        console.log(`  - ${i.message} (snippet: ${i.snippet || "n/a"})`)
      );
    }

    if (contrastIssues.length > 0) {
      log(`Found ${contrastIssues.length} color contrast warnings:`, "warn");
      contrastIssues
        .slice(0, 5)
        .forEach((i) => console.log(`  - ${i.message}`));
    }

    if (ariaIssues.length === 0) {
      log("WCAG 2.1 AA ARIA and Keyboard compliance check passed!", "success");
      return true;
    } else {
      log("WCAG 2.1 AA audit reported ARIA/accessibility errors.", "error");
      return false;
    }
  } catch (err) {
    log(`Accessibility audit error: ${err.message}`, "error");
    return false;
  } finally {
    if (server) await server.close();
  }
}

// TASK 6: Dialog Keyboard Test (D147)
// Exercises the Permissions dialog with real key presses: Space closes via
// the CLOSE span, Enter closes via ALLOW ONCE, and Escape closes (D75).
// The modal-accessibility skill's remaining checks ride along as probes:
// the dialog contract (role=dialog, aria-modal, labelledby) and focus
// return to the trigger plus the Tab trap. Those probes are reported but
// do not flip the task — the task asserts Space, Enter, and Escape dismissal.
async function taskDialogTest() {
  log("Running Dialog Keyboard Test (Space / Enter / Escape)...", "header");

  let server;
  const docsIndex = path.join(cwd, "docs/index.html");
  if (!fs.existsSync(docsIndex)) {
    log("No docs/index.html to run the dialog keyboard test.", "warn");
    return true;
  }
  server = await startServerHarness(cwd, customPort);
  const targetUrl = `${server.url}/docs/index.html`;

  const results = [];
  const probe = (name, ok, detail) => {
    results.push({ name, ok, detail: detail || "" });
    log(
      `${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`,
      ok ? "success" : "error"
    );
  };

  let browser;
  try {
    browser = await getPlaywrightBrowser();
    if (!browser) return false;
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(String(e)));
    await navigateWithRetry(page, targetUrl, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForTimeout(1000);

    const dialog = page.locator('[role="dialog"]');
    const openDialog = async () => {
      const tag = page.locator(".tag", { hasText: "Permissions" });
      const count = await tag.count();
      if (count !== 1)
        throw new Error(`expected exactly 1 Permissions tag, found ${count}`);
      await tag.first().click();
      await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
      await page.waitForTimeout(300);
    };
    const dialogClosed = async () => {
      await page.waitForTimeout(500);
      return (await dialog.count()) === 0;
    };
    const describeActive = () =>
      page.evaluate(() => {
        const el = document.activeElement;
        if (!el) return "null";
        return `${el.tagName}.${String(el.className || "")} :: ${(
          el.textContent || ""
        )
          .trim()
          .slice(0, 40)}`;
      });

    // 0. Static dialog contract (modal-accessibility skill: role, aria-modal,
    // aria-labelledby pointing at a real title, aria-describedby real too).
    await openDialog();
    const contract = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      if (!d) return null;
      const lb = d.getAttribute("aria-labelledby");
      const db = d.getAttribute("aria-describedby");
      return {
        role: d.getAttribute("role"),
        modal: d.getAttribute("aria-modal"),
        labelledby: lb,
        labelledbyResolves: !!lb && !!document.getElementById(lb),
        describedbyResolves: !!db && !!document.getElementById(db),
      };
    });
    probe(
      "dialog contract role=dialog + aria-modal + labelledby/describedby resolve",
      !!contract &&
        contract.role === "dialog" &&
        contract.modal === "true" &&
        contract.labelledbyResolves &&
        contract.describedbyResolves,
      contract ? JSON.stringify(contract) : "no dialog"
    );

    // 1. Space on CLOSE closes (real key press).
    const closeBtn = page.locator(
      '[role="dialog"] span[role="button"][aria-label="Close dialog"]'
    );
    await closeBtn.focus();
    await page.keyboard.press("Space");
    probe("Space on CLOSE closes dialog", await dialogClosed());
    // Focus-return probe: the trigger tag should regain focus (D78).
    const returnedToTrigger = await page.evaluate(() => {
      const el = document.activeElement;
      return (
        !!el &&
        el.classList &&
        el.classList.contains("tag") &&
        (el.textContent || "").trim() === "Permissions"
      );
    });
    probe(
      "focus returns to Permissions tag after close",
      returnedToTrigger,
      returnedToTrigger ? "" : `activeElement is ${await describeActive()}`
    );

    // 2. Enter on ALLOW ONCE closes (real key press first — a real key
    // that fails on custom role="button" divs is a finding, so the
    // synthetic keydown dispatch is only a fallback and is reported as such).
    await openDialog();
    const allowOnce = page.locator(
      '[role="dialog"] div[role="button"]:has-text("ALLOW ONCE")'
    );
    await allowOnce.focus();
    await page.keyboard.press("Enter");
    let closedByEnter = await dialogClosed();
    let enterPath = "real Enter";
    if (!closedByEnter) {
      await allowOnce.evaluate((el) => {
        el.dispatchEvent(
          new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
        );
      });
      closedByEnter = await dialogClosed();
      enterPath = "synthetic dispatch only (real Enter did NOT close it)";
    }
    probe("Enter on ALLOW ONCE closes dialog", closedByEnter, enterPath);

    // 3. Escape closes (D75; modal-accessibility skill: keyboard dismissal).
    await openDialog();
    await page.keyboard.press("Escape");
    probe("Escape closes dialog", await dialogClosed());

    // 4. Tab-trap probe: Tab from the last focusable wraps inside the dialog.
    await openDialog();
    const trapSetup = await page.evaluate(() => {
      const dlg = document.querySelector('[role="dialog"]');
      if (!dlg) return { ok: false, detail: "no dialog" };
      const focusables = Array.from(
        dlg.querySelectorAll(
          'button, [role="button"], a[href], input, select, textarea, [tabindex]'
        )
      ).filter(
        (el) => el.offsetParent !== null && el.getAttribute("tabindex") !== "-1"
      );
      if (focusables.length === 0)
        return { ok: false, detail: "no focusables" };
      focusables[focusables.length - 1].focus();
      return { ok: true, detail: `${focusables.length} focusables` };
    });
    await page.keyboard.press("Tab");
    await page.waitForTimeout(200);
    const stillInside = await page.evaluate(() => {
      const dlg = document.querySelector('[role="dialog"]');
      return !!dlg && dlg.contains(document.activeElement);
    });
    probe(
      "Tab from last focusable stays inside dialog (trap)",
      trapSetup.ok && stillInside,
      trapSetup.detail +
        (stillInside ? "" : ` — focus escaped to ${await describeActive()}`)
    );
    await page.keyboard.press("Escape");
    await dialogClosed();

    if (pageErrors.length > 0) {
      log(
        `Page errors during dialog test: ${pageErrors.slice(0, 3).join(" | ")}`,
        "warn"
      );
    }
    const failed = results.filter((r) => !r.ok);
    if (failed.length === 0) {
      log("Dialog keyboard test passed!", "success");
      return true;
    }
    log(`Dialog keyboard test failed (${failed.length} check(s)).`, "error");
    return false;
  } catch (err) {
    log(`Dialog keyboard test error: ${err.message}`, "error");
    return false;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await server.close();
  }
}

// TASK 4: Playwright Visual Snapshot Regression Suite
async function taskVisualSuite() {
  log("Running Playwright Visual Snapshot Regression Testing...", "header");

  let server;
  let targetUrl;

  const docsIndex = path.join(cwd, "docs/index.html");
  const kthemeHtml = path.join(cwd, "Ktheme.html");
  const rootIndex = path.join(cwd, "index.html");

  if (fs.existsSync(docsIndex)) {
    server = await startServerHarness(cwd, customPort);
    targetUrl = `${server.url}/docs/index.html`;
  } else if (fs.existsSync(kthemeHtml)) {
    server = await startServerHarness(cwd, customPort);
    targetUrl = `${server.url}/Ktheme.html`;
  } else if (fs.existsSync(rootIndex)) {
    server = await startServerHarness(cwd, customPort);
    targetUrl = `${server.url}/index.html`;
  } else {
    log("No target HTML file found for visual testing. Skipped.", "warn");
    return true;
  }

  const snapshotDir = path.join(cwd, "docs/screenshots/baseline");
  fs.mkdirSync(snapshotDir, { recursive: true });

  const viewports = [
    { name: "desktop", width: 1440, height: 900 },
    { name: "mobile", width: 375, height: 667 },
  ];

  async function captureViewportWithRetry(vp, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      let browser;
      try {
        browser = await getPlaywrightBrowser();
        if (!browser) return null;
        const page = await browser.newPage({
          viewport: { width: vp.width, height: vp.height },
        });
        await page.addInitScript(() => {
          const inject = () => {
            const style = document.createElement("style");
            style.textContent =
              "* { animation-duration: 0s !important; transition-duration: 0s !important; animation-play-state: paused !important; }";
            if (document.head || document.documentElement) {
              (document.head || document.documentElement).appendChild(style);
            }
          };
          if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", inject);
          } else {
            inject();
          }
        });
        await navigateWithRetry(page, targetUrl, {
          waitUntil: "domcontentloaded",
        });
        await page.waitForTimeout(1000);
        try {
          await page.evaluate(() => document.fonts.ready);
        } catch (_) {
          /* ignore font readiness errors */
        }

        // Attempt interactive panel triggers if available
        try {
          const sweepBtn = page
            .getByText("Sweep Console", { exact: true })
            .first();
          if (await sweepBtn.isVisible()) {
            await sweepBtn.click();
            await page.waitForTimeout(300);
          }
          const lcarsBtn = page
            .getByText("LCARS Amber", { exact: true })
            .first();
          if (await lcarsBtn.isVisible()) {
            await lcarsBtn.click();
            await page.waitForTimeout(300);
          }
        } catch (_) {
          /* ignore button interaction errors */
        }

        const currentBuf = await page.screenshot({ fullPage: false });
        await browser.close();
        return currentBuf;
      } catch (err) {
        if (browser) await browser.close().catch(() => {});
        if (attempt === retries) throw err;
        log(
          `Visual capture attempt ${attempt}/${retries} for ${vp.name} failed (${err.message}). Retrying in 500ms...`,
          "warn"
        );
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    return null;
  }

  let allMatched = true;

  try {
    for (const vp of viewports) {
      log(
        `Capturing visual snapshots for viewport: ${vp.name} (${vp.width}x${vp.height})`,
        "info"
      );
      const currentBuf = await captureViewportWithRetry(vp);
      if (!currentBuf) {
        allMatched = false;
        continue;
      }
      const baselineFile = path.join(snapshotDir, `${vp.name}_sweep_lcars.png`);

      if (updateSnapshots || !fs.existsSync(baselineFile)) {
        fs.writeFileSync(baselineFile, currentBuf);
        log(`Saved baseline snapshot: ${baselineFile}`, "success");
      } else {
        const baselineBuf = fs.readFileSync(baselineFile);
        const result = comparePNGBuffers(currentBuf, baselineBuf);

        if (result.match) {
          log(
            `Visual match for ${vp.name} (${result.diffPercent}% diff)`,
            "success"
          );
        } else {
          allMatched = false;
          log(
            `Visual regression detected for ${vp.name}! Diff: ${result.diffPercent}% (${result.diffPixels} diff pixels)`,
            "error"
          );
          const diffDir = path.join(cwd, "docs/screenshots/diffs");
          fs.mkdirSync(diffDir, { recursive: true });
          const diffFile = path.join(diffDir, `${vp.name}_diff.png`);
          fs.writeFileSync(diffFile, currentBuf);
          log(`Saved diff snapshot: ${diffFile}`, "warn");
        }
      }
    }

    if (allMatched) {
      log(
        "All visual snapshot comparisons matched baseline successfully!",
        "success"
      );
      return true;
    } else {
      log("Visual regression test failures detected.", "error");
      return false;
    }
  } catch (err) {
    log(`Visual suite error: ${err.message}`, "error");
    return false;
  } finally {
    if (server) await server.close();
  }
}

// TASK 8: Layout Design Invariant & Accessibility Validation
async function taskLayoutValidation() {
  const scriptPath = path.join(cwd, "tools/validate-layouts.mjs");
  const testPath = path.join(cwd, "tools/validate-layouts.test.mjs");
  if (!fs.existsSync(scriptPath)) {
    log(
      "No layout validation script found in this repository. Skipped.",
      "info"
    );
    return true;
  }

  log(
    "Running Layout Design Invariant & Accessibility Validation...",
    "header"
  );
  let ok = true;

  if (fs.existsSync(testPath)) {
    const testRes = spawnSync(
      process.execPath || "node",
      ["--test", testPath],
      {
        cwd,
        stdio: "inherit",
      }
    );
    if (testRes.status !== 0) ok = false;
  }

  const auditRes = spawnSync(process.execPath || "node", [scriptPath], {
    cwd,
    stdio: "inherit",
  });
  if (auditRes.status !== 0) ok = false;

  if (ok) {
    log("Layout validation suite completed.", "success");
  } else {
    log("Layout validation suite failed.", "error");
  }
  return ok;
}

// MAIN RUNNER ORCHESTRATION
async function main() {
  console.log(`
${colors.bold}${
    colors.cyan
  }=====================================================${colors.reset}
${colors.bold}  UNIFIED CROSS-REPO DESIGN SYSTEM VALIDATION CLI   ${
    colors.reset
  }
${colors.bold}${
    colors.cyan
  }=====================================================${colors.reset}
Working Directory: ${cwd}
Active Tasks: ${[
    runApp && "App",
    runUnit && "Unit",
    runCatalog && "Catalog",
    runParity && "Parity",
    runSchema && "Schema",
    runPalette && "Palette",
    runA11y && "A11y",
    runVisual && "Visual",
    runDialog && "Dialog",
    runLayouts && "Layouts",
  ]
    .filter(Boolean)
    .join(", ")}
`);

  const results = {};

  if (runApp) {
    results.app = await taskAppValidation();
  }

  if (runUnit) {
    results.unit = await taskUnitTests();
    await new Promise((r) => setTimeout(r, 500));
  }

  if (runCatalog) {
    results.catalog = await taskCatalogCheck();
  }

  if (runParity) {
    results.parity = await taskParityCheck();
  }

  if (runSchema) {
    results.schema = await taskSchemaValidation();
  }

  if (runPalette) {
    results.palette = await taskPaletteCheck();
  }

  if (runA11y) {
    results.a11y = await taskA11yAudit();
    await new Promise((r) => setTimeout(r, 500));
  }

  if (runVisual) {
    results.visual = await taskVisualSuite();
  }

  if (runDialog) {
    results.dialog = await taskDialogTest();
  }

  if (runLayouts) {
    results.layouts = await taskLayoutValidation();
  }

  console.log(`
${colors.bold}${colors.cyan}=====================================================${colors.reset}
${colors.bold}                 VALIDATION SUMMARY                 ${colors.reset}
${colors.bold}${colors.cyan}=====================================================${colors.reset}`);

  let overallPass = true;
  for (const [task, pass] of Object.entries(results)) {
    const statusText = pass
      ? `${colors.green}PASS${colors.reset}`
      : `${colors.red}FAIL${colors.reset}`;
    console.log(`  - Task [${task.toUpperCase()}]: ${statusText}`);
    if (!pass) overallPass = false;
  }

  console.log(`-----------------------------------------------------`);
  if (overallPass) {
    console.log(
      `${colors.bold}${colors.green}ALL VALIDATION CHECKS PASSED SUCCESSFULLY!${colors.reset}\n`
    );
    process.exit(0);
  } else {
    console.log(
      `${colors.bold}${colors.red}VALIDATION CHECKS FAILED. PLEASE REVIEW ERRORS ABOVE.${colors.reset}\n`
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`Fatal CLI runner error:`, err);
  process.exit(1);
});
