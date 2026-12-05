# Toy Bridge — side-plugin design

Status: design draft, 2026-12-03 (Joe's order); §10 partly decided
2026-12-05 (D233: name + signing decided, relay hosting held —
see §10). Name adopted: "Toy Bridge". Grounded in the Lovense /
multi-brand integration research of 2026-12-03
(`~/workspace/research_notes/lovense-integration-research-20261203-2213/report.md`).

## 1. What this is

An **optional, separately distributed plugin** for the Linkpoint
viewer that lets a user connect their own connected toys
(Lovense and other brands) to their Second Life session, so
in-world events and viewer UI can drive them.

Why a side plugin and not a core feature:

- **Store posture.** The base viewer stays clean for Google Play
  and the Amazon Appstore, whose content policies are hostile or
  discretionary toward sexually-gratifying functionality. The
  plugin ships from GitHub releases / sideload, where that
  question does not arise.
- **Consent surface.** Toy control is intimate hardware control.
  It should be something a user deliberately obtains, loads, and
  enables — never a default-on viewer feature.
- **Blast radius.** The plugin holds pairing tokens and talks to
  third-party clouds. Keeping it out of the core keeps that risk
  (and its update cadence) out of the viewer release train.

Anyone can get it and load it: the plugin package, its manifest,
and this design are open, under the same open-source terms as the
rest of Linkpoint.

## 2. Shape

```
in-world (LSL HUD / furniture / scripted objects)
        │  (a) vendor relay path, (b) viewer channel path
        ▼
┌─────────────────────── Linkpoint viewer ───────────────────────┐
│  Toy Bridge plugin                                             │
│  ├─ Device model (capability-normalised, §5)                   │
│  ├─ Consent & safety core (§4, §6) — cannot be bypassed        │
│  └─ Backends                                                   │
│     ├─ B1 Lovense cloud (Standard API via hosted relay)        │
│     ├─ B2 Buttplug / Intiface (local WebSocket)                │
│     └─ B3 The Handy cloud (optional, later)                    │
└────────────────────────────────────────────────────────────────┘
        │                │                     │
        ▼                ▼                     ▼
  Lovense Remote   Intiface Central      Handy cloud
  (user's phone)   (same device / LAN)   (Wi-Fi toy)
```

The plugin is the SL-side bridge app, the role the VRChat
ecosystem fills with standalone tools (OSCGoesBrrr, VibeCheck).
Because the viewer is the endpoint, pairing can key off the
logged-in avatar and the UI can render real device state.

## 3. Backends, in build order

### B1 — Lovense cloud Standard API (first)

The only path with an existing SL product ecosystem (Dutchie,
NOXEN, Debauchery and others all ride it). It needs a hosted
relay because the Lovense developer token must never ship in a
client, and LSL cannot reach a user's LAN or localhost.

- Relay duties: hold the developer token server-side; mint the
  pairing QR (`POST /api/lan/getQrCode`); receive the Lovense
  callback (public HTTPS Callback URL is required or the QR is
  rejected); map avatar → Lovense uid; forward commands
  (`POST /api/lan/v2/command`).
- The plugin talks only to our relay, authenticated per avatar
  session. The relay never learns avatar passwords; the uid is a
  hash of the avatar UUID (see §7).
- Socket API is the fallback if the callback model proves
  fragile; it removes the callback server but still needs a
  token-minting backend, so the relay exists either way.
- **Not used:** Lovense LAN Game Mode (the Remote app's local
  server reportedly stops when the app is backgrounded — always
  true on a phone) and the legacy native Android BLE SDK
  (ageing, Lovense-only).

### B2 — Buttplug / Intiface (second)

Covers everything Lovense does not: ~750 devices across 30+
brands (Kiiroo, We-Vibe, Satisfyer, Magic Motion, Vorze,
Hismith, Svakom, Lelo partial, and Lovense itself over direct
BLE). No account, no cloud, no approval.

- The plugin is a Buttplug protocol client over WebSocket to
  Intiface Central (`ws://127.0.0.1:12345` by default):
  `RequestServerInfo` handshake + Ping watchdog, `StartScanning`,
  device messages (`ScalarCmd` / `RotateCmd` / `LinearCmd`,
  0.0–1.0), `SensorRead` for battery, `StopAllDevices`.
- Intiface Central runs on Android and desktop, so the same
  backend serves phone and PC builds. We connect to Intiface;
  we do **not** embed it (Central is dual GPL-3/commercial; the
  Buttplug protocol itself is open).
- Security note designed in from the start: the Intiface socket
  is unauthenticated and on mobile listens on all interfaces by
  default. The plugin warns when it connects to a non-loopback
  endpoint and prefers loopback.

### B3 — The Handy cloud (optional, later)

The only other first-party API worth having: public REST,
no developer account or approval, the device's connection key
is the only credential. Cheap to add once the device model
exists. No SL precedent; strong precedent in media players.

Explicitly out of scope: Kiiroo/FeelConnect, We-Vibe,
Satisfyer, Magic Motion and Vorze first-party APIs — the
research found no public developer API for any of them. They
arrive via B2 or not at all.

## 4. In-world control paths

Two ways for the world to reach the plugin, both gated by the
consent core:

- **(a) Relay path (interoperability).** Existing SL products
  already speak to vendor relays over `llHTTPRequest`. A product
  that supports the Toy Bridge relay API can address the user's
  plugin through it, so the existing furniture/HUD ecosystem is
  reachable without new in-world code.
- **(b) Viewer channel path (native).** A worn HUD sends the
  plugin a message on a plugin-defined channel (the RLV
  precedent: a well-known channel + a published message
  grammar). The viewer intercepts it before chat rendering.
  This is the low-latency, no-third-party-server path for
  Linkpoint-native products, and the grammar is part of this
  design's public spec so anyone can build HUDs against it.

Hard rule for both paths: commands can only ever target the
**plugin owner's own paired devices**. There is no API by which
another avatar's plugin can be addressed; "partner control"
means the owner has explicitly allowlisted that avatar (§6),
and the commands still execute only in the owner's plugin.

## 5. Device model

Backends disagree about everything (Lovense function names and
0–20 scales, Buttplug generic 0.0–1.0 actuators, Handy modes).
The plugin normalises to capabilities, discovered at pairing:

- identity: display name, backend, backend device id
- actuators: list of { kind: vibrate | rotate | oscillate |
  stroke | thrust | suction | pump | constrict, range, step }
- sensors: battery where the backend reports it
- state: connected / disconnected, last-seen

All UI (viewer panel, HUD grammar, relay API) is generated from
capabilities, never from model names — the Lovense `GetToys`
response and the Buttplug device list both support this, and it
is what lets one design cover 30+ brands.

## 6. Consent & safety core

Non-negotiable, enforced in the plugin below the backend layer
so no backend or HUD can bypass it:

- **Finite by default.** Every command carries a duration.
  Indefinite commands are refused; renewals are explicit. A
  crashed viewer, dropped connection, or dead relay therefore
  fails to *stopped*, never to stuck-on.
- **Stop is everywhere.** A persistent Stop All control in the
  plugin panel, a Stop All in the viewer chat bar while any
  device is active, and logout / disconnect / grid teleport
  failure all issue Stop All.
- **Per-avatar allowlist.** In-world control is off until the
  owner allowlists an avatar (or an object owner) — default
  empty, per-device if the owner wants it that fine-grained.
  Allowlist changes are owner-only, in the viewer UI, never
  settable from in-world.
- **Intensity caps.** Owner-set per-device maximum; commands
  are clamped, not rejected, so patterns degrade gracefully.
- **Activity is visible.** While any device is being driven,
  the panel shows who/what is driving it (avatar, object,
  relay product) — no silent control.

## 7. Privacy & security

- The Lovense developer token exists only on the relay. A
  plugin build must contain no credential that controls anyone's
  toy.
- Lovense uid ↔ avatar mapping is stored as a hash of the
  avatar UUID on the relay; the plugin displays the pairing
  state without exposing the raw mapping. (Lovense's own 2025
  account-security incident is the cautionary tale: minimise
  identity linkage.)
- Handy connection keys and Buttplug endpoints are stored in
  the plugin's own encrypted prefs, never in viewer prefs, and
  are wiped by plugin uninstall/disable.
- Pairing is per user, on their own hardware, with their own
  vendor account. The plugin never pairs a device the user does
  not physically control through the vendor's own app.

## 8. Plugin packaging & loading

- **Package:** a single loadable bundle (manifest + code +
  assets) the viewer loads from a file or a URL; the manifest
  declares id, version, minimum viewer version, requested
  permissions, update feed, and a `signature` field (reserved;
  empty at v1 — see §10, decision 2).
- **Permissions, declared and enforced:** the manifest must ask
  for (and the user must grant) exactly: network access to the
  named backend endpoints, the in-world channel listener, and
  device-control. No file-system or account access. The load
  dialog shows the permission list in plain language before
  first run.
- **Lifecycle:** install / enable / disable / uninstall from a
  viewer Plugins panel; disabling stops all devices and closes
  backend connections immediately; plugins survive viewer
  updates and carry their own version + update check.
- **Distribution:** GitHub releases on the plugin's own repo
  (each Linkpoint model keeps its own repo), plus a registry
  file the viewer's plugin browser can point at. Signing:
  checksum-only at v1, with the manifest `signature` field
  reserved for a later signed format (§10, decision 2).

## 9. Screens the plugin adds

Inside the viewer's Plugins panel and its own settings surface
(the design system's Settings rules apply, including the
keyboard rule: every text field stays above the keyboard):

- **Status:** backend connections, paired devices with battery
  and connection state.
- **Pairing:** per backend — Lovense shows the relay QR in-viewer
  (scan with Lovense Remote); Buttplug shows Intiface endpoint
  + scan state; Handy takes a pasted connection key.
- **Devices:** per-device test control, intensity cap, rename.
- **Allowlist:** avatars/objects permitted to drive, per device.
- **Log:** recent command sources and stops (owner-visible
  only), so behaviour is auditable after the fact.

## 10. Open questions — decisions (D233)

Decided 2026-12-05 under Joe's Dec 4 work-through directive
("work through everything"), via the W21 queue direction, using
the designing-architecture decision shape (context / options /
decision / consequences). Two of the four are decided; relay
hosting is HELD — see decision 1.

### Decision 1 — Relay hosting: HELD, not decided

**Context.** §3 (B1) needs a hosted relay: the Lovense
developer token must never ship in a client, and the Lovense
callback requires a public HTTPS URL. The queue direction
recorded for this item named "the Vercel hosted-relay pattern
already used by the bug-report ingest".

**What verification found.** That premise is false as of
2026-12-04: the Vercel bug-report ingest never deployed — it
stayed blocked on Joe's Vercel reconnect (Dec 1–4), Joe then
ordered Vercel removed entirely for bug reports, and
`~/workspace/linkpoint-reports/` is deprecated. The live
Linkpoint ingest pattern is a Cloudflare Worker relay —
`https://bug-report-endpoint.kalaeon.workers.dev/report`
(KV `bug-reports`), verified end-to-end Dec 4, with email to
tinker-ai@muse.ai as fallback only.

**Options.**
1. Cloudflare Worker — the relay pattern the live ingest
   actually uses (public HTTPS, KV store, pull-to-VM), already
   connected on Joe's account.
2. Vercel function — the pattern the queue direction named;
   needs a fresh Vercel reconnect Joe has declined to complete,
   and contradicts his Dec 4 Vercel-removal order for the
   closely-related bug-report transport.

**Decision.** HELD for Joe's fresh call. Recording a Vercel
decision on a premise that does not hold would be guessing,
and picking Cloudflare unilaterally would still be his call
to make. The relay's duties (§3) are host-agnostic, so nothing
else in this design blocks on the choice.

### Decision 2 — Signing: checksum-only at v1, signature field reserved

**Context.** §8: a plugin build must contain no credential that
controls anyone's toy, and the load dialog shows the permission
list before first run. Signing proves a package came from its
publisher; a checksum proves only that it arrived intact.

**Options.**
1. Signed packages from day one — strongest provenance, but
   needs a signing key, a verification path in the loader, and
   a revocation story before any plugin exists to sign.
2. Checksum-only at v1 with the manifest `signature` field
   reserved — the v1 floor §8 already named; the field exists
   from the first manifest so a signed format can land later
   without a manifest version bump.

**Decision.** Option 2. The plugin system itself is young and
no plugin exists yet; the reserved field keeps the upgrade path
open. **Consequences:** v1 packages ship with a SHA-256
checksum the loader verifies before first run; `signature`
stays empty and the loader must not treat an empty signature
as a failure; a signed format is a later, separately-decided
change.

### Decision 3 — Name: "Toy Bridge" adopted

**Context.** The working title needed a call before the plugin
is referenced by other designs (the XR device-bridge host doc,
W22, will point at it).

**Decision.** The name is "Toy Bridge" — the working title is
adopted as the name. **Consequences:** no rename anywhere in
this doc (it already used "Toy Bridge" throughout); future
docs cite it as "Toy Bridge".

### 4. Grammar first or backend first — DECIDED (Joe, 2026-12-03)

B1 needs the relay stood up before anything physical can move;
B2 can be prototyped against desktop Intiface with no server at
all. The research recommends B1 as the product path; B2 is the
faster prototype. **Decided (Joe, 2026-12-03): prototype B2
(Buttplug) first** — no server needed; B1 remains the
product-path backend.

## 11. First prototype steps (from the research)

1. Lovense account → developer registration → Standard API app;
   stand up the minimal relay with the HTTPS callback; pair a
   real toy by QR (Lovense has no simulator — a physical device
   is required for every end-to-end test).
2. First command from the relay: `Function` / `Vibrate:10` /
   `timeSec:3` — finite duration, per §6.
3. In parallel: a throwaway Kotlin Buttplug client against
   desktop Intiface Central, then Intiface on Android.
4. Only after a backend moves hardware: the viewer channel
   grammar (§4b) and the pairing screens (§9).
