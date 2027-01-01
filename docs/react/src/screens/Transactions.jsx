import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import BlockKeypad from "../components/BlockKeypad.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";

const SECOND_LIFE_BUY_CURRENCY_URL = "https://secondlife.com/my/lindex/buy.php";
const SECOND_LIFE_TRANSACTION_HISTORY_URL =
  "https://accounts.secondlife.com/transaction_history";

const TRANSACTIONS_DATA = [
  {
    id: "tx-84920412",
    type: "credit",
    category: "Object Sale",
    counterpart: "Marlowe Quill",
    description: "Purchased “Roof Kit v2 (Modular Mesh)”",
    amount: 1200,
    timestamp: "Today 14:32 SLT",
    date: "2026-10-15 14:32 SLT",
    usd: "$4.83",
    status: "Settled",
    region: "Da Boom <128, 128, 26>",
  },
  {
    id: "tx-84918230",
    type: "debit",
    category: "Land Tier / Rent",
    counterpart: "Bay City Land Co.",
    description: "Weekly Parcel Rent — Hollywood Boardwalk Parcel 4B",
    amount: 350,
    timestamp: "Yesterday 11:15 SLT",
    date: "2026-10-14 11:15 SLT",
    usd: "$1.41",
    status: "Settled",
    region: "Bay City — Hollywood",
  },
  {
    id: "tx-84890123",
    type: "debit",
    category: "Direct Payment",
    counterpart: "Kit Sandalwood",
    description: "Commission for Sculpted Light Rig and UV remapping",
    amount: 500,
    timestamp: "Sep 12 16:40 SLT",
    date: "2026-09-12 16:40 SLT",
    usd: "$2.01",
    status: "Settled",
    region: "Da Boom <110, 142, 28>",
  },
  {
    id: "tx-84872391",
    type: "credit",
    category: "Event Prize",
    counterpart: "Linden Lab Community",
    description: "First Place Prize — Sansara Community Build Jam",
    amount: 2500,
    timestamp: "Sep 10 18:00 SLT",
    date: "2026-09-10 18:00 SLT",
    usd: "$10.06",
    status: "Settled",
    region: "Ahern Welcome Hub",
  },
  {
    id: "tx-84851204",
    type: "debit",
    category: "Group Enrollment",
    counterpart: "Aurora Dance Crew",
    description: "Group Join Fee & Access Pass",
    amount: 99,
    timestamp: "Sep 08 09:20 SLT",
    date: "2026-09-08 09:20 SLT",
    usd: "$0.40",
    status: "Settled",
    region: "Sansara Ridge",
  },
  {
    id: "tx-84831092",
    type: "debit",
    category: "Texture Upload",
    counterpart: "Second Life Grid Asset Server",
    description: "Mesh and Texture Asset Upload Fee (4 textures)",
    amount: 40,
    timestamp: "Sep 05 15:10 SLT",
    date: "2026-09-05 15:10 SLT",
    usd: "$0.16",
    status: "Settled",
    region: "Da Boom",
  },
];

export default function Transactions() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Transactions") || "ALL";

  const [query, setQuery] = useState("");
  const balance =
    typeof state.lindenBalance === "number" ? state.lindenBalance : 4250;
  const [keypadConfig, setKeypadConfig] = useState(null);

  const filteredTx = TRANSACTIONS_DATA.filter((tx) => {
    if (curSub === "PAYMENTS" && tx.type !== "debit") return false;
    if (curSub === "RECEIPTS" && tx.type !== "credit") return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        tx.counterpart.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        tx.id.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openReceipt = (tx) => {
    actions.setDialog({
      icon: "receipt",
      kind: "ITEMIZED RECEIPT",
      title: `${
        tx.type === "credit" ? "Received" : "Paid"
      } L$ ${tx.amount.toLocaleString()}`,
      body: `${tx.category}: ${tx.description}`,
      meta: `Transaction ID: ${tx.id.toUpperCase()} · Counterpart: ${
        tx.counterpart
      } · Date: ${tx.date} · Rate: ~${tx.usd} USD · Status: ${tx.status}`,
      buttons: [
        {
          label: "VIEW PROFILE",
          pick: () => {
            actions.setChip(tx.counterpart);
            actions.setScreen("Profile");
          },
        },
        { label: "CLOSE", primary: true },
      ],
    });
  };

  const openExternalPortal = (url, label) => {
    if (typeof window !== "undefined" && typeof window.open === "function") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    actions.notify(label);
  };

  const openSendKeypad = () => {
    setKeypadConfig({
      title: "SEND LINDEN DOLLARS",
      subtitle: `Available Balance: L$ ${balance.toLocaleString()}`,
      systemCode: "FIN-01-SEND",
      initialValue: 100,
      presets: [50, 100, 250, 500],
      max: balance,
      onConfirm: (amt) => {
        if (balance >= amt) {
          actions.setLindenBalance((b) => Math.max(0, b - amt));
          actions.notify(`Sent L$ ${amt.toLocaleString()} to recipient`);
          setKeypadConfig(null);
        } else {
          actions.notify("Insufficient L$ balance");
        }
      },
      onCancel: () => setKeypadConfig(null),
    });
  };

  const buyLindenDollars = () => {
    actions.setDialog({
      icon: "banknote",
      kind: "LINDEX WEB PORTAL",
      title: "Buy Linden Dollars via LindeX",
      body: "Linden Dollar (L$) purchases are completed on the official Second Life LindeX web portal. Linkpoint never collects payment or card details in-app.",
      meta: `Destination: ${SECOND_LIFE_BUY_CURRENCY_URL} · Grid-scoped handoff (Second Life only)`,
      buttons: [
        {
          label: "OPEN LINDEX PORTAL",
          primary: true,
          pick: () =>
            openExternalPortal(
              SECOND_LIFE_BUY_CURRENCY_URL,
              "Opened official LindeX web portal"
            ),
        },
        { label: "CANCEL", dim: true },
      ],
    });
  };

  const openWebTransactionHistory = () => {
    actions.setDialog({
      icon: "receipt",
      kind: "ACCOUNT LEDGER",
      title: "Second Life Web Transaction History",
      body: "Full itemized L$ statements and land tier receipts are hosted on the official Second Life account portal.",
      meta: `Destination: ${SECOND_LIFE_TRANSACTION_HISTORY_URL}`,
      buttons: [
        {
          label: "OPEN WEB HISTORY",
          primary: true,
          pick: () =>
            openExternalPortal(
              SECOND_LIFE_TRANSACTION_HISTORY_URL,
              "Opened Second Life web transaction history"
            ),
        },
        { label: "CLOSE", dim: true },
      ],
    });
  };

  const sendLindenDollars = () => {
    actions.setDialog({
      icon: "send",
      kind: "TRANSFER FUNDS",
      title: "Send Linden Dollars",
      body: "Send money to a resident currently in region or choose custom amount:",
      meta: "Current Balance: L$ " + balance.toLocaleString(),
      buttons: [
        {
          label: "PAY NYX VAHER (L$ 100)",
          primary: true,
          pick: () => {
            if (balance >= 100) {
              actions.setLindenBalance((b) => Math.max(0, b - 100));
              actions.notify("Sent L$ 100 to Nyx Vaher");
            } else {
              actions.notify("Insufficient L$ balance");
            }
          },
        },
        {
          label: "PAY KIT SANDALWOOD (L$ 250)",
          pick: () => {
            if (balance >= 250) {
              actions.setLindenBalance((b) => Math.max(0, b - 250));
              actions.notify("Sent L$ 250 to Kit Sandalwood");
            } else {
              actions.notify("Insufficient L$ balance");
            }
          },
        },
        {
          label: "CUSTOM AMOUNT (KEYPAD)...",
          pick: () => openSendKeypad(),
        },
        { label: "CANCEL", dim: true },
      ],
    });
  };

  const totalCredit = TRANSACTIONS_DATA.filter(
    (tx) => tx.type === "credit"
  ).reduce((a, b) => a + b.amount, 0);
  const totalDebit = TRANSACTIONS_DATA.filter(
    (tx) => tx.type === "debit"
  ).reduce((a, b) => a + b.amount, 0);

  return (
    <ScreenContainer>
      {/* Balance Summary Hero Banner */}
      <SurfacePanel
        accent={V.ok}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: V.rs,
                background: V.surf2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: V.ok || "#22c55e",
                border: "1px solid " + V.outv,
                flexShrink: 0,
              }}
            >
              <Icon name="banknote" size={24} />
            </div>
            <div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".18em",
                  color: V.sec2 || V.pri,
                }}
              >
                [FIN-01-3829] CURRENT L$ BALANCE &amp; LINDEX
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-xlarge, 24px)",
                    lineHeight: "1.1",
                    family: t.dfont,
                  }),
                  color: V.ink,
                  marginTop: "2px",
                }}
              >
                L$ {balance.toLocaleString()}
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                  color: V.ink2,
                  marginTop: "2px",
                }}
              >
                L$ purchases and full statements open in the official Second
                Life web portal
              </div>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div
            style={{
              display: "flex",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              flexWrap: "wrap",
            }}
          >
            <ActionButton
              primary
              onClick={buyLindenDollars}
              aria-label="Buy Linden Dollars"
            >
              <Icon name="plus" size={14} />
              <span>BUY L$...</span>
            </ActionButton>

            <ActionButton
              onClick={sendLindenDollars}
              aria-label="Send Linden Dollars"
            >
              <Icon name="send" size={14} />
              <span>SEND L$...</span>
            </ActionButton>

            <ActionButton
              onClick={openWebTransactionHistory}
              aria-label="Open web transaction history"
            >
              <Icon name="globe" size={14} />
              <span>WEB HISTORY</span>
            </ActionButton>

            <ActionButton
              onClick={() =>
                actions.notify("Transaction history exported to CSV")
              }
              aria-label="Export transaction ledger"
            >
              <Icon name="download" size={14} />
              <span>EXPORT CSV</span>
            </ActionButton>
          </div>
        </div>

        {/* 30-Day Metrics Strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            borderTop: "1px solid " + V.outv,
            paddingTop: "10px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".14em",
                color: V.sec2 || V.pri,
              }}
            >
              [FIN-01-30D1]
            </div>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              30D EARNED
            </span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.2",
                  family: t.mfont || t.font,
                }),
                color: V.ok || "#22c55e",
              }}
            >
              +L$ {totalCredit.toLocaleString()}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".14em",
                color: V.sec2 || V.pri,
              }}
            >
              [FIN-01-30D2]
            </div>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              30D SPENT
            </span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.2",
                  family: t.mfont || t.font,
                }),
                color: V.warn || "#f59e0b",
              }}
            >
              -L$ {totalDebit.toLocaleString()}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".14em",
                color: V.sec2 || V.pri,
              }}
            >
              [FIN-01-FLOW]
            </div>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              NET CASH FLOW
            </span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.2",
                  family: t.mfont || t.font,
                }),
                color:
                  totalCredit >= totalDebit
                    ? V.ok || "#22c55e"
                    : V.err || "#dc2626",
              }}
            >
              {totalCredit >= totalDebit ? "+" : ""}L${" "}
              {(totalCredit - totalDebit).toLocaleString()}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".14em",
                color: V.sec2 || V.pri,
              }}
            >
              [FIN-01-CENS]
            </div>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              TRANSACTIONS
            </span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.2",
                  family: t.mfont || t.font,
                }),
                color: V.ink,
              }}
            >
              {TRANSACTIONS_DATA.length} records
            </span>
          </div>
        </div>
      </SurfacePanel>

      {/* Filter & Search Bar */}
      <SurfacePanel
        pad="6px 12px"
        style={{
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          minHeight: "44px",
        }}
      >
        <Icon name="search" size={16} style={{ color: V.ink2 }} />
        <FormInput
          type="text"
          placeholder="Search by counterpart, description, or TX ID..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            color: V.ink,
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1.4",
              family: t.font,
            }),
          }}
          aria-label="Search transactions"
        />
        {query && (
          <ActionButton
            compact
            onClick={() => setQuery("")}
            style={{
              background: "transparent",
              border: "none",
              color: V.ink2,
              cursor: "pointer",
              padding: `calc(${pad} * 0.35)`,
            }}
            aria-label="Clear search"
          >
            <Icon name="x" size={14} />
          </ActionButton>
        )}
      </SurfacePanel>

      {/* Itemized Transactions List */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK.gap ?? "8px",
        }}
      >
        {filteredTx.length === 0 ? (
          <div
            style={{
              padding: `calc(${pad} * 2)`,
              textAlign: "center",
              color: V.ink2,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-body, 13px)",
                lineHeight: "1.4",
                family: t.font,
              }),
            }}
          >
            No transaction records match your criteria.
          </div>
        ) : (
          filteredTx.map((tx) => {
            const isCredit = tx.type === "credit";
            return (
              <SurfacePanel
                key={tx.id}
                accent={isCredit ? V.ok : V.secText}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    <div
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: V.rs,
                        background: V.surf2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        color: isCredit
                          ? V.ok || "#22c55e"
                          : V.secText || "#f59e0b",
                        border: "1px solid " + V.outv,
                      }}
                    >
                      <Icon
                        name={isCredit ? "arrow-down-left" : "arrow-up-right"}
                        size={18}
                      />
                    </div>
                    <div>
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "700",
                            size: "var(--ktheme-font-size-micro, 10px)",
                            lineHeight: "1",
                            family: t.dfont,
                          }),
                          letterSpacing: ".14em",
                          color: V.sec2 || V.pri,
                        }}
                      >
                        [TXN-{tx.id.replace("tx-", "").slice(0, 6)}]
                      </div>
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "700",
                            size: "var(--ktheme-font-size-body, 13px)",
                            lineHeight: "1.2",
                            family: t.dfont,
                          }),
                          color: V.ink,
                          marginTop: "1px",
                        }}
                      >
                        {isCredit ? "Received" : "Paid"} L${" "}
                        {tx.amount.toLocaleString()}
                      </div>
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "400",
                            size: "var(--ktheme-font-size-small, 12px)",
                            lineHeight: "1.3",
                            family: t.font,
                          }),
                          color: V.ink2,
                          marginTop: "2px",
                        }}
                      >
                        {isCredit ? "From" : "To"}:{" "}
                        <span style={{ fontWeight: 600, color: V.ink }}>
                          {tx.counterpart}
                        </span>{" "}
                        · {tx.description}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                          alignItems: "center",
                          marginTop: "4px",
                        }}
                      >
                        <span
                          style={{
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.mfont || t.font,
                            }),
                            padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                            borderRadius: V.rs,
                            background: V.surf2,
                            color: V.ink2,
                            border: "1px solid " + V.outv,
                          }}
                        >
                          {tx.category}
                        </span>
                        <span
                          style={{
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.mfont || t.font,
                            }),
                            padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                            borderRadius: V.rs,
                            background: V.surf2,
                            color: V.ink2,
                            border: "1px solid " + V.outv,
                          }}
                        >
                          {tx.timestamp}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Amount Badge */}
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "700",
                          size: "var(--ktheme-font-size-medium, 14px)",
                          lineHeight: "1.2",
                          family: t.mfont || t.font,
                        }),
                        color: isCredit
                          ? V.ok || "#22c55e"
                          : V.secText || "#f59e0b",
                      }}
                    >
                      {isCredit ? "+" : "-"}L$ {tx.amount.toLocaleString()}
                    </div>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "400",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.2",
                          family: t.font,
                        }),
                        color: V.ink2,
                        marginTop: "2px",
                      }}
                    >
                      ≈ {tx.usd} USD
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div
                  style={{
                    display: "flex",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    borderTop: "1px solid " + V.outv,
                    paddingTop: "8px",
                    justifyContent: "flex-end",
                  }}
                >
                  <ActionButton
                    primary
                    onClick={() => openReceipt(tx)}
                    aria-label={`View receipt for ${tx.id}`}
                  >
                    <Icon name="receipt" size={13} />
                    <span>VIEW RECEIPT</span>
                  </ActionButton>

                  <ActionButton
                    onClick={() => {
                      actions.setChip(tx.counterpart);
                      actions.setScreen("Profile");
                    }}
                    aria-label={`View profile of ${tx.counterpart}`}
                  >
                    <Icon name="user" size={13} />
                    <span>PROFILE</span>
                  </ActionButton>
                </div>
              </SurfacePanel>
            );
          })
        )}
      </div>

      {/* Block-Matrix Numeric Keypad Modal */}
      {keypadConfig && <BlockKeypad {...keypadConfig} />}
    </ScreenContainer>
  );
}
