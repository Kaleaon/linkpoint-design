import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { resolveLayout } from "../theme/layouts.js";
import { resolvePalette } from "../theme/palettes.js";
import { HEAD, LANDMARKS_DATA } from "../data/content.js";
import Icon from "./Icon.jsx";
import Heading from "./Heading.jsx";
import KInteractive from "./KInteractive.jsx";
import PivotHeader from "./PivotHeader.jsx";
import { retroBevelRaised } from "../theme/look.js";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Ported from the five header <sc-if> blocks (hasHeader/isSweepHead/
// isPivotHead/isRuleHead/isPressHead) plus the shared title/subtitle lookup.
export default function Header() {
  const { state } = useApp();
  const { headLook, condPack, scr, isConsole } = useTheme();

  const L = resolveLayout(state.layout);
  const P = resolvePalette(state.palette);
  const headMap = HEAD(
    L.name,
    P.name,
    {
      cleared: state.cacheCleared,
      limit: state.prefs.cacheLimit,
      loc: state.prefs.cacheLoc,
    },
    {
      lindenBalance: state.lindenBalance,
      exchangeRate: state.exchangeRate,
      lastSyncedAt: state.lastSyncedAt,
    }
  );
  const [rawTitle, rawSubtitle] = headMap[scr] || ["", ""];
  const title = rawTitle;
  const subtitle = condPack ? condPack.sub || null : rawSubtitle;

  if (headLook === "none" || headLook === "sweep") {
    // "sweep" head only renders outside the console frame (isSweepHead requires
    // !isConsole); when isConsole is true the console chrome draws its own title.
    if (headLook === "sweep" && !isConsole) {
      return (
        <>
          <SweepHead title={title} subtitle={subtitle} scr={scr} />
          <FavoritesBar headLook="sweep" />
        </>
      );
    }
    return null;
  }
  if (headLook === "pivot") {
    return (
      <>
        <PivotHeader subtitle={subtitle} />
        <FavoritesBar headLook="pivot" />
      </>
    );
  }
  if (headLook === "rule") {
    return (
      <>
        <RuleHead title={title} subtitle={subtitle} scr={scr} />
        <FavoritesBar headLook="rule" />
      </>
    );
  }
  if (headLook === "editorial") {
    return (
      <>
        <EditorialHead title={title} subtitle={subtitle} scr={scr} />
        <FavoritesBar headLook="editorial" />
      </>
    );
  }
  return (
    <>
      <StackHead title={title} subtitle={subtitle} scr={scr} />
      <FavoritesBar headLook="stack" />
    </>
  );
}

export function FavoritesBar({
  headLook = "stack",
  landmarks: landmarksProp,
  onTeleport,
}) {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const isRetroOs = state?.layout === "retro_os";
  const targetMin = state?.device === "desk" ? "24px" : "44px";

  const sourceLandmarks = Array.isArray(landmarksProp)
    ? landmarksProp
    : Array.isArray(state?.landmarks)
      ? state.landmarks
      : LANDMARKS_DATA;

  const pinnedLandmarks = sourceLandmarks.filter((lm) => lm && lm.pinned);
  if (pinnedLandmarks.length === 0) return null;

  const handleTeleport = (lm) => {
    const region = lm.region || lm.name;
    if (onTeleport) {
      onTeleport(region, lm.coords, lm);
    } else if (actions?.teleportToRegion) {
      actions.teleportToRegion(region, lm.coords);
    }
  };

  const containerPadding = isRetroOs
    ? "2px 8px 6px"
    : headLook === "pivot"
      ? "0 16px 10px 24px"
      : headLook === "editorial"
        ? "8px 18px"
        : headLook === "sweep"
          ? "0 12px 8px"
          : "0 16px 8px";

  const chipRadius = isRetroOs
    ? "0px"
    : headLook === "sweep"
      ? "999px"
      : headLook === "pivot" || headLook === "rule"
        ? "0px"
        : headLook === "editorial"
          ? "2px"
          : V.rs || "4px";

  return (
    <div
      role="region"
      aria-label="Pinned landmark favorites"
      data-testid="header-favorites-bar"
      style={{
        flex: "none",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        padding: containerPadding,
        overflowX: "auto",
        minWidth: 0,
      }}
    >
      {pinnedLandmarks.map((lm) => {
        const tooltip = lm.coords
          ? `${lm.name} (${lm.region || lm.name} ${lm.coords})`
          : lm.name;
        return (
          <KInteractive
            as="button"
            key={lm.id || lm.name}
            onClick={() => handleTeleport(lm)}
            label={`Teleport to ${lm.name}`}
            title={tooltip}
            className={isRetroOs ? "retro-bevel-btn" : ""}
            style={{
              flex: "0 0 auto",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              minWidth: targetMin,
              minHeight: targetMin,
              maxWidth: state?.device === "desk" ? "200px" : "180px",
              padding: state?.device === "desk" ? "0 10px" : "0 12px",
              borderRadius: chipRadius,
              background:
                headLook === "sweep"
                  ? V.surf2 || V.surf || "transparent"
                  : V.surf || "transparent",
              color: V.ink,
              border: isRetroOs ? undefined : "1px solid " + (V.outv || V.ink2),
              cursor: "pointer",
              overflow: "hidden",
              ...(isRetroOs ? retroBevelRaised() : null),
            }}
          >
            <Icon
              name="map-pin"
              size={13}
              aria-hidden="true"
              style={{ color: V.pri, flexShrink: 0 }}
            />
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.2",
                  family: t?.font || "sans-serif",
                }),
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                letterSpacing: ".04em",
              }}
            >
              {lm.name}
            </span>
          </KInteractive>
        );
      })}
    </div>
  );
}

function StackHead({ title, subtitle, scr }) {
  const { V, t } = useTheme();
  const { state, actions } = useApp();
  const isRetroOs = state.layout === "retro_os";
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const showLink = scr === "Chat";
  const headerIcons =
    scr === "Friends"
      ? [
          {
            icon: "user-plus",
            label: "ADD FRIEND",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
          {
            icon: "search",
            label: "SEARCH",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
        ]
      : scr === "Diagnostics"
        ? [
            {
              icon: "refresh-cw",
              label: "RE-RUN PROBE",
              pick: () => actions.notify("RE-RUN PROBE — 48ms"),
            },
          ]
        : null;

  if (isRetroOs) {
    return (
      <div
        style={{
          flex: "none",
          margin: "6px 8px 4px",
          background: V.surf,
          ...retroBevelRaised(),
        }}
      >
        <div
          data-testid="retro-os-titlebar"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            minHeight: "44px",
            padding: "4px 6px 4px 10px",
            background: V.pri,
            color: V.onpri,
          }}
        >
          <Heading
            level={1}
            style={{
              flex: 1,
              minWidth: 0,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-base, 15px)",
                lineHeight: "1.15",
                family: t.dfont,
              }),
              letterSpacing: V.tls,
              color: V.onpri,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </Heading>
          {showLink ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                height: "28px",
                padding: "0 8px",
                background: V.surf,
                ...retroBevelRaised(),
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "0px",
                  background: V.ok,
                }}
              />
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".1em",
                  color: V.ok,
                }}
              >
                LINK
              </span>
            </div>
          ) : null}
          {headerIcons
            ? headerIcons.map((hi) => (
                <KInteractive
                  as="button"
                  key={hi.icon}
                  onClick={hi.pick}
                  label={hi.label}
                  className="retro-bevel-btn"
                  style={{
                    width: targetMin,
                    height: targetMin,
                    minWidth: targetMin,
                    minHeight: targetMin,
                    borderRadius: "0px",
                    background: V.surf,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: V.ink,
                    cursor: "pointer",
                    ...retroBevelRaised(),
                  }}
                >
                  <Icon name={hi.icon} size={18} />
                </KInteractive>
              ))
            : null}
          <KInteractive
            as="button"
            onClick={openThemeStudio}
            label="Open Theme Studio"
            title="Theme Studio"
            className="retro-bevel-btn"
            style={{
              flex: "none",
              width: targetMin,
              height: targetMin,
              minWidth: targetMin,
              minHeight: targetMin,
              borderRadius: "0px",
              background: V.surf,
              color: V.ink,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "var(--ktheme-font-size-large, 18px)",
              cursor: "pointer",
              ...retroBevelRaised(),
            }}
          >
            <span aria-hidden="true">◈</span>
          </KInteractive>
        </div>
        {subtitle ? (
          <div
            style={{
              padding: "5px 10px",
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.35",
                family: t.font,
              }),
              color: V.ink2,
              background: V.surf2,
              borderTop: "1px solid " + V.outv,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      style={{
        flex: "none",
        display: "flex",
        alignItems: "center",
        gap: "8px",
        padding: "12px 16px 8px",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <Heading
          level={1}
          style={{
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-xlarge, 24px)",
              lineHeight: "1.05",
              family: t.dfont,
            }),
            letterSpacing: V.tls,
            color: V.pri,
          }}
        >
          {title}
        </Heading>
        <div
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.4",
              family: t.font,
            }),
            color: V.ink2,
            marginTop: "4px",
          }}
        >
          {subtitle}
        </div>
      </div>
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        {showLink ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              height: "32px",
              padding: "0 12px",
              border: "1px solid " + V.ok,
              borderRadius: V.rs,
              background: V.surf,
            }}
          >
            <span
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "3px",
                background: V.ok,
              }}
            />
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".2em",
                color: V.ok,
              }}
            >
              LINK
            </span>
          </div>
        ) : null}
        {headerIcons
          ? headerIcons.map((hi) => (
              <KInteractive
                as="button"
                key={hi.icon}
                onClick={hi.pick}
                label={hi.label}
                style={{
                  flex: "none",
                  minWidth: targetMin,
                  minHeight: targetMin,
                  width: targetMin,
                  height: targetMin,
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.surf,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: V.pri,
                  cursor: "pointer",
                }}
              >
                <Icon name={hi.icon} size={18} />
              </KInteractive>
            ))
          : null}
        <KInteractive
          as="button"
          onClick={openThemeStudio}
          label="Open Theme Studio"
          title="Theme Studio"
          style={{
            flex: "none",
            minWidth: targetMin,
            minHeight: targetMin,
            width: targetMin,
            height: targetMin,
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            background: V.pri,
            color: V.onpri || V.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "var(--ktheme-font-size-large, 18px)",
            cursor: "pointer",
          }}
        >
          <span aria-hidden="true">◈</span>
        </KInteractive>
      </div>
    </div>
  );
}

function SweepHead({ title, subtitle, scr }) {
  const { V, t } = useTheme();
  const { state, actions } = useApp();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const showLink = scr === "Chat";
  const headerIcons =
    scr === "Friends"
      ? [
          {
            icon: "user-plus",
            label: "ADD FRIEND",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
          {
            icon: "search",
            label: "SEARCH",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
        ]
      : scr === "Diagnostics"
        ? [
            {
              icon: "refresh-cw",
              label: "RE-RUN PROBE",
              pick: () => actions.notify("RE-RUN PROBE — 48ms"),
            },
          ]
        : null;

  return (
    <>
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "10px 12px 6px 4px",
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            height: "18px",
            padding: "0 10px",
            background: V.sec2,
            borderRadius: "999px 0 0 999px",
            flex: "none",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            color: V.bg,
            letterSpacing: ".12em",
            textTransform: "uppercase",
          }}
        >
          LINKPOINT
        </span>
        <span
          style={{ flex: 1, minWidth: 0, height: "6px", background: V.surf2 }}
        />
        <Heading
          level={1}
          style={{
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-large, 18px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".12em",
            color: V.pri,
            flex: "0 1 auto",
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textTransform: "uppercase",
          }}
        >
          {title}
        </Heading>
        {showLink ? (
          <span
            style={{
              display: "flex",
              alignItems: "center",
              flex: "none",
              height: "18px",
              padding: "0 8px",
              background: V.ok,
              color: V.onok || V.bg,
              borderRadius: "999px",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".12em",
              textTransform: "uppercase",
            }}
          >
            LINK
          </span>
        ) : null}
        <div
          style={{
            flex: "none",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          {headerIcons
            ? headerIcons.map((hi) => (
                <KInteractive
                  as="button"
                  key={hi.icon}
                  onClick={hi.pick}
                  label={hi.label}
                  style={{
                    flex: "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minWidth: targetMin,
                    minHeight: targetMin,
                    width: targetMin,
                    height: targetMin,
                    background: V.sec,
                    color: V.onsec || V.bg,
                    borderRadius: "999px",
                    cursor: "pointer",
                  }}
                >
                  <Icon name={hi.icon} size={16} />
                </KInteractive>
              ))
            : null}
          <KInteractive
            as="button"
            onClick={openThemeStudio}
            label="Open Theme Studio"
            title="Theme Studio"
            style={{
              flex: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minWidth: targetMin,
              minHeight: targetMin,
              width: targetMin,
              height: targetMin,
              background: V.pri,
              color: V.onpri || V.bg,
              borderRadius: "999px",
              fontSize: "var(--ktheme-font-size-large, 18px)",
              cursor: "pointer",
            }}
          >
            <span aria-hidden="true">◈</span>
          </KInteractive>
        </div>
        <span
          style={{
            width: "36px",
            height: "18px",
            background: V.pri,
            borderRadius: "0 999px 999px 0",
            flex: "none",
          }}
        />
      </div>
      <div
        style={{
          flex: "none",
          padding: "0 12px 8px",
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1.4",
            family: t.font,
          }),
          letterSpacing: ".06em",
          color: V.ink2,
        }}
      >
        {subtitle}
      </div>
    </>
  );
}

function RuleHead({ title, subtitle, scr }) {
  const { V, t } = useTheme();
  const { state, actions } = useApp();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const showLink = scr === "Chat";
  const headerIcons =
    scr === "Friends"
      ? [
          {
            icon: "user-plus",
            label: "ADD FRIEND",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
          {
            icon: "search",
            label: "SEARCH",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
        ]
      : scr === "Diagnostics"
        ? [
            {
              icon: "refresh-cw",
              label: "RE-RUN PROBE",
              pick: () => actions.notify("RE-RUN PROBE — 48ms"),
            },
          ]
        : null;

  return (
    <div style={{ flex: "none", padding: "16px 16px 4px" }}>
      <div style={{ height: "1px", background: V.pri }} />
      <div style={{ height: "3px", borderBottom: "1px solid " + V.pri }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "8px 0 8px",
        }}
      >
        <Heading
          level={1}
          style={{
            flex: 1,
            minWidth: 0,
            textAlign: "left",
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-base, 15px)",
              lineHeight: "1.1",
              family: t.dfont,
            }),
            letterSpacing: V.tls,
            color: V.pri,
          }}
        >
          {title}
        </Heading>
        <div
          style={{
            flex: "none",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          {showLink && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                height: "26px",
                padding: "0 8px",
                border: "1px solid " + V.ok,
                borderRadius: "0px",
                background: V.surf,
              }}
            >
              <span style={{ width: "5px", height: "5px", background: V.ok }} />
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".15em",
                  color: V.ok,
                }}
              >
                LINK
              </span>
            </div>
          )}
          {headerIcons &&
            headerIcons.map((hi) => (
              <KInteractive
                as="button"
                key={hi.icon}
                onClick={hi.pick}
                label={hi.label}
                style={{
                  flex: "none",
                  minWidth: targetMin,
                  minHeight: targetMin,
                  width: targetMin,
                  height: targetMin,
                  border: "1px solid " + V.outv,
                  borderRadius: "0px",
                  background: V.surf,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: V.pri,
                  cursor: "pointer",
                }}
              >
                <Icon name={hi.icon} size={16} />
              </KInteractive>
            ))}
          <KInteractive
            as="button"
            onClick={openThemeStudio}
            label="Open Theme Studio"
            title="Theme Studio"
            style={{
              flex: "none",
              minWidth: targetMin,
              minHeight: targetMin,
              width: targetMin,
              height: targetMin,
              border: "1px solid " + V.outv,
              borderRadius: "0px",
              background: V.pri,
              color: V.onpri || V.bg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "var(--ktheme-font-size-large, 18px)",
              cursor: "pointer",
            }}
          >
            <span aria-hidden="true">◈</span>
          </KInteractive>
        </div>
      </div>
      <div
        style={{
          textAlign: "center",
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1.4",
            family: t.font,
          }),
          letterSpacing: ".16em",
          color: V.ink2,
        }}
      >
        {subtitle}
      </div>
      <div style={{ height: "1px", background: V.outv, marginTop: "12px" }} />
    </div>
  );
}

function EditorialHead({ title, subtitle, scr }) {
  const { V, t } = useTheme();
  const { state, actions } = useApp();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const showLink = scr === "Chat";
  const headerIcons =
    scr === "Friends"
      ? [
          {
            icon: "user-plus",
            label: "ADD FRIEND",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
          {
            icon: "search",
            label: "SEARCH",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
        ]
      : scr === "Diagnostics"
        ? [
            {
              icon: "refresh-cw",
              label: "RE-RUN PROBE",
              pick: () => actions.notify("RE-RUN PROBE — 48ms"),
            },
          ]
        : null;

  return (
    <div
      style={{
        flex: "none",
        padding: "18px 18px 10px",
        borderBottom: "2px solid " + V.ink,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <Heading
          level={1}
          style={{
            flex: 1,
            minWidth: 0,
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-h1, 28px)",
              lineHeight: "1.12",
              family: t.font,
            }),
            letterSpacing: "-.01em",
            color: V.ink,
            textTransform: "capitalize",
          }}
        >
          {title}
        </Heading>
        <div
          style={{
            flex: "none",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          {showLink && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                height: "24px",
                padding: "0 8px",
                border: "1px solid " + V.ok,
                borderRadius: "2px",
              }}
            >
              <span
                style={{
                  width: "5px",
                  height: "5px",
                  borderRadius: "2px",
                  background: V.ok,
                }}
              />
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".1em",
                  color: V.ok,
                }}
              >
                LINK
              </span>
            </div>
          )}
          {headerIcons &&
            headerIcons.map((hi) => (
              <KInteractive
                as="button"
                key={hi.icon}
                onClick={hi.pick}
                label={hi.label}
                style={{
                  flex: "none",
                  minWidth: targetMin,
                  minHeight: targetMin,
                  width: targetMin,
                  height: targetMin,
                  border: "1px solid " + V.outv,
                  borderRadius: "2px",
                  background: V.surf,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: V.pri,
                  cursor: "pointer",
                }}
              >
                <Icon name={hi.icon} size={16} />
              </KInteractive>
            ))}
          <KInteractive
            as="button"
            onClick={openThemeStudio}
            label="Open Theme Studio"
            title="Theme Studio"
            style={{
              flex: "none",
              minWidth: targetMin,
              minHeight: targetMin,
              width: targetMin,
              height: targetMin,
              border: "1px solid " + V.outv,
              borderRadius: "2px",
              background: V.pri,
              color: V.onpri || V.bg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "var(--ktheme-font-size-large, 18px)",
              cursor: "pointer",
            }}
          >
            <span aria-hidden="true">◈</span>
          </KInteractive>
        </div>
      </div>
      <div
        style={{
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-small, 12px)",
            lineHeight: "1.5",
            family: t.font,
          }),
          color: V.ink2,
          marginTop: "6px",
          maxWidth: "46ch",
        }}
      >
        {subtitle}
      </div>
    </div>
  );
}
