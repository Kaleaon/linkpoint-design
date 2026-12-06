import { describe, it, expect } from "vitest";
import {
  PAY_HIDE,
  PAY_DEFAULT,
  PAY_DEFAULT_BUTTONS,
  PAY_DEFAULT_VENDOR,
  PAY_TARGETS,
  payTargetFromPie,
  payVisiblePresets,
  payAllowCustom,
  paySuggestedCustom,
  payIsPayable,
  paySanitizeDigits,
  payParsePositiveAmount,
  payEvaluate,
} from "../data/payment.js";

// D252 (P5): payment helpers — Android LindenPaymentModal.kt at
// f1b4c402 + core/model/Models.kt (ObjectPayPrice, PaymentValidator).
// The sample vendor is the mockup's Sunset Lamp v3 (owner Kit
// Sandalwood, defaultPayPrice 450, rawButtons [50, 100, 250, 450]);
// the resident is Nyx Vaher. Mirrors the vanilla helpers in
// docs/index.html; check.py asserts they agree.
describe("payment helpers", () => {
  it("resolves the sample vendor presets and suggested custom amount", () => {
    expect(payVisiblePresets(PAY_TARGETS.object)).toEqual([50, 100, 250, 450]);
    expect(payAllowCustom(PAY_TARGETS.object)).toBe(true);
    expect(paySuggestedCustom(PAY_TARGETS.object)).toBe("450");
    expect(payIsPayable(PAY_TARGETS.object)).toBe(true);
  });

  it("resolves the default vendor to the Official Viewer defaults", () => {
    expect(payVisiblePresets({ kind: "object", payPrice: PAY_DEFAULT_VENDOR })).toEqual(
      PAY_DEFAULT_BUTTONS
    );
    expect(payAllowCustom({ kind: "object", payPrice: PAY_DEFAULT_VENDOR })).toBe(
      true
    );
  });

  it("resolves residents to the default quick amounts with custom allowed", () => {
    expect(payVisiblePresets(PAY_TARGETS.resident)).toEqual(PAY_DEFAULT_BUTTONS);
    expect(payAllowCustom(PAY_TARGETS.resident)).toBe(true);
    expect(payIsPayable(PAY_TARGETS.resident)).toBe(true);
  });

  it("hides PAY_HIDE slots and defaults PAY_DEFAULT slots by index", () => {
    const target = {
      kind: "object",
      payPrice: { defaultPayPrice: PAY_DEFAULT, rawButtons: [PAY_HIDE, 100, PAY_DEFAULT, -9] },
    };
    expect(payVisiblePresets(target)).toEqual([100, 10]);
    expect(payAllowCustom(target)).toBe(true);
  });

  it("marks an object not payable when custom is hidden and no presets remain", () => {
    const target = {
      kind: "object",
      payPrice: { defaultPayPrice: PAY_HIDE, rawButtons: [PAY_HIDE, PAY_HIDE, PAY_HIDE, PAY_HIDE] },
    };
    expect(payIsPayable(target)).toBe(false);
    expect(payAllowCustom(target)).toBe(false);
    expect(payVisiblePresets(target)).toEqual([]);
  });

  it("sanitizes custom input to digits, max 9", () => {
    expect(paySanitizeDigits("12a3.4")).toBe("1234");
    expect(paySanitizeDigits("1234567890123")).toBe("123456789");
    expect(paySanitizeDigits("")).toBe("");
    expect(paySanitizeDigits(null)).toBe("");
  });

  it("parses only whole numbers >= 1", () => {
    expect(payParsePositiveAmount("450")).toBe(450);
    expect(payParsePositiveAmount(" 50 ")).toBe(50);
    expect(payParsePositiveAmount("")).toBe(null);
    expect(payParsePositiveAmount("abc")).toBe(null);
    expect(payParsePositiveAmount("1.5")).toBe(null);
    expect(payParsePositiveAmount("0")).toBe(null);
  });

  it("validates a preset within balance", () => {
    const ev = payEvaluate(PAY_TARGETS.object, 450, "", 4250, null);
    expect(ev).toEqual({ amount: 450, usingCustom: false, valid: true, code: "valid", error: null });
  });

  it("rejects an amount over the balance, verbatim", () => {
    const ev = payEvaluate(PAY_TARGETS.object, 5000, "", 4250, null);
    expect(ev.valid).toBe(false);
    expect(ev.code).toBe("insufficient");
    expect(ev.error).toBe(
      "Insufficient balance: L$ 5000 exceeds your available L$ 4250."
    );
  });

  it("rejects a custom amount under L$ 1, verbatim", () => {
    const ev = payEvaluate(PAY_TARGETS.resident, null, "0", 4250, null);
    expect(ev.valid).toBe(false);
    expect(ev.code).toBe("invalid");
    expect(ev.error).toBe("Enter a whole-number amount of at least L$ 1.");
  });

  it("leaves an empty custom amount as not-yet-entered, not an error", () => {
    const ev = payEvaluate(PAY_TARGETS.resident, null, "", 4250, null);
    expect(ev.valid).toBe(false);
    expect(ev.code).toBe("empty");
    expect(ev.error).toBe(null);
  });

  it("rejects sending L$ to yourself, before any amount check", () => {
    const ev = payEvaluate(PAY_TARGETS.resident, 50, "", 4250, "Nyx Vaher");
    expect(ev.valid).toBe(false);
    expect(ev.code).toBe("self");
    expect(ev.error).toBe("You cannot send L$ to yourself.");
  });

  it("rejects a not-payable object before any amount check", () => {
    const target = {
      kind: "object",
      payPrice: { defaultPayPrice: PAY_HIDE, rawButtons: [PAY_HIDE, PAY_HIDE, PAY_HIDE, PAY_HIDE] },
    };
    const ev = payEvaluate(target, null, "", 4250, null);
    expect(ev.valid).toBe(false);
    expect(ev.code).toBe("notpayable");
    expect(ev.error).toBe("This object has disabled all L$ payment options.");
  });

  it("rejects custom input on a vendor that hides it, verbatim", () => {
    const target = {
      kind: "object",
      payPrice: { defaultPayPrice: PAY_HIDE, rawButtons: [50, 100, PAY_HIDE, PAY_HIDE] },
    };
    const ev = payEvaluate(target, null, "25", 4250, null);
    expect(ev.valid).toBe(false);
    expect(ev.code).toBe("customhidden");
    expect(ev.error).toBe("This vendor only accepts its preset L$ buttons.");
  });

  it("maps pie targets to payment targets", () => {
    expect(payTargetFromPie({ name: "Nyx Vaher", type: "avatar" })).toEqual({
      kind: "resident",
      name: "Nyx Vaher",
      owner: null,
      payPrice: null,
    });
    expect(
      payTargetFromPie({ name: "Sunset Lamp v3", type: "object" })
    ).toBe(PAY_TARGETS.object);
    expect(
      payTargetFromPie({ name: "Roof Access Door", type: "object" })
    ).toEqual({
      kind: "object",
      name: "Roof Access Door",
      owner: "—",
      payPrice: PAY_DEFAULT_VENDOR,
    });
    expect(
      payTargetFromPie({
        name: "Brass Texture",
        type: "object",
        owner: "Marlowe Quill",
      })
    ).toEqual({
      kind: "object",
      name: "Brass Texture",
      owner: "Marlowe Quill",
      payPrice: PAY_DEFAULT_VENDOR,
    });
    expect(
      payTargetFromPie({ name: "Heliotrope Land", type: "parcel" })
    ).toEqual({
      kind: "object",
      name: "Heliotrope Land",
      owner: "—",
      payPrice: PAY_DEFAULT_VENDOR,
    });
    expect(payTargetFromPie(null)).toBe(PAY_TARGETS.object);
  });

  it("waits for the balance when it is not loaded yet", () => {
    const ev = payEvaluate(PAY_TARGETS.resident, 50, "", null, null);
    expect(ev.valid).toBe(false);
    expect(ev.code).toBe("balance");
    expect(ev.error).toBe(
      "Waiting for your L$ balance from the grid. Tap Refresh to retry."
    );
  });
});
