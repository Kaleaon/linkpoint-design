import { useState, useRef } from "react";
import {
  useAppActions,
  useAppStateContext,
  useInteraction,
} from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { NAV_ALL, NAV_ALL_IDS } from "../data/content.js";
import { navActive } from "../theme/look.js";
import { HUDS, TARGETS, CSUB, subView, setSub } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import DirectionalPad from "../components/DirectionalPad.jsx";
import RadialPieMenu, {
  RADIAL_PIE_GEOMETRY,
} from "../components/RadialPieMenu.jsx";
import WorldActionSheet from "../components/WorldActionSheet.jsx";
import WorldToolsMenu from "../components/WorldToolsMenu.jsx";
import WornHudPanel from "../components/WornHudPanel.jsx";
import {
  QuickPrefsDrawer,
  PlacesDrawer,
  PhototoolsDrawer,
  PoserDrawer,
  WorldAoDrawer,
} from "../components/WorldHudDrawerShell.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import TogglePillGroup from "../components/TogglePillGroup.jsx";
import AccessibleDialogPortal from "../components/AccessibleDialogPortal.jsx";
import {
  DECLUTTER_CONTRACTS,
  getDefaultWorldHudTopEssentials,
} from "../theme/declutterContracts.js";
import { resolveHeaderSoundIndicator } from "../components/Header.jsx";

const HUD_CELLS = { row: 6, grid: 9, list: 4, bar: 3, pad: 4 };
// GFX taps cycle the same preferences the Settings screen sets, so the two
// surfaces can never drift apart.
const GFX_STRIP = [
  ["DRAW", "draw", ["64 m", "96 m", "128 m", "192 m", "256 m"]],
  ["QUALITY", "quality", ["Low", "Balanced", "High", "Ultra"]],
  ["FPS", "fps", ["30 fps", "45 fps", "60 fps", "Uncapped"]],
];

function Readout({ V, t, label, value, onClick }) {
  const { LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  return (
    <KInteractive
      onClick={onClick}
      label={`${label}: ${value}`}
      style={{
        padding: `calc(${pad} * 0.5) ${pad}`,
        borderRadius: V.rs,
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
        background: "rgba(0,0,0,.42)",
        border: "1px solid " + V.outv,
      }}
    >
      <span
        style={{
          ...createTypographyStyle({
            weight: "600",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1",
            family: t.font,
          }),
          letterSpacing: ".18em",
          color: V.ink2,
        }}
      >
        {label}
      </span>
      <span
        style={{
          ...createTypographyStyle({
            weight: "700",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1",
            family: t.font,
          }),
          letterSpacing: ".08em",
          color: V.pri,
        }}
      >
        {value}
      </span>
    </KInteractive>
  );
}
const HUD_COLS = { row: 6, grid: 3, list: 1, bar: 3, pad: 2 };

// Ported from the `isWorld` <sc-if> block (standalone 3D view, used by every
// nav model except the LCARS pack's own scene — see ConsoleScene.jsx for
// that one). Includes worn-HUD overlay + picker sheet and the crosshair
// target picker, both Lumiya-style overlays on the render.
export default function World3D() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { hudPos } = useInteraction();
  const {
    V,
    t,
    headLook,
    isFloat,
    isConsole,
    isStargateConsole,
    LK = {},
    pad = "var(--ktheme-pad, 12px)",
  } = useTheme();
  const { openThemeStudio } = useShell();
  const showBareThemeTrigger =
    headLook === "none" && !isFloat && !isConsole && !isStargateConsole;
  const [pieMenu, setPieMenu] = useState(null);
  const [actionSheetTarget, setActionSheetTarget] = useState(null);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(
    () => DECLUTTER_CONTRACTS.worldHud.transientOverlayDefaults.hudMenuOpen
  );
  const [activeDrawer, setActiveDrawer] = useState(null);
  const [showCamGfxStrip, setShowCamGfxStrip] = useState(
    () =>
      DECLUTTER_CONTRACTS.worldHud.transientOverlayDefaults.camControlsExpanded
  );
  const [detachedHuds, setDetachedHuds] = useState({});
  const [adjustingHudId, setAdjustingHudId] = useState(null);
  const [openHudPadId, setOpenHudPadId] = useState(null);
  const hudToggleRefs = useRef(new Map());
  const closeHudPad = (id, restoreFocus = false) => {
    setOpenHudPadId(null);
    if (restoreFocus && id) {
      requestAnimationFrame(() => {
        hudToggleRefs.current.get(id)?.focus();
      });
    }
  };
  const isTabletViewport =
    state.device === "tab" ||
    state.device === "desk" ||
    state.device === "fold";
  const topEssentialsChips = getDefaultWorldHudTopEssentials(isTabletViewport);
  const isAdvanced = state.prefs?.telemetryVerbosity === "advanced";
  const curSub = subView(state, "3D View");
  const hasBlockingOverlay = Boolean(
    state.hudPicker ||
      state.targetPicker ||
      toolsMenuOpen ||
      activeDrawer ||
      actionSheetTarget ||
      pieMenu ||
      state.navPeek
  );
  const isCamGfxStripVisible = showCamGfxStrip && !hasBlockingOverlay;
  const overlayBtn = {
    width: "46px",
    height: "46px",
    borderRadius: V.rs,
    background: V.surf,
    border: "1px solid " + V.outv,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: V.pri,
    cursor: "pointer",
    position: "relative",
  };
  const sheetStyle = {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: "62%",
    overflowY: "auto",
  };
  const tgt = TARGETS.find((x) => x.id === state.target) || null;
  const hudPanels = HUDS.filter(
    (h) => state.hudOn[h.id] && !detachedHuds[h.id]
  );

  const openPieMenu = (target, e) => {
    e.preventDefault();
    e.stopPropagation();
    const container = e.currentTarget.closest('[style*="relative"]');
    const parentRect = container
      ? container.getBoundingClientRect()
      : e.currentTarget.getBoundingClientRect();
    // D42: keyboard activation carries no pointer position (clientX/Y are 0),
    // so centre the menu on the figure itself instead of clamping to (115, 115).
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX || rect.left + rect.width / 2;
    const py = e.clientY || rect.top + rect.height / 2;
    const margin = RADIAL_PIE_GEOMETRY.safeMargin;
    const viewportW = typeof window !== "undefined" ? window.innerWidth : 0;
    const viewportH = typeof window !== "undefined" ? window.innerHeight : 0;
    const minX =
      parentRect.width >= margin * 2 ? parentRect.left + margin : margin;
    const maxX =
      parentRect.width >= margin * 2
        ? parentRect.right - margin
        : Math.max(margin, viewportW - margin);
    const minY =
      parentRect.height >= margin * 2 ? parentRect.top + margin : margin;
    const maxY =
      parentRect.height >= margin * 2
        ? parentRect.bottom - margin
        : Math.max(margin, viewportH - margin);
    setActionSheetTarget(null);
    setToolsMenuOpen(false);
    setPieMenu({
      target,
      x: Math.max(minX, Math.min(maxX, px)),
      y: Math.max(minY, Math.min(maxY, py)),
    });
  };

  const openPayDialog = (target) => {
    const currentBalance =
      typeof state.lindenBalance === "number" ? state.lindenBalance : 4250;
    actions.setDialog({
      icon: "banknote",
      kind: "PAY L$",
      title: `Pay ${target.name}`,
      body: `Enter L$ amount to transfer to ${target.name}.`,
      meta: `Current Balance: L$ ${currentBalance.toLocaleString("en-US")}`,
      buttons: [
        { label: "CANCEL" },
        {
          label: "PAY L$ 50",
          primary: true,
          pick: () => {
            if (currentBalance >= 50) {
              actions.setLindenBalance((b) => Math.max(0, b - 50));
              actions.notify(`Paid L$ 50 to ${target.name}`);
            } else {
              actions.notify("Insufficient L$ balance");
            }
          },
        },
      ],
    });
  };

  const handleActionSheetAction = (actionId, target, meta = {}) => {
    if (actionId === "pay") {
      setActionSheetTarget(null);
      openPayDialog(target);
      return;
    }
    if (actionId === "profile") {
      setActionSheetTarget(null);
      actions.setScreen("Profile");
      actions.notify(`Opened profile: ${target.name}`);
      return;
    }
    if (actionId === "inspect") {
      setActionSheetTarget(null);
      actions.setScreen("Objects");
      actions.setTab("Objects", "INSPECT");
      return;
    }
    if (actionId === "sit") {
      actions.cHold("sit");
      actions.notify(`Sitting on ${target.name}`);
      return;
    }
    if (actionId === "buy_confirm") {
      actions.notify(`Purchased ${target.name} for L$ ${meta.price ?? 150}`);
      return;
    }
    actions.notify(`${actionId.replace(/_/g, " ")} — ${target.name}`);
  };

  const handleToolSelect = (tool) => {
    setToolsMenuOpen(false);
    if (tool.drawerId) {
      setActiveDrawer(tool.drawerId);
      return;
    }
    if (tool.id === "snapshot") {
      actions.notify("Snapshot captured to inventory");
    } else if (tool.id === "camera_presets") {
      setActiveDrawer(null);
      setShowCamGfxStrip(true);
      setSub(actions, "3D View", "CAM");
      actions.notify("Camera presets focused");
    } else if (tool.id === "outfits") {
      actions.setScreen("Outfits");
    } else if (tool.id === "world_map") {
      actions.setScreen("Map");
    } else if (tool.id === "statistics") {
      actions.setScreen("Diagnostics");
    } else if (tool.id === "cache_assets") {
      actions.setScreen("Cache");
    }
  };

  const handlePieSelect = (actionId, target) => {
    setPieMenu(null);
    if (actionId === "touch") actions.notify(`Touched ${target.name}`);
    else if (actionId === "pay") openPayDialog(target);
    else if (actionId === "profile") {
      actions.setScreen("Profile");
      actions.notify(`Opened profile: ${target.name}`);
    } else if (actionId === "mute") actions.notify(`Muted ${target.name}`);
    else if (actionId === "inspect") {
      actions.setScreen("Objects");
      actions.setTab("Objects", "INSPECT");
    } else if (actionId === "track")
      actions.notify(`Tracking beacon placed on ${target.name}`);
    else if (actionId === "take")
      actions.notify(`Took ${target.name} into inventory`);
    else if (actionId === "sit") {
      actions.cHold("sit");
      actions.notify(`Sitting on ${target.name}`);
    }
  };

  return (
    <ScreenContainer
      fullBleed
      padding={0}
      gap={0}
      style={{
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, var(--md-sys-color-surface-variant, var(--ktheme-sky1)) 0%, var(--ktheme-sky2) 46%, var(--ktheme-gnd1) 46%, var(--md-sys-color-background, var(--ktheme-gnd2)) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "-20%",
          right: "-20%",
          top: "46%",
          bottom: 0,
          backgroundImage:
            "linear-gradient(90deg, rgba(255, 255, 255, .1) 1px, transparent 1px), linear-gradient(rgba(255, 255, 255, .1) 1px, transparent 1px)",
          backgroundSize: "58px 36px",
          transform: "perspective(300px) rotateX(64deg)",
          transformOrigin: "top center",
        }}
      />
      <div
        onClick={(e) =>
          openPieMenu({ name: "Sunset Lamp v3", type: "object" }, e)
        }
        onContextMenu={(e) =>
          openPieMenu({ name: "Sunset Lamp v3", type: "object" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Sunset Lamp v3"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Sunset Lamp v3"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Sunset Lamp v3", type: "object" }, e);
          }
        }}
        className="world-pick"
        style={{
          position: "absolute",
          left: "20%",
          top: "36%",
          width: "36px",
          height: "82px",
          "--pick-inset": "0 -4px",
          background: V.surf2,
          border: "1px solid " + V.outv,
          cursor: "pointer",
        }}
      />
      <div
        onClick={(e) =>
          openPieMenu({ name: "Roof Access Door", type: "object" }, e)
        }
        onContextMenu={(e) =>
          openPieMenu({ name: "Roof Access Door", type: "object" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Roof Access Door"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Roof Access Door"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Roof Access Door", type: "object" }, e);
          }
        }}
        style={{
          position: "absolute",
          left: "56%",
          top: "31%",
          width: "54px",
          height: "100px",
          background: V.surf,
          border: "1px solid " + V.outv,
          cursor: "pointer",
        }}
      />
      <div
        onClick={(e) => openPieMenu({ name: "Nyx Vaher", type: "avatar" }, e)}
        onContextMenu={(e) =>
          openPieMenu({ name: "Nyx Vaher", type: "avatar" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Nyx Vaher"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Nyx Vaher"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Nyx Vaher", type: "avatar" }, e);
          }
        }}
        className="world-pick"
        style={{
          position: "absolute",
          left: "37%",
          top: "52%",
          width: "19px",
          height: "42px",
          "--pick-inset": "-1px -13px",
          background: V.pri,
          opacity: 0.85,
          cursor: "pointer",
        }}
      />
      <div
        onClick={(e) =>
          openPieMenu({ name: "Kit Sandalwood", type: "avatar" }, e)
        }
        onContextMenu={(e) =>
          openPieMenu({ name: "Kit Sandalwood", type: "avatar" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Kit Sandalwood"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Kit Sandalwood"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Kit Sandalwood", type: "avatar" }, e);
          }
        }}
        className="world-pick"
        style={{
          position: "absolute",
          left: "70%",
          top: "56%",
          width: "17px",
          height: "38px",
          "--pick-inset": "-3px -14px",
          background: V.sec2,
          opacity: 0.85,
          cursor: "pointer",
        }}
      />
      <div
        onClick={(e) =>
          openPieMenu({ name: "Sim Center Beacon", type: "object" }, e)
        }
        onContextMenu={(e) =>
          openPieMenu({ name: "Sim Center Beacon", type: "object" }, e)
        }
        title="Tap, right-click, or press Enter for pie menu: Sim Center Beacon"
        role="button"
        tabIndex={0}
        aria-label="Open pie menu for Sim Center Beacon"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPieMenu({ name: "Sim Center Beacon", type: "object" }, e);
          }
        }}
        className="world-pick"
        style={{
          position: "absolute",
          left: "50%",
          top: "44%",
          width: "26px",
          height: "26px",
          margin: "-13px 0 0 -13px",
          "--pick-inset": "-9px -4px -9px -14px",
          border: "1px solid " + V.pri,
          borderRadius: "50%",
          opacity: 0.8,
          cursor: "pointer",
        }}
      />
      <SurfacePanel
        pad="6px 8px"
        style={{
          position: "absolute",
          left: "70px",
          top: "12px",
          maxWidth: showBareThemeTrigger
            ? "calc(100% - 196px)"
            : "calc(100% - 140px)",
          overflow: "hidden",
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1.45",
            family: t.font,
          }),
          color: V.ink2,
        }}
      >
        {isAdvanced ? (
          <>
            Heliotrope &lt;128,64,42&gt;
            <br />
            draw 96m · 34 fps
          </>
        ) : (
          <>
            Heliotrope (Center)
            <br />
            View distance 96m · Smooth (34 fps)
          </>
        )}
      </SurfacePanel>

      <KInteractive
        label="Open navigation menu"
        onClick={() => actions.setNavPeek(true)}
        style={{
          position: "absolute",
          left: "14px",
          top: "14px",
          zIndex: 7,
          width: "46px",
          height: "46px",
          borderRadius: V.rs,
          background: V.surf,
          border: "1px solid " + V.outv,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: V.pri,
          cursor: "pointer",
        }}
      >
        <Icon name="menu" size={21} />
      </KInteractive>
      <AccessibleDialogPortal
        isOpen={Boolean(state.navPeek)}
        isModal={true}
        closeOnEscape={true}
        onClose={() => actions.setNavPeek(false)}
        ariaLabel="Navigation menu"
      >
        <div
          data-testid="nav-peek-backdrop"
          onClick={() => actions.setNavPeek(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, .5)",
            zIndex: V.z?.modal ?? 500,
          }}
        />
        <div
          data-testid="nav-peek-drawer"
          style={{
            position: "fixed",
            left: 0,
            top: 0,
            bottom: 0,
            width: "156px",
            zIndex: V.z?.modal ?? 500,
            background: V.surf,
            borderRight: "1px solid " + V.pri,
            padding: `${pad} ${pad}`,
            display: "flex",
            flexDirection: "column",
            gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            overflowY: "auto",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              padding: `0 calc(${pad} * 0.65) ${pad}`,
            }}
          >
            <span
              style={{
                flex: 1,
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.1",
                  family: t.dfont,
                }),
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              Linkpoint
            </span>
            <KInteractive
              as="button"
              onClick={() => actions.setNavPeek(false)}
              label="Close navigation menu"
              style={{
                cursor: "pointer",
                color: V.ink2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "transparent",
                border: "none",
                padding: 0,
              }}
            >
              <Icon name="x" size={16} />
            </KInteractive>
          </div>
          {NAV_ALL.map((n) => {
            const active = navActive(state.screen, n.id, NAV_ALL_IDS);
            return (
              <KInteractive
                key={n.id}
                current={active ? "page" : undefined}
                onClick={() => {
                  actions.setScreen(n.id);
                  actions.setNavPeek(false);
                }}
                label={n.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "44px",
                  padding: `0 ${pad}`,
                  cursor: "pointer",
                  borderRadius: V.rs,
                  borderLeft: active
                    ? "3px solid currentColor"
                    : "3px solid transparent",
                  background: active ? V.pri : "transparent",
                  color: active ? V.onpri : V.ink,
                  ...createTypographyStyle({
                    weight: active ? "700" : "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".12em",
                }}
              >
                <Icon name={n.icon} size={18} />
                <span>{n.label}</span>
                {active ? (
                  <Icon
                    name="check"
                    size={12}
                    aria-hidden="true"
                    data-active-indicator="true"
                    style={{ marginLeft: "auto" }}
                  />
                ) : null}
              </KInteractive>
            );
          })}
        </div>
      </AccessibleDialogPortal>

      <div
        style={{
          position: "absolute",
          right: "12px",
          top: "12px",
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          zIndex: 7,
        }}
      >
        <KInteractive
          label="Open target picker"
          onClick={() => actions.setTargetPicker(true)}
          style={{
            flex: "none",
            minWidth: "46px",
            minHeight: "46px",
            width: "46px",
            height: "46px",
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
          <Icon name="crosshair" size={21} />
        </KInteractive>
        {showBareThemeTrigger ? (
          <KInteractive
            as="button"
            label="Open Theme Studio"
            title="Theme Studio"
            onClick={openThemeStudio}
            style={{
              flex: "none",
              minWidth: "46px",
              minHeight: "46px",
              width: "46px",
              height: "46px",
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
        ) : null}
      </div>
      {tgt ? (
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "26%",
            transform: "translate(-50%, -50%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            zIndex: 8,
          }}
        >
          <div
            style={{
              width: "54px",
              height: "54px",
              border: "2px solid " + V.pri,
              borderRadius: "50%",
              boxShadow: "0 0 0 1px rgba(0, 0, 0, .5)",
            }}
          />
          <div
            style={{
              padding: `calc(${pad} * 0.25) calc(${pad} * 0.65)`,
              background: V.pri,
              color: V.onpri,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.4",
                family: t.font,
              }),
              letterSpacing: ".1em",
              whiteSpace: "nowrap",
            }}
          >
            {tgt.name}
          </div>
          <KInteractive
            onClick={() => actions.setTarget(null)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.setTarget(null);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label="Clear target"
            style={{
              padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
              background: V.bg,
              border: "1px solid " + V.outv,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.3",
                family: t.font,
              }),
              color: V.ink2,
              letterSpacing: ".08em",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {tgt.meta} · CLEAR
          </KInteractive>
        </div>
      ) : null}

      <SurfacePanel
        pad="0"
        style={{
          position: "absolute",
          right: "12px",
          top: "66px",
          width: "88px",
          height: "88px",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "linear-gradient(" +
              V.outv +
              " 1px, transparent 1px), linear-gradient(90deg, " +
              V.outv +
              " 1px, transparent 1px)",
            backgroundSize: "22px 22px",
            opacity: 0.55,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: "6px",
            height: "6px",
            margin: "-3px 0 0 -3px",
            borderRadius: V.rs,
            background: V.pri,
          }}
        />
      </SurfacePanel>
      {/* Progressive-disclosure top essentials cluster (declutter-contracts.v1.json) */}
      <div
        data-testid="world-hud-top-essentials"
        style={{
          position: "absolute",
          left: "14px",
          top: "68px",
          zIndex: 7,
          display: "flex",
          alignItems: "center",
          gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.75)`,
          flexWrap: "wrap",
        }}
      >
        {topEssentialsChips.map((chipId) => {
          const isQuickPrefs = chipId === "QUICK_PREFS";
          const isTools = chipId === "TOOLS_MENU";
          const isSound = chipId === "SOUND";
          const isSltClock = chipId === "SLT_CLOCK";
          const soundIndicator = isSound
            ? resolveHeaderSoundIndicator({
                audioMuted: Boolean(state?.toggles?.audioMuted),
                parcelAudioStatus: state?.parcelAudio?.status || "stopped",
                voiceStatus:
                  state?.voice?.status || state?.voiceSessionState || "idle",
                voicePttActive: Boolean(state?.voice?.pttActive),
              })
            : null;
          const active =
            (isQuickPrefs && activeDrawer === "quick_prefs") ||
            (isTools && toolsMenuOpen) ||
            (isSound && soundIndicator.state !== "idle");
          const label = isSound
            ? soundIndicator.shortText.toUpperCase()
            : isQuickPrefs
              ? "QUICK"
              : isSltClock
                ? "SLT"
                : "TOOLS";
          const iconName = isSound
            ? soundIndicator.icon
            : isQuickPrefs
              ? "sliders-horizontal"
              : isSltClock
                ? "clock"
                : "wrench";
          return (
            <KInteractive
              key={chipId}
              as="button"
              data-testid={`world-hud-essential-${chipId.toLowerCase()}`}
              data-sound-state={isSound ? soundIndicator.state : undefined}
              label={isSound ? soundIndicator.label : label}
              aria-expanded={
                isTools
                  ? toolsMenuOpen
                  : isQuickPrefs
                    ? activeDrawer === "quick_prefs"
                    : isSound
                      ? Boolean(state?.soundSheetOpen)
                      : undefined
              }
              onClick={() => {
                if (isTools) {
                  actions.setHudPicker(false);
                  setActionSheetTarget(null);
                  setShowCamGfxStrip(false);
                  setToolsMenuOpen((prev) => !prev);
                } else if (isQuickPrefs) {
                  setToolsMenuOpen(false);
                  setShowCamGfxStrip(false);
                  setActiveDrawer((prev) =>
                    prev === "quick_prefs" ? null : "quick_prefs"
                  );
                } else if (isSound) {
                  actions?.setSoundSheetOpen?.(true);
                }
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.65)`,
                minHeight: "34px",
                padding: `0 calc(${pad} * 0.85)`,
                borderRadius: V.rs,
                border: "1px solid " + (active ? V.pri : V.outv),
                background: active ? V.priC : V.surf,
                color: active ? V.onpriC : V.ink,
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".08em",
              }}
            >
              <Icon name={iconName} size={13} />
              <span>{label}</span>
              {active ? (
                <Icon
                  name="check"
                  size={10}
                  aria-hidden="true"
                  data-active-indicator="true"
                />
              ) : null}
            </KInteractive>
          );
        })}
        <KInteractive
          as="button"
          data-testid="world-cam-controls-toggle"
          aria-expanded={showCamGfxStrip}
          label="Toggle camera and graphics controls"
          onClick={() => {
            setToolsMenuOpen(false);
            setActiveDrawer(null);
            setShowCamGfxStrip((prev) => !prev);
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.65)`,
            minHeight: "34px",
            padding: `0 calc(${pad} * 0.85)`,
            borderRadius: V.rs,
            border: "1px solid " + (showCamGfxStrip ? V.pri : V.outv),
            background: showCamGfxStrip ? V.priC : V.surf,
            color: showCamGfxStrip ? V.onpriC : V.ink,
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".08em",
          }}
        >
          <Icon name="camera" size={13} />
          <span>CAM</span>
        </KInteractive>
      </div>

      {/* 3D View is immersive: there is no header to hang a tab strip under, so
          its CAM/GFX sub-views are opt-in and collapsible inside the scene, right
          above the strip they control. The LCARS rail drives the same state. */}
      {isCamGfxStripVisible ? (
        <div
          data-testid="world-cam-gfx-strip"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: "214px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            {(CSUB["3D View"] || []).map(([label]) => (
              <KInteractive
                key={label}
                onClick={() => setSub(actions, "3D View", label)}
                label={label}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minHeight: V.touchTargetMinDesktop,
                  padding: `calc(${pad} * 0.5) ${pad}`,
                  borderRadius: V.rs,
                  cursor: "pointer",
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".18em",
                  background: curSub === label ? V.pri : "rgba(0, 0, 0, .42)",
                  color: curSub === label ? V.onpri : V.ink,
                  border: "1px solid " + (curSub === label ? V.pri : V.outv),
                }}
              >
                {label}
              </KInteractive>
            ))}
            <KInteractive
              data-testid="world-cam-gfx-hide"
              onClick={() => setShowCamGfxStrip(false)}
              label="Hide CAM/GFX strip"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.35)`,
                minHeight:
                  V.touchTargetMinDesktop ||
                  "var(--ktheme-touch-target-min-desktop, 24px)",
                padding: `calc(${pad} * 0.5) calc(${pad} * 0.75)`,
                borderRadius: V.rs,
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".14em",
                background: "rgba(0, 0, 0, .42)",
                color: V.ink2,
                border: "1px solid " + V.outv,
              }}
            >
              <Icon name="x" size={12} />
              <span>Hide</span>
            </KInteractive>
          </div>
          {curSub === "GFX" ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                flexWrap: "wrap",
                maxWidth: "88%",
              }}
            >
              {GFX_STRIP.map(([label, key, opts]) => {
                const displayLabel = !isAdvanced
                  ? label === "DRAW"
                    ? "VIEW DISTANCE"
                    : label === "QUALITY"
                      ? "GRAPHICS"
                      : label === "FPS"
                        ? "FRAME RATE"
                        : label
                  : label;
                return (
                  <Readout
                    key={label}
                    V={V}
                    t={t}
                    label={displayLabel}
                    value={state.prefs[key]}
                    onClick={() => {
                      const next =
                        opts[
                          (opts.indexOf(state.prefs[key]) + 1) % opts.length
                        ];
                      actions.setPref(key, next);
                      actions.notify(displayLabel + " \u2014 " + next);
                    }}
                  />
                );
              })}
              <Readout
                V={V}
                t={t}
                label="SHADOWS"
                value={
                  state.toggles.shadows
                    ? isAdvanced
                      ? "ON"
                      : "Enabled"
                    : isAdvanced
                      ? "OFF"
                      : "Disabled"
                }
                onClick={() => actions.toggleSetting("shadows")}
              />
              <Readout
                V={V}
                t={t}
                label="BATTERY"
                value={
                  state.toggles.battery
                    ? isAdvanced
                      ? "SAVER"
                      : "Saver Mode"
                    : isAdvanced
                      ? "FULL"
                      : "Full Power"
                }
                onClick={() => actions.toggleSetting("battery")}
              />
            </div>
          ) : (
            <TogglePillGroup
              ariaLabel="Camera presets"
              options={["FRONT", "ORBIT", "MOUSELOOK"].map((cp) => ({
                value: cp,
                label: cp,
                ariaLabel: `Camera ${cp}`,
              }))}
              value={state.camPreset}
              onChange={(cp) => {
                actions.setCamPreset(cp);
                actions.notify("Camera \u2014 " + cp);
              }}
              compact
              gap={LK?.gap || "var(--ktheme-gap, 8px)"}
              style={{ justifyContent: "center" }}
              buttonStyle={(_opt, on) => ({
                minHeight: V.touchTargetMinDesktop,
                padding: `calc(${pad} * 0.5) ${pad}`,
                background: on ? V.priC : V.surf,
                border: "1px solid " + (on ? V.pri : V.outv),
                borderRadius: V.rs,
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".14em",
                color: on ? V.onpriC : V.ink2,
                cursor: "pointer",
              })}
            />
          )}
        </div>
      ) : null}

      {hudPanels.map((h) => {
        const p = hudPos[h.id] || { x: h.x, y: h.y };
        const n = HUD_CELLS[h.kind] || 4;
        const isPadOpen = openHudPadId === h.id;
        return (
          <div
            key={h.id}
            data-hud-panel={h.id}
            onPointerDown={(e) => actions.hudDrag(h.id, e)}
            onKeyDown={(e) => actions.hudNudge(h.id, e)}
            tabIndex={0}
            role="group"
            aria-label={h.name + " panel — arrow keys move it"}
            style={{
              position: "absolute",
              left: p.x + "px",
              top: p.y + "px",
              width: h.w + "px",
              zIndex: isPadOpen ? 20 : 6,
              background: "rgba(0, 0, 0, .34)",
              border: "1px solid " + V.pri,
              borderRadius: V.rs,
              boxShadow: "0 6px 20px rgba(0, 0, 0, .5)",
              cursor: "grab",
              touchAction: "none",
              userSelect: "none",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                padding: `calc(${pad} * 0.25) calc(${pad} * 0.35)`,
                background: V.pri,
                color: V.onpri,
              }}
            >
              <Icon name="grip-horizontal" size={12} />
              <span
                style={{
                  flex: 1,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".08em",
                  overflow: "hidden",
                  whiteSpace: "nowrap",
                  textOverflow: "ellipsis",
                }}
              >
                {h.name}
              </span>
              <KInteractive
                ref={(el) => {
                  if (el) {
                    hudToggleRefs.current.set(h.id, el);
                  } else {
                    hudToggleRefs.current.delete(h.id);
                  }
                }}
                as="button"
                data-testid={`hud-move-toggle-${h.id}`}
                aria-expanded={isPadOpen}
                aria-haspopup="dialog"
                label={`Move ${h.name} panel`}
                aria-label={`Move ${h.name} panel`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenHudPadId((cur) => (cur === h.id ? null : h.id));
                }}
                style={{
                  width:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  flex: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                  borderRadius: V.rs,
                }}
              >
                <Icon name="move" size={12} />
              </KInteractive>
              <KInteractive
                as="button"
                label={`Close ${h.name}`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  if (openHudPadId === h.id) {
                    setOpenHudPadId(null);
                  }
                  actions.toggleHud(h.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    if (openHudPadId === h.id) {
                      setOpenHudPadId(null);
                    }
                    actions.toggleHud(h.id);
                  }
                }}
                aria-label="Close panel"
                style={{
                  width:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  height:
                    V.touchTargetMinDesktop ||
                    "var(--ktheme-touch-target-min-desktop, 24px)",
                  flex: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                }}
              >
                <Icon name="x" size={12} />
              </KInteractive>
            </div>
            {isPadOpen && (
              <div
                role="dialog"
                aria-label={`${h.name} position controls`}
                data-testid={`hud-move-popover-${h.id}`}
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    closeHudPad(h.id, true);
                  }
                }}
                style={{
                  position: "absolute",
                  top: "100%",
                  right: 0,
                  marginTop: `calc(${
                    LK?.gap || "var(--ktheme-gap, 8px)"
                  } * 0.5)`,
                  zIndex: 25,
                  padding: `calc(${pad} * 0.5)`,
                  background: V.surf,
                  color: V.ink,
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  boxShadow: "0 6px 18px rgba(0, 0, 0, .5)",
                  display: "flex",
                  flexDirection: "column",
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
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
                      letterSpacing: ".08em",
                      color: V.ink2,
                    }}
                  >
                    MOVE HUD
                  </span>
                  <KInteractive
                    as="button"
                    label={`Close ${h.name} move controls`}
                    aria-label={`Close ${h.name} move controls`}
                    onClick={() => closeHudPad(h.id, true)}
                    style={{
                      width:
                        V.touchTargetMinDesktop ||
                        "var(--ktheme-touch-target-min-desktop, 24px)",
                      height:
                        V.touchTargetMinDesktop ||
                        "var(--ktheme-touch-target-min-desktop, 24px)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      color: V.ink2,
                      borderRadius: V.rs,
                    }}
                  >
                    <Icon name="x" size={11} />
                  </KInteractive>
                </div>
                <DirectionalPad
                  groupLabel={`Move ${h.name} panel`}
                  testIdPrefix={`hud-pad-${h.id}`}
                  gap={`calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`}
                  onUp={(e) =>
                    actions.hudMoveBy?.(h.id, 0, -20, e.currentTarget)
                  }
                  onDown={(e) =>
                    actions.hudMoveBy?.(h.id, 0, 20, e.currentTarget)
                  }
                  onLeft={(e) =>
                    actions.hudMoveBy?.(h.id, -20, 0, e.currentTarget)
                  }
                  onRight={(e) =>
                    actions.hudMoveBy?.(h.id, 20, 0, e.currentTarget)
                  }
                  onReset={(e) => actions.hudReset?.(h.id, e.currentTarget)}
                  labels={{
                    up: `Move ${h.name} up`,
                    down: `Move ${h.name} down`,
                    left: `Move ${h.name} left`,
                    right: `Move ${h.name} right`,
                    reset: `Reset ${h.name} position`,
                  }}
                />
              </div>
            )}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(" + HUD_COLS[h.kind] + ", 1fr)",
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                padding: `calc(${pad} * 0.35)`,
                height: h.h - 26 + "px", // D115: the mockup renders this body content-box (no global
                // box-sizing rule), so its box is h-16 and the panel h+6;
                // the app's global `* { box-sizing: border-box; }` made it
                // h-26 / h-4 here — every panel 10px shorter than vanilla, // and the D76 close-x halo spilled 8px past the meter panel.
                boxSizing: "content-box",
              }}
            >
              {Array.from({ length: n }, (_, i) => (
                <span
                  key={i}
                  style={{
                    background: i === 0 ? V.pri : V.surf2,
                    opacity: i === 0 ? 0.95 : 0.75,
                    border: "1px solid " + V.outv,
                  }}
                />
              ))}
            </div>
          </div>
        );
      })}

      <KInteractive
        label="Open HUD picker"
        onClick={() => {
          setToolsMenuOpen(false);
          setActiveDrawer(null);
          actions.setHudPicker(true);
        }}
        style={{
          ...overlayBtn,
          position: "absolute",
          left: "14px",
          bottom: "14px",
          zIndex: 7,
        }}
      >
        <Icon name="layers" size={21} />
        {hudPanels.length ? (
          <span
            style={{
              position: "absolute",
              top: "-6px",
              right: "-6px",
              minWidth: "18px",
              height: "18px",
              padding: `0 calc(${pad} * 0.35)`,
              borderRadius: V.rs,
              background: V.bdg,
              color: V.onbdg,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.2",
                family: t.font,
              }),
              textAlign: "center",
            }}
          >
            {hudPanels.length}
          </span>
        ) : null}
      </KInteractive>

      <KInteractive
        label="Open World Tools"
        data-testid="world-tools-trigger"
        aria-expanded={Boolean(toolsMenuOpen || activeDrawer)}
        onClick={() => {
          actions.setHudPicker(false);
          setActionSheetTarget(null);
          setToolsMenuOpen(true);
        }}
        style={{
          ...overlayBtn,
          position: "absolute",
          left: "68px",
          bottom: "14px",
          zIndex: 7,
          ...(toolsMenuOpen || activeDrawer
            ? { background: V.pri, color: V.onpri, borderColor: V.pri }
            : null),
        }}
      >
        <Icon name="wrench" size={20} />
        {toolsMenuOpen || activeDrawer ? (
          <span
            aria-hidden="true"
            data-active-indicator="true"
            style={{
              position: "absolute",
              left: "10px",
              right: "10px",
              bottom: "4px",
              height: "3px",
              background: "currentColor",
              borderRadius: V.rs,
              pointerEvents: "none",
            }}
          />
        ) : null}
      </KInteractive>

      <KInteractive
        label="Toggle CAM/GFX strip"
        data-testid="world-cam-gfx-toggle"
        aria-pressed={showCamGfxStrip}
        onClick={() => setShowCamGfxStrip((prev) => !prev)}
        style={{
          ...overlayBtn,
          width: "auto",
          minWidth: "46px",
          padding: `0 calc(${pad} * 0.75)`,
          gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.35)`,
          position: "absolute",
          left: "122px",
          bottom: "14px",
          zIndex: 7,
          ...createTypographyStyle({
            weight: "700",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1",
            family: t.font,
          }),
          letterSpacing: ".12em",
          whiteSpace: "nowrap",
          ...(showCamGfxStrip
            ? { background: V.pri, color: V.onpri, borderColor: V.pri }
            : null),
        }}
      >
        <Icon name="sliders-horizontal" size={14} />
        <span>CAM/GFX</span>
      </KInteractive>

      <VirtualJoystick />
      <div
        style={{
          position: "absolute",
          right: "14px",
          bottom: "14px",
          display: "flex",
          flexDirection: "column",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <KInteractive
          label="Fly up"
          aria-label="Fly up"
          role="button"
          tabIndex={0}
          onPressStart={actions.flyUpDown}
          onPressEnd={actions.flyRelease}
          style={{
            width: "46px",
            height: "46px",
            borderRadius: V.rs,
            background: state.cHeld === "up" ? V.pri : V.surf,
            border: "1px solid " + V.outv,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: state.cHeld === "up" ? V.onpri : V.pri,
            cursor: "pointer",
          }}
        >
          <Icon name="arrow-up-from-line" size={20} />
        </KInteractive>
        <KInteractive
          label="Fly down"
          aria-label="Fly down"
          role="button"
          tabIndex={0}
          onPressStart={actions.flyDnDown}
          onPressEnd={actions.flyRelease}
          style={{
            width: "46px",
            height: "46px",
            borderRadius: V.rs,
            background: state.cHeld === "dn" ? V.pri : V.surf,
            border: "1px solid " + V.outv,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: state.cHeld === "dn" ? V.onpri : V.pri,
            cursor: "pointer",
          }}
        >
          <Icon name="arrow-down-from-line" size={20} />
        </KInteractive>
        <KInteractive
          label="Take snapshot"
          aria-label="Take snapshot"
          role="button"
          tabIndex={0}
          onClick={() => actions.notify("Snapshot captured to inventory")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.notify("Snapshot captured to inventory");
            }
          }}
          style={{
            width: "46px",
            height: "46px",
            borderRadius: V.rs,
            background: V.pri,
            color: V.onpri,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
        >
          <Icon name="camera" size={20} />
        </KInteractive>
      </div>

      {state.hudPicker ? (
        <WornHudPanel
          huds={HUDS}
          hudOn={state.hudOn}
          detachedIds={detachedHuds}
          adjustingId={adjustingHudId}
          onToggleVisibility={(id) => actions.toggleHud(id)}
          onAdjust={(hud) => {
            if (!state.hudOn[hud.id]) actions.toggleHud(hud.id);
            setAdjustingHudId((cur) => (cur === hud.id ? null : hud.id));
            actions.setHudPicker(false);
            actions.notify(`Adjusting ${hud.name} — drag or use arrow keys`);
          }}
          onDetach={(hud) => {
            setDetachedHuds((prev) => ({ ...prev, [hud.id]: true }));
            if (adjustingHudId === hud.id) setAdjustingHudId(null);
            actions.notify(`Detached ${hud.name}`);
          }}
          onReattach={(hud) => {
            setDetachedHuds((prev) => {
              const next = { ...prev };
              delete next[hud.id];
              return next;
            });
            actions.notify(`Re-attached ${hud.name}`);
          }}
          onClose={() => actions.setHudPicker(false)}
        />
      ) : null}

      <AccessibleDialogPortal
        isOpen={Boolean(state.targetPicker)}
        isModal={true}
        closeOnEscape={true}
        onClose={() => actions.setTargetPicker(false)}
        ariaLabel="Pick a target"
      >
        <div
          data-testid="target-picker-backdrop"
          onClick={() => actions.setTargetPicker(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, .55)",
            zIndex: V.z?.modal ?? 500,
          }}
        >
          <SurfacePanel
            data-testid="target-picker-sheet"
            pad="16px 16px 20px"
            accent={V.pri}
            shape="sheet"
            elevation="floating"
            style={sheetStyle}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                marginBottom: "6px",
              }}
            >
              <Icon name="crosshair" size={17} style={{ color: V.pri }} />
              <span
                style={{
                  flex: 1,
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".2em",
                  color: V.pri,
                }}
              >
                PICK A TARGET
              </span>
              <KInteractive
                as="button"
                onClick={() => actions.setTargetPicker(false)}
                label="Close target picker"
                style={{
                  position: "relative",
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink2,
                  cursor: "pointer",
                }}
              >
                CLOSE
              </KInteractive>
            </div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.6",
                  family: t.font,
                }),
                color: V.ink2,
                marginBottom: "6px",
              }}
            >
              Touch, sit, or IM whatever you select — precise picking without
              pixel-hunting the scene.
            </div>
            {TARGETS.map((x) => (
              <KInteractive
                key={x.id}
                onClick={() => {
                  actions.setTarget(x.id);
                  actions.setTargetPicker(false);
                }}
                label={x.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "48px",
                  padding: `0 calc(${pad} * 0.25)`,
                  cursor: "pointer",
                  borderBottom: "1px solid " + V.outv,
                  color: state.target === x.id ? V.pri : V.ink,
                }}
              >
                <Icon name={x.icon} size={17} style={{ color: V.pri }} />
                <span
                  style={{
                    flex: 1,
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.25",
                      family: t.font,
                    }),
                  }}
                >
                  {x.name}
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
                  }}
                >
                  {x.meta}
                </span>
              </KInteractive>
            ))}
          </SurfacePanel>
        </div>
      </AccessibleDialogPortal>

      {toolsMenuOpen ? (
        <WorldToolsMenu
          activeDrawer={activeDrawer}
          developerMode={Boolean(state.toggles?.developerMode)}
          onSelectTool={handleToolSelect}
          onTeleport={(entry) => {
            setToolsMenuOpen(false);
            actions.notify(`Teleporting to ${entry.region} <${entry.coords}>`);
          }}
          onClose={() => setToolsMenuOpen(false)}
        />
      ) : null}

      {activeDrawer === "QuickPrefs" ? (
        <QuickPrefsDrawer
          prefs={state.prefs}
          toggles={state.toggles}
          onChangePref={(key, val) => {
            actions.setPref(key, val);
            actions.notify(`Quick Prefs — ${key}: ${val}`);
          }}
          onToggle={(key) => actions.toggleSetting(key)}
          onClose={() => setActiveDrawer(null)}
        />
      ) : null}
      {activeDrawer === "Places" ? (
        <PlacesDrawer
          onTeleport={(loc) => {
            setActiveDrawer(null);
            actions.notify(`Teleporting to ${loc.region}`);
          }}
          onClose={() => setActiveDrawer(null)}
        />
      ) : null}
      {activeDrawer === "Phototools" ? (
        <PhototoolsDrawer
          onAction={(msg) => actions.notify(msg)}
          onClose={() => setActiveDrawer(null)}
        />
      ) : null}
      {activeDrawer === "Poser" ? (
        <PoserDrawer
          onAction={(msg) => actions.notify(msg)}
          onClose={() => setActiveDrawer(null)}
        />
      ) : null}
      {activeDrawer === "WorldAo" ? (
        <WorldAoDrawer
          onAction={(msg) => actions.notify(msg)}
          onClose={() => setActiveDrawer(null)}
        />
      ) : null}

      {actionSheetTarget ? (
        <WorldActionSheet
          target={actionSheetTarget}
          rlvRestricted={!!state.toggles?.rlv}
          onAction={handleActionSheetAction}
          onClose={() => setActionSheetTarget(null)}
        />
      ) : null}

      {pieMenu && (
        <RadialPieMenu
          target={pieMenu.target}
          x={pieMenu.x}
          y={pieMenu.y}
          rlvRestricted={!!state.toggles?.rlv}
          onSelect={handlePieSelect}
          onMoreActions={(target) => {
            setPieMenu(null);
            setActionSheetTarget(target);
          }}
          onClose={() => setPieMenu(null)}
        />
      )}
    </ScreenContainer>
  );
}

export function VirtualJoystick() {
  const { state = {} } = useAppStateContext();
  const actions = useAppActions();
  const { V } = useTheme();
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef(null);

  const RADIUS = 40;

  const updatePosition = (clientX, clientY) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = clientX - centerX;
    let dy = clientY - centerY;

    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > RADIUS && distance > 0) {
      dx = (dx / distance) * RADIUS;
      dy = (dy / distance) * RADIUS;
    }

    setPosition({ x: dx, y: dy });

    const normX = dx / RADIUS;
    const normY = dy / RADIUS;

    if (actions.handleJoystickMove) {
      actions.handleJoystickMove(normX, normY);
    } else {
      if (Math.abs(normX) < 0.15 && Math.abs(normY) < 0.15) {
        actions.cHold("");
      } else if (Math.abs(normY) >= Math.abs(normX)) {
        actions.cHold(normY < 0 ? "fwd" : "bck");
      } else {
        actions.cHold(normX < 0 ? "lft" : "rgt");
      }
    }
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
    if (e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch (_) {
        /* ignore pointer capture error */
      }
    }
    updatePosition(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    updatePosition(e.clientX, e.clientY);
  };

  const resetJoystick = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (
      e &&
      e.currentTarget &&
      e.currentTarget.releasePointerCapture &&
      e.currentTarget.hasPointerCapture?.(e.pointerId)
    ) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch (_) {
        /* ignore pointer release error */
      }
    }
    setPosition({ x: 0, y: 0 });
    if (actions.handleJoystickMove) {
      actions.handleJoystickMove(0, 0);
    } else {
      actions.cHold("");
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="virtual-joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetJoystick}
      onPointerCancel={resetJoystick}
      onLostPointerCapture={resetJoystick}
      style={{
        position: "absolute",
        left: "14px",
        bottom: "72px",
        width: "112px",
        height: "112px",
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        cursor: "grab",
        zIndex: 7,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          border: "1px solid " + V.outv,
          borderRadius: "50%",
          background: V.surf,
          opacity: 0.8,
          pointerEvents: "none",
        }}
      />
      <KInteractive
        label="Move forward"
        className="dpad-btn"
        aria-label="Move forward"
        role="button"
        tabIndex={0}
        onMouseDown={() => actions.cHold("fwd")}
        onMouseUp={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onMouseLeave={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchStart={() => actions.cHold("fwd")}
        onTouchEnd={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchCancel={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.cHold("fwd");
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (actions.holdEnd) actions.holdEnd();
            actions.cHold("");
          }
        }}
        onClick={() => {
          actions.cHold("fwd");
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        style={{
          position: "absolute",
          left: "50%",
          top: "5px",
          transform: "translateX(-50%)",
          color: state.cHeld === "fwd" ? V.onpri : V.pri,
          background: state.cHeld === "fwd" ? V.pri : "transparent",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        <Icon name="chevron-up" size={24} />
      </KInteractive>
      <KInteractive
        label="Move backward"
        className="dpad-btn"
        aria-label="Move backward"
        role="button"
        tabIndex={0}
        onMouseDown={() => actions.cHold("bck")}
        onMouseUp={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onMouseLeave={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchStart={() => actions.cHold("bck")}
        onTouchEnd={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchCancel={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.cHold("bck");
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (actions.holdEnd) actions.holdEnd();
            actions.cHold("");
          }
        }}
        onClick={() => {
          actions.cHold("bck");
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        style={{
          position: "absolute",
          left: "50%",
          bottom: "5px",
          transform: "translateX(-50%)",
          color: state.cHeld === "bck" ? V.onpri : V.pri,
          background: state.cHeld === "bck" ? V.pri : "transparent",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        <Icon name="chevron-down" size={24} />
      </KInteractive>
      <KInteractive
        label="Move left"
        className="dpad-btn"
        aria-label="Move left"
        role="button"
        tabIndex={0}
        onMouseDown={() => actions.cHold("lft")}
        onMouseUp={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onMouseLeave={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchStart={() => actions.cHold("lft")}
        onTouchEnd={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchCancel={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.cHold("lft");
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (actions.holdEnd) actions.holdEnd();
            actions.cHold("");
          }
        }}
        onClick={() => {
          actions.cHold("lft");
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        style={{
          position: "absolute",
          top: "50%",
          left: "5px",
          transform: "translateY(-50%)",
          color: state.cHeld === "lft" ? V.onpri : V.pri,
          background: state.cHeld === "lft" ? V.pri : "transparent",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        <Icon name="chevron-left" size={24} />
      </KInteractive>
      <KInteractive
        label="Move right"
        className="dpad-btn"
        aria-label="Move right"
        role="button"
        tabIndex={0}
        onMouseDown={() => actions.cHold("rgt")}
        onMouseUp={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onMouseLeave={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchStart={() => actions.cHold("rgt")}
        onTouchEnd={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onTouchCancel={() => {
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.cHold("rgt");
          }
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (actions.holdEnd) actions.holdEnd();
            actions.cHold("");
          }
        }}
        onClick={() => {
          actions.cHold("rgt");
          if (actions.holdEnd) actions.holdEnd();
          actions.cHold("");
        }}
        style={{
          position: "absolute",
          top: "50%",
          right: "5px",
          transform: "translateY(-50%)",
          color: state.cHeld === "rgt" ? V.onpri : V.pri,
          background: state.cHeld === "rgt" ? V.pri : "transparent",
          borderRadius: "50%",
          width: "32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }}
      >
        <Icon name="chevron-right" size={24} />
      </KInteractive>

      <div
        data-testid="joystick-knob"
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: "44px",
          height: "44px",
          marginTop: "-22px",
          marginLeft: "-22px",
          borderRadius: "50%",
          background: V.pri,
          opacity: isDragging ? 0.9 : 0.6,
          border: "2px solid " + V.onpri,
          boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
          transform: `translate(${position.x}px, ${position.y}px)`,
          transition: isDragging ? "none" : "transform 0.15s ease-out",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}

// Ported from the `actionBar` footer strip shown below the 3D view.
export function World3DActionBar() {
  const actions = useAppActions();
  const { V, t, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const [voiceOn, setVoiceOn] = useState(false);

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    actions.notify(
      next ? "Spatial Voice active (Open Mic)" : "Spatial Voice muted"
    );
  };

  const handleAction = (label) => {
    if (label === "SIT") actions.cHold("sit");
    else if (label === "RUN") actions.toggleRun();
    else if (label === "FLY") actions.cPress("fly");
    else if (label === "TOUCH") actions.notify("Touched selected object");
    else if (label === "VOICE") toggleVoice();
  };

  const actionBar = [
    { icon: "armchair", label: "SIT" },
    { icon: "footprints", label: "RUN" },
    { icon: "plane", label: "FLY" },
    { icon: "hand", label: "TOUCH" },
    { icon: voiceOn ? "mic" : "mic-off", label: "VOICE", active: voiceOn },
  ];

  return (
    <div
      style={{
        flex: "none",
        display: "flex",
        gap: LK?.gap || "var(--ktheme-gap, 8px)",
        padding: `${pad} ${pad}`,
        borderTop: "1px solid " + V.outv,
        background: V.surf,
      }}
    >
      {actionBar.map((a) => (
        <ActionButton
          key={a.label}
          flex={1}
          pressed={typeof a.active === "boolean" ? a.active : undefined}
          label={a.label}
          onClick={() => handleAction(a.label)}
          style={{
            height: "46px",
            flexDirection: "column",
            gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            padding: `calc(${pad} * 0.35) calc(${pad} * 0.5)`,
            ...(a.active ? { background: V.priC, color: V.onpriC } : null),
          }}
        >
          <Icon
            name={a.icon}
            size={17}
            style={{ color: a.active ? V.pri : "currentColor" }}
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".12em",
            }}
          >
            {a.label}
          </span>
        </ActionButton>
      ))}
    </div>
  );
}
