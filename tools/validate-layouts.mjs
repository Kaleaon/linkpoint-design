#!/usr/bin/env node

/**
 * Linkpoint Layout Invariant & Accessibility Validation CLI
 *
 * Audits docs/layout-variations.json, layout implementations, and paired theme
 * presets for 28-role colorScheme coverage, structure-vs-palette decoupling,
 * WCAG 2.2 contrast ratios, status hue hygiene, accessibility invariants, and
 * layout-family structural invariants.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  auditRepository,
  formatHumanReport,
  formatJsonReport,
} from "./layout-validator/index.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, "..");

export function parseArgs(argv) {
  const opts = {
    json: false,
    jsonOut: null,
    layouts: null,
    reportOnly: false,
    strict: false,
    noColor: false,
    quiet: false,
    root: DEFAULT_ROOT,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--json") {
      opts.json = true;
    } else if (arg === "--json-out" && argv[i + 1]) {
      opts.jsonOut = argv[++i];
    } else if (arg === "--layout" && argv[i + 1]) {
      const items = argv[++i]
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      opts.layouts = (opts.layouts || []).concat(items);
    } else if (arg === "--report-only") {
      opts.reportOnly = true;
    } else if (arg === "--strict") {
      opts.strict = true;
    } else if (arg === "--no-color") {
      opts.noColor = true;
    } else if (arg === "--quiet") {
      opts.quiet = true;
    } else if (arg === "--root" && argv[i + 1]) {
      opts.root = path.resolve(argv[++i]);
    } else if (arg === "--help" || arg === "-h") {
      opts.help = true;
    }
  }
  return opts;
}

function printHelp() {
  console.log(`
Linkpoint Layout Invariant & Accessibility Validator (tools/validate-layouts.mjs)

USAGE:
  node tools/validate-layouts.mjs [OPTIONS]

OPTIONS:
  --json                Emit machine-readable JSON report to stdout
  --json-out <path>     Write machine-readable JSON report to a file
  --layout <id[,id..]>  Filter audit to specific layout(s) (e.g. metro,lcars,retro-os)
  --report-only         Always exit 0 even when violations are detected (audit mode)
  --strict              Fail on warnings in addition to errors
  --no-color            Disable ANSI colors in human-readable output
  --quiet               Suppress human-readable stdout (useful with --json-out)
  --root <dir>          Override repository root directory
  --help, -h            Show this help message
`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  const report = await auditRepository(opts.root, { layouts: opts.layouts });
  const jsonOutput = formatJsonReport(report);

  if (opts.jsonOut) {
    const outPath = path.resolve(opts.jsonOut);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, jsonOutput + "\n", "utf8");
  }

  if (opts.json) {
    console.log(jsonOutput);
  } else if (!opts.quiet) {
    const useColor = !opts.noColor && process.stdout.isTTY;
    console.log(formatHumanReport(report, { color: useColor }));
  }

  const hasFailure =
    report.summary.errorCount > 0 ||
    (opts.strict && report.summary.warningCount > 0);

  if (hasFailure && !opts.reportOnly) {
    process.exitCode = 1;
  } else {
    process.exitCode = 0;
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  main().catch((err) => {
    console.error(`[validate-layouts] Fatal error: ${err.message}`);
    process.exitCode = 2;
  });
}
