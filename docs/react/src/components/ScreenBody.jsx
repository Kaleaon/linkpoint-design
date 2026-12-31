import { Suspense, lazy } from "react";
import { useApp } from "../context/AppContext.jsx";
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
import { shouldShowParcelAudioBar } from "../theme/declutterContracts.js";
import SegmentedTabs from "./SegmentedTabs.jsx";
import ChatTabUtilityActions from "./ChatTabUtilityActions.jsx";
import ChipRow from "./ChipRow.jsx";
import StateBlock, { GlobalErrorBoundary } from "./StateBlock.jsx";
import SplitDetail from "./SplitDetail.jsx";
import { SkeletonCardList } from "./Skeletons.jsx";
import { TabGroup, TabPanel } from "./TabGroup.jsx";
import Chat from "../screens/Chat.jsx";

const loadWorld3D = () => import("../screens/World3D.jsx");
const Radar = lazy(() => import("../screens/Radar.jsx"));
const Map = lazy(() => import("../screens/Map.jsx"));
const World3D = lazy(loadWorld3D);
const World3DActionBar = lazy(() =>
  loadWorld3D().then((mod) => ({ default: mod.World3DActionBar }))
);
const Inventory = lazy(() => import("../screens/Inventory.jsx"));
const Profile = lazy(() => import("../screens/Profile.jsx"));
const Login = lazy(() => import("../screens/Login.jsx"));
const Search = lazy(() => import("../screens/Search.jsx"));
const OfflineGrid = lazy(() => import("../screens/OfflineGrid.jsx"));
const GridConsole = lazy(() => import("../screens/GridConsole.jsx"));
const Outfits = lazy(() => import("../screens/Outfits.jsx"));
const Parcel = lazy(() => import("../screens/Parcel.jsx"));
const Objects = lazy(() => import("../screens/Objects.jsx"));
const Transactions = lazy(() => import("../screens/Transactions.jsx"));
const MuteList = lazy(() => import("../screens/MuteList.jsx"));
const Teleport = lazy(() => import("../screens/Teleport.jsx"));
const Friends = lazy(() => import("../screens/Friends.jsx"));
const Groups = lazy(() => import("../screens/Groups.jsx"));
const Notices = lazy(() => import("../screens/Notices.jsx"));
const Settings = lazy(() => import("../screens/Settings.jsx"));
const Cache = lazy(() => import("../screens/Cache.jsx"));
const Diagnostics = lazy(() => import("../screens/Diagnostics.jsx"));
const MoreHub = lazy(() => import("../screens/MoreHub.jsx"));
const ContactsScreen = lazy(() => import("../screens/ContactsScreen.jsx"));
const AssetBlacklist = lazy(() => import("../screens/AssetBlacklist.jsx"));
const Destinations = lazy(() => import("../screens/Destinations.jsx"));
const RoutinesAndRules = lazy(() => import("../screens/RoutinesAndRules.jsx"));
const Gestures = lazy(() => import("../screens/Gestures.jsx"));
const AssetUpload = lazy(() => import("../screens/AssetUpload.jsx"));
const Controls = lazy(() => import("../screens/Controls.jsx"));
const Sound = lazy(() => import("../screens/Sound.jsx"));
const Calendar = lazy(() => import("../screens/Calendar.jsx"));
const McpAgent = lazy(() => import("../screens/McpAgent.jsx"));
const HelpGridStatus = lazy(() => import("../screens/HelpGridStatus.jsx"));
const ReportAbuse = lazy(() => import("../screens/ReportAbuse.jsx"));
const DeveloperSettings = lazy(
  () => import("../screens/DeveloperSettings.jsx")
);

// Ported from the big content column inside `shellStyle` (headers -> segTabs
// -> chips -> the 22 screens' bodies + More hub), plus the split-view detail
// pane that sits beside it on tablet/foldable devices.
export default function ScreenBody() {
  const { state, actions } = useApp();
  const { V } = useTheme();
  const { norm, scr } = useThemeRuntime();

  const isLoading = state?.cond === "loading";
  const curSub = subView(state, scr);

  const customLoadingScreen = ["Inventory", "Search"].includes(scr);

  const subs = CSUB[scr] || [];
  const activeSubIndex = subs.findIndex(([label]) => label === curSub);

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
      <main
        id="main-content"
        tabIndex={-1}
        aria-label="Main Content"
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <TabGroup
          activeIndex={activeSubIndex >= 0 ? activeSubIndex : 0}
          onSelect={handleSubSelect}
          id="subnav"
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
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
            shouldShowParcelAudioBar(state?.parcelAudio) && (
              <div
                style={{
                  flex: "none",
                  padding: "4px 12px 4px",
                }}
              >
                <ParcelAudioBar compact={state?.device === "flip"} />
              </div>
            )}
          <TabPanel
            index={activeSubIndex >= 0 ? activeSubIndex : 0}
            style={{
              flex: 1,
              minHeight: 0,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <GlobalErrorBoundary
              ink2={V.ink2}
              onReset={() => actions.setCond && actions.setCond("normal")}
            >
              <Suspense
                fallback={<SkeletonCardList style={{ minHeight: "320px" }} />}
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
                {!isLoading && norm && scr === "Transactions" && (
                  <Transactions />
                )}
                {!isLoading && norm && scr === "Mute List" && <MuteList />}
                {!isLoading && norm && scr === "Teleport" && <Teleport />}
                {!isLoading && norm && scr === "Friends" && <Friends />}
                {!isLoading && norm && scr === "Groups" && <Groups />}
                {!isLoading && norm && scr === "Notices" && <Notices />}
                {!isLoading && norm && scr === "Settings" && <Settings />}
                {!isLoading && norm && scr === "Cache" && <Cache />}
                {!isLoading && norm && scr === "Diagnostics" && <Diagnostics />}
                {!isLoading && norm && scr === "Offline Grid" && (
                  <OfflineGrid />
                )}
                {!isLoading && norm && scr === "Grid Console" && (
                  <GridConsole />
                )}
                {!isLoading && norm && scr === "More" && <MoreHub />}
                {!isLoading && norm && scr === "ContactsScreen" && (
                  <ContactsScreen />
                )}
                {!isLoading && norm && scr === "ASSET_BLACKLIST" && (
                  <AssetBlacklist />
                )}
                {!isLoading && norm && scr === "DESTINATIONS" && (
                  <Destinations />
                )}
                {!isLoading && norm && scr === "RoutinesAndRulesScreen" && (
                  <RoutinesAndRules />
                )}
                {!isLoading && norm && scr === "GESTURES" && <Gestures />}
                {!isLoading && norm && scr === "ASSET_UPLOAD" && (
                  <AssetUpload />
                )}
                {!isLoading && norm && scr === "CONTROLS" && <Controls />}
                {!isLoading && norm && scr === "SOUND" && <Sound />}
                {!isLoading && norm && scr === "CALENDAR" && <Calendar />}
                {!isLoading && norm && scr === "MCP_AGENT" && <McpAgent />}
                {!isLoading && norm && scr === "HELP_GRID_STATUS" && (
                  <HelpGridStatus />
                )}
                {!isLoading && norm && scr === "REPORT_ABUSE" && (
                  <ReportAbuse />
                )}
                {!isLoading && norm && scr === "DEVELOPER_SETTINGS" && (
                  <DeveloperSettings />
                )}
                {scr === "Login" && <Login />}
                {norm && scr === "Search" && <Search />}
                {!norm && <StateBlock />}
              </Suspense>
            </GlobalErrorBoundary>
          </TabPanel>
        </TabGroup>
      </main>
      <SplitDetail
        sidePaneVisible={Boolean(state?.sidePaneVisible)}
        onToggleSidePane={actions?.toggleSidePaneVisible}
      />
    </div>
  );
}
