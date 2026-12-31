/**
 * Login authentication phases, MFA input filtering, grid gating, and
 * official 26.5 `secondlife:///app/floaterjoin/` handoff parsing.
 *
 * Mirrors:
 * - linkpoint-base/src/commonMain/kotlin/app/linkpoint/core/login/JoinFlow.kt
 * - linkpoint-base/src/commonMain/kotlin/app/linkpoint/core/login/Login.kt
 * - Linkpoint-Android LoginScreenLogic.kt
 * - Linkpoint-Apple LoginView.swift
 */

export const LOGIN_AUTH_PHASES = Object.freeze({
  IDLE: "idle",
  CONNECTING: "connecting",
  MFA_REQUIRED: "mfa_required",
  MFA_FAILED: "mfa_failed",
  BAD_CREDENTIALS: "bad_credentials",
  ERROR: "error",
});

export const MFA_MAX_LENGTH = 32;

export const JOIN_FLOW_URLS = Object.freeze({
  JOIN_URL: "https://join.secondlife.com/",
  TERMS_OF_SERVICE_URL: "https://lindenlab.com/tos",
  TERMS_AND_CONDITIONS_URL:
    "https://lindenlab.com/legal/second-life-terms-and-conditions",
  PRIVACY_POLICY_URL: "https://lindenlab.com/privacy",
  FORGOT_PASSWORD_URL: "http://secondlife.com/account/request.php",
  HELP_URL:
    "https://community.secondlife.com/knowledgebase/english/logging-in-r30/",
});

export const LINDEN_SYSTEM_GRID_KEYS = Object.freeze(["agni", "aditi"]);

/**
 * Filter MFA code input to letters, digits, spaces, and hyphens up to 32 chars.
 * Matches Linkpoint-Android LoginScreenLogic.kt:L81 and Linkpoint-Apple LoginView.swift:L1117-L1122.
 */
export function filterMfaCode(raw) {
  return String(raw ?? "")
    .replace(/[^A-Za-z0-9 -]/g, "")
    .slice(0, MFA_MAX_LENGTH);
}

/**
 * Returns true if the MFA code has at least one non-whitespace character.
 */
export function isMfaCodePresent(code) {
  return filterMfaCode(code).trim().length > 0;
}

/**
 * Strip whitespace and hyphens for MFA code validation.
 */
export function normalizeMfaCode(code) {
  return filterMfaCode(code).replace(/[\s-]+/g, "");
}

function extractHost(urlOrHost) {
  const value = String(urlOrHost || "").trim();
  if (!value) return null;
  if (value.includes("://")) {
    try {
      return new URL(value).hostname.toLowerCase();
    } catch {
      return null;
    }
  }
  const withoutPath = value.split(/[/?#]/)[0];
  const hostPort = withoutPath.includes("@")
    ? withoutPath.slice(withoutPath.lastIndexOf("@") + 1)
    : withoutPath;
  if (!hostPort) return null;
  if (hostPort.startsWith("[")) {
    const close = hostPort.indexOf("]");
    return close > 1 ? hostPort.slice(1, close).toLowerCase() : null;
  }
  return hostPort.split(":")[0].toLowerCase() || null;
}

function isHostOrSubdomain(host, domain) {
  if (!host || !domain) return false;
  return host === domain || host.endsWith("." + domain);
}

/**
 * Returns true if the URL is a valid http:// or https:// external URL.
 */
export function isSafeExternalUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Checks whether a grid is a Linden Lab system grid (`agni`, `aditi`, or a
 * `lindenlab.com` / `secondlife.com` login host).
 */
export function isLindenSystemGrid(grid) {
  if (!grid) return false;
  const key = String(grid.key || "").toLowerCase();
  if (LINDEN_SYSTEM_GRID_KEYS.includes(key)) return true;
  const host = extractHost(grid.loginUrl || grid.host || "");
  if (!host) return false;
  return (
    isHostOrSubdomain(host, "lindenlab.com") ||
    isHostOrSubdomain(host, "secondlife.com")
  );
}

/**
 * Aligned with JoinFlow.kt:L78-L87:
 * Account creation is available only in grid mode on Linden system grids
 * or on grids that explicitly define a safe registration URL.
 */
export function isAccountCreationAvailable(grid, loginMode = "grid") {
  if (loginMode !== "grid" || !grid) return false;
  if (isLindenSystemGrid(grid)) return true;
  return isSafeExternalUrl(grid.registerUrl);
}

/**
 * Aligned with JoinFlow.kt:L87:
 * Forgot password is available only in grid mode on Linden system grids
 * or on grids that explicitly define a safe password recovery URL.
 */
export function isForgotPasswordAvailable(grid, loginMode = "grid") {
  if (loginMode !== "grid" || !grid) return false;
  if (isLindenSystemGrid(grid)) return true;
  return isSafeExternalUrl(grid.passwordUrl);
}

export function getAccountCreationUrl(grid) {
  if (!grid) return null;
  if (isSafeExternalUrl(grid.registerUrl)) return grid.registerUrl.trim();
  if (isLindenSystemGrid(grid)) return JOIN_FLOW_URLS.JOIN_URL;
  return null;
}

export function getForgotPasswordUrl(grid) {
  if (!grid) return null;
  if (isSafeExternalUrl(grid.passwordUrl)) return grid.passwordUrl.trim();
  if (isLindenSystemGrid(grid)) return JOIN_FLOW_URLS.FORGOT_PASSWORD_URL;
  return null;
}

export function getLoginHelpUrl(grid) {
  if (grid && isSafeExternalUrl(grid.helpUrl)) return grid.helpUrl.trim();
  return JOIN_FLOW_URLS.HELP_URL;
}

/**
 * Open an external URL in a new tab with noopener,noreferrer.
 */
export function openExternalSafeUrl(url) {
  if (!isSafeExternalUrl(url)) return false;
  if (typeof window === "undefined" || typeof window.open !== "function") {
    return false;
  }
  window.open(url.trim(), "_blank", "noopener,noreferrer");
  return true;
}

/**
 * Percent-decode one path segment (`LLURI::unescape`).
 * A `+` stays a `+`. Malformed `%` escapes return null.
 */
function unescapePathSegment(segment) {
  if (!segment.includes("%")) return segment;
  let out = "";
  let i = 0;
  while (i < segment.length) {
    const ch = segment[i];
    if (ch !== "%") {
      out += ch;
      i += 1;
      continue;
    }
    if (i + 2 >= segment.length) return null;
    const hex = segment.slice(i + 1, i + 3);
    if (!/^[0-9A-Fa-f]{2}$/.test(hex)) return null;
    out += String.fromCharCode(parseInt(hex, 16));
    i += 3;
  }
  return out;
}

/**
 * Parse a `secondlife:///app/floaterjoin/{ACTION}` SLapp URI.
 * Parity with JoinFlow.parse() in linkpoint-base.
 * Never exposes plaintext password in toString().
 */
export function parseJoinFlowUrl(url) {
  if (typeof url !== "string" || url.length < 14) return null;
  if (url.slice(0, 13).toLowerCase() !== "secondlife://") return null;
  if (url[13] !== "/") return null;

  const rawPath = url.slice(14).split("?")[0].split("#")[0];
  const segments = rawPath.split("/").filter((s) => s.length > 0);
  if (segments.length < 3) return null;
  if (segments[0] !== "app" || segments[1] !== "floaterjoin") return null;

  const action = segments[2];
  if (
    action === "close" ||
    action === "tos" ||
    action === "tc" ||
    action === "privacy"
  ) {
    return { action };
  }

  if (action === "join") {
    if (segments.length < 5) return null;
    const username = unescapePathSegment(segments[3]);
    const password = unescapePathSegment(segments[4]);
    if (username === null || password === null) return null;
    if (!username.trim() || password.length === 0) return null;
    return {
      action: "join",
      username,
      password,
      toString() {
        return `Join(username=${username}, password=•••)`;
      },
    };
  }

  return null;
}

/**
 * Build a simulated `secondlife:///app/floaterjoin/join/<user>/<pass>` handoff URI.
 */
export function buildJoinHandoffUrl(username, password) {
  return (
    "secondlife:///app/floaterjoin/join/" +
    encodeURIComponent(String(username ?? "")) +
    "/" +
    encodeURIComponent(String(password ?? ""))
  );
}
