# Screen inventory — canonical list (reconciled 2026-11-25)

Written by the Linkpoint-Apple continual loop, Session 8. Resolves the
20-vs-22 discrepancy flagged in the stack-agnostic work queue: the mockup
and the React port agree exactly; the "20 screens" figure in the README
and the new-version design doc is stale.

## Canonical list: 22 screens

Source of truth: the mockup's `SCREENS` table, `docs/index.html:1827`:

Chat, Friends, Radar, Map, 3D View, Inventory, Profile, Groups, Notices,
Teleport, Outfits, Objects, Parcel, Transactions, Mute List, Settings,
Cache, Diagnostics, Offline Grid, Grid Console, Login, Search.

## Mockup ↔ React port: 1:1 (22 ↔ 22)

| Mockup screen | React component (`docs/react/src/screens/`) |
| ------------- | ------------------------------------------- |
| Cache         | `Cache.jsx`                                 |
| Chat          | `Chat.jsx`                                  |
| Diagnostics   | `Diagnostics.jsx`                           |
| Friends       | `Friends.jsx`                               |
| Grid Console  | `GridConsole.jsx`                           |
| Groups        | `Groups.jsx`                                |
| Inventory     | `Inventory.jsx`                             |
| Login         | `Login.jsx`                                 |
| Map           | `Map.jsx`                                   |
| Mute List     | `MuteList.jsx`                              |
| Notices       | `Notices.jsx`                               |
| Objects       | `Objects.jsx`                               |
| Offline Grid  | `OfflineGrid.jsx`                           |
| Outfits       | `Outfits.jsx`                               |
| Parcel        | `Parcel.jsx`                                |
| Profile       | `Profile.jsx`                               |
| Radar         | `Radar.jsx`                                 |
| Search        | `Search.jsx`                                |
| Settings      | `Settings.jsx`                              |
| Teleport      | `Teleport.jsx`                              |
| Transactions  | `Transactions.jsx`                          |
| 3D View       | `World3D.jsx`                               |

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
