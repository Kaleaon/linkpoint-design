window.LAYOUTS = window.LAYOUTS || {};
window.LAYOUTS["sweep"] = {
  name: "LCARS",
  nav: "SWEEP",
  font: '"Nunito Sans",sans-serif',
  dfont: '"Antonio",sans-serif',
  s: {
    rs: "999px",
    rl: "28px",
    rp: "22px",
    navr: "0 999px 999px 0",
    pad: "10px",
    tls: ".16em",
  },
  look: {
    card: "cap",
    head: "sweep",
    seg: "fill",
    chips: true,
    gap: "6px",
    measure: null,
    shadowPolicy: "none",
  },
  note: "LCARS-rule console: pure-black #000000 void, true elliptical outer elbow with concentric quarter-circle inner curve, flat opaque structural bars, 999px pill rounding on outer end caps only, condensed uppercase Antonio typography with real screen labels.",
};
window.LAYOUTS["lcars"] = window.LAYOUTS["sweep"];
