import { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { isStargateChrome } from "../theme/look.js";

const STARGATE_CHEVRON_COUNT = 7;
const GATE_RING_RADIUS = 44;
const GATE_RING_STROKE = 10;
const GATE_RING_CIRCUMFERENCE = 2 * Math.PI * GATE_RING_RADIUS;
const GATE_ACTIVE_ARC_LENGTH = Number(
  ((GATE_RING_CIRCUMFERENCE * 100) / 360).toFixed(2)
);
const GATE_ACTIVE_ARC_GAP = Number(
  (GATE_RING_CIRCUMFERENCE - GATE_ACTIVE_ARC_LENGTH).toFixed(2)
);

const GATE_CHEVRON_TICKS = Array.from(
  { length: STARGATE_CHEVRON_COUNT },
  (_, step) => {
    const rad = ((-90 + step * (360 / STARGATE_CHEVRON_COUNT)) * Math.PI) / 180;
    const innerR = GATE_RING_RADIUS - GATE_RING_STROKE * 0.7;
    const outerR = GATE_RING_RADIUS + GATE_RING_STROKE * 0.5;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    return {
      step,
      isPrimary: step === 0,
      x1: Number((60 + innerR * cosA).toFixed(2)),
      y1: Number((60 + innerR * sinA).toFixed(2)),
      x2: Number((60 + outerR * cosA).toFixed(2)),
      y2: Number((60 + outerR * sinA).toFixed(2)),
    };
  }
);

// The Linkpoint crystal from the login screen, reduced to a loading indicator:
// two pyramid halves close into the octahedron and the core lights as they meet.
// Under Stargate Command, renders a 7-chevron gate-ring indicator matching
// Android's SkinStargateChevronsCircularProgressIndicator.
//
// Colours come from the canonical root --ktheme-* CSS custom properties synced
// by ThemeProvider on document.documentElement, so it re-skins with every
// colour pack like the login logo.
// Keyframes live in index.css next to `spin`.
export default function CrystalLoader({ size = 88 }) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const isStargate = ctx
    ? isStargateChrome(ctx.layoutId, ctx.LK, ctx.V)
    : false;
  const reducedMotion = usePrefersReducedMotion();

  if (isStargate) {
    return (
      <div
        data-loader-variant="stargate-gate-ring"
        data-reduced-motion={reducedMotion ? "true" : "false"}
        style={{
          width: size,
          height: size,
          flex: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
        role="img"
        aria-label="Loading"
      >
        <svg
          viewBox="0 0 120 120"
          aria-hidden="true"
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            overflow: "visible",
          }}
        >
          <circle
            data-gate-ring-track="true"
            cx="60"
            cy="60"
            r={GATE_RING_RADIUS}
            fill="none"
            stroke="var(--ktheme-surf2, #1b2a2d)"
            strokeWidth={GATE_RING_STROKE}
          />
          {GATE_CHEVRON_TICKS.map((tick) => (
            <line
              key={tick.step}
              data-gate-chevron-tick={String(tick.step + 1)}
              data-primary-tick={tick.isPrimary ? "true" : undefined}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke="var(--ktheme-outv, #365047)"
              strokeWidth={tick.isPrimary ? 4.5 : 2.5}
              strokeLinecap="butt"
            />
          ))}
          <circle
            className="lpld-stargate-arc"
            data-gate-active-arc="true"
            cx="60"
            cy="60"
            r={GATE_RING_RADIUS}
            fill="none"
            stroke="var(--ktheme-pri, #6CFF9A)"
            strokeWidth={GATE_RING_STROKE}
            strokeLinecap="butt"
            strokeDasharray={`${GATE_ACTIVE_ARC_LENGTH} ${GATE_ACTIVE_ARC_GAP}`}
            style={{
              transformOrigin: "60px 60px",
              transform: reducedMotion ? "rotate(-90deg)" : undefined,
              animation: reducedMotion ? "none" : undefined,
            }}
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        flex: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      role="img"
      aria-label="Loading"
    >
      <svg
        viewBox="0 0 120 120"
        aria-hidden="true"
        style={{
          width: "100%",
          height: "100%",
          display: "block",
          overflow: "visible",
        }}
      >
        <defs>
          <linearGradient id="lpld-a" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--ktheme-pri, #6CFF9A)" />
            <stop offset="100%" stopColor="var(--ktheme-priC, #123B27)" />
          </linearGradient>
          <linearGradient id="lpld-b" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--ktheme-sec2, #8AD0B0)" />
            <stop offset="100%" stopColor="var(--ktheme-sec, #365047)" />
          </linearGradient>
          <radialGradient id="lpld-core" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor="var(--ktheme-ink, #ffffff)"
              stopOpacity=".95"
            />
            <stop
              offset="55%"
              stopColor="var(--ktheme-pri, #6CFF9A)"
              stopOpacity=".8"
            />
            <stop
              offset="100%"
              stopColor="var(--ktheme-pri, #6CFF9A)"
              stopOpacity="0"
            />
          </radialGradient>
        </defs>
        <circle
          className="lpld-ring"
          cx="60"
          cy="60"
          r="6"
          fill="none"
          stroke="var(--ktheme-pri, #6CFF9A)"
          strokeWidth="1"
        />
        <g className="lpld-bot">
          <polygon
            points="60,114 12,60 60,76"
            fill="url(#lpld-b)"
            stroke="var(--ktheme-outv, #365047)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <polygon
            points="60,114 60,76 108,60"
            fill="url(#lpld-a)"
            stroke="var(--ktheme-outv, #365047)"
            strokeWidth="1"
            strokeLinejoin="round"
            opacity=".72"
          />
        </g>
        <g className="lpld-top">
          <polygon
            points="60,6 12,60 60,76"
            fill="url(#lpld-a)"
            stroke="var(--ktheme-outv, #365047)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <polygon
            points="60,6 60,76 108,60"
            fill="url(#lpld-b)"
            stroke="var(--ktheme-outv, #365047)"
            strokeWidth="1"
            strokeLinejoin="round"
            opacity=".72"
          />
          <polyline
            points="12,60 60,44 108,60"
            fill="none"
            stroke="var(--ktheme-pri, #6CFF9A)"
            strokeOpacity=".45"
            strokeWidth="1"
          />
        </g>
        <circle
          className="lpld-core"
          cx="60"
          cy="60"
          r="15"
          fill="url(#lpld-core)"
        />
      </svg>
    </div>
  );
}
