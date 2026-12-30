#!/usr/bin/env node
/**
 * Builds the canonical React reference app (`docs/react/dist/`) and syncs the
 * built static assets into `docs/app/assets/` so `docs/index.html` serves the
 * latest React bundle on GitHub Pages and local preview.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");
const REACT_DIR = path.join(REPO_ROOT, "docs/react");
const DIST_ASSETS = path.join(REACT_DIR, "dist/assets");
const HOSTED_ASSETS = path.join(REPO_ROOT, "docs/app/assets");

const buildRes = spawnSync("npm", ["--prefix", REACT_DIR, "run", "build"], {
  cwd: REPO_ROOT,
  stdio: "inherit",
});

if (buildRes.status !== 0) {
  process.exit(buildRes.status ?? 1);
}

if (!fs.existsSync(DIST_ASSETS)) {
  console.error(`[build-hosted-app] Missing Vite output at ${DIST_ASSETS}`);
  process.exit(1);
}

fs.rmSync(HOSTED_ASSETS, { recursive: true, force: true });
fs.mkdirSync(HOSTED_ASSETS, { recursive: true });

for (const entry of fs.readdirSync(DIST_ASSETS)) {
  const src = path.join(DIST_ASSETS, entry);
  const dst = path.join(HOSTED_ASSETS, entry);
  if (fs.statSync(src).isFile()) {
    fs.copyFileSync(src, dst);
  }
}

console.log(
  `[build-hosted-app] Synced built React assets to ${path.relative(
    REPO_ROOT,
    HOSTED_ASSETS
  )}`
);
