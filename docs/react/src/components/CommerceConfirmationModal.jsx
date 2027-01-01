import { useState } from "react";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import { TabGroup, TabList, Tab, TabPanel } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export const COMMERCE_MODALS = [
  {
    id: "buy-land-modal",
    label: "Buy Land",
    androidSource: "BuyLandModal.kt",
    icon: "map-pin",
    title: "Confirm Parcel Purchase",
    target: "Bay City — Hollywood (1,024 m²)",
    amountLabel: "L$ 4,500",
    currentBalance: "L$ 12,480",
    resultingBalance: "L$ 7,980",
    actionLabel: "BUY LAND (L$ 4,500)",
    warning: "Land purchases transfer L$ immediately and update monthly tier.",
  },
  {
    id: "sell-land-modal",
    label: "Sell Land",
    androidSource: "SellLandModal.kt",
    icon: "tag",
    title: "List Parcel for Sale",
    target: "Sansara Ridge Homestead (512 m²)",
    amountLabel: "L$ 2,200",
    currentBalance: "L$ 12,480",
    resultingBalance: "L$ 14,680 (on sale)",
    actionLabel: "LIST FOR L$ 2,200",
    warning: "Objects marked included will transfer ownership upon sale.",
  },
  {
    id: "linden-payment-modal",
    label: "Pay L$",
    androidSource: "LindenPaymentModal.kt",
    icon: "banknote",
    title: "Confirm Linden Dollar Transfer",
    target: "Recipient: Nyx Vaher",
    amountLabel: "L$ 250",
    currentBalance: "L$ 12,480",
    resultingBalance: "L$ 12,230",
    actionLabel: "PAY L$ 250",
    warning: "Resident-to-resident L$ transfers cannot be reversed.",
  },
  {
    id: "object-buy-sheet",
    label: "Buy Object",
    androidSource: "ObjectBuySheet.kt",
    icon: "shopping-bag",
    title: "Confirm In-World Object Purchase",
    target: "Cyberdeck Hud v4.2 (Copy / No-Trans)",
    amountLabel: "L$ 399",
    currentBalance: "L$ 12,480",
    resultingBalance: "L$ 12,081",
    actionLabel: "BUY OBJECT (L$ 399)",
    warning: "Item copy will be delivered directly to your Objects folder.",
  },
];

// Interactive reference view for the Commerce Confirmation Modal archetype.
// Covers all 4 Android commerce modals with itemized ledger breakdown and explicit confirm/cancel.
export default function CommerceConfirmationModal({
  isOpen = true,
  inline = false,
  formFactor = "phone",
  initialModalId = COMMERCE_MODALS[0].id,
  onConfirm,
  onClose,
}) {
  const { V, t } = useThemeTokens();
  const [modalId, setModalId] = useState(initialModalId);
  const [statusMessage, setStatusMessage] = useState("");

  const activeIndex = Math.max(
    0,
    COMMERCE_MODALS.findIndex((m) => m.id === modalId)
  );
  const flow = COMMERCE_MODALS[activeIndex];

  const isPhone = formFactor === "phone";
  const isTablet = formFactor === "tablet";

  const dialogStyle = {
    width: isPhone ? "calc(100% - 24px)" : isTablet ? "440px" : "460px",
    maxWidth: "100%",
    maxHeight: isPhone ? "85vh" : isTablet ? "80vh" : "76vh",
    background: V.surf,
    color: V.ink,
    border: "1px solid " + V.outv,
    borderTop: "2px solid " + V.warn,
    borderRadius: V.rl,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    boxSizing: "border-box",
  };

  const body = (
    <section
      aria-label={`Commerce Confirmation Modal: ${flow.label}`}
      data-archetype="commerce-confirmation-modal"
      data-form-factor={formFactor}
      style={dialogStyle}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "14px 16px",
          borderBottom: "1px solid " + V.outv,
        }}
      >
        <Icon name={flow.icon} size={18} style={{ color: V.warn }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            id="commerce-modal-title"
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-base, 15px)",
                lineHeight: "1.2",
                family: t.dfont,
              }),
              color: V.ink,
            }}
          >
            {flow.title}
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
            }}
          >
            {flow.androidSource} · explicit confirmation required
          </div>
        </div>
      </div>

      <TabGroup
        as={null}
        activeIndex={activeIndex}
        onSelect={(idx) => {
          const item = COMMERCE_MODALS[idx];
          if (item) {
            setModalId(item.id);
            setStatusMessage("");
          }
        }}
      >
        <TabList
          aria-label="Commerce Confirmation Modal variants"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            padding: "8px 16px",
            borderBottom: "1px solid " + V.outv,
            background: V.surf2,
          }}
        >
          {COMMERCE_MODALS.map((item, idx) => {
            const active = item.id === flow.id;
            return (
              <Tab
                key={item.id}
                as="button"
                type="button"
                index={idx}
                style={{
                  minHeight: "44px",
                  padding: "0 10px",
                  border: "1px solid " + (active ? V.pri : V.outv),
                  borderRadius: V.rs,
                  background: active ? V.pri : V.surf,
                  color: active ? V.onpri : V.ink,
                  cursor: "pointer",
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 11px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              >
                {item.label}
              </Tab>
            );
          })}
        </TabList>

        <TabPanel
          index={activeIndex}
          style={{
            padding: "14px 16px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            overflowY: "auto",
          }}
        >
          <div
            id="commerce-modal-desc"
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-body, 13px)",
                lineHeight: "1.35",
                family: t.font,
              }),
              color: V.ink,
            }}
          >
            {flow.target}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              padding: "12px",
              border: "1px solid " + V.outv,
              borderRadius: V.rp,
              background: V.surf2,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span
                style={{
                  color: V.ink2,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                }}
              >
                Amount
              </span>
              <strong
                style={{
                  color: V.pri,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-body, 14px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                }}
              >
                {flow.amountLabel}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span
                style={{
                  color: V.ink2,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                }}
              >
                Current Balance
              </span>
              <span
                style={{
                  color: V.ink,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                }}
              >
                {flow.currentBalance}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span
                style={{
                  color: V.ink2,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                }}
              >
                Projected Balance
              </span>
              <span
                style={{
                  color: V.ink,
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                }}
              >
                {flow.resultingBalance}
              </span>
            </div>
          </div>

          <p
            style={{
              margin: 0,
              padding: "8px 10px",
              border: "1px solid " + V.warn,
              borderRadius: V.rs,
              background: V.bg,
              color: V.ink2,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.4",
                family: t.font,
              }),
            }}
          >
            {flow.warning}
          </p>

          {statusMessage ? (
            <div
              role="status"
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.3",
                  family: t.font,
                }),
                color: V.pri,
              }}
            >
              {statusMessage}
            </div>
          ) : null}
        </TabPanel>
      </TabGroup>

      <div
        style={{
          display: "flex",
          gap: "8px",
          padding: "12px 16px",
          borderTop: "1px solid " + V.outv,
          background: V.surf2,
        }}
      >
        <button
          type="button"
          onClick={() => {
            setStatusMessage("Cancelled — no L$ charged.");
            if (onClose) onClose();
          }}
          style={{
            flex: 1,
            minHeight: "44px",
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            background: V.surf,
            color: V.ink,
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1",
              family: t.font,
            }),
          }}
        >
          CANCEL
        </button>
        <button
          type="button"
          data-primary="true"
          onClick={() => {
            setStatusMessage(`Confirmed: ${flow.actionLabel}`);
            if (onConfirm) onConfirm(flow.id);
          }}
          style={{
            flex: 1,
            minHeight: "44px",
            border: "1px solid " + V.pri,
            borderRadius: V.rs,
            background: V.pri,
            color: V.onpri,
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1",
              family: t.font,
            }),
          }}
        >
          {flow.actionLabel}
        </button>
      </div>
    </section>
  );

  if (inline) return isOpen ? body : null;

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={true}
      closeOnEscape={true}
      onClose={onClose}
      ariaLabelledby="commerce-modal-title"
      ariaDescribedby="commerce-modal-desc"
    >
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 995,
          background: V.scrim || V.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "12px",
        }}
      >
        {body}
      </div>
    </AccessibleDialogPortal>
  );
}
