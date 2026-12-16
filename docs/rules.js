window.LAYOUTS = window.LAYOUTS || {};
window.LAYOUTS["art_deco"] = {
  name: "Art Deco",
  nav: "RAIL",
  font: '"Jost",system-ui,sans-serif',
  dfont: '"Jost",sans-serif',
  s: {
    rs: "0px",
    rl: "0px",
    rp: "0px",
    navr: "0px",
    pad: "11px",
    tls: ".35em",
  },
  look: {
    card: "rule",
    head: "rule",
    seg: "text",
    chips: false,
    gap: "0px",
    measure: null,
    shadowPolicy: "elevated",
  },
  note: "Deco discipline: hairline rules instead of fills, sharp corners, 0.35em tracking, compact scale, rail nav.",
};
// D186: "rules" is the legacy alias (LAYOUT_ALIASES maps rules -> art_deco,
// as in React layouts.js) — the canonical pack is art_deco, named "Art Deco"
// like layout-variations.json, DESIGN_LANGUAGE §4 and the React port. It was
// previously registered the other way round (art_deco aliased to an object
// carrying the pack's old pre-rename name), so the live mockup used the old
// name in the nav-layout select, the Settings subtitle and the Layout-pack
// card value.
window.LAYOUTS["rules"] = window.LAYOUTS["art_deco"];
