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

## Android unmodeled full screens & overlay archetypes (`docs/screen-catalog.json`)

To keep `docs/index.html` lightweight while maintaining a single cross-platform
source of truth, `docs/screen-catalog.json` also registers:

- **14 Android-specific full screens** (13 unmodeled + 1 spec-registered
  reference): 11 Android-only `MoreScreen` routes
  (`GESTURES`, `ASSET_UPLOAD`, `CONTROLS`, `DESTINATIONS`, `SOUND`,
  `ASSET_BLACKLIST`, `CALENDAR`, `MCP_AGENT`, `HELP_GRID_STATUS`,
  `REPORT_ABUSE`, `DEVELOPER_SETTINGS`) and 3 standalone screens
  (`PlanetScreen`, `ContactsScreen`, `RoutinesAndRulesScreen`).
  - **Sound (`SOUND`, `SoundScreen.kt`)** is modeled via the interactive
    reference component `docs/react/src/components/SoundMixerReference.jsx`:
    `VoiceControlsSheet` and `master_mixer` stay expanded by default, the
    other seven panels start collapsed with live summary subtitles (and
    auto-expand on deep-link such as `sound_notifications_panel`), and
    bookmark / recent-track rows use one primary action button plus one
    overflow menu trigger (`>= 44px` web / `>= 48dp` Android).
- **4 reusable overlay archetypes** documented in `docs/DESIGN_LANGUAGE.md`
  with interactive reference components under `docs/react/src/components/`:
  - **World HUD Drawer** (`WorldHudDrawer.jsx`) — 5 drawers (`PhototoolsDrawer.kt`, `PlacesDrawer.kt`, `PoserDrawer.kt`, `QuickPrefsDrawer.kt`, `WorldAoDrawer.kt`)
  - **Creative Studio Sheet** (`CreativeStudioSheet.jsx`) — 6 studios (`BuildStudioSheet.kt`, `BodyShapeStudio.kt`, `BomLayerManagerTab.kt`, `LslScriptEditorDialog.kt`, `EepEditorDialog.kt`, `CustomThemeStudioSection.kt`)
  - **Commerce Confirmation Modal** (`CommerceConfirmationModal.jsx`) — 4 modals (`BuyLandModal.kt`, `SellLandModal.kt`, `LindenPaymentModal.kt`, `ObjectBuySheet.kt`)
  - **Content Reader Sheet** (`ContentReaderSheet.jsx`) — 7 content sheets (`NotecardViewerSheet.kt`, `TexturePreviewSheet.kt`, `LandmarkDetailSheet.kt`, `ScriptOutputSheet.kt`, `ObjectInspectSheet.kt`, `GroupNoticeReaderSheet.kt`, `ParcelInfoSheet.kt`)
- **Shared navigation taxonomy** (`docs/navigation-taxonomy.v1.json`): governs
  the 12 wide-rail IDs, 6 compact bottom tabs, 5 compact Metro pivot sections,
  3 More hub categories (`World and Assets`, `Social and Grid`,
  `System and Account`), and all 28 combined More hub destinations with
  explicit platform visibility flags.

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
