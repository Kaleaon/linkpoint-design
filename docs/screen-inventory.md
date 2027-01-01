# Screen inventory — canonical list (reconciled 2026-11-25)

Written by the Linkpoint-Apple continual loop, Session 8. Resolves the
20-vs-22 discrepancy flagged in the stack-agnostic work queue: the mockup
and the React port agree exactly; the "20 screens" figure in the README
and the new-version design doc is stale.

## Canonical list: 23 routes (22 screens + More hub)

Source of truth: `docs/screen-catalog.json` (validated against
`docs/screen-catalog.schema.json`) and `docs/react/src/theme/constants.js`
(`SCREEN_REGISTRY` + `MORE_HUB_ENTRY` / `CANONICAL_ROUTES`), rendered by
`docs/react/src/components/ScreenBody.jsx`:

Chat, Friends, Radar, Map, 3D View, Inventory, Profile, Groups, Notices,
Teleport, Outfits, Objects, Parcel, Transactions, Mute List, Settings,
Cache, Diagnostics, Offline Grid, Grid Console, Login, Search, **More**
(`MoreHub.jsx`).

## Canonical screen routes (23)

| Canonical route | React component (`docs/react/src/screens/`) |
| --------------- | ------------------------------------------- |
| Cache           | `Cache.jsx`                                 |
| Chat            | `Chat.jsx`                                  |
| Diagnostics     | `Diagnostics.jsx`                           |
| Friends         | `Friends.jsx`                               |
| Grid Console    | `GridConsole.jsx`                           |
| Groups          | `Groups.jsx`                                |
| Inventory       | `Inventory.jsx`                             |
| Login           | `Login.jsx`                                 |
| Map             | `Map.jsx`                                   |
| More            | `MoreHub.jsx`                               |
| Mute List       | `MuteList.jsx`                              |
| Notices         | `Notices.jsx`                               |
| Objects         | `Objects.jsx`                               |
| Offline Grid    | `OfflineGrid.jsx`                           |
| Outfits         | `Outfits.jsx`                               |
| Parcel          | `Parcel.jsx`                                |
| Profile         | `Profile.jsx`                               |
| Radar           | `Radar.jsx`                                 |
| Search          | `Search.jsx`                                |
| Settings        | `Settings.jsx`                              |
| Teleport        | `Teleport.jsx`                              |
| Transactions    | `Transactions.jsx`                          |
| 3D View         | `World3D.jsx`                               |

## Tiered cross-platform catalog & overlay archetypes (`docs/screen-catalog.json`)

To keep `docs/index.html` lightweight (scoped strictly to the 23 core preview
routes) while maintaining a single cross-platform source of truth across
`linkpoint-design`, `Linkpoint-Android`, and `Linkpoint-Apple`,
`docs/screen-catalog.json` uses a three-tier screen model:

1. **Core preview routes (`screens[]`, `inIndexHtml: true`)**: 23 canonical
   routes (22 screens + `MoreHub`) rendered in both `docs/index.html` and the
   React prototype app.
2. **Extended cross-platform React-only routes (`extendedScreens[]`,
   `inIndexHtml: false`)**: 13 live cross-platform mobile screens tagged
   `platforms: ["android", "apple", "design"]` with interactive React reference
   prototypes under `docs/react/src/screens/`, exact `androidSource` and
   `appleSource` mappings, and canonical `presentationModel` contracts — without
   bloating `docs/index.html`.
3. **Android-only unmodeled screens (`androidUnmodeledScreens[]`)**: 1 screen
   (`PlanetScreen`, `platforms: ["android"]`), which remains Android-only until
   `Linkpoint-Apple` replaces the placeholder policy in
   `Linkpoint-Apple/Linkpoint/PlanetHoldPadPolicy.swift:L55` with a live view.

### Extended cross-platform React-only prototypes (`inIndexHtml: false`)

| Catalog ID             | React component (`docs/react/src/screens/`) | Android source               | Apple source                      |
| ---------------------- | ------------------------------------------- | ---------------------------- | --------------------------------- |
| ContactsScreen         | `ContactsScreen.jsx`                        | `ContactsScreen.kt`          | `ContactsView.swift`              |
| ASSET_BLACKLIST        | `AssetBlacklist.jsx`                        | `AssetBlacklistScreen.kt`    | `MuteAndBlacklistView.swift`      |
| DESTINATIONS           | `Destinations.jsx`                          | `MoreScreens.kt`             | `WorldMapView.swift`              |
| RoutinesAndRulesScreen | `RoutinesAndRules.jsx`                      | `RoutinesAndRulesScreen.kt`  | `RoutinesAndRulesView.swift`      |
| GESTURES               | `Gestures.jsx`                              | `GesturesScreen.kt`          | `GesturesSheet.swift`             |
| ASSET_UPLOAD           | `AssetUpload.jsx`                           | `MoreScreens.kt`             | `AssetUploadViews.swift`          |
| CONTROLS               | `Controls.jsx`                              | `ControlsSettingsScreen.kt`  | `LinkpointApp.swift`              |
| SOUND                  | `Sound.jsx`                                 | `SoundScreen.kt`             | `SoundSettingsView.swift`         |
| CALENDAR               | `Calendar.jsx`                              | `CalendarScreen.kt`          | `CalendarEventComposerView.swift` |
| MCP_AGENT              | `McpAgent.jsx`                              | `McpControlCenterScreen.kt`  | `McpControlCenterView.swift`      |
| HELP_GRID_STATUS       | `HelpGridStatus.jsx`                        | `HelpAndGridStatusScreen.kt` | `HelpAndAboutView.swift`          |
| REPORT_ABUSE           | `ReportAbuse.jsx`                           | `ReportAbuseDialog.kt`       | `AbuseReportSheetView.swift`      |
| DEVELOPER_SETTINGS     | `DeveloperSettings.jsx`                     | `DeveloperSettingsScreen.kt` | `DeveloperSettingsView.swift`     |

### Canonical presentation contracts for high-divergence screens

- **`ContactsScreen`** (`ContactsScreen.kt:L208-L250` vs. `ContactsView.swift:L8-L120`):
  - **Canonical structure**: Unified searchable resident directory with top
    segmented sub-views (`FRIENDS`, `GROUPS`, `BLOCKED`), a Contact Sets filter
    strip, split **Grid Friends** + **On-Device Contacts** sections under
    `FRIENDS`, and a **modal sheet editor** for adding/editing on-device
    contacts (converging Android's inline editor and Apple's modal sheet).
- **`ASSET_BLACKLIST`** (`AssetBlacklistScreen.kt:L88` vs. `MuteAndBlacklistView.swift:L8-L87`):
  - **Canonical structure**: Dedicated local derender / Asset Blacklist surface
    (reachable standalone from More or via the Mute & Blacklist tab switcher)
    with `ALL` / `TEMPORARY` / `PERMANENT` scope tabs, asset type filter chips
    (`Object`, `Avatar`, `Texture`, `Sound`), search, `Copy UUID`, `Clear Temporary`,
    undoable `Restore`, and a direct cross-link to server-synced `Mute List`.
- **`DESTINATIONS`** (`MoreScreens.kt:L480` vs. `WorldMapView.swift:L836`):
  - **Canonical structure**: Shared Destination Guide layout usable both as a
    More hub destination and embedded inside World Map / Places, with category
    chips (`Editors' Picks`, `Music`, `Roleplay`, `Art`, `Shopping`), `G`/`M`/`A`
    maturity filter, region cards displaying coordinates + avatar count + rating,
    and primary `Teleport` + secondary `Map` actions.
- **`RoutinesAndRulesScreen`** (`RoutinesAndRulesScreen.kt:L183` vs. `RoutinesAndRulesView.swift:L148`):
  - **Canonical structure**: Full-height Automation Studio with a persistent
    emergency kill-switch control, active execution status banner (`Undo` /
    `Dismiss`), segmented `AUTO RULES` (default) and `ROUTINES` tabs, per-rule
    enable switches, and modal create/edit sheets.

### Reusable overlay archetypes & navigation taxonomy

- **Sound (`SOUND`, `SoundScreen.kt`)** is modeled via both its screen route
  (`docs/react/src/screens/Sound.jsx`) and the interactive reference component
  `docs/react/src/components/SoundMixerReference.jsx`: `VoiceControlsSheet` and
  `master_mixer` stay expanded by default, the other seven panels start
  collapsed with live summary subtitles (and auto-expand on deep-link such as
  `sound_notifications_panel`), and bookmark / recent-track rows use one
  primary action button plus one overflow menu trigger (`>= 44px` web /
  `>= 48dp` Android).
- **5 reusable overlay archetypes** documented in `docs/DESIGN_LANGUAGE.md`
  with interactive reference components under `docs/react/src/components/`:
  - **World HUD Drawer** (`WorldHudDrawerShell.jsx`) — 5 drawers (`PhototoolsDrawer.kt`, `PlacesDrawer.kt`, `PoserDrawer.kt`, `QuickPrefsDrawer.kt`, `WorldAoDrawer.kt`)
  - **Creative Studio Sheet** (`CreativeStudioSheet.jsx`) — 6 studios (`BuildStudioSheet.kt`, `BodyShapeStudio.kt`, `BomLayerManagerTab.kt`, `LslScriptEditorDialog.kt`, `EepEditorDialog.kt`, `CustomThemeStudioSection.kt`)
  - **Commerce Confirmation Modal** (`CommerceConfirmationModal.jsx`) — 4 modals (`BuyLandModal.kt`, `SellLandModal.kt`, `LindenPaymentModal.kt`, `ObjectBuySheet.kt`)
  - **Content Reader Sheet** (`ContentReaderSheet.jsx`) — 7 content sheets (`NotecardViewerSheet.kt`, `TexturePreviewSheet.kt`, `LandmarkDetailSheet.kt`, `ScriptOutputSheet.kt`, `ObjectInspectSheet.kt`, `GroupNoticeReaderSheet.kt`, `ParcelInfoSheet.kt`)
  - **Top Overlay Notifications** (`TopOverlayStack.jsx`) — stacked top-of-viewport transient toasts, quick-reply cards, and sticky restart banners
- **Shared navigation taxonomy** (`docs/navigation-taxonomy.v1.json`): governs
  the 6 wide-rail IDs, 6 compact bottom tabs, 5 compact Metro pivot sections,
  3 More hub categories (`World and Assets`, `Social and Grid`,
  `System and Account`), and all 28 combined More hub destinations with
  explicit platform visibility flags (including `["android", "apple", "design"]`
  for all 11 cross-platform `MoreScreen` routes).

## Where "20" came from

Commit `86607de` — `feat(design): add Offline Grid and Grid Console
screens` — added the two tooling screens to the mockup after the "20
screens" figure was written. The figure survives, now stale, in:

- `README.md:4` — "20 screens × 6 layout packs × 24 colour packs ×
  5 device sizes"
- `docs/DESIGN_LANGUAGE.md:9` — the IA screen list (20 names, no
  Offline Grid / Grid Console)
- `NEW-VERSION-DESIGN.md` §3/§7 (the shared design study)

Those three should be updated to 22 when the design repo next takes a
correction pass; this file is the reconciled record until then.

_Correction (Session 32, 2026-11-26): `docs/DESIGN_LANGUAGE.md:9` now lists
all 22 screens including Offline Grid and Grid Console — that item is done.
`README.md:4` was fixed to 22 × 9 in the same session; `NEW-VERSION-DESIGN.md`
§3/§7 were corrected to 22 × 9 in Session 33 (correction note at its top);
`docs/mockup-to-react.yaml` now lists all 22 screens (Offline Grid / Grid
Console at lines 146–147) — verified Session 72. Nothing from this list
remains open._

## The two additions are tooling screens, not resident-facing v1 screens

- **Offline Grid** (`OfflineGrid.jsx`, 767 lines): local OpenSim server
  control — start/stop a local grid on `127.0.0.1:9000`, connection
  retry/backoff state. Developer/diagnostics class, like Diagnostics.
- **Grid Console** (`GridConsole.jsx`, 203 lines): console-log viewer
  with query filter. Developer/diagnostics class.

Neither is part of the resident-facing v1 screen set in
NEW-VERSION-DESIGN §8; both belong with Diagnostics in the tooling group
for per-screen Apple-form notes (their Apple form is a macOS-first
diagnostics surface; on iOS they are secondary, reachable from Settings
or Diagnostics, not primary navigation).

## Notes for per-screen Apple-form work

- **No separate IM screen exists** in either source: there is no `IM`
  entry in the mockup `SCREENS` table and no `IM.jsx` in the React
  port. NEW-VERSION-DESIGN §7's "chat, IM" shorthand refers to the
  Chat screen's IM function. Do not invent an IM screen in Apple-form
  notes; IM is a mode/tab inside Chat.
- **Resident-facing v1 set (20):** the canonical 22 minus Offline Grid
  and Grid Console.
- **Tooling set (2 + Diagnostics):** Offline Grid, Grid Console,
  Diagnostics.
- **`mockup-to-react.yaml` — fixed:** its `screens:` map now lists all
  22 screens as bespoke components (Offline Grid / Grid Console at
  lines 146–147; the old "generic card list" entries were replaced
  with per-screen `.jsx` paths), and `ScreenBody.jsx` imports all 22
  with `CARD_SCREENS` empty, so no screen renders through the generic
  card-list fallback. The mockup `SCREENS` table and the `screens/`
  directory remain the live authorities.
