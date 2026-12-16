import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { RADAR_AVATARS, RADAR_OBJECTS, COMPASS } from "../data/content.js";
import Icon from "../components/Icon.jsx";
import ElevationBadge from "../components/ElevationBadge.jsx";
import KInteractive from "../components/KInteractive.jsx";
import RadarScope from "../components/RadarScope.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

const bandTone = (V, dm) =>
  dm <= 10 ? V.pri : dm <= 20 ? V.ok : dm <= 100 ? V.info : V.ink2;

// Ported from the `isRadar` <sc-if> block: mode switch, scope (rings + blips),
// and the sorted list with tap-to-open actions / long-press moderator menu.
export default function Radar() {
  const { state, actions } = useApp();
  const { V, t, bleed, pad = "var(--ktheme-pad, 12px)", LK = {} } = useTheme();

  const objMode = state.rMode === "OBJ";
  const rSrc = (objMode ? RADAR_OBJECTS : RADAR_AVATARS)
    .slice()
    .sort((a, b) => a.distance - b.distance);

  return (
    <>
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: bleed
            ? `calc(${pad} * 0.5) ${pad} calc(${pad} * 0.65)`
            : `calc(${pad} * 0.25) calc(${pad} * 1.35) calc(${pad} * 0.65)`,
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

      <ScreenContainer
        style={{
          background: bleed ? V.bg : "transparent",
          padding: bleed ? "0" : undefined,
        }}
      >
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
          const acts = objMode
            ? ["INSPECT", "TOUCH", "DERENDER", "TRACK"]
            : ["PROFILE", "IM", "TRACK", "TELEPORT TO", "OFFER TELEPORT"];
          const mods = objMode
            ? ["RETURN", "MUTE OWNER", "BLOCK", "REPORT"]
            : ["MUTE", "DERENDER", "FREEZE", "EJECT", "BAN", "REPORT"];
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
                  actions.setChip(name);
                  actions.setScreen("Profile");
                  break;
                case "IM":
                  actions.startIm(name);
                  break;
                case "TRACK":
                  actions.notify("Tracking avatar: " + name);
                  break;
                case "TELEPORT TO":
                  actions.teleportToAvatar(name);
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
            <SurfacePanel
              key={r.id || name}
              pad={0}
              accent={open || menu ? tone : undefined}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                padding: open || menu ? "0 0 8px" : "0",
              }}
            >
              <KInteractive
                onClick={() => actions.radarTap(name)}
                onMouseDown={() => actions.radarHold(name)}
                onMouseUp={actions.radarRelease}
                onMouseLeave={actions.radarRelease}
                label={name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    flex: "none",
                  }}
                >
                  <ElevationBadge zDelta={zDelta} />
                  <div
                    style={{
                      padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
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
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    padding: "0 " + pad,
                  }}
                >
                  {acts.map((label, i) => (
                    <ActionButton
                      key={i}
                      onClick={() => handleAction(label)}
                      label={label}
                    >
                      {label}
                    </ActionButton>
                  ))}
                </div>
              ) : null}
              {menu ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      padding: "0 " + pad,
                    }}
                  >
                    {mods.map((label, i) => (
                      <ActionButton
                        key={i}
                        danger
                        onClick={() => handleModeration(label)}
                        label={label}
                      >
                        {label}
                      </ActionButton>
                    ))}
                  </div>
                </div>
              ) : null}
            </SurfacePanel>
          );
        })}
      </ScreenContainer>
    </>
  );
}
