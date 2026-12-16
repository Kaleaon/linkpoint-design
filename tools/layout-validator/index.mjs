/**
 * Layout Design Invariant & Accessibility Validation Orchestrator.
 *
 * Loads docs/layout-variations.json, React/legacy layout definitions, paired
 * Ktheme palette JSON files, and React implementation sources, then produces
 * both concise human-readable reports and machine-readable JSON reports.
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  validateAccessibilityInvariants,
  validateArchetypeInvariants,
  validateColorSchemeCoverage,
  validateLayoutTupleUniqueness,
  validateLcarsInvariants,
  validateMetroInvariants,
  validatePipboyInvariants,
  validateRetroOsInvariants,
  validateStatusHueHygiene,
  validateStructurePaletteDecoupling,
  validateWcagContrast,
} from "./rules.mjs";

export const LAYOUT_PAIRED_THEMES = Object.freeze({
  metro: {
    themeIds: ["metro-cyan", "metro-zune", "windows-phone-metro"],
    paletteKeys: ["metro_cyan", "metro_zune", "metro"],
  },
  lcars: {
    themeIds: ["lcars", "lcars-tng"],
    paletteKeys: ["lcars", "lcars_tng"],
  },
  pipboy: {
    themeIds: ["pipboy", "pipboy-amber"],
    paletteKeys: ["pipboy", "pipboy_amber"],
  },
  "retro-os": {
    themeIds: ["retro-os"],
    paletteKeys: ["retro_os"],
  },
  frutiger_aero: {
    themeIds: ["frutiger-aero"],
    paletteKeys: ["aero"],
  },
  art_deco: {
    themeIds: ["art-deco"],
    paletteKeys: ["deco"],
  },
  terminal: {
    themeIds: ["ink-terminal-modern"],
    paletteKeys: ["ink"],
  },
  modern_glass: {
    themeIds: ["liquid-glass", "liquid-glass-dark"],
    paletteKeys: ["liquid_glass", "liquid_glass_dark"],
  },
  material3: {
    themeIds: ["material-design", "material-design-dark"],
    paletteKeys: ["material_design", "material_design_dark"],
  },
  cyberpunk: {
    themeIds: ["neo-noir-neon"],
    paletteKeys: ["neon"],
  },
  press: {
    themeIds: ["paper-ink"],
    paletteKeys: ["paper"],
  },
  swiss: {
    themeIds: ["bauhaus"],
    paletteKeys: ["bauhaus"],
  },
  brutalist: {
    themeIds: ["paper-ink"],
    paletteKeys: ["paper"],
  },
  skeuomorph: {
    themeIds: ["cassette-futurism"],
    paletteKeys: ["cassette"],
  },
  polished: {
    themeIds: ["liquid-sky", "celestial-sapphire"],
    paletteKeys: ["liquid_sky", "celestial"],
  },
  orbital: {
    themeIds: ["cyber-ice", "aero-aurora"],
    paletteKeys: ["cyber_ice", "aero_aurora"],
  },
  compact: {
    themeIds: ["obsidian-copper", "nordic-frost"],
    paletteKeys: ["obsidian_copper", "frost"],
  },
  stargate: {
    themeIds: ["stargate-destiny"],
    paletteKeys: ["stargate_destiny"],
  },
  winamp: {
    themeIds: ["winamp-classic"],
    paletteKeys: ["winamp_classic"],
  },
  psp_xmb: {
    themeIds: ["xmb-wave"],
    paletteKeys: ["xmb_wave"],
  },
  mac_aqua: {
    themeIds: ["aqua-pinstripe"],
    paletteKeys: ["aqua_pinstripe"],
  },
});

function readTextIfExists(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, "utf8");
    }
  } catch {
    return "";
  }
  return "";
}

function readJsonIfExists(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    }
  } catch {
    return null;
  }
  return null;
}

async function loadSharedLayouts(docsDir) {
  const sharedLayoutsPath = path.join(docsDir, "shared", "layouts.js");
  if (!fs.existsSync(sharedLayoutsPath)) return {};
  const mod = await import(pathToFileURL(sharedLayoutsPath).href);
  return mod.LAYOUTS || {};
}

async function loadReactModules(repoRoot) {
  const layoutsPath = path.join(repoRoot, "docs/react/src/theme/layouts.js");
  const palettesPath = path.join(repoRoot, "docs/react/src/theme/palettes.js");
  let reactLayouts = {};
  let layoutAliases = {};
  let palettes = {};

  if (fs.existsSync(layoutsPath)) {
    const mod = await import(pathToFileURL(layoutsPath).href);
    reactLayouts = mod.LAYOUTS || {};
    layoutAliases = mod.LAYOUT_ALIASES || {};
  }
  if (fs.existsSync(palettesPath)) {
    const mod = await import(pathToFileURL(palettesPath).href);
    palettes = mod.PALETTES || {};
  }
  return { reactLayouts, layoutAliases, palettes };
}

function loadImplementationSources(repoRoot) {
  return {
    indexCss: readTextIfExists(path.join(repoRoot, "docs/react/src/index.css")),
    reducedMotionHook: readTextIfExists(
      path.join(repoRoot, "docs/react/src/hooks/usePrefersReducedMotion.js")
    ),
    computeThemeJs: readTextIfExists(
      path.join(repoRoot, "docs/react/src/theme/computeTheme.js")
    ),
    lookJs:
      readTextIfExists(path.join(repoRoot, "docs/shared/look.js")) ||
      readTextIfExists(path.join(repoRoot, "docs/react/src/theme/look.js")),
    consoleFrameJsx: readTextIfExists(
      path.join(repoRoot, "docs/react/src/components/ConsoleFrame.jsx")
    ),
    deviceFrameJsx: readTextIfExists(
      path.join(repoRoot, "docs/react/src/components/DeviceFrame.jsx")
    ),
    bottomTabsJsx: readTextIfExists(
      path.join(repoRoot, "docs/react/src/components/BottomTabs.jsx")
    ),
  };
}

function summarizeChecks(checks) {
  const passed = checks.filter((c) => c.status === "PASS").length;
  const failed = checks.filter((c) => c.status === "FAIL").length;
  const errors = checks.filter(
    (c) => c.status === "FAIL" && c.severity === "error"
  ).length;
  const warnings = checks.filter(
    (c) => c.status === "FAIL" && c.severity === "warning"
  ).length;
  return {
    total: checks.length,
    passed,
    failed,
    errors,
    warnings,
  };
}

/**
 * Audits a single layout target (either a registered layout from
 * docs/layout-variations.json or a layout-family target like retro-os).
 */
export function auditLayoutTarget({
  id,
  name,
  family,
  layoutDef,
  reactLayout,
  legacyLayout,
  legacyAliases,
  pairedThemes,
  paletteJsEntries,
  impl,
}) {
  const checks = [];

  if (layoutDef) {
    checks.push(
      ...validateStructurePaletteDecoupling({
        layoutDef,
        reactLayout,
        legacyLayout,
        source: "docs/layout-variations.json",
      })
    );
  }

  // Validate paired theme JSONs (28-role coverage, WCAG 2.2 contrast, status hue hygiene)
  for (const theme of pairedThemes) {
    const cs = theme.data?.colorScheme;
    checks.push(...validateColorSchemeCoverage(cs, theme.source));
    checks.push(...validateWcagContrast(cs, theme.source));
    checks.push(
      ...validateStatusHueHygiene(cs, theme.paletteJsEntry, theme.source)
    );
  }

  // Validate any standalone paletteJs entries without a matching theme JSON
  if (pairedThemes.length === 0 && paletteJsEntries?.length) {
    for (const pEntry of paletteJsEntries) {
      checks.push(
        ...validateStatusHueHygiene(
          null,
          pEntry,
          "docs/react/src/theme/palettes.js"
        )
      );
    }
  }

  // Layout-family structural invariants
  if (family === "metro") {
    checks.push(
      ...validateMetroInvariants({ layoutDef, reactLayout, pairedThemes, impl })
    );
  } else if (family === "lcars") {
    checks.push(
      ...validateLcarsInvariants({
        layoutDef,
        reactLayout,
        legacyAliases,
        pairedThemes,
        impl,
      })
    );
  } else if (family === "pipboy") {
    checks.push(
      ...validatePipboyInvariants({
        layoutDef,
        reactLayout,
        pairedThemes,
        impl,
      })
    );
  } else if (family === "retro-os") {
    checks.push(...validateRetroOsInvariants({ pairedThemes, impl }));
  } else {
    checks.push(...validateArchetypeInvariants({ layoutDef, reactLayout }));
  }

  const summary = summarizeChecks(checks);
  const violations = checks.filter((c) => c.status === "FAIL");

  return {
    id,
    name: name || id,
    family,
    status: summary.errors === 0 ? "PASS" : "FAIL",
    pairedThemes: pairedThemes.map((t) => t.id),
    summary,
    checks,
    violations,
  };
}

/**
 * Audits the entire repository (all registered layout variations + retro-os family
 * + global colorScheme and accessibility invariants).
 */
export async function auditRepository(repoRoot, options = {}) {
  const filterLayouts = options.layouts
    ? new Set(options.layouts.map((l) => l.toLowerCase()))
    : null;

  const docsDir = path.join(repoRoot, "docs");
  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  const layoutVariations = readJsonIfExists(layoutVariationsPath);
  if (!layoutVariations || !Array.isArray(layoutVariations.layouts)) {
    throw new Error(
      `Unable to load layout variations from ${layoutVariationsPath}`
    );
  }

  const { reactLayouts, layoutAliases, palettes } =
    await loadReactModules(repoRoot);
  const legacyLayouts = await loadSharedLayouts(docsDir);
  const impl = loadImplementationSources(repoRoot);

  // Global checks: root layout-variations.json colorScheme + global a11y invariants
  // + catalog-wide status hue hygiene across all 45 palettes
  const catalogStatusChecks = [];
  const overlayPath = path.join(repoRoot, "scripts/theme-catalog-overlay.json");
  const overlay = readJsonIfExists(overlayPath);
  if (overlay && Array.isArray(overlay.palettes)) {
    for (const item of overlay.palettes) {
      const relSource = `docs/${item.id}.json`;
      const themeData = readJsonIfExists(path.join(repoRoot, relSource));
      const paletteJsEntry = palettes[item.key] || null;
      if (themeData?.colorScheme || paletteJsEntry) {
        catalogStatusChecks.push(
          ...validateStatusHueHygiene(
            themeData?.colorScheme || null,
            paletteJsEntry,
            relSource
          )
        );
      }
    }
  }

  const globalChecks = [
    ...validateColorSchemeCoverage(
      layoutVariations.colorScheme,
      "docs/layout-variations.json"
    ),
    ...validateWcagContrast(
      layoutVariations.colorScheme,
      "docs/layout-variations.json"
    ),
    ...validateStatusHueHygiene(
      layoutVariations.colorScheme,
      null,
      "docs/layout-variations.json"
    ),
    ...validateAccessibilityInvariants(impl),
    ...validateLayoutTupleUniqueness(
      layoutVariations.layouts,
      "docs/layout-variations.json"
    ),
    ...catalogStatusChecks,
  ];

  const loadPairedThemes = (targetId) => {
    const mapping = LAYOUT_PAIRED_THEMES[targetId] || {
      themeIds: [],
      paletteKeys: [],
    };
    const themes = [];
    mapping.themeIds.forEach((themeId, idx) => {
      const relSource = `docs/${themeId}.json`;
      const data = readJsonIfExists(path.join(repoRoot, relSource));
      if (data) {
        const palKey = mapping.paletteKeys[idx];
        themes.push({
          id: themeId,
          source: relSource,
          data,
          paletteJsEntry: palKey ? palettes[palKey] || null : null,
        });
      }
    });
    return {
      themes,
      paletteJsEntries: mapping.paletteKeys
        .map((k) => palettes[k])
        .filter(Boolean),
    };
  };

  // Build targets: all registered layouts from docs/layout-variations.json + retro-os
  const targets = layoutVariations.layouts.map((layoutDef) => {
    const isRetroOs =
      layoutDef.id === "retro_os" || layoutDef.id === "retro-os";
    return {
      id: isRetroOs ? "retro-os" : layoutDef.id,
      name: isRetroOs ? "Retro OS (Win98)" : layoutDef.name,
      family: isRetroOs ? "retro-os" : layoutDef.id,
      layoutDef,
      reactLayout: reactLayouts[layoutDef.id] || null,
      legacyLayout: legacyLayouts[layoutDef.id] || null,
    };
  });

  if (!targets.some((t) => t.id === "retro-os")) {
    targets.push({
      id: "retro-os",
      name: "Retro OS (Win98)",
      family: "retro-os",
      layoutDef: null,
      reactLayout: null,
      legacyLayout: null,
    });
  }

  const filteredTargets = filterLayouts
    ? targets.filter(
        (t) =>
          filterLayouts.has(t.id.toLowerCase()) ||
          (t.id === "retro-os" && filterLayouts.has("retro_os")) ||
          (t.id === "lcars" && filterLayouts.has("sweep")) ||
          (t.id === "metro" && filterLayouts.has("tiles"))
      )
    : targets;

  const layoutReports = filteredTargets.map((target) => {
    const { themes, paletteJsEntries } = loadPairedThemes(target.id);
    return auditLayoutTarget({
      ...target,
      legacyAliases: { ...layoutAliases, ...legacyLayouts },
      pairedThemes: themes,
      paletteJsEntries,
      impl,
    });
  });

  const allChecks = [
    ...globalChecks,
    ...layoutReports.flatMap((r) => r.checks),
  ];
  const allSummary = summarizeChecks(allChecks);
  const globalSummary = summarizeChecks(globalChecks);
  const passedTargets = layoutReports.filter((r) => r.status === "PASS").length;
  const failedTargets = layoutReports.length - passedTargets;

  return {
    schemaVersion: 1,
    timestamp: new Date().toISOString(),
    repoRoot: path.resolve(repoRoot),
    summary: {
      totalTargets: layoutReports.length,
      passedTargets,
      failedTargets,
      totalChecks: allSummary.total,
      passedChecks: allSummary.passed,
      failedChecks: allSummary.failed,
      errorCount: allSummary.errors,
      warningCount: allSummary.warnings,
      pass: allSummary.errors === 0,
    },
    global: {
      status: globalSummary.errors === 0 ? "PASS" : "FAIL",
      summary: globalSummary,
      checks: globalChecks,
      violations: globalChecks.filter((c) => c.status === "FAIL"),
    },
    layouts: layoutReports,
  };
}

/**
 * Formats an audit result into a concise human-readable CLI report.
 */
export function formatHumanReport(report, options = {}) {
  const useColor = options.color !== false;
  const c = useColor
    ? {
        reset: "\x1b[0m",
        bold: "\x1b[1m",
        green: "\x1b[32m",
        red: "\x1b[31m",
        yellow: "\x1b[33m",
        cyan: "\x1b[36m",
        gray: "\x1b[90m",
      }
    : {
        reset: "",
        bold: "",
        green: "",
        red: "",
        yellow: "",
        cyan: "",
        gray: "",
      };

  const lines = [];
  lines.push(
    `${c.bold}${c.cyan}=================================================================${c.reset}`
  );
  lines.push(
    `${c.bold}  LINKPOINT LAYOUT INVARIANT & ACCESSIBILITY VALIDATION REPORT${c.reset}`
  );
  lines.push(
    `${c.bold}${c.cyan}=================================================================${c.reset}`
  );

  // Global checks section
  const gTag =
    report.global.status === "PASS"
      ? `${c.green}PASS${c.reset}`
      : `${c.red}FAIL${c.reset}`;
  lines.push(
    `\n[${gTag}] ${c.bold}Global Standards & Accessibility${c.reset} (${report.global.summary.passed}/${report.global.summary.total} checks passed)`
  );
  for (const v of report.global.violations) {
    const sev =
      v.severity === "warning"
        ? `${c.yellow}WARN${c.reset}`
        : `${c.red}ERROR${c.reset}`;
    lines.push(`  - [${sev}] ${v.id} (${v.source}): ${v.message}`);
  }

  // Per-layout section
  lines.push("");
  for (const layout of report.layouts) {
    const tag =
      layout.status === "PASS"
        ? `${c.green}PASS${c.reset}`
        : `${c.red}FAIL${c.reset}`;
    const themesNote =
      layout.pairedThemes.length > 0
        ? ` ${c.gray}[themes: ${layout.pairedThemes.join(", ")}]${c.reset}`
        : "";
    lines.push(
      `[${tag}] ${c.bold}${layout.name}${c.reset} (${layout.id})${themesNote} — ${layout.summary.passed}/${layout.summary.total} passed, ${layout.violations.length} violation(s)`
    );
    for (const v of layout.violations) {
      const sev =
        v.severity === "warning"
          ? `${c.yellow}WARN${c.reset}`
          : `${c.red}ERROR${c.reset}`;
      lines.push(`  - [${sev}] ${v.id} (${v.source}): ${v.message}`);
    }
  }

  // Summary footer
  lines.push(
    `\n${c.bold}${c.cyan}-----------------------------------------------------------------${c.reset}`
  );
  const overallTag = report.summary.pass
    ? `${c.bold}${c.green}PASS${c.reset}`
    : `${c.bold}${c.red}FAIL${c.reset}`;
  lines.push(
    `Result: ${overallTag} | Targets: ${report.summary.passedTargets}/${report.summary.totalTargets} passed | Checks: ${report.summary.passedChecks}/${report.summary.totalChecks} passed (${report.summary.errorCount} error(s), ${report.summary.warningCount} warning(s))`
  );
  lines.push(
    `${c.bold}${c.cyan}=================================================================${c.reset}`
  );

  return lines.join("\n");
}

/**
 * Formats an audit result as pretty-printed machine-readable JSON.
 */
export function formatJsonReport(report) {
  return JSON.stringify(report, null, 2);
}
