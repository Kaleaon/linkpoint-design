// PivotHeader.jsx — Zune pivot header for the Metro variation.
//
// ES-module port of Ktheme's pivot-header.jsx (K3), adapted to the React
// mockup. The five peer sections are the app's pivot screens — the same
// 3d / chat / radar / people / inventory set as Ktheme's PIVOT_SECTIONS —
// and pivoting navigates via actions.setScreen. The header strip keeps the
// contract behaviour from Ktheme src/standards/layouts.v1.json
// tiles.pivot: lowercase Segoe Light labels (the label itself is the
// control), a small static uppercase app title above the row that never
// slides, colour-only selection (selected full ink, unselected ~52% —
// inside the contract's proposed 45-60%), the next label always peeking
// at the right edge, 1:1 drag, tap jumps directly, drag / arrow keys step
// one section, cyclical wrap, 280 ms ease-out settle, max 5 sections.
//
// Adaptations from the Ktheme component (deliberate, not drift):
// - No content strip: the mockup's ScreenBody below this header IS the
//   section content and changes on navigation, so only the label strip
//   slides. The header keeps the 1:1 drag, peek, wrap and settle.
// - No ‹ previous / next › step buttons: the Metro variation's bottom
//   TileNav is the step control in this mockup.
// - Colours come from the active palette (V.bg / V.ink) instead of the
//   Ktheme sample's fixed black/white, so the header follows any palette
//   paired with the Metro layout. Selected label is V.ink on V.bg — the
//   ink/bg pair the palette audit pins at WCAG AA 4.5:1.
// - The viewport is position:relative so label offsetLeft measures
//   against it (the Ktheme original relies on the ambient offsetParent).
// - When the current screen is not one of the five pivot sections
//   (e.g. Map), no label reads selected; the strip still drags and taps
//   still navigate. External navigation (TileNav, rail, tabs) re-syncs
//   the strip without animating it.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { useRovingNav } from "../hooks/useRovingNav.js";
import KInteractive from "./KInteractive.jsx";
import Icon from "./Icon.jsx";
import Heading from "./Heading.jsx";
import { NAVIGATION_TAXONOMY } from "../../../shared/navigationTaxonomy.js";
import {
  MOTION_CONTRACTS,
  formatCubicBezier,
} from "../../../shared/motionContracts.js";

// The pivot's peer sections, in order, governed by docs/navigation-taxonomy.v1.json.
// Screens are the mockup's own names; ids are the Ktheme PIVOT_SECTIONS ids.
export const PIVOT_SECTIONS = NAVIGATION_TAXONOMY.compactPivotSections.map(
  (section) => ({ ...section })
);

const PIVOT_SETTLE_MS = MOTION_CONTRACTS.profiles.STANDARD.settleMs; // docs/motion-contracts.v1.json STANDARD.settleMs (280ms)
const PIVOT_SETTLE_EASE = formatCubicBezier(
  MOTION_CONTRACTS.profiles.STANDARD.curves.settle
);
const PIVOT_MAX_SECTIONS = 5; // tiles.pivot.maxSections
const PIVOT_UNSELECTED_OPACITY = 0.75; // tiles.pivot.selectedState — D155: 0.71 is the
// contrast floor over all 37 palettes (worst 5.11 at 0.75); the proposed 45-60% fails 10/37.

// "full" geometry from Ktheme's pivot-header.jsx: the mockup's header slot
// is a phone-width surface, same scale as the Ktheme sample (44px labels).
// The five labels plus gaps stay wider than the viewport at this size —
// that is what keeps the next label peeking instead of collapsing into
// a tab bar.
const PIVOT_GEOMETRY = {
  padTop: 22,
  padBottom: 18,
  padLeft: 24,
  appTitle: 13,
  appTitleGap: 10,
  header: 44,
  headerGap: 30,
  headerPadBottom: 6,
  subtitle: 12,
  subtitleGap: 2,
  dragThreshold: 60,
};

const FONT_STACK = '"Segoe UI", "Segoe WP", "Open Sans", sans-serif';

export default function PivotHeader({ subtitle = "", subScreenBack = null }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V } = useTheme();
  const { openThemeStudio } = useShell();
  const reducedMotion = usePrefersReducedMotion();
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const s = PIVOT_GEOMETRY;

  const secs = PIVOT_SECTIONS.slice(0, PIVOT_MAX_SECTIONS);
  const N = secs.length;

  // Which pivot section the app is on, or -1 when the current screen is
  // not a pivot section (the strip then shows no selection).
  const activeIndex = secs.findIndex((sec) => sec.screen === state.screen);

  const viewportRef = useRef(null);
  const labelRefs = useRef([]);
  const offsetsRef = useRef([]);
  const posRef = useRef(N + Math.max(activeIndex, 0));
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const settleTimerRef = useRef(null);
  const [pos, setPos] = useState(N + Math.max(activeIndex, 0));
  const [dragDx, setDragDx] = useState(0);
  const [settling, setSettling] = useState(false);
  const [hasActive, setHasActive] = useState(activeIndex >= 0);
  // Label offsets are read from the DOM after layout; this tick re-renders
  // once they exist so the strip lands on the selected label.
  const [, setMeasuredTick] = useState(0);

  // External navigation (TileNav, rail, tabs, deep link) re-syncs the
  // strip to the new screen without animating it; user gestures below
  // are the only path that navigates.
  useEffect(() => {
    const current = ((posRef.current % N) + N) % N;
    if (activeIndex >= 0) {
      setHasActive(true);
      if (activeIndex !== current) {
        setSettling(false);
        posRef.current = N + activeIndex;
        setPos(N + activeIndex);
      }
    } else {
      setHasActive(false);
    }
    // posRef is intentionally not a dep: this syncs TO the app state.
  }, [activeIndex, N]);

  const active = hasActive ? ((pos % N) + N) % N : -1;

  const measure = useCallback(() => {
    offsetsRef.current = labelRefs.current.map((el) =>
      el ? el.offsetLeft : 0
    );
  }, []);

  useLayoutEffect(() => {
    measure();
    setMeasuredTick((t) => t + 1);
    const onResize = () => {
      measure();
      setMeasuredTick((t) => t + 1);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure, N]);

  useEffect(
    () => () => {
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    },
    []
  );

  const headerX = -(offsetsRef.current[pos] || 0);
  const anim = settling && !reducedMotion;

  const markSelected = (p, notify) => {
    const next = ((p % N) + N) % N;
    const changed = next !== active;
    posRef.current = p;
    setPos(p);
    setHasActive(true);
    if (notify && changed) actions.setScreen(secs[next].screen);
  };

  const normalise = () => {
    // After a wrap step the strip sits on an outer copy; shift back to the
    // middle copy of the same section with no transition.
    let p = posRef.current;
    if (p < N) p += N;
    else if (p >= 2 * N) p -= N;
    if (p !== posRef.current) {
      setSettling(false);
      markSelected(p, false);
    }
  };

  const settleTo = (target) => {
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    setSettling(true);
    setDragDx(0);
    markSelected(target, true);
    settleTimerRef.current = window.setTimeout(normalise, PIVOT_SETTLE_MS + 20);
  };

  const step = (dir) => settleTo(posRef.current + dir); // adjacent only, wraps
  const jumpTo = (i) => settleTo(N + i); // direct, any distance

  const { setItemRef, setFocusedIndex, handleKeyDown, getTabIndex } =
    useRovingNav({
      count: N,
      activeIndex: active,
      orientation: "horizontal",
      onNavigate: (nextIndex, key) => {
        if (key === "ArrowRight") {
          step(1);
        } else if (key === "ArrowLeft") {
          step(-1);
        } else {
          jumpTo(nextIndex);
        }
      },
    });

  const onPointerDown = (e) => {
    dragRef.current = { x: e.clientX, dx: 0 };
    setSettling(false);
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (err) {
        // Pointer capture is best-effort; drag still tracks via move/up.
      }
    }
  };
  const onPointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    dragRef.current.dx = dx;
    if (Math.abs(dx) > 4) suppressClickRef.current = true;
    setDragDx(dx);
  };
  const endDrag = () => {
    if (!dragRef.current) return;
    const dx = dragRef.current.dx;
    dragRef.current = null;
    if (dx <= -s.dragThreshold) step(1);
    else if (dx >= s.dragThreshold) step(-1);
    else settleTo(posRef.current);
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 50);
  };

  // Three copies of the label row (prev / current / next set) so the
  // cyclical wrap animates instead of jumping — same technique as the sample.
  // Only the middle copy (copy === 1) exposes semantic interactive buttons;
  // outer wrap clones are decorative aria-hidden spans.
  const copies = [0, 1, 2];

  return (
    <div
      style={{
        flex: "none",
        background: V.bg,
        color: V.ink,
        padding: `${s.padTop}px 0 ${s.padBottom}px ${s.padLeft}px`,
        overflow: "hidden",
        fontFamily: FONT_STACK,
        fontWeight: 300,
      }}
    >
      {/* Static app title: identifies the app, never slides. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          paddingRight: "16px",
          margin: `0 0 ${s.appTitleGap}px`,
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
            <>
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
                  borderRadius: V.rs ?? "0px",
                  background: V.surf || V.bg,
                  color: V.ink,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Icon name="arrow-left" size={16} />
              </KInteractive>
              {subScreenBack.returnTab && subScreenBack.onReturnTab ? (
                <KInteractive
                  as="button"
                  data-testid="more_return_tab_chip"
                  onClick={subScreenBack.onReturnTab}
                  label={`Return to ${subScreenBack.returnTab}`}
                  style={{
                    flex: "none",
                    minHeight: targetMin,
                    padding: "0 8px",
                    border: "1px solid " + (V.outv || V.ink),
                    borderRadius: V.rs ?? "0px",
                    background: V.surf || V.bg,
                    color: V.ink,
                    fontSize: "var(--ktheme-font-size-micro, 10px)",
                    letterSpacing: ".08em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  {subScreenBack.returnTab}
                </KInteractive>
              ) : null}
            </>
          ) : null}
          <Heading
            level={1}
            style={{
              fontSize: s.appTitle,
              letterSpacing: ".32em",
              textTransform: "uppercase",
              color: V.ink,
              margin: 0,
              fontWeight: 400,
            }}
          >
            Linkpoint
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
            border: "1px solid " + (V.outv || V.ink),
            borderRadius: V.rs ?? "0px",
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
      <div
        ref={viewportRef}
        role="region"
        aria-label="Linkpoint sections. Use left and right arrow keys to move one section."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{ position: "relative", overflow: "hidden" }}
      >
        <nav
          aria-label="Pivot Navigation"
          style={{
            display: "flex",
            alignItems: "baseline",
            whiteSpace: "nowrap",
            willChange: "transform",
            touchAction: "pan-y",
            transform: `translateX(${headerX + dragDx}px)`,
            transition: anim
              ? `transform ${PIVOT_SETTLE_MS}ms ${PIVOT_SETTLE_EASE}`
              : "none",
          }}
        >
          {copies.flatMap((copy) =>
            secs.map((sec, i) => {
              const idx = copy * N + i;
              const selected = idx === pos && hasActive;
              const isActiveSection = hasActive && active === i;
              const baseLabelStyle = {
                flex: "none",
                display: "inline-block",
                appearance: "none",
                background: "none",
                borderTop: 0,
                borderRight: 0,
                borderLeft: 0,
                borderBottom: selected
                  ? `2px solid ${V.ink}`
                  : "2px solid transparent",
                boxSizing: "border-box",
                margin: 0,
                cursor: "pointer",
                font: "inherit",
                fontFamily: FONT_STACK,
                fontSize: s.header,
                fontWeight: 300,
                lineHeight: 1.1,
                letterSpacing: "-.01em",
                textTransform: "lowercase",
                color: V.ink,
                opacity: selected ? 1 : PIVOT_UNSELECTED_OPACITY,
                padding: `0 ${s.headerGap}px ${s.headerPadBottom}px 0`,
              };

              if (copy !== 1) {
                return (
                  <span
                    key={`${copy}-${sec.id}`}
                    aria-hidden="true"
                    ref={(el) => {
                      labelRefs.current[idx] = el;
                    }}
                    onClick={() => {
                      if (suppressClickRef.current) return;
                      jumpTo(i);
                    }}
                    style={baseLabelStyle}
                  >
                    {sec.id}
                  </span>
                );
              }

              return (
                <KInteractive
                  as="button"
                  key={`${copy}-${sec.id}`}
                  aria-current={isActiveSection ? "page" : undefined}
                  tabIndex={getTabIndex(i)}
                  ref={(el) => {
                    labelRefs.current[idx] = el;
                    setItemRef(i)(el);
                  }}
                  onClick={() => {
                    if (suppressClickRef.current) return;
                    jumpTo(i);
                  }}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  onFocus={() => setFocusedIndex(i)}
                  style={baseLabelStyle}
                >
                  {sec.id}
                </KInteractive>
              );
            })
          )}
        </nav>
      </div>
      {subtitle ? (
        <div
          style={{
            font: `300 ${s.subtitle}px/1.4 ${FONT_STACK}`,
            color: V.ink2,
            marginTop: `${s.subtitleGap}px`,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}
