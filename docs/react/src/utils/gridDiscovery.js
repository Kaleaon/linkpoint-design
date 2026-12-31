/**
 * Deterministic offline OpenSimulator `/get_grid_info` discovery helper for
 * the Linkpoint design prototype. Mirrors the shared `linkpoint-base`
 * `GridInfo` / `normalizeLoginUri` / `resolveCustomGrid` contract without
 * triggering live cross-origin requests.
 */

const GRID_INFO_FIXTURES = Object.freeze({
  "login.osgrid.org": Object.freeze({
    gridNick: "osgrid",
    gridName: "OSgrid",
    loginUrl: "https://login.osgrid.org/",
    welcomeUrl: "https://www.osgrid.org/splash",
    destinationsUrl: "https://www.osgrid.org/destinations",
    registerUrl: "https://www.osgrid.org/index.php/auth/register",
    passwordUrl: "https://www.osgrid.org/index.php/auth/forgot",
    helpUrl: "https://www.osgrid.org/index.php/help",
    economyUrl: "https://www.osgrid.org/",
  }),
  "osgrid.org": Object.freeze({
    gridNick: "osgrid",
    gridName: "OSgrid",
    loginUrl: "https://login.osgrid.org/",
    welcomeUrl: "https://www.osgrid.org/splash",
    destinationsUrl: "https://www.osgrid.org/destinations",
    registerUrl: "https://www.osgrid.org/index.php/auth/register",
    passwordUrl: "https://www.osgrid.org/index.php/auth/forgot",
    helpUrl: "https://www.osgrid.org/index.php/help",
    economyUrl: "https://www.osgrid.org/",
  }),
  "hg.osgrid.org": Object.freeze({
    gridNick: "osgrid",
    gridName: "OSgrid",
    loginUrl: "https://login.osgrid.org/",
    welcomeUrl: "https://www.osgrid.org/splash",
    destinationsUrl: "https://www.osgrid.org/destinations",
    registerUrl: "https://www.osgrid.org/index.php/auth/register",
    passwordUrl: "https://www.osgrid.org/index.php/auth/forgot",
    helpUrl: "https://www.osgrid.org/index.php/help",
    economyUrl: "https://www.osgrid.org/",
  }),
  "grid.kitely.com": Object.freeze({
    gridNick: "kitely",
    gridName: "Kitely",
    loginUrl: "https://grid.kitely.com:8002/",
    welcomeUrl: "https://www.kitely.com/welcome",
    destinationsUrl: "https://www.kitely.com/search",
    registerUrl: "https://www.kitely.com/register",
    passwordUrl: "https://www.kitely.com/reset-password",
    helpUrl: "https://www.kitely.com/help",
    economyUrl: "https://www.kitely.com/market",
  }),
  "login.kitely.com": Object.freeze({
    gridNick: "kitely",
    gridName: "Kitely",
    loginUrl: "https://grid.kitely.com:8002/",
    welcomeUrl: "https://www.kitely.com/welcome",
    destinationsUrl: "https://www.kitely.com/search",
    registerUrl: "https://www.kitely.com/register",
    passwordUrl: "https://www.kitely.com/reset-password",
    helpUrl: "https://www.kitely.com/help",
    economyUrl: "https://www.kitely.com/market",
  }),
  "login.wolfterritories.org": Object.freeze({
    gridNick: "wolfterritories",
    gridName: "Wolf Territories Grid",
    loginUrl: "https://login.wolfterritories.org:8002/",
    welcomeUrl: "https://www.wolfterritories.org/welcome",
    registerUrl: "https://www.wolfterritories.org/register",
    passwordUrl: "https://www.wolfterritories.org/password",
    helpUrl: "https://www.wolfterritories.org/help",
  }),
  "grid.discoverygrid.net": Object.freeze({
    gridNick: "discoverygrid",
    gridName: "Discovery Grid",
    loginUrl: "https://grid.discoverygrid.net:8002/",
    welcomeUrl: "https://discoverygrid.net/welcome",
    registerUrl: "https://discoverygrid.net/register",
    helpUrl: "https://discoverygrid.net/help",
  }),
  "login.aviworlds.com": Object.freeze({
    gridNick: "aviworlds",
    gridName: "AviWorlds",
    loginUrl: "https://login.aviworlds.com:8002/",
    welcomeUrl: "https://www.aviworlds.com/splash",
    registerUrl: "https://www.aviworlds.com/register",
    passwordUrl: "https://www.aviworlds.com/password",
    helpUrl: "https://www.aviworlds.com/support",
    economyUrl: "https://www.aviworlds.com/economy",
  }),
});

const SIMULATED_ERROR_HOSTS = new Set([
  "error.invalid",
  "broken.grid.example",
  "timeout.example",
]);

function hasControlOrWhitespace(value) {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return false;
}

/**
 * Normalizes and validates a user-supplied custom grid login URI.
 * Defaults scheme-less host/port values to `https://`.
 */
export function normalizeGridUri(rawUri) {
  const trimmed = String(rawUri || "").trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Login URI is required (e.g. grid.kitely.com:8002)",
    };
  }
  if (hasControlOrWhitespace(trimmed)) {
    return {
      ok: false,
      error: "Login URI must not contain spaces or control characters",
    };
  }

  let candidate = trimmed;
  if (!trimmed.includes("://")) {
    const firstDelim = trimmed.search(/[/?#]/);
    const authorityPart =
      firstDelim === -1 ? trimmed : trimmed.slice(0, firstDelim);
    if (!authorityPart.startsWith("[")) {
      const colonIdx = authorityPart.indexOf(":");
      if (colonIdx !== -1) {
        const afterColon = authorityPart.slice(colonIdx + 1);
        if (!/^\d+$/.test(afterColon)) {
          return {
            ok: false,
            error: "Only http:// and https:// login URIs are supported",
          };
        }
      }
    }
    candidate = "https://" + trimmed;
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: "Enter a valid login URI (e.g. https://grid.kitely.com:8002/)",
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      ok: false,
      error: "Only http:// and https:// login URIs are supported",
    };
  }
  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: "Login URI must not include embedded credentials",
    };
  }
  if (!parsed.hostname) {
    return {
      ok: false,
      error: "Login URI must include a valid host name",
    };
  }

  const defaultPort = parsed.protocol === "https:" ? "443" : "80";
  const explicitPort =
    parsed.port && parsed.port !== defaultPort ? ":" + parsed.port : "";
  const host = parsed.hostname.toLowerCase();
  const fallbackName = host + explicitPort;
  const origin = parsed.protocol + "//" + fallbackName;
  const pathname = parsed.pathname || "/";
  const normalizedUri = origin + pathname + parsed.search + parsed.hash;
  const infoUrl = origin + "/get_grid_info";

  return {
    ok: true,
    normalizedUri,
    host,
    port: parsed.port || defaultPort,
    fallbackName,
    infoUrl,
  };
}

/**
 * Derives a readable host[:port] fallback label for a login URI.
 */
export function deriveFallbackGridName(rawUri) {
  const parsed = normalizeGridUri(rawUri);
  return parsed.ok ? parsed.fallbackName : "";
}

/**
 * Performs deterministic offline `/get_grid_info` lookup against known
 * OpenSim fixtures, returning `success`, `fallback`, or `error`.
 */
export function lookupGridInfoFixture(rawUri) {
  const parsed = normalizeGridUri(rawUri);
  if (!parsed.ok) {
    return {
      status: "error",
      message: parsed.error,
      normalizedUri: "",
      fallbackName: "",
      infoUrl: "",
      gridInfo: null,
    };
  }

  if (SIMULATED_ERROR_HOSTS.has(parsed.host)) {
    return {
      status: "error",
      message:
        "Could not parse /get_grid_info from " +
        parsed.fallbackName +
        " — server returned an error. You can still edit the name manually or save with the host label.",
      normalizedUri: parsed.normalizedUri,
      fallbackName: parsed.fallbackName,
      infoUrl: parsed.infoUrl,
      gridInfo: null,
    };
  }

  const fixture = GRID_INFO_FIXTURES[parsed.host];
  if (fixture) {
    return {
      status: "success",
      message:
        "Loaded /get_grid_info metadata for " +
        (fixture.gridName || parsed.fallbackName),
      normalizedUri: fixture.loginUrl || parsed.normalizedUri,
      fallbackName: parsed.fallbackName,
      infoUrl: parsed.infoUrl,
      gridInfo: { ...fixture },
    };
  }

  return {
    status: "fallback",
    message:
      "No /get_grid_info metadata found at " +
      parsed.infoUrl +
      '. Leave Grid Name blank to save as "' +
      parsed.fallbackName +
      '" or enter a custom name.',
    normalizedUri: parsed.normalizedUri,
    fallbackName: parsed.fallbackName,
    infoUrl: parsed.infoUrl,
    gridInfo: null,
  };
}
