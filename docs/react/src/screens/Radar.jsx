import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { RADAR_AVATARS, RADAR_OBJECTS, COMPASS } from "../data/content.js";
import Icon from "../components/Icon.jsx";
import ElevationBadge from "../components/ElevationBadge.jsx";
import KInteractive from "../components/KInteractive.jsx";
import { panelLook } from "../theme/look.js";
import RadarScope from "../components/RadarScope.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

const bandTone = (V, dm) =>
  dm <= 10 ? V.pri : dm <= 20 ? V.ok : dm <= 100 ? V.info : V.ink2;

// Ported from the `isRadar` <sc-if> block: mode switch, scope (rings + blips),
// and the sorted list with tap-to-open actions / long-press moderator menu.
export default function Radar() {
  const { state, actions } = useApp();
  const { V, t, LK, bleed, pad } = useTheme();

  const objMode = state.rMode === "OBJ";
  const rSrc = (objMode ? RADAR_OBJECTS : RADAR_AVATARS)
    .slice()
    .sort((a, b) => a.distance - b.distance);

  const actChip = (tone) => ({
    display: "flex",
    alignItems: "center",
    minHeight: "44px",
    padding: "0 13px",
    cursor: "pointer",
    ...createTypographyStyle({
      weight: "600",
      size: "var(--ktheme-font-size-micro, 10px)",
      lineHeight: "1",
      family: t.dfont,
    }),
    letterSpacing: ".12em",
    borderRadius: V.rs,
    background: tone ? "transparent" : V.surf2,
    color: tone || V.ink,
    border: tone ? "1px solid " + tone : "1px solid " + V.outv,
    whiteSpace: "nowrap",
  });

  const rListWrap = {
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: bleed ? "4px" : "8px",
    padding: bleed ? "0" : "0 16px 16px",
    background: bleed ? V.bg : "transparent",
  };

  return (
    <>
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: bleed ? "6px 12px 8px" : "2px 16px 8px",
        }}
      >
        <span
          style={{
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".14em",
            color: V.pri,
          }}
        >
          {objMode
            ? "[TAC-02-8921] NEARBY OBJECT RADAR"
            : "[TAC-01-4472] SENSOR RANGE · CENSUS"}
        </span>
        <span
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            color: V.ink2,
            letterSpacing: ".06em",
          }}
        >
          {rSrc.length +
            (objMode ? " objects" : " avatars") +
            " · " +
            rSrc.filter((x) => x.distance <= 20).length +
            " in chat range"}
        </span>
      </div>

      <RadarScope />

      <div style={rListWrap}>
        {rSrc.map((r) => {
          const name = r.name,
            dm = r.distance,
            brg = r.bearing,
            zDelta = r.zDelta,
            meta = r.meta,
            icon = r.icon;
          const tone = bandTone(V, dm),
            open = state.rOpen === name,
            menu = state.rMenu === name;
          const acts = (
            objMode
              ? ["INSPECT", "TOUCH", "DERENDER", "TRACK"]
              : ["PROFILE", "IM", "TRACK", "TELEPORT TO", "OFFER TELEPORT"]
          ).map((label) => ({ label, style: actChip(null) }));
          const mods = (
            objMode
              ? ["RETURN", "MUTE OWNER", "BLOCK", "REPORT"]
              : ["MUTE", "DERENDER", "FREEZE", "EJECT", "BAN", "REPORT"]
          ).map((label) => ({ label, style: actChip(V.err) }));
          const wrap = {
            ...panelLook(V, LK, 0, open || menu ? tone : undefined),
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            padding: open || menu ? "0 0 8px" : "0",
          };
          const handleAction = (label) => {
            if (objMode) {
              switch (label) {
                case "INSPECT":
                  actions.notify("Inspecting object: " + name);
                  break;
                case "TOUCH":
                  actions.notify("Touched " + name);
                  break;
                case "DERENDER":
                  actions.notify("Derendered object: " + name);
                  break;
                case "TRACK":
                  actions.notify("Tracking object: " + name);
                  break;
                default:
                  actions.notify(label + " — " + name);
                  break;
              }
            } else {
              switch (label) {
                case "PROFILE":
                  actions.openSearch("Radar", "SEARCH");
                  break;
                case "IM":
                  actions.startIm(name);
                  break;
                case "TRACK":
                  actions.notify("Tracking avatar: " + name);
                  break;
                case "TELEPORT TO":
                  actions.teleportToRegion(name);
                  break;
                default:
                  actions.notify(label + " — " + name);
                  break;
              }
            }
          };

          const handleModeration = (label) => {
            if (objMode) {
              switch (label) {
                case "RETURN":
                  actions.notify("Returned object: " + name);
                  break;
                case "MUTE OWNER":
                  actions.notify("Muted owner of " + name);
                  break;
                case "BLOCK":
                  actions.notify("Blocked object: " + name);
                  break;
                case "REPORT":
                  actions.notify("Reported object: " + name);
                  break;
                default:
                  actions.notify(label + " — " + name);
                  break;
              }
            } else {
              switch (label) {
                case "MUTE":
                  actions.notify("Muted avatar: " + name);
                  break;
                case "DERENDER":
                  actions.notify("Derendered avatar: " + name);
                  break;
                case "FREEZE":
                  actions.notify("Froze avatar: " + name);
                  break;
                case "EJECT":
                  actions.notify("Ejected avatar: " + name);
                  break;
                case "BAN":
                  actions.notify("Banned avatar: " + name);
                  break;
                case "REPORT":
                  actions.notify("Reported avatar: " + name);
                  break;
                default:
                  actions.notify(label + " — " + name);
                  break;
              }
            }
          };

          return (
            <div key={r.id || name} style={wrap}>
              <KInteractive
                onClick={() => actions.radarTap(name)}
                onMouseDown={() => actions.radarHold(name)}
                onMouseUp={actions.radarRelease}
                onMouseLeave={actions.radarRelease}
                label={name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: pad,
                  cursor: "pointer",
                }}
              >
                <Icon name={icon} size={22} style={{ color: V.pri }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-medium, 14px)",
                        lineHeight: "1.2",
                        family: t.font,
                      }),
                      color: V.ink,
                    }}
                  >
                    {name}
                  </div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1.3",
                        family: t.font,
                      }),
                      color: V.ink2,
                      marginTop: "3px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {COMPASS[Math.round(brg / 22.5) % 16] + " · " + meta}
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    flex: "none",
                  }}
                >
                  <ElevationBadge zDelta={zDelta} />
                  <div
                    style={{
                      padding: "4px 8px",
                      border: "1px solid " + tone,
                      borderRadius: V.rs,
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: tone,
                    }}
                  >
                    {dm}m
                  </div>
                </div>
              </KInteractive>
              {open ? (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "6px",
                    padding: "0 " + pad,
                  }}
                >
                  {acts.map((a, i) => (
                    <KInteractive
                      key={i}
                      onClick={() => handleAction(a.label)}
                      label={a.label}
                      style={a.style}
                    >
                      {a.label}
                    </KInteractive>
                  ))}
                </div>
              ) : null}
              {menu ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <div
                    style={{
                      padding: "0 " + pad,
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                      letterSpacing: ".18em",
                      color: V.err,
                    }}
                  >
                    {(objMode ? "OBJECT" : "MODERATOR") + " — LONG PRESS"}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "6px",
                      padding: "0 " + pad,
                    }}
                  >
                    {mods.map((a, i) => (
                      <KInteractive
                        key={i}
                        onClick={() => handleModeration(a.label)}
                        label={a.label}
                        style={a.style}
                      >
                        {a.label}
                      </KInteractive>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}
