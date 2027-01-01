import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { RADAR_AVATARS, RADAR_OBJECTS } from "../data/content.js";
import ElevationBadge from "./ElevationBadge.jsx";
import KInteractive from "./KInteractive.jsx";
import {
  isStargateChrome,
  panelLook,
  STARGATE_CHAMFER_CLIPS,
} from "../theme/look.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { createTypographyStyle } from "../theme/computeTheme.js";

const STARGATE_PERIMETER_ANGLES = Array.from(
  { length: 7 },
  (_, idx) => -90 + (idx * 360) / 7
);

const RINGS = [
  [10, "WHISPER 10m"],
  [20, "CHAT 20m"],
  [100, "SHOUT 100m"],
];
// sqrt scale: the close-range rings stay legible while 100m still fits the scope
const rPix = (dm) => Math.min(84, 78 * Math.sqrt(Math.min(dm, 160) / 100));
const bandTone = (V, dm) =>
  dm <= 10 ? V.pri : dm <= 20 ? V.ok : dm <= 100 ? V.info : V.ink2;
const bandName = (dm) =>
  dm <= 10
    ? "WHISPER"
    : dm <= 20
      ? "CHAT"
      : dm <= 100
        ? "SHOUT"
        : "OUT OF RANGE";

// D221 (W12 piece 1): the radar scope, extracted verbatim from Radar.jsx so
// the Radar screen and the persistent radar/map pane share one scope — the
// rings, blips and range note cannot drift between their two homes.
export default function RadarScope() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK, bleed, layoutId, isStargate } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  const resolvedLayoutId = layoutId || state.layout;
  const stargateActive =
    Boolean(isStargate) || isStargateChrome(resolvedLayoutId, LK, V);

  const objMode = state.rMode === "OBJ";
  const rSrc = (objMode ? RADAR_OBJECTS : RADAR_AVATARS)
    .slice()
    .sort((a, b) => a.distance - b.distance);

  const rScope = {
    ...panelLook(V, LK, 0, undefined, resolvedLayoutId),
    flex: "none",
    margin: bleed ? "0 0 4px" : "0 16px 10px",
    position: "relative",
    height: "172px",
    overflow: "hidden",
  };

  return (
    <div
      style={rScope}
      data-stargate-radar={stargateActive ? "true" : undefined}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(" +
            V.outv +
            " 1px,transparent 1px),linear-gradient(90deg," +
            V.outv +
            " 1px,transparent 1px)",
          backgroundSize: "24px 24px",
          opacity: 0.35,
        }}
      />
      {RINGS.map(([dm], i) => {
        const r = rPix(dm);
        return (
          <div
            key={dm}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              width: r * 2 + "px",
              height: r * 2 + "px",
              margin: -r + "px 0 0 " + -r + "px",
              border: "1px solid " + (i === 2 ? V.outv : V.pri),
              borderRadius: "50%",
              opacity: i === 2 ? 0.9 : i === 1 ? 0.45 : 0.32,
            }}
          />
        );
      })}
      {stargateActive ? (
        <>
          <div
            aria-hidden="true"
            data-testid="radar-stargate-reticle"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
            }}
          >
            <div
              data-reticle-axis="horizontal"
              style={{
                position: "absolute",
                left: "12px",
                right: "12px",
                top: "50%",
                height: "1px",
                background: V.pri,
                opacity: 0.32,
              }}
            />
            <div
              data-reticle-axis="vertical"
              style={{
                position: "absolute",
                top: "10px",
                bottom: "10px",
                left: "50%",
                width: "1px",
                background: V.pri,
                opacity: 0.32,
              }}
            />
          </div>
          <div
            aria-hidden="true"
            data-testid="radar-stargate-chevrons"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
            }}
          >
            {STARGATE_PERIMETER_ANGLES.map((angleDeg, idx) => {
              const rad = (angleDeg * Math.PI) / 180;
              const ringRadius = rPix(100);
              const cx = ringRadius * Math.cos(rad);
              const cy = ringRadius * Math.sin(rad);
              return (
                <span
                  key={idx}
                  data-radar-chevron={String(idx + 1)}
                  style={{
                    position: "absolute",
                    left: "calc(50% + " + cx.toFixed(1) + "px)",
                    top: "calc(50% + " + cy.toFixed(1) + "px)",
                    width: "8px",
                    height: "6px",
                    transform: `translate(-50%, -50%) rotate(${Math.round(
                      angleDeg + 90
                    )}deg)`,
                    background: idx === 0 ? V.pri : V.sec || V.pri,
                    border: "1px solid " + V.pri,
                    borderRadius: "0px",
                    clipPath: STARGATE_CHAMFER_CLIPS.chevron,
                    opacity: idx === 0 ? 0.95 : 0.72,
                    transition: reducedMotion ? "none" : "opacity 180ms ease",
                  }}
                />
              );
            })}
          </div>
        </>
      ) : null}
      <div
        style={{
          position: "absolute",
          right: "10px",
          top: "9px",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: "6px",
        }}
      >
        {RINGS.map(([, label], i) => (
          <div
            key={label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "5px",
              ...createTypographyStyle({
                weight: "500",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".1em",
              color: V.ink2,
              whiteSpace: "nowrap",
            }}
          >
            <span
              data-radar-legend-indicator={
                stargateActive ? "stargate" : "standard"
              }
              style={{
                width: "7px",
                height: "7px",
                flex: "none",
                borderRadius: stargateActive ? "0px" : "50%",
                ...(stargateActive
                  ? { clipPath: STARGATE_CHAMFER_CLIPS.chevron }
                  : null),
                border: "1px solid " + (i === 2 ? V.outv : V.pri),
                opacity: i === 2 ? 0.9 : i === 1 ? 0.7 : 0.5,
              }}
            />
            {label}
          </div>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: "10px",
          height: "10px",
          margin: "-5px 0 0 -5px",
          borderRadius: "5px",
          background: V.pri,
          animation: reducedMotion ? "none" : "ping 2.6s ease-out infinite",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: "9px",
          height: "9px",
          margin: "-4.5px 0 0 -4.5px",
          borderRadius: "5px",
          background: V.pri,
        }}
      />
      {rSrc.map((r) => {
        const name = r.name,
          dm = r.distance,
          brg = r.bearing,
          zDelta = r.zDelta,
          selBlip = state.rOpen === name || state.rMenu === name;
        const dist = rPix(dm),
          a = (brg * Math.PI) / 180;
        const x = dist * Math.sin(a),
          y = -dist * Math.cos(a),
          sz = selBlip ? 13 : 9;
        return (
          <KInteractive
            key={r.id || name}
            onClick={() => actions.radarBlipPick(name)}
            label={`Radar blip ${name}`}
            style={{
              position: "absolute",
              left: "calc(50% + " + x.toFixed(1) + "px)",
              top: "calc(50% + " + y.toFixed(1) + "px)",
            }}
          >
            <div
              onClick={() => actions.radarBlipPick(name)}
              style={{
                position: "relative",
                width: sz + "px",
                height: sz + "px",
                margin: -sz / 2 + "px 0 0 " + -sz / 2 + "px",
                borderRadius: objMode ? "2px" : "50%",
                background: bandTone(V, dm),
                cursor: "pointer",
                border: "1px solid " + V.bg,
                boxShadow: selBlip ? "0 0 0 3px " + V.outv : "none",
              }}
            />
            {(selBlip || (zDelta !== undefined && zDelta !== 0)) && (
              <div
                style={{
                  position: "absolute",
                  bottom: "100%",
                  left: "50%",
                  transform: "translateX(-50%)",
                  marginBottom: "3px",
                  pointerEvents: "none",
                  zIndex: 10,
                }}
              >
                <ElevationBadge zDelta={zDelta} compact />
              </div>
            )}
          </KInteractive>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: "10px",
          bottom: "8px",
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1",
            family: t.font,
          }),
          letterSpacing: ".06em",
          color: V.ink2,
        }}
      >
        {objMode
          ? "objects by distance"
          : "nearest " +
            (rSrc[0]?.distance ?? 0) +
            "m · " +
            bandName(rSrc[0]?.distance ?? 0).toLowerCase()}
      </div>
    </div>
  );
}
