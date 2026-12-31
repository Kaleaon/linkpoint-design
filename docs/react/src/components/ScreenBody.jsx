import { memo } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme, useThemeRuntime } from "../context/ThemeContext.jsx";
import {
  CSUB,
  EXTENDED_SCREEN_IDS,
  MORE_HUB_SCREEN_IDS,
  subView,
  setSub,
} from "../theme/constants.js";
import Header from "./Header.jsx";
import ParcelAudioBar from "./ParcelAudioBar.jsx";
import { shouldShowParcelAudioBarForScreen } from "../theme/declutterContracts.js";
import SegmentedTabs from "./SegmentedTabs.jsx";
import ChatTabUtilityActions from "./ChatTabUtilityActions.jsx";
import ChipRow from "./ChipRow.jsx";
import StateBlock, { GlobalErrorBoundary } from "./StateBlock.jsx";
import SplitDetail from "./SplitDetail.jsx";
import { SkeletonCardList } from "./Skeletons.jsx";
import { TabGroup, TabPanel } from "./TabGroup.jsx";
import Chat from "../screens/Chat.jsx";
import Radar from "../screens/Radar.jsx";
import Map from "../screens/Map.jsx";
import World3D, { World3DActionBar } from "../screens/World3D.jsx";
import Inventory from "../screens/Inventory.jsx";
import Profile from "../screens/Profile.jsx";
import Login from "../screens/Login.jsx";
import Search from "../screens/Search.jsx";
import OfflineGrid from "../screens/OfflineGrid.jsx";
import GridConsole from "../screens/GridConsole.jsx";
import Outfits from "../screens/Outfits.jsx";
import Parcel from "../screens/Parcel.jsx";
import Objects from "../screens/Objects.jsx";
import Transactions from "../screens/Transactions.jsx";
import MuteList from "../screens/MuteList.jsx";
import Teleport from "../screens/Teleport.jsx";
import Friends from "../screens/Friends.jsx";
import Groups from "../screens/Groups.jsx";
import Notices from "../screens/Notices.jsx";
import Settings from "../screens/Settings.jsx";
import Cache from "../screens/Cache.jsx";
import Diagnostics from "../screens/Diagnostics.jsx";
import MoreHub from "../screens/MoreHub.jsx";
import ContactsScreen from "../screens/ContactsScreen.jsx";
import AssetBlacklist from "../screens/AssetBlacklist.jsx";
import Destinations from "../screens/Destinations.jsx";
import RoutinesAndRules from "../screens/RoutinesAndRules.jsx";
import Gestures from "../screens/Gestures.jsx";
import AssetUpload from "../screens/AssetUpload.jsx";
import Controls from "../screens/Controls.jsx";
import Sound from "../screens/Sound.jsx";
import Calendar from "../screens/Calendar.jsx";
import McpAgent from "../screens/McpAgent.jsx";
import HelpGridStatus from "../screens/HelpGridStatus.jsx";
import ReportAbuse from "../screens/ReportAbuse.jsx";
import DeveloperSettings from "../screens/DeveloperSettings.jsx";

// Ported from the big content column inside `shellStyle` (headers -> segTabs
// -> chips -> the 22 screens' bodies + More hub), plus the split-view detail
// pane that sits beside it on tablet/foldable devices.
function ScreenBody({ as = "main" } = {}) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V } = useTheme();
  const { norm, scr } = useThemeRuntime();

  const isLoading = state?.cond === "loading";
  const curSub = subView(state, scr);

  const customLoadingScreen = ["Inventory", "Search"].includes(scr);

  const subs = CSUB[scr] || [];
  const activeSubIndex = subs.findIndex(([label]) => label === curSub);
  const hasSubTabs = norm && subs.length > 0 && scr !== "3D View";

  const handleSubSelect = (index) => {
    if (subs[index]) {
      setSub(actions, scr, subs[index][0]);
    }
  };

  const isMoreSubScreen =
    MORE_HUB_SCREEN_IDS.includes(scr) || EXTENDED_SCREEN_IDS.includes(scr);
  const returnTab =
    state?.lastPrimaryTab && state.lastPrimaryTab !== scr
      ? state.lastPrimaryTab
      : null;
  const subScreenBack = isMoreSubScreen
    ? {
        label: "Back to More",
        onBack: () => actions?.setScreen?.("More"),
        returnTab,
        onReturnTab: returnTab ? () => actions?.setScreen?.(returnTab) : null,
      }
    : null;

  const isMainLandmark = as === "main";
  const ContainerTag = as || "main";

  const contentLayoutStyle = {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
  };

  const panelBodyStyle = {
    flex: 1,
    minHeight: 0,
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
  };

  const headerAndChrome = (
    <>
      <Header subScreenBack={subScreenBack} />
      <SegmentedTabs
        trailingSlot={
          norm && scr === "Chat" ? (
            <ChatTabUtilityActions curSub={curSub} />
          ) : null
        }
      />
      <ChipRow />
      {norm &&
        scr !== "Login" &&
        shouldShowParcelAudioBarForScreen({
          screen: scr,
          parcelAudio: state?.parcelAudio,
          voice: state?.voice,
          voiceSessionState: state?.voiceSessionState,
        }) && (
          <div
            style={{
              flex: "none",
              padding: "4px 12px 4px",
            }}
          >
            <ParcelAudioBar compact={state?.device === "flip"} />
          </div>
        )}
    </>
  );

  const screenContent = (
    <GlobalErrorBoundary
      ink2={V.ink2}
      onReset={() => actions.setCond && actions.setCond("normal")}
    >
      {isLoading && !customLoadingScreen && scr !== "Login" && (
        <SkeletonCardList style={{ minHeight: "320px" }} />
      )}
      {!isLoading && norm && scr === "Chat" && <Chat />}
      {!isLoading && norm && scr === "Radar" && <Radar />}
      {!isLoading && norm && scr === "Map" && <Map />}
      {!isLoading && norm && scr === "3D View" && (
        <>
          <World3D />
          <World3DActionBar />
        </>
      )}
      {norm && scr === "Inventory" && <Inventory />}
      {!isLoading && norm && scr === "Profile" && <Profile />}
      {!isLoading && norm && scr === "Outfits" && <Outfits />}
      {!isLoading && norm && scr === "Parcel" && <Parcel />}
      {!isLoading && norm && scr === "Objects" && <Objects />}
      {!isLoading && norm && scr === "Transactions" && <Transactions />}
      {!isLoading && norm && scr === "Mute List" && <MuteList />}
      {!isLoading && norm && scr === "Teleport" && <Teleport />}
      {!isLoading && norm && scr === "Friends" && <Friends />}
      {!isLoading && norm && scr === "Groups" && <Groups />}
      {!isLoading && norm && scr === "Notices" && <Notices />}
      {!isLoading && norm && scr === "Settings" && <Settings />}
      {!isLoading && norm && scr === "Cache" && <Cache />}
      {!isLoading && norm && scr === "Diagnostics" && <Diagnostics />}
      {!isLoading && norm && scr === "Offline Grid" && <OfflineGrid />}
      {!isLoading && norm && scr === "Grid Console" && <GridConsole />}
      {!isLoading && norm && scr === "More" && <MoreHub />}
      {!isLoading && norm && scr === "ContactsScreen" && <ContactsScreen />}
      {!isLoading && norm && scr === "ASSET_BLACKLIST" && <AssetBlacklist />}
      {!isLoading && norm && scr === "DESTINATIONS" && <Destinations />}
      {!isLoading && norm && scr === "RoutinesAndRulesScreen" && (
        <RoutinesAndRules />
      )}
      {!isLoading && norm && scr === "GESTURES" && <Gestures />}
      {!isLoading && norm && scr === "ASSET_UPLOAD" && <AssetUpload />}
      {!isLoading && norm && scr === "CONTROLS" && <Controls />}
      {!isLoading && norm && scr === "SOUND" && <Sound />}
      {!isLoading && norm && scr === "CALENDAR" && <Calendar />}
      {!isLoading && norm && scr === "MCP_AGENT" && <McpAgent />}
      {!isLoading && norm && scr === "HELP_GRID_STATUS" && <HelpGridStatus />}
      {!isLoading && norm && scr === "REPORT_ABUSE" && <ReportAbuse />}
      {!isLoading && norm && scr === "DEVELOPER_SETTINGS" && (
        <DeveloperSettings />
      )}
      {scr === "Login" && <Login />}
      {norm && scr === "Search" && <Search />}
      {!norm && <StateBlock />}
    </GlobalErrorBoundary>
  );

  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        display: "flex",
        position: "relative",
      }}
    >
      <ContainerTag
        id={isMainLandmark ? "main-content" : undefined}
        tabIndex={isMainLandmark ? -1 : undefined}
        aria-label={isMainLandmark ? "Main Content" : undefined}
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {hasSubTabs ? (
          <TabGroup
            activeIndex={activeSubIndex >= 0 ? activeSubIndex : 0}
            onSelect={handleSubSelect}
            id="subnav"
            style={contentLayoutStyle}
          >
            {headerAndChrome}
            <TabPanel
              index={activeSubIndex >= 0 ? activeSubIndex : 0}
              style={panelBodyStyle}
            >
              {screenContent}
            </TabPanel>
          </TabGroup>
        ) : (
          <div style={contentLayoutStyle}>
            {headerAndChrome}
            <div style={panelBodyStyle}>{screenContent}</div>
          </div>
        )}
      </ContainerTag>
      <SplitDetail
        sidePaneVisible={Boolean(state?.sidePaneVisible)}
        onToggleSidePane={actions?.toggleSidePaneVisible}
      />
    </div>
  );
}

export default memo(ScreenBody);
