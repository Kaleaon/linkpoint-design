import { describe, expect, it } from "vitest";
import { PALETTES } from "./palettes.js";
import { computeThemeTokens } from "./computeTheme.js";
import {
  KTHEME_THEME_ID_BY_PALETTE,
  kthemeThemeIdForPalette,
  kthemeTokensForPalette,
} from "./kthemeBridge.js";

describe("kthemeThemeIdForPalette", () => {
  it("maps exactly the 7 palettes the @ktheme/react registry holds", () => {
    expect(KTHEME_THEME_ID_BY_PALETTE).toEqual({
      ink: "ink-terminal-modern",
      lcars: "lcars",
      metro: "windows-phone-metro",
      aero: "frutiger-aero",
      navy: "navy-gold",
      paper: "paper-ink",
      deco: "art-deco",
    });
    for (const [palette, themeId] of Object.entries(
      KTHEME_THEME_ID_BY_PALETTE
    )) {
      expect(kthemeThemeIdForPalette(palette)).toBe(themeId);
    }
  });

  it("returns null for the 38 palettes with no registry theme", () => {
    const mapped = Object.keys(KTHEME_THEME_ID_BY_PALETTE);
    const unmapped = Object.keys(PALETTES).filter((k) => !mapped.includes(k));
    expect(unmapped).toHaveLength(38);
    for (const key of unmapped) {
      expect(kthemeThemeIdForPalette(key)).toBeNull();
    }
    expect(kthemeThemeIdForPalette("not-a-palette")).toBeNull();
    expect(kthemeThemeIdForPalette(undefined)).toBeNull();
  });

  it("agrees with each mapped palette's own note (leading registry id)", () => {
    for (const [palette, themeId] of Object.entries(
      KTHEME_THEME_ID_BY_PALETTE
    )) {
      expect(PALETTES[palette].note.startsWith(`${themeId},`)).toBe(true);
    }
  });
});

describe("kthemeTokensForPalette", () => {
  it("returns {} for a missing or non-object theme", () => {
    expect(kthemeTokensForPalette(null)).toEqual({});
    expect(kthemeTokensForPalette(undefined)).toEqual({});
    expect(kthemeTokensForPalette("ink")).toEqual({});
  });

  it("translates the long MD3 names from the local values", () => {
    const v = PALETTES.crimson.c;
    const tokens = kthemeTokensForPalette(v);
    expect(tokens.primary).toBe(v.pri);
    expect(tokens.onPrimary).toBe(v.onpri);
    expect(tokens.primaryContainer).toBe(v.priC);
    expect(tokens.onPrimaryContainer).toBe(v.onpriC);
    expect(tokens.secondary).toBe(v.sec);
    expect(tokens.onSecondary).toBe(v.onsec);
    expect(tokens.surface).toBe(v.surf);
    expect(tokens.onSurface).toBe(v.ink);
    expect(tokens.surfaceVariant).toBe(v.surf2);
    expect(tokens.background).toBe(v.bg);
    expect(tokens.onBackground).toBe(v.ink);
    expect(tokens.outline).toBe(v.outv);
    expect(tokens.error).toBe(v.err);
    expect(tokens.warning).toBe(v.warn);
    expect(tokens.success).toBe(v.ok);
  });

  it("carries the short keys, scene tokens and shape tokens through", () => {
    // Shape keys (rs/rp/pad/...) live on the layout, not the palette, so
    // the assertion runs against a computed V, not the raw palette entry.
    const v = computeThemeTokens({
      layout: "terminal",
      palette: "ink",
      customTheme: null,
    }).V;
    const tokens = kthemeTokensForPalette(v);
    for (const key of [
      "bg",
      "surf",
      "surf2",
      "ink",
      "ink2",
      "muted",
      "pri",
      "onpri",
      "sec2",
      "bdg",
      "info",
      "outv",
      "ok",
      "err",
      "warn",
      "onerr",
      "onok",
      "onwarn",
      "sky1",
      "sky2",
      "gnd",
      "gnd2",
      "rs",
      "rp",
      "pad",
    ]) {
      expect(tokens[key]).toBe(v[key]);
    }
  });

  it("keeps non-palette V members out of the provider token object", () => {
    const v = {
      ...PALETTES.ink.c,
      touchTargetMinMobile: "var(--ktheme-touch-target-min-mobile, 44px)",
      disabledDock: 0.72,
      z: { card: 1 },
      elevation: { card: 1 },
      focusRing: "#6CFF9A",
      surfaceContainerHigh: "#1B2A2D",
    };
    const tokens = kthemeTokensForPalette(v);
    expect(tokens).not.toHaveProperty("touchTargetMinMobile");
    expect(tokens).not.toHaveProperty("disabledDock");
    expect(tokens).not.toHaveProperty("z");
    expect(tokens).not.toHaveProperty("elevation");
    expect(tokens).not.toHaveProperty("focusRing");
    expect(tokens).not.toHaveProperty("surfaceContainerHigh");
  });

  it("covers every palette in the set without throwing", () => {
    for (const key of Object.keys(PALETTES)) {
      const tokens = kthemeTokensForPalette(PALETTES[key].c);
      expect(tokens.primary).toBe(PALETTES[key].c.pri);
      expect(tokens.background).toBe(PALETTES[key].c.bg);
      expect(tokens.surface).toBe(PALETTES[key].c.surf);
    }
  });
});
