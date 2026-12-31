import { createContext, useContext, useMemo } from "react";
import { useAppState } from "../hooks/useAppState.js";

export const AppContext = createContext(null);
export const AppStateContext = createContext(null);
export const AppActionsContext = createContext(null);
export const InteractionContext = createContext(null);
export const SyncContext = createContext(null);

const EMPTY_INTERACTION = Object.freeze({
  flRect: {},
  hudPos: {},
  cHdg: 214,
  cPitch: 0,
  cDrag: false,
  joystickVector: { x: 0, y: 0 },
});

const EMPTY_SYNC = Object.freeze({
  lastSyncedAt: null,
});

export function AppProvider({ children }) {
  const { appState, interactionState, syncState, actions, T, D, navMode } =
    useAppState();

  const appStateValue = useMemo(
    () => ({ state: appState, T, D, navMode }),
    [appState, T, D, navMode]
  );

  return (
    <AppActionsContext.Provider value={actions}>
      <AppStateContext.Provider value={appStateValue}>
        <InteractionContext.Provider value={interactionState}>
          <SyncContext.Provider value={syncState}>
            {children}
          </SyncContext.Provider>
        </InteractionContext.Provider>
      </AppStateContext.Provider>
    </AppActionsContext.Provider>
  );
}

export function useAppStateContext() {
  const stateCtx = useContext(AppStateContext);
  const legacy = useContext(AppContext);
  if (stateCtx) return stateCtx;
  if (legacy) return legacy;
  throw new Error("useAppStateContext must be used inside <AppProvider>");
}

export function useOptionalAppState() {
  const stateCtx = useContext(AppStateContext);
  const legacy = useContext(AppContext);
  return stateCtx || legacy || null;
}

export function useAppActions() {
  const actionsCtx = useContext(AppActionsContext);
  const legacy = useContext(AppContext);
  if (actionsCtx) return actionsCtx;
  if (legacy) return legacy.actions;
  throw new Error("useAppActions must be used inside <AppProvider>");
}

export function useOptionalAppActions() {
  const actionsCtx = useContext(AppActionsContext);
  const legacy = useContext(AppContext);
  if (actionsCtx) return actionsCtx;
  if (legacy) return legacy.actions || {};
  return null;
}

export function useInteraction() {
  const interactionCtx = useContext(InteractionContext);
  const legacy = useContext(AppContext);
  const legacyState = legacy?.state;
  const legacyInteraction = useMemo(() => {
    if (!legacyState) return EMPTY_INTERACTION;
    return {
      flRect: legacyState.flRect || EMPTY_INTERACTION.flRect,
      hudPos: legacyState.hudPos || EMPTY_INTERACTION.hudPos,
      cHdg: legacyState.cHdg ?? EMPTY_INTERACTION.cHdg,
      cPitch: legacyState.cPitch ?? EMPTY_INTERACTION.cPitch,
      cDrag: legacyState.cDrag ?? EMPTY_INTERACTION.cDrag,
      joystickVector:
        legacyState.joystickVector || EMPTY_INTERACTION.joystickVector,
    };
  }, [legacyState]);
  if (interactionCtx) return interactionCtx;
  if (legacy) return legacyInteraction;
  throw new Error("useInteraction must be used inside <AppProvider>");
}

export function useSync() {
  const syncCtx = useContext(SyncContext);
  const legacy = useContext(AppContext);
  const lastSyncedAt = legacy?.state?.lastSyncedAt ?? EMPTY_SYNC.lastSyncedAt;
  const legacySync = useMemo(() => ({ lastSyncedAt }), [lastSyncedAt]);
  if (syncCtx) return syncCtx;
  if (legacy) return legacySync;
  throw new Error("useSync must be used inside <AppProvider>");
}

export function useApp() {
  const legacy = useContext(AppContext);
  const stateCtx = useContext(AppStateContext);
  const actionsCtx = useContext(AppActionsContext);
  const interactionCtx = useContext(InteractionContext);
  const syncCtx = useContext(SyncContext);

  const mergedState = useMemo(() => {
    if (!stateCtx) return null;
    return {
      ...stateCtx.state,
      ...(interactionCtx || EMPTY_INTERACTION),
      ...(syncCtx || EMPTY_SYNC),
    };
  }, [stateCtx, interactionCtx, syncCtx]);

  const merged = useMemo(() => {
    if (!stateCtx) return null;
    return {
      state: mergedState,
      actions: actionsCtx,
      T: stateCtx.T,
      D: stateCtx.D,
      navMode: stateCtx.navMode,
    };
  }, [stateCtx, mergedState, actionsCtx]);

  if (merged) return merged;
  if (legacy) return legacy;
  throw new Error("useApp must be used inside <AppProvider>");
}
