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
  const legacy = useContext(AppContext);
  const stateCtx = useContext(AppStateContext);
  if (legacy) return legacy;
  if (stateCtx) return stateCtx;
  throw new Error("useAppStateContext must be used inside <AppProvider>");
}

export function useOptionalAppState() {
  const legacy = useContext(AppContext);
  const stateCtx = useContext(AppStateContext);
  return legacy || stateCtx || null;
}

export function useAppActions() {
  const legacy = useContext(AppContext);
  const actionsCtx = useContext(AppActionsContext);
  if (legacy) return legacy.actions;
  if (actionsCtx) return actionsCtx;
  throw new Error("useAppActions must be used inside <AppProvider>");
}

export function useOptionalAppActions() {
  const legacy = useContext(AppContext);
  const actionsCtx = useContext(AppActionsContext);
  if (legacy) return legacy.actions || {};
  if (actionsCtx) return actionsCtx;
  return null;
}

export function useInteraction() {
  const legacy = useContext(AppContext);
  const interactionCtx = useContext(InteractionContext);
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
  if (legacy) return legacyInteraction;
  if (interactionCtx) return interactionCtx;
  throw new Error("useInteraction must be used inside <AppProvider>");
}

export function useSync() {
  const legacy = useContext(AppContext);
  const syncCtx = useContext(SyncContext);
  const lastSyncedAt = legacy?.state?.lastSyncedAt ?? EMPTY_SYNC.lastSyncedAt;
  const legacySync = useMemo(() => ({ lastSyncedAt }), [lastSyncedAt]);
  if (legacy) return legacySync;
  if (syncCtx) return syncCtx;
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
