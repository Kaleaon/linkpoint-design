import { describe, expect, it } from "vitest";
import {
  validateThemeJson,
  normalizeHexColor,
  MAX_THEME_FILE_SIZE,
} from "./themeValidator.js";

const VALID_THEME_OBJ = {
  version: 1,
  name: "Custom Cyberpunk",
  colors: {
    pri: "#FF0055",
    sec: "#00FFCC",
    sec2: "#FFCC00",
    bg: "#0D0D15",
    surf: "#1A1A26",
    surf2: "#262638",
    ink: "#FFFFFF",
    ink2: "#A0A0B0",
    ok: "#00FF66",
    warn: "#FF9900",
    err: "#FF3333",
  },
};

describe("normalizeHexColor", () => {
  it("normalizes 3-digit hex to 6-digit uppercase hex", () => {
    expect(normalizeHexColor("#f05")).toBe("#FF0055");
    expect(normalizeHexColor("#abc")).toBe("#AABBCC");
  });

  it("normalizes 6-digit hex to uppercase", () => {
    expect(normalizeHexColor("#ff0055")).toBe("#FF0055");
    expect(normalizeHexColor("#00ffcc")).toBe("#00FFCC");
  });

  it("returns invalid input as trimmed upper string", () => {
    expect(normalizeHexColor("invalid")).toBe("INVALID");
  });
});

describe("validateThemeJson", () => {
  it("validates and returns parsed theme for valid JSON string", () => {
    const result = validateThemeJson(JSON.stringify(VALID_THEME_OBJ));
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.theme).not.toBeNull();
    expect(result.theme.name).toBe("Custom Cyberpunk");
    expect(result.theme.colors.pri).toBe("#FF0055");
  });

  it("normalizes 3-digit hex color tokens during validation", () => {
    const themeWith3DigitHex = {
      ...VALID_THEME_OBJ,
      colors: {
        ...VALID_THEME_OBJ.colors,
        pri: "#f05",
        bg: "#000",
      },
    };
    const result = validateThemeJson(JSON.stringify(themeWith3DigitHex));
    expect(result.valid).toBe(true);
    expect(result.theme.colors.pri).toBe("#FF0055");
    expect(result.theme.colors.bg).toBe("#000000");
  });

  it("rejects empty, null, or undefined input", () => {
    expect(validateThemeJson("").valid).toBe(false);
    expect(validateThemeJson(null).valid).toBe(false);
    expect(validateThemeJson(undefined).valid).toBe(false);
  });

  it("rejects invalid JSON syntax / truncated JSON", () => {
    const result = validateThemeJson('{"version": 1, "name": "Broken');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("Invalid JSON syntax");
  });

  it("rejects non-object JSON primitives and arrays", () => {
    expect(validateThemeJson("123").errors[0]).toContain("JSON object");
    expect(validateThemeJson('"hello"').errors[0]).toContain("JSON object");
    expect(validateThemeJson("true").errors[0]).toContain("JSON object");
    expect(validateThemeJson("null").errors[0]).toContain("JSON object");
    expect(validateThemeJson("[1, 2, 3]").errors[0]).toContain("JSON object");
  });

  it("rejects unsupported theme schema version", () => {
    const badVersion = { ...VALID_THEME_OBJ, version: 99 };
    const result = validateThemeJson(JSON.stringify(badVersion));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("version"))).toBe(true);
  });

  it("rejects payload with missing colors object", () => {
    const noColors = { version: 1, name: "No Colors" };
    const result = validateThemeJson(JSON.stringify(noColors));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("colors"))).toBe(true);
  });

  it("rejects missing color tokens", () => {
    const incomplete = {
      version: 1,
      name: "Incomplete",
      colors: { pri: "#112233" },
    };
    const result = validateThemeJson(JSON.stringify(incomplete));
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(
      result.errors.some((e) =>
        e.includes('Missing required color token "sec"')
      )
    ).toBe(true);
  });

  // D81: onerr is optional — a v1 theme saved before it existed (the
  // 11-token shape above) stays valid, and the base palette supplies the
  // value at runtime via the computeThemeTokens merge.
  it("accepts a v1 theme that predates the optional onerr token", () => {
    const result = validateThemeJson(JSON.stringify(VALID_THEME_OBJ));
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.theme.colors.onerr).toBeUndefined();
  });

  it("normalizes a present optional onerr token", () => {
    const withOnerr = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, onerr: "#1f1" },
    };
    const result = validateThemeJson(JSON.stringify(withOnerr));
    expect(result.valid).toBe(true);
    expect(result.theme.colors.onerr).toBe("#11FF11");
  });

  it("rejects a malformed optional onerr token", () => {
    const badOnerr = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, onerr: "not-a-color" },
    };
    const result = validateThemeJson(JSON.stringify(badOnerr));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("onerr"))).toBe(true);
  });

  // D82: onok is optional for the same reason as onerr (D81) — a v1 theme
  // saved before it existed stays valid; the base palette supplies it.
  it("accepts a v1 theme that predates the optional onok token", () => {
    const result = validateThemeJson(JSON.stringify(VALID_THEME_OBJ));
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.theme.colors.onok).toBeUndefined();
  });

  it("normalizes a present optional onok token", () => {
    const withOnok = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, onok: "#1f1" },
    };
    const result = validateThemeJson(JSON.stringify(withOnok));
    expect(result.valid).toBe(true);
    expect(result.theme.colors.onok).toBe("#11FF11");
  });

  it("rejects a malformed optional onok token", () => {
    const badOnok = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, onok: "not-a-color" },
    };
    const result = validateThemeJson(JSON.stringify(badOnok));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("onok"))).toBe(true);
  });

  // D85: onwarn is optional for the same reason as onerr (D81) and onok
  // (D82) — a v1 theme saved before it existed stays valid; the base
  // palette supplies it.
  it("accepts a v1 theme that predates the optional onwarn token", () => {
    const result = validateThemeJson(JSON.stringify(VALID_THEME_OBJ));
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.theme.colors.onwarn).toBeUndefined();
  });

  it("normalizes a present optional onwarn token", () => {
    const withOnwarn = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, onwarn: "#1f1" },
    };
    const result = validateThemeJson(JSON.stringify(withOnwarn));
    expect(result.valid).toBe(true);
    expect(result.theme.colors.onwarn).toBe("#11FF11");
  });

  it("rejects a malformed optional onwarn token", () => {
    const badOnwarn = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, onwarn: "not-a-color" },
    };
    const result = validateThemeJson(JSON.stringify(badOnwarn));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("onwarn"))).toBe(true);
  });

  // D207: muted is optional for the same reason as onwarn (D85) —
  // a v1 theme saved before it existed stays valid; the base
  // palette supplies it.
  it("accepts a v1 theme that predates the optional muted token", () => {
    const result = validateThemeJson(JSON.stringify(VALID_THEME_OBJ));
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.theme.colors.muted).toBeUndefined();
  });

  it("normalizes a present optional muted token", () => {
    const withMuted = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, muted: "#1f1" },
    };
    const result = validateThemeJson(JSON.stringify(withMuted));
    expect(result.valid).toBe(true);
    expect(result.theme.colors.muted).toBe("#11FF11");
  });

  it("rejects a malformed optional muted token", () => {
    const badMuted = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, muted: "not-a-color" },
    };
    const result = validateThemeJson(JSON.stringify(badMuted));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("muted"))).toBe(true);
  });

  it("rejects malformed hex color codes", () => {
    const badHex = {
      ...VALID_THEME_OBJ,
      colors: {
        ...VALID_THEME_OBJ.colors,
        pri: "not-a-color",
        sec: "#12345", // 5 digits
        bg: "#GGGGGG",
      },
    };
    const result = validateThemeJson(JSON.stringify(badHex));
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes("pri"))).toBe(true);
    expect(result.errors.some((e) => e.includes("sec"))).toBe(true);
    expect(result.errors.some((e) => e.includes("bg"))).toBe(true);
  });

  it("rejects oversized payloads exceeding max file size", () => {
    const hugeString = "a".repeat(MAX_THEME_FILE_SIZE + 10);
    const result = validateThemeJson(hugeString);
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("exceeds the maximum limit");
  });

  it("accepts a v1 theme that omits the optional outv token", () => {
    const result = validateThemeJson(JSON.stringify(VALID_THEME_OBJ));
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.theme.colors.outv).toBeUndefined();
  });

  it("normalizes a present optional outv token and rejects malformed outv", () => {
    const withOutv = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, outv: "#7a8" },
    };
    const okResult = validateThemeJson(JSON.stringify(withOutv));
    expect(okResult.valid).toBe(true);
    expect(okResult.theme.colors.outv).toBe("#77AA88");

    const badOutv = {
      ...VALID_THEME_OBJ,
      colors: { ...VALID_THEME_OBJ.colors, outv: "not-a-color" },
    };
    const badResult = validateThemeJson(JSON.stringify(badOutv));
    expect(badResult.valid).toBe(false);
    expect(badResult.errors.some((e) => e.includes("outv"))).toBe(true);
  });

  it("returns non-blocking WCAG 2.2 AA contrast warnings by default and rejects when strictContrast is true", () => {
    const lowContrastTheme = {
      ...VALID_THEME_OBJ,
      colors: {
        ...VALID_THEME_OBJ.colors,
        bg: "#101010",
        surf: "#1A1A1A",
        surf2: "#242424",
        ink: "#303030",
        ink2: "#383838",
        sec: "#404040",
        sec2: "#444444",
        outv: "#2B2B2B",
      },
    };

    const defaultResult = validateThemeJson(JSON.stringify(lowContrastTheme));
    expect(defaultResult.valid).toBe(true);
    expect(defaultResult.errors).toEqual([]);
    expect(defaultResult.warnings.length).toBeGreaterThan(0);
    expect(
      defaultResult.warnings.some(
        (w) => w.token === "sec" && w.surface === "surf2" && w.threshold === 4.5
      )
    ).toBe(true);
    expect(
      defaultResult.warnings.some(
        (w) => w.token === "outv" && w.surface === "surf" && w.threshold === 3.0
      )
    ).toBe(true);

    const strictResult = validateThemeJson(JSON.stringify(lowContrastTheme), {
      strictContrast: true,
    });
    expect(strictResult.valid).toBe(false);
    expect(strictResult.theme).toBeNull();
    expect(strictResult.errors.length).toBe(strictResult.warnings.length);
    expect(strictResult.errors.some((e) => e.includes("outv"))).toBe(true);
  });

  it("returns zero contrast warnings for a WCAG 2.2 AA compliant theme", () => {
    const compliantTheme = {
      ...VALID_THEME_OBJ,
      colors: {
        ...VALID_THEME_OBJ.colors,
        bg: "#0A1112",
        surf: "#101A1C",
        surf2: "#1B2A2D",
        ink: "#D7F5E6",
        ink2: "#A7C8BC",
        sec: "#7F91A3",
        sec2: "#8AD0B0",
        outv: "#537B6D",
      },
    };
    const result = validateThemeJson(JSON.stringify(compliantTheme), {
      strictContrast: true,
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });
});
