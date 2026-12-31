export const SETTINGS_BACKUP_FORMAT_ID = "app.linkpoint.settings-backup";
export const SETTINGS_BACKUP_SCHEMA_VERSION = 2;
export const SETTINGS_BACKUP_MAX_BYTES = 2 * 1024 * 1024;

export const BACKUP_CATEGORIES = [
  {
    id: "rendering",
    label: "Graphics & Rendering",
    prefKeys: ["draw", "quality", "fps", "complexity"],
    toggleKeys: ["shadows", "battery"],
  },
  {
    id: "audio_voice",
    label: "Audio & Voice",
    prefKeys: ["volume"],
    toggleKeys: ["voice", "mediaAuto", "audioMuted"],
  },
  {
    id: "network_cache",
    label: "Network & Cache",
    prefKeys: ["bandwidth", "cacheLimit", "cacheLoc"],
    toggleKeys: ["cacheOnExit"],
  },
  {
    id: "chat_social",
    label: "Chat & Privacy",
    prefKeys: ["translate", "maturity"],
    toggleKeys: [
      "timestamps",
      "imLogs",
      "showOnline",
      "typingSent",
      "chatCmds",
      "autoresponse",
      "push",
    ],
  },
  {
    id: "appearance_ui",
    label: "UI & Density",
    prefKeys: ["telemetryVerbosity"],
    toggleKeys: ["largeType", "developerMode"],
    includesDense: true,
  },
  {
    id: "grids_navigation",
    label: "Custom Grids",
    prefKeys: [],
    toggleKeys: [],
    includesCustomGrids: true,
  },
];

const FORBIDDEN_EXACT_KEYS = new Set([
  "device_id",
  "mfa_recovery_hash",
  "local_grid_access_code",
  "rlva_enabled",
  "rlv",
  "lovense_enabled",
  "lovense_api_token",
  "biometric_payment_lock",
  "biometric_unlock_enabled",
  "mcp_auth_token",
  "mcp_server_secret",
  "password",
  "password_hash",
  "session_token",
  "access_token",
  "refresh_token",
  "keychain_secret",
  "keystore_key",
]);

const FORBIDDEN_KEY_PREFIXES = [
  "rlva_",
  "lovense_",
  "biometric_",
  "mcp_token",
  "secret_",
  "credential_",
  "keychain_",
  "keystore_",
];

export function isForbiddenSecurityKey(key) {
  const normalized = String(key ?? "")
    .trim()
    .toLowerCase();
  if (!normalized) return false;
  if (FORBIDDEN_EXACT_KEYS.has(normalized)) return true;
  return FORBIDDEN_KEY_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function encodeTypedValue(value) {
  if (typeof value === "boolean") {
    return { type: "boolean", value: String(value) };
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return {
      type: Number.isInteger(value) ? "int" : "double",
      value: String(value),
    };
  }
  return { type: "string", value: String(value ?? "") };
}

function decodeTypedValue(entry) {
  if (!entry || typeof entry !== "object") return undefined;
  const rawType = String(entry.type ?? "string").toLowerCase();
  const rawVal = entry.value;
  if (rawType === "boolean") {
    if (typeof rawVal === "boolean") return rawVal;
    return String(rawVal).toLowerCase() === "true";
  }
  if (rawType === "int" || rawType === "long") {
    const parsed = parseInt(String(rawVal), 10);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  if (rawType === "float" || rawType === "double") {
    const parsed = parseFloat(String(rawVal));
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return rawVal == null ? "" : String(rawVal);
}

export function exportSettingsBackupV2({
  prefs = {},
  toggles = {},
  dense = false,
  customGrids = [],
  appVersion = "2.0.0-design",
  now = new Date(),
} = {}) {
  const portablePreferences = {};

  for (const cat of BACKUP_CATEGORIES) {
    if (cat.includesCustomGrids) continue;
    const entries = {};
    for (const key of cat.prefKeys) {
      if (Object.prototype.hasOwnProperty.call(prefs, key)) {
        entries[key] = encodeTypedValue(prefs[key]);
      }
    }
    for (const key of cat.toggleKeys) {
      if (Object.prototype.hasOwnProperty.call(toggles, key)) {
        entries[key] = encodeTypedValue(Boolean(toggles[key]));
      }
    }
    if (cat.includesDense) {
      entries.dense = encodeTypedValue(Boolean(dense));
    }
    if (Object.keys(entries).length > 0) {
      portablePreferences[cat.id] = entries;
    }
  }

  const normalizedGrids = (Array.isArray(customGrids) ? customGrids : [])
    .filter((g) => g && g.name && g.host)
    .map((g, idx) => ({
      key: `custom:${String(g.id ?? idx + 1)}`,
      label: String(g.name),
      loginUrl: String(g.host),
      allowInsecureHttp: false,
      allowInsecureTls: false,
    }));

  return {
    formatIdentifier: SETTINGS_BACKUP_FORMAT_ID,
    schemaVersion: SETTINGS_BACKUP_SCHEMA_VERSION,
    exportedAtUtc: now instanceof Date ? now.toISOString() : String(now),
    sourcePlatform: "web",
    appVersion: String(appVersion),
    portablePreferences,
    customGrids: normalizedGrids,
    loginProfiles: [],
    accountPreferences: [],
    accountFiles: [],
    platformExtensions: {},
  };
}

export function validateAndDecodeBackupV2(jsonText) {
  const raw = String(jsonText ?? "").trim();
  if (!raw) {
    return { ok: false, error: "Backup JSON is empty." };
  }
  if (raw.length > SETTINGS_BACKUP_MAX_BYTES) {
    return { ok: false, error: "Backup payload exceeds maximum size (2 MiB)." };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Backup payload is not valid JSON." };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Backup root must be a JSON object." };
  }

  if (parsed.formatIdentifier !== SETTINGS_BACKUP_FORMAT_ID) {
    return {
      ok: false,
      error: `Unsupported backup format identifier (expected "${SETTINGS_BACKUP_FORMAT_ID}").`,
    };
  }

  if (parsed.schemaVersion !== SETTINGS_BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported schema version "${String(
        parsed.schemaVersion
      )}" (expected ${SETTINGS_BACKUP_SCHEMA_VERSION}).`,
    };
  }

  const portable = parsed.portablePreferences;
  if (
    portable !== undefined &&
    (typeof portable !== "object" ||
      portable === null ||
      Array.isArray(portable))
  ) {
    return { ok: false, error: "portablePreferences must be an object." };
  }

  // Fail-closed security denylist scan across portablePreferences
  if (portable) {
    for (const [categoryKey, entries] of Object.entries(portable)) {
      if (isForbiddenSecurityKey(categoryKey)) {
        return {
          ok: false,
          error: `Rejected forbidden security category "${categoryKey}".`,
        };
      }
      if (!entries || typeof entries !== "object" || Array.isArray(entries)) {
        return {
          ok: false,
          error: `Category "${categoryKey}" must be an object of typed entries.`,
        };
      }
      for (const prefKey of Object.keys(entries)) {
        if (isForbiddenSecurityKey(prefKey)) {
          return {
            ok: false,
            error: `Rejected forbidden security/credential key "${prefKey}".`,
          };
        }
      }
    }
  }

  // Fail-closed scan across accountPreferences
  if (Array.isArray(parsed.accountPreferences)) {
    for (const entry of parsed.accountPreferences) {
      const domain = entry?.domain ?? "";
      if (isForbiddenSecurityKey(domain)) {
        return {
          ok: false,
          error: `Rejected forbidden account preference domain "${domain}".`,
        };
      }
    }
  }

  // Fail-closed path traversal check on accountFiles
  if (Array.isArray(parsed.accountFiles)) {
    for (const fileEntry of parsed.accountFiles) {
      const segments = [
        fileEntry?.category,
        fileEntry?.accountDirectory,
        fileEntry?.fileName,
      ];
      for (const seg of segments) {
        const s = String(seg ?? "");
        if (s.includes("..") || s.includes("/") || s.includes("\\")) {
          return {
            ok: false,
            error: `Rejected unsafe file path segment "${s}".`,
          };
        }
      }
    }
  }

  // Fail-closed scan across platformExtensions
  if (
    parsed.platformExtensions &&
    typeof parsed.platformExtensions === "object"
  ) {
    for (const extKey of Object.keys(parsed.platformExtensions)) {
      if (isForbiddenSecurityKey(extKey)) {
        return {
          ok: false,
          error: `Rejected forbidden extension key "${extKey}".`,
        };
      }
    }
  }

  const categoryCounts = {};
  const availableCategories = [];
  for (const cat of BACKUP_CATEGORIES) {
    if (cat.includesCustomGrids) {
      const count = Array.isArray(parsed.customGrids)
        ? parsed.customGrids.length
        : 0;
      categoryCounts[cat.id] = count;
      if (count > 0) availableCategories.push(cat.id);
    } else {
      const entries = portable?.[cat.id];
      const count = entries ? Object.keys(entries).length : 0;
      categoryCounts[cat.id] = count;
      if (count > 0) availableCategories.push(cat.id);
    }
  }

  return {
    ok: true,
    envelope: parsed,
    summary: {
      schemaVersion: parsed.schemaVersion,
      sourcePlatform: String(parsed.sourcePlatform ?? "unknown"),
      appVersion: String(parsed.appVersion ?? "unknown"),
      exportedAtUtc: String(parsed.exportedAtUtc ?? ""),
      categoryCounts,
      availableCategories,
      totalEntries: Object.values(categoryCounts).reduce((a, b) => a + b, 0),
    },
  };
}

export function applyBackupV2ToState({
  envelope,
  selectedCategories,
  currentPrefs,
  currentToggles,
  currentDense,
  currentCustomGrids,
}) {
  const selected = new Set(selectedCategories);
  const nextPrefs = { ...currentPrefs };
  const nextToggles = { ...currentToggles };
  let nextDense = currentDense;
  let nextCustomGrids = Array.isArray(currentCustomGrids)
    ? [...currentCustomGrids]
    : [];

  const portable = envelope?.portablePreferences ?? {};

  for (const cat of BACKUP_CATEGORIES) {
    if (!selected.has(cat.id)) continue;

    if (cat.includesCustomGrids && Array.isArray(envelope?.customGrids)) {
      nextCustomGrids = envelope.customGrids
        .filter((g) => g && (g.label || g.name) && (g.loginUrl || g.host))
        .map((g, idx) => ({
          id: g.key || `custom-${idx + 1}`,
          name: String(g.label || g.name),
          host: String(g.loginUrl || g.host),
        }));
      continue;
    }

    const entries = portable[cat.id];
    if (!entries || typeof entries !== "object") continue;

    for (const key of cat.prefKeys) {
      if (Object.prototype.hasOwnProperty.call(entries, key)) {
        const val = decodeTypedValue(entries[key]);
        if (val !== undefined) {
          nextPrefs[key] = val;
        }
      }
    }
    for (const key of cat.toggleKeys) {
      if (Object.prototype.hasOwnProperty.call(entries, key)) {
        const val = decodeTypedValue(entries[key]);
        if (typeof val === "boolean") {
          nextToggles[key] = val;
        }
      }
    }
    if (
      cat.includesDense &&
      Object.prototype.hasOwnProperty.call(entries, "dense")
    ) {
      const val = decodeTypedValue(entries.dense);
      if (typeof val === "boolean") {
        nextDense = val;
      }
    }
  }

  return {
    prefs: nextPrefs,
    toggles: nextToggles,
    dense: nextDense,
    customGrids: nextCustomGrids,
  };
}

export function computeResetState({
  selectedCategories,
  currentPrefs,
  currentToggles,
  currentDense,
  currentCustomGrids,
  defaultPrefs,
  defaultToggles,
}) {
  const selected = new Set(selectedCategories);
  const nextPrefs = { ...currentPrefs };
  const nextToggles = { ...currentToggles };
  let nextDense = currentDense;
  let nextCustomGrids = Array.isArray(currentCustomGrids)
    ? [...currentCustomGrids]
    : [];

  for (const cat of BACKUP_CATEGORIES) {
    if (!selected.has(cat.id)) continue;

    if (cat.includesCustomGrids) {
      nextCustomGrids = [];
      continue;
    }

    for (const key of cat.prefKeys) {
      if (Object.prototype.hasOwnProperty.call(defaultPrefs, key)) {
        nextPrefs[key] = defaultPrefs[key];
      }
    }
    for (const key of cat.toggleKeys) {
      if (Object.prototype.hasOwnProperty.call(defaultToggles, key)) {
        nextToggles[key] = defaultToggles[key];
      }
    }
    if (cat.includesDense) {
      nextDense = false;
    }
  }

  return {
    prefs: nextPrefs,
    toggles: nextToggles,
    dense: nextDense,
    customGrids: nextCustomGrids,
  };
}
