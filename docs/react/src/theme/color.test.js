import { test, assert } from "vitest";
import {
  lum,
  lumFromRgb,
  ratio,
  pickInk,
  lumCache,
  hexToRgba,
  parseHexRgb,
  rgbToHex,
  mixHex,
} from "./color.js";

test("lum: returns consistent luminance for hex inputs and caches results", () => {
  lumCache.clear();
  assert.equal(lumCache.size, 0);

  const whiteLum = lum("#FFFFFF");
  assert.equal(whiteLum, 1);
  assert.equal(lumCache.has("#FFFFFF"), true);
  assert.equal(lumCache.get("#FFFFFF"), 1);

  // Subsequent call should return cached value
  const cachedWhiteLum = lum("#FFFFFF");
  assert.equal(cachedWhiteLum, 1);

  const blackLum = lum("#000000");
  assert.equal(blackLum, 0);
  assert.equal(lumCache.has("#000000"), true);

  // 3-digit hex format
  const shortWhiteLum = lum("#fff");
  assert.equal(shortWhiteLum, 1);
  assert.equal(lumCache.has("#fff"), true);
});

test("lum: handles non-hex color formats and caches them", () => {
  lumCache.clear();

  const rgbWhite = lum("rgb(255, 255, 255)");
  assert.equal(rgbWhite, 1);
  assert.equal(lumCache.has("rgb(255, 255, 255)"), true);

  const rgbBlack = lum("rgba(0, 0, 0, 1)");
  assert.equal(rgbBlack, 0);
  assert.equal(lumCache.has("rgba(0, 0, 0, 1)"), true);
});

test("lum: falls back gracefully on invalid inputs without corrupting cache key", () => {
  lumCache.clear();

  const invalidLum = lum("not-a-color");
  assert.equal(invalidLum, 0.5);
  assert.equal(lumCache.has("not-a-color"), true);
  assert.equal(lumCache.get("not-a-color"), 0.5);

  const nullLum = lum(null);
  assert.equal(nullLum, 0.5);

  const undefinedLum = lum(undefined);
  assert.equal(undefinedLum, 0.5);
});

test("ratio: computes contrast ratio correctly with string colors and numeric luminance", () => {
  const r1 = ratio("#FFFFFF", "#000000");
  assert.equal(r1, 21);

  // Pre-calculated luminance
  const r2 = ratio(1, "#000000");
  assert.equal(r2, 21);

  const r3 = ratio(0, 1);
  assert.equal(r3, 21);
});

test("ratio: computes accurate contrast ratios for valid 3-digit, 6-digit, and mixed-case hex colors", () => {
  // 3-digit hex vs 6-digit hex
  const rShort = ratio("#fff", "#000");
  assert.equal(rShort, 21);

  // Identical colors have contrast ratio 1:1
  const rIdentical = ratio("#123456", "#123456");
  assert.equal(rIdentical, 1);

  // Mixed case hex colors
  const rMixed = ratio("#AbCdEf", "#123456");
  assert.ok(rMixed > 1);

  // Specific known theme pair: Navy Gold primary (#D4AF37) vs background (#0A1630)
  const rNavyGold = ratio("#D4AF37", "#0A1630");
  assert.ok(
    rNavyGold >= 4.5,
    "Navy Gold primary on background meets WCAG AA (>= 4.5:1)"
  );

  // Low-contrast color pair (< 4.5:1)
  const rLowContrast = ratio("#0A1630", "#1A2645");
  assert.ok(rLowContrast < 4.5, "Dark on dark pair fails WCAG AA (< 4.5:1)");
});

test("ratio: handles invalid and malformed hex inputs gracefully without throwing", () => {
  // Invalid string formats fall back to default luminance (0.5)
  const rInvalid = ratio("not-a-hex", "#000000");
  assert.ok(Number.isFinite(rInvalid));
  assert.ok(rInvalid > 1);

  const rBothInvalid = ratio("invalid-color-1", "invalid-color-2");
  assert.equal(rBothInvalid, 1);

  const rNull = ratio(null, "#ffffff");
  assert.ok(Number.isFinite(rNull));

  const rUndefined = ratio(undefined, "#000000");
  assert.ok(Number.isFinite(rUndefined));

  const rEmpty = ratio("", "");
  assert.equal(rEmpty, 1);
});

test("pickInk: picks optimal ink for hex and non-hex backgrounds", () => {
  lumCache.clear();

  // Dark hex background -> should pick #FFFFFF
  const inkDark = pickInk("#000000", ["#111111", "#222222"]);
  assert.equal(inkDark, "#FFFFFF");

  // Light hex background -> should pick #000000 as highest contrast candidate
  const inkLight = pickInk("#FFFFFF", ["#EEEEEE", "#333333"]);
  assert.equal(inkLight, "#000000");

  // Non-hex dark background -> should pick #FFFFFF
  const inkRgbDark = pickInk("rgb(15, 15, 15)", ["#222222"]);
  assert.equal(inkRgbDark, "#FFFFFF");

  // Non-hex light background -> should pick dark ink #000000
  const inkRgbLight = pickInk("rgb(240, 240, 240)", ["#111111"]);
  assert.equal(inkRgbLight, "#000000");
});

test("pickInk: hoists background luminance so bg lum is calculated once and cached", () => {
  lumCache.clear();

  const bg = "#1a1a1a";
  const candidates = ["#333333", "#666666", "#999999", "#CCCCCC"];

  const chosenInk = pickInk(bg, candidates);
  assert.equal(chosenInk, "#FFFFFF");

  // Background luminance must be in cache
  assert.equal(lumCache.has(bg), true);
  // Candidates must also be in cache
  for (const c of candidates) {
    assert.equal(lumCache.has(c), true);
  }
});

test("hexToRgba: converts 3-character and 6-character hex colors to rgba strings", () => {
  assert.equal(hexToRgba("#6CFF9A", 0.12), "rgba(108, 255, 154, 0.12)");
  assert.equal(hexToRgba("#6CFF9A"), "rgba(108, 255, 154, 1)");
  assert.equal(hexToRgba("#fff", 0.5), "rgba(255, 255, 255, 0.5)");
  assert.equal(hexToRgba("00f0ff", 0.8), "rgba(0, 240, 255, 0.8)");
});

test("hexToRgba: handles invalid, non-hex, null, or undefined inputs gracefully", () => {
  assert.equal(
    hexToRgba("rgba(108, 255, 154, 0.12)", 0.5),
    "rgba(108, 255, 154, 0.12)"
  );
  assert.equal(hexToRgba("invalid-color", 0.2), "invalid-color");
  assert.equal(hexToRgba(null), null);
  assert.equal(hexToRgba(undefined), undefined);
});

test("lumFromRgb: computes WCAG relative luminance directly from RGB channels", () => {
  assert.equal(lumFromRgb(0, 0, 0), 0);
  assert.equal(lumFromRgb(255, 255, 255), 1);

  const redLum = lumFromRgb(255, 0, 0);
  const greenLum = lumFromRgb(0, 255, 0);
  const blueLum = lumFromRgb(0, 0, 255);
  assert.equal(redLum, lum("#FF0000"));
  assert.equal(greenLum, lum("#00FF00"));
  assert.equal(blueLum, lum("#0000FF"));
  assert.ok(greenLum > redLum && redLum > blueLum);
  assert.ok(Math.abs(redLum + greenLum + blueLum - 1) < 1e-12);

  // Below and above the 0.03928 sRGB linearization threshold
  const lowLinear = 10 / 255 / 12.92;
  assert.ok(Math.abs(lumFromRgb(10, 10, 10) - lowLinear) < 1e-12);
  const highGamma = Math.pow((11 / 255 + 0.055) / 1.055, 2.4);
  assert.ok(Math.abs(lumFromRgb(11, 11, 11) - highGamma) < 1e-12);

  // Matches lum() on equivalent hex input
  assert.equal(lumFromRgb(212, 175, 55), lum("#D4AF37"));
});

test("lum and ratio: parse 8-digit hex inputs using the first six RGB digits", () => {
  lumCache.clear();

  assert.equal(lum("#FFFFFF80"), 1);
  assert.equal(lumCache.has("#FFFFFF80"), true);
  assert.equal(lum("#000000FF"), 0);
  assert.equal(lum("#D4AF37CC"), lum("#D4AF37"));
  assert.equal(lum("d4af3740"), lum("#D4AF37"));

  assert.equal(ratio("#FFFFFF80", "#000000FF"), 21);
  assert.equal(ratio("#D4AF37CC", "#0A1630FF"), ratio("#D4AF37", "#0A1630"));
});

test("parseHexRgb, rgbToHex, and mixHex: deterministic pure hex color math", () => {
  assert.deepEqual(parseHexRgb("#fff"), { r: 255, g: 255, b: 255 });
  assert.deepEqual(parseHexRgb("#0F172A"), { r: 15, g: 23, b: 42 });
  assert.deepEqual(parseHexRgb("1d4ed8ff"), { r: 29, g: 78, b: 216 });
  assert.equal(parseHexRgb("invalid"), null);
  assert.equal(parseHexRgb(null), null);

  assert.equal(rgbToHex(0, 128, 255), "#0080FF");
  assert.equal(rgbToHex(-10, 300, 15.6), "#00FF10");

  assert.equal(mixHex("#000000", "#FFFFFF", 0), "#000000");
  assert.equal(mixHex("#000000", "#FFFFFF", 1), "#FFFFFF");
  assert.equal(mixHex("#000000", "#FFFFFF", 0.5), "#808080");
  assert.equal(mixHex("#FFFFFF", "#E2E8F0", 0.5), "#F1F4F8");
  assert.equal(mixHex("invalid", "#123456", 0.5), "#123456");
  assert.equal(mixHex("#123456", "invalid", 0.5), "#123456");
});
