import { describe, it, expect } from "vitest";
import { fitRailHeights, parShift } from "../ConsoleFrame.jsx";

// The rail column budget for each console device: device height minus the
// top bar, the footer and one gap (cf().availH in useAppState).
const WIDE_HS = [94, 56, 70, 46, 58, 46, 52, 46];
const NARROW_HS = [58, 46, 52, 46, 48, 46, 50, 46];

// Sum the fitted heights the way the column lays them out: the pattern
// cycles over all 12 nav items.
function columnTotal(fit, subCount) {
  const navSum = Array.from({ length: 12 }, (_, i) => fit.navHs[i % fit.navHs.length]).reduce(
    (a, b) => a + b,
    0
  );
  const count = 1 + 12 + subCount + 1;
  return fit.armH + navSum + fit.subH * subCount + fit.gapPx * (count - 1);
}

describe("fitRailHeights", () => {
  it("leaves the pattern untouched when it already fits (phone, 3D subs)", () => {
    // iPhone 393x852: availH = 852 - 70 - 30 - 4 = 748
    const fit = fitRailHeights(748, 32, NARROW_HS, 30, 2, 4);
    expect(fit.navHs).toEqual(NARROW_HS);
    expect(fit.subH).toBe(30);
    expect(fit.gapPx).toBe(4);
    expect(columnTotal(fit, 2)).toBeLessThanOrEqual(748);
  });

  it("fits the wide rail into the tablet column with CAM/GFX subs", () => {
    // Tablet 1194x834: availH = 834 - 104 - 36 - 4 = 690. The unfitted
    // pattern totalled ~924px and pushed L$/MUTED/MORE off-device.
    const fit = fitRailHeights(690, 42, WIDE_HS, 34, 2, 4);
    expect(columnTotal(fit, 2)).toBeLessThanOrEqual(690);
    // Pattern still varies (LCARS: thickness changes at every turn) and
    // every segment stays tappable.
    expect(new Set(fit.navHs).size).toBeGreaterThan(1);
    expect(Math.min(...fit.navHs)).toBeGreaterThanOrEqual(30);
    expect(fit.subH).toBeGreaterThanOrEqual(22);
  });

  it("fits the wide rail into the foldable column without subs", () => {
    // Fold 840x880: availH = 880 - 104 - 36 - 4 = 736
    const fit = fitRailHeights(736, 42, WIDE_HS, 34, 0, 4);
    expect(columnTotal(fit, 0)).toBeLessThanOrEqual(736);
  });

  it("fits the narrow rail on the smallest phone with subs", () => {
    // Pixel 412x892: availH = 892 - 70 - 30 - 4 = 788 (fits as-is), and a
    // hypothetical short phone at 700px tall: availH = 622.
    const fit = fitRailHeights(622, 32, NARROW_HS, 30, 2, 4);
    expect(columnTotal(fit, 2)).toBeLessThanOrEqual(622);
  });
});

describe("parShift", () => {
  it("keeps the reset heading (214) near centre instead of -193px", () => {
    const { x } = parShift(214, 0);
    expect(Math.abs(x)).toBeLessThanOrEqual(40);
  });

  it("never exceeds the layer overhang at any heading or pitch", () => {
    for (let h = -2000; h <= 2000; h += 37) {
      const { x, y } = parShift(h, 70);
      expect(Math.abs(x)).toBeLessThanOrEqual(40);
      expect(Math.abs(y)).toBeLessThanOrEqual(13);
    }
  });

  it("wraps: heading 574 reads the same as 214", () => {
    expect(parShift(574, 0).x).toBeCloseTo(parShift(214, 0).x);
    expect(parShift(-146, 0).x).toBeCloseTo(parShift(214, 0).x);
  });

  it("moves steadily with heading inside the wrap window", () => {
    // Heading 190/214/240 wrap to -170/-146/-120, so the shift steps
    // down evenly: +37.4 / +32.1 / +26.4 px — no jumps, no reversals.
    expect(parShift(190, 0).x).toBeGreaterThan(parShift(214, 0).x);
    expect(parShift(214, 0).x).toBeGreaterThan(parShift(240, 0).x);
    expect(parShift(190, 0).x - parShift(214, 0).x).toBeCloseTo(
      parShift(214, 0).x - parShift(240, 0).x,
      0
    );
  });
});
