import React, { useEffect, useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import Icon from "../components/Icon.jsx";
import FormField from "../components/FormField.jsx";
import FormInput from "../components/FormInput.jsx";
import Heading from "../components/Heading.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export default function OfflineGrid() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();

  const isRunning = state.offlineRunning !== false;
  const userFullName =
    ((state.offlineUser && state.offlineUser.firstName) || "Jane") +
    " " +
    ((state.offlineUser && state.offlineUser.lastName) || "Doe");
  const cacheSize = state.offlineCacheSize || 1024;
  const gaugePercent = Math.min(100, Math.max(5, (cacheSize / 100000) * 100));

  // D77: Escape closes the offline account modal — the AccessibleDialogPortal
  // pattern (capture-phase window keydown, "Escape" || "Esc"), gated on the
  // modal being open. Vanilla's dialogEscapeKeyDown covers the same modal.
  useEffect(() => {
    if (!state.offlineAccountModal) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        e.stopPropagation();
        actions.setOfflineAccountModal(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [state.offlineAccountModal, actions.setOfflineAccountModal]);

  // D87: return focus to the ACCOUNT SETUP trigger when the offline account
  // modal closes — the vanilla dialogFocusSync modal branch (D78) does this;
  // React had no equivalent, so SAVE/CANCEL/Escape dropped focus to body.
  // Inline panel, so no trap and no initial-focus move (D77/D78 reasons);
  // the skill's useRestoreFocus pattern, plus the D78 document.contains
  // guard so a trigger that unmounted while the modal was open is left alone.
  const offlineModalTriggerRef = useRef(null);
  useEffect(() => {
    if (state.offlineAccountModal) {
      offlineModalTriggerRef.current = document.activeElement;
    } else if (offlineModalTriggerRef.current) {
      const t = offlineModalTriggerRef.current;
      offlineModalTriggerRef.current = null;
      if (t && typeof t.focus === "function" && document.contains(t)) t.focus();
    }
  }, [state.offlineAccountModal]);

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      <div
        style={{
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf,
          padding: "14px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <Heading
              level={2}
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".22em",
                color: V.pri,
              }}
            >
              LOCAL GRID ENGINE
            </Heading>
            <Heading
              level={3}
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-base, 15px)",
                  lineHeight: "1.3",
                  family: t.dfont,
                }),
                marginTop: "4px",
                color: V.ink,
              }}
            >
              OpenSim Local Server
            </Heading>
          </div>
          <div
            onClick={actions.toggleOfflineGrid}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.toggleOfflineGrid();
              }
            }}
            style={{
              padding: "8px 14px",
              borderRadius: V.rs,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".14em",
              cursor: "pointer",
              background: V.pri,
              color: V.onpri,
            }}
            role="button"
            aria-label="Toggle grid status"
            tabIndex={0}
          >
            {isRunning ? "STOP GRID" : "START GRID"}
          </div>
        </div>
        <div
          style={{
            marginTop: "12px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <div
            style={{
              padding: "4px 8px",
              borderRadius: V.rs,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              background: isRunning ? V.priC : V.surf2,
              color: isRunning ? V.onpriC : V.err,
            }}
          >
            {isRunning ? "ONLINE · 127.0.0.1:9000" : "OFFLINE · Server stopped"}
          </div>
          <div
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
            User: {userFullName}
          </div>
          <div
            onClick={() => actions.setOfflineAccountModal(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.setOfflineAccountModal(true);
              }
            }}
            style={{
              marginLeft: "auto",
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".12em",
              color: V.pri,
              cursor: "pointer",
              textDecoration: "underline",
            }}
            role="button"
            aria-label="Account setup"
            tabIndex={0}
          >
            ACCOUNT SETUP
          </div>
        </div>
      </div>

      {(state.recoveryState !== "idle" || !isRunning) && (
        <div
          style={{
            border:
              "1px solid " +
              (state.recoveryState === "failed" ? V.err || "#FF6C6C" : V.pri),
            borderRadius: V.rs,
            background: V.surf2,
            padding: "14px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".18em",
                color: V.pri,
              }}
            >
              AUTOMATED RECOVERY & AUTO-RECONNECTION
            </div>
            <div
              style={{
                padding: "4px 8px",
                borderRadius: V.rs,
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                background:
                  state.recoveryState === "recovered"
                    ? V.priC
                    : state.recoveryState === "failed"
                      ? V.err || "#FF6C6C"
                      : V.warn || "#FFC107",
                color:
                  state.recoveryState === "recovered"
                    ? V.onpriC
                    : state.recoveryState === "failed"
                      ? V.onerr || "var(--onerr, #fff)"
                      : V.onwarn || "var(--onwarn, #1F1F1F)",
              }}
            >
              {state.recoveryState === "reconnecting"
                ? `RECONNECTING · ATTEMPT #${state.reconnectAttempts || 1}`
                : state.recoveryState === "detecting"
                  ? "DETECTING DISCONNECT..."
                  : state.recoveryState === "recovered"
                    ? "RECONNECTED"
                    : state.recoveryState === "failed"
                      ? "RECOVERY FAILED"
                      : "IDLE"}
            </div>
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
            {state.recoveryState === "reconnecting"
              ? `Background backoff retry active. Pinging 127.0.0.1:9000 (Next retry in ${Math.round(
                  (state.nextRetryDelay || 1000) / 1000
                )}s)...`
              : state.recoveryState === "detecting"
                ? "Local server dropped. Initiating background exponential backoff recovery pipeline..."
                : state.recoveryState === "failed"
                  ? "Exponential backoff limit reached. Server unreachable. Manual reconnection required."
                  : "Grid listener active. Auto-recovery system standing by."}
          </div>

          <div
            style={{
              height: "6px",
              borderRadius: "3px",
              background: V.bg,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width:
                  state.recoveryState === "reconnecting"
                    ? `${Math.min(100, (state.reconnectAttempts / 5) * 100)}%`
                    : state.recoveryState === "recovered"
                      ? "100%"
                      : state.recoveryState === "failed"
                        ? "100%"
                        : "20%",
                height: "100%",
                background:
                  state.recoveryState === "failed" ? V.err || "#FF6C6C" : V.pri,
                transition: "width 0.3s ease",
              }}
            />
          </div>

          <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
            <div
              onClick={() => {
                if (!isRunning) actions.toggleOfflineGrid();
                actions.attemptReconnection(1);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (!isRunning) actions.toggleOfflineGrid();
                  actions.attemptReconnection(1);
                }
              }}
              style={{
                flex: 1,
                height: "44px",
                borderRadius: V.rs,
                background: V.pri,
                color: V.onpri,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".12em",
                cursor: "pointer",
              }}
              role="button"
              aria-label="Retry Reconnection"
              tabIndex={0}
            >
              <Icon name="refresh-cw" size={14} />
              RETRY RECONNECTION NOW
            </div>
            {state.recoveryState !== "idle" && (
              <div
                onClick={actions.cancelRecovery}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.cancelRecovery();
                  }
                }}
                style={{
                  padding: "0 12px",
                  height: "44px",
                  borderRadius: V.rs,
                  border: "1px solid " + V.outv,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink2,
                  cursor: "pointer",
                }}
                role="button"
                aria-label="Cancel Recovery"
                tabIndex={0}
              >
                CANCEL
              </div>
            )}
          </div>
        </div>
      )}

      {state.offlineAccountModal && (
        <div
          style={{
            border: "1px solid " + V.pri,
            borderRadius: V.rs,
            background: V.surf2,
            padding: "14px",
          }}
        >
          <Heading
            level={3}
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".18em",
              color: V.pri,
              marginBottom: "10px",
            }}
          >
            FIRST-TIME ACCOUNT SETUP
          </Heading>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <FormField label="FIRST NAME">
              <FormInput
                value={state.offlineAccountFirstName || "Jane"}
                onChange={(e) =>
                  actions.setOfflineAccountFirstName(e.target.value)
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "44px",
                  padding: "0 8px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.bg,
                  color: V.ink,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              />
            </FormField>
            <FormField label="LAST NAME">
              <FormInput
                value={state.offlineAccountLastName || "Doe"}
                onChange={(e) =>
                  actions.setOfflineAccountLastName(e.target.value)
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "44px",
                  padding: "0 8px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.bg,
                  color: V.ink,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              />
            </FormField>
            <FormField label="LOCAL PASSWORD">
              <FormInput
                type="password"
                value={state.offlineAccountPassword || ""}
                onChange={(e) =>
                  actions.setOfflineAccountPassword(e.target.value)
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "44px",
                  padding: "0 8px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.bg,
                  color: V.ink,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              />
            </FormField>
            <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
              <div
                onClick={actions.saveOfflineAccount}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.saveOfflineAccount();
                  }
                }}
                style={{
                  flex: 1,
                  height: "44px",
                  borderRadius: V.rs,
                  background: V.pri,
                  color: V.onpri,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".16em",
                  cursor: "pointer",
                }}
                role="button"
                aria-label="Save account"
                tabIndex={0}
              >
                SAVE ACCOUNT
              </div>
              <div
                onClick={() => actions.setOfflineAccountModal(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.setOfflineAccountModal(false);
                  }
                }}
                style={{
                  flex: 1,
                  height: "44px",
                  borderRadius: V.rs,
                  border: "1px solid " + V.outv,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink2,
                  cursor: "pointer",
                }}
                role="button"
                aria-label="Cancel modal"
                tabIndex={0}
              >
                CANCEL
              </div>
            </div>
          </div>
        </div>
      )}

      <div
        style={{
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf,
          padding: "14px",
        }}
      >
        <Heading
          level={2}
          style={{
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".22em",
            color: V.pri,
            marginBottom: "8px",
          }}
        >
          OAR REGION BACKUP IMPORTER
        </Heading>
        <div
          style={{
            border: "1px dashed " + V.outv,
            borderRadius: V.rs,
            padding: "12px",
            textAlign: "center",
            background: V.bg,
            marginBottom: "10px",
          }}
        >
          <Icon name="file-up" size={20} />
          <div
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.3",
                family: t.font,
              }),
              marginTop: "4px",
            }}
          >
            {state.oarFile || "A1_Grid_Region_v2.oar"}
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
              marginTop: "2px",
            }}
          >
            Region: {state.oarRegionName || "Welcome Island"} · Loc: &lt;
            {state.oarCoords || "1000, 1000"}&gt; · {state.oarPrims || 1420}{" "}
            prims
          </div>
        </div>
        <div
          onClick={actions.importOarBackup}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.importOarBackup();
            }
          }}
          style={{
            height: "44px",
            borderRadius: V.rs,
            border: "1px solid " + V.outv,
            background: V.surf2,
            color: V.pri,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "6px",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".16em",
            cursor: "pointer",
          }}
          role="button"
          aria-label="Import OAR"
          tabIndex={0}
        >
          <Icon name="download-cloud" size={16} />
          IMPORT OAR BACKUP
        </div>
      </div>

      <div
        style={{
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf,
          padding: "14px",
        }}
      >
        <Heading
          level={2}
          style={{
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".22em",
            color: V.pri,
            marginBottom: "8px",
          }}
        >
          LOCAL ASSET & SL UPLOAD CENTER
        </Heading>
        <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
          <FormInput
            aria-label="Asset title"
            value={state.assetName || ""}
            onChange={(e) => actions.setAssetName(e.target.value)}
            placeholder="Asset title..."
            style={{
              flex: 2,
              minWidth: "0",
              boxSizing: "border-box",
              height: "44px",
              padding: "0 8px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.bg,
              color: V.ink,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
            }}
          />
          <FormInput
            aria-label="Asset type"
            value={state.assetType || "Texture"}
            onChange={(e) => actions.setAssetType(e.target.value)}
            placeholder="Type..."
            style={{
              flex: 1,
              minWidth: "0",
              boxSizing: "border-box",
              height: "44px",
              padding: "0 8px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.bg,
              color: V.ink,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
            }}
          />
          <div
            onClick={actions.addLocalAsset}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.addLocalAsset();
              }
            }}
            style={{
              padding: "0 12px",
              height: "44px",
              borderRadius: V.rs,
              background: V.pri,
              color: V.onpri,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".12em",
              cursor: "pointer",
            }}
            role="button"
            aria-label="Add local asset"
            tabIndex={0}
          >
            ADD
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          {(state.localAssets || []).map((ast) => (
            <div
              key={ast.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "8px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.bg,
              }}
            >
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.2",
                      family: t.font,
                    }),
                  }}
                >
                  {ast.name}{" "}
                  <span style={{ fontWeight: 400, color: V.ink2 }}>
                    ({ast.type})
                  </span>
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
                  UUID: {ast.uuid} · {ast.size}
                </div>
              </div>
              <div
                onClick={() =>
                  actions.notify(
                    "Uploading " +
                      ast.name +
                      " (" +
                      ast.uuid +
                      ") to SL Grid..."
                  )
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.notify(
                      "Uploading " +
                        ast.name +
                        " (" +
                        ast.uuid +
                        ") to SL Grid..."
                    );
                  }
                }}
                style={{
                  padding: "5px 9px",
                  borderRadius: V.rs,
                  border: "1px solid " + V.outv,
                  background: V.surf2,
                  color: V.pri,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".12em",
                  cursor: "pointer",
                }}
                role="button"
                aria-label="Upload to SL"
                tabIndex={0}
              >
                UPLOAD TO SL
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf,
          padding: "14px",
        }}
      >
        <Heading
          level={2}
          style={{
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".22em",
            color: V.pri,
            marginBottom: "8px",
          }}
        >
          STORAGE & CACHE SIZING MANAGER
        </Heading>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "6px",
          }}
        >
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
            Cache Allocation:
          </span>
          <span
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.pri,
            }}
          >
            {cacheSize} MB
          </span>
        </div>
        <input
          type="range"
          aria-label="Cache Allocation"
          min="256"
          max="100000"
          value={cacheSize}
          onChange={(e) =>
            actions.setOfflineCacheSize(parseInt(e.target.value, 10) || 256)
          }
          style={{ width: "100%", marginBottom: "10px" }}
        />
        <div
          style={{
            height: "8px",
            borderRadius: "4px",
            background: V.bg,
            overflow: "hidden",
            marginBottom: "10px",
            border: "1px solid " + V.outv,
          }}
        >
          <div
            style={{
              width: gaugePercent + "%",
              height: "100%",
              background: V.pri,
              borderRadius: "4px",
            }}
          />
        </div>
        <div
          onClick={actions.clearOfflineCache}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.clearOfflineCache();
            }
          }}
          style={{
            height: "44px",
            borderRadius: V.rs,
            border: "1px solid " + V.outv,
            background: V.surf2,
            color: V.err,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".14em",
            cursor: "pointer",
          }}
          role="button"
          aria-label="Clear cache"
          tabIndex={0}
        >
          CLEAR OFFLINE CACHE
        </div>
      </div>
    </div>
  );
}
