// D247 (A4 piece 2): visual controller diagram data — Android
// ControllerMappingDiagram.kt + WorldInput.kt at 3616dcf (738b1860).
// Mirrors the vanilla constants in docs/index.html (GAMEPAD_BUTTONS /
// GAMEPAD_ACTIONS / GAMEPAD_PRESETS); check.py asserts they agree.
// key: stable id; label: WorldAction.label; short: the badge label
// ControllerMappingLabels shows inside a physical button hotspot.
export const GAMEPAD_BUTTONS = [
  { id: "LT", glyph: "LT", name: "Left Trigger (L2 / LT)", zone: "shoulders", hint: "SL Zoom Out" },
  { id: "LB", glyph: "LB", name: "Left Bumper (L1 / LB)", zone: "shoulders", hint: "SL Voice Mic" },
  { id: "RB", glyph: "RB", name: "Right Bumper (R1 / RB)", zone: "shoulders", hint: "SL Mouselook" },
  { id: "RT", glyph: "RT", name: "Right Trigger (R2 / RT)", zone: "shoulders", hint: "SL Zoom In" },
  { id: "UP", glyph: "▲", name: "D-Pad Up", zone: "dpad", hint: "SL Move Forward" },
  { id: "DOWN", glyph: "▼", name: "D-Pad Down", zone: "dpad", hint: "SL Move Back" },
  { id: "LEFT", glyph: "◀", name: "D-Pad Left", zone: "dpad", hint: "SL Turn Left" },
  { id: "RIGHT", glyph: "▶", name: "D-Pad Right", zone: "dpad", hint: "SL Turn Right" },
  { id: "Y", glyph: "Y", name: "Y / Triangle", zone: "face", hint: "SL Toggle Fly" },
  { id: "X", glyph: "X", name: "X / Square", zone: "face", hint: "SL Interact" },
  { id: "B", glyph: "B", name: "B / Circle", zone: "face", hint: "SL Crouch / Fly Down" },
  { id: "A", glyph: "A", name: "A / Cross", zone: "face", hint: "SL Jump / Fly Up" },
  { id: "VIEW", glyph: "View", name: "Select / View", zone: "center", hint: "SL Hide HUD" },
  { id: "MENU", glyph: "Menu", name: "Start / Menu", zone: "center", hint: "SL Quick Menu" },
  { id: "L3", glyph: "L3", name: "Left Stick Click (L3)", zone: "sticks", hint: "SL Always Run" },
  { id: "R3", glyph: "R3", name: "Right Stick Click (R3)", zone: "sticks", hint: "SL Reset Camera" },
];

export const GAMEPAD_ACTIONS = [
  { key: "move_fwd", label: "Move Forward", short: "Move Fwd", cat: "Movement" },
  { key: "move_back", label: "Move Backward", short: "Move Back", cat: "Movement" },
  { key: "turn_left", label: "Turn Left", short: "Turn Left", cat: "Movement" },
  { key: "turn_right", label: "Turn Right", short: "Turn Right", cat: "Movement" },
  { key: "strafe_left", label: "Strafe Left", short: "Strafe L", cat: "Movement" },
  { key: "strafe_right", label: "Strafe Right", short: "Strafe R", cat: "Movement" },
  { key: "jump", label: "Jump / Fly Up", short: "Jump / Up", cat: "Movement" },
  { key: "crouch", label: "Crouch / Fly Down", short: "Crouch / Dn", cat: "Movement" },
  { key: "fly", label: "Toggle Fly", short: "Toggle Fly", cat: "Movement" },
  { key: "run", label: "Toggle Always Run", short: "Always Run", cat: "Movement" },
  { key: "mouselook", label: "Toggle Mouselook", short: "Mouselook", cat: "Camera" },
  { key: "reset_cam", label: "Reset Camera", short: "Reset Cam", cat: "Camera" },
  { key: "zoom_in", label: "Zoom In", short: "Zoom In", cat: "Camera" },
  { key: "zoom_out", label: "Zoom Out", short: "Zoom Out", cat: "Camera" },
  { key: "orbit_up", label: "Orbit Camera Up", short: "Orbit Up", cat: "Camera" },
  { key: "orbit_down", label: "Orbit Camera Down", short: "Orbit Down", cat: "Camera" },
  { key: "orbit_left", label: "Orbit Camera Left", short: "Orbit Left", cat: "Camera" },
  { key: "orbit_right", label: "Orbit Camera Right", short: "Orbit Right", cat: "Camera" },
  { key: "interact", label: "Touch / Interact Target", short: "Interact", cat: "Interaction" },
  { key: "sit", label: "Sit / Stand", short: "Sit / Stand", cat: "Interaction" },
  { key: "voice", label: "Toggle Voice Mic", short: "Voice Mic", cat: "Interaction" },
  { key: "chat", label: "Focus Local Chat", short: "Local Chat", cat: "Interface" },
  { key: "zen", label: "Hide / Show HUD", short: "Hide HUD", cat: "Interface" },
  { key: "quick_menu", label: "Open Quick Menu", short: "Quick Menu", cat: "Interface" },
];

export const GAMEPAD_PRESETS = {
  "SL Standard": {
    summary:
      "Twin-stick movement & camera rotation, A Jump, B Crouch, X Interact, Y Fly, LT/RT Zoom, D-Pad Move",
    mode: "Twin-Stick (Move & Strafe)",
    bindings: {
      A: "jump", B: "crouch", X: "interact", Y: "fly",
      LB: "voice", RB: "mouselook", LT: "zoom_out", RT: "zoom_in",
      L3: "run", R3: "reset_cam",
      UP: "move_fwd", DOWN: "move_back", LEFT: "turn_left", RIGHT: "turn_right",
      MENU: "quick_menu", VIEW: "zen",
    },
  },
  "SL Camera & Flycam": {
    summary:
      "Left stick Move & Turn, D-Pad Camera Orbit, LT/RT Zoom, LB Sit/Stand, RB Mouselook, R3 Reset Camera",
    mode: "SL Classic (Move & Turn)",
    bindings: {
      A: "jump", B: "crouch", X: "interact", Y: "fly",
      LB: "sit", RB: "mouselook", LT: "zoom_out", RT: "zoom_in",
      L3: "run", R3: "reset_cam",
      UP: "orbit_up", DOWN: "orbit_down", LEFT: "orbit_left", RIGHT: "orbit_right",
      MENU: "quick_menu", VIEW: "zen",
    },
  },
};

export const GAMEPAD_CATEGORIES = ["Movement", "Camera", "Interaction", "Interface"];

// D248 (A4 piece 3): the 24-row action list — Android WorldInput.kt
// DEFAULT_SL_KEYS at 3616dcf, verbatim. key: GAMEPAD_ACTIONS key;
// value: [primary chord, secondary chord or null], both as Android's
// KeyChord.displayLabel() strings (Ctrl/Alt/Shift + key label, in
// that order). Vanilla mirrors this table in docs/index.html
// (KEY_BINDINGS_DEFAULT); check.py asserts they agree.
export const KEY_BINDINGS_DEFAULT = {
  move_fwd: ["W", "Up"],
  move_back: ["S", "Down"],
  turn_left: ["A", "Left"],
  turn_right: ["D", "Right"],
  strafe_left: ["Shift+A", "Shift+Left"],
  strafe_right: ["Shift+D", "Shift+Right"],
  jump: ["E", "PgUp"],
  crouch: ["C", "PgDn"],
  fly: ["F", "Home"],
  run: ["Ctrl+R", null],
  mouselook: ["M", null],
  reset_cam: ["Esc", null],
  zoom_in: ["Ctrl+=", null],
  zoom_out: ["Ctrl+-", null],
  orbit_up: ["Alt+Up", null],
  orbit_down: ["Alt+Down", null],
  orbit_left: ["Alt+Left", null],
  orbit_right: ["Alt+Right", null],
  interact: ["Space", null],
  sit: ["Ctrl+Shift+S", null],
  voice: ["Alt+V", null],
  chat: ["Enter", null],
  zen: ["Ctrl+Alt+H", null],
  quick_menu: ["Ctrl+F", null],
};

// D248 (A4 piece 3): Android KeyChord.gamepadButtonLabel verbatim,
// keyed by GAMEPAD_BUTTONS id. The action list's pad chip shows this
// label ("Pad —" when the action is unbound); the bind dialog's
// picker grid shows the same labels. Vanilla mirrors the table.
export const GAMEPAD_LABELS = {
  A: "Pad A",
  B: "Pad B",
  X: "Pad X",
  Y: "Pad Y",
  LB: "L1 / LB",
  RB: "R1 / RB",
  LT: "L2 / LT",
  RT: "R2 / RT",
  L3: "L3 (Left Stick)",
  R3: "R3 (Right Stick)",
  UP: "D-Pad Up",
  DOWN: "D-Pad Down",
  LEFT: "D-Pad Left",
  RIGHT: "D-Pad Right",
  MENU: "Start / Menu",
  VIEW: "Select / View",
};

// D248 (A4 piece 3): build Android's KeyChord.displayLabel() from a
// DOM KeyboardEvent during bind capture. Returns null for a
// modifier-only press (Android's isModifierOnly: the press carries no
// key of its own, so it is ignored, not bound). Modifier order is
// Android's (Ctrl, Alt, Shift, key); Meta is not an Android chord
// modifier and is ignored. Vanilla mirrors this helper.
export function chordLabelFromEvent(e) {
  const key = e.key;
  if (
    key === "Shift" ||
    key === "Control" ||
    key === "Alt" ||
    key === "Meta" ||
    key === "CapsLock" ||
    key === "NumLock" ||
    key === "ScrollLock"
  ) {
    return null;
  }
  let label;
  if (key === " ") label = "Space";
  else if (key === "Escape") label = "Esc";
  else if (key === "ArrowUp") label = "Up";
  else if (key === "ArrowDown") label = "Down";
  else if (key === "ArrowLeft") label = "Left";
  else if (key === "ArrowRight") label = "Right";
  else if (key === "PageUp") label = "PgUp";
  else if (key === "PageDown") label = "PgDn";
  else if (key === "Home") label = "Home";
  else if (key === "Tab") label = "Tab";
  else if (key === "Enter") label = "Enter";
  else if (key === "Delete") label = "Del";
  else if (key === "Backspace") label = "Bksp";
  else if (key.length === 1) label = key.toUpperCase();
  else label = key;
  const parts = [];
  if (e.ctrlKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");
  parts.push(label);
  return parts.join("+");
}

// Which GamepadPreset exactly matches these bindings + stick mode, if any
// (Android InputConfig.matchingGamepadPreset); null means a custom mapping.
export function matchingGamepadPreset(bindings, leftStickMode) {
  for (const [label, preset] of Object.entries(GAMEPAD_PRESETS)) {
    if (preset.mode !== leftStickMode) continue;
    const keys = new Set([...Object.keys(preset.bindings), ...Object.keys(bindings || {})]);
    let match = true;
    for (const k of keys) {
      if ((bindings?.[k] || null) !== (preset.bindings[k] || null)) { match = false; break; }
    }
    if (match) return label;
  }
  return null;
}
