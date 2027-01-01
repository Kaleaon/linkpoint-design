#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, "..");

const GENERIC_NON_CONTRACT_HOOK_IDS = new Set([
  "trailing-whitespace",
  "end-of-file-fixer",
  "check-yaml",
  "check-json",
  "check-added-large-files",
  "prettier",
  "eslint",
  "theme-parity-check",
  "ci-guardrails-check",
  "ktheme-style-lint",
]);

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function stripInlineComment(value) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (
      ch === "#" &&
      !inSingle &&
      !inDouble &&
      (i === 0 || /\s/.test(value[i - 1]))
    ) {
      return value.slice(0, i).trim();
    }
  }
  return value.trim();
}

function parseInlineArray(raw) {
  const inner = raw.trim().slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      current += ch;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
    } else if (ch === "," && !inSingle && !inDouble) {
      items.push(stripQuotes(current));
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) {
    items.push(stripQuotes(current));
  }
  return items;
}

export function extractNonPaletteContractJsons(ciRunnerSource) {
  const match = ciRunnerSource.match(
    /const\s+NON_PALETTE_CONTRACT_JSONS\s*=\s*new\s+Set\s*\(\s*\[([\s\S]*?)\]\s*\)/
  );
  if (!match) {
    return null;
  }
  const entries = [];
  for (const itemMatch of match[1].matchAll(/["']([^"']+)["']/g)) {
    entries.push(itemMatch[1]);
  }
  return entries;
}

export function parsePreCommitConfig(yamlContent) {
  const lines = yamlContent.split(/\r?\n/);
  const repos = [];
  let currentRepo = null;
  let currentHook = null;
  let inArgsList = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const indent = line.length - line.trimStart().length;

    const repoMatch = line.match(/^ {2}-\s+repo:\s*(.+)$/);
    if (repoMatch) {
      currentRepo = {
        repo: stripQuotes(stripInlineComment(repoMatch[1])),
        rev: null,
        hooks: [],
      };
      repos.push(currentRepo);
      currentHook = null;
      inArgsList = false;
      continue;
    }

    if (!currentRepo) continue;

    if (indent === 4) {
      inArgsList = false;
      const revMatch = trimmed.match(/^rev:\s*(.+)$/);
      if (revMatch) {
        currentRepo.rev = stripQuotes(stripInlineComment(revMatch[1]));
      }
      continue;
    }

    const hookMatch = line.match(/^ {6}-\s+id:\s*(.+)$/);
    if (hookMatch) {
      currentHook = {
        repo: currentRepo.repo,
        rev: currentRepo.rev,
        id: stripQuotes(stripInlineComment(hookMatch[1])),
        name: null,
        entry: null,
        files: null,
        exclude: null,
        args: [],
      };
      currentRepo.hooks.push(currentHook);
      inArgsList = false;
      continue;
    }

    if (!currentHook) continue;

    if (inArgsList && indent >= 10 && trimmed.startsWith("- ")) {
      currentHook.args.push(stripQuotes(stripInlineComment(trimmed.slice(2))));
      continue;
    }

    if (indent === 8) {
      inArgsList = false;
      const kvMatch = trimmed.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
      if (!kvMatch) continue;
      const [, key, rawVal] = kvMatch;
      const cleanVal = stripInlineComment(rawVal);

      if (key === "name") {
        currentHook.name = stripQuotes(cleanVal);
      } else if (key === "entry") {
        currentHook.entry = stripQuotes(cleanVal);
      } else if (key === "files") {
        currentHook.files = stripQuotes(cleanVal);
      } else if (key === "exclude") {
        currentHook.exclude = stripQuotes(cleanVal);
      } else if (key === "args") {
        if (cleanVal.startsWith("[") && cleanVal.endsWith("]")) {
          currentHook.args = parseInlineArray(cleanVal);
        } else if (!cleanVal) {
          inArgsList = true;
        }
      }
    }
  }

  return repos;
}

function compileRegex(pattern, label, errors) {
  if (!pattern) return null;
  try {
    return new RegExp(pattern);
  } catch (err) {
    errors.push(`${label}: invalid regex "${pattern}" (${err.message})`);
    return null;
  }
}

function hookMatchesFile(hook, relPath, errors) {
  const label = `pre-commit hook "${hook.name || hook.id}"`;
  const filesRegex = compileRegex(hook.files, `${label} files`, errors);
  const excludeRegex = compileRegex(hook.exclude, `${label} exclude`, errors);
  if (filesRegex && !filesRegex.test(relPath)) {
    return false;
  }
  if (excludeRegex && excludeRegex.test(relPath)) {
    return false;
  }
  return Boolean(filesRegex);
}

function inspectWorkflowFile(relFile, content, errors) {
  const lines = content.split(/\r?\n/);
  const checkJsonschemaPins = [];

  let inJobs = false;
  let currentJob = null;
  const jobs = [];

  let blockScalarIndent = null;
  let inRunBlock = false;
  let runBlockIndent = null;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const lineNum = idx + 1;
    const trimmed = line.trim();
    const indent = line.length - line.trimStart().length;

    // Handle active YAML block scalars (| or >)
    if (blockScalarIndent !== null) {
      if (trimmed === "" || indent > blockScalarIndent) {
        if (inRunBlock && indent > runBlockIndent) {
          collectCheckJsonschemaInstalls(
            trimmed,
            relFile,
            lineNum,
            checkJsonschemaPins,
            errors
          );
        }
        continue;
      }
      blockScalarIndent = null;
      inRunBlock = false;
      runBlockIndent = null;
    }

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    // Track top-level jobs: section
    if (indent === 0) {
      inJobs = /^jobs:\s*(?:#.*)?$/.test(line);
      currentJob = null;
    } else if (inJobs && indent === 2) {
      const jobMatch = line.match(/^ {2}([A-Za-z0-9_-]+):\s*(?:#.*)?$/);
      if (jobMatch) {
        currentJob = {
          id: jobMatch[1],
          line: lineNum,
          timeoutMinutes: null,
          reusableCall: false,
        };
        jobs.push(currentJob);
      }
    } else if (inJobs && currentJob && indent === 4) {
      const timeoutMatch = trimmed.match(/^timeout-minutes:\s*(.+)$/);
      if (timeoutMatch) {
        const rawTimeout = stripInlineComment(timeoutMatch[1]);
        const parsed = Number(rawTimeout);
        if (Number.isInteger(parsed) && parsed > 0) {
          currentJob.timeoutMinutes = parsed;
        } else {
          errors.push(
            `${relFile}:${lineNum}: job "${currentJob.id}" has invalid timeout-minutes "${rawTimeout}" (expected positive integer).`
          );
        }
      } else if (/^uses:\s*/.test(trimmed)) {
        currentJob.reusableCall = true;
      }
    }

    // Check inline run: commands and detect multiline run: blocks
    const runMatch = trimmed.match(/^(?:-\s+)?run:\s*(.*)$/);
    if (runMatch) {
      const rest = runMatch[1].trim();
      if (/^[|>][+-]?\d*\s*(?:#.*)?$/.test(rest)) {
        blockScalarIndent = indent;
        inRunBlock = true;
        runBlockIndent = indent;
      } else {
        collectCheckJsonschemaInstalls(
          rest,
          relFile,
          lineNum,
          checkJsonschemaPins,
          errors
        );
      }
      continue;
    }

    // Detect other block scalars so we do not match `uses:` inside arbitrary text blocks
    if (/:\s*[|>][+-]?\d*\s*(?:#.*)?$/.test(trimmed)) {
      blockScalarIndent = indent;
      inRunBlock = false;
      runBlockIndent = null;
      continue;
    }

    // Validate every uses: line
    const usesMatch = trimmed.match(/^(?:-\s+)?uses:\s*(.+)$/);
    if (usesMatch) {
      const rawValue = usesMatch[1].trim();
      const commentIdx = rawValue.indexOf("#");
      const actionRef = (
        commentIdx === -1 ? rawValue : rawValue.slice(0, commentIdx)
      ).trim();
      const comment =
        commentIdx === -1 ? "" : rawValue.slice(commentIdx + 1).trim();

      const unquotedRef = stripQuotes(actionRef);

      if (unquotedRef.startsWith("./")) {
        continue;
      }

      const shaPinMatch = unquotedRef.match(/^[^@\s]+@([0-9a-f]{40})$/);
      if (!shaPinMatch) {
        errors.push(
          `${relFile}:${lineNum}: external action "${unquotedRef}" must be pinned to a 40-character commit SHA.`
        );
      } else if (!comment) {
        errors.push(
          `${relFile}:${lineNum}: SHA-pinned action "${unquotedRef}" must include a trailing version comment (for example, "# v7.0.1").`
        );
      }
    }
  }

  for (const job of jobs) {
    if (!job.reusableCall && job.timeoutMinutes === null) {
      errors.push(
        `${relFile}:${job.line}: job "${job.id}" is missing explicit "timeout-minutes".`
      );
    }
  }

  return { jobsCount: jobs.length, checkJsonschemaPins };
}

function collectCheckJsonschemaInstalls(
  commandLine,
  relFile,
  lineNum,
  pins,
  errors
) {
  if (!/\bpip3?\s+install\b/.test(commandLine)) {
    return;
  }
  const tokenRegex =
    /(?:^|\s)check-jsonschema(?:==([^\s"'`;&|]+))?(?=$|\s|[;&|])/g;
  for (const match of commandLine.matchAll(tokenRegex)) {
    const version = match[1];
    if (!version) {
      errors.push(
        `${relFile}:${lineNum}: unpinned "pip install check-jsonschema" detected; pin an explicit version (for example, "check-jsonschema==0.40.0").`
      );
    } else {
      pins.push({ source: `${relFile}:${lineNum}`, version });
    }
  }
}

export function checkCiGuardrails({ rootDir = DEFAULT_ROOT } = {}) {
  const errors = [];

  const preCommitPath = path.join(rootDir, ".pre-commit-config.yaml");
  const ciRunnerPath = path.join(rootDir, "tools/ci-runner.mjs");
  const workflowsDir = path.join(rootDir, ".github/workflows");

  if (!fs.existsSync(preCommitPath)) {
    errors.push("Missing .pre-commit-config.yaml");
    return { ok: false, errors };
  }
  if (!fs.existsSync(ciRunnerPath)) {
    errors.push("Missing tools/ci-runner.mjs");
    return { ok: false, errors };
  }
  if (!fs.existsSync(workflowsDir)) {
    errors.push("Missing .github/workflows directory");
    return { ok: false, errors };
  }

  const preCommitContent = fs.readFileSync(preCommitPath, "utf8");
  const ciRunnerContent = fs.readFileSync(ciRunnerPath, "utf8");

  // 1. Verify NON_PALETTE_CONTRACT_JSONS parity with .pre-commit-config.yaml
  const contractJsons = extractNonPaletteContractJsons(ciRunnerContent);
  if (!contractJsons || contractJsons.length === 0) {
    errors.push(
      "Could not parse NON_PALETTE_CONTRACT_JSONS from tools/ci-runner.mjs."
    );
  }

  const repos = parsePreCommitConfig(preCommitContent);
  const allHooks = repos.flatMap((r) => r.hooks);

  const themePresetsHook = allHooks.find(
    (h) =>
      h.id === "check-jsonschema" &&
      h.args.includes("--schemafile") &&
      h.args.includes("schemas/theme.schema.json")
  );

  if (!themePresetsHook) {
    errors.push(
      '.pre-commit-config.yaml: could not locate check-jsonschema hook for "schemas/theme.schema.json".'
    );
  } else if (contractJsons) {
    const themeFilesRegex = compileRegex(
      themePresetsHook.files,
      "theme presets files",
      errors
    );
    const themeExcludeRegex = compileRegex(
      themePresetsHook.exclude,
      "theme presets exclude",
      errors
    );

    const dedicatedValidationHooks = allHooks.filter((h) => {
      if (h === themePresetsHook) return false;
      if (GENERIC_NON_CONTRACT_HOOK_IDS.has(h.id)) return false;
      return Boolean(h.files);
    });

    for (const fileName of contractJsons) {
      const relPath = `docs/${fileName}`;
      const wouldMatchTheme = themeFilesRegex && themeFilesRegex.test(relPath);
      const isExcludedFromTheme =
        themeExcludeRegex && themeExcludeRegex.test(relPath);

      if (wouldMatchTheme && !isExcludedFromTheme) {
        errors.push(
          `.pre-commit-config.yaml: NON_PALETTE_CONTRACT_JSONS entry "${relPath}" is not excluded from check-jsonschema (theme presets).`
        );
      }

      const coveringHook = dedicatedValidationHooks.find((h) =>
        hookMatchesFile(h, relPath, errors)
      );
      if (!coveringHook) {
        errors.push(
          `.pre-commit-config.yaml: NON_PALETTE_CONTRACT_JSONS entry "${relPath}" is not covered by any dedicated validation hook.`
        );
      }
    }
  }

  // 2. Collect check-jsonschema pin from .pre-commit-config.yaml
  const checkJsonschemaPins = [];
  const checkJsonschemaRepo = repos.find((r) =>
    r.repo.includes("check-jsonschema")
  );
  if (!checkJsonschemaRepo || !checkJsonschemaRepo.rev) {
    errors.push(
      ".pre-commit-config.yaml: missing check-jsonschema repository or rev pin."
    );
  } else {
    checkJsonschemaPins.push({
      source: ".pre-commit-config.yaml",
      version: checkJsonschemaRepo.rev,
    });
  }

  // 3 & 4. Inspect all workflow files for timeouts, SHA pins, and check-jsonschema pins
  const workflowFiles = fs
    .readdirSync(workflowsDir)
    .filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"))
    .sort();

  let totalJobsChecked = 0;
  for (const wfFile of workflowFiles) {
    const relPath = `.github/workflows/${wfFile}`;
    const content = fs.readFileSync(path.join(workflowsDir, wfFile), "utf8");
    const result = inspectWorkflowFile(relPath, content, errors);
    totalJobsChecked += result.jobsCount;
    checkJsonschemaPins.push(...result.checkJsonschemaPins);
  }

  // Verify all check-jsonschema pins match a single version
  const uniqueVersions = new Set(checkJsonschemaPins.map((p) => p.version));
  if (uniqueVersions.size > 1) {
    const details = checkJsonschemaPins
      .map((p) => `${p.source}=${p.version}`)
      .join(", ");
    errors.push(
      `check-jsonschema version pin mismatch across configs: ${details}`
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    summary: {
      contractJsonsChecked: contractJsons ? contractJsons.length : 0,
      workflowFilesChecked: workflowFiles.length,
      jobsChecked: totalJobsChecked,
      checkJsonschemaPins,
    },
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename)
) {
  const result = checkCiGuardrails();
  if (!result.ok) {
    console.error("[FAIL] CI & pre-commit guardrails check failed:");
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  const pinnedVersion =
    result.summary.checkJsonschemaPins[0]?.version || "unknown";
  console.log(
    `[PASS] CI & pre-commit guardrails verified (${result.summary.contractJsonsChecked} contract JSONs, ${result.summary.workflowFilesChecked} workflows, ${result.summary.jobsChecked} jobs, check-jsonschema==${pinnedVersion}).`
  );
}
