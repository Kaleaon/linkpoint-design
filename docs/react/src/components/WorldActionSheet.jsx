import { useContext, useRef, useState } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import SurfacePanel from "./SurfacePanel.jsx";
import ActionButton from "./ActionButton.jsx";
import AccordionSection from "./AccordionSection.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";

export { AccordionSection };

const FALLBACK_V = {
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  priC: "var(--ktheme-priC, var(--ktheme-pri))",
  onpriC: "var(--ktheme-onpriC, var(--ktheme-onpri))",
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  bg: "var(--ktheme-bg)",
  outv: "var(--ktheme-outv)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
  err: "var(--ktheme-err)",
  warn: "var(--ktheme-warn)",
  rs: "4px",
  rl: "8px",
  z: {
    overlay: 100,
    modal: 500,
  },
};

export const MAX_PRIMARY_ACTIONS = 6;

export const AVATAR_PRIMARY_ACTIONS = [
  { id: "im", label: "IM", icon: "message-square", testTag: "action-im" },
  { id: "profile", label: "Profile", icon: "user", testTag: "action-profile" },
  {
    id: "add_friend",
    label: "Add Friend",
    icon: "user-plus",
    testTag: "action-add-friend",
  },
  { id: "pay", label: "Pay", icon: "banknote", testTag: "action-pay" },
  {
    id: "teleport_offer",
    label: "Offer TP",
    icon: "zap",
    testTag: "action-offer-tp",
  },
  {
    id: "follow",
    label: "Follow",
    icon: "navigation",
    testTag: "action-follow",
  },
];

export const OBJECT_PRIMARY_ACTIONS = [
  { id: "touch", label: "Touch", icon: "hand", testTag: "action-touch" },
  { id: "sit", label: "Sit Here", icon: "armchair", testTag: "action-sit" },
  { id: "pay", label: "Pay", icon: "banknote", testTag: "action-pay" },
  { id: "inspect", label: "Inspect", icon: "info", testTag: "action-inspect" },
  { id: "buy", label: "Buy", icon: "shopping-bag", testTag: "action-buy" },
  { id: "take", label: "Take", icon: "package", testTag: "action-take" },
];

export const AVATAR_MODERATION_ACTIONS = [
  {
    id: "mute",
    label: "Mute / Block",
    icon: "volume-x",
    testTag: "action-mute",
  },
  {
    id: "freeze",
    label: "Freeze",
    icon: "snowflake",
    testTag: "action-freeze",
  },
  { id: "eject", label: "Eject", icon: "user-x", testTag: "action-eject" },
  {
    id: "report_abuse",
    label: "Report Abuse",
    icon: "flag",
    destructive: true,
    testTag: "action-report-abuse",
  },
];

export const AVATAR_ARC_OVERRIDES = [
  { id: "arc_normal", label: "Normal", testTag: "arc-normal" },
  { id: "arc_always", label: "Always Render", testTag: "arc-always" },
  { id: "arc_never", label: "Never Render", testTag: "arc-never" },
];

export const OBJECT_BUILD_INVENTORY_ACTIONS = [
  { id: "edit", label: "Edit", icon: "wrench", testTag: "action-edit" },
  {
    id: "take_copy",
    label: "Take Copy",
    icon: "copy",
    testTag: "action-take-copy",
  },
  {
    id: "open_contents",
    label: "Open Contents",
    icon: "folder-open",
    testTag: "action-open-contents",
  },
  {
    id: "attach_toggle",
    label: "Attach",
    detachedLabel: "Attach",
    attachedLabel: "Detach",
    icon: "paperclip",
    testTag: "action-attach-toggle",
  },
  {
    id: "reset_scripts",
    label: "Reset Scripts",
    icon: "rotate-ccw",
    testTag: "action-reset-scripts",
  },
  {
    id: "link_info",
    label: "Linkset Info",
    icon: "layers",
    testTag: "action-linkset-info",
  },
];

export const OBJECT_DANGER_MODERATION_ACTIONS = [
  {
    id: "return_object",
    label: "Return",
    icon: "undo-2",
    destructive: true,
    testTag: "action-return",
  },
  {
    id: "delete_object",
    label: "Delete",
    icon: "trash-2",
    destructive: true,
    testTag: "action-delete",
  },
  {
    id: "derender",
    label: "Derender",
    icon: "eye-off",
    testTag: "action-derender",
  },
  {
    id: "mute_owner",
    label: "Mute Owner",
    icon: "volume-x",
    testTag: "action-mute-owner",
  },
  {
    id: "block_object",
    label: "Block Object",
    icon: "ban",
    testTag: "action-block-object",
  },
  {
    id: "report_abuse",
    label: "Report Abuse",
    icon: "flag",
    destructive: true,
    testTag: "action-report-abuse",
  },
];

/**
 * Canonical WorldActionSheet component spec using progressive disclosure:
 * - Shows at most 6 top-level primary actions for avatars and objects.
 * - Folds secondary groups (Build & Inventory, Moderation, Danger & Moderation,
 *   Avatar Rendering Override, Details) into collapsible accordion sections.
 * - Preserves destructive confirmation flows (Delete, Return, Report Abuse),
 *   RLVa restriction checks, and ObjectBuySheet purchase flow.
 */
export default function WorldActionSheet({
  isOpen = true,
  target = { name: "Sunset Lamp v3", type: "object" },
  isAttached = false,
  forSale = true,
  salePrice = 150,
  rlvRestricted = false,
  rlvBlockedActions = [],
  initialArcOverride = "arc_normal",
  onAction = () => {},
  onClose = () => {},
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = {
    ...FALLBACK_V,
    ...(ctx?.V || {}),
    z: { ...FALLBACK_V.z, ...(ctx?.V?.z || {}) },
  };
  const t = ctx?.t || {
    font: "var(--ktheme-font, system-ui, sans-serif)",
    dfont: "var(--ktheme-display-font, monospace)",
  };

  const isAvatar = target?.type === "avatar";
  const [expandedSections, setExpandedSections] = useState({});
  const [arcOverride, setArcOverride] = useState(initialArcOverride);
  const [pendingDestructive, setPendingDestructive] = useState(null);
  const [buySheetOpen, setBuySheetOpen] = useState(false);
  const destructiveTriggerRef = useRef(null);

  const blockedSet = new Set(
    rlvRestricted
      ? [
          "touch",
          "sit",
          "take",
          "edit",
          "detach",
          "attach",
          ...rlvBlockedActions,
        ]
      : rlvBlockedActions
  );

  const toggleSection = (sectionId) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  const primaryActions = (
    isAvatar ? AVATAR_PRIMARY_ACTIONS : OBJECT_PRIMARY_ACTIONS
  ).slice(0, MAX_PRIMARY_ACTIONS);

  const handleActionTrigger = (action, event) => {
    if (blockedSet.has(action.id)) return;
    if (action.id === "buy" && !isAvatar && forSale) {
      setPendingDestructive(null);
      setBuySheetOpen(true);
      return;
    }
    if (action.destructive) {
      destructiveTriggerRef.current =
        event?.currentTarget ||
        (typeof document !== "undefined" ? document.activeElement : null);
      setBuySheetOpen(false);
      setPendingDestructive(action);
      return;
    }
    onAction(action.id, target);
  };

  const confirmDestructive = () => {
    if (!pendingDestructive) return;
    const confirmed = pendingDestructive;
    setPendingDestructive(null);
    onAction(confirmed.id, target, { confirmed: true });
  };

  const confirmPurchase = () => {
    setBuySheetOpen(false);
    onAction("buy_confirm", target, { price: salePrice });
  };

  const chipStyle = (disabled, danger) => ({
    minHeight: "44px",
    padding: "8px 10px",
    justifyContent: "flex-start",
    ...(danger
      ? {
          borderColor: V.err || V.outv,
          color: V.err || V.ink,
        }
      : null),
    ...(disabled ? { opacity: 0.45, cursor: "not-allowed" } : null),
  });

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={true}
      closeOnEscape={true}
      onClose={onClose}
      ariaLabel={`Actions for ${target.name}`}
    >
      <div
        data-testid="world-action-sheet-backdrop"
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,.55)",
          zIndex: V.z?.modal ?? 500,
        }}
      >
        <SurfacePanel
          data-testid="world-action-sheet"
          pad="14px 16px 18px"
          accent={V.pri}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: (V.rl || "8px") + " " + (V.rl || "8px") + " 0 0",
            maxHeight: "68%",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {/* Sheet Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              minHeight: "44px",
            }}
          >
            <Icon
              name={isAvatar ? "user" : "box"}
              size={18}
              style={{ color: V.pri }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-body, 13px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  color: V.ink,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {target.name}
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "500",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                  color: V.ink2,
                  letterSpacing: ".1em",
                }}
              >
                {isAvatar ? "AVATAR TARGET" : "OBJECT TARGET"}
                {rlvRestricted ? " · RLVa RESTRICTED" : ""}
              </div>
            </div>
            <KInteractive
              as="button"
              onClick={onClose}
              label="Close action sheet"
              data-testid="world-action-sheet-close"
              style={{
                minWidth: "44px",
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: V.rs,
                background: V.surf2,
                border: "1px solid " + V.outv,
                color: V.ink,
                cursor: "pointer",
              }}
            >
              <Icon name="x" size={16} />
            </KInteractive>
          </div>

          {/* Top-level Primary Actions (<= 6) */}
          <div
            data-testid="world-action-sheet-primary"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: "8px",
            }}
          >
            {primaryActions.map((action) => {
              const isDisabled =
                blockedSet.has(action.id) || (action.id === "buy" && !forSale);
              return (
                <ActionButton
                  key={action.id}
                  data-testid={action.testTag}
                  variant={
                    action.id === primaryActions[0].id ? "primary" : "default"
                  }
                  disabled={isDisabled}
                  label={action.label}
                  onClick={() => handleActionTrigger(action)}
                  style={{
                    minHeight: "44px",
                    flexDirection: "column",
                    padding: "6px 8px",
                    gap: "4px",
                    whiteSpace: "normal",
                  }}
                >
                  <Icon name={action.icon} size={16} />
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1.1",
                        family: t.font,
                      }),
                    }}
                  >
                    {action.label}
                  </span>
                </ActionButton>
              );
            })}
          </div>

          {/* Portaled Destructive Confirmation Flow */}
          <AccessibleDialogPortal
            isOpen={Boolean(pendingDestructive)}
            role="alertdialog"
            isModal={true}
            closeOnEscape={true}
            onClose={() => setPendingDestructive(null)}
            triggerElement={destructiveTriggerRef.current}
            ariaLabel={
              pendingDestructive
                ? `Confirm ${pendingDestructive.label}`
                : undefined
            }
          >
            {pendingDestructive ? (
              <div
                data-testid="world-action-destructive-backdrop"
                onClick={() => setPendingDestructive(null)}
                style={{
                  position: "fixed",
                  inset: 0,
                  zIndex: V.z?.modal ?? 500,
                  background: "rgba(0,0,0,.55)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "16px",
                }}
              >
                <div
                  data-testid="world-action-destructive-confirm"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    width: "100%",
                    maxWidth: "340px",
                    padding: "12px 14px",
                    borderRadius: V.rs,
                    background: V.surf2,
                    border: "1px solid " + (V.err || V.pri),
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1.3",
                        family: t.font,
                      }),
                      color: V.err || V.ink,
                    }}
                  >
                    Confirm {pendingDestructive.label} on {target.name}?
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <ActionButton
                      flex={1}
                      label="Cancel destructive action"
                      onClick={() => setPendingDestructive(null)}
                      style={{ minHeight: "44px" }}
                    >
                      Cancel
                    </ActionButton>
                    <ActionButton
                      flex={1}
                      danger
                      data-testid="world-action-destructive-confirm-btn"
                      label={`Confirm ${pendingDestructive.label}`}
                      onClick={confirmDestructive}
                      style={{
                        minHeight: "44px",
                        borderColor: V.err || V.pri,
                        color: V.err || V.ink,
                      }}
                    >
                      Confirm {pendingDestructive.label}
                    </ActionButton>
                  </div>
                </div>
              </div>
            ) : null}
          </AccessibleDialogPortal>

          {/* Inline ObjectBuySheet Flow */}
          {buySheetOpen ? (
            <div
              role="region"
              aria-label="Object Buy Sheet"
              data-testid="object-buy-sheet"
              style={{
                padding: "10px 12px",
                borderRadius: V.rs,
                background: V.surf2,
                border: "1px solid " + V.pri,
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: t.dfont,
                  }),
                  color: V.pri,
                }}
              >
                BUY OBJECT · L$ {salePrice}
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                  color: V.ink2,
                }}
              >
                Purchase copy of {target.name} (Copy · Mod · No Transfer).
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <ActionButton
                  flex={1}
                  label="Cancel purchase"
                  onClick={() => setBuySheetOpen(false)}
                  style={{ minHeight: "44px" }}
                >
                  Cancel
                </ActionButton>
                <ActionButton
                  flex={1}
                  primary
                  data-testid="object-buy-confirm-btn"
                  label={`Confirm Buy L$ ${salePrice}`}
                  onClick={confirmPurchase}
                  style={{ minHeight: "44px" }}
                >
                  Buy L$ {salePrice}
                </ActionButton>
              </div>
            </div>
          ) : null}

          {/* Secondary Collapsible Accordion Sections */}
          {isAvatar ? (
            <>
              <AccordionSection
                id="moderation"
                title="Moderation"
                icon="shield-alert"
                expanded={!!expandedSections.moderation}
                onToggle={() => toggleSection("moderation")}
                danger
                count={AVATAR_MODERATION_ACTIONS.length}
                testIdPrefix="action-accordion"
                V={V}
                t={t}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: "8px",
                  }}
                >
                  {AVATAR_MODERATION_ACTIONS.map((action) => {
                    const isDisabled = blockedSet.has(action.id);
                    return (
                      <ActionButton
                        key={action.id}
                        data-testid={action.testTag}
                        danger={!!action.destructive}
                        disabled={isDisabled}
                        label={action.label}
                        onClick={(e) => handleActionTrigger(action, e)}
                        style={chipStyle(isDisabled, action.destructive)}
                      >
                        <Icon name={action.icon} size={15} />
                        <span>{action.label}</span>
                      </ActionButton>
                    );
                  })}
                </div>
              </AccordionSection>

              <AccordionSection
                id="arc"
                title="Avatar Rendering Override"
                icon="sliders"
                expanded={!!expandedSections.arc}
                onToggle={() => toggleSection("arc")}
                count={AVATAR_ARC_OVERRIDES.length}
                hasActiveOverride={arcOverride !== "arc_normal"}
                testIdPrefix="action-accordion"
                V={V}
                t={t}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "8px",
                  }}
                >
                  {AVATAR_ARC_OVERRIDES.map((opt) => {
                    const selected = arcOverride === opt.id;
                    return (
                      <ActionButton
                        key={opt.id}
                        data-testid={opt.testTag}
                        variant={selected ? "primary" : "default"}
                        aria-pressed={selected}
                        label={opt.label}
                        onClick={() => {
                          setArcOverride(opt.id);
                          onAction(opt.id, target);
                        }}
                        style={{
                          minHeight: "44px",
                          padding: "6px 8px",
                          whiteSpace: "normal",
                        }}
                      >
                        <span>{opt.label}</span>
                      </ActionButton>
                    );
                  })}
                </div>
              </AccordionSection>
            </>
          ) : (
            <>
              <AccordionSection
                id="build_inventory"
                title="Build & Inventory"
                icon="wrench"
                expanded={!!expandedSections.build_inventory}
                onToggle={() => toggleSection("build_inventory")}
                count={OBJECT_BUILD_INVENTORY_ACTIONS.length}
                testIdPrefix="action-accordion"
                V={V}
                t={t}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: "8px",
                  }}
                >
                  {OBJECT_BUILD_INVENTORY_ACTIONS.map((raw) => {
                    const resolvedId =
                      raw.id === "attach_toggle"
                        ? isAttached
                          ? "detach"
                          : "attach"
                        : raw.id;
                    const resolvedLabel =
                      raw.id === "attach_toggle"
                        ? isAttached
                          ? raw.attachedLabel
                          : raw.detachedLabel
                        : raw.label;
                    const isDisabled = blockedSet.has(resolvedId);
                    return (
                      <ActionButton
                        key={resolvedId}
                        data-testid={raw.testTag}
                        disabled={isDisabled}
                        label={resolvedLabel}
                        onClick={() =>
                          handleActionTrigger({
                            ...raw,
                            id: resolvedId,
                            label: resolvedLabel,
                          })
                        }
                        style={chipStyle(isDisabled, false)}
                      >
                        <Icon name={raw.icon} size={15} />
                        <span>{resolvedLabel}</span>
                      </ActionButton>
                    );
                  })}
                </div>
              </AccordionSection>

              <AccordionSection
                id="danger_moderation"
                title="Danger & Moderation"
                icon="alert-triangle"
                expanded={!!expandedSections.danger_moderation}
                onToggle={() => toggleSection("danger_moderation")}
                danger
                count={OBJECT_DANGER_MODERATION_ACTIONS.length}
                testIdPrefix="action-accordion"
                V={V}
                t={t}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: "8px",
                  }}
                >
                  {OBJECT_DANGER_MODERATION_ACTIONS.map((action) => {
                    const isDisabled = blockedSet.has(action.id);
                    return (
                      <ActionButton
                        key={action.id}
                        data-testid={action.testTag}
                        danger={!!action.destructive}
                        disabled={isDisabled}
                        label={action.label}
                        onClick={(e) => handleActionTrigger(action, e)}
                        style={chipStyle(isDisabled, action.destructive)}
                      >
                        <Icon name={action.icon} size={15} />
                        <span>{action.label}</span>
                      </ActionButton>
                    );
                  })}
                </div>
              </AccordionSection>
            </>
          )}

          <AccordionSection
            id="details"
            title="Details"
            icon="info"
            expanded={!!expandedSections.details}
            onToggle={() => toggleSection("details")}
            testIdPrefix="action-accordion"
            V={V}
            t={t}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "auto 1fr",
                gap: "4px 12px",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.5",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              <span>Name</span>
              <span style={{ color: V.ink }}>{target.name}</span>
              <span>Type</span>
              <span style={{ color: V.ink }}>
                {isAvatar ? "Avatar" : "In-World Object"}
              </span>
              <span>{isAvatar ? "Complexity" : "Land Impact"}</span>
              <span style={{ color: V.ink }}>
                {isAvatar ? "48,210" : "4 LI"}
              </span>
              <span>RLVa</span>
              <span style={{ color: V.ink }}>
                {rlvRestricted ? "Restricted" : "Unrestricted"}
              </span>
            </div>
          </AccordionSection>
        </SurfacePanel>
      </div>
    </AccessibleDialogPortal>
  );
}
