import { useEffect, useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import Icon from "../components/Icon.jsx";
import FormField from "../components/FormField.jsx";
import FormInput from "../components/FormInput.jsx";
import Heading from "../components/Heading.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import StatusBanner from "../components/StatusBanner.jsx";

export default function OfflineGrid() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();

  const isRunning = state.offlineRunning !== false;
  const userFullName =
    ((state.offlineUser && state.offlineUser.firstName) || "Jane") +
    " " +
    ((state.offlineUser && state.offlineUser.lastName) || "Doe");
  const cacheSize = state.offlineCacheSize || 1024;
  const gaugePercent = Math.min(100, Math.max(5, (cacheSize / 100000) * 100));
  const [accountErrors, setAccountErrors] = useState({
    firstName: "",
    lastName: "",
    password: "",
  });

  const handleSaveAccount = () => {
    const nextErrors = {
      firstName: !(state.offlineAccountFirstName ?? "").trim()
        ? "First name is required."
        : "",
      lastName: !(state.offlineAccountLastName ?? "").trim()
        ? "Last name is required."
        : "",
      password: !(state.offlineAccountPassword || "").trim()
        ? "Local password is required."
        : "",
    };
    if (nextErrors.firstName || nextErrors.lastName || nextErrors.password) {
      setAccountErrors(nextErrors);
      return;
    }
    setAccountErrors({ firstName: "", lastName: "", password: "" });
    actions.saveOfflineAccount();
  };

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
    } else {
      setAccountErrors({ firstName: "", lastName: "", password: "" });
      if (offlineModalTriggerRef.current) {
        const t = offlineModalTriggerRef.current;
        offlineModalTriggerRef.current = null;
        if (t && typeof t.focus === "function" && document.contains(t))
          t.focus();
      }
    }
  }, [state.offlineAccountModal]);

  return (
    <ScreenContainer padding="16px" gap={LK?.gap ?? "14px"}>
      <SurfacePanel pad="14px">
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
          <ActionButton
            variant="primary"
            label="Toggle grid status"
            onClick={actions.toggleOfflineGrid}
            style={{
              padding: `calc(${pad} * 0.65) ${pad}`,
              letterSpacing: ".14em",
            }}
          >
            {isRunning ? "STOP GRID" : "START GRID"}
          </ActionButton>
        </div>
        <div
          style={{
            marginTop: "12px",
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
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
      </SurfacePanel>

      <StatusBanner
        id="offline-recovery-banner"
        variant="panel"
        align="left"
        severity={state.recoveryState === "failed" ? "error" : "status"}
        active={state.recoveryState !== "idle" || !isRunning}
        title="AUTOMATED RECOVERY & AUTO-RECONNECTION"
        badge={
          state.recoveryState === "reconnecting"
            ? `RECONNECTING · ATTEMPT ${state.reconnectAttempts || 1} OF 5`
            : state.recoveryState === "detecting"
              ? "DETECTING DISCONNECT..."
              : state.recoveryState === "recovered"
                ? "RECONNECTED"
                : state.recoveryState === "failed"
                  ? "RECOVERY FAILED"
                  : state.recoveryState === "stopped"
                    ? "STOPPED"
                    : state.recoveryState === "cancelled"
                      ? "CANCELLED"
                      : !isRunning
                        ? "STOPPED"
                        : "IDLE"
        }
        badgeStyle={{
          padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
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
                : state.recoveryState === "stopped" ||
                    state.recoveryState === "cancelled"
                  ? V.surf
                  : V.warn || "#FFC107",
          color:
            state.recoveryState === "recovered"
              ? V.onpriC
              : state.recoveryState === "failed"
                ? V.onerr || "var(--ktheme-onerr, #fff)"
                : state.recoveryState === "stopped" ||
                    state.recoveryState === "cancelled"
                  ? V.ink2
                  : V.onwarn || "var(--ktheme-onwarn, #1F1F1F)",
        }}
        message={
          state.recoveryState === "reconnecting"
            ? `Attempt ${
                state.reconnectAttempts || 1
              } of 5 to reach 127.0.0.1:9000. Next retry in ${Math.round(
                (state.nextRetryDelay || 1000) / 1000
              )}s...`
            : state.recoveryState === "detecting"
              ? "Local server dropped unexpectedly. Starting background reconnection..."
              : state.recoveryState === "recovered"
                ? "Reconnected to the local OpenSim server at 127.0.0.1:9000."
                : state.recoveryState === "failed"
                  ? "Unable to reconnect after 5 attempts. The local server is unreachable. Try reconnecting manually."
                  : state.recoveryState === "stopped" ||
                      (!isRunning && state.recoveryState === "idle")
                    ? "Local server stopped. Background health checks and auto-reconnection are paused."
                    : state.recoveryState === "cancelled"
                      ? "Auto-reconnection cancelled. Background health checks are paused until you start the server or retry manually."
                      : "Grid listener active. Auto-recovery system standing by."
        }
        actions={
          <div
            style={{
              display: "flex",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              marginTop: "4px",
            }}
          >
            <ActionButton
              variant="primary"
              flex={1}
              label="Retry Reconnection"
              onClick={actions.retryReconnection}
              style={{
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                letterSpacing: ".12em",
              }}
            >
              <Icon name="refresh-cw" size={14} />
              RETRY RECONNECTION NOW
            </ActionButton>
            {(state.recoveryState === "detecting" ||
              state.recoveryState === "reconnecting") && (
              <ActionButton
                label="Cancel Recovery"
                onClick={actions.cancelRecovery}
                style={{ padding: `0 ${pad}` }}
              >
                CANCEL
              </ActionButton>
            )}
          </div>
        }
      >
        <div
          style={{
            height: "6px",
            borderRadius: V.rs,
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
                      : state.recoveryState === "stopped" ||
                          state.recoveryState === "cancelled" ||
                          (!isRunning && state.recoveryState === "idle")
                        ? "0%"
                        : "20%",
              height: "100%",
              background:
                state.recoveryState === "failed" ? V.err || "#FF6C6C" : V.pri,
              transition: "width 0.3s ease",
            }}
          />
        </div>
      </StatusBanner>

      {state.offlineAccountModal && (
        <SurfacePanel accent={V.pri} pad="14px" tone="elevated">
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
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <FormField
              label="FIRST NAME"
              autoComplete="given-name"
              required
              error={accountErrors.firstName || undefined}
            >
              <FormInput
                aria-label="FIRST NAME"
                value={state.offlineAccountFirstName ?? ""}
                onChange={(e) => {
                  if (accountErrors.firstName) {
                    setAccountErrors((prev) => ({ ...prev, firstName: "" }));
                  }
                  actions.setOfflineAccountFirstName(e.target.value);
                }}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "44px",
                  padding: `0 calc(${pad} * 0.65)`,
                  border:
                    "1px solid " + (accountErrors.firstName ? V.err : V.outv),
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
            <FormField
              label="LAST NAME"
              autoComplete="family-name"
              required
              error={accountErrors.lastName || undefined}
            >
              <FormInput
                aria-label="LAST NAME"
                value={state.offlineAccountLastName ?? ""}
                onChange={(e) => {
                  if (accountErrors.lastName) {
                    setAccountErrors((prev) => ({ ...prev, lastName: "" }));
                  }
                  actions.setOfflineAccountLastName(e.target.value);
                }}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "44px",
                  padding: `0 calc(${pad} * 0.65)`,
                  border:
                    "1px solid " + (accountErrors.lastName ? V.err : V.outv),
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
            <FormField
              label="LOCAL PASSWORD"
              autoComplete="new-password"
              required
              error={accountErrors.password || undefined}
            >
              <FormInput
                type="password"
                aria-label="LOCAL PASSWORD"
                value={state.offlineAccountPassword || ""}
                onChange={(e) => {
                  if (accountErrors.password) {
                    setAccountErrors((prev) => ({ ...prev, password: "" }));
                  }
                  actions.setOfflineAccountPassword(e.target.value);
                }}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "44px",
                  padding: `0 calc(${pad} * 0.65)`,
                  border:
                    "1px solid " + (accountErrors.password ? V.err : V.outv),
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
            <div
              style={{
                display: "flex",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                marginTop: "6px",
              }}
            >
              <ActionButton
                variant="primary"
                flex={1}
                label="Save account"
                onClick={handleSaveAccount}
                style={{ letterSpacing: ".16em" }}
              >
                SAVE ACCOUNT
              </ActionButton>
              <ActionButton
                flex={1}
                label="Cancel modal"
                onClick={() => actions.setOfflineAccountModal(false)}
              >
                CANCEL
              </ActionButton>
            </div>
          </div>
        </SurfacePanel>
      )}

      <SurfacePanel pad="14px">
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
            padding: pad,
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
        <ActionButton
          fullWidth
          label="Import OAR"
          onClick={actions.importOarBackup}
          style={{
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            letterSpacing: ".16em",
          }}
        >
          <Icon name="download-cloud" size={16} />
          IMPORT OAR BACKUP
        </ActionButton>
      </SurfacePanel>

      <SurfacePanel pad="14px">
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
        <div
          style={{
            display: "flex",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            marginBottom: "10px",
          }}
        >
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
              padding: `0 calc(${pad} * 0.65)`,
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
              padding: `0 calc(${pad} * 0.65)`,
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
          <ActionButton
            variant="primary"
            label="Add local asset"
            onClick={actions.addLocalAsset}
            style={{ padding: `0 ${pad}`, letterSpacing: ".12em" }}
          >
            ADD
          </ActionButton>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          {(state.localAssets || []).map((ast) => (
            <div
              key={ast.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: `calc(${pad} * 0.65)`,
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
              <ActionButton
                compact
                label="Upload to SL"
                onClick={() =>
                  actions.notify(
                    "Uploading " +
                      ast.name +
                      " (" +
                      ast.uuid +
                      ") to SL Grid..."
                  )
                }
                style={{
                  padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".12em",
                }}
              >
                UPLOAD TO SL
              </ActionButton>
            </div>
          ))}
        </div>
      </SurfacePanel>

      <SurfacePanel pad="14px">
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
        <FormInput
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
            borderRadius: V.rs,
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
              borderRadius: V.rs,
            }}
          />
        </div>
        <ActionButton
          variant="danger"
          fullWidth
          label="Clear cache"
          onClick={actions.clearOfflineCache}
          style={{ letterSpacing: ".14em" }}
        >
          CLEAR OFFLINE CACHE
        </ActionButton>
      </SurfacePanel>
    </ScreenContainer>
  );
}
