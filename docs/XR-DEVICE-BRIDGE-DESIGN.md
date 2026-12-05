# XR Device Bridge — design

Status: design draft, 2026-12-05 (Joe's order, W22 — the
work-through directive of Dec 4). Grounded in the XR / VR /
body-tracking research of 2026-12-03
(`~/workspace/research_notes/xr-body-tracking-research-20261203-2229/report.md`,
cited below as "the research"). Companion to Toy Bridge
(`docs/TOY-BRIDGE-PLUGIN-DESIGN.md`): Toy Bridge is the first
plugin on Linkpoint's plugin host; this is the second, and the
host itself — the shared layer both plugins ride — is named
and specified here (§9) for the first time.

## 1. What this is

An **optional, separately distributed plugin** for the Linkpoint
viewer that lets a user connect their own tracking hardware to
their Second Life session — full-body trackers, face/eye/hand
capture, a phone camera — so the tracked movement drives their
avatar.

Why a plugin and not core code:

- **One bridge, every device.** Every device Linkpoint cares
  about already speaks, or can be bridged to, one of three open
  wire formats — OpenXR (in-headset), OSC in the VRChat
  conventions, and VMC-over-OSC. A single device-bridge plugin
  that listens to those three absorbs SlimeVR, Vive trackers,
  iPhone face capture, webcam pose, mocap suits, bHaptics and
  MIDI without bespoke core code for each (research §6.1).
- **Never per-device core code.** If a device can't speak
  OSC/VMC/OpenXR or be bridged by its vendor's own app
  (VRCFT, SlimeVR Server, iFacialMocap all already bridge), it
  waits. The viewer core stays clean of tracking SDKs.
- **Consent surface.** A camera pointed at the user and
  microphones inferring their face are intimate inputs. They
  should be something a user deliberately obtains, loads, and
  enables — never a default-on viewer feature.
- **Blast radius.** The plugin holds network listeners and
  camera access. Keeping it out of the core keeps that risk
  (and its update cadence) out of the viewer release train.

## 2. The honest statement

Quoted from the research (§4.3), because it governs everything
in this doc:

> On today's grid, "my avatar moves the way I move — for
> everyone" is **not buildable** by any third-party viewer,
> Linkpoint included. Anyone claiming otherwise is either (a)
> doing local-only posing, (b) quantising to asset triggers,
> or (c) demoing on a Puppetry-era beta region.

What Linkpoint can ship unilaterally: local-only live posing
(you see your own tracked body/face/hands in first person /
mirror / camera view), VR viewing, and coarse *remote-visible*
approximations (triggering pre-uploaded animation assets,
gestures and facial-expression animations from tracking
thresholds — visible to everyone, because they use the normal
animation system). What needs Linden Lab: true remote-visible
live puppetry. The architecture therefore builds the pose
pipeline once, with two sinks — a local avatar-pose sink that
works today, everywhere, and a Puppetry-shaped network sink
that stays dormant until/unless a simulator supports it. The
dormant sink must never block the shippable one.

## 3. Shape

```
 DEVICES                        BRIDGE PLUGIN (side plugin)            VIEWER
 ────────────────────────────   ────────────────────────────────────   ───────────────────────
 SlimeVR Server           ──►   OSC listener (VRChat conventions):
 Vive/Tundra (SteamVR)    ──►     /tracking/trackers/*,
 mocopi, HaritoraX               /avatar/parameters/*,
 iFacialMocap, VSeeFace   ──►     /tracking/face/v1 (Unified Expr.)
 MocapForAll, Rokoko,     ──►   VMC listener: UDP 39539/39540
 XR Animator, TDPT               /VMC/Ext/Bone/Pos, Blend/Val+Apply,
 Phone camera (in-app)    ──►     Root/Pos, /VMC/Ext/T
                                 MediaPipe Pose/Face/Hands (on-device,
                                   landmarks → same internal pose format)
 bHaptics, MIDI           ◄──   OSC/MIDI output (contacts, triggers)

        ┌────────────────────────────────────────────────┐
        │  POSE BUS (internal, device-agnostic)           │
        │  timestamped frames: root pos/quat, joint quats │
        │  (humanoid names), blend weights (ARKit/UE      │
        │  names), gaze, hand skeletons, confidence +     │
        │  provenance flags (§5)                          │
        └────────────────────────────────────────────────┘
                              │
        ┌────────────────────────────────────────────────┐
        │  RETARGET / BENTO MAPPING LAYER (§6)            │
        │  humanoid→Bento bone table, blend→bone solver,  │
        │  IK (2-bone arms/legs, foot planting), smoothing│
        │  (1€ filter), calibration profiles per avatar   │
        └────────────────────────────────────────────────┘
                              │
              ┌───────────────┼────────────────┐
              ▼               ▼                ▼
   LOCAL POSE SINK     ASSET-TRIGGER       DORMANT NETWORK SINK
   (works today)       QUANTISER           (Puppetry-shaped,
   override own        (remote-visible     region-capability-
   avatar's bones      today via           gated, §7)
   pre-render          llStartAnimation-
                       style triggers)
```

Quest/Rift headset pose, controllers, hands and eye/face
(FB extensions) are **core, not plugin** — they live in the
Rift-sibling viewer's OpenXR session, because anything in the
motion-to-photon path can never cross a plugin boundary
(research §6.1). The Android flagship's core keeps only the
pose-bus consumer (the local pose sink) — it must work with
zero plugins installed.

## 4. Sources — the listeners

### 4.1 OSC listener

Listens on the VRChat ecosystem's conventions, which are the
de-facto standard because VRCFT, SlimeVR Server and the
tracker vendors already emit them:

- `/tracking/trackers/{head,1..8}/position|rotation` — 3 floats
  each, Unity coordinates, 1 unit = 1 m; slots conventionally
  hip, chest, feet, knees, elbows. This is how SlimeVR feeds
  standalone Quest, and how Vive/Tundra pucks arrive once a
  SteamVR-side bridge (SlimeVR Server or a VRCFT-style tool)
  has emitted them.
- `/avatar/parameters/<Name>` — float/int/bool avatar
  parameters; the historical face-shape channel.
- `/tracking/face/v1` — Unified Expressions face data (VRChat
  SDK 3.10.6, Oct 2026). Flag: at research time this rested on
  secondary coverage of a just-released SDK; verify against
  VRChat's own docs before citing externally. The listener
  accepts the address; the mapping table (§6) treats it as
  one more blend-weight source.
- `/input/<Action>` — axes/buttons, reserved: a ready-made
  convention if the bridge ever accepts external
  locomotion/UI input. Not a v1 input.

### 4.2 VMC listener

VMC is the VTuber world's lingua franca (MocapForAll,
VSeeFace, Virtual Motion Capture, waidayo, TDPT all speak it)
and the common denominator for camera-only desktop capture:

- Transport: OSC/UDP, conventional ports 39539 (receiver /
  "Marionette") and 39540 (assistant).
- Messages: `/VMC/Ext/Bone/Pos` (name, position xyz,
  quaternion xyzw), `/VMC/Ext/Root/Pos`,
  `/VMC/Ext/Blend/Val` (name, float) + `/VMC/Ext/Blend/Apply`
  (frame-complete marker), `/VMC/Ext/T` (time), plus optional
  camera, MIDI note/CC, tracker and gaze messages.
- Bone names are VRM humanoid names; the retarget layer (§6)
  maps them to Bento.

### 4.3 MediaPipe camera source

The "free tier" full-body tracking: the phone's own camera,
on-device, zero hardware cost.

- Models: Pose (33 3D landmarks) + Face Landmarker
  (~40–52-ish blendshapes) + Hands (21 landmarks/hand),
  run as on-device TFLite on Android/iOS/desktop.
- The plugin owns the camera behind its declared `camera`
  permission (§9); frames never leave the device (§10).
  Landmarks are converted to the same internal pose format
  as the OSC/VMC listeners — the pose bus never knows which
  source a frame came from, only its provenance flag (§5).
- Inference budgets (Google's table, via the research —
  engineering estimates, to be measured on device): Pose Lite
  ~20 ms, Full ~25 ms, Heavy ~53 ms per frame on an old
  Pixel 3 GPU, plus camera exposure + IK error. Depth is
  estimated, feet/occlusion are weak, single-person. That is
  why camera frames are flagged ESTIMATED where the solver
  invents depth, never TRACKED (§5).
- iPhone face capture (iFacialMocap and kin) arrives as a
  *companion device* over VMC/UDP (§4.2), not as an embedded
  SDK — the iPhone is the face camera, the Android phone is
  the viewer. ARKit's 52 blendshapes at 60 fps are the best
  quality-per-dollar face source in existence; the plugin
  consumes them, it does not reimplement them.

### 4.4 What is NOT a listener at v1

- **SlimeVR dedicated listener:** not needed. SlimeVR Server
  already speaks OSC/VMC; the bridge consumes its output.
  Support the *protocol*, not the SKU (the same rule as the
  research's Butterfly note: pre-order hardware, support the
  protocol).
- **Kinect (any generation):** discontinued at every level
  (manufacturing ended 2017, adapter 2018, Azure Kinect DK
  production ended Oct 2023, SDK repo archived Aug 2024).
  Historical interest only — CtrlAltStudio supported it in
  2014, and that path is closed.
- **Windows Mixed Reality native:** platform dead, removed
  from Windows 11 24H2. WMR users arrive via the Oasis
  SteamVR driver if at all; nothing to integrate.
- **SteamVR trackers as a native source:** they arrive via
  SteamVR-side OSC/VMC bridges (§4.1), never as a native
  OpenVR dependency in the plugin.

### 4.5 Outputs — OSC/MIDI out

The bridge also *emits*, for the streams that flow
world→body instead of body→world:

- **bHaptics OSC-out:** avatar-contact → OSC parameters
  (`bOSC/v2/VestFront`, `…/ForearmL`, `…/HandL`) via the
  user's bHaptics bridge app. SL has no avatar-contact event
  stream comparable to VRChat's, so contact events are
  synthesised from collisions/proximity in the viewer,
  local-only. The proprietary bHaptics SDK is never
  integrated in core.
- **MIDI:** VMC already defines MIDI note/CC carriage, and
  OSC→MIDI bridges are trivial. MIDI-in drives
  gesture/animation-asset triggers and parameter control;
  MIDI-out serves music performance. Near-zero cost, in the
  bridge.
- **Gamepads / joysticks:** NOT built in a plugin. Viewer
  26.5 ships mappable game-controller support with server
  `game_control` LSL events; Linkpoint siblings match the
  official viewer's behaviour/mappings for compatibility.

## 5. Pose bus — the frame

Every source, however it arrives, is normalised to one
timestamped frame:

- **root:** position + quaternion (avatar-local space).
- **joints:** quaternions keyed by canonical humanoid names
  (VRM humanoid bone names in, Bento names out — §6).
- **blends:** weights keyed by ARKit / Unified Expressions
  names (52 ARKit shapes where the source has them; the
  Unified Expressions superset where it has them).
- **gaze:** per-eye gaze vector where the source reports it.
- **hands:** 26-joint skeletons per hand where the source
  reports them.
- **confidence:** per-joint / per-blend confidence where the
  source reports it; absent confidence reads as unknown,
  never as perfect.
- **provenance:** every joint carries one flag — TRACKED,
  IK_SOLVED, ESTIMATED, or DEFAULT — and a flag is never
  silently upgraded. This is the Quest tracking-spec's rule
  (`tracking-spec.md`: "never silently upgraded"), adopted
  here as the bus-wide rule: a camera-inferred foot is
  ESTIMATED even when it looks right; an IK-solved elbow is
  IK_SOLVED even when it matches the tracker; a joint with
  no source at all is DEFAULT. The sinks (§7) may *display*
  provenance; they may not *relabel* it.

Frames are timestamped at capture where the source provides
a clock (VMC `/VMC/Ext/T`, SlimeVR server time) and at
receipt otherwise; the retarget layer uses the timestamp
for smoothing and dropout handling, never the arrival order
alone.

## 6. Retarget / Bento mapping layer

The layer between the bus and the sinks. Six duties
(research §6.2):

1. **Name retargeting.** VRM humanoid names (VMC) / VRChat
   tracker slots / MediaPipe landmark indices → a canonical
   skeleton → Bento names (`mPelvis, mSpine1…, mChest, mNeck,
   mHead, mCollar/Shoulder/Elbow/Wrist…, mHip/Knee/Ankle…,
   mHand*`, `mFace*`). Tables are data-driven (JSON) so
   community per-head/per-body profiles are possible.
2. **Blend→bone face solver.** ARKit / Unified-Expressions
   weights → Bento face-bone rotations/translations via a
   weighted mapping table + clamping, with per-head gain
   calibration (a 10-second "make these faces" wizard).
   Accept the lossiness: Bento face bones are bones, not
   blendshapes; cheek puff, tongue-out and lip puckering
   have weak or no Bento equivalents on many heads, and each
   creator's head rig weights the same bones differently —
   so one mapping looks right on one head and wrong on
   another. Ship per-head calibration/profiles.
3. **IK where sources are sparse.** VRChat-style 3/6-point
   (head+hands [+hip/feet]) → 2-bone IK for arms/legs;
   SlimeVR already outputs solved poses, so IK mainly serves
   headset-only and camera modes. Foot-planting/locking and
   a "seated mode" are essential for SL's sit-heavy social
   use.
4. **Calibration.** T-pose/A-pose capture, height/arm-span
   entry (the "Autobone" lesson from SlimeVR), tracker-to-bone
   offset storage per avatar.
5. **Smoothing & safety.** One-Euro or Kalman filtering per
   joint (jitter vs lag trade-off exposed as one user slider),
   joint-limit clamping to Bento-sane ranges, NaN/dropout
   hold-last-pose with timeout, and pelvis/root motion
   *decoupled* from the server-authoritative avatar position
   — tracking moves limbs, never teleports the avatar.
6. **Priority arbitration with the normal animation system.**
   Tracked pose layers *under* sit animations and *over*
   idle/AO for the affected bones, with per-bone masks (e.g.
   "track upper body only while seated") — mirroring how SL
   animation priorities already composite assets.

Hands transfer almost 1:1 (OpenXR/Ultraleap's 26 joints ⊃
Bento's wrist + 15 finger joints per hand; finger curl from
joint angles directly) — the highest-fidelity, lowest-risk
mapping in the whole project. Eyes are the lowest payoff:
gaze retargets to small rotations of `mEyeLeft/Right` where
rigged, else head micro-movement; do it after face.

## 7. Sinks

### 7.1 Local pose sink — works today

Overrides the local viewer's animation state for the user's
own avatar, pre-render: arbitrary live bone posing from any
stream, full Bento. Local only — the avatar looks normal
(idle/walk assets) to everyone else. Uses: first-person VR
arms/body, mirrors/self-view, photography, VTuber-style
capture of the user's own client. Always shippable, no
server cooperation, works on SL + OpenSim. Guard: local
root/pelvis motion must not fight the server-authoritative
avatar position (§6.5).

### 7.2 Asset-trigger quantiser — remote-visible today

Tracking is quantised into states, and states trigger
pre-uploaded animation assets through the normal animation
system (`llStartAnimation` / gestures / AO pattern), which
the simulator replicates to all viewers. Examples: jaw-open
amount → choose among 3 mouth animations; hand-gesture
classification → finger animation asset; expression
classifier → face animation asset. The SL "facial
expressions" (system ones) are a quantisation target too —
whole-expression triggers, not a continuous channel. AO
systems (`llSetAnimationOverride`) only swap which *asset*
plays for locomotion states; they cannot accept pose data.
Latency includes script/asset round-trips; update rates are
coarse — design triggers as *states*, not streams.

### 7.3 Dormant network sink — Puppetry-shaped, capability-gated

The missing channel, built to the shape of Linden Lab's
shelved Puppetry (2022) so it can wake up if a simulator
ever advertises it:

- Puppetry's architecture, from the research: a Puppetry
  Viewer runs a plug-in which supplies joint movement
  instructions; the movement data is converted to animation
  format and applied to the local avatar, **streamed to the
  Second Life server and relayed to other nearby viewers**
  who apply the same conversion. Plugins were LEAP processes
  (LLSD Event API Plug-in): a side process launched by the
  viewer, communicating over stdin/stdout with LLSD events.
  Server side was capability-gated and only ever enabled on
  the Preview (beta) grid, in three regions (Bunraku,
  Marionette, Castelet).
- Status now: the Puppetry project viewer was withdrawn
  (reported May 2024); at the Simulator User Group, 6 Oct
  2026: *"The Puppetry project remains shelved."* Treat it
  as a *specification to mirror*, not a service to depend
  on. OpenSim: no evidence found of a compatible
  implementation — assume none until tested.
- The sink therefore stays dormant behind a region-capability
  check: it enables only if a region advertises the
  capability, and the local-pose + quantiser sinks never
  wait on it. Its exact wire format is an open question
  (§13, decision 4) — mirror LL's LEAP/LLSD event shape or
  design fresh — and it is deliberately *not* decided here,
  because a dormant sink's format is cheap to change later
  and expensive to get wrong now.
- The political template for ever waking it: Game Control
  (viewer 26.4 alpha → 26.5), which sends controller data to
  the server for LSL scripts — proof the Lab *can* ship such
  channels, with the exact consent pattern (a user opt-in
  checkbox, "Send GameControl Data to Server") a future pose
  channel would need. The Puppetry wiki's own warning is
  worth citing when pitching the design: *"Only run plugins
  from a source that you trust. Currently there is no safety
  mechanism to protect against malicious plugins"* — the
  gap this host's declared permissions (§9) are designed to
  close.

## 8. Latency budgets

Avatar path only; the head path stays in OpenXR and is
excluded. All figures are the research's engineering
estimates (LAN, to be measured) unless a source gives one:

| Stage | Budget | Notes |
|---|---|---|
| Sensor → bridge (LAN UDP / on-device) | 5–30 ms | SlimeVR Wi-Fi and iPhone relays sit at the top of this range |
| Bridge → pose bus → retarget+IK+smoothing | 5–15 ms | Smoothing is the deliberate cost: ~1 frame at 60 Hz |
| Local render | 1 frame (11–16 ms) | **Total local: ≈30–60 ms** — feels responsive for body/face; the number to prototype against |
| Remote-visible via asset triggers | 200 ms–1 s+ | Asset fetch (first play), script and simulator replication delays dominate; design triggers as *states*, not streams |
| Remote-visible via hypothetical Puppetry channel | Unknown | LL's 2022 design converted poses to animation data server-side; no performance data was published that the research could verify |

## 9. The plugin host, generalised

Toy Bridge (§8 of its doc) defined the plugin shape for one
plugin: a single loadable bundle (manifest + code + assets),
declared permissions shown in plain language before first
run, install / enable / disable / uninstall from a viewer
Plugins panel, disabling stops everything immediately,
distribution from GitHub releases plus a registry file. This
doc generalises that shape into the host both plugins share:

- **One host, many plugins.** The host loads bundles,
  enforces declared permissions, and owns the lifecycle.
  Toy Bridge (toy control) and the XR Device Bridge
  (tracking input) are its first two plugins; a third plugin
  reuses the host, it does not re-specify it.
- **Declared permissions, per plugin, enforced below the
  plugin layer** so no plugin or in-world message can bypass
  them — the same rule as Toy Bridge's consent core (§6 of
  that doc), applied to inputs instead of outputs. This
  plugin declares exactly: `network.udp.listen` (OSC/VMC
  listeners), `camera` (MediaPipe source), `midi` (MIDI
  in/out), `bluetooth` (mocopi / SlimeVR-Butterfly dongles,
  later). No file-system or account access. The load dialog
  shows the list in plain language before first run.
- **Side-process shape, with the LEAP lesson fixed.**
  Puppetry's LEAP plugins were side processes over a message
  pipe — the right shape for untrusted tracking code — but
  LEAP had *no* safety mechanism. Linkpoint's permission
  declarations + sandboxing are the differentiator, and a
  genuine selling point if LL ever re-opens the Puppetry
  conversation.
- **Shared lifecycle.** Disabling the plugin stops all
  sources, closes listeners, releases the camera, and returns
  the avatar to its default pose state immediately; plugins
  survive viewer updates and carry their own version +
  update check. A plugin build must contain no credential
  that controls anyone's hardware — the same rule as Toy
  Bridge §7, applied to tracking sources.
- **Core keeps only the consumer.** The Android flagship's
  core keeps the pose-bus consumer (the local pose sink);
  the Rift sibling's core keeps the OpenXR session. Nothing
  else tracking-shaped lives in core.

## 10. Privacy & safety

- **Opt-in per source.** Each listener and the camera source
  is off until the user enables it, per source, in the
  viewer UI. Enabling a source never enables another.
- **Camera frames never leave the device.** MediaPipe runs
  on-device; only landmarks (numbers) enter the pose bus.
  The same rule as the Quest eye-tracking privacy posture
  (opt-in, on-device only, never logged/reported), extended
  to the whole bridge.
- **Face/eye data is weights, never images.** Raw camera
  images are never exposed by the sources this bridge
  consumes (Quest Pro exposes abstracted weights only,
  behind per-app user permission + Meta data-use policy
  obligations; ARKit exposes blendshapes, not frames).
  The bridge accepts weights and landmarks; it never asks
  a source for frames.
- **No pose logging.** Pose frames are not written to disk,
  not sent anywhere except the sinks the user enabled, and
  not included in bug reports. A pose stream is intimate
  data; the default is that it evaporates.
- **Stop is everywhere.** A persistent "Stop tracking"
  control in the plugin panel returns the avatar to its
  default pose state; logout / disconnect / grid teleport
  failure all stop tracking. A crashed viewer, dropped
  connection, or dead source therefore fails to *default
  pose*, never to stuck-on.
- **Provenance is honest.** §5's flags are shown in the UI
  where they matter (calibration screen, sink status) and
  are never silently upgraded — an ESTIMATED foot is labelled
  ESTIMATED even when it looks right.

## 11. Screens the plugin adds

Inside the viewer's Plugins panel and its own settings
surface (the design system's Settings rules apply, including
the keyboard rule: every text field stays above the keyboard):

- **Sources:** per-source rows (OSC, VMC, MediaPipe camera,
  MIDI, bHaptics-out) with enable toggles, endpoint/ports,
  live status (frames/s, last-frame age, dropout count).
- **Calibration:** T-pose/A-pose capture, height/arm-span
  entry, tracker-to-bone offsets per avatar, per-head face
  gain wizard ("make these faces"), seated-mode toggle,
  smoothing slider (jitter vs lag).
- **Pose:** live provenance display (which joints are
  TRACKED / IK_SOLVED / ESTIMATED / DEFAULT right now),
  per-bone masks ("track upper body only while seated"),
  Stop tracking.
- **Sinks:** local pose on/off, asset-trigger quantiser
  thresholds (which expressions/gestures map to which asset),
  dormant network sink status (capability advertised or not
  — never user-enableable while no region advertises it).
- **Log:** recent source connects/disconnects and stops
  (owner-visible only), so behaviour is auditable after the
  fact. No pose data in the log.

## 12. First prototype steps (from the research §6.4)

1. **Bridge + local face/hands on the Android flagship
   (2–4 weeks class).** OSC/VMC listener plugin; feed it
   from iFacialMocap (iPhone) and VSeeFace (desktop) for
   face, and from the phone's own MediaPipe Face/Holistic
   for the no-extra-hardware case. Sink = local-only Bento
   face + finger posing in a mirror/self-view scene.
   Validates: plugin permissions UX, blend→bone solver,
   per-head calibration. *Success metric: a user sees their
   own Bento head smile/nod in the mirror at <60 ms.*
2. **Body: SlimeVR + camera pose → local full-body
   (next).** Consume SlimeVR Server's OSC tracker output
   and MediaPipe Pose landmarks into the same pose bus;
   implement IK, seated mode, foot planting. Demo in first
   person (look down, see your legs) — the single most
   compelling VR-adjacent demo available without a headset.
   *Success metric: a 6-point SlimeVR set and a 0-cost
   phone-camera mode both drive the same avatar with one
   calibration flow.*
3. **Rift sibling: OpenXR shell + remote-visible quantiser
   (parallel track).** (a) Minimal OpenXR stereo viewer mode
   following the Firestorm-VR-Mod minimalism lesson (head
   pose + laser UI quad, seated, reprojection on, quality
   governor) on Quest 3 via Link and SteamVR/Index; hands
   from `XR_EXT_hand_tracking` feeding the *same* pose bus
   from steps 1–2. (b) The quantiser: jaw/gesture/expression
   classifiers → pre-uploaded animation assets, so tracked
   users are *somewhat* expressive to bystanders on today's
   grid. (c) Write the Puppetry-shaped network sink behind
   a region-capability check, and open a conversation with
   LL (citing Game Control as precedent) — do not block
   (a)/(b) on it.

## 13. Open questions — decisions (D234)

Decided 2026-12-05 under Joe's Dec 4 work-through directive
("work through everything"), via the W22 queue direction,
using the designing-architecture decision shape (context /
options / decision / consequences). Four of the five are
decided; the dormant sink's wire format is HELD — see
decision 4.

### Decision 1 — Wire formats: OSC + VMC — DECIDED

**Context.** Every device Linkpoint cares about already
speaks, or can be bridged to, OSC in the VRChat conventions
or VMC-over-OSC (§4). The alternative is bespoke per-device
core code, which the research rejects and §1 rejects.

**Decision.** The bridge listens to OSC (§4.1) and VMC
(§4.2) and nothing else at the wire level. **Consequences:**
SlimeVR, Vive/Tundra, mocopi, iFacialMocap, VSeeFace,
MocapForAll, Rokoko and XR Animator all arrive through
these two listeners with no further integration work; a
device with no OSC/VMC bridge waits.

### Decision 2 — MediaPipe camera source lives in the plugin — DECIDED

**Context.** §4.3: the phone camera is the zero-hardware-cost
tracking source, but camera access must be a declared,
user-granted permission.

**Decision.** MediaPipe runs as an in-plugin library behind
the plugin's declared `camera` permission (§9), converting
landmarks to pose-bus frames in-process. **Consequences:**
frames never leave the device (§10); the source can be
disabled without touching the listeners; a side-process
camera source is not needed at v1.

### Decision 3 — No dedicated SlimeVR listener at v1 — DECIDED

**Context.** SlimeVR Server already emits OSC and VMC; a
dedicated listener would duplicate its protocol surface for
one vendor's SKU.

**Decision.** SlimeVR arrives via the OSC/VMC listeners.
**Consequences:** support the *protocol*, not the SKU — the
same rule covers Butterfly/Smol DIY builds and any future
SlimeVR-compatible server without a plugin change.

### Decision 4 — Dormant sink wire format: HELD, not decided

**Context.** §7.3: the Puppetry-shaped network sink stays
dormant until a region advertises the capability. Its format
could mirror LL's LEAP/LLSD event shape (the 2022 design) or
be designed fresh.

**Decision.** HELD for a later cycle, when the primary
Puppetry spec is in front of us and the sink is closer to
waking. **Consequences:** nothing blocks — the local-pose
sink and the quantiser (§7.1–7.2) ship without the dormant
sink's format; a dormant format is cheap to change later
and expensive to get wrong now. The sink's *shape*
(capability-gated, pose→animation conversion, relayed by
the simulator) is recorded in §7.3 and does not depend on
the choice.

### Decision 5 — bHaptics OSC-out + MIDI in the bridge — DECIDED

**Context.** §4.5: haptics and MIDI are open-protocol
streams the bridge can carry at near-zero cost, but SL has
no avatar-contact event stream, so bHaptics contact events
would be synthesised locally.

**Decision.** MIDI-in (triggers/parameters) and MIDI-out are
in at v1; bHaptics OSC-out is in as an output, with contact
events synthesised from viewer-local collisions/proximity
only and labelled local-only. **Consequences:** no
proprietary haptics SDK in core or plugin; no claim that
bystanders' actions drive the user's haptics — the contact
synthesis is the user's own viewer observing their own
scene.

## 14. What this doc does NOT do

- **No per-device core code** (§1) — a device with no
  OSC/VMC bridge waits.
- **No Cardboard mode.** Phone-in-a-holder VR died
  industry-wide (Cardboard/Daydream discontinued by Google);
  Lumiya's Cardboard mode is the precedent for *not*
  resurrecting it. Standalone Quest-class hardware replaced
  it.
- **No "Quest 3 face tracking" claim.** Quest 3/3S have no
  face cameras; Meta offers only microphone
  Audio-to-Expressions there. Any vendor claiming otherwise
  is selling the audio feature.
- **No promise on Steam Frame, SlimeVR Butterfly, or
  VRChat SDK 3.10.6 details** — respectively lottery
  availability, pre-order hardware, and secondary coverage
  at research time (research §6.5). The doc supports
  protocols, not SKUs or unverified addresses.
- **No remote puppetry on today's grid** (§2). The doc
  markets local presence now and remote puppetry if/when
  the simulator channel exists — with the client half
  ready.
