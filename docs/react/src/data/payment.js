// D252 (P5): confirmed L$ payment data — Android LindenPaymentModal.kt
// at f1b4c402 (origin 4c3f3f0) + core/model/Models.kt (ObjectPayPrice,
// PaymentValidator). Two steps, ENTRY then CONFIRM: MoneyTransferRequest
// is never sent on a single tap. Mirrors the vanilla helpers in
// docs/index.html (PAY_TARGETS / payVisiblePresets / payEvaluate);
// check.py asserts they agree. Sample targets are design-side: the
// object is the mockup's vendor (Sunset Lamp v3, owner Kit Sandalwood);
// the resident is Nyx Vaher, the mockup's friend. PAY_HIDE = -1,
// PAY_DEFAULT = -2, MAX_PAY_BUTTONS = 4 (Official Viewer llfloaterpay).

export const PAY_HIDE = -1;
export const PAY_DEFAULT = -2;
export const PAY_MAX_BUTTONS = 4;
export const PAY_DEFAULT_BUTTONS = [1, 5, 10, 20];
export const PAY_MAX_DESCRIPTION_BYTES = 254;

export const PAY_TARGETS = {
  object: {
    kind: "object",
    name: "Sunset Lamp v3",
    owner: "Kit Sandalwood",
    payPrice: { defaultPayPrice: 450, rawButtons: [50, 100, 250, 450] },
  },
  // D289 (D252 piece 2d): per-object payPrice — every nearby object
  // carries its own PayPriceReply. The door's reply disables every
  // option (auto-open script, no pay script) so the fetch resolves
  // "notpayable"; the chair's first fetch fails (transient region
  // hiccup, failFirstFetch) and its retry loads its own amounts.
  door: {
    kind: "object",
    name: "Roof Access Door",
    owner: "Da Boom Parcel",
    payPrice: { defaultPayPrice: PAY_HIDE, rawButtons: [PAY_HIDE, PAY_HIDE, PAY_HIDE, PAY_HIDE] },
  },
  chair: {
    kind: "object",
    name: "Lounge Chair Deluxe",
    owner: "Nyx Vaher",
    payPrice: { defaultPayPrice: 100, rawButtons: [25, 50, 100, 200] },
    failFirstFetch: true,
  },
  resident: { kind: "resident", name: "Nyx Vaher", owner: null, payPrice: null },
};

// A vendor with no PayPriceReply of its own resolves every slot to the
// default buttons (llfloaterpay processPayPriceReply: PAY_DEFAULT slots
// take DEFAULT_BUTTONS at the same index).
export const PAY_DEFAULT_VENDOR = {
  defaultPayPrice: PAY_DEFAULT,
  rawButtons: [PAY_DEFAULT, PAY_DEFAULT, PAY_DEFAULT, PAY_DEFAULT],
};

// A pie target { name, type } → a payment target. "avatar" pays a
// resident; "object" pays the object — a known nearby object (lamp,
// door, chair) returns its own PAY_TARGETS entry with its own
// PayPriceReply, anything else gets the default vendor; anything
// else (the FloatersDesktop parcel) pays as a generic vendor object
// — parcels have no Android payment surface, so this is a mockup
// stand-in, not a ported behaviour. A caller that knows the object's
// real owner (the Objects detail pane) passes it; otherwise "—".
export function payTargetFromPie(target) {
  if (!target) return PAY_TARGETS.object;
  if (target.type === "avatar")
    return {
      kind: "resident",
      name: target.name,
      owner: null,
      payPrice: null,
    };
  if (target.type === "object") {
    const known = Object.values(PAY_TARGETS).find(
      (t) => t.kind === "object" && t.name === target.name
    );
    if (known) return known;
  }
  return {
    kind: "object",
    name: target.name,
    owner: target.owner || "—",
    payPrice: PAY_DEFAULT_VENDOR,
  };
}

export function payVisiblePresets(target) {
  if (!target || target.kind === "resident") return [...PAY_DEFAULT_BUTTONS];
  const pp = target.payPrice || PAY_DEFAULT_VENDOR;
  return pp.rawButtons
    .slice(0, PAY_MAX_BUTTONS)
    .map((raw, i) => {
      if (raw === PAY_HIDE) return null;
      if (raw === PAY_DEFAULT) return PAY_DEFAULT_BUTTONS[i] || null;
      return raw > 0 ? raw : null;
    })
    .filter((v) => v !== null);
}

export function payAllowCustom(target) {
  if (!target || target.kind === "resident") return true;
  const pp = target.payPrice || PAY_DEFAULT_VENDOR;
  return pp.defaultPayPrice !== PAY_HIDE;
}

export function paySuggestedCustom(target) {
  if (!target || target.kind !== "object") return "";
  const pp = target.payPrice || PAY_DEFAULT_VENDOR;
  return pp.defaultPayPrice > 0 ? String(pp.defaultPayPrice) : "";
}

export function payIsPayable(target) {
  if (!target || target.kind === "resident") return true;
  return payAllowCustom(target) || payVisiblePresets(target).length > 0;
}

// D289 (D252 piece 2d): the live PayPrice fetch resolves per object.
// "ready" — the reply carries pay options; "notpayable" — the reply
// disables every option (payIsPayable false); "failed" — the fetch
// itself failed, once per session per object (failFirstFetch), so a
// retry re-fetches and loads. failedOnce is the session's name-keyed
// set of objects whose first fetch already failed.
export function payFetchOutcome(target, failedOnce) {
  if (!target || target.kind === "resident") return "ready";
  if (!payIsPayable(target)) return "notpayable";
  if (target.failFirstFetch && !(failedOnce || {})[target.name]) return "failed";
  return "ready";
}

export function paySanitizeDigits(raw, maxDigits) {
  return String(raw == null ? "" : raw)
    .replace(/[^0-9]/g, "")
    .slice(0, maxDigits || 9);
}

export function payParsePositiveAmount(raw) {
  const trimmed = String(raw == null ? "" : raw).trim();
  if (!trimmed || !/^[0-9]+$/.test(trimmed)) return null;
  const value = parseInt(trimmed, 10);
  return Number.isNaN(value) || value < 1 ? null : value;
}

// PaymentValidator.validate, verbatim order: self-transfer, then the
// PayPriceReply rules (object only), then amount, then balance. The
// strings are Android's validationMessage results, verbatim.
export function payEvaluate(target, preset, custom, balance, selfName) {
  const trimmedCustom = String(custom == null ? "" : custom).trim();
  const usingCustom = preset == null || trimmedCustom !== "";
  const amount = !usingCustom ? preset : payParsePositiveAmount(trimmedCustom);
  const rawEmpty = usingCustom && trimmedCustom === "";
  let error = null;
  let code = null;
  if (
    target &&
    target.kind === "resident" &&
    selfName &&
    target.name === selfName
  ) {
    code = "self";
    error = "You cannot send L$ to yourself.";
  } else if (target && target.kind === "object") {
    if (!payIsPayable(target)) {
      code = "notpayable";
      error = "This object has disabled all L$ payment options.";
    } else if (usingCustom && !payAllowCustom(target)) {
      code = "customhidden";
      error = "This vendor only accepts its preset L$ buttons.";
    }
  }
  if (!error) {
    if (amount == null) {
      if (rawEmpty) {
        code = "empty";
        error = null;
      } else {
        code = "invalid";
        error = "Enter a whole-number amount of at least L$ 1.";
      }
    } else if (amount < 1) {
      code = "invalid";
      error = "Enter a whole-number amount of at least L$ 1.";
    } else if (balance == null) {
      code = "balance";
      error = "Waiting for your L$ balance from the grid. Tap Refresh to retry.";
    } else if (amount > balance) {
      code = "insufficient";
      error =
        "Insufficient balance: L$ " +
        amount +
        " exceeds your available L$ " +
        balance +
        ".";
    } else {
      code = "valid";
    }
  }
  return {
    amount,
    usingCustom,
    valid: code === "valid",
    code,
    error,
  };
}
