// D250 (A5): Gestures sheet data — Android WorldGesturesSheet.kt at
// f1b4c402 (Dec 4). Active Gestures + Inventory Gestures (assetType 21,
// sorted by name), play + activate/deactivate, themed per pack like the
// Android original. Mirrors the vanilla GESTURES const in
// docs/index.html; check.py asserts they agree.
// Active-row info: "Trigger: /x" + (" → " + replaceWith) + " · " +
// ("N steps" | "loading asset…"); inventory-row sub: "Active" (pri),
// else desc, else "Inactive gesture" — Android's exact strings.
export const GESTURES_ACTIVE = [
  { id: "wave", name: "Wave Hello", trigger: "/wave", replaceWith: "", steps: 3, loaded: true },
  { id: "bow", name: "Bow", trigger: "/bow", replaceWith: "", steps: 5, loaded: true },
];

export const GESTURES_INVENTORY = [
  { id: "clap", name: "Clap", trigger: "/clap", desc: "", steps: 2, loaded: true },
  { id: "dance-salsa", name: "Dance — Salsa", trigger: "/dance", desc: "", steps: 8, loaded: true },
  { id: "laugh", name: "Laugh", trigger: "/laugh", desc: "", steps: 4, loaded: true },
  { id: "shrug", name: "Shrug", trigger: "/shrug", desc: "", steps: 1, loaded: false },
  { id: "yawn", name: "Yawn", trigger: "", desc: "A long, theatrical yawn", steps: 2, loaded: true },
];
