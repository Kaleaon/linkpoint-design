import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { PIVOT_SECTIONS } from "./PivotHeader.jsx";
import Heading from "./Heading.jsx";
import KInteractive from "./KInteractive.jsx";
import { NavList, NavListItem } from "./NavList.jsx";
import Icon from "./Icon.jsx";

// Dedicated PSP XMB dot-axis header (PSP_XMB).
// Replaces Metro PivotHeader for `psp_xmb` so it uses the active layout font
// (t.font) instead of hardcoded Segoe UI and displays rounded frosted axis pills.
export default function XmbHeader({ subtitle = "", subScreenBack = null }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t } = useTheme();
  const { openThemeStudio } = useShell();
  const reducedMotion = usePrefersReducedMotion();
  const targetMin = state?.device === "desk" ? "24px" : "44px";

  const secs = PIVOT_SECTIONS.slice(0, 5);
  const activeIndex = secs.findIndex((sec) => sec.screen === state.screen);

  return (
    <div
      data-testid="psp-xmb-header"
      data-header-profile="PSP_XMB"
      data-chrome-profile="PSP_XMB"
      style={{
        flex: "none",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        padding: "12px 16px 10px",
        backgroundColor: V.surfaceContainerLow || V.surf,
        backgroundImage:
          "linear-gradient(135deg, rgba(255,255,255,.16) 0%, rgba(255,255,255,.03) 50%, rgba(255,255,255,.10) 100%)",
        borderBottom: "1px solid " + (V.outv || "rgba(255,255,255,.22)"),
        backdropFilter: "blur(12px) saturate(135%)",
        WebkitBackdropFilter: "blur(12px) saturate(135%)",
        fontFamily: t.font,
        color: V.ink,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            minWidth: 0,
          }}
        >
          {subScreenBack ? (
            <KInteractive
              as="button"
              data-testid="more_back_button"
              onClick={subScreenBack.onBack}
              label={subScreenBack.label || "Back to More"}
              title={subScreenBack.label || "Back to More"}
              style={{
                flex: "none",
                minWidth: targetMin,
                minHeight: targetMin,
                width: targetMin,
                height: targetMin,
                border: "1px solid " + (V.outv || V.ink),
                borderRadius: V.rs || "10px",
                background: V.surf,
                color: V.pri,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Icon name="arrow-left" size={16} />
            </KInteractive>
          ) : null}
          <Heading
            level={1}
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.1",
                family: t.dfont || t.font,
              }),
              letterSpacing: ".18em",
              textTransform: "uppercase",
              color: V.pri,
            }}
          >
            LINKPOINT · XMB
          </Heading>
        </div>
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
            border: "1px solid " + (V.pri || V.outv),
            borderRadius: "999px",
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

      <NavList
        aria-label="XMB Categories"
        count={secs.length}
        activeIndex={activeIndex}
        orientation="horizontal"
        onNavigate={(nextIndex) => actions.setScreen(secs[nextIndex].screen)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          overflowX: "auto",
          paddingBottom: "2px",
        }}
      >
        {secs.map((sec, idx) => {
          const selected = idx === activeIndex;
          return (
            <NavListItem
              key={sec.id}
              index={idx}
              active={selected}
              currentType="page"
              onClick={() => actions.setScreen(sec.screen)}
              label={sec.screen}
              style={{
                flex: "0 0 auto",
                minHeight: targetMin,
                padding: "0 14px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                borderRadius: "999px",
                border: "1px solid " + (selected ? V.pri : V.outv),
                background: selected ? V.priC : "transparent",
                color: selected ? V.onpriC : V.ink,
                cursor: "pointer",
                transition: reducedMotion ? "none" : "background 180ms ease",
                ...createTypographyStyle({
                  weight: selected ? "600" : "500",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".04em",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "999px",
                  background: selected ? V.pri : V.ink2,
                }}
              />
              <span>{sec.screen}</span>
            </NavListItem>
          );
        })}
      </NavList>

      {subtitle ? (
        <div
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.35",
              family: t.font,
            }),
            color: V.ink2,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}
