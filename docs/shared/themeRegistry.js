/**
 * Shared Theme ID Registry and Normalizer for Linkpoint
 * Canonicalizes hyphenated Ktheme manifest IDs and legacy aliases into
 * snake_case layout and palette keys shared across EventBus, React, and docs/index.html.
 */

export const DEFAULT_LAYOUT_KEY = "terminal";
export const DEFAULT_PALETTE_KEY = "ink";

export const CANONICAL_LAYOUT_KEYS = [
  "terminal",
  "pipboy",
  "retro_os",
  "swiss",
  "brutalist",
  "skeuomorph",
  "lcars",
  "metro",
  "frutiger_aero",
  "art_deco",
  "press",
  "modern_glass",
  "material3",
  "cyberpunk",
  "polished",
  "orbital",
  "compact",
  "stargate",
  "winamp",
  "psp_xmb",
  "mac_aqua",
];

export const LAYOUT_ALIASES = {
  // Legacy layout aliases
  sweep: "lcars",
  tiles: "metro",
  glass: "frutiger_aero",
  rules: "art_deco",
  // Hyphenated Ktheme manifest IDs
  "retro-os": "retro_os",
  "frutiger-aero": "frutiger_aero",
  "art-deco": "art_deco",
  "modern-glass": "modern_glass",
  "windows-phone-metro": "metro",
  "ink-terminal-modern": "terminal",
  "psp-xmb": "psp_xmb",
  "mac-aqua": "mac_aqua",
};

export const CANONICAL_PALETTE_KEYS = [
  "ink",
  "pipboy",
  "pipboy_amber",
  "vaporwave",
  "retro_os",
  "cassette",
  "bauhaus",
  "midcentury",
  "vaulttec",
  "lcars",
  "lcars_blue",
  "metro",
  "metro_zune",
  "metro_magenta",
  "aero",
  "navy",
  "paper",
  "deco",
  "noir",
  "emerald",
  "amber",
  "crimson",
  "nouveau",
  "aurora",
  "burgundy",
  "calm",
  "charcoal",
  "deep",
  "forest",
  "rose",
  "royalb",
  "royals",
  "slatec",
  "slateg",
  "solarpunk",
  "cobalt",
  "gold",
  "lcars_tng",
  "metro_cyan",
  "stargate_atlantis",
  "stargate_sg1",
  "material_design",
  "material_design_dark",
  "liquid_glass",
  "liquid_glass_dark",
  "cyberv",
  "phosphor",
  "obsidian_copper",
  "celestial",
  "frost",
  "parchment",
  "pipboy_blue",
  "pipboy_white",
  "synthwave",
  "cyber_ice",
  "lcars_picard",
  "stargate_destiny",
  "pipboy_manual",
  "liquid_sky",
  "winamp_classic",
  "aero_aurora",
  "xmb_wave",
  "win95_classic",
  "aqua_pinstripe",
];

export const PALETTE_ALIASES = {
  "ink-terminal-modern": "ink",
  "pipboy-amber": "pipboy_amber",
  "retro-os": "retro_os",
  "cassette-futurism": "cassette",
  "mid-century": "midcentury",
  "vault-tec": "vaulttec",
  "lcars-blue": "lcars_blue",
  "lcars-tng": "lcars_tng",
  "windows-phone-metro": "metro",
  "metro-zune": "metro_zune",
  "metro-magenta": "metro_magenta",
  "metro-cyan": "metro_cyan",
  "frutiger-aero": "aero",
  "navy-gold": "navy",
  "paper-ink": "paper",
  "art-deco": "deco",
  "neo-noir-neon": "noir",
  "emerald-silver": "emerald",
  "midnight-amber": "amber",
  "obsidian-crimson": "crimson",
  "art-nouveau": "nouveau",
  "aurora-glass-night": "aurora",
  "burgundy-rose-gold": "burgundy",
  "calm-clinical": "calm",
  "charcoal-champagne": "charcoal",
  "deep-purple-platinum": "deep",
  "forest-copper": "forest",
  "rose-gold": "rose",
  "royal-bronze": "royalb",
  "royal-silver": "royals",
  "slate-cyan": "slatec",
  "slate-gunmetal": "slateg",
  "solarpunk-civic": "solarpunk",
  "linkpoint-cobalt": "cobalt",
  "linkpoint-gold": "gold",
  "stargate-atlantis": "stargate_atlantis",
  "stargate-sg1": "stargate_sg1",
  "material-design": "material_design",
  "material-design-dark": "material_design_dark",
  "liquid-glass": "liquid_glass",
  "liquid-glass-dark": "liquid_glass_dark",
  "cyber-violet": "cyberv",
  "phosphor-matrix": "phosphor",
  "obsidian-copper": "obsidian_copper",
  "celestial-sapphire": "celestial",
  "nordic-frost": "frost",
  "parchment-warm": "parchment",
  "pipboy-blue": "pipboy_blue",
  "pipboy-white": "pipboy_white",
  "cyber-ice": "cyber_ice",
  "lcars-picard": "lcars_picard",
  "stargate-destiny": "stargate_destiny",
  "pipboy-manual": "pipboy_manual",
  "liquid-sky": "liquid_sky",
  "winamp-classic": "winamp_classic",
  "aero-aurora": "aero_aurora",
  "xmb-wave": "xmb_wave",
  "win95-classic": "win95_classic",
  "aqua-pinstripe": "aqua_pinstripe",
};

const LAYOUT_KEY_SET = new Set(CANONICAL_LAYOUT_KEYS);
const PALETTE_KEY_SET = new Set(CANONICAL_PALETTE_KEYS);
const hasOwn = Object.prototype.hasOwnProperty;

/**
 * Normalizes a raw layout ID (canonical snake_case, hyphenated Ktheme ID, or legacy alias)
 * to its canonical snake_case key, or returns null if unrecognized.
 */
export function normalizeLayoutKey(rawKey) {
  if (typeof rawKey !== "string") return null;
  const cleaned = rawKey.trim().toLowerCase();
  if (!cleaned) return null;
  if (LAYOUT_KEY_SET.has(cleaned)) return cleaned;
  if (hasOwn.call(LAYOUT_ALIASES, cleaned)) return LAYOUT_ALIASES[cleaned];
  const snake = cleaned.replace(/[-\s]+/g, "_");
  if (LAYOUT_KEY_SET.has(snake)) return snake;
  if (hasOwn.call(LAYOUT_ALIASES, snake)) return LAYOUT_ALIASES[snake];
  return null;
}

/**
 * Normalizes a raw palette ID (canonical snake_case or hyphenated Ktheme manifest ID)
 * to its canonical snake_case key, or returns null if unrecognized.
 */
export function normalizePaletteKey(rawKey) {
  if (typeof rawKey !== "string") return null;
  const cleaned = rawKey.trim().toLowerCase();
  if (!cleaned) return null;
  if (PALETTE_KEY_SET.has(cleaned)) return cleaned;
  if (hasOwn.call(PALETTE_ALIASES, cleaned)) return PALETTE_ALIASES[cleaned];
  const snake = cleaned.replace(/[-\s]+/g, "_");
  if (PALETTE_KEY_SET.has(snake)) return snake;
  if (hasOwn.call(PALETTE_ALIASES, snake)) return PALETTE_ALIASES[snake];
  return null;
}

export function isValidLayoutKey(rawKey) {
  return normalizeLayoutKey(rawKey) !== null;
}

export function isValidPaletteKey(rawKey) {
  return normalizePaletteKey(rawKey) !== null;
}

if (typeof globalThis !== "undefined") {
  globalThis.LinkpointThemeRegistry = {
    DEFAULT_LAYOUT_KEY,
    DEFAULT_PALETTE_KEY,
    CANONICAL_LAYOUT_KEYS,
    CANONICAL_PALETTE_KEYS,
    LAYOUT_ALIASES,
    PALETTE_ALIASES,
    normalizeLayoutKey,
    normalizePaletteKey,
    isValidLayoutKey,
    isValidPaletteKey,
  };
  if (typeof window !== "undefined") {
    window.LinkpointThemeRegistry = globalThis.LinkpointThemeRegistry;
  }
}
