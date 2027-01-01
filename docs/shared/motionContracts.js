// Shared ESM mirror of docs/motion-contracts.v1.json so both Node scripts
// and Vite/React runtime code consume the exact same motion contract without
// requiring JSON import attributes. Exact JSON-to-ESM parity with
// docs/motion-contracts.v1.json is enforced by tools/contracts-validator.mjs.

export const MOTION_CONTRACTS = {
  $schema:
    "https://kaleaon.github.io/linkpoint-design/motion-contracts-schema.v1.json",
  schemaVersion: 1,
  id: "linkpoint-motion-contracts-v1",
  description:
    "Canonical cross-platform motion timings, cubic-bezier curves, spring physics parameters, and WCAG 2.2 C39/SCR40 reduced-motion transition rules shared by Web, Android, and Apple Linkpoint clients.",
  systemReserved: {
    screenTransitions: "PLATFORM_RESERVED",
  },
  springBounds: {
    dampingRatio: {
      min: 0.5,
      max: 1.0,
    },
    stiffness: {
      min: 50.0,
      max: 10000.0,
    },
    swiftUiResponseSec: {
      min: 0.0,
      max: 0.6,
    },
    swiftUiDampingFraction: {
      min: 0.5,
      max: 1.0,
    },
  },
  profiles: {
    STANDARD: {
      settleMs: 280,
      pressMs: 120,
      reflowMs: 200,
      toggleSlideMs: 180,
      overlayMs: 200,
      pressRangeMs: [80, 150],
      curves: {
        settle: [0.1, 0.9, 0.2, 1.0],
        press: [0.4, 0.0, 0.2, 1.0],
        reflow: [0.4, 0.0, 0.2, 1.0],
        toggleSlide: [0.4, 0.0, 0.2, 1.0],
        overlay: [0.4, 0.0, 0.2, 1.0],
      },
      spring: {
        enabled: false,
        dampingRatio: 1.0,
        stiffness: 400.0,
        swiftUiResponseSec: 0.28,
        swiftUiDampingFraction: 1.0,
      },
    },
    EXPRESSIVE: {
      settleMs: 340,
      pressMs: 100,
      reflowMs: 240,
      toggleSlideMs: 220,
      overlayMs: 240,
      pressRangeMs: [80, 150],
      curves: {
        settle: [0.1, 0.9, 0.2, 1.0],
        press: [0.4, 0.0, 0.2, 1.0],
        reflow: [0.4, 0.0, 0.2, 1.0],
        toggleSlide: [0.4, 0.0, 0.2, 1.0],
        overlay: [0.4, 0.0, 0.2, 1.0],
      },
      spring: {
        enabled: true,
        dampingRatio: 0.75,
        stiffness: 400.0,
        swiftUiResponseSec: 0.32,
        swiftUiDampingFraction: 0.75,
      },
    },
    REDUCED: {
      settleMs: 0,
      pressMs: 0,
      reflowMs: 0,
      toggleSlideMs: 0,
      overlayMs: 0,
      pressRangeMs: [0, 0],
      curves: {
        settle: [0.0, 0.0, 1.0, 1.0],
        press: [0.0, 0.0, 1.0, 1.0],
        reflow: [0.0, 0.0, 1.0, 1.0],
        toggleSlide: [0.0, 0.0, 1.0, 1.0],
        overlay: [0.0, 0.0, 1.0, 1.0],
      },
      spring: {
        enabled: false,
        dampingRatio: 1.0,
        stiffness: 1500.0,
        swiftUiResponseSec: 0.0,
        swiftUiDampingFraction: 1.0,
      },
    },
  },
  reducedMotionPolicy: {
    imperative: {
      mode: "INSTANT",
      durationMs: 0,
    },
    spatial: {
      mode: "INSTANT",
      durationMs: 0,
    },
    infinite: {
      mode: "DISABLED",
      durationMs: 0,
    },
    overlay: {
      mode: "CROSSFADE",
      durationMs: 150,
      curve: [0.4, 0.0, 0.2, 1.0],
    },
  },
};

export const MOTION_PROFILE_IDS = Object.freeze([
  "REDUCED",
  "STANDARD",
  "EXPRESSIVE",
]);

/**
 * Formats a four-number cubic-bezier tuple as a CSS `cubic-bezier(...)` string.
 */
export function formatCubicBezier(tuple) {
  if (!Array.isArray(tuple) || tuple.length !== 4) {
    throw new Error(`Invalid cubic-bezier tuple: ${JSON.stringify(tuple)}`);
  }
  return `cubic-bezier(${tuple.join(", ")})`;
}

function resolveProfileKey(profile, reducedMotion) {
  if (reducedMotion || profile === "REDUCED") {
    return "REDUCED";
  }
  if (profile === "EXPRESSIVE") {
    return "EXPRESSIVE";
  }
  return "STANDARD";
}

/**
 * Resolves canonical motion tokens for the given profile name and reduced-motion state.
 */
export function resolveMotionProfileTokens(
  profile = "STANDARD",
  { reducedMotion = false } = {}
) {
  const key = resolveProfileKey(profile, reducedMotion);
  return MOTION_CONTRACTS.profiles[key];
}

/**
 * Builds the theme motion token object consumed by React components and CSS variables.
 */
export function createThemeMotionTokens(
  profile = "STANDARD",
  { reducedMotion = false } = {}
) {
  const activeProfile = resolveProfileKey(profile, reducedMotion);
  const active = MOTION_CONTRACTS.profiles[activeProfile];
  const reduced = MOTION_CONTRACTS.profiles.REDUCED;
  const overlayFallback = MOTION_CONTRACTS.reducedMotionPolicy.overlay;
  return {
    profile: activeProfile,
    duration: `${active.settleMs}ms`,
    durationFast: `${active.pressMs}ms`,
    durationReflow: `${active.reflowMs}ms`,
    durationToggleSlide: `${active.toggleSlideMs}ms`,
    durationOverlay: `${
      reducedMotion ? overlayFallback.durationMs : active.overlayMs
    }ms`,
    durationReduced: `${reduced.settleMs}ms`,
    easing: formatCubicBezier(active.curves.settle),
    easingPress: formatCubicBezier(active.curves.press),
    easingReflow: formatCubicBezier(active.curves.reflow),
    easingToggleSlide: formatCubicBezier(active.curves.toggleSlide),
    easingOverlay: formatCubicBezier(
      reducedMotion ? overlayFallback.curve : active.curves.overlay
    ),
    easingReduced: formatCubicBezier(reduced.curves.settle),
    spring: { ...active.spring },
    reducedMotionPolicy: MOTION_CONTRACTS.reducedMotionPolicy,
  };
}
