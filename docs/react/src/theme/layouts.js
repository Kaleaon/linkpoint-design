// Re-export canonical shared layout definitions so React and docs/index.html
// stay in 1:1 token and registry parity without duplication.
export {
  LAYOUTS,
  PRIMARY_LAYOUT_KEYS,
  LAYOUT_ALIASES,
  Z_INDEX,
  ELEVATION,
  STARGATE_TELEMETRY,
  STARGATE_PERIMETER_ANGLES,
  getStargatePerimeterAngles,
  resolveLayout,
} from "../../../shared/layouts.js";
