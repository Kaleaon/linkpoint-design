import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView, SPATIAL_AUDIO_SAMPLE_GATES, spatialAudioStatus } from "../theme/constants.js";
import { updateStatusText } from "../data/update.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import GamepadDiagram from "../components/GamepadDiagram.jsx";
import BindingList from "../components/BindingList.jsx";
import BindDialog from "../components/BindDialog.jsx";

export default function Settings() {
  const { state, actions } = useApp();
  const { V, t, bleed, pad, ink } = useTheme();
  const curSub = subView(state, "Settings") || "PREFS";

  const { prefs, toggles, dense } = state;
  const [activeCategory, setActiveCategory] = useState("GRAPHICS");
  // D643 (C.16): My Environments picker state.
  const [envFilter, setEnvFilter] = useState("All");
  const [envQuery, setEnvQuery] = useState("");
  const [envActive, setEnvActive] = useState("Aurora Dawn");
  const ENVIRONMENTS = [
    { name: "Aurora Dawn", kind: "Sky" },
    { name: "Harbor Glass", kind: "Water" },
    { name: "Long Summer", kind: "Day Cycle" },
    { name: "Midnight Reef", kind: "Water" },
    { name: "Legacy Windlight", kind: "Unknown type" },
  ];
  const envRows = ENVIRONMENTS.filter(
    (e) =>
      (envFilter === "All" || e.kind === envFilter) &&
      (!envQuery.trim() ||
        e.name.toLowerCase().includes(envQuery.trim().toLowerCase())),
  );
  // D671 (mirror 594 / Android PR #662): scaled-scene render-scale
  // readout — same copy as vanilla. 1.00x is native, never "active
  // scaling"; HUD/text stay native; no GLES 3 target explains
  // itself; bloom failure degrades bloom only, never latches.
  const rsMode = (state.renderScale || {}).mode || "native";
  const RS_COPY = {
    native: ["RENDER SCALE 1.00× · NATIVE",
      "Scene renders at full resolution. Dynamic scaling is armed but not scaling — telemetry must not call 1.00× active."],
    scaled: ["RENDER SCALE 0.72× · SCALED",
      "Ladder 0.50 / 0.65 / 0.72 / 0.80 / 0.90 / 1.00, steps held by 0.03 hysteresis and a 500 ms cooldown. HUD and text stay at native resolution; only the 3D scene scales. Draw distance never drops below its 64 m floor to chase frame rate."],
    unsupported: ["RENDER SCALE UNAVAILABLE · NEEDS GLES 3",
      "This GPU/driver reports no GLES 3 offscreen target, so the scene renders direct at native resolution. The setting explains itself instead of silently doing nothing."],
    degraded: ["RENDER SCALE 0.80× · BLOOM DEGRADED",
      "Bloom target allocation failed, so bloom is off and the scene keeps rendering — degraded, not broken, and not permanently latched; it retries when conditions change."],
  };

  // D677 (mirror 597 / Android PR #798): planet render-budget
  // readout — same copy as vanilla. Cap reasons distinct; unknown
  // never guesses STANDARD; unsupported notice shown, Leave enabled.
  const pbMode = (state.planetBudget || {}).mode || "standard";
  const PB_COPY = {
    standard: ["PLANET BUDGET · STANDARD APPLIED",
      "Mesh tier STANDARD, no 30 FPS cap, dynamic resolution 1.00×, AA and dither at full quality. This is the applied budget as measured — a missing or non-finite reading shows as unknown, never a guessed STANDARD."],
    constrained: ["PLANET BUDGET · CONSTRAINED · 30 FPS CAP",
      "Mesh tier LOW, frame rate capped at 30 FPS because this device is constrained, dynamic resolution 0.72×, AA reduced and dither off. The cap reason is named, not folded into a generic low preset."],
    battery: ["PLANET BUDGET · BATTERY · 30 FPS CAP",
      "Mesh tier LOW, frame rate capped at 30 FPS to protect battery, dynamic resolution 0.80×, AA reduced. Lifting the cap is a battery choice, so the reason stays visible while it applies."],
    thermal: ["PLANET BUDGET · THERMAL · 30 FPS CAP",
      "Mesh tier LOW, frame rate capped at 30 FPS while the device is hot, dynamic resolution 0.65×, AA and dither reduced. The cap lifts when temperature recovers — it is not a permanent preset change."],
    pip: ["PLANET BUDGET · PICTURE-IN-PICTURE · 30 FPS CAP",
      "Planet is occluded in picture-in-picture, so mesh tier drops to LOW and frame rate caps at 30 FPS at 0.50× dynamic resolution. Returning to full screen restores the previous budget."],
    unsupported: ["PLANET BUDGET · TRIM / PRE-FLIGHT UNSUPPORTED",
      "This GPU/driver cannot run planet trim or pre-flight checks, and that notice is shown here rather than claimed elsewhere. Leave planet stays enabled, post-processing controls are disabled with this reason instead of sitting dead, and the trim registry lists every renderer — one slot never hides another."],
  };

  // D679 (mirror 604 / Apple #208): single viewport-host readout —
  // same copy as vanilla. One host, backend-keyed; recreation
  // preserves camera/FOV/selection; budgets/LOD as measured.
  const vhMode = (state.viewportHost || {}).mode || "single";
  const VH_COPY = {
    single: ["VIEWPORT HOST · ONE HOST · FILAMENT 1.81",
      "One viewport host owns the 3D view, keyed to the active backend. Graphics settings apply in place — changing quality never spawns a second host or restarts the session."],
    recreate: ["VIEWPORT HOST · RECREATED IN PLACE",
      "The backend switched, so the host was recreated in place. Camera, FOV, exposure and selection were snapshotted first and restored after — the view you had is the view you keep, not a reset to defaults."],
    cache: ["VIEWPORT HOST · TEXTURE CACHE 412 / 512 MB",
      "Texture and cache budgets are shown as measured, with eviction state named: oldest unused entries evict first. Eviction is never a silent flush-all, and a failed allocation degrades one feature, not the scene."],
    lod: ["VIEWPORT HOST · LOD HISTOGRAM",
      "Mesh LOD distribution as measured: 62% high, 27% medium, 11% low. The histogram is a readout, not a target — an unknown bucket shows as unknown, never invented to fill the chart."],
    degraded: ["VIEWPORT HOST · DEGRADED — DROPS NAMED",
      "Two texture uploads were dropped and terrain is one revision stale; both are named here with retry, not hidden. No placeholder identity or eye position is invented while the real data reloads."],
  };


  // D681 (mirror 605 / Apple #211): platform-build readout —
  // same copy as vanilla. Per-SDK slices fail-closed; fallback
  // labelled; per-prim immersive binding; voice absence named;
  // a11y/movement ungated.
  const pfMode = (state.platformBuild || {}).mode || "slices";
  const PF_COPY = {
          slices: ["PLATFORM BUILD \u00b7 PER-SDK SLICES",
            "macOS Metal, iOS and visionOS each ship as their own named slice from one codebase \u2014 no platform rides inside another's build. A missing slice fails the build closed and is named here; it is never silently skipped."],
          fallback: ["PLATFORM BUILD \u00b7 FALLBACK VIEWPORT",
            "The live Metal viewport is unavailable on this slice, so the fallback viewport is running and says so. A fabricated empty scene is never presented as the live view."],
          immersive: ["PLATFORM BUILD \u00b7 IMMERSIVE PRIM BINDING",
            "In the immersive slice each prim binds its own callback slot, so selecting one prim never overwrites another's handler. Binding state is shown per prim, not as one shared slot."],
          voice: ["PLATFORM BUILD \u00b7 VOICE SLICE ABSENT",
            "Voice is not in this platform slice, and that absence is labelled here with its reason instead of a dead button. Text chat, movement and accessibility controls remain fully available."],
          ungated: ["PLATFORM BUILD \u00b7 ACCESS UNGATED",
            "Accessibility and movement are never gated behind slice or immersive availability. Whatever slice is running, focus, labels and locomotion stay reachable."],
        };

  // D683 (mirror 606 / Apple #195): focus-provenance readout —
  // same copy as vanilla. One shared wrapper; two-colour ring;
  // canvas surfaces focusable; header focus + restore; CI
  // guardrail against bare focusable.
  const fpMode = (state.focusProvenance || {}).mode || "wrapper";
  const FP_COPY = {
          wrapper: ["FOCUS · ONE SHARED WRAPPER",
            "Every custom control — chips, rail and tab buttons, panel triggers, filter pills — takes focus through one shared wrapper that owns the focus state and the ring. No control hand-rolls its own focusable, and none suppresses the system focus effect without the custom ring replacing it."],
          ring: ["FOCUS · TWO-COLOUR RING",
            "The ring is two colours, ring plus halo, contrast-verified against the surface it sits on, so focus stays visible on every palette and every background — not a single outline that vanishes on a busy scene."],
          canvas: ["FOCUS · CANVAS SURFACES",
            "Drawn surfaces are focusable too: the radar scope, the minimap canvas and the inventory texture preview take keyboard and accessibility focus through the same wrapper, keeping their labels and gestures. A canvas is never a keyboard dead end."],
          header: ["FOCUS · PANEL HEADER + RESTORE",
            "When a tool panel appears, its header takes accessibility focus so a screen-reader or keyboard user lands on the panel they just opened; closing it returns focus to the control that opened it, never to nowhere."],
          guardrail: ["FOCUS · CI GUARDRAIL",
            "A static check rejects any bare focusable, or a suppressed system focus effect with no custom ring, before it ships. Focus provenance is enforced in CI, not left to each new control remembering the rule."],
        };

  // D685 (mirror 607/608, #187): localization-ratchet readout —
  // same copy as vanilla.
  const lzMode = (state.localization || {}).mode || "coverage";
  const LZ_COPY = {
          coverage: ["LOCALIZATION · PER-SURFACE COVERAGE",
            "Coverage is shown per surface across the 13 registered surfaces, not as one app-wide percentage. Each surface names its state — translated, needs review, stale or unmigrated — and plural forms and right-to-left layout count as coverage, not just string count."],
          offenders: ["LOCALIZATION · HARDCODED OFFENDERS",
            "Hardcoded strings are listed by surface with a count against the ceiling. A marker inside a string literal or a comment is not a localized string and earns no credit; the scan reads code, not comments."],
          ratchet: ["LOCALIZATION · RATCHET ONLY MOVES DOWN",
            "The offender ceiling can only fall. Regenerating the baseline to make a red check green, or re-baselining upward, is rejected — the ratchet records progress, it does not forgive regression."],
          claimed: ["LOCALIZATION · CLAIMED ≠ MIGRATED",
            "A surface claimed as localized while its strings are still hardcoded shows as partial, with the unmigrated count named. Claimed coverage never reads as full coverage."],
          unknown: ["LOCALIZATION · CHECKER ABSENT = UNKNOWN",
            "If the coverage checker cannot run, the state is unknown and fails closed. A missing checker is never shown as a pass, and a duplicate key is an error, not a silent overwrite."],
        };

  // D685 (mirror 607/608, #167): world-tools capability readout —
  // same copy as vanilla.
  const wtMode = (state.worldTools || {}).mode || "granted";
  const WT_COPY = {
          granted: ["WORLD TOOLS · CAPABILITY GRANTED",
            "A world tool enables only when every capability it needs is granted — all of them, not any one of them. The granted set is named on the tool, so why it is enabled is never a guess."],
          readonly: ["WORLD TOOLS · READ-ONLY, REASON NAMED",
            "Missing a write capability, the tool stays visible and read-only with the missing capability named. It is never hidden without explanation and never enabled on partial credit."],
          pending: ["WORLD TOOLS · REQUEST PENDING",
            "While a capability request is in flight the tool shows pending and stays disabled. Nothing is granted optimistically, and a denied request returns to read-only with the denial stated."],
          destructive: ["WORLD TOOLS · DESTRUCTIVE CONFIRMATION",
            "A destructive world action confirms first, naming its scope and count — what will change, how many objects, and that it cannot be undone — before anything runs."],
          invalid: ["WORLD TOOLS · INVALID FAILS CLOSED",
            "Invalid or unknown wire values fail closed: an unrecognised sale type is never shown as for-sale, an unknown area kind stays unknown, and derender defaults off. Bad data never becomes a permissive default."],
        };

  // D687 (mirror 612, Android #851): teleport-failure readout —
  // same copy as vanilla.
  const tfMode = (state.teleportFailure || {}).mode || "expected";
  const TF_COPY = {
          expected: ["TELEPORT · EXPECTED REJECTION",
            "The destination refused the teleport for a known reason — a full region, a ban, or no landing point. You see that reason in plain, localized words, with what to try next; an expected refusal is not auto-reported as a bug."],
          unexpected: ["TELEPORT · UNEXPECTED FAILURE",
            "Something failed that should not have. The failure is auto-reported with a reference you can quote, and you are offered a retry — the report carries the technical detail so the message you read does not have to."],
          invalid: ["TELEPORT · DESTINATION NO LONGER VALID",
            "The teleport target or session is no longer valid. Retry once; if it fails the same way, log out and back in before trying again. The raw server token behind this state is never shown as the explanation."],
          unknown: ["TELEPORT · UNRECOGNISED REASON",
            "The server answered with wording Linkpoint does not recognise. You get a plain teleport-failed message and a retry, not the raw server text; the original wording is kept in diagnostics for a report, not pasted into the headline."],
          provenance: ["TELEPORT · REASON SOURCE NAMED",
            "Every classification says where it came from: a reason the server actually sent, or a defensive fallback Linkpoint inferred. Prefixed server tokens are normalised before matching, so a known reason is not missed — and a fallback is never presented as server evidence."],
        };

  // D689 (mirror 613, Apple #207): profile/contacts readout —
  // same copy as vanilla.
  const pcMode = (state.profileContacts || {}).mode || "profile";
  const PC_COPY = {
          profile: ["PROFILE · HONEST STATES",
            "A profile reads loading, loaded, unavailable or pending as itself — never a fabricated bio or UUID to fill the gap. Unknown presence stays unknown, not Offline, and groups list only groups that are actually theirs."],
          contacts: ["CONTACTS · FRIENDS FIRST",
            "Friends sort before local contacts, online before offline within each. Your local notes ride with the person, and a location link is offered only when it is a real Second Life URL — any web link does not qualify."],
          ambiguous: ["CONTACTS · AMBIGUOUS NAME",
            "Two people share a name, so nothing merges on the name alone. The match stays visibly ambiguous until an identity actually confirms it; a corrupt contacts store is named as corrupt, never shown as an empty list."],
          textbox: ["TEXT BOX · BYTES COUNTED",
            "A script text box counts UTF-8 bytes against its 254-byte limit as you type, with the count tied to the field for assistive tech. A refused reply stays queued with its text intact; it leaves the queue only when it is actually sent."],
          verbs: ["PROFILE ACTIONS · PENDING IS NOT DONE",
            "Friend, teleport and mute actions show pending until the grid confirms — dispatched is not acknowledged, and nothing mutates optimistically as if it had succeeded. Every label is localized, never hardcoded English."],
        };

  // D691 (mirror 614, Apple #216): staged-engine readout —
  // same copy as vanilla.
  const seMode = (state.stagedEngine || {}).mode || "stable";
  const SE_COPY = {
          stable: ["ENGINE · STABLE BY DEFAULT",
            "The shipped renderer stays the default. The experimental Filament engine is an opt-in, persisted across restarts, never silently promoted — and if it cannot start, the fallback renderer is named, not hidden behind a black frame."],
          optin: ["ENGINE · OPT-IN THAT REACHES",
            "The experimental toggle is reachable from settings and says what flipping it does before you flip it: the viewport remounts, the scene reloads. A read-only or dead configure path is never presented as a working switch."],
          effects: ["EFFECTS · ONE TYPED CONTROL",
            "SSAO, anti-aliasing and screen-space reflections move as one typed control, so a preset cannot half-apply. Changing the combined setting preserves your fine-tuned parameters instead of discarding them in silence."],
          lod: ["LOD HISTOGRAM · HONEST BUCKETS",
            "The level-of-detail histogram counts world geometry only — avatars and HUD attachments are excluded and say so. Anything unclassifiable lands in a named invalid/unknown bucket, never quietly folded into a real level."],
          defects: ["ENGINE · NO INVENTED EYE",
            "An invalid engine value is rejected or its coercion is named; it never becomes a different setting behind your back. The camera eye is measured, never fabricated to make a frame render."],
        };

  // D693 (mirror 615/616, Apple #192): state-observation readout —
  // same copy as vanilla.
  const soMode = (state.stateObservation || {}).mode || "owner";
  const SO_COPY = {
          owner: ["STATE · ONE OWNER",
            "Every piece of UI state has one writable owner; every other surface reflects it. A duplicated snapshot store is not a cache, it is a second truth waiting to disagree — when two copies differ, the screen is wrong no matter which one it shows."],
          derived: ["STATE · DERIVED, NOT STORED",
            "Derived values are projections computed from their source, never stored duplicates. Invalidation is per-property, an equal value does not rebuild the screen, and a claimed migration count is checked against the actual count, not the grep."],
          ignored: ["STATE · IGNORED MEANS UNREAD",
            "A field may be ignored only when nothing on screen reads it. Ignored-but-UI-read is stale UI by construction, and completeness proven by searching for a marker is not completeness at all."],
          lifecycle: ["STATE · LIFECYCLE-GATED",
            "Collection follows the screen lifecycle: stopped means silent, restarting replays the latest value only, and a one-shot event fired while stopped can be lost — that loss is named, not papered over. Busy and error are observed state, reset on success and on logout."],
          defects: ["STATE · NO STALE MASKS",
            "A coarse login snapshot must not outlive logout, presentation state is observed rather than masked by imperative focus, and thread isolation is even across stores. Type-keyed lookup traps and unconditional control state are defects, not shortcuts."],
        };

  // D695 (mirror 617/618): voice/identity readout — same copy
  // as vanilla.
  const viMode = (state.voiceIdentity || {}).mode || "ready";
  const VI_COPY = {
          ready: ["VOICE · RECONNECT WHEN ACTIONABLE",
            "The reconnect cue is a derived projection, not a stored flag: it appears only while voice is connected, no ICE restart is running, and the scene is active. When it shows, it is a real 48pt/dp target with a filled, labelled signifier — never a dimmed button that does nothing."],
          restart: ["VOICE · RESTART IN PROGRESS",
            "While an ICE restart runs in the active scene, the state is announced once and the reconnect cue withdraws — pressing it could not help. The announcement names the restart; it does not repeat on every retry tick."],
          idle: ["VOICE · IDLE STAYS SILENT",
            "Idle voice announces nothing. No reconnect cue, no status chatter, no badge for a channel nobody is using — silence is the correct signifier when there is no action to take."],
          identity: ["IDENTITY · SAME NAME, NEW AGENT",
            "Account identity is tracked by agent and session, not by display name. Switching to a same-name different agent refreshes every bound pane even when the content looks identical, and a renewed session refreshes again — an A-B-A return is a new session, not the old one resumed."],
          defects: ["IDENTITY · NO STALE SESSION",
            "A stale account header from an untracked account field, a silent session replacement leaving bound UI stale, triplicated opt-in copies, and a discarded selection result with invented detail text are defects. One writable owner, others reflect; what the screen shows is what was selected."],
        };

  // D697 (mirror 619): unpack readout — same copy as vanilla.
  const urMode = (state.unpackRez || {}).mode || "rez";
  const UR_COPY = {
          rez: ["UNPACK · DISTANCE BEFORE REZ",
            "Rezzing from a box carries its measured distance with the request — item, distance, and a completion callback travel together. The distance shown is the distance used; it is never dropped, rounded into a guess, or replaced by a default when the real value is missing."],
          progress: ["UNPACK · PROGRESS, NOT A SPINNER ALONE",
            "While items rez, the pending state says how far it has got — count and status text, not a bare spinner — and the trigger stays disabled so a second press cannot start a duplicate unpack. Past a few seconds the count is the feedback; silence reads as a hang."],
          done: ["UNPACK · DONE NAMES ITEM AND COUNT",
            "Completion arrives as two things together: the item name and a summary whose counts are verified against what actually rezzed. The done state stays put to be read — no blink-and-miss confirmation, and no summary written from what was requested instead of what landed."],
          partial: ["UNPACK · PARTIAL SAYS WHAT MISSED",
            "When some items do not rez, the summary says so in place: how many landed, how many missed, and what to do next. A partial unpack never wears the success state, and the failure is named with the item, not buried in a generic error."],
          defects: ["UNPACK · NO INVENTED SUMMARY",
            "A dropped rez distance, an unpack count that does not match the objects in world, a summary copied from the request, and a silent partial are defects. What the done line claims is what was verified — anything else gets re-queued, not explained away."],
        };

  // D700 (mirror 621): session/language readout — same copy as vanilla.
  const slMode = (state.sessionLanguage || {}).mode || "logout";
  const SL_COPY = {
          logout: ["SESSION · LOGOUT ACTUALLY ENDS IT",
            "The logout control fires the real session-end path: the epoch changes, session state resets, and the surface returns to signed-out. A button that only disables the dock while session data stays live is not logout — it is a dead control wearing the label."],
          cleared: ["SESSION · CLEARED VS KEPT, NAMED",
            "Session end clears what belongs to the session — identity, presence, bound UI — and keeps what belongs to the install, like language and device prefs. The split is stated on the surface, so nobody has to guess what survived or what leaked into the next login."],
          language: ["LANGUAGE · RETRANSLATE, KEEP THE TEXT",
            "Switching language retranslates labels in place from translation keys — entered text, selection, and cursor stay exactly where they were. Missing strings fall back, never blank; longer translations and right-to-left mirroring are layout inputs, not surprises."],
          merge: ["CONTACTS · MERGE BY UUID ONLY",
            "Contacts merge on UUID alone, never on a matching display name. Unknown presence reads as unknown, not offline; a corrupt store is named as corrupt, not shown as an empty list; re-adding a duplicate changes nothing and publishes nothing."],
          defects: ["SESSION · NO DEAD LOGOUT",
            "A logout that does nothing, session data retained behind a disabled dock, typed text lost to a language switch, a name-based contact merge, corrupt-as-empty, and a duplicate add that republishes are defects. Session end and language change are state transitions, not label swaps."],
        };

  // D702 (mirror 622): capability/hub readout — same copy as vanilla.
  const chMode = (state.capabilityHub || {}).mode || "host";
  const CH_COPY = {
          host: ["TOOL HOSTS · AVAILABILITY, NOT FABRICATION",
            "A docked tool host reports one of three states: unavailable, pending-base, or available. Pending means the base capability is not ready yet, so its contents are unknown — never shown as empty, and never filled with a fabricated panel to make the dock look complete."],
          hub: ["SETTINGS HUB · LABELS PREDICT CONTENTS",
            "Settings gathers in one shallow hub whose labels say what is inside before it is opened. Category names use the user's words, stay identical in navigation, headings, and empty states, and no setting hides behind an orphaned path or a dead end."],
          notifications: ["NOTIFICATIONS · PRIVATE / GROUP / WORLD",
            "Notification categories split by provenance — private, group, and world — each with its own switch. A legacy setting migrates through a named fallback: the surface shows which category inherited it, so an old toggle is never silently reclassified or dropped."],
          catalog: ["LANGUAGE CATALOG · COVERAGE WITH A RATCHET",
            "Every user-facing string comes from the typed catalog, and coverage is stated, not implied. The hardcoded-string count is a ratchet that only moves down: new text joins the catalog, missing translations fall back visibly, and 100% means measured, not hoped."],
          defects: ["HOSTS · NO FABRICATED PANELS",
            "A pending host shown as empty, an unavailable tool dressed as available, one platform's renderer removal treated as universal, a brittle audit needle standing in for coverage, and rewriting an unchanged set are defects. Availability is reported, never invented."],
        };

  // D704 (mirror 623): chat-log export readout — same copy as vanilla.
  const ceMode = (state.chatLogExport || {}).mode || "export";
  const CE_COPY = {
          export: ["CHAT LOG EXPORT · REAL PLAIN TEXT, UTF-8",
            "Export hands over the actual log as UTF-8 plain text — a file to save, text to copy, or a drag payload — with its scope, line count, and a suggested filename stated before it leaves. The data representation comes first; a string proxy that throws when only the proxy is registered is never the export path."],
          empty: ["EMPTY LOG · SAID PLAINLY, NOT EXPORTED BLANK",
            "A log with nothing in it says so in place and offers no export: no empty file, no blank clipboard, no success toast for zero lines. Empty is a state to read, not a failure to retry — and it is distinct from a log that failed to load, which names the failure instead."],
          hosts: ["COMMERCE & TASK HOSTS · PENDING IS NOT EMPTY",
            "Commerce and task hosts report pending or unavailable honestly while their base capability is not ready. A pending host's contents list reading [] means not yet known, never proven empty — no fabricated rows, no zero-count claim, and no purchase or task action offered until the host is available."],
          audit: ["LOCALIZED HEADERS · AUDITED BY MEANING",
            "Export and host headers come from the localized catalog, and audits check them by meaning — key, role, and fallback — not by pinning one language's exact string. A header that renders in the wrong language, or a missing string shown blank, fails; a correct retranslation does not."],
          defects: ["EXPORT · NO PROXY-ONLY FAILURE",
            "An export that throws because only a string proxy was registered, a stale comment claiming the proxy is the data, reformatting the log inside every closure that touches it, and brittle exact-count pins that break on a correct change are defects. The bytes are the export; everything else is a view of them."],
        };

  // D706 (mirror 624): deadline/storage readout — same copy as vanilla.
  const dsMode = (state.deadlineStorage || {}).mode || "deadline";
  const DS_COPY = {
          deadline: ["UNPACK VERIFY · DEADLINE FROM TIMING CONFIG",
            "Unpack verification runs against a deadline read from the timing configuration, per operation — never a hardcoded 8000 buried in the tracker. The working state names what it is waiting on, so a slow grid and a stuck unpack do not look the same."],
          timeout: ["DEADLINE REACHED · TIMEOUT SAID, WORKING CLEARED",
            "When the configured deadline passes, the working state clears into an honest timeout that names the operation and its limit. It is not styled as success, it does not spin forever, and what already verified stays counted as verified — only the wait ended."],
          orphan: ["GRIDWEB ORPHANS · KNOWN, NON-LIVE, RECONCILED",
            "Web-storage reconcile clears orphaned GridWeb stores that are known to the registry and no longer live, without waiting on a pending-delete gate to let it run. Cleanup is reported by what it removed, not by a spinner that quietly did nothing."],
          live: ["LIVE VIEWS DEFERRED · FOREIGN STORES UNTOUCHED",
            "A store a live web view is still using is deferred, never yanked from under it, and stores the registry does not know — foreign stores — are left exactly as found. Reconcile owns only what it can name and prove non-live."],
          defects: ["DEADLINES & ORPHANS · NO HARDCODED WAIT, NO GATED SWEEP",
            "A hardcoded 8000 in place of the timing config, a working state with no deadline, a timeout dressed as success, a pending-delete gate blocking orphan reconcile, and deleting a live or foreign store are defects. The deadline is configured, the timeout is named, the sweep touches only known non-live stores."],
        };

  // D708 (mirror 625): profile/SLurl readout — same copy as vanilla.
  const psMode = (state.profileSlurl || {}).mode || "loading";
  const PS_COPY = {
          loading: ["PROFILE OPEN · LOADING FROM THE FIRST FRAME",
            "Opening your own profile with nothing cached, while connected, shows loading from the first frame — the fetch is already running, so the surface says so. It never flashes pending or unavailable for a profile that is simply still arriving."],
          hub: ["HUB DISMISSES BEFORE THE PROFILE PRESENTS",
            "Choosing a profile from the hub dismisses the hub first, then presents the profile — one modal surface at a time, never stacked. The profile dialog is labelled by its title, Escape closes it, and focus lands inside it and returns to the invoking control on close."],
          slurl: ["SLURL CONFIRM · LOCALIZED TITLE, NEVER AUTO-TELEPORT",
            "A SLurl opens a confirmation whose title is localized like every other string, naming where the teleport would go. Nothing moves until the person confirms: following a link is not consent to teleport, and cancelling leaves them exactly where they were."],
          cached: ["CACHED PROFILE · READY AT ONCE, REFRESH NAMED",
            "A cached profile opens ready, with no spinner theatre over data already in hand. If a refresh runs behind it, that refresh is named as refreshing — the cached details stay readable and are never blanked while newer data loads."],
          defects: ["PROFILE & SLURL · NO PENDING FLASH, NO AUTO-TELEPORT",
            "An uncached profile flashing pending or unavailable while its fetch runs, a hub left stacked under the profile it opened, an unlocalized SLurl confirm title, and a SLurl that teleports without confirmation are defects. Loading is said from the first frame, one modal at a time, and teleport waits for a yes."],
        };

  // D710 (mirror 626): profile-offline readout — same copy as vanilla.
  const poMode = (state.profileOffline || {}).mode || "unavailable";
  const PO_COPY = {
          unavailable: ["PROFILE OPEN · UNAVAILABLE, WITH THE REASON",
            "Opening your own profile while disconnected says unavailable, with the reason in your language — you are not connected to a grid. There is no spinner and no fetch is attempted: nothing is loading, so the surface never pretends it is."],
          retained: ["CACHED DETAILS · RETAINED, FLAGGED NOT FRESH",
            "Details already in hand stay readable while disconnected, flagged as retained from before — the unavailable verdict beats cached-ready, so they are never presented as current. Nothing is blanked; the flag, not deletion, carries the honesty."],
          loading: ["CONNECTED AND UNCACHED · LOADING, AS BEFORE",
            "Reconnect and the c625 rule returns: connected with nothing cached shows loading from the first frame while the fetch runs. Loading belongs to a fetch that exists — disconnected never borrows it."],
          retry: ["RETRY WAITS FOR RECONNECT",
            "There is no retry button spinning against a dead connection. Reconnecting is the retry: once the session is back, opening the profile fetches it, and only then can a grid that truly does not answer say so."],
          defects: ["PROFILE OFFLINE · NO LOADING FLASH, NO GRID-TIMEOUT LIE",
            "A loading flash while disconnected, a spinner over a fetch never attempted, a misleading \u201cgrid did not answer\u201d for a profile never requested, cached details dressed as fresh, and an offline retry loop are defects. Disconnected is unavailable with its reason, said at once."],
        };

  // D712 (mirror 627): bounded-download readout — same copy as vanilla.
  const bdMode = (state.boundedDownload || {}).mode || "declared";
  const BD_COPY = {
          declared: ["DECLARED SIZE · CAP DECIDED FROM HEADERS ALONE",
            "When the response declares its length, the cap verdict comes from the headers alone, before the body streams: an over-cap download is refused up front and named as too large, never half-fetched and then blamed on the network."],
          streaming: ["UNKNOWN SIZE · STREAMED BYTES CARRY THE CAP",
            "No declared length — the -1 case — never hangs waiting for a number that is not coming. Bytes are counted as they stream and the same cap stops the download the moment it is crossed, with progress shown against the cap, not a made-up total."],
          forwarding: ["FORWARDING · TASK HANDLER FIRST, COMPLETION TO BOTH",
            "A per-task handler outranks the session handler, and a handler merely being present is not proof it implements a callback — unimplemented events take the default action. Completion reaches both, exactly once, so neither side is left waiting."],
          cancel: ["CANCEL · WHO STOPPED IT IS SAID PLAINLY",
            "Cancelling maps to cancelled, in those words. A cap refusal is not dressed as a user cancel, and a user cancel is not dressed as a failure — the surface says who stopped the download and why."],
          defects: ["BOUNDED DOWNLOAD · NO HANG ON UNKNOWN LENGTH",
            "Checking only the declared length and hanging on -1, treating handler presence as implementation, completing to one side only or twice, and letting a cap refusal read as a cancel are defects. Declared or streamed, the cap decides and says so."],
        };

  // D714 (mirror 628): grid-sweep readout — same copy as vanilla.
  const gsMode = (state.gridSweep || {}).mode || "ordered";
  const GS_COPY = {
          ordered: ["STARTUP ORDER · CUSTOM GRIDS LOAD BEFORE ANY SWEEP",
            "The orphan sweep runs only after the custom-grid list has loaded, so a store is never judged against an empty list. Until that load finishes nothing is removed, and the surface says it is still reading your grids."],
          orphan: ["ORPHANS · ONLY KNOWN, NON-LIVE STORES GO",
            "A store is swept only when it is a known GridWeb store and no live grid claims it. Live views are deferred, foreign stores are left untouched, and every removal is counted and named rather than silent."],
          aliases: ["ALIASES · NAMES ARE CLEANED BEFORE THEY ARE MATCHED",
            "Grid aliases are sanitized before matching, so a case or punctuation variant of a live grid is recognised as that grid — never orphaned by spelling, and never allowed to collide with a different grid."],
          default: ["DEFAULT GRID · UNSUPPORTED NEVER MEANS DELETED",
            "When a backend is unsupported the default grid is kept and named unsupported. Lack of support is a capability verdict, not permission to purge the grid the person falls back to."],
          defects: ["GRID SWEEP · NOTHING VANISHES WITHOUT A REASON",
            "Sweeping before the custom grids load, matching raw unsanitized aliases, purging the default on an unsupported backend, and removing stores silently are defects. Load first, then sweep — and say what went."],
        };

  // D716 (mirror 629): cap-verdict readout — same copy as vanilla.
  const cvMode = (state.capVerdict || {}).mode || "verdict";
  const CV_COPY = {
          verdict: ["CAP VERDICT · DECIDED BEFORE THE CANCEL LANDS",
            "When a download exceeds the cap, the refusal is finished and recorded first; cancelling the transport afterwards is cleanup, never the verdict. The surface says the file was too large — never a cancellation error for a cap rejection."],
          user: ["YOUR CANCEL · STAYS A CANCEL",
            "A cancel the person actually asked for reads as cancelled, with no cap language attached. Only the origin of the stop decides which words the surface uses, so the two endings can never swap places."],
          stall: ["HEADERS ONLY · A STALL IS SAID, NOT WAITED OUT",
            "If headers arrive and the body never follows, the wait is bounded and the stall is named when the bound is reached. A watchdog is a belt, never the only guard holding the surface honest."],
          doubles: ["TEST DOUBLES · LIMITS NAMED, NOT PAPERED OVER",
            "Where a mock or test double cannot reproduce the real transport, that limit is written down beside the check. A green test that never exercised the cancel race proves nothing about the verdict."],
          defects: ["CAP VERDICT · FIRST WORD WINS, AND IT IS THE TRUE ONE",
            "Letting the transport cancel race ahead of the cap verdict, reporting a rejection as cancelled, polling the task response as proof, and letting a compressed length govern the decoded cap are defects. Decide first, then clean up."],
        };

  // D718 (mirror 630): status-notice readout — same copy as vanilla.
  const snMode = (state.statusNotice || {}).mode || "typed";
  const SN_COPY = {
          typed: ["STATUS NOTICE · ONE OWNER, TYPED FROM THE START",
            "Status is a typed notice held by one owner and shown through one projection — never a loose string that any writer can overwrite. What the surface says is decided by the notice's kind, so two subsystems cannot fight over the same line."],
          language: ["LANGUAGE SWITCH · STATUS AND TITLE RE-TRANSLATE",
            "Changing language re-renders the current status and its title in the new language from the typed notice. Nothing is left standing in the old language, and no fresh event has to arrive to make the words current."],
          transient: ["TRANSIENT NOTICE · REDUNDANT SESSION NEWS CANNOT CLOBBER IT",
            "A passing notice stays up for its own lifetime. A redundant session update that changes nothing does not clear it, replace it, or restart its clock — only a real change or its own expiry takes it down."],
          verbatim: ["PROFILE NOTICE · VERBATIM UNTIL IT IS TYPED",
            "A profile notice that has no typed form yet is shown word for word as it arrived — never paraphrased, never dressed up as a kind it is not. Once it is typed, it joins the same single-owner rule as every other notice."],
          defects: ["STATUS NOTICE · OLD WORDS NEVER LINGER",
            "A multi-writer string status, yesterday's language left on screen after a switch, a cancel issued more than once or a throwing finish callback crossing the boundary, and a generation counter wrapping back to a live value are defects. One owner, typed kinds, current words."],
        };

  // D720 (mirror 631): profile-notice readout — same copy as vanilla.
  const pnMode = (state.profileNotice || {}).mode || "identity";
  const PN_COPY = {
          identity: ["PROFILE NOTICE · KEYED BY WHO, NOT BY NAME",
            "The notice carries the resident's identity as data, so two residents who share a display name stay two distinct notices. Dedupe and suppression key on that identity — never on the name string, which anyone can duplicate or change."],
          fallback: ["EMPTY NAME · READS AS RESIDENT, NEVER A BARE COLON",
            "When no name is known, the notice falls back to a plain Resident label in the current language. The separator only appears when a name stands before it — an empty name never renders as a dangling colon before the reason."],
          template: ["FORMATTED STRINGS · TEMPLATES, NOT GLUED SENTENCES",
            "A formatted string is one template with named placeholders, and the same placeholders appear in every language's version. Word order and plurals belong to the locale — never to fragments of preformatted English joined in code."],
          capdouble: ["CAP TEST DOUBLE · FINISH THE STUB, VERDICT AT HEADERS",
            "A download-cap test double finishes the stub it declared, and the verdict is asserted when the headers arrive — not after the body trickles in. A negative control proves the refusal can actually fail, so a passing cap test means something."],
          defects: ["PROFILE NOTICE · NAMES ARE NOT KEYS",
            "Preformatted English status text, suppression keyed on a display name, a cap test with no negative control that passes vacuously, and wall-clock timing asserted as correctness are defects. Identity is data; words are rendered from it."],
        };

  // D722 (mirror 632): teleport-notice readout — same copy as vanilla.
  const tnMode = (state.teleportNotice || {}).mode || "typed";
  const TN_COPY = {
          typed: ["TELEPORT NOTICE · THE REASON TRAVELS AS DATA",
            "A teleport notice carries its reason code, whether the outcome was expected, and whether it auto-reports — all as typed identity, not baked into a sentence. Two notices with the same words but different reasons stay distinct."],
          retranslate: ["LANGUAGE SWITCH · INNER AND WRAPPER BOTH RETRANSLATE",
            "Switching language re-renders the whole notice from its identity: the inner reason and the wrapper around it both come back in the new language. Nothing stays frozen in the language it first appeared in."],
          unknown: ["UNKNOWN PROSE · SHOWN VERBATIM, KNOWN CODES NEVER RAW",
            "Prose the app does not recognise is shown exactly as received — never swallowed or rewritten. A known reason code, though, always renders as words; the raw token itself never reaches the screen."],
          ratchet: ["HARDCODED TEXT · RATCHET AT ZERO, TEMPLATES ONLY",
            "Every formatted string is a template in the catalog, and the hardcoded-text ratchet sits at zero. State words are localized values, never English branches chosen in code, and placeholders match in every language."],
          defects: ["TELEPORT NOTICE · FROZEN WORDS ARE DEFECTS",
            "A localized inner string frozen at creation, a discarded reason code, English interpolation branches, and manual plurals or concatenated literals slipping past the audit are defects. Identity is data; words render from it."],
        };

  // D724 (mirror 633): login-error readout — same copy as vanilla.
  const leMode = (state.loginErrorNotice || {}).mode || "typed";
  const LE_COPY = {
          typed: ["LOGIN ERROR · THE CODE IS THE IDENTITY",
            "A failed login keeps its error code as typed data alongside the words. The code decides what renders, so two failures that read alike but mean different things stay distinct — and the code is never thrown away."],
          retranslate: ["LANGUAGE SWITCH · CANONICAL WORDS, NEVER BLANK",
            "Switching language re-renders a known login error from its code in the new language. A known code always has canonical words to show — it never renders blank, and never as the raw token."],
          unknown: ["UNKNOWN DETAIL · SHOWN VERBATIM",
            "Detail the app does not recognise is shown exactly as received, under the canonical words — never swallowed, summarised, or rewritten into something it did not say."],
          critical: ["CRITICAL SUFFIX · PRESERVED, NOT TRIMMED",
            "When a login failure carries a critical suffix — the part that says what must happen next — it survives rendering whole. Localizing the headline never trims the instruction that matters."],
          defects: ["LOGIN ERROR · DISCARDED CODES ARE DEFECTS",
            "A discarded error code, a known code rendering blank or as its raw token, a trimmed critical suffix, and a hardcoded-text ratchet ceiling left above the actual count are defects. Identity is data; words render from it."],
        };

  // D726 (mirror 634): release-symbols readout — same copy as vanilla.
  const rsMode = (state.releaseSymbols || {}).mode || "readable";
  const RS_COPY = {
          readable: ["RELEASE SYMBOLS · CRASHES STAY READABLE",
            "A release build keeps its names: no minifying, shrinking, or stripping that turns a crash report into bare addresses. What ships can still be read when it breaks."],
          gated: ["PLATFORM GATE · ONLY WHERE IT APPLIES",
            "A platform-specific patch applies only to that platform's slices. An ungated patch that breaks another platform's bundle is not a fix — the gate is part of the change."],
          noted: ["SYMBOLS NOTE · THE POLICY TRAVELS",
            "The release carries a plain note of its symbol policy — mapping note, symbols note, rooted registrars — so whoever reads a crash knows what names to expect."],
          partial: ["PARTIAL COVERAGE · SAID PLAINLY",
            "When some shells have the policy and others are still spec'd, the readout says which is which. Partial coverage stated honestly beats a blanket claim nobody verified."],
          defects: ["RELEASE SYMBOLS · STRIPPED NAMES ARE DEFECTS",
            "Blanket minify or strip opt-offs, dead-code removal eating needed sections, an ungated platform patch, and silently missing symbols are defects. Readability is the release contract."],
        };

  // D728 (mirror 635): test-environment readout — same copy as vanilla.
  const teMode = (state.testEnvironment || {}).mode || "named";
  const TE_COPY = {
          named: ["TEST ENVIRONMENT · TESTED ARCH IS BUILT ARCH",
            "The architecture under test is named explicitly and matches what was built — never an unset provider silently testing something else. What passed is what ships."],
          fresh: ["FRESH INSTALL · NO CACHED IMAGE",
            "Test images install fresh each run. Only hash-verified immutable downloads may be cached — never an install directory or a restored system image — and fresh-install metadata is verified before the run counts."],
          plural: ["PLURAL STRINGS · THE NUMBER CARRIES ITS SPECIFIER",
            "A plural string carries its numerical specifier (%lld), so the count renders in every language. A bare {count} group that drops the number is not a translation, it is a defect."],
          partial: ["PARTIAL COVERAGE · SAID PLAINLY",
            "Linux landed the environment policy and its first workflow, Android is the verified origin, Windows is still spec'd, and the Apple shells took their own fixes. Which shell has what is named, never implied."],
          defects: ["TEST ENVIRONMENT · UNVERIFIED RUNS ARE DEFECTS",
            "An unset architecture provider, a cache-restored system image, a swallowed stale-removal failure, and a {count} plural group are defects. A green run on an unnamed environment proves nothing."],
        };

  // D730 (mirror 636): observable-stores readout — same copy as vanilla.
  const osMode = (state.observableStores || {}).mode || "migrating";
  const OS_COPY = {
          migrating: ["OBSERVABLE STORES · MIGRATION COUNTED HONESTLY",
            "Observable batch 18 landed and about 25 stores still remain. The remainder is named as a count, so the migration is never claimed finished while stores are still on the old model."],
          unchanged: ["UNCHANGED VALUE · NOBODY INVALIDATED",
            "Writing the value a store already holds invalidates nobody: no window rebuilds, no list re-renders. Only a real change wakes the surfaces that read it."],
          deduped: ["DUPLICATES REMOVED · ONE ENTRY EACH",
            "Duplicate locale and presence entries were cleaned up so each fact has exactly one canonical entry. Two entries for one fact are a second truth waiting to disagree."],
          parity: ["ARM64 PARITY · EVERY LEG NAMED",
            "The Linux CI arm64 parity leg is named alongside the existing legs. A leg that did not run is never reported green, and parity means the same suite, not a smaller one."],
          defects: ["OBSERVABLE STORES · DUPLICATES ARE DEFECTS",
            "Per-window stale caches, duplicate locale or presence entries, a migration claimed complete while stores remain, and an unrun architecture leg reported green are defects, not shortcuts."],
        };

  // D732 (mirror 637): full-suite readout — same copy as vanilla.
  const fsMode = (state.fullSuite || {}).mode || "fullsuite";
  const FS_COPY = {
          fullsuite: ["FULL SUITE · REGISTERED EQUALS RUN",
            "All 328 Linux harnesses run under ctest on both legs with no silent exclusions, and the shared stub compiles once. A registered harness that never runs is a gap wearing a green badge."],
          windows: ["MULTI-WINDOW · EACH WINDOW FRESH",
            "State fans out to every window, and each window shows its own freshness. A window left on stale state while its sibling updates is a defect, not a cache."],
          migrating: ["OBSERVABLE BATCH 19 · REMAINDER COUNTED",
            "Observable batch 19 landed with about 21 stores still remaining, and a latent private-reports defect was fixed on the way. The count stays named until it reaches zero."],
          gated: ["PLATFORM GATE · INVISIBLE IS NAMED",
            "A member gated to one platform is invisible to its sibling target, so the gap is named and queued rather than discovered at link time. A monolithic view body that defeats the type-checker is split, not endured."],
          defects: ["FULL SUITE · SILENT GAPS ARE DEFECTS",
            "A silently excluded harness, a stale sibling window, publicly writable session truth, and 167 flows crowded into one god-host are defects, not shortcuts."],
        };

  // D734 (mirror 638): narrow-panel readout — same copy as vanilla.
  const npMode = (state.narrowPanel || {}).mode || "stacked";
  const NP_COPY = {
          stacked: ["FRIENDS HEADER · IDENTITY STACKS FULL WIDTH",
            "On a narrow panel the Friends identity header takes the full panel width and its actions flow underneath, so the name is never starved beside buttons competing for the same row."],
          panelwidth: ["SEGMENTED BAR · PANEL WIDTH DECIDES",
            "The segmented bar scrolls when the panel itself is under 360dp, judged on panel width rather than window width. A wide window holding a narrow panel still scrolls; the container, not the viewport, is the measure."],
          labels: ["TAB LABELS · WHOLE OR SCROLLED",
            "Tab labels stay whole: when they cannot fit, the bar scrolls on the panel-width decision instead of truncating labels into guesses, and a degenerate width scrolls rather than collapsing."],
          rowname: ["ROW NAME · PRIORITY, TAIL ONLY",
            "In each Friends row the name keeps priority and truncates at the tail only when space truly runs out, with the full name reachable by tooltip and accessibility label instead of a hardcoded fallback title."],
          defects: ["NARROW PANEL · STARVED NAMES ARE DEFECTS",
            "A weighted name squeezed beside actions, a scroll decision keyed to window width, a hardcoded fallback title, and source-scraping regression tests are defects, not narrow-panel design."],
        };

  // D736 (mirror 639): panel-consumer readout — same copy as vanilla.
  const pcMode = (state.panelConsumer || {}).mode || "wired";
  const PC_COPY = {
          wired: ["PANEL POLICY \u00b7 A LIVE CONSUMER CALLS IT",
            "The narrow-panel policy is only real when the segmented bar itself calls it. A helper nobody invokes, with the threshold hardcoded beside it, leaves the panel deciding on window width while the contract sits unused."],
          seam: ["CONTAINER SEAM \u00b7 DEGENERATE WIDTH SCROLLS",
            "Panel width arrives through one container seam: a zero, negative or non-finite width scrolls instead of collapsing, the active tab is brought into view, and scrolling clamps at both ends."],
          batch: ["OBSERVABLE BATCH 20 \u00b7 REMAINDER COUNTED",
            "Batch 20 moved four more stores to observable ownership, fixing stale focus gates, off-main telemetry and equal-value churn. About seventeen stores remain, and the readout says so until the count reaches zero."],
          verdict: ["CI VERDICT \u00b7 A FAILED LEG IS NAMED",
            "When a device leg fails, the readout names the failure and queues its successor instead of painting the run green. A probe still pending is labelled pending, never passed."],
          defects: ["PANEL CONSUMER \u00b7 DEAD HELPERS ARE DEFECTS",
            "An uncalled helper, a hardcoded threshold, a window-width fallback, a silently green failed leg, and a pending probe reported as passed are defects, not panel design."],
        };

  // D738 (mirror 640): renderer-recovery readout — same copy as vanilla.
  const rrMode = (state.rendererRecovery || {}).mode || "marker";
  const RR_COPY = {
          marker: ["RENDERER START \u00b7 LEFTOVER MARKER REVERTS ONCE",
            "If the last renderer start died mid-initialisation, its leftover marker reverts the persisted risky backend to the proven one exactly once, and the banner names what changed. The marker is then cleared, so the notice never repeats."],
          malformed: ["MARKER CHECK \u00b7 MALFORMED NEVER REVERTS",
            "A garbage or unparseable marker is ignored, never treated as a crash: it cannot trigger recovery, and the chosen backend stays exactly as the user left it."],
          retry: ["EXPLICIT RETRY \u00b7 ONE FRESH ATTEMPT ARMED",
            "Choosing the experimental backend again is an explicit act that arms exactly one fresh attempt. The marker is written before initialisation begins, so a startup crash is caught; there is no automatic retry loop."],
          optional: ["OPTIONAL MATERIAL \u00b7 FAILURE STAYS NON-FATAL",
            "An optional material or shader failing degrades that material alone while the scene keeps rendering. Cancellation still propagates and is never swallowed or reported as success."],
          defects: ["RENDERER RECOVERY \u00b7 CRASH LOOPS ARE DEFECTS",
            "A persisted experimental backend crash-looping every launch, a garbage marker triggering a revert, a notice that repeats, and a marker armed too late to catch the startup crash are defects, not recovery."],
        };

  // D740 (mirror 641): marker-durability readout — same copy as vanilla.
  const mdMode = (state.markerDurability || {}).mode || "durable";
  const MD_COPY = {
          durable: ["MARKER WRITE \u00b7 SYNCHRONOUS AND DURABLE",
            "The crash marker is committed synchronously, on purpose, before the experimental engine starts. Lint pressure or a tidy async refactor must never move it off the durable path \u2014 an unflushed marker catches nothing."],
          failclosed: ["SYNC FAILURE \u00b7 PROVEN PROFILE, NAMED",
            "If the marker cannot be committed durably, the experimental start does not happen: the shell fails closed to the proven profile and the notice names why, instead of starting unmarked and hoping."],
          clean: ["CLEAN LAUNCH \u00b7 NOTHING WRITTEN",
            "A launch on the proven profile writes no marker at all. Recovery state exists only around a risky start, so a clean history can never be mistaken for an interrupted one."],
          clear: ["MARKER CLEAR \u00b7 SYNCED LIKE THE WRITE",
            "Clearing the marker after a successful start is committed with the same durability as arming it. An unsynced clear that resurrects next launch would revert a backend that started fine."],
          defects: ["MARKER DURABILITY \u00b7 ASYNC IS A DEFECT",
            "An asynchronous marker write, an experimental engine started unmarked, and a cleared marker resurrecting after an unsynced clear are defects, not optimisations."],
        };

  // D742 (mirror 642): attempt-gate readout — same copy as vanilla.
  const agMode = (state.attemptGate || {}).mode || "optional";
  const AG_COPY = {
          optional: ["OPTIONAL MATERIAL \u00b7 ONE FAILURE SKIPS ONE ITEM",
            "Staging optional materials is non-fatal per item: a material that fails to stage is skipped and named, while the rest of the scene keeps loading instead of the whole staging pass aborting."],
          cancel: ["CANCELLATION \u00b7 PROPAGATES, NEVER SWALLOWED",
            "Cancellation is not an optional failure. When staging is cancelled it stops and says so, rather than being caught by the per-item skip path and quietly continuing."],
          singleflight: ["RENDER ATTEMPT \u00b7 SINGLE-FLIGHT, MARKED FIRST",
            "An experimental render attempt is single-flight: a second begin while one is in flight joins or waits, it never starts a duplicate, and the durable marker is armed before native creation."],
          bothfail: ["BOTH PATHS FAIL \u00b7 MARKER STAYS ARMED",
            "If the experimental attempt and its fallback both fail, the marker stays armed so the next launch still recovers to the proven profile instead of retrying blind."],
          defects: ["ATTEMPT GATE \u00b7 THREE DEFECTS NAMED",
            "Aborting all staging on one optional failure, a duplicate begin clearing another attempt\u2019s marker, and switching the opt-in off mid-flight unmarking native creation already under way are defects."],
        };

  // D744 (mirror 643): safe-mode readout — same copy as vanilla.
  const smMode = (state.safeMode || {}).mode || "latched";
        const SM_COPY = {
          latched: ["SAFE MODE LATCHED \u00b7 ENGINE HELD, APP STAYS UP",
            "When the render engine cannot start safely, safe mode latches: the viewport is held back, the reason is named in redacted diagnostics, and the rest of the app keeps running instead of the whole client dying with the engine."],
          placeholder: ["VIEWPORT PLACEHOLDER \u00b7 NOT LOADING, NOT EMPTY",
            "The held viewport shows a distinct placeholder that says the engine is in safe mode. It never borrows the loading spinner, the empty-scene state, or an unavailable-grid message, so nobody waits on a load that is not happening."],
          usable: ["NON-ENGINE FEATURES \u00b7 STILL USABLE",
            "Chat, friends, inventory and settings stay usable while safe mode is latched. Only surfaces that truly need the engine are held; everything else degrades to reduced function, never to a dead screen."],
          retryexit: ["LATCH EXIT \u00b7 ONLY A SUCCESSFUL EXPLICIT RETRY",
            "Safe mode does not clear itself on a timer, a reconnect, or a screen change. It exits only when the user explicitly retries the engine and that retry succeeds; a failed retry keeps the latch and says why."],
          defects: ["SAFE MODE \u00b7 FOUR DEFECTS NAMED",
            "An optional-material failure killing the whole engine, a void outcome swallowing the fallback directive, a gate reset that is never called, and a banner naming the wrong engine are defects, not safe mode."],
        };

  // D746 (mirror 644): deferred-staging readout — same copy as vanilla.
  const dsMode = (state.deferredStaging || {}).mode || "firstframe";
        const DS_COPY = {
          firstframe: ["OPTIONAL STAGING \u00b7 AFTER THE FIRST FRAME",
            "Core materials make the first frame; optional ones stage asynchronously afterwards, so a slow or missing extra never delays the scene the user is already looking at."],
          budget: ["STAGING BUDGET \u00b7 TWO PER TICK, FAILURES RECORDED",
            "Staging runs two items per tick and stops cleanly on backgrounding or teardown. A failure is recorded by name and never retried inside the pass, so the budget stays bounded and the record stays honest."],
          singleowner: ["OBSERVABLE STATE \u00b7 ONE OWNER, 96 OF 96",
            "Every store is observable through one owner \u2014 the migration is complete, no legacy publisher remains \u2014 and equal values do not re-notify, so surfaces never repaint for a change that did not happen."],
          atomic: ["SURFACE + SESSION \u00b7 ATOMIC, RETRY EXPLICIT",
            "The render surface and its session state change together or not at all; clearing the attempt marker reports a typed notice, and trying again is an explicit user action, never a silent side effect."],
          defects: ["DEFERRED STAGING \u00b7 FOUR DEFECTS NAMED",
            "A phantom surface while an attempt is armed, a silent marker-clear failure, crash reports that collide on one fingerprint, and next-launch breadcrumbs pinned on historical exits are defects, not staging."],
        };

  // D748 (mirror 645): session-recovery readout — same copy as vanilla.
  const srMode = (state.sessionRecovery || {}).mode || "recovering";
        const SR_COPY = {
          recovering: ["SESSION RECOVERY \u00b7 RECOVERING, NOT DISCONNECTED",
            "A dropped circuit enters a named RECOVERING state with its attempt count shown, instead of flashing straight to a disconnected screen; the session the user was in stays visible behind the banner."],
          paused: ["RECOVERY PAUSED \u00b7 OFFLINE OR BACKGROUNDED",
            "While the device is offline or the app is backgrounded, recovery defers exactly as it does offline \u2014 no attempts burn against a network that is not there, and the pause reason is named."],
          budget: ["RECOVERY BUDGET \u00b7 3 / 3 / 2, THEN STOP",
            "Automatic recovery spends a bounded budget \u2014 three, three, then two attempts across its phases \u2014 and stops when it is spent. A 44pt retry control stays reachable, and on desktop the retry also lives in the Session menu."],
          deadletter: ["DEAD LETTER \u00b7 WHAT COULD NOT BE DELIVERED",
            "Messages that cannot be delivered after the budget is spent land in a named dead-letter state the user can inspect, never silently dropped and never resent without being asked."],
          defects: ["SESSION RECOVERY \u00b7 FOUR DEFECTS NAMED",
            "A modal that blocks chat while recovery runs, attempts burning while offline, an unbounded retry loop, and undelivered messages vanishing without a dead-letter record are defects, not recovery."],
        };

  // D750 (mirror 646): live-recovery readout — same copy as vanilla.
  const lrMode = (state.liveRecovery || {}).mode || "live";
        const LR_COPY = {
          live: ["LIVE RECOVERY \u00b7 BANNER FOLLOWS THE CIRCUIT",
            "The recovery banner is wired to the live circuit, not a timer: it appears when the session actually drops, names the attempt it is on, and clears only when a reconnect succeeds."],
          path: ["PATH WATCH \u00b7 OFFLINE IS OBSERVED, NOT GUESSED",
            "Connectivity comes from the platform path monitor, so offline is an observed fact with a named reason; recovery pauses on that signal and resumes when the path returns, burning no attempts meanwhile."],
          scene: ["SCENE PHASE \u00b7 BACKGROUND DEFERS, FOREGROUND RESUMES",
            "Backgrounding the app defers recovery exactly as going offline does, and returning to the foreground resumes it from the same attempt \u2014 the banner never claims progress while the app cannot run."],
          window: ["PER-WINDOW \u00b7 EACH WINDOW OWNS ITS BANNER",
            "On desktop every window carries its own recovery banner and its own retry (Cmd-Shift-R), scoped to that window's session; one window recovering never banners, retries, or clears another."],
          defects: ["LIVE RECOVERY \u00b7 FOUR DEFECTS NAMED",
            "A timer-driven banner that drifts from the circuit, a global banner bleeding across windows, a retry shortcut acting on the wrong session, and a fabricated recovering feed with no live signal behind it are defects, not wiring."],
        };

  // D752 (mirror 647): capability-honesty readout — same copy as vanilla.
  const chMode = (state.capabilityHonesty || {}).mode || "probe";
        const CH_COPY = {
          probe: ["CAPABILITY PROBE \u00b7 DERIVED FROM REAL HANDLERS",
            "A capability reads available only when its handler actually exists: supportsQuickUnpack and its peers are computed from the handlers present, and probe selectors are spelled to match them \u2014 never a hardcoded false."],
          nosession: ["FRIENDS FEED \u00b7 NO SESSION, SAID PLAINLY",
            "Until the base feed attaches, the Friends window shows an honest no-session state under its stacked panel-width header; it invents no friends, no presence, and no recovery entries to fill the space."],
          verbs: ["INVENTORY VERBS \u00b7 REJECTED IS NOT UNAVAILABLE",
            "Task-inventory, notecard and give verbs classify their outcome while recovering: a rejection is terminal and named, unavailability is temporary with its reason, and the draft is retained either way."],
          consumer: ["RECOVERY CONSUMER \u00b7 FAILED-ONLY RETRY",
            "The recovery consumer freezes attempt counts while offline and offers retry only from the Failed state; it renders no fabricated recovering feed when no live signal stands behind it."],
          defects: ["CAPABILITY HONESTY \u00b7 FOUR DEFECTS NAMED",
            "Stale selector spellings that permanently disable a capability, a hardcoded supports-equals-false, fabricated friends or recovery entries, and a draft discarded because a verb was merely unavailable are defects, not gating."],
        };

  // D754 (mirror 648): presence-verb-gate readout — same copy as vanilla.
  const pvMode = (state.presenceVerbGate || {}).mode || "bridge";
        const PV_COPY = {
          bridge: ["RECOVERY BRIDGE \u00b7 BASE PHASES WIN UNTIL IDLE",
            "The recoveryState bridge lets base phases govern until the circuit reaches IDLE; when the vendored surface is absent the shell feed stays in place, and no recovery state is fabricated to fill the gap."],
          presence: ["FRIENDS PRESENCE \u00b7 UNKNOWN IS NOT OFFLINE",
            "Friends whose names arrive nil are withheld and counted, never shown nameless; a nil online flag renders Unknown \u2014 presence nobody measured is never dressed up as Offline."],
          verbgate: ["INVENTORY VERB GATE \u00b7 REJECTED VS UNAVAILABLE",
            "The verb gate separates a terminal rejection from temporary unavailability with its reason named, so the person can tell \u2018this will never work\u2019 from \u2018not right now, because\u2026\u2019 at a glance."],
          verify: ["AMBIGUOUS TIMEOUT \u00b7 VERIFY BEFORE RETRY",
            "A non-idempotent verb that times out lands in VerifyBeforeRetry and is never auto-resent: the held action waits for the person to reconfirm, because a timeout is not proof the first attempt failed."],
          defects: ["PRESENCE & VERB GATE \u00b7 FOUR DEFECTS NAMED",
            "Unknown presence rendered as Offline, an ambiguous timeout auto-resent, a fabricated recovery or friends entry, and withheld friends dropped without a count are defects, not fallbacks."],
        };

  // D756 (mirror 649): held-intent readout — same copy as vanilla.
  const hiMode = (state.heldIntent || {}).mode || "pending";
        const HI_COPY = {
          pending: ["PENDING INTENT \u00b7 HELD, NOT DONE",
            "An action taken while the circuit is recovering is held as named intent and its row reads pending \u2014 the row never changes optimistically as if the work already landed, and an unknown recovery state is never fabricated to explain it."],
          accepted: ["ACCEPTED \u00b7 NOT COMPLETED",
            "A server accepting a request is not the request completing: the surface stays pending until a correlated confirmation arrives, and a matching display name alone never merges a create into someone else\u2019s row."],
          drain: ["RECOVERY DRAIN \u00b7 RECONFIRM MUTATIONS",
            "When recovery completes, safe held intent drains exactly once; anything that mutates waits for the person to reconfirm first, unknown recovery phases are ignored, and IDLE or RECOVERED is claimed only after the base raised it."],
          terminal: ["TERMINAL REJECTION \u00b7 NEVER QUEUED",
            "A terminal rejection is final and named with its reason \u2014 it never enters the held queue for a later retry, and the shell invents no timeout of its own to turn silence into a verdict."],
          defects: ["HELD INTENT \u00b7 FOUR DEFECTS NAMED",
            "An optimistic row change before confirmation, accepted shown as done, a create merged by name alone, and a shell-invented timeout are defects, not recovery."],
        };

  // D758 (mirror 650): supersede-confirm readout — same copy as vanilla.
  const scMode = (state.supersedeConfirm || {}).mode || "supersede";
        const SC_COPY = {
          supersede: ["SUPERSEDE \u00b7 ONE HELD ACTION PER VERB + TARGET",
            "A newer held action for the same verb and target replaces the older one outright \u2014 only the newest intent can dispatch, so a stale twin never fires alongside it."],
          outcomes: ["CONFIRM OUTCOMES \u00b7 TYPED, NOT GUESSED",
            "Confirming held work ends in a named outcome \u2014 dispatched, kept, dropped, or not-found \u2014 and the surface shows that word, never a generic success the evidence does not support."],
          attach: ["SESSION ATTACH \u00b7 NO SESSION, NOTHING INVENTED",
            "Attaching to friends and recovery adapters while disconnected fabricates nothing: no session reads as no session, with no invented friends, presence, or recovery state."],
          named: ["CONFIRM \u00b7 VERB AND TARGET NAMED",
            "The confirm step names the verb and its target before anything dispatches, and if the capability is gone the held action ends as dropped with that reason \u2014 it never loops held forever."],
          defects: ["SUPERSEDE & CONFIRM \u00b7 THREE DEFECTS NAMED",
            "A stale held twin dispatching twice, a capability-lost confirm looping held forever, and a blind confirm that names neither verb nor target are defects, not lifecycle."],
        };

  // D760 (mirror 651): retained-gate readout — same copy as vanilla.
  const rgMode = (state.retainedGate || {}).mode || "retained";
        const RG_COPY = {
          retained: ["RETAINED RESULT \u00b7 SUCCESS ONLY, ACCOUNT-KEYED",
            "A connect success is retained once, keyed to its account, for the next surface to claim \u2014 a later failure never overwrites it, disconnect clears it, and retaining it claims no live session."],
          handoff: ["HAND-OFF \u00b7 ONE-SHOT, SAME ACCOUNT ONLY",
            "The retained result is handed off exactly once and only to the account that earned it; another account sees no result, not someone else's success dressed as its own."],
          gate: ["ARCHIVE GATE \u00b7 VERDICT BEFORE DISK",
            "An untrusted base tarball is judged before anything is extracted: only the canonical pair is admitted, and traversal, link, setuid, bomb and checksum checks all return a verdict before a byte reaches disk."],
          absent: ["ABSENT CAPABILITY \u00b7 NEVER READS HEALTHY",
            "A capability that is not present is shown as absent \u2014 never as IDLE, ready, or healthy \u2014 so a missing export cannot masquerade as a working one."],
          defects: ["RETAINED RESULT & ARCHIVE GATE \u00b7 FOUR DEFECTS NAMED",
            "A failure overwriting a retained success, a result handed across accounts, extracting before validating, and absent rendered as IDLE are defects, not lifecycle."],
        };

  // D763 (mirror 652): terminal-outcome readout — same copy as vanilla.
  const toMode = (state.terminalOutcome || {}).mode || "exhausted";
        const TO_COPY = {
          exhausted: ["EXHAUSTED \u00b7 TERMINAL STATE ALWAYS RENDERS",
            "When the retry budget is spent the exhausted state renders where the user actually is, with a Retry that genuinely re-arms \u2014 a terminal state nobody can see, or a Retry that does nothing, is a dead end dressed as recovery."],
          retained: ["RETAINED OUTCOME \u00b7 ATTEMPT-SCOPED, SANITISED",
            "A connect outcome is retained for its own attempt only: a superseded attempt's result is dropped, a late-opening window claims it exactly once, and only a sanitised code is ever shown \u2014 never the raw message."],
          latch: ["CONNECT LATCH \u00b7 EXACTLY ONCE, NOTHING FABRICATED",
            "The connect result is latched exactly once; while it is held the surface stays DISCONNECTED, and no CONNECTED state is fabricated to fill the gap."],
          verdict: ["BUILD VERDICT \u00b7 READ BEFORE CLAIMING GREEN",
            "A build is green only when its verdict has been read: typed keys instead of bare strings, identifiers parsers can see, and a root cause named before the fix is claimed."],
          defects: ["TERMINAL STATE & RETAINED OUTCOME \u00b7 FOUR DEFECTS NAMED",
            "An invisible exhausted state, a bare untyped string, an identifier invisible to parsers, and a fabricated connected state are defects, not lifecycle."],
        };

  // D766 (mirror 653): failure-notice readout — same copy as vanilla.
  const fnMode = (state.failureNotice || {}).mode || "banner";
        const FN_COPY = {
          banner: ["FAILURE NOTICE \u00b7 IN THE WINDOW THAT FAILED",
            "A connect failure banners in the window that actually failed, where the user is looking \u2014 not as a silent log line, and not as a toast in some other window they may never open."],
          details: ["DETAILS \u00b7 SANITISED CODE, ONE SHORTCUT AWAY",
            "The Details sheet shows a sanitised code and plain-language cause, reopenable by keyboard shortcut; raw server text, tokens and credentials never reach the surface."],
          retry: ["RETRY \u00b7 ONLY WHEN IT CAN RE-ARM",
            "Retry is offered only when the attempt can genuinely re-arm; a FAILED or exhausted state with no re-arm path shows no dead button, and the terminal state itself stays visible."],
          owner: ["ATTEMPT OWNER \u00b7 MFA HAS ONE OWNER",
            "Each attempt carries its own token and the MFA prompt has exactly one owner: a superseded attempt cannot claim the result, prompt again, or steal the notice."],
          defects: ["CONNECT FAILURE NOTICE \u00b7 FOUR DEFECTS NAMED",
            "A silent failure, raw error text on the surface, a Retry button that cannot re-arm, and a second MFA owner are defects, not lifecycle."],
        };

  // D768 (mirror 654): rearm-gate readout — same copy as vanilla.
  const rgMode = (state.rearmGate || {}).mode || "prefoff";
        const RG_COPY = {
          prefoff: ["AUTO-RECONNECT OFF \u00b7 FAILED STAYS PUT",
            "With auto-reconnect off, the FAILED state stays on screen with a manual Retry; turning the preference off never erases the failure or pretends the session recovered."],
          armed: ["RE-ARMED \u00b7 BACKOFF COUNTED, NOT HIDDEN",
            "With auto-reconnect on, the next attempt is armed with its attempt count and wait shown, so the user can see when it will fire and cancel it instead of guessing at a silent timer."],
          capped: ["BACKOFF CAPPED \u00b7 NO WRAP AT ATTEMPT 32",
            "The wait grows to its cap and stays there: at attempt 32, 33 and beyond the delay saturates instead of overflowing back to zero and hammering the grid in a retry storm."],
          once: ["RETRY TOKEN \u00b7 EXACTLY ONCE",
            "One failure mints one retry token; duplicate taps, duplicate events and a stale attempt's late failure consume nothing twice and cannot banner over a healthy re-login."],
          defects: ["RECONNECT RE-ARM GATE \u00b7 FOUR DEFECTS NAMED",
            "A preference toggle that erases FAILED, a backoff that wraps to zero, a double-fired retry, and a stale failure banner over a live session are defects, not lifecycle."],
        };

  // D770 (mirror 655): exhausted-surface readout — same copy as vanilla.
  const esMode = (state.exhaustedSurface || {}).mode || "surface";
        const ES_COPY = {
          surface: ["EXHAUSTED RENDERS WHERE THE USER STANDS",
            "When retries are spent, the exhausted state renders on the login surface actually shown while disconnected, with Retry only when a retry can genuinely re-arm \u2014 never on a main-screen banner that cannot compose until after login."],
          episode: ["DEFERRED RETRY BELONGS TO ITS EPISODE",
            "A deferred retry is bound to the episode and window that minted it: menu and banner disable while it is pending, logout invalidates it, a newer attempt supersedes it at dispatch, and it never auto-fires inside a later episode."],
          typed: ["REFUSAL IS TYPED, NOT A BARE NO",
            "A retry resolution is typed \u2014 accepted, refused-retryable, or refused-terminal \u2014 so a retryable refusal keeps an honest path back while a terminal one stops offering a button that cannot succeed."],
          retained: ["OUTCOME RETAINED FOR LATE WINDOWS",
            "The terminal outcome is retained after the attempt ends, so a window that opens late reads the same verdict instead of a blank; releasing the attempt without keeping its outcome leaves late surfaces guessing."],
          defects: ["EXHAUSTED SURFACE \u00b7 FOUR DEFECTS NAMED",
            "An exhausted branch no disconnected user can reach, a deferred retry firing in a later episode, a bare release with no retained outcome, and an enabled Retry while one is already pending are defects, not lifecycle."],
        };

  // D772 (mirror 656): retry-budget readout — same copy as vanilla.
  const rbMode = (state.retryBudget || {}).mode || "budget";
        const RB_COPY = {
          budget: ["RETRY BUDGET COUNTS DOWN IN THE OPEN",
            "Each retryable refusal spends one of three attempts for this episode, and the surface shows how many remain \u2014 3, then 2, then 1 \u2014 before the budget-exhausted state replaces Retry with the catalogue's plain reason."],
          retained: ["ACCEPTED AND TERMINAL BOTH CLOSE THE EPISODE",
            "An accepted resolution is terminal for that episode, and a terminal refusal blocks re-issue until a new episode begins; the typed outcome stays readable for windows that arrive late."],
          passive: ["A PASSIVE NOTICE NEVER TAKES THE KEYS",
            "A passive toast announces itself without moving keyboard, D-pad or touch focus; whatever the user was doing keeps the focus, and any action on the notice is reached deliberately, never by ambush."],
          generation: ["A SUPERSEDED LOOP CANNOT SPEAK FOR THE NEW ONE",
            "When a newer episode supersedes an older retry loop, the old loop's late completion is dropped by generation \u2014 it cannot repaint, re-banner or re-arm over the episode that replaced it."],
          defects: ["RETRY BUDGET \u00b7 FOUR DEFECTS NAMED",
            "An unbounded refusal re-issue loop, a remaining count the user cannot see, a passive notice that steals focus, and a superseded loop clobbering its successor \u2014 or a platform-gated import breaking a sibling target \u2014 are defects, not resilience."],
        };

  // D774 (mirror 657): locale-decimal readout — same copy as vanilla.
  const ldMode = (state.localeDecimal || {}).mode || "locale";
        const LD_COPY = {
          locale: ["NUMBERS PARSE IN THE LOCALE ON SCREEN",
            "The decimal mark the field shows is the mark it accepts: in a comma-decimal locale 1,5 is one and a half, the typed text stays put while editing, and nothing is silently rewritten into another locale's spelling."],
          grouping: ["GROUPING IS NEVER SILENTLY STRIPPED",
            "A grouping separator is validated where it stands or refused \u2014 never deleted and guessed at, because 1.234 and 1,234 swap meanings across locales and a stripped separator can change the value by a thousand."],
          typed: ["A BAD NUMBER GETS A TYPED, FIELD-OWNED VERDICT",
            "Malformed, incomplete and out-of-range are distinct verdicts shown beside the field that owns them, with aria-invalid and a described-by reason in plain words; the last valid value is never overwritten by a guess."],
          once: ["TEARDOWN AND RECOVERY FIRE EXACTLY ONCE",
            "Session teardown and its failure notice latch once per window, session parameters arrive explicitly rather than from shared state, and stale recovery from an old episode cannot drain the new episode's queues."],
          defects: ["LOCALE DECIMAL \u00b7 FOUR DEFECTS NAMED",
            "Stripping grouping separators, parsing with one locale while displaying another, a bare invalid flag with no typed reason, and a teardown or stale recovery firing twice \u2014 or into the wrong episode \u2014 are defects, not tolerance."],
        };

  // D776 (mirror 658): decimal-display readout — same copy as vanilla.
  const ddMode = (state.decimalDisplay || {}).mode || "roundtrip";
        const DD_COPY = {
          roundtrip: ["WHAT THE FIELD SHOWS, ITS PARSER ACCEPTS",
            "A value the app writes back into a field is spelled in that field's own locale, so reading it again returns the same number \u2014 display and parser share one locale source, never two."],
          plain: ["NO GROUPING, NO EXPONENT IN THE SHOWN FORM",
            "The shown form stays plain decimal: no grouping separators and no exponent notation the parser would have to guess at, so what is on screen is exactly what can be typed back."],
          zero: ["NEGATIVE ZERO SHOWS AS ZERO; MISREADABLE MARKS REFUSED",
            "Minus-zero is normalised to plain zero before it reaches the screen, and a decimal mark that could be misread in the shown locale is refused rather than displayed as if it were clear."],
          window: ["EACH WINDOW OWNS ITS SESSION PARAMETERS",
            "A window's session is built from parameters passed explicitly to that window \u2014 all of them, named \u2014 never pulled from a manager another window can mutate underneath it."],
          defects: ["DECIMAL DISPLAY \u00b7 FOUR DEFECTS NAMED",
            "Redisplaying in the C locale while parsing by locale rules, emitting grouping or exponent forms the parser refuses, showing negative zero, and sharing session state across windows are defects, not formatting choices."],
        };

  // D778 (mirror 659): docked-reopen readout — same copy as vanilla.
  const drMode = (state.dockedReopen || {}).mode || "reason";
        const DR_COPY = {
          reason: ["A HIDDEN PANE KEEPS ITS TYPED REASON",
            "Why a docked pane disappeared is recorded as a typed reason in priority order, and a reopen chip is offered only when that reason allows reopening \u2014 never for a pane hidden on purpose or by navigating away."],
          exact: ["REOPEN RESTORES THE EXACT PANE, NOT A DEFAULT",
            "The chip brings back the pane that was collapsed, with its place intact. If that pane no longer exists the chip goes away; it never falls back to Chat or any other default pane."],
          named: ["THE CHIP NAMES THE PANE IT REOPENS",
            "Label and aria-label both say which pane returns \u2014 'Reopen Radar', not a bare 'Reopen' \u2014 on a 48px-tall target, and focus lands back in the restored pane instead of being dropped."],
          once: ["ONE CHIP, ONE REOPEN \u2014 THEN IT IS SPENT",
            "Consuming the chip clears it exactly once. A second tap, or a stale chip left behind after navigating elsewhere, does nothing rather than reopening something twice."],
          defects: ["DOCKED-PANE REOPEN \u00b7 FIVE DEFECTS NAMED",
            "Falling back to Chat, a generic unnamed 'Reopen', consuming the chip twice, hiding a pane with no recorded reason, and dropping focus to the page body are defects, not shortcuts."],
        };

  // D780 (mirror 660): reopen-consumer readout — same copy as vanilla.
  const rcMode = (state.reopenConsumer || {}).mode || "consumer";
        const RC_COPY = {
          consumer: ["EVERY WINDOW SHOWS ITS OWN REOPEN CHIP",
            "Each window wires the chip and its menu to its own panes. A policy with no call site does nothing, so the design counts only shells that show the chip."],
          labels: ["THE CHIP USES THE DOCK'S OWN TITLES",
            "Chip and menu labels copy the titles the dock already shows. A canonical label that differs from the dock title reads as a different pane."],
          stale: ["HIDDEN BY A TAB IS NOT COLLAPSED",
            "Switching tabs or hiding the window never creates a reopen chip. When a chip goes stale, the shell clears it and leaves focus where it is."],
          language: ["UI LANGUAGE AND GRID LANGUAGE STAY APART",
            "One setting picks the language you read. A separate, public toggle picks the language the grid sees, and its push reports a typed state: sent, pending, or refused."],
          defects: ["REOPEN CONSUMER \u00b7 FIVE DEFECTS NAMED",
            "A policy nobody calls, labels that mismatch dock titles, a tab switch treated as a collapse, a stale chip stealing focus, and one language setting doing both jobs are defects."],
        };

  // D782 (mirror 661): font-banner-stack readout — same copy as vanilla.
  const fbsMode = (state.fontBannerStack || {}).mode || "scale";
        const FBS_COPY = {
          scale: ["TEXT SCALES AS ONE SYSTEM",
            "The UI font scale drives every label together, so larger text grows the layout with it instead of clipping inside fixed boxes."],
          banner: ["BANNERS CAP AT 460 AND RESPECT THE SAFE AREA",
            "A banner stops widening at 460 points and stays inside the safe area, so a wide screen never stretches a notice edge to edge."],
          stack: ["COLLAPSED PANES RESTORE MOST-RECENT FIRST",
            "Collapsed panes form a most-recently-used stack. The toolbar row shows only while a pane is shown, Ctrl+Shift+O reopens the top, and a saved stack restores only after a strict version check."],
          push: ["THE LANGUAGE PUSH SENDS EXACTLY WHAT IT NAMES",
            "The grid-facing language push carries its result state, the grid code, the exact payload keys, and the purge flag — nothing extra, nothing assumed."],
          defects: ["FONT, BANNER AND STACK \u00b7 FIVE DEFECTS NAMED",
            "Text scaling without layout growth, a banner ignoring the safe area, a reopen order that is not most-recent first, restoring an unchecked saved stack, and a language payload with stray keys are defects."],
        };

  // D784 (mirror 662): snapshot-sound-cap readout — same copy as vanilla.
  const sscMode = (state.snapshotSoundCap || {}).mode || "snapshot";
        const SSC_COPY = {
          snapshot: ["SNAPSHOT J2K IS WALKED STRICTLY, CAPPED AT 1024",
            "A snapshot upload walks the JP2 container strictly to its codestream, caps power-of-two size at 1024, and never hands a container to a decoder that asked for a codestream."],
          chatbar: ["THE CHAT BAR SOLVES ITS WIDTH, THEN CAPS IT",
            "The world chat bar takes the width its container actually offers — min-width zero so it can shrink — and stops at its solved cap instead of stretching or pushing neighbours off screen."],
          sound: ["THE SOUND PANEL IS REGISTERED AND REOPENABLE",
            "Sound settings live in a registered panel with a launcher that reopens the same panel, so volume and routing are reachable the same way every time, not buried per window."],
          honest: ["NO ENCODER MEANS A TYPED UNAVAILABLE, NOT A FAKE",
            "Where a shell has no JPEG 2000 encoder, the upload says encoder-unavailable in so many words. It never silently swaps format, drops the snapshot, or reports success it did not earn."],
          defects: ["SNAPSHOT, CHAT BAR AND SOUND \u00b7 FIVE DEFECTS NAMED",
            "Feeding a JP2 container where a codestream was asked for, exceeding the 1024 cap, a chat bar that overflows its container, a sound panel registered but unreachable, and claiming an encoder that is not there are defects."],
        };

  // D786 (mirror 663): gate-sound-retain readout — same copy as vanilla.
  const gsrMode = (state.gateSoundRetain || {}).mode || "gate";
        const GSR_COPY = {
          gate: ["A PLATFORM GATE SHOWS ONLY WHAT CAN RUN",
            "Chat and script-dialog surfaces appear only where the shell can actually run them. Where a platform cannot, the surface is absent and named as unavailable, never a stub that pretends to work."],
          width: ["PAD AND ACTION CONTROLS TAKE THE SOLVED WIDTH",
            "Movement pad and action controls take the width their container solves for them, shrink with min-width zero, and keep their labels whole instead of clipping or pushing neighbours away."],
          sound: ["SOUND LIFECYCLE, ROUTING, GAIN AND DUCK ARE VISIBLE",
            "The sound engine starts and stops cleanly, names its output route, shows gain in plain terms, and ducks other audio only while voice needs it, then releases the duck."],
          retain: ["PREPARE FIRST, AND RETAIN THROUGH INTERRUPTIONS",
            "A snapshot is prepared before upload begins, and session state is retained through IME composition, a sign-in prompt, focus loss, a power change, or a screen reader taking over."],
          defects: ["GATE, WIDTH, SOUND AND RETENTION · DEFECTS NAMED",
            "A gated surface shown as a working stub, pad labels clipped by a fixed width, a duck that never releases, an upload sent unprepared, and state lost to an interruption are defects."],
        };

  // D788 (mirror 664): stand-sound-payload readout — same copy as vanilla.
  const sspMode = (state.standSoundPayload || {}).mode || "stand";
        const SSP_COPY = {
          stand: ["THE STAND BUTTON TAKES ITS SOLVED WIDTH",
            "Stand up is a real consumer of the solved-width rule: the button takes the width its panel solves, keeps its whole label, and an audit guard fails the build if a control drifts back to a fixed, clipping width."],
          attach: ["SOUND OUTPUT ATTACHES ONCE, AND SAYS WHERE",
            "The audio engine attaches its output once, names the route it attached to, and detaches cleanly on stop. A failed attach is reported as failed, never as silent success with no sound."],
          payload: ["A READY SNAPSHOT HAS EXACTLY ONE OWNER",
            "When a snapshot payload is ready, one surface owns it and shows Save and Discard together. No second panel can save, discard, or quietly drop the same payload behind the owner's back."],
          choice: ["SAVE IS FREE, DISCARD ASKS ONCE",
            "Saving needs no confirmation. Discarding is the irreversible one, so it gets one plain prompt naming what will be lost, with Discard never the preselected Enter target and Escape keeping the snapshot."],
          defects: ["STAND, SOUND AND SNAPSHOT · DEFECTS NAMED",
            "A stand button clipped by a fixed width, an audit guard that only warns, sound attached twice or failing silently, two owners for one payload, and a discard that fires on a stray Enter are defects."],
        };

  // D790 (mirror 665): flexi-budget readout — same copy as vanilla.
  const fbMode = (state.flexiBudget || {}).mode || "range";
        const FB_COPY = {
          range: ["FLEXI WORK STOPS AT 48 METRES, EDGE INCLUDED",
            "A flexible prim inside 48 metres of the camera, and inside the view, is in the update budget; one past that line, or off-screen, costs no frame time at all. The edge itself counts as inside, so nothing flickers on the boundary."],
          rate: ["DISTANCE SETS THE RATE, IN WHOLE STEPS",
            "Near flexis update every frame; farther ones step down through divisors of 1, 2, 3 and 4, and a bend radius under the 8-metre guard is treated as stiff rather than simulated. The budget is a set of numbers, not a hope."],
          stagger: ["UPDATES SPREAD ACROSS FRAMES, NEVER IN A BURST",
            "Each flexi takes a fixed slot in the cycle, so the work lands evenly frame to frame instead of all at once, and the scratch space it needs is pooled and reused rather than allocated per update."],
          power: ["POWER SAVER LOWERS THE RATE, IT DOES NOT FREEZE THE SCENE",
            "On a power-saving window the divisors step down a gear and distant flexis rest longer, but what is near still moves. Saving power by freezing cloth and hair solid is a broken scene, not a budget."],
          defects: ["FLEXI BUDGET · DEFECTS NAMED",
            "Simulating past 48 metres or off-screen, every flexi updating on the same frame, a fresh allocation per update, a not-a-number distance slipping through as in-range, and a policy with no renderer actually calling it are defects."],
        };

  // D792 (mirror 666): pending-inert readout \u2014 same copy as vanilla.
  const piMode = (state.pendingInert || {}).mode || "pending";
        const PI_COPY = {
          pending: ["PENDING SAYS PENDING, IT DOES NOT PRETEND TO WORK",
            "A surface whose work is declared but not yet wired is labelled pending in place, with what is owed named; it never renders as ready, empty, or silently missing, so nobody mistakes a placeholder for a result."],
          ungated: ["A GATE THAT CANNOT APPLY DOES NOT HIDE THE SURFACE",
            "Where a platform check cannot apply \u2014 a phone-only guard on a desktop target \u2014 the surface is ungated by that check, not removed; macro, animation, focus and driver surfaces stay present on the target that can run them."],
          closed: ["A CLOSED WINDOW CONSUMES NOTHING",
            "Each window owns its consumer; closing the window makes it inert \u2014 no updates, no retained callbacks firing into a dead surface, and no other window inherits its work by accident."],
          reopen: ["REOPENING SPREADS THE WORK, GUARDS REJECT THE REST",
            "A reopened window restaggers its updates instead of bursting them into one frame, and duplicate registrations or not-a-number values are rejected at the door rather than absorbed."],
          defects: ["PENDING & INERT \u00b7 DEFECTS NAMED",
            "A pending surface dressed as ready, a gate hiding what the target can run, a closed window still consuming, a reopen burst, and duplicate or not-a-number input slipping through are defects."],
        };

  // D794 (mirror 667): ui-cues readout \u2014 same copy as vanilla.
  const ucMode = (state.uiCues || {}).mode || "drawer";
        const UC_COPY = {
          drawer: ["CLOSING THE DRAWER MAKES ONE SOUND, NOT TWO",
            "A drawer close is one event however it is reached \u2014 row, backdrop, or Back key \u2014 so it plays one close cue; nested handlers never stack a select cue under it or fire it twice."],
          mute: ["MUTE MEANS SILENT, THE LABEL IS NEVER BACKWARDS",
            "Mute on silences UI cues and mute off allows them, with switch, label, and icon agreeing; flipping mute confirms itself visually, never with a cue that contradicts the new state."],
          kinds: ["EACH ACTION GETS ITS OWN CUE, NONE GETS FILLER",
            "Select, back, confirm, and error are distinguishable by ear, no single merged sound covers several actions, and no filler cue plays for an action nobody took."],
          equivalent: ["A CUE IS NEVER THE ONLY SIGNAL",
            "The visible state change and its accessible name carry the same news as the sound, and the cue stays short and under voice, so a muted or unheard cue loses nothing."],
          defects: ["UI CUES \u00b7 DEFECTS NAMED",
            "A doubled drawer-close cue, an inverted mute label, a cue sounding while muted, one sound for both success and error, filler cues, and news carried by sound alone are defects."],
        };

  // D796 (mirror 668): cue-consumer readout \u2014 same copy as vanilla.
  const ccMode = (state.cueConsumer || {}).mode || "claim";
        const CC_COPY = {
          claim: ["A CUE IS CLAIMED ONCE, REPLAYS PLAY NOTHING",
            "Each cue event carries its own identity and the consumer claims it before playing, so a redelivered or replayed event is recognised and plays nothing the second time."],
          settings: ["CUE SETTINGS DECIDE BEFORE THE SOUND, NOT AFTER",
            "Enabled, muted, and volume are read from settings at consume time, so turning cues off stops the next cue rather than merely hiding a control that no longer governs anything."],
          sink: ["ONE SINK PLAYS, A MISSING SINK SAYS SO",
            "The player hands the cue to one named output sink; when no sink is available the state says unavailable in place instead of pretending the cue sounded."],
          performed: ["PERFORMED MEANS HEARD, NEVER FAKED",
            "A cue counts as performed only when the sink actually played it; a stub, a missing symbol, or a gated-out player reports not-performed rather than faking success."],
          defects: ["CUE CONSUMER \u00b7 DEFECTS NAMED",
            "A replayed cue sounding twice, settings read after playback, a silent missing sink, a stub faking a performed cue, and a platform gate hiding neutral cue code are defects."],
        };

  // D798 (mirror 669): snooze-cues readout \u2014 same copy as vanilla.
  const scMode = (state.snoozeCues || {}).mode || "snooze";
        const SC_COPY = {
          snooze: ["A SNOOZED GROUP STAYS QUIET, ONCE PER MESSAGE",
            "Group snooze is consumed exactly once per message: while snoozed, arrivals raise no alert and no cue, and a redelivered message is recognised rather than counted again."],
          unread: ["SNOOZED UNREAD NEVER COMES BACK RETROACTIVELY",
            "Messages that arrive while a group is snoozed do not bump its unread count, and unsnoozing does not retroactively count them; only arrivals after unsnooze count, so the badge never jumps for history the user chose to silence."],
          sites: ["EVERY CUE SITE FIRES ONCE, RAPID REPEATS COALESCE",
            "Bell, drawer, gear, do-not-disturb, filter and zen toggles, panel close and menu picks each fire their cue at one named site; rapid repeats coalesce into one sound instead of stacking, and closing a panel never doubles with the drawer cue."],
          titles: ["SOUND TITLES ARE LOCALISED, NAMES MATCH THE SCREEN",
            "The UI-sounds settings titles come from the localisation table, so the visible label, its accessible name and the spoken announcement say the same thing in the user's language; no hardcoded English title leaks through."],
          defects: ["SNOOZE & CUE SITES \u00b7 DEFECTS NAMED",
            "A platform gate hiding neutral snooze code, a drawer close cue doubling with a panel cue, unread counted retroactively on unsnooze, a cue site firing twice for one action, and an unlocalised sound title are defects."],
        };

  // D800 (mirror 670): cue-lifecycle readout \u2014 same copy as vanilla.
  const clMode = (state.cueLifecycle || {}).mode || "drawer";
        const CL_COPY = {
          drawer: ["DRAWER CLOSE SOUNDS ONCE, WHICHEVER WAY IT CLOSES",
            "Every drawer-close path \u2014 tap outside, back, swipe, dismissal after a pick \u2014 claims the same single close event, so the cue plays exactly once and a second close signal for the same drawer is recognised as a duplicate, not a new action."],
          origin: ["ONLY A PERSON'S ACTION EARNS A CUE",
            "Bell, selection and tab cues are origin-aware: a tap or keypress by the user may sound, but a programmatic change \u2014 restored state, a sync update, a filter applied by code \u2014 changes the screen silently, because nobody acted."],
          expiry: ["AN EXPIRED SNOOZE WAKES, PERSISTS AND SHOWS IT",
            "When a group snooze reaches its end time it expires on schedule even if no message arrives: the wake is persisted, the menu shows the group awake again, and the next arrival alerts normally instead of being silenced by a stale timer."],
          persist: ["SNOOZE CHANGES SAVE ATOMICALLY, ALL OR NOTHING",
            "Setting, extending or clearing a snooze writes the whole record in one atomic persist; a crash or failed write leaves either the old snooze or the new one, never a half-saved mix, and the menu reflects what actually saved."],
          defects: ["CUE & SNOOZE LIFECYCLE \u00b7 DEFECTS NAMED",
            "A drawer close cueing twice, a programmatic bell, selection or tab change sounding as if the user acted, an expired snooze that never persists or wakes, and a non-atomic snooze write that can leave a torn record are defects."],
        };

  // D802 (mirror 671): cue-volume readout \u2014 same copy as vanilla.
  // (D804: renamed from cvMode/CV_COPY, which collided with D716 cap-verdict.)
  const cueMode = (state.cueVolume || {}).mode || "tab";
        const CUEV_COPY = {
          tab: ["A TAB TAP SOUNDS ONCE, A CODE CHANGE NEVER",
            "One deliberate tab tap earns exactly one cue, claimed once however many handlers see it; a tab change applied by code \u2014 restored navigation, a deep link, a sync update \u2014 switches silently, because the feedback belongs to the person's trigger, not to the state change itself."],
          sites: ["EVERY CUE SITE IS NAMED, THE FRAME LOOP IS NOT ONE",
            "Volume, filter and tab cues each fire from one named site for one user action; the frame loop never cues per frame, a filter applied programmatically stays silent, and no background tick borrows a cue meant for a gesture."],
          zero: ["ZERO VOLUME IS NOT MUTE, AND THE LABEL SAYS WHICH",
            "Dragging cue volume to zero leaves the mute switch untouched: zero is a level, mute is a separate state, unmuting returns to the level that was set, and the label, icon and accessible name always name the state that is actually in force."],
          commit: ["THE PREVIEW PLAYS ONCE, WHEN THE DRAG COMMITS",
            "While a volume slider is being dragged its ticks stay silent \u2014 no cue per step \u2014 and releasing it plays a single preview at the committed level; restoring a saved level on launch previews nothing, because nobody just acted."],
          defects: ["CUE VOLUME & COMMIT \u00b7 DEFECTS NAMED",
            "Drag-tick cue spam, zero volume silently becoming mute, a programmatic tab or filter change sounding as if the user acted, a preview on restore, and a frame loop cueing per frame are defects."],
        };

  // D804 (mirror 672): IK-arbitration readout \u2014 same copy as vanilla.
  const ikMode = (state.ikArbitration || {}).mode || "priority";
        const IK_COPY = {
          priority: ["PRIORITY DECIDES PER JOINT, SEQUENCE BREAKS THE TIE",
            "Each joint arbitrates its own IK claims: the higher-priority constraint wins that joint, and equal priority falls to sequence order, so the same pose inputs settle the same way every frame instead of flickering between claimants."],
          ease: ["THE EASE MULTIPLIES A CLAMPED TRACK WEIGHT",
            "A constraint's pull is its ease multiplied by the track weight clamped to its valid range; an out-of-range or non-finite weight is clamped or rejected before it can reach the joint, never passed through to bend the pose by NaN."],
          leftover: ["EQUAL PRIORITY CAPS THE LEFTOVER ONCE, BY MAX NOT SUM",
            "When equal-priority constraints share a joint, the leftover they may claim is capped by the largest single claim, not the sum of them \u2014 the same leftover is never subtracted twice just because two constraints asked for it."],
          chain: ["THE CHAIN MOVES AT ITS WEAKEST JOINT",
            "A chain's effective weight is the minimum across its joints, so one lightly-weighted joint limits the whole chain honestly; no downstream joint outruns the claim its parent actually granted, and claims never leak across windows."],
          defects: ["IK ARBITRATION \u00b7 DEFECTS NAMED",
            "Equal-priority double-subtraction of the leftover, a claim leaking from one window into another, a non-finite track weight passing into the pose, and a chain outrunning its weakest joint are defects."],
        };

  // D806 (mirror 673): Places/presets readout — same copy as vanilla.
  const ppMode = (state.placesPresets || {}).mode || "places";
        const PP_COPY = {
          places: ["PLACES KEEPS ONE LANDMARK LIST, MANAGED IN THE DRAWER",
            "Saved landmarks live in one Places list in the drawer: renaming, reordering or deleting a landmark edits that single list, and every surface that shows Places reads the same entries \u2014 no second copy to drift out of date."],
          preset: ["A PRESET NAME IS UNIQUE, OR IT SAYS WHY NOT",
            "Saving a Phototools preset under a name that already exists never silently overwrites or duplicates it: a generic name that collides is refused or qualified in place, so the preset you pick later is the one you saved."],
          mirror: ["THE MIRROR SHOWS THE MAIN VIEW'S EXPOSURE",
            "An oblique mirror renders with the main view's exposure and tone settings, not its own: change exposure once and both agree, so what the mirror shows is what a snapshot of the scene would keep."],
          switchrow: ["ONE ROW, ONE TOGGLE",
            "A settings row with a switch toggles once per activation: tapping the row and tapping the switch are the same single action, never two handlers flipping it twice back to where it started."],
          defects: ["PLACES & PRESETS \u00b7 DEFECTS NAMED",
            "A row and its switch both toggling on one tap, a generic preset name silently colliding with an existing preset, a mirror whose exposure diverges from the main view, and a second landmark list drifting from the drawer are defects. (Withdrawn R8/minify contracts are not mirrored.)"],
        };

  // D808 (mirror 674): edit-history readout — same copy as vanilla.
  const ehMode = (state.editHistory || {}).mode || "history";
        const EH_COPY = {
          history: ["FIFTY STEPS BACK, AND EVERY ONE IS REAL",
            "Editing keeps a 50-step undo/redo history: each committed change is one step, undo walks back through them in order and redo replays forward \u2014 the depth is stated up front, so nobody discovers the limit by losing work."],
          redo: ["A NEW EDIT CLOSES THE REDO BRANCH",
            "Undo, then change something, and the old redo branch is discarded at that moment: redo never resurrects a state from a branch you already left, and the discard rides the new edit itself, not a silent cleanup later."],
          precision: ["A SLIDER FOR REACH, A NUMBER FOR TRUTH",
            "Precision controls pair the slider with a labelled numeric field showing the exact value and unit: drag for reach, type for truth, arrow keys step by the stated increment \u2014 the value is never read off thumb position alone."],
          commit: ["ONE DRAG, ONE HISTORY STEP",
            "A slider drag previews live but commits once, on release or blur: intermediate ticks and duplicate snapshots of the same value burn no history capacity, so fifty steps means fifty decisions, not fifty pixels."],
          defects: ["EDIT HISTORY \u00b7 DEFECTS NAMED",
            "A redo branch surviving a new edit, duplicate snapshots eating the 50-step capacity, a precision value readable only from thumb position, and per-tick history entries are defects. (Withdrawn R8/minify contracts are not mirrored.)"],
        };

  // D810 (mirror 675): Places-travel readout — same copy as vanilla.
  const ptMode = (state.placesTravel || {}).mode || "travel";
        const PT_COPY = {
          travel: ["ONE PLACES DOOR, EVERY WAY TO TRAVEL",
            "Landmarks, history, search results and typed destinations enter through one Places surface with one travel action \u2014 no second toggle doing the same job under another name, and focus returns to the row that launched the trip when the surface closes."],
          arrival: ["HISTORY MOVES WHEN YOU LAND, NOT WHEN YOU LEAVE",
            "A destination joins travel history only after arrival is confirmed; a failed, cancelled or still-loading teleport leaves history exactly as it was, so Back never points at a place you never reached."],
          find: ["FIND ORIGINAL SAYS WHAT IT KNOWS",
            "Find Original resolves a link to its source object and names the outcome plainly \u2014 found, still loading, or not loaded yet are three different states, and an empty skeleton never masquerades as a finished answer."],
          grids: ["DESTINATIONS STAY ON THEIR OWN GRID",
            "Saved destinations and area-search results are kept per grid: switching grids swaps the list with it, and a place saved on one grid is never offered as a teleport target on another."],
          defects: ["PLACES TRAVEL \u00b7 DEFECTS NAMED",
            "History mutating before arrival is confirmed, a duplicate Places toggle beside the unified surface, an empty-skeleton folder link stuck at not-yet-loaded, and destinations leaking across grids are defects. (Withdrawn R8/minify contracts are not mirrored.)"],
        };

  // D812 (mirror 676): settings-search readout — same copy as vanilla.
  const ssMode = (state.settingsSearch || {}).mode || "keywords";
        const SS_COPY = {
          keywords: ["SEARCH FINDS THE WORD YOU KNOW",
            "Settings search matches localised keywords and synonyms beside the visible label, and a result names the term that matched \u2014 so the word in your language navigates to the setting, not a blank page."],
          folding: ["ACCENTS FOLD FOR MATCHING, NEVER FOR DISPLAY",
            "An accented query finds the unaccented entry and an unaccented query finds the accented one; folding is a matching rule only, and every label keeps its authored accents on screen."],
          tokens: ["TECHNICAL TOKENS STAY SEARCHABLE VERBATIM",
            "Terms like FPS, LOD and UUID remain findable exactly as written in every locale, beside their localised keywords \u2014 translation adds doors, it never removes the technical one."],
          original: ["FIND ORIGINAL ANSWERS IN PLACE",
            "The Find Original sheet resolves a link where you stand: a broken or Library target gets a named outcome in the sheet, a Library original stays in the Library tree, and nothing silently does nothing or jumps into your personal tree."],
          defects: ["SETTINGS SEARCH \u00b7 DEFECTS NAMED",
            "An accented query missing its unaccented entry, a technical token localised away, a silent no-op on a broken or Library link, and a jump into the personal tree for a Library target are defects. (Withdrawn R8/minify contracts are not mirrored.)"],
        };

  // D814 (mirror 677): inventory share-picker readout — same copy as vanilla.
  const spMode = (state.sharePicker || {}).mode || "recipient";
        const SP_COPY = {
          recipient: ["SHARE STARTS WITH WHO, NOT WHAT",
            "The picker opens recipient-first: choose the person, then the item, so eligibility is judged against a named destination and the share never begins as a blind send."],
          eligibility: ["A BLOCKED ROW SAYS WHY IT IS BLOCKED",
            "Every ineligible item stays visible with its reason beside it \u2014 no-copy, not loaded, or not transferable \u2014 instead of vanishing or sitting greyed and unexplained; the reason is the prevention."],
          confirm: ["NO-COPY AND UNLOADED ASK BEFORE THEY LEAVE",
            "A no-copy item leaves your inventory for good, so its confirm names the item, the recipient and that it will not stay behind, with no pre-selected send; a folder confirms only after its unloaded contents are verified, and a routine copyable share asks nothing extra."],
          feedback: ["FEEDBACK BELONGS TO THIS SHARE ONLY",
            "Each share reports its own outcome once, in sequence: sent, declined or failed for the item just shared, never a replayed message from an earlier share standing in for the new one."],
          defects: ["SHARE PICKER \u00b7 DEFECTS NAMED",
            "Sharing to yourself from your own profile silently doing nothing, a blocked row with no reason, a folder shared before its unloaded contents were verified, and stale feedback replayed for a new share are defects. (Withdrawn R8/minify contracts are not mirrored.)"],
        };

  // D816 (mirror 678): data-saver/reminders/channels readout — same copy as vanilla.
  const dsMode = (state.dataSaver || {}).mode || "saver";
        const DS_COPY = {
          saver: ["CELLULAR SAVER NAMES WHAT IT HOLDS BACK",
            "On a metered connection the saver defers the heavy fetches and says so where you stand \u2014 what is held, why, and how to fetch it now anyway \u2014 instead of quietly serving a thinner world with no visible cause."],
          reminders: ["EVENT REMINDERS LAND BEFORE, NOT AT",
            "A reminder fires with the lead time you chose, in the timezone it names, and opening it shows the event first; travelling there stays an explicit action, never something a notification tap does silently."],
          outfit: ["SAVED-OUTFIT ACTIONS SIT ON THE OUTFIT",
            "Wear, add and remove live inline on the saved outfit they act on, each judged against that outfit's own contents; a removal names the outfit it will take apart before it happens."],
          channels: ["EACH NOTIFICATION KIND MUTES ON ITS OWN",
            "Messages, events and system notices travel on separate channels with sensible defaults, so silencing one kind never silences the rest and the split is visible in settings, not buried in one master switch."],
          defects: ["DATA SAVER \u00b7 DEFECTS NAMED",
            "A saver degrading the world with no visible state, a reminder firing at start time or in an unnamed timezone, an outfit removal that does not name its outfit, and one mute switch silencing every notification kind are defects."],
        };

  // D818 (mirror 679): texture-safety/reminders readout — same copy as vanilla.
  const tsMode = (state.textureSafety || {}).mode || "siz";
        const TS_COPY = {
          siz: ["TEXTURE SIZE IS CHECKED BEFORE DECODE",
            "A JPEG2000 header is read and its declared size judged before any decoder touches the pixels \u2014 an oversized or malformed claim is refused at the door, so a hostile texture never gets to spend the viewer's memory."],
          placeholder: ["A REFUSED TEXTURE KEEPS ITS PLACE",
            "When a texture is turned away, its surface keeps the same outline and seat with a plain placeholder in the same bounds \u2014 no pop, no collapse, no silhouette shift while the rest of the scene carries on."],
          cap: ["A CAPPED TEXTURE RE-DECODES, NOT STRETCHES",
            "A texture over the size cap is decoded again at the cap rather than stretched or smeared from a thumbnail, and the capped result is what every later frame reuses."],
          reminders: ["REMINDER NOTIFICATIONS ARRIVE AS THEMSELVES",
            "An event reminder posts as its own notification kind with the event named, so it can be seen, dismissed or muted without touching message or system notices."],
          defects: ["TEXTURE SAFETY \u00b7 DEFECTS NAMED",
            "Decoding before the size check, a refused texture collapsing or shifting its surface, a capped texture stretched from a thumbnail, and a reminder buried inside another notification kind are defects."],
        };

  // D820 (mirror 680): outfit-link/reminder-teleport readout — same copy as vanilla.
  const olMode = (state.outfitLink || {}).mode || "unlink";
        const OL_COPY = {
          unlink: ["REMOVING FROM AN OUTFIT ONLY UNLINKS",
            "Taking an item out of a saved outfit removes the outfit's link to it and nothing else — the original stays in inventory untouched, and the outfit simply no longer points at it."],
          overflow: ["AN OVERFLOW MENU NEVER OPENS EMPTY",
            "The outfit overflow button appears only when it holds at least one action that applies to this outfit; with nothing to offer there is no button to tap, not a menu that opens onto blank space."],
          teleport: ["TELEPORT IS A BUTTON, NOT A TAP SIDE-EFFECT",
            "Tapping an event reminder opens the event first; travelling is its own labelled Teleport action naming the destination, so a stray tap can never move you somewhere you did not choose."],
          stale: ["A STALE REMINDER SAYS SO",
            "If the event has ended or its region is gone, the reminder says that plainly and offers the landmark or a search instead — it never teleports into nowhere or fails in silence."],
          defects: ["OUTFIT LINKS & REMINDER TELEPORT \u00b7 DEFECTS NAMED",
            "Outfit removal deleting the original item, an overflow menu opening empty, a notification tap teleporting without a chosen action, and a stale reminder failing silently are defects."],
        };

  // D822 (mirror 681): spend-guardrail/lost-and-found readout — same copy as vanilla.
  const sgMode = (state.spendGuard || {}).mode || "confirm";
        const SG_COPY = {
          confirm: ["A LARGE PAYMENT ASKS, WITH THE NUMBERS",
            "Spending past the guardrail threshold asks first, naming the amount, who receives it, and the balance left after. Cancel is the safe resting choice — Pay is never pre-selected, so a stray Enter cannot send money."],
          block: ["PAST THE HARD CAP, THERE IS NO CONFIRM TO TAP",
            "A payment over the hard cap is stopped, not merely questioned: the reason and the cap are stated, and raising the cap is a separate, deliberate trip to Settings — never a button inside the blocked payment."],
          duplicate: ["A REPEAT PAYMENT WARNS, IT DOES NOT FORBID",
            "Paying the same person the same amount again warns and names the earlier payment, because repeats are sometimes intended. The warning asks; by itself it never hard-blocks a legitimate second payment."],
          empty: ["EMPTYING LOST AND FOUND TOUCHES ONLY LOST AND FOUND",
            "Empty Lost and Found counts what it will remove and confirms against that folder by its own identity. An already-empty folder says so and offers no destructive button at all."],
          defects: ["SPEND GUARDRAILS & LOST AND FOUND \u00b7 DEFECTS NAMED",
            "A spend gate that lives only in one screen's UI, a duplicate payment hard-blocked on resemblance alone, Lost and Found purged by the Trash folder's id, and a confirm with Pay pre-selected are defects."],
        };

  // D824 (mirror 682): plain-words/entry-pass readout — same copy as vanilla.
  const pwMode = (state.plainWords || {}).mode || "code";
        const PW_COPY = {
          code: ["EVERY MESSAGE CARRIES A CODE, WORDS FOLLOW YOUR LANGUAGE",
            "Notices and errors travel as stable message codes with their values, and are worded on this device in the language you chose. If a translation is missing, the fallback language is named — never silently swapped."],
          plain: ["PLAIN WORDS FIRST: WHAT HAPPENED, WHAT TO DO",
            "User-facing copy says what happened and what to do next, in ordinary words. Protocol names, packet terms and internal codes stay in Diagnostics, where they help, instead of greeting the person they confuse."],
          selling: ["AN ENTRY PASS SHOWS ITS PRICE AND HOURS BEFORE IT SELLS",
            "Selling parcel entry passes names the price and how many hours it buys before selling turns on, and a buyer sees those same terms before paying — no pass is sold on terms nobody was shown."],
          invalid: ["A BAD PRICE OR HOURS NEVER TURNS SELLING ON",
            "A price or duration that cannot be valid keeps selling off and says which field is wrong and how to fix it. The invalid values are never sent onward as if they were a real offer."],
          defects: ["PLAIN WORDS & ENTRY PASSES \u00b7 DEFECTS NAMED",
            "Protocol jargon in user copy, a message shown in a fallback language without saying so, and selling switched on with an invalid price or hours are defects."],
        };

  // D826 (mirror 684): ledger/wording/sale-guard readout — same copy as vanilla.
  const lwMode = (state.ledgerWords || {}).mode || "ledger";
        const LW_COPY = {
          ledger: ["ONE LEDGER FEEDS THE PANE, THE SETTINGS AND THE EXPORT",
            "Balance, history, ledger settings and the CSV export all read the same store, so the numbers cannot disagree between screens. Dates and amounts follow your locale's formats, and the export names its date range and row count before it writes."],
          wording: ["EVERY SCREEN ASKS FOR WORDS BY THE SAME KEY",
            "Call sites request wording by one canonical key form with context for translators, and whole sentences carry their values — fragments are never glued together, so word order and plurals stay correct in every language."],
          guards: ["AN ITEM THAT CANNOT BE SOLD SAYS WHY",
            "Inventory properties check permissions before sale or transfer controls turn on. When next-owner permissions forbid it, the control stays off and names the permission that blocks it instead of failing after the tap."],
          empty: ["AN EMPTY EXPORT SAYS SO, A STALE WORDING IS MARKED",
            "Exporting a range with no entries says the range is empty instead of writing a silent blank file. A translation whose source changed is marked needs-review, and a missing one names its fallback — neither passes as current."],
          defects: ["LEDGER, WORDING & SALE GUARDS · DEFECTS NAMED",
            "A second ledger copy that can drift from the pane, a raw message key shown to the person, sentence fragments concatenated across languages, and a sale control enabled despite blocking permissions are defects."],
        };

  // D828 (mirror 685): offer-wording/share-guard readout — same copy as vanilla.
  const shMode = (state.shareGive || {}).mode || "offer";
        const SH_COPY = {
          offer: ["AN OFFER SAYS WHO SENT WHAT, IN YOUR LANGUAGE",
            "An inventory offer is worded from its canonical message in the language you chose, naming the sender and the item before you choose. Accept and Decline stay separate, labelled choices — neither is the silent default."],
          give: ["GIVE IS OFFERED ONLY WHEN THE WHOLE ITEM CAN GO",
            "The menu uses the same check as the give action itself, across the item and everything inside it. If any part cannot be transferred, Give does not appear as an available choice and then fail after the tap."],
          blocked: ["A BLOCKED SHARE NAMES THE PART THAT BLOCKS IT",
            "When a folder or item inside cannot be shared, the readout names that descendant and the permission holding it back, with a way forward: fix its permissions, take it out, or cancel — the rest is not sent half-way."],
          nocopy: ["NO COPY LEFT MEANS THE ORIGINAL MOVES — SAID FIRST",
            "Sharing an item with no copy permission moves your original, and the confirmation says so before anything leaves. Removing or declining an offer never reads as accepting it; the item's state is stated plainly either way."],
          defects: ["OFFER WORDING & SHARE GUARDS \u00b7 DEFECTS NAMED",
            "A menu that offers Give on a weaker check than the action enforces, a blocked share that never names the blocking descendant, and a no-copy removal that implies acceptance are defects."],
        };

  // D830 (mirror 686): DM-history/sound/wording readout — same copy as vanilla.
  const dmMode = (state.dmSound || {}).mode || "history";
        const DM_COPY = {
          history: ["DM HISTORY SAYS WHERE IT CAME FROM",
            "Server-held direct-message history is labelled as server history, separate from what this device kept. Until the server protocol is verified, the surface says history is unavailable rather than guessing at a conversation."],
          repeats: ["SAYING IT TWICE SHOWS TWICE",
            "Two identical messages are two messages. Deduplication keys on message identity, never on wording, so a repeated \u201cyes\u201d, a re-sent landmark, or the same line a minute later is never swallowed as a duplicate."],
          sound: ["SOUND EXPLORER: HEAR IT BEFORE YOU CHOOSE IT",
            "Previewing a sound plays it for you alone and commits nothing; choosing it is a separate, labelled step. The preview stops when you leave, and each sound shows its name and source before it can be picked."],
          wording: ["MESSAGES ARE WORDED WHOLE, IN YOUR LANGUAGE",
            "Presented messages are whole sentences with named values, so word order can follow your language. A string that only exists in English is marked as awaiting translation, never quietly shipped as if it were finished."],
          defects: ["DM HISTORY, SOUND & WORDING \u00b7 DEFECTS NAMED",
            "Presenting unverified server history as fact, deduplication that swallows genuine repeats, a preview that silently selects, English-only strings shipped unmarked, and positional format strings are defects."],
        };

  // D832 (mirror 687): DM-sync/peer readout — same copy as vanilla.
  const dmSyncMode = (state.dmSync || {}).mode || "merge";
        const DMSYNC_COPY = {
          merge: ["SERVER HISTORY JOINS, LOCAL LOGS STAY",
            "Verified PersistentChat history merges into the conversation by message identity; what this device kept locally is preserved, never wiped or replaced by the server copy. A sync that fails leaves the local conversation exactly as it was."],
          paging: ["OLDER HISTORY PAGES IN, IN ORDER",
            "History loads a page at a time from the verified caps, deduplicated against what is already shown, so scrolling back never repeats a message, drops one, or jumps the reading position."],
          presented: ["PRESENTED IN YOUR LANGUAGE, WHOLE",
            "Localized presentation has landed: each message is worded as a whole sentence in the chosen language with its values named, and no surface falls back to a hard-coded English literal."],
          peer: ["A PEER IS VERIFIED, NOT GUESSED FROM AN ADDRESS",
            "Peer verification checks the peer\u2019s proven identity, never a raw endpoint string. An unverified or mismatched peer is shown as unverified, and a broken timestamp reads as unknown \u2014 never NaN."],
          defects: ["DM SYNC & PEER CHECKS \u00b7 DEFECTS NAMED",
            "Server history wiping local logs, a NaN timestamp shown to the reader, identity decided by comparing raw endpoints, and English literals bypassing localized presentation are defects."],
        };

  // D834 (mirror 688): banner/offer/HUD-media readout — same copy as vanilla.
  const bannerOfferMode = (state.bannerOffer || {}).mode || "routing";
        const BANNEROFFER_COPY = {
          routing: ["A BANNER LANDS WHERE IT BELONGS",
            "Each localized message is routed to one named surface \u2014 banner, transcript, or dialog \u2014 by its kind, never shown twice and never dropped silently. The banner view is bound to that route, so what you see is what was decided."],
          offer: ["AN OFFER WAITS FOR YOUR ANSWER",
            "An incoming offer \u2014 teleport, inventory, group, or the other declared kinds \u2014 stays pending until you accept or decline it. Nothing is accepted for you, and declining leaves no half-applied state behind."],
          hudmedia: ["HUD MEDIA FOLLOWS THE HUD RULES",
            "Shared media on a worn HUD obeys the same placement, focus, and dismissal rules as the HUD itself: it never steals focus from the scene, never covers the close control, and stops when the HUD is removed."],
          dialog: ["ONLY KNOWN DIALOGS OPEN",
            "Server DM dialogs open only for the verified dialog kinds; an unknown kind is recorded and shown as unsupported, never guessed into the nearest dialog or rendered as raw protocol text."],
          defects: ["BANNERS, OFFERS & HUD MEDIA \u00b7 DEFECTS NAMED",
            "A message shown on two surfaces or none, an offer auto-accepted or lost while pending, HUD media stealing focus or outliving its HUD, and an unknown dialog kind guessed or shown raw are defects."],
        };

  // D836 (mirror 689): banner-controls/offer/mute readout — same copy as vanilla.
  const bannerMuteMode = (state.bannerMute || {}).mode || "controls";
        const BANNERMUTE_COPY = {
          controls: ["A BANNER OFFERS ONE WAY OUT",
            "Each banner shows only the controls its kind needs \u2014 retry, acknowledge and go to login, view, or dismiss \u2014 and exactly one of them closes it. Acknowledge never sits beside a second dismiss doing the same job."],
          offer: ["AN OFFER ASKS, THEN WAITS",
            "An incoming offer presents accept and decline as the two answers and stays pending until one is chosen. Accepting applies it once; declining applies nothing and leaves no half-finished state."],
          mute: ["MUTE IS PER CHANNEL, IN WORDS",
            "Muting names its channel \u2014 chat, instant messages, voice, or offers \u2014 and each toggle moves only its own channel. The current state reads as text beside the toggle, never colour alone, and a muted sender's offer is not shown."],
          legacy: ["AN OLD RECORD WITH NO FLAGS MUTES NOTHING",
            "A legacy mute record carrying no channel flags reads as unset, not as every channel muted. It is migrated explicitly to named channels or cleared, so nobody is silenced by a record that never said so."],
          defects: ["BANNER CONTROLS, OFFERS & MUTE \u00b7 DEFECTS NAMED",
            "A duplicate dismiss beside acknowledge, an offer shown from a muted sender, a flags-empty legacy record treated as mute-everything, and one channel's toggle silencing another are defects."],
        };

  // D838 (mirror 690): themed-button state readout — same copy as vanilla.
  const buttonStateMode = (state.buttonState || {}).mode || "toggle";
        const BUTTONSTATE_COPY = {
          toggle: ["A TOGGLE SAYS ON OR OFF, ONCE",
            "A toggle carries one on/off state \u2014 checked or pressed, in the platform's own terms \u2014 and flipping it changes that state and nothing else. It never also claims to be selected; two state words for one fact leave a screen reader guessing."],
          selected: ["SELECTED MEANS CHOSEN AMONG PEERS",
            "Selected belongs to a choice among peers \u2014 a tab, an option, one item in a set \u2014 where picking one unpicks the rest. A standalone on/off control is a toggle, not a selection, and is announced that way."],
          description: ["THE STATE IS SPOKEN IN WORDS",
            "The label names the control and a separate state description says where it stands, so the spoken name stays stable while the state changes. No label is invented for a view action the banner does not offer."],
          icon: ["AN ICON TOGGLE SHOWS ITS STATE",
            "An icon-only toggle shows its active container and speaks its state; the filled container is never the only sign it is on. Its touch target stays at the house floor whether it is active or not."],
          defects: ["BUTTON STATE \u00b7 DEFECTS NAMED",
            "Checked and selected set on the same control, an icon toggle readable by colour alone, an invented view label, and an offer stealing focus just to announce itself are defects."],
        };

  // D840 (mirror 691): find-original / honest-verdict readout — same copy as vanilla.
  const findOriginalMode = (state.findOriginal || {}).mode || "found";
        const FINDORIGINAL_COPY = {
          found: ["FIND ORIGINAL LANDS ON THE ORIGINAL",
            "From a link, Find Original takes you to the item it points at and names that item when you arrive, so you can see the jump worked instead of trusting it."],
          broken: ["A BROKEN LINK SAYS SO",
            "When the original is gone, the link says it is broken in plain words and offers the next step \u2014 relink it or remove it. Tapping it never does nothing in silence."],
          region: ["NO VERDICT WITHOUT AN ANSWER",
            "A region or estate is called offline or full only when the grid actually said so. While the answer is still out, the surface says checking or unknown \u2014 it never invents a verdict to fill the gap."],
          ack: ["ACKNOWLEDGE WAITS FOR YOU",
            "A banner that asks you to acknowledge before login stays until you answer it. It does not time out, slide away, or count silence as agreement."],
          defects: ["FIND & VERDICT \u00b7 DEFECTS NAMED",
            "A broken link that silently does nothing, an offline or full verdict nobody gave, an acknowledge banner that dismisses itself, and a jump that lands without naming where are defects."],
        };

  // D842 (mirror 692): teleport-recovery readout — same copy as vanilla.
  const teleportRecoveryMode = (state.teleportRecovery || {}).mode || "recovery";
        const TELEPORTRECOVERY_COPY = {
          recovery: ["RECOVERY NAMES WHERE YOU WERE HEADED",
            "When a teleport fails, recovery names the destination you asked for and offers retry there or stay put, with focus back on the control you started from \u2014 never a fresh guess at where you meant to go."],
          coords: ["MISSING COORDINATES STAY MISSING",
            "If a destination arrives without coordinates, the surface says they are missing and asks, instead of quietly substituting the region centre or 0,0 and sending you somewhere you never chose."],
          retry: ["ONE RETRY AT A TIME",
            "A pending retry is the only one: starting another replaces it, Escape cancels it, and nothing auto-retries in a stack behind your back while you are deciding."],
          flush: ["QUEUED CHAT KEEPS ITS REGION",
            "Chat queued while you move flushes only to the region it was written for, tagged as such; landing somewhere new never spills it into the wrong room."],
          defects: ["TELEPORT \u00b7 DEFECTS NAMED",
            "A fabricated offline or full verdict, a silently defaulted coordinate, stacked auto-retries, and queued chat flushed into the wrong region are defects."],
        };

  // D844 (mirror 693): HUD disclosure readout — same copy as vanilla.
  const hudDisclosureMode = (state.hudDisclosure || {}).mode || "disclose";
        const HUDDISCLOSURE_COPY = {
          disclose: ["HUD SHOWS THE FIRST LAYER FIRST",
            "A HUD opens on the controls used most; the rest wait behind one named More affordance, reversible in place, and the choice is remembered \u2014 depth is offered, never dumped on the scene."],
          collapse: ["COLLAPSED PANELS KEEP THEIR NAME",
            "Radar, People and Area each fold on their own: the header stays visible with its name and count, expanding restores the same list and scroll, and folding one never folds its neighbours."],
          atomic: ["OUTFITS SWAP WHOLE, NEVER EMPTY",
            "Refreshing an outfit swaps the whole set at once; the old look stays on until the new one is ready, so there is no empty flash, no half-dressed frame, and no folder matched by a look-alike name."],
          guard: ["DESTRUCTIVE ACTIONS ASK FIRST",
            "A destructive HUD action names its target and waits for confirmation, and a transparent highlight releases its priority when it ends instead of sticking over everything after it."],
          defects: ["DISCLOSURE \u00b7 DEFECTS NAMED",
            "An empty-flash outfit swap, a personal folder matched to the Library by name, a transparent highlight stuck at top priority, and a destructive HUD action with no confirmation are defects."],
        };

  // D846 (mirror 694): cache-clear readout — same copy as vanilla.
  const cacheClearMode = (state.cacheClear || {}).mode || "pending";
        const CACHECLEAR_COPY = {
          pending: ["CLEARING, AND IT SAYS SO",
            "While staged sounds and cache entries are still deleting, the clear control stays disabled with its pending state named \u2014 a second tap cannot restart, duplicate, or abort the deletion already in flight."],
          awaited: ["DONE MEANS DELETED, NOT STARTED",
            "The success state waits for the deletion itself to finish; starting the work, queueing it, or firing it off in the background never counts as cleared."],
          overview: ["ZERO IS MEASURED, NOT ASSUMED",
            "After the clear, the overview is read again and shows what actually remains \u2014 zero only when zero was measured, and any survivors named instead of rounded away."],
          failure: ["A FAILED CLEAR NAMES WHAT REMAINS",
            "If part of the clear fails, the error sits with the control, says what is still there, and offers a retry \u2014 the interface stays responsive while it works, never frozen waiting."],
          defects: ["CACHE CLEAR \u00b7 DEFECTS NAMED",
            "A duplicate clear aborting a pending deletion, an overview refreshed before the deletion lands, a swallowed failure, and an await that blocks the interface are defects."],
        };

  // D848 (mirror 695): announcer readout — same copy as vanilla.
  const announcerExitMode = (state.announcerExit || {}).mode || "polite";
        const ANNOUNCEREXIT_COPY = {
          polite: ["POLITE BY DEFAULT, ASSERTIVE RARELY",
            "Routine status waits its turn in a polite live region that already exists before anything changes; only real trouble \u2014 a lost session, work about to vanish \u2014 interrupts assertively, and even then the announcement is deduplicated and never moves focus."],
          scrollback: ["SCROLLBACK ARRIVES SILENTLY",
            "Seeded history is not news: the chat announcer speaks only for messages that arrive live, so opening a conversation never reads its whole scrollback aloud."],
          finder: ["PANELS FINDABLE BY CATEGORY",
            "The panel catalog groups panels under named categories with counts, so finding one is browsing a short labelled list \u2014 not remembering an exact name to type."],
          exit: ["EXIT ASKS, CANCEL MEANS STAY",
            "Leaving asks first when something could be lost; cancelling returns to exactly where you were, and a don't-ask-again choice is only ever offered on the confirm path, never smuggled onto cancel."],
          defects: ["ANNOUNCER \u00b7 DEFECTS NAMED",
            "An assertive alert bypassing deduplication, an announcement stealing focus, don't-ask-again riding on cancel, and scrollback seed read aloud are defects."],
        };

  // D850 (mirror 696): parcel-draft readout — same copy as vanilla.
  const parcelDraftMode = (state.parcelDraft || {}).mode || "draft";
        const PARCELDRAFT_COPY = {
          draft: ["PARCEL DRAFTS SURVIVE A SWITCH",
            "Editing a parcel keeps a named draft: switching away and back restores it, a conflict banner appears only when the parcel really changed underneath, and success is spoken in your language only after the grid confirms \u2014 never on request."],
          wearable: ["WEARABLE SAVE HOLDS ITS SNAPSHOT",
            "Saving while switching wearables locks an independent snapshot of what was worn at save time, so later changes cannot reach back and rewrite the saved look by reference."],
          presence: ["PRESENCE SPEAKS YOUR LANGUAGE",
            "Online, away and busy read in the chosen language everywhere presence appears, from one shared table \u2014 no surface falls back to hardcoded English."],
          outfit: ["OUTFIT ACTIONS SAY WHAT IS WORN",
            "The lookbook action bar names worn, partly worn and not worn honestly, offers only actions that fit that state, and its dropdowns wear the active theme like every other HUD surface."],
          defects: ["DRAFT \u00b7 DEFECTS NAMED",
            "Hardcoded English success, success announced on request, a scoped clear reverting a just-saved edit, a phantom pass-price conflict, a wearable snapshot shared by reference, and unthemed HUD dropdowns are defects."],
        };

  // D852 (mirror 697): worn-mirror readout — same copy as vanilla.
  const wornMirrorMode = (state.wornMirror || {}).mode || "parcel";
        const WORNMIRROR_COPY = {
          parcel: ["PARCEL DRAFT, SAME ON EVERY SHELL",
            "The parcel-edit draft behaves identically wherever it lands: switching away and back restores the same named draft, the conflict banner names the real change underneath, and no shell invents its own wording for slot, item or empty values."],
          wearable: ["WEARABLE LOCK WAITS FOR ITS GATE",
            "Where the wearable save-switch is still gated, the surface says so plainly instead of half-applying: the save locks only when the whole snapshot can lock, and success waits for the base outfit to confirm."],
          lookbook: ["PARTLY WORN NEVER READS AS WORN",
            "A lookbook outfit with some pieces on and some missing reads partly worn, with the missing pieces named; shared outfit actions offer wear, remove and share only for the state actually present."],
          parity: ["VERIFIED-ALREADY IS A STATE, NOT A SKIP",
            "A shell that already carries the behaviour is recorded as verified, a spec-only shell as spec-queued, and a gated shell as gated \u2014 parity is the same contract in each shell's own idiom, not identical pixels."],
          defects: ["MIRROR \u00b7 DEFECTS NAMED",
            "A scoped clear reverting a just-saved edit, hardcoded slot, item or nil labels with English fallbacks, partly worn shown as worn, and success announced before the base confirms are defects."],
        };

  // D854 (mirror 698): bounded-overflow readout \u2014 same copy as vanilla.
  const boundedOverflowMode = (state.boundedOverflow || {}).mode || "cap";
        const BOUNDEDOVERFLOW_COPY = {
          cap: ["SIX SHOWN, THE REST BEHIND ALL",
            "A bounded switcher shows at most six entries inline; everything beyond the cap lives behind an ALL overflow menu instead of squeezing, shrinking or ellipsizing the labels that remain."],
          pinned: ["THE ACTIVE ENTRY IS NEVER EVICTED",
            "Pinned entries and the currently selected entry both keep their inline seat: when the cap bites, an unpinned unselected entry yields first, so selection is never hidden behind the overflow it created."],
          wrap: ["ACTION STRIPS WRAP, PANELS SCROLL ONCE",
            "Action rows flow-wrap onto a second line with true gaps rather than clipping, and the panel around them owns the single scroll \u2014 no nested scroll trap inside a scrolling sheet."],
          more: ["MORE (N) SAYS HOW MANY, IN YOUR LANGUAGE",
            "The overflow trigger is localized and counted \u2014 More (3), never a bare ellipsis \u2014 and it appears only when something actually overflowed; an empty overflow shows no trigger at all."],
          defects: ["OVERFLOW \u00b7 DEFECTS NAMED",
            "Ellipsized or clipped labels, the selected entry evicted by a pinned one, nested scroll traps, and an overflow trigger with nothing behind it are defects."],
        };

  // D856 (mirror 699): pane-title / lookbook readout \u2014 same copy as vanilla.
  const paneTitleMode = (state.paneTitle || {}).mode || "title";
        const PANETITLE_COPY = {
          title: ["THE PANE TITLE IS THE HEADER YOU SEE",
            "A modal sheet's pane title is the same localized string as its visible header, wired with aria-labelledby \u2014 when a subpage replaces the header, the pane title follows it instead of keeping the parent page's name."],
          announce: ["ANNOUNCED ONCE, FOCUS COMES HOME",
            "Opening the sheet announces its title once; Tab cycles inside, Escape closes, and focus returns to the control that opened it \u2014 a subpage change re-announces the new title once, never on every render."],
          blank: ["A BLANK TITLE NEVER GOES SILENT",
            "If a title resolves blank, the sheet keeps a named fallback and its dialog semantics stay attached; an empty string never quietly drops the accessible name or leaves the pane unlabelled."],
          lookbook: ["PINNED AND OFFLINE LOOKBOOKS SAY SO",
            "A pinned lookbook entry keeps its seat and says pinned; offline entries render from the local copy with their offline state named, and a row with a zero UUID is rejected rather than shown as a real outfit."],
          defects: ["PANE TITLE \u00b7 DEFECTS NAMED",
            "A static subpage pane title, a blank title silently dropping semantics, repeated announcements, focus lost on close, and zero-UUID lookbook rows are defects."],
        };

  // D858 (mirror 700): commerce-hold / reconnect readout — same copy as vanilla.
  const commerceHoldMode = (state.commerceHold || {}).mode || "ledger";
        const COMMERCEHOLD_COPY = {
          ledger: ["THE LEDGER SHOWS BEFORE YOU COMMIT",
            "A commerce confirmation names the item in your language and itemizes Amount, Current balance, and Projected balance before Confirm \u2014 friction matched to an irreversible spend, never a bare yes/no."],
          submitting: ["WHILE IT SUBMITS, IT CANNOT BE DISMISSED",
            "Once Confirm is pressed the sheet locks: Escape, backdrop, close and Back do nothing until the result lands, so a stray tap can never leave a payment half-known."],
          reconnect: ["AUTO-RECONNECT KEEPS YOUR PLACE",
            "Transient state \u2014 drafts, scroll, open panels \u2014 survives an automatic reconnect to the same grid and account, restored as it was rather than reset to a cold start."],
          identity: ["A DIFFERENT IDENTITY STARTS CLEAN",
            "Preservation is bound to identity: a different account or grid, or an unknown one, never inherits the previous session's transient state."],
          defects: ["COMMERCE HOLD \u00b7 DEFECTS NAMED",
            "A dismissible mid-submit confirmation, an unlocalized commerce title, a missing ledger, and preserving state across an unknown identity are defects."],
        };

  // D860 (mirror 701): drag-payload / stylus readout — same copy as vanilla.
  const dragStylusMode = (state.dragStylus || {}).mode || "payload";
        const DRAGSTYLUS_COPY = {
          payload: ["THE PAYLOAD DESCRIBES, THE ROUTER DECIDES",
            "A drag carries a typed payload \u2014 kind, name, source \u2014 but never authority: on drop the router re-derives what is allowed from the live object and destination, in your language, so a stale or forged payload cannot grant itself a move."],
          hover: ["HOVER SHOWS THE LANDING BEFORE THE DROP",
            "While dragging, a preview overlay names the target under the pointer and marks it valid or refused with a reason; invalid targets never look droppable, and leaving the target clears the preview without changing anything."],
          stylus: ["THE STYLUS RETICLE SAYS WHERE IT IS",
            "Pen hover gets its own reticle, distinct from touch and mouse, with a spoken name for the surface beneath it; pressure and tilt never trigger a drop by themselves \u2014 only an explicit release commits."],
          keyboard: ["EVERY DRAG HAS A KEYBOARD PATH",
            "Grab, move, and drop work without a pointer: focus the item, press Enter to lift, arrows to choose a destination, Enter to drop, Escape to put it back \u2014 each step announced, never drag-only."],
          defects: ["DRAG & STYLUS \u00b7 DEFECTS NAMED",
            "Hardcoded router labels, a landmark that bypasses the trash check, a negative asset type or blank name accepted, and a reticle with no semantics are defects."],
        };

  // D862 (mirror 702): english-ratchet readout — same copy as vanilla.
  const englishRatchetMode = (state.englishRatchet || {}).mode || "zero";
        const ENGLISHRATCHET_COPY = {
          zero: ["ZERO MEANS ZERO, ON EVERY SURFACE",
            "The hardcoded-English count sits at zero across every user-facing surface \u2014 not a named subset \u2014 and the ratchet only holds there: new words join the catalog before they ship, never after."],
          scanner: ["A HELPER DEFAULT IS STILL ENGLISH",
            "An English string hiding in a helper default, a fallback title, or a branch chosen in code counts the same as one on screen; the scanner reads those places too, so nothing evades it by moving house."],
          allowlist: ["ALLOWLIST ENTRIES EARN THEIR PLACE",
            "Every allowlisted string carries a reason a reviewer can check \u2014 a proper name, a grid-supplied title shown as supplied \u2014 and the list is re-read when it grows, never waved through in bulk."],
          expansion: ["ROOM FOR LONGER WORDS",
            "Containers are not sized to English: labels wrap or grow for longer languages, pseudo-localized text proves the room before translations exist, and truncation is a last resort with the full words still reachable."],
          defects: ["ENGLISH RATCHET \u00b7 DEFECTS NAMED",
            "English helper defaults evading the scanner, a ratchet that covers only named surfaces, supplied titles passed off as translated, and an allowlist grown without review are defects."],
        };

  // D864 (mirror 703): thread-switcher readout — same copy as vanilla.
  const threadSwitcherMode = (state.threadSwitcher || {}).mode || "bounded";
        const THREADSWITCHER_COPY = {
          bounded: ["SIX THREADS, NEVER A WALL",
            "The IM switcher strip shows at most six threads inline \u2014 enough to hop between live conversations without the strip eating the thread it serves; the rest wait behind overflow, not off-screen."],
          selected: ["THE OPEN THREAD SAYS SO",
            "Selected is derived from the thread actually open, shown and announced inline \u2014 never hardcoded false \u2014 and a theme may restyle the strip but never remove the navigation."],
          overflow: ["OVERFLOW SPEAKS YOUR LANGUAGE",
            "Past the cap, a localized overflow label counts what is hidden and opens the full list; names truncate only as a last resort, with the full name still reachable."],
          verbgate: ["A DROP EARNS ITS VERB",
            "A dragged payload names its kind only \u2014 the host re-checks target and permission before any verb is offered, and a refused drop says why instead of silently doing nothing."],
          defects: ["THREAD SWITCHER \u00b7 DEFECTS NAMED",
            "A strip hidden while a thread is open, selected hardcoded false, a theme removing navigation, and silent no-op drag defaults are defects."],
        };

  // D866 (mirror 704): state-semantics readout — same copy as vanilla.
  const stateSemanticsMode = (state.stateSemantics || {}).mode || "semantics";
        const STATESEMANTICS_COPY = {
          semantics: ["STATE YOU CAN HEAR, NOT JUST SEE",
            "Every toggle and selection carries its visible state in semantics \u2014 switch checked, tab selected, chip pressed \u2014 derived from the same value that paints it, so colour is never the only witness."],
          announcer: ["EACH CONVERSATION ANNOUNCES FOR ITSELF",
            "The announcer belongs to one conversation: created with it, retired with it, polite and atomic \u2014 never a global group voice leaking one thread's news into another."],
          confirmshare: ["SHARING ASKS BEFORE IT SENDS",
            "Confirm-share names the item and the recipient before anything moves; the payload describes the share but never authorizes it, and cancelling leaves nothing sent."],
          identity: ["OPTIONAL IDENTITY, NEVER SILENTLY DROPPED",
            "When an optional identity is absent, the surface says so and names the fallback in use \u2014 it never quietly sends as someone, or no one, without telling you."],
          defects: ["SEMANTICS \u00b7 DEFECTS NAMED",
            "Visual-only state, a global group announcer, payload-as-authority, and silent optional-identity loss are defects."],
        };

  // D868 (mirror 705): RLVa live-gate readout — same copy as vanilla.
  const rlvaGateMode = (state.rlvaGate || {}).mode || "projection";
        const RLVAGATE_COPY = {
          projection: ["RESTRICTIONS READ LIVE, NOT REMEMBERED",
            "The gate projects the restrictions in force right now into every drop host — chat and world alike. A cached or empty list is never read as permission."],
          confirm: ["CONFIRM RE-CHECKS, AND SAYS WHY",
            "Confirming re-checks the gate at that moment: if a restriction arrived while the dialog sat open, the action stops and the dialog names the restriction — never a silent block."],
          disabled: ["STORE OFF MEANS ALLOW-ALL, SAID ALOUD",
            "With the RLVa store disabled the gate allows everything and says so as a named state — distinct from an empty restriction list, and re-enabling re-projects at once."],
          hosts: ["EACH HOST ASKS FOR ITS OWN VERB",
            "Chat drop and world drop each ask the gate for their own verb and target; no verdict leaks across hosts, and whether the target can be modified is asked, never guessed."],
          defects: ["RLVA GATE · DEFECTS NAMED",
            "A silent confirm block, cached or empty restrictions read as allow, cross-gate leakage, and a guessed targetCanModify are defects."],
        };

  // D870 (mirror 706): thread-announcer readout — same copy as vanilla.
  const threadAnnouncerMode = (state.threadAnnouncer || {}).mode || "identity";
        const THREADANNOUNCER_COPY = {
          identity: ["AN ANNOUNCEMENT KNOWS ITS THREAD",
            "The open-thread announcer is bound to that conversation's identity: a message speaks for its own thread only, and with no identity bound it says nothing rather than borrowing a global voice."],
          polite: ["ROUTINE NEWS WAITS ITS TURN",
            "The live region exists before anything changes, speaks politely and briefly, and coalesces a burst into one short update — routine IM never interrupts, steals focus, or vanishes before it can be read."],
          blocked: ["A BLOCKED SHARE ANSWERS IN PLACE",
            "When a share confirm is stopped, the reason appears inline where the action was attempted and stays put — no silent return, no disappearing toast, and the dialog keeps the person's place."],
          hover: ["THE RETICLE IS SEEN, NOT ANNOUNCED",
            "Hover shows its reticle only past a small movement threshold, and the overlay stays out of semantics — a pointing aid is never read aloud as content, and assistive gating decides who hears about it."],
          defects: ["ANNOUNCER · DEFECTS NAMED",
            "A nil-identity announcer, a silent confirm block, assertive routine messages, focus stolen by an update, and a hover reticle exposed to semantics are defects."],
        };

  // D872 (mirror 707): in-thread strip readout — same copy as vanilla.
  const inThreadStripMode = (state.inThreadStrip || {}).mode || "strip";
        const INTHREADSTRIP_COPY = {
          strip: ["THE STRIP STAYS IN THE THREAD",
            "Inside an open conversation the switcher chips stay visible — a chips look never hides in-thread navigation. Conferences come first, then one-to-one threads, and the selected chip is always the open thread, highlighted so current state reads at a glance."],
          lone: ["ONE THREAD NEEDS NO STRIP",
            "With a single conversation open the strip hides entirely rather than showing a lone chip. A blank title still gets a readable fallback label, and a thread's kind comes from its typed identity — never guessed from a bare UUID."],
          escape: ["ESCAPE ANSWERS, NEVER VANISHES",
            "In commerce confirms Escape is answered in the open: if dismissal is blocked, the reason shows before anything closes. The biometric window cannot be dismissed while its auth callback is transmitting, and the Escape control is a real focusable button — never a hidden 0×0 target."],
          pencil: ["DOUBLE-TAP DOES WHAT WAS CHOSEN",
            "Pencil double-tap follows the person's stored preference — switch tool, switch to eraser, or do nothing — and the setting names the current choice plainly, so the gesture never surprises."],
          defects: ["IN-THREAD STRIP · DEFECTS NAMED",
            "Chips styling that hides in-thread navigation, a lone chip shown for one thread, a blank-title label, kind aliased from a bare UUID, Escape swallowed before blocked feedback, a biometric window dismissible mid-transmission, and a hidden 0×0 Escape button are defects."],
        };

  // D874 (mirror 708): conference gate readout — same copy as vanilla.
  const conferenceGateMode = (state.conferenceGate || {}).mode || "announcer";
        const CONFERENCEGATE_COPY = {
          announcer: ["THE CONFERENCE SPEAKS FOR ITSELF",
            "Conference updates announce under the conference's own name, politely and briefly — joins, leaves and topic changes coalesce instead of interrupting, and a conference with no identity stays silent rather than borrowing a global voice."],
          dismissal: ["THE GATE HOLDS WHILE IT CHECKS",
            "While biometric authentication is running, the prompt cannot be dismissed — canDismiss is simply not-authenticating, so a stray tap or Escape never cancels a check mid-flight and leaves the person guessing whether it counted."],
          generation: ["STALE ANSWERS NEVER LAND",
            "Each authentication attempt carries a generation; a late callback from a superseded attempt is dropped, never applied to the current prompt. Only the newest attempt can open or close the gate."],
          escape: ["ESCAPE IS ANSWERED, NOT SWALLOWED",
            "Escape routes to the gate first: while authenticating it answers with the blocked reason in place, and once idle it dismisses cleanly. The person always hears why, in the moment they asked."],
          defects: ["CONFERENCE GATE · DEFECTS NAMED",
            "A conference announced under a borrowed identity, assertive routine updates, a biometric prompt dismissible mid-check, a stale callback applied to a newer attempt, and Escape swallowed without its blocked reason are defects."],
        };

  // D876 (mirror 709): hover & health readout — same copy as vanilla.
  const hoverHealthMode = (state.hoverHealth || {}).mode || "hover";
        const HOVERHEALTH_COPY = {
          hover: ["HOVER NAME, HEARD ONCE",
            "The hover chip shows the object's name where the eye lands, and its semantics are set as one clear label — a screen reader hears that name once, in place, instead of fragments stitched from decorative pieces. The reticle itself stays seen, never announced."],
          health: ["REGION HEALTH, IN WORDS",
            "The region-health badge says its state in text beside its colour, so a glance and a screen reader get the same answer. Colour supports the words; it never carries the meaning alone."],
          toggle: ["GATE HOST, OFF UNTIL CHOSEN",
            "The biometric dismissal gate ships hosted but off by default, with its settings toggle named for what it holds — the prompt while a check runs. Turning it on is a choice the person makes, not a surprise."],
          order: ["READING ORDER MATCHES THE EYE",
            "Hover name, health badge and gate toggle sit in the order they are read: what you point at, how the region is doing, then the control that changes it. DOM order and visual order agree."],
          defects: ["HOVER & HEALTH · DEFECTS NAMED",
            "A hover name announced twice or in fragments, a decorative reticle read aloud, health carried by colour alone, a gate host on without its toggle, and reading order that jumps against the eye are defects."],
        };

  // D878 (mirror 710): kicked banner readout — same copy as vanilla.
  const kickedBannerMode = (state.kickedBanner || {}).mode || "kicked";
        const KICKEDBANNER_COPY = {
          kicked: ["KICKED, SAID PLAINLY",
            "When the grid kicks the session, the banner names what happened in plain words at the top of the disconnected state — not a generic connection error, and not buried in chat history."],
          acknowledge: ["ONE BUTTON: ACKNOWLEDGE",
            "The banner offers exactly one action, Acknowledge, and focus lands on it when the banner appears. Escape means the same explicit acknowledgement, never a silent dismissal, and focus returns to the login or grid picker afterwards."],
          withheld: ["NO FALSE EXITS",
            "There is no Reconnect, no dismiss cross and no View Chat on a kicked banner: reconnecting into a kick, hiding it unread, or wandering back into a dead session are exits the design does not pretend exist."],
          clamp: ["THRESHOLD CLAMPED BOTH WAYS",
            "The biometric save threshold is clamped when it is read and when it is written, so an out-of-range value is never stored, shown or acted on — the number on screen is always a number the gate can honour."],
          defects: ["KICKED BANNER · DEFECTS NAMED",
            "A Reconnect or dismiss or View Chat action on a kicked banner, focus left behind the banner, Escape hiding it without acknowledgement, and a biometric threshold stored or shown outside its clamped range are defects."],
        };

  // D880 (mirror 711): destination health readout — same copy as vanilla.
  const destinationHealthMode = (state.destinationHealth || {}).mode || "badge";
        const DESTINATIONHEALTH_COPY = {
          badge: ["BADGE ONLY WHEN KNOWN",
            "A destination row shows its health badge only when the held map data actually knows: Online or Offline as a dot beside the word, never colour alone. Unknown renders nothing at all, and Full is never claimed from map data that never held capacity."],
          freshness: ["STALE MEANS UNKNOWN",
            "Freshness is part of the verdict: no fetch timestamp, or data older than 120 seconds, reads Unknown and the badge disappears rather than guessing. Exactly 120 seconds is still fresh, and checking never fires a new network probe."],
          spoken: ["HEARD EXACTLY ONCE",
            "The badge speaks as one merged label, once. The dot is decorative and the word carries the meaning, so a screen reader hears Online or Offline a single time — never the row label and then the child text again."],
          catalog: ["CATALOG IN ORDER, EVERY LOCALE",
            "A new string key lands in alphabetical catalog order in every locale in the same commit, with its content unchanged by the move. Sort order is checked before release, so a misplaced key fails early instead of shipping quietly."],
          defects: ["DESTINATION HEALTH · DEFECTS NAMED",
            "An Online badge fabricated from water, a blank name or stale data, a Full claim without capacity, colour carrying the state alone, the label announced twice, and a string key out of catalog order in any locale are defects."],
        };

  // D882 (mirror 712): layout parity readout — same copy as vanilla.
  const layoutHealthMode = (state.layoutHealth || {}).mode || "spacing";
        const LAYOUTHEALTH_COPY = {
          spacing: ["SAME PACK, SAME SPACING",
            "A layout pack measures the same on every shell: the pad and gap tokens a pack name carries here are the ones the app renders, so choosing a pack never quietly re-spaces the screen on one platform."],
          aliases: ["OLD NAMES LAND ON THE CANONICAL PACK",
            "A retired pack name resolves to its canonical successor instead of forking a second geometry. Saved choices keep working, and the picker shows the canonical name the alias landed on."],
          tristate: ["HEALTH VERDICT, KEYED AND RESET",
            "The destination verdict is tri-state and keyed by handle plus grid, never by name alone. Freshness resets when data is re-fetched or the grid changes, and the boundary counts are proven, not approximated."],
          biometric: ["BIOMETRIC IS A STORED CHOICE",
            "Biometric unlock follows the saved preference: it never enables itself, declining it leaves the other unlock path standing, and turning it off takes effect without a restart."],
          defects: ["LAYOUT PARITY · DEFECTS NAMED",
            "A pack spacing differently per shell, an alias forking its own geometry, a verdict keyed by name alone or surviving a grid change, and biometric enabling itself against the saved preference are defects."],
        };

  // D884 (mirror 713): badge voice readout — same copy as vanilla.
  const badgeVoiceMode = (state.badgeVoice || {}).mode || "onenode";
        const BADGEVOICE_COPY = {
          onenode: ["ONE NODE, ONE WORD",
            "The badge merges dot and word into a single accessibility node: the localized Online or Offline is spoken exactly once, and the pieces inside are not separate stops a screen reader can land on."],
          folded: ["FOLDED INTO THE ROW",
            "Where the badge lives inside a history row, its verdict folds into that row's spoken label exactly once — not a second stop, and never dropped from the label altogether."],
          unknown: ["UNKNOWN STAYS SILENT",
            "An unknown verdict renders no badge and no accessibility node at all: no placeholder word, no empty stop, nothing announced for a state nobody has proven."],
          order: ["HEARD WHERE IT SITS",
            "Reading order matches the eye: the verdict is heard at the place the badge is seen, the coloured dot is decorative only, and no live-region echo repeats it afterwards."],
          defects: ["BADGE VOICE · DEFECTS NAMED",
            "The word announced twice, the dot as its own stop, a proven verdict missing from its row's label, an unknown state announcing a placeholder, and an echo after the row are defects."],
        };

  // D886 (mirror 714): onboarding gate readout — same copy as vanilla.
  const onboardingGateMode = (state.onboardingGate || {}).mode || "gate";
        const ONBOARDINGGATE_COPY = {
          gate: ["GATE, NOT A TOUR",
            "First run is a gate, not a feature tour: the few things needed before the world can open, shown with progress, and every optional step skippable — nothing locks a new resident out of reaching the grid."],
          orient: ["ORIENT, THEN VALUE",
            "Orient, do not educate: name where they are and the one next action that gets them into the world, then teach each feature in context at the moment it first matters."],
          defer: ["DEFER THE REST",
            "Collect only what the first session needs and defer profile, preferences and polish until after first value; sensible defaults carry the rest so setup never front-loads friction."],
          returning: ["RETURNING, RE-ORIENTED",
            "Onboarding is not one-time: a resident returning after a gap, or one who skipped it, gets brief re-orientation in place — never the full first-run gate replayed at them."],
          defects: ["ONBOARDING GATE · DEFECTS NAMED",
            "A tour before any context, data collected before value, an unskippable optional step, a gate that replays for returning residents, and an empty first screen with no first action are defects."],
        };

  // D888 (mirror 715): active grid readout — same copy as vanilla.
  const activeGridMode = (state.activeGrid || {}).mode || "selected";
        const ACTIVEGRID_COPY = {
          selected: ["SELECTED IS NOT EFFECTIVE",
            "Picking a grid in a list only selects it. The effective grid — the one whose cache, login and world are live — changes through one coordinator, and the UI names both until they match."],
          deferred: ["SWITCH WAITS FOR DISCONNECT",
            "While connected, a grid switch is deferred, not forced: the request is held, shown as pending, and applied on disconnect — the live session and its cache are never swapped underneath the resident."],
          awaited: ["CACHE SWITCH IS AWAITED",
            "Each grid keeps its own cache namespace, keyed by grid identity. Switching awaits the old namespace closing and the new one opening; entering the world cannot bypass that order."],
          fog: ["FOG ON BY DEFAULT, OPT-OUT STICKS",
            "Distance fog ships on by default so horizons read as distance, not pop-in. Turning it off is a stored opt-out that survives relaunch, and the summary states the live setting, never a hardcoded one."],
          defects: ["ACTIVE GRID · DEFECTS NAMED",
            "A fire-and-forget cache switch, entering the world around the coordinator, a fog summary that disagrees with the setting, fog applied twice, and a selected grid shown as effective are defects."],
        };

  // D890 (mirror 716): sealed reasons readout — same copy as vanilla.
  const sealedReasonsMode = (state.sealedReasons || {}).mode || "sealed";
        const SEALEDREASONS_COPY = {
          sealed: ["REASON IS SEALED, WORDS ARE LOCAL",
            "A failure carries a sealed reason code from the core; the shell renders it in the resident's language with the next action. Raw English detail from below is diagnostic context, never the primary message."],
          grading: ["GRADING REBUILDS ONLY WHEN DIRTY",
            "Post-process colour grading keys on its real inputs: an unchanged key reuses the built chain, a changed value marks it dirty and rebuilds once. Negative zero and NaN are normalised before keying, so equal looks never rebuild forever."],
          ultra: ["ULTRA WAITS ITS TURN",
            "The heaviest grading tier is deferred until the scene can carry it, and the setting says so plainly while it waits — chosen, pending, then live, never silently dropped or silently applied."],
          biometric: ["BIOMETRIC SAYS WHAT HAPPENED",
            "Unlock feedback names the outcome in place — recognised, not recognised, unavailable, cancelled — with the fallback offered at once. A silent failure that just returns to the password field is not feedback."],
          defects: ["SEALED REASONS · DEFECTS NAMED",
            "Raw-English detail shown as the primary message, an empty legacy value misclassified as a real choice, -0.0 or NaN used as a grading key, a deferred tier with no pending state, and a biometric failure with no spoken outcome are defects."],
        };

  // D892 (mirror 717): names/sound/destinations readout — same copy as vanilla.
  const nameSoundDestMode = (state.nameSoundDest || {}).mode || "isolate";
        const NAMESOUNDDEST_COPY = {
          isolate: ["NAMES KEEP THEIR DIRECTION",
            "A resident, parcel or object name in another script is isolated where it is shown, so the punctuation and numbers around it stay put. Isolation is presentation only — the stored name, its search key and its spoken form are never rewritten with control marks."],
          sound: ["SOUND EXPLORER OPENS IN LAYERS",
            "What is playing now comes first; sources, ranges and per-sound controls sit behind one explicit disclosure. Its expanded or collapsed state is spoken, remembered, and never reset by a locale change."],
          destinations: ["FAVOURITES, RECENTS, STARTERS STAY SEPARATE",
            "Login destinations keep three honest lists: places you pinned, places you actually went, and starter suggestions. A recent never becomes a favourite by itself, and clearing recents leaves your pins untouched."],
          privacy: ["DESTINATION HISTORY IS YOURS TO CLEAR",
            "Recents are private history: not shared, not synced as favourites, and not used to rank starters without saying so. One clear removes them everywhere they are shown."],
          defects: ["NAMES, SOUND, DESTINATIONS · DEFECTS NAMED",
            "Re-wrapping an already-isolated name, merged accessibility descendants swallowing a nested action, state text that changes with locale, recents silently promoted, and history with no clear are defects."],
        };

  // D894 (mirror 718): spoken-values readout — same copy as vanilla.
  const spokenValuesMode = (state.spokenValues || {}).mode || "finite";
                const SPOKENVALUES_COPY = {
          finite: ["VALUES ARE SPOKEN AS MEASURED",
            "A distance, balance or percentage is announced from the real value, formatted in your locale, in the same order it is shown. What you hear is what the screen says — never a rounded stand-in for a different number."],
          nonfinite: ["NO VALUE IS SPOKEN AS A NUMBER",
            "A reading that is not a number, or has run to infinity, never reaches the announcement as a spoken NaN and never crashes the formatter. It is named unknown where it sits, and the rest of the readout carries on."],
          saturate: ["TOO LARGE SATURATES, NEVER WRAPS",
            "A value too large for its spoken form stops at the limit instead of wrapping round to a small or negative number. Even the smallest possible balance formats cleanly, sign intact."],
          decimals: ["DECIMAL PLACES STAY IN RANGE",
            "Requested decimal places are held between none and nine, so spoken precision always matches shown precision. The announcement never invents digits the display does not carry."],
          defects: ["SPOKEN VALUES · DEFECTS NAMED",
            "A formatter that throws on NaN, speaks infinity as a number, wraps a huge value to a small one, flips a balance sign at the limit, or announces more precision than is shown are defects."],
        };

  // D896 (mirror 719): body-close-guard readout — same copy as vanilla.
  const bodyCloseGuardMode = (state.bodyCloseGuard || {}).mode || "bounded";
                const BODYCLOSEGUARD_COPY = {
          bounded: ["BODY-SHAPE LOADS ARE BOUNDED",
            "A body-shape file is read only up to a declared bound, with checked arithmetic on every count and offset. Past the bound the load stops and says so — it never wraps round and reads the wrong bytes as shape."],
          sync: ["SYNC STATE IS SHOWN, NOT GUESSED",
            "While shape work is syncing, a bounded indicator names that state in place. It appears with the work, clears when the work settles, and never spins on after the result is already known."],
          close: ["CLOSING OVER LIVE WORK ASKS FIRST",
            "Closing while shape work is live asks before anything is discarded, and Escape takes the same guarded path as the close button. Focus stays in the question and returns to where you were if you stay."],
          reminder: ["REMINDER TIMES SATURATE, PLACES STAY PUT",
            "A reminder time too large for its form stops at the limit instead of wrapping to the past, and its coordinates are carried as given — never silently moved by overflow."],
          defects: ["BODY CLOSE GUARD · DEFECTS NAMED",
            "An unbounded loader, unchecked count arithmetic, a sync indicator that outlives its work, a close or Escape that discards live shape work unasked, and a reminder wrapping into the past are defects."],
        };

  // D898 (mirror 720): locale-order readout — same copy as vanilla.
  const localeOrderMode = (state.localeOrder || {}).mode || "collation";
                const LOCALEORDER_COPY = {
          collation: ["SORTING FOLLOWS YOUR LOCALE",
            "Names and places sort by the collation of the chosen locale, not raw code points — accented letters land where that language expects them, and the order stays stable when names tie."],
          format: ["NUMBERS AND DATES SPEAK LOCALE",
            "Decimal places, grouping, dates and currency follow the locale formatters with bounded precision — never a hardcoded pattern, and never precision the value does not carry."],
          polarity: ["THEME POLARITY IS AUDITED, PAIR BY PAIR",
            "Light and dark polarity is checked across the full contrast-pair set, not a sample: every text, badge and chrome pair clears its floor in the polarity it actually renders in."],
          guide: ["DESTINATION GUIDE FEED STAYS HONEST",
            "Guide entries arrive as a feed with their source named; a stale or empty feed says so in place instead of presenting old destinations as current."],
          defects: ["LOCALE ORDER · DEFECTS NAMED",
            "Code-point sorting, a guardrail pattern that can be bypassed, unbounded decimal formatting, a polarity pair audited only in the other mode, and a guide feed hiding its staleness are defects."],
        };

  // D900 (mirror 722): cartographic-map readout — same copy as vanilla.
  const cartoMapMode = (state.cartoMap || {}).mode || "water";
                const CARTOMAP_COPY = {
          water: ["WATER IS A BLEND, NOT A NEW COLOUR",
            "Map water is derived from the palette itself — sky2 blended toward info at 0.35 — so every colour pack carries its own water and no shell invents a separate blue."],
          chrome: ["MAP CHROME INHERITS THE PALETTE",
            "Labels, badges and overlay chrome take their accent and scrim from the same shared cartographic tokens on every shell; a palette change re-tints the map with the rest of the interface."],
          composite: ["CONTRAST IS PROVEN ON THE COMPOSITE",
            "A scrim at partial alpha over map tiles is not the opaque colour it was audited as: contrast is proven against the worst-case composite, or the minimum alpha is pinned so the proof holds."],
          badge: ["BADGES CLEAR THE SAME FLOOR",
            "Map badges and chrome text clear the same AA floor as body text, measured on the surface they actually sit on — tile, scrim and label together, never the token alone."],
          defects: ["CARTOGRAPHIC MAP · DEFECTS NAMED",
            "A per-shell water colour, chrome hardcoded outside the palette, AA claimed against an opaque scrim while labels render translucent over tiles, and a badge exempted from the floor are defects."],
        };

  // D902 (mirror 723): hud-stack readout — same copy as vanilla.
  const hudStackMode = (state.hudStack || {}).mode || "stack";
                const HUDSTACK_COPY = {
          stack: ["HUD CONTRAST IS PROVEN ON THE STACK",
            "A HUD label sits over panel, scrim and the 3D scene at once, so its contrast is proven against that composited stack — never against the panel token alone."],
          alpha: ["ALPHA IS PINNED, CLAMP IS MEASURED",
            "Where a translucent HUD surface cannot clear the floor at every scene brightness, its minimum alpha is pinned and the clamp is measured on the rendered composite, not assumed."],
          gates: ["HIDDEN AND TOUCH-LOCKED ARE DIFFERENT GATES",
            "RLVa canShowHud and canTouchHud decide separately: a hidden HUD paints nothing, a touch-locked HUD still paints but takes no input — one gate never implies the other."],
          radar: ["RADAR VALUES SATURATE, NEVER WRAP",
            "Distance and heading conversions saturate at their bounds; a non-finite reading reads unknown — never North, never zero, never a crash."],
          defects: ["HUD STACK · DEFECTS NAMED",
            "Contrast proven on an opaque token while rendering translucent, an unpinned alpha, hidden conflated with touch-locked, and a NaN heading shown as North are defects."],
        };

  // D904 (mirror 724): notecard-draft readout — same copy as vanilla.
  const notecardDraftMode = (state.notecardDraft || {}).mode || "draft";
                const NOTECARDDRAFT_COPY = {
          draft: ["THE DRAFT OUTLIVES THE PROCESS",
            "A notecard draft survives rotation and process death, keyed to its folder or item; on restore the item is re-resolved by id, and a deleted item restores to nothing cleanly — never a half-draft."],
          bytes: ["65,536 BYTES, COUNTED IN UTF-8",
            "The body limit is bytes, not characters, enforced in the parser, the session and the editor counter alike; over the limit the counter names the overage politely and Save stays gated."],
          connection: ["SAVE WAITS FOR A LIVE CONNECTION",
            "While disconnected the editor shows its reconnecting banner and Save is disabled; at click time the live connection is re-checked and a localized notice explains a refusal — state at the tap, not at render."],
          dirty: ["UNSAVED IS SAID IN YOUR LANGUAGE",
            "Loading, saving, unsaved and save-failed read in the chosen locale across all eleven; dirty is judged against the localized default title, and discarding asks first."],
          defects: ["NOTECARD DRAFT · DEFECTS NAMED",
            "A silently truncated restore, an unbounded draft payload, save guards that default to passing, two connection truths, and a byte count that disagrees with the wire body are defects."],
        };

  // D906 (mirror 725): dm-cap-scrim readout — same copy as vanilla.
  const dmCapScrimMode = (state.dmCapScrim || {}).mode || "tiers";
                const DMCAPSCRIM_COPY = {
          tiers: ["TIER SETS THE DM HISTORY CAP",
            "Server-DM history is capped by device tier — peers, messages per peer and total messages — enforced on every page apply and on tier downgrade, with the evicted peer's cursor and marks removed so it can reload cleanly."],
          paging: ["CURSOR FOLLOWS WHAT IS KEPT",
            "Paging older history never advances the cursor past messages the cap then drops; the cursor reflects the retained range, and a mild memory trim never removes more than a moderate one."],
          scrim: ["MAP LABELS PROVEN ON THE TILE",
            "Map label contrast is proven on the scrim composited over black and white tiles at the pinned 0.78 alpha — never on the opaque token alone; white at 0.42 measured 3.04:1 and fails."],
          stand: ["STAND AND TELEPORT SAY WHO DECIDED",
            "An RLVa forced stand or blocked teleport names the restriction that decided it; lifting the restriction restores the verb, and no silent no-op stands in for an answer."],
          defects: ["DM CAPS AND SCRIM · DEFECTS NAMED",
            "An older page dropped while its cursor advances, a mild trim harsher than a moderate one, unbounded companion sets, an opaque-only scrim AA claim, and a silent stand/teleport refusal are defects."],
        };

  // D908 (mirror 726): unlock-gate readout — same copy as vanilla.
  const unlockGateMode = (state.unlockGate || {}).mode || "closed";
                const UNLOCKGATE_COPY = {
          closed: ["BIOMETRIC UNLOCK FAILS CLOSED",
            "Unavailable, cancelled or errored biometrics never fill the saved password; the notice names what happened and manual entry stays open — cancel stays quiet, failure speaks."],
          generation: ["STALE CALLBACKS CANNOT UNLOCK",
            "A generation guard ties each result to its attempt: a superseded or late callback cannot fill, unlock or announce, and credential state is re-checked on launch, not assumed."],
          announce: ["ONE OUTCOME, ONE ANNOUNCEMENT",
            "TalkBack hears each unlock outcome exactly once, the spoken state matches the visible state, and an unknown RLVa distance reads as unknown — never as 0 m."],
          ratchet: ["THE SIZE RATCHET ONLY TIGHTENS",
            "The 600-line composable ceiling and its baselines only ever lower; decomposition preserves behaviour, and new code lands under the ceiling instead of raising it to pass."],
          defects: ["UNLOCK GATE · DEFECTS NAMED",
            "Fail-open password fill, a stale async callback acting, a double announcement, unknown distance shown as zero, and a ratchet baseline raised to go green are defects."],
        };

  // D910 (mirror 728): announce-once readout — same copy as vanilla.
  const announceOnceMode = (state.announceOnce || {}).mode || "restored";
                const ANNOUNCEONCE_COPY = {
          restored: ["RESTORED FEEDBACK STAYS QUIET",
            "Unlock feedback restored after relaunch renders where it was left, without speaking again — a restore is not a new event, so the live region stays silent."],
          repeat: ["AN IDENTICAL REPEAT SPEAKS AGAIN",
            "When the same outcome genuinely happens again it re-announces, even though the words match — each attempt is a new event, so identical text never swallows a fresh result."],
          unknown: ["UNKNOWN MESSAGE SHOWS NOTHING",
            "A feedback id this build does not recognise renders no banner and speaks nothing — never a guessed string, never a raw key, never the previous message left standing."],
          restart: ["REGION RESTART NAMES ITS ORIGIN",
            "A restart countdown names the region it came from and evacuates to a landmark; cancelling matches that region, and an unknown duration invents no countdown."],
          defects: ["ANNOUNCE-ONCE · DEFECTS NAMED",
            "Re-announcing on restore, swallowing an identical repeat, guessing at an unknown message id, and a countdown with no named region are defects."],
        };

  // D912 (mirror 729): restart-evacuation readout — same copy as vanilla.
  const restartEvacMode = (state.restartEvac || {}).mode || "name";
                const RESTARTEVAC_COPY = {
          name: ["PARAMETER NAME WINS",
            "When a restart message carries both a region parameter and free text, the parameter names the region in the countdown — text never overrides the structured name."],
          cancel: ["CANCEL MATCHES ITS REGION",
            "A cancel clears only the restart for the same region, or an unnamed restart; a cancel for another region leaves this countdown standing."],
          thresholds: ["THRESHOLDS SPEAK, SECONDS DON'T",
            "Countdown announcements fire at meaningful thresholds, not every second — the remaining time stays readable without flooding the live region."],
          landmark: ["FAVORITES FIRST, NO DUPLICATES",
            "Evacuation landmarks list favorites first and de-duplicate repeats, so the nearest safe place is one clear choice, not the same entry twice."],
          defects: ["RESTART EVACUATION · DEFECTS NAMED",
            "Free text overriding the region parameter, a mismatched cancel clearing the countdown, per-second announcements, and duplicated landmarks are defects."],
        };

  // D914 (mirror 730): name-loc-gate readout — same copy as vanilla.
  const nameLocGateMode = (state.nameLocGate || {}).mode || "names";
                const NAMELOCGATE_COPY = {
          names: ["HIDDEN NAMES STAY HIDDEN",
            "With @shownames off, nearby chat carries no sender name — the message still reads, the identity does not leak through the one surface that forgot the gate."],
          location: ["HIDDEN LOCATION STAYS HIDDEN",
            "With @showloc off, no region or coordinate is shown or hinted — precise place is never traded for a coarse-looking label that still gives it away."],
          everywhere: ["ONE GATE, EVERY SURFACE",
            "The host consumes @shownames and @showloc once and every surface obeys — chat, radar, map and profile agree, so hidden in one place means hidden in all of them."],
          queue: ["OUTFIT LINKS PREFETCH IN ORDER",
            "Wearable links prefetch through a bounded queue in order; wearing is never blocked waiting on the queue, and one failed fetch does not stall the rest."],
          defects: ["RLVA GATE · DEFECTS NAMED",
            "A name leaking in nearby chat while hidden on radar, a location label that still reveals place, surfaces disagreeing on the gate, and a prefetch queue that blocks wearing or stalls on one failure are defects."],
        };

  // D916 (mirror 731): sender-mask readout — same copy as vanilla.
  const senderMaskMode = (state.senderMask || {}).mode || "mask";
                        const SENDERMASK_COPY = {
          mask: ["MASK THE SENDER, KEEP THE MESSAGE",
            "With @shownames off, nearby chat shows a localized fallback instead of the sender — the message still reads, and the stored transcript is never rewritten to hide a name."],
          exempt: ["SELF AND OBJECTS STAY NAMED",
            "Your own messages and object senders are exempt from the mask — only other people's names hide, so you can still tell your words and scripted objects from the crowd."],
          queue: ["BUSY FETCHES QUEUE IN ORDER",
            "A wearable fetch asked for while busy and still unloaded queues and coalesces with its duplicates, then drains first-in first-out; asking again for one already resolved fails fast instead of queueing a second copy."],
          merge: ["SERVER DMS MERGE ONCE",
            "Server direct messages merge incrementally into the thread — new lines append, lines already present do not duplicate, and a disconnect mid-merge leaves the thread guarded rather than half-merged."],
          defects: ["SENDER MASK · DEFECTS NAMED",
            "Masking your own or an object's name, rewriting the transcript to hide a sender, queueing a resolved fetch, draining out of order, and duplicating or half-merging server DMs on disconnect are defects."],
        };

  // D918 (mirror 732): store-bounds readout — same copy as vanilla.
  const storeBoundsMode = (state.storeBounds || {}).mode || "bounds";
                        const STOREBOUNDS_COPY = {
          bounds: ["EVERY STORE HAS A NAMED CEILING",
            "Each app-private store carries a stated bound, and the readout names the ceiling rather than a vague storage-full warning — growth stops at the cap instead of running unbounded until the device complains."],
          reclaim: ["CHAT LOG RECLAIMS WHOLE LINES",
            "At the chat log's global ceiling the oldest lines are reclaimed first, whole lines only — never a line cut mid-sentence, and never the newest conversation to make room for itself."],
          biometric: ["A FAILED UNLOCK SAYS SO",
            "When biometric unlock fails, the failure is announced plainly with the next step offered — it never passes silently, and it is never dressed up as a success the user did not get."],
          links: ["LINK COPY FROM ONE TABLE",
            "Link labels and their surrounding copy come from one localized table in every locale, placeholders intact — no screen hardcodes its own wording for the same link."],
          defects: ["BOUNDED STORES · DEFECTS NAMED",
            "An unbounded app-private store, a ceiling nobody can read, reclaiming a partial or the newest line, a silent biometric failure, and hardcoded link copy are defects."],
        };

  // D920 (mirror 733): diagnostic-gate readout — same copy as vanilla.
  const diagGateMode = (state.diagGate || {}).mode || "gate";
                        const DIAGGATE_COPY = {
          gate: ["HIDDEN LOCATION STAYS OUT OF DIAGNOSTICS",
            "With @showloc=n, diagnostics and help telemetry leave the location blank rather than filling it in — a locked real name shows an explicit localized hidden marker, and coordinates are never included at all."],
          regate: ["THE GATE IS CHECKED AT CLICK TIME",
            "The location gate is re-checked when the action is taken, not when the screen was drawn, so a lock applied in between still holds — the user-sent bug report is the one named exemption, and no other surface inherits it."],
          isolation: ["ONE BAD EMISSION DOES NOT KILL THE COLLECTOR",
            "A telemetry emission that fails is isolated to itself — the collector keeps running, later emissions still go out, and the failure never takes the screen or the session down with it."],
          live: ["ACTIONS READ LIVE STATE, TIERS STAY CHEAP",
            "An action reads the current state when it runs instead of a captured copy, counts take their plural form from the live number, one toggle owns each setting, the lowest CONSERVE tier forces the cheap path, and the Lookbook store stays bounded."],
          defects: ["DIAGNOSTIC GATE · DEFECTS NAMED",
            "Filling a blank location in, leaking coordinates, gating only at draw time, letting the bug-report exemption spread, a collector dying on one bad emission, acting on stale captured state, and an unbounded Lookbook are defects."],
        };

  // D922 (mirror 734): biometric/plural/sheet readout — same copy as vanilla.
  const bioPluralMode = (state.bioPlural || {}).mode || "biometric";
                        const BIOPLURAL_COPY = {
          biometric: ["BIOMETRIC FAILURE NAMES ITS REASON",
            "Lockout, mismatch, timeout, hardware and generic failures each get their own localized message in all eleven locales — the vendor's raw text never reaches the screen, and choosing the fallback counts as cancelling, not as an error."],
          plurals: ["A COUNT IN THE TEXT MEANS A PLURAL FORM",
            "Twenty more count-bearing strings now carry per-locale plural forms in every catalog, with the governing count passed as both selector and format argument — a large count clamps its selector instead of wrapping to the wrong form."],
          sheet: ["THE SHEET SIZES TO ITS WINDOW, NOT THE DEVICE",
            "A bottom sheet takes its width from the actual window container, so multi-window, foldable and freeform layouts size correctly — a momentary zero width is clamped and tolerated, never a collapsed sheet."],
          dead: ["DEAD STRINGS LEAVE EVERY LOCALE AT ONCE",
            "Nineteen unused commerce strings were deleted from all eleven catalogs together and the passthrough allowlist only shrinks — dynamic lookups are grepped first, and machine-translated wording still owes native review."],
          defects: ["BIOMETRIC, PLURAL, SHEET · DEFECTS NAMED",
            "Vendor text on screen, a fallback treated as failure, an invented terminal mismatch where the prompt stays open, a hardcoded singular, a wrapping selector, a sheet collapsed at zero width, and dead strings kept in one locale are defects."],
        };

  // D924 (mirror 735): handoff/sound-cache/recv-banner readout — same copy as vanilla.
  const handoffBannerMode = (state.handoffBanner || {}).mode || "crossback";
                        const HANDOFFBANNER_COPY = {
          crossback: ["CROSSING BACK IS NOT A DUPLICATE",
            "While a region handoff away is still in flight, crossing back to the recorded region starts a new handoff and cancels the superseded one — an already-there record must not swallow a genuine reversal, because the acked crossing packet is never redelivered to retry it."],
          soundcache: ["UI-SOUND CACHE PUBLISHES AS ONE UNIT",
            "Effect sounds are synthesized outside the lock, then prune, temporary write and rename publish under one lock so a concurrent prune cannot delete a half-written or just-renamed entry — and a duplicate pool instance is never released when it is the one just chosen."],
          recvbanners: ["BLOCKED RECEIVE IS EXPLAINED, NOT SILENT",
            "When @recvim=n blocks incoming one-to-one messages, a localized lock banner sits atop the conversation list and a per-partner banner above the composer in thread and detached sheet — display only, at least 48px tall where tappable, group and conference untouched."],
          exception: ["THE EXCEPTION PARTNER SEES NO BANNER",
            "A per-sender exception receives normally and shows no per-partner banner, while the global lock banner stays — silence with explanation presupposes the suppression itself, wired at first sight of a one-to-one message."],
          defects: ["HANDOFF, SOUND CACHE, RECEIVE BANNER · DEFECTS NAMED",
            "Suppressing a cross-back as already active, stranding the viewer in a region it was told to leave, pruning outside the publish lock, releasing the chosen pool instance, a banner without suppression behind it, a banner on an exception partner, and colour alone carrying the blocked state are defects."],
        };

  // D926 (mirror 736): tier/link/bounded-store readout — same copy as vanilla.
  const tierLinkMode = (state.tierLink || {}).mode || "tierorder";
                        const TIERLINK_COPY = {
          tierorder: ["TIER VALUES LAND BEFORE SIDE EFFECTS",
            "When the device tier is reclassified, every pure in-memory unset-key propagation lands first, in one block — predictive preload, cache-limit and other async or IO side effects run after, so a failure there cannot leave a value stale at the old tier."],
          userset: ["A VALUE THE USER SET IS NEVER RE-TIERED",
            "Tier defaults fill only keys that were never persisted: an unset aurora or god-rays key follows the tier, a value the user chose stays theirs across reclassification, thermal pressure and relaunch."],
          deeplink: ["LINK VERIFICATION IS PER-SHELL, NOT COPIED",
            "Claiming secondlife.com links means proving it in the shell's own mechanism — Android asset statements including the well-known assetlinks file, iOS associated domains, desktop protocol-handler registration — with a web fallback when verification or the app is absent, never a copied manifest entry."],
          bounded: ["TIER CAPS REACH EVERY BOUNDED STORE",
            "Caps propagate at launch, before session work, to the bounded stores they govern — bug-report bytes reclaim past their ceiling rather than growing without bound — and a shell may classify in memory only, with thermal or Low Power never lowering caps it did not set."],
          defects: ["TIER, LINK, BOUNDED STORES · DEFECTS NAMED",
            "Async side effects ahead of tier propagation, a tier overwriting a user-set value, a copied link-verification entry on a shell that cannot honour it, claiming a domain with no verification or fallback, and a bounded store the tier never reaches are defects."],
        };

  // D928 (mirror 737): storage-contributor readout — same copy as vanilla.
  const storageContributorMode = (state.storageContributor || {}).mode || "register";
                        const STORAGECONTRIBUTOR_COPY = {
          register: ["REGISTERED STORES ANSWER TO THE CAP",
            "Every store that holds bytes outside the managed buckets registers as a contributor with a name and a reclaim priority, so no cache, lookbook or log grows outside the storage cap simply because another subsystem owns it."],
          priorities: ["PRIORITY NAMES WHAT GOES FIRST",
            "Reclaim priority is explicit and ordered — compiled materials first, then the lookbook, then bug reports, then chat logs — so regenerable bytes are surrendered before anything the user wrote or captured."],
          reclaim: ["CONTRIBUTORS RECLAIM BEFORE BUCKETS",
            "When space must come back, registered contributors reclaim in priority order ahead of the managed buckets, and each contributor reports what it actually freed rather than the cap assuming the request was honoured."],
          accounting: ["BYTES SIT BESIDE THE BUCKET TOTAL",
            "Contributor bytes are reported beside the managed-bucket total, never inside it: the storage readout shows both figures plainly, so the same bytes are never counted twice and the total the user sees is the total on disk."],
          defects: ["STORAGE CONTRIBUTORS · DEFECTS NAMED",
            "An unregistered store escaping the cap, reclaim that reaches user history before regenerable material, contributor bytes folded into the bucket total, and a freed figure nobody measured are defects."],
        };

  // D930 (mirror 738): filamat-store readout — same copy as vanilla.
  const filamatStoreMode = (state.filamatStore || {}).mode || "lazy";
                        const FILAMATSTORE_COPY = {
          lazy: ["NO WRITER, NO DIRECTORY, ZERO BYTES",
            "The compiled-material store is writer-agnostic: its app-private directory is created only on the first write, and until a writer lands it reports zero bytes — reads, enforcement, reclaim, prune and clear on an absent directory are quiet no-ops that never throw and never create it."],
          atomic: ["A STORE IS WHOLE OR ABSENT",
            "A material is stored atomically through a unique temporary file renamed into place, so a crash mid-store leaves only a leftover for prune — never a torn binary a later read could load — and the just-written file is protected from its own enforcement pass. Names are validated before any path is joined: one plain .filamat component, no separators or traversal."],
          lru: ["READS KEEP MATERIALS ALIVE",
            "Reading a material touches its modification time, so eviction is least-recently-used rather than oldest-born. The tier cap (6 or 16 MiB) enforces oldest-modified first; a zero cap disables enforcement instead of deleting everything, and raising the cap is a no-op pass that cannot trim twice."],
          prune: ["STALE MARKERS AND LEFTOVERS GO FIRST",
            "Pruning removes temporary leftovers and binaries lacking the current target-and-version marker, keeping current-marker materials. Reclaim takes leftovers oldest-first, then the oldest materials, stops at the requested bytes and reports an honest shortfall; file names are deterministic — name, target, version and hash — so the same inputs always name the same file."],
          defects: ["FILAMAT STORE · DEFECTS NAMED",
            "A directory created by a read, a torn binary loadable after a crash, eviction that ignores recent reads, a zero cap that deletes everything, stale-marker binaries kept, reclaim past the requested bytes, and file names shown in the interface or logs are defects."],
        };

  // D932 (mirror 739): persisted-breadcrumbs readout — same copy as vanilla.
  const persistedCrumbsMode = (state.persistedCrumbs || {}).mode || "persisted";
                        const PERSISTEDCRUMBS_COPY = {
          persisted: ["BREADCRUMBS OUTLIVE THE PROCESS",
            "Breadcrumbs and session context are persisted as they happen, not assembled after a crash: each note is a structured field pair — category and message, with the current tab or screen named — written through so the trail a native crash interrupts is still readable on the next launch, in order, with nothing reconstructed from memory."],
          provider: ["ONE PROVIDER, ATTACHED ONCE",
            "The host attaches its breadcrumb provider exactly once. Re-attaching on every screen change, login or resume would double every note and split the trail across providers; a second attach is a no-op, and tab changes add screen notes to the one trail instead of starting new ones."],
          snapshot: ["ABSENT IS A MARKER, NOT A BLANK",
            "When the host has no snapshot to give, the report carries an explicit absent marker rather than an empty field — a reader can tell 'the host was never wired' from 'the host reported nothing happening'. A blank that could mean either is not evidence."],
          fingerprint: ["SAME CRASH, SAME FINGERPRINT",
            "A native crash is fingerprinted from its stable signature so repeats of one fault group together across launches and builds, while different faults never collide into one group. The fingerprint names the fault, never the person: no account, chat or location content rides in breadcrumbs, context or fingerprint."],
          defects: ["PERSISTED BREADCRUMBS · DEFECTS NAMED",
            "Breadcrumbs kept only in memory, a provider attached twice doubling the trail, an absent host snapshot shown as a blank, two different crashes sharing one fingerprint, one crash splitting across fingerprints per launch, and personal content in a breadcrumb are defects."],
        };

  // D934 (mirror 740): ui-sound-effects readout — same copy as vanilla.
  const uiSoundFxMode = (state.uiSoundFx || {}).mode || "effects";
                        const UISOUNDFX_COPY = {
          effects: ["ELEVEN EFFECTS, EACH ITS OWN CUE",
            "Eleven interface effects cover the shell's own moments, and each visible event gets its own cue at its own moment — no filler sound that no action made, no one merged cue standing in for several actions, and no cue reused for a different meaning elsewhere."],
          synth: ["SYNTHESISED ONCE, CACHED WHOLE",
            "Each effect is synthesised once into the cache store and then played from there, whole or not at all: a half-written entry is never loadable, the top of the cue stays soft rather than shrill, and a cache miss regenerates the same cue instead of substituting a different one."],
          gate: ["A COOLDOWN GATE, NOT A MACHINE GUN",
            "A per-effect cooldown gate drops repeats that arrive faster than a person could mean them, so a burst of identical events sounds once and settles. The gate never swallows a different effect, and the user's own volume and mute settings still govern every cue that passes."],
          pool: ["A BOUNDED PLAYER POOL",
            "Playback runs through a bounded player pool: overlapping cues reuse a fixed set of players instead of spawning unbounded voices, a finished player returns to the pool, and leaving the foreground stops what is playing rather than letting interface cues trail into another app."],
          defects: ["UI-SOUND EFFECTS · DEFECTS NAMED",
            "A filler cue with no event behind it, one cue reused for two meanings, a half-written cache entry that loads, repeats machine-gunning past the cooldown, unbounded players stacking up, a cue ignoring mute, and interface sound trailing after the app leaves the foreground are defects."],
        };

  // D936 (mirror 741): picker-flush-host readout — same copy as vanilla.
  const pickerHostMode = (state.pickerHost || {}).mode || "picker";
                        const PICKERHOST_COPY = {
          picker: ["LOADING UNTIL THE FIRST FILTER LANDS",
            "The gesture picker stays in its loading state until the first filter result arrives: skeleton rows in the shape of the final list, never a flashed 'no gestures' empty state for a library that simply has not loaded yet. Empty is shown only after loading finishes and the filter truly matches nothing, and then it offers clearing the filter as the next action."],
          flush: ["GROUP FLUSH FOLLOWS THE LEVEL, NOT THE EDGE",
            "Queued group-chat messages flush whenever the send condition holds, not only on the moment it flips: reconnecting, returning to the foreground, or a retry timer re-checks the level and drains what is waiting, so no message sits stranded until the next one happens to arrive."],
          reporter: ["THE REPORTER CONSTRUCTOR TOUCHES NO DISK",
            "Constructing the bug reporter does no disk work at all. Previous-run context loads lazily, off the construction path, so opening the reporter is instant and a slow or missing context file degrades only that context — the report itself still opens, editable and sendable."],
          host: ["THE HOST OWNS SOUND AND HANDOFF",
            "UI-sound playback and region handoff each have one host owner for the whole app, not a per-screen instance: the host starts and stops them with the app lifecycle (interface cues stop in the background), and a handoff coordinator without a host owner is an unfinished wiring, named as such rather than left to chance."],
          defects: ["PICKER, FLUSH AND HOST · DEFECTS NAMED",
            "An empty state flashed before the first filter result, a skeleton that does not match the list it stands in for, queued group messages waiting on an edge that already passed, disk work inside a constructor, a context failure that blocks the whole report, per-screen sound or handoff instances, and a coordinator with no host owner are defects."],
        };

  // D938 (mirror 742): cue-stop readout — same copy as vanilla.
  const cueStopMode = (state.cueStop || {}).mode || "cues";
                        const CUESTOP_COPY = {
          cues: ["EACH EVENT NAMES ITS OWN CUE",
            "Every interface event that makes a sound names its cue at the call site, and each cue means one thing: the sound a person hears maps back to the event that caused it, never to a generic filler played because something, somewhere, happened."],
          background: ["BACKGROUND AND DISCONNECT STOP EVERY CUE",
            "When the app moves to the background or the session disconnects, all interface cues stop at once — nothing trails, loops, or finishes its phrase from behind another app. Stopping is the host's job, done on the lifecycle transition itself, not left to each screen to remember."],
          inactive: ["INACTIVE IS NOT BACKGROUND",
            "A briefly inactive app — visible but not interactive, under a system prompt, call banner, or multitasking peek — does not stop its cues. Inactive is a pause in attention, not a departure; only a real move to the background, or a disconnect, silences the interface."],
          cooldown: ["THE COOLDOWN SURVIVES THE STOP",
            "Stopping every cue does not reset the repeat-cooldown gate. When the app returns to the foreground, cues that were cooling down stay cooling down, so returning never unleashes the burst the gate had already decided to drop."],
          defects: ["EVENT CUES AND LIFECYCLE · DEFECTS NAMED",
            "A filler cue with no named event, one cue reused for two meanings, interface sound trailing into the background or past a disconnect, cues cut by a merely inactive moment, a cooldown reset by stopping, and per-screen stop logic that some screen forgets are defects."],
        };

  // D941 (mirror 743): payment-cue readout — same copy as vanilla.
  const paymentCueMode = (state.paymentCue || {}).mode || "new";
                        const PAYMENTCUE_COPY = {
          new: ["A NEW PAYMENT GETS ITS OWN CUE",
            "When a payment newly appears in the transaction history, it is announced by the payment cue \u2014 its own sound, distinct from every other interface cue, so money arriving in the record is recognisable by ear alone and never mistaken for a chat, notice, or error."],
          once: ["THE SAME PAYMENT SOUNDS ONCE",
            "Re-reading, re-fetching, or re-rendering the same transaction history does not replay the cue. A payment already seen stays silent; only a payment that is genuinely new to the record sounds, however many times the list is rebuilt around it."],
          keys: ["KEYS COME FROM THE PAYMENT ITSELF",
            "Whether a payment has been seen is decided by a key derived from the payment's own content, not from its position in the list or the order it arrived in. The same payment therefore keeps the same identity across refreshes, reordering, and relaunch."],
          bounded: ["THE SEEN SET STAYS BOUNDED",
            "Remembering which payments have sounded is kept in a bounded set, so a long-lived account's history cannot grow the memory without limit. The bound is part of the design, not an afterthought: old keys make way, and the set never becomes a second copy of the ledger."],
          defects: ["PAYMENT CUE \u00b7 DEFECTS NAMED",
            "A cue replayed by a history refresh, a key taken from list position, an unbounded seen set, a payment announced by a generic or borrowed cue, and a new payment that arrives in the record with no cue at all are defects."],
        };

  // D943 (mirror 744): translation-epoch / event-cue readout — same copy as vanilla.
  const cueEpochMode = (state.cueEpoch || {}).mode || "epoch";
                                const CUEEPOCH_COPY = {
          epoch: ["TRANSLATION RESET PUBLISHES THE EPOCH LAST",
            "Resetting or closing chat translation clears its jobs, message ids, states, languages and prompt first, inside the lock, and only then publishes the new epoch \u2014 so no observer ever sees a fresh epoch sitting on stale translation state, and nothing from the old session can land after the reset."],
          group: ["A GROUP NOTICE GETS ITS OWN CUE",
            "A group notice arriving sounds the group-notice cue \u2014 its own sound, distinct from chat, payment and error \u2014 and the notice itself stays readable in its labelled surface, so the cue is a pointer, never the only copy of the news."],
          snapshot: ["THE SNAPSHOT SHUTTER SOUNDS LIKE A SHUTTER",
            "Taking a snapshot sounds the snapshot cue at the moment of capture, confirming the shot was taken without needing to watch the screen; a failed or cancelled capture does not borrow the shutter sound."],
          unpacked: ["UNPACKED INVENTORY ANNOUNCES ITSELF ONCE",
            "When inventory finishes unpacking, its cue sounds once from an app-wide tracker \u2014 even with the inventory window closed or hidden, and never doubled when several windows are open \u2014 so completion is known without keeping the window in front."],
          defects: ["EPOCH AND CUES \u00b7 DEFECTS NAMED",
            "Publishing the translation epoch before clearing, clearing outside the lock, a group notice or unpacked inventory announced by a borrowed or silent cue, a shutter sound for a capture that never happened, and the same completion cue doubled across windows are defects."],
        };

  // D945 (mirror 745): queued-chat / alert-cue readout — same copy as vanilla.
  const queuedChatMode = (state.queuedChat || {}).mode || "session";
                                const QUEUEDCHAT_COPY = {
          session: ["ONLY THE SESSION THAT QUEUED IT MAY REMOVE IT",
            "A queued chat entry can be taken out of the outbound queue only by the session that put it there; a later login, a reconnect, or another window sees the entry and leaves it standing, so unsent words are never quietly dropped by a session that did not write them."],
          defer: ["UNKNOWN SCOPE WAITS, IT NEVER DISCARDS",
            "When the queue cannot tell which conversation or grid an entry belongs to, it holds the entry and waits for the scope to become known instead of guessing a destination or throwing the message away; waiting is visible, loss is not an option."],
          flush: ["THE QUEUE FLUSHES ONLY WHILE CONNECTED",
            "Queued chat drains only over a live connection, in the order it was written; a disconnect that has already been superseded by a newer session drains nothing and starts no competing reconnect, so one queue never speaks through two connections at once."],
          alert: ["ALERTS AND KEYWORD HITS SOUND LIKE THEMSELVES",
            "A general alert sounds the alert cue and a keyword match in incoming chat sounds the keyword-alert cue \u2014 two distinct sounds, each with its readable surface still in place, so the ear can tell an alert from a keyword hit without looking."],
          defects: ["QUEUED CHAT \u00b7 DEFECTS NAMED",
            "Removing another session's queued entry, discarding a message whose scope is merely unknown, flushing over a dead or superseded connection, a superseded disconnect starting its own reconnect, and alert or keyword hits sharing one borrowed cue are defects."],
        };

  // D947 (mirror 746): HTTP-deadline readout — same copy as vanilla.
  const httpDeadlineMode = (state.httpDeadline || {}).mode || "queue";
                                const HTTPDEADLINE_COPY = {
          queue: ["THE CLOCK STARTS WHEN THE REQUEST IS QUEUED",
            "An HTTP deadline covers the whole wait, including the time a request spends queued for an IO slot before anything reaches the wire; a request that has already waited out most of its budget fails on time instead of starting late and pretending the wait never happened."],
          tls: ["SECURE SETUP IS READY BEFORE IT IS NEEDED",
            "The TLS factory is built eagerly, ahead of the first secure request, so connection security setup is never constructed inside a live request's deadline; the first HTTPS call spends its budget on the grid, not on building its own plumbing."],
          budget: ["ONE DEADLINE, NAMED IN THE FAILURE",
            "Nested steps share the one deadline they were handed instead of each restarting the clock, and when it expires the failure names the operation and how long it actually waited against its limit, so a timeout reads as a measured fact rather than a shrug."],
          retry: ["AN EXPIRED ATTEMPT GETS NO SILENT SECOND LIFE",
            "When a deadline expires that attempt is over; any retry is a new, visible attempt with its own fresh budget, never a quiet extension of the old one, so the wait a person sees is the wait that was promised."],
          defects: ["HTTP DEADLINE · DEFECTS NAMED",
            "Starting the clock only when the socket opens, treating queue wait as free, building TLS lazily inside the first secure request, each nested step resetting the deadline, and silently extending or retrying an expired attempt are defects."],
        };

  // D949 (mirror 747): touch-distance readout — same copy as vanilla.
  const touchDistanceMode = (state.touchDistance || {}).mode || "known";
  const TOUCHDISTANCE_COPY = {
          known: ["SHOW THE LIMIT ONLY WHEN IT IS KNOWN",
            "A blocked-touch notice names the RLVa distance only when that limit is a known, finite, non-negative number, so the figure a person reads is a measured restriction and not a placeholder dressed as one."],
          zero: ["ZERO IS A REAL LIMIT",
            "A genuine limit of zero still renders as 0. It is a known answer with its own meaning, never folded into the unknown case just because it looks like an empty value."],
          unknown: ["UNKNOWN GETS NO INVENTED NUMBER",
            "When the limit is missing, not a number, infinite or negative, the notice says touch is blocked without naming a distance at all; unknown is never coerced to 0 to fill the sentence."],
          scope: ["THE SAME RULE IN EVERY LANGUAGE",
            "The distance-free wording ships in all 11 locales alongside the numbered one, and the unknown-is-not-zero rule governs every numeric-limit notice, not only this touch surface; omitting the figure changes the wording, never the restriction itself."],
          defects: ["TOUCH DISTANCE · DEFECTS NAMED",
            "Coercing an unknown limit to 0, hiding a genuine zero, printing a missing, infinite or negative distance, letting the distance-free wording imply touch is allowed, and translating only the numbered variant are defects."],
        };

  // D951 (mirror 748): keyword-highlight readout — same copy as vanilla.
  const keywordHighlightMode = (state.keywordHighlight || {}).mode || "highlight";
  const KEYWORDHIGHLIGHT_COPY = {
          highlight: ["THE MATCH STANDS OUT IN THE LINE",
            "A keyword match in local chat is marked where it sits in the message, with weight and a ground shift together, so it reads at a glance in any palette and never by colour alone; the words themselves are left exactly as sent."],
          badge: ["THE BADGE COUNTS WHAT IS UNSEEN",
            "While local chat is off screen, its badge counts the keyword matches not yet seen, and that number agrees with the marked lines waiting in the transcript; re-rendering or reloading history never counts the same match twice."],
          clear: ["SEEING IT CLEARS THE BADGE, NOT THE MARK",
            "Opening local chat and seeing the matched lines clears the badge, but the in-line mark stays in the transcript so the match can still be found when scrolling back."],
          scope: ["LOCAL CHAT, OTHER PEOPLE'S WORDS",
            "The highlight and badge belong to incoming local-chat lines: your own messages never trigger them, and a match in another surface is handled by that surface's own cue, not double-counted here."],
          defects: ["KEYWORD HIGHLIGHT · DEFECTS NAMED",
            "Marking by colour alone, a badge number that disagrees with the marked lines, counting one match twice on reload, your own words triggering the badge, rewriting the message text to show the mark, and clearing the in-line mark when the badge clears are defects."],
        };

  // D953 (mirror 749): nearby-name-identity readout — same copy as vanilla.
  const nearbyNameIdentityMode = (state.nearbyNameIdentity || {}).mode || "identity";
        const NEARBYNAMEIDENTITY_COPY = {
          identity: ["SELF IS WHO SENT IT, NOT WHICH WAY IT TRAVELLED",
            "Exemption follows identity: an incoming echo whose sender id is yours stays named, object senders stay named, and other residents collapse to the localized fallback while @shownames hides names; an alias cannot bypass the gate, and the announcer and accessible controls read the same decision."],
          blank: ["A BLANK NAME FALLS BACK FIRST",
            "A blank, missing or whitespace-only name uses the localized fallback before any exemption is considered, even for yourself or an object, so no empty header appears and no name is invented to fill it."],
          link: ["NO FALLBACK-NAMED LINK",
            "While names are hidden, another resident gets no inline-link attribution at all, so there is no clickable fallback name, tooltip or context menu to leak or misattribute the sender; the message body is untouched."],
          mention: ["MENTION COMPLETION GOES QUIET",
            "While names are hidden, mention completion returns no candidates on any surface; the mask is display-only, so transcript, ids and bodies stay as stored and lifting @shownames restores names on the next render."],
          defects: ["NEARBY NAME IDENTITY \u00b7 DEFECTS NAMED",
            "Exempting by outgoing direction so your own echo is masked, letting an alias bypass the gate, showing a blank self or object header, offering a fallback-named link or tooltip, suggesting mention candidates while hidden, rewriting the transcript, and letting the nearby rule change IM, group or conference names are defects."],
        };

  // D955 (mirror 750): poser-anim-upload readout — same copy as vanilla.
  const poserAnimUploadMode = (state.poserAnimUpload || {}).mode || "validate";
        const POSERANIMUPLOAD_COPY = {
          validate: ["CHECK THE FILE BEFORE ANY L$ MOVES",
            "A poser .anim is parsed and checked locally first \u2014 structure, joints, duration and finite values, never the filename or extension alone \u2014 and a file that fails never reaches the paid upload step."],
          cost: ["THE PRICE IS NAMED BEFORE IT IS TAKEN",
            "Only a validated animation shows its upload cost and asks for confirmation; cancelling there costs nothing, and no charge is taken for checking, rejecting or re-checking a file."],
          reject: ["A REJECTION SAYS WHAT FAILED",
            "A failed check names the actual problem in plain words \u2014 truncated data, an unknown joint, a non-finite value \u2014 leaves the file and the pose untouched, and re-checking after a fix is free."],
          preserve: ["YOUR POSE SURVIVES A FAILED UPLOAD",
            "Whether validation or the upload itself fails, the posed joints and the local file stay as they were, so retrying never means re-posing, and a retry never charges twice for one animation."],
          defects: ["POSER ANIMATION UPLOAD \u00b7 DEFECTS NAMED",
            "Charging before validation, trusting the .anim extension instead of the contents, a generic failure with no named cause, losing the pose or file on failure, uploading despite a failed check, and charging again on retry are defects."],
        };


  // D957 (mirror 751): external-link-launch readout — same copy as vanilla.
  const externalLinkLaunchMode = (state.externalLinkLaunch || {}).mode || "allow";
        const EXTERNALLINKLAUNCH_COPY = {
          allow: ["ONLY KNOWN SCHEMES LEAVE THE VIEWER",
            "An external link opens outside the viewer only when its scheme is on the allowlist; anything else is refused in place with the scheme named, never handed to the operating system to guess at."],
          confirm: ["THE DESTINATION IS SHOWN BEFORE YOU GO",
            "Before leaving, the prompt names the full destination so the decision is about where you are actually going; cancelling is always offered, nothing is pre-selected, and Escape or backing out opens nothing."],
          consume: ["A FAILED OPEN KEEPS THE REQUEST",
            "The pending link is consumed only when the external open succeeds; if the browser cannot be reached the request stays put with the failure named, so retrying does not mean hunting the link down again."],
          dedupe: ["ONE LINK, ONE PROMPT, EVERY WINDOW",
            "The same external link arriving in several windows raises one prompt and opens once; answering it settles every copy, so no second window re-asks or double-opens behind the first."],
          defects: ["EXTERNAL LINK LAUNCH \u00b7 DEFECTS NAMED",
            "Opening a non-allowlisted scheme, hiding the destination behind link text, pre-selecting the open action, consuming the request on a failed open, and prompting or opening once per window are defects."],
        };

  // D960 (mirror 752): minimap-labels readout — same copy as vanilla.
  const minimapLabelsMode = (state.minimapLabels || {}).mode || "zoom";
        const MINIMAPLABELS_COPY = {
          zoom: ["ZOOM WORDS FOLLOW THE LANGUAGE",
            "Close, Medium and Far resolve from the zoom identity at render time, so the picker, arrow-key selection and the spoken name all use the same localized word; the default stays Medium and no English model label reaches any surface."],
          kind: ["EVERY MARKER KIND HAS A WORD",
            "You, friend, resident, party, ping and waypoint each carry a localized kind word in the marker's spoken label, so markers differ by more than colour; the kind word never leaks a name that name-hiding has withheld."],
          ring: ["RINGS ARE NAMED BY WHO THEY ARE, NOT HOW FAR",
            "Whisper, chat and shout resolve by ring identity, never by matching a distance: a custom or rescaled ring keeps the label it was given and never inherits Chat just for sitting at twenty metres."],
          locale: ["SWITCHING LANGUAGE MOVES NOTHING ELSE",
            "A locale change re-renders picker, ring and marker labels in place while zoom, waypoint, markers and focus stay put, with no announcement flood; a missing translation falls back cleanly and never shows a raw key."],
          defects: ["MINIMAP LABELS \u00b7 DEFECTS NAMED",
            "An English label on any surface, a kind told by colour alone, a ring named by distance matching, a custom ring relabelled, a hidden name leaked by its kind word, identity derived from localized text, and a raw key shown on fallback are defects."],
        };

  // D962 (mirror 753): hud-anchor-freeze readout — same copy as vanilla.
  const hudAnchorFreezeMode = (state.hudAnchorFreeze || {}).mode || "anchor";
        const HUDANCHORFREEZE_COPY = {
          anchor: ["A HUD TOUCH LANDS WHERE IT LOOKS",
            "A touch on a worn HUD is mapped through the HUD's anchor and the viewport aspect before it is tested, so the button under the finger is the button that fires on phone, tablet, foldable and desktop; letterbox and pillarbox offsets are accounted for, and resizing or folding keeps the HUD seated by its anchor instead of drifting with the scene camera."],
          freeze: ["FREEZE FRAME HOLDS THE SCENE, NOT THE VIEWER",
            "Freeze Frame stills the 3D scene for framing while HUDs, chat and controls stay live and reachable; the frozen state is named on screen so it never reads as a hang, and leaving it resumes from the same camera and seat with no jump."],
          transcript: ["TRANSCRIPT SEARCH FINDS WITHOUT REWRITING",
            "Searching a chat transcript counts and highlights matches in place, next and previous step through them with wrap named, and a no-match result says so plainly; the transcript itself, your scroll position and your focus are never rewritten by looking."],
          presets: ["PRESETS AND TIERS SAY WHAT THEY CHANGE",
            "A water preset previews by name before it applies and changes only the water it names, with a way back; an AppSearch tier states what it can and cannot reach before you rely on it, so a limited tier never silently pretends to have searched everything."],
          defects: ["HUD ANCHOR / FREEZE / SEARCH · DEFECTS NAMED",
            "A HUD touch offset by aspect or letterboxing, a HUD drifting with the camera on resize, a frozen scene that also freezes chat or reads as a hang, a camera jump on resume, transcript search rewriting or losing your place, a preset changing unnamed settings, and a search tier silently claiming full coverage are defects."],
        };

  // D964 (mirror 754): gesture-load readout — same copy as vanilla.
  const gestureLoadMode = (state.gestureLoad || {}).mode || "guard";
        const GESTURELOAD_COPY = {
          guard: ["A GESTURE LOADS WHOLE OR NOT AT ALL",
            "A gesture batch-load checks the inventory item and its animation asset together before anything becomes playable, so a missing or mismatched asset never leaves a half-loaded gesture that lists as ready and then fails when triggered; what could not load is named, and the rest of the batch still arrives."],
          merge: ["RELOADING MERGES, IT NEVER DOUBLES",
            "Loading gestures again merges by identity instead of stacking duplicates: a gesture already loaded keeps its seat and its trigger, a changed one replaces its own entry, and the count shown is the count that will actually play."],
          touch: ["SHARED MEDIA SAYS WHEN IT CAN BE TOUCHED",
            "When shared media becomes touchable, the notice says so in plain words at the surface it affects, before the first tap lands somewhere unexpected; when touch is blocked or withdrawn, that is named too, so a dead tap never reads as the viewer ignoring you."],
          targets: ["NOTICE AND CONTROLS KEEP THEIR TOUCH SIZE",
            "The touch notice and every control it offers keep the platform touch floor — 44pt on iOS, 48dp on Android — and never depend on hover, so the state can be read and acted on with a finger on every form factor, flip keypad included."],
          defects: ["GESTURE LOAD / TOUCH NOTICE · DEFECTS NAMED",
            "A gesture listed ready with its asset missing, a batch aborted by one bad item, duplicates after a reload, a count that disagrees with what plays, shared media becoming touchable silently, a blocked tap with no named reason, and a notice or control below the touch floor are defects."],
        };

  // D966 (mirror 756): stream-metadata readout — same copy as vanilla.
  const streamMetaMode = (state.streamMeta || {}).mode || "clear";
        const STREAMMETA_COPY = {
          clear: ["WHEN A STREAM ENDS, ITS WORDS GO WITH IT",
            "Stopping a parcel stream, leaving its parcel, or switching to another stream clears the title, artist and now-playing words at once, so the previous place's song never sits under the new place's name."],
          reopen: ["A REOPENED STREAM STARTS HONEST",
            "Reopening a stream waits for fresh metadata and says it is connecting, or that no title has arrived yet, instead of resurrecting the last title; a stream that cannot reopen names the failure and offers a retry."],
          search: ["SETTINGS SEARCH READS THE SMALL PRINT",
            "Settings search matches the subtitle and the category as well as the title, so a setting can be found by what it does or where it lives, and every result names its category so two similar settings are never confused."],
          focus: ["SEARCH KEEPS YOUR PLACE",
            "Clearing a settings search, switching language, or following a result keeps focus and scroll where you left them; the search field and its clear control keep the 44px touch floor, carry a spoken label, and an empty result is named in words, never left blank or shown as a raw key."],
          defects: ["STREAM METADATA / SETTINGS SEARCH · DEFECTS NAMED",
            "A stale title surviving a stop, parcel change or stream switch, a reopened stream resurrecting old metadata, search that matches titles only, a result with no category, focus or scroll lost on clear or language switch, a sub-floor search control, and a blank or raw-key empty result are defects."],
        };

  // D968 (mirror 757): notecard-embed readout — same copy as vanilla.
  const notecardEmbedMode = (state.notecardEmbed || {}).mode || "own";
        const NOTECARDEMBED_COPY = {
          own: ["THE MARKER BELONGS TO THE ITEM",
            "An embedded marker in a notecard is the embedded item's place in the text, not a character to edit around: selecting, copying or deleting the marker acts on the item it stands for, and the item's name is what a reader sees and hears."],
          append: ["ADDING AND REMOVING MOVE TOGETHER",
            "Embedding an item inserts its marker and the item as one act, and removing either removes both, so the text never points at an item that is not there and an item never hides in a notecard with no marker naming it."],
          identity: ["ONE MARKER, EVERY SHELL",
            "A marker resolves by the embedded item's identity, not by which shell wrote it: every shell writes the same marker encoding and reads markers written by the others, so a notecard opened anywhere shows the same embedded items in the same places."],
          orphan: ["A BROKEN MARKER SAYS SO",
            "A marker whose item is missing, or an embedded item with no marker, is named in place as unavailable instead of vanishing silently; the surrounding text stays readable and saving never quietly drops the item."],
          defects: ["NOTECARD EMBEDS · DEFECTS NAMED",
            "A marker editable as plain text, an append or remove that moves only half the pair, shells writing marker encodings the others cannot read, a missing item vanishing without a word, and a save that silently drops an embedded item are defects."],
        };

  // D970 (mirror 758): typing-toast readout — same copy as vanilla.
  const typingToastMode = (state.typingToast || {}).mode || "typing";
        const TYPINGTOAST_COPY = {
          typing: ["TYPING FADES ON ITS OWN",
            "A typing hint belongs to the moment it was sent: if no fresh typing signal arrives within twenty seconds, the hint clears by itself, so nobody waits on a reply that was abandoned mid-thought, and the message itself arriving clears it at once."],
          coalesce: ["SAME TOAST, FOLDED INTO ONE",
            "A repeat notice folds into the toast already on screen only when it is the same kind from the same source and that toast is still visible; anything else earns its own toast, and a folded repeat refreshes the one showing instead of stacking a twin beside it."],
          fartouch: ["TOO FAR TO TOUCH, SAID PLAINLY",
            "When a touch is blocked because the object is out of reach, the notice says so in the reader's own language: every shell carries the same wording in all eleven languages, and the refusal names distance as the reason rather than failing in silence."],
          announce: ["SPOKEN ONCE, NEVER STEALING FOCUS",
            "Typing hints, toasts and blocked-touch notices are status, not interruptions: each is announced politely and whole, a folded repeat is not announced again, and none of them moves focus away from what the reader is doing."],
          defects: ["TYPING & TOASTS · DEFECTS NAMED",
            "A typing hint still showing long after the last signal, twin toasts for one repeated notice, folding across different kinds or sources, announcing a folded repeat again, a far-touch refusal in the wrong language or in silence, and any of these stealing focus are defects."],
        };

  // D972 (mirror 759): quick-reply toast readout — same copy as vanilla.
  const quickReplyMode = (state.quickReply || {}).mode || "decide";
        const QUICKREPLY_COPY = {
          decide: ["A REPLY TOAST EARNS ITS PLACE",
            "A quick-reply toast is decided the moment a private, group or conference message arrives, from the state sampled then: it shows only in the foreground, only for someone else's fresh message, and only when that conversation is not already open, in a bubble, or muted."],
          suppress: ["QUIET WHEN QUIET IS RIGHT",
            "Your own messages, do-not-disturb, notifications off, a muted or already-open conversation, and anything older than thirty seconds stay silent; in the background the notification path owns the alert, so a toast never double-alerts, and a slightly future timestamp is clock skew, not a reason to swallow a message."],
          fold: ["SAME CONVERSATION, ONE TOAST",
            "A repeat folds into the toast already showing only when kind and conversation both match and it arrived within three seconds while that toast is still visible; identity is the conversation, never the wording, so identical text elsewhere is its own toast, and a repeat with nothing visible to fold into is shown fresh, never swallowed."],
          cap: ["TWO AT MOST, TEN SECONDS EACH",
            "No more than two quick-reply toasts stand at once: a third evicts the oldest first, each lives ten seconds, and the clock pauses while the reply field has focus so a half-written answer is never timed out from under its writer."],
          defects: ["QUICK-REPLY TOASTS · DEFECTS NAMED",
            "A toast for your own message, one raised over do-not-disturb or a muted or open conversation, a background toast doubling the notification, folding by identical wording or across conversations, a repeat swallowed with nothing visible, a third toast stacking instead of evicting, and expiry running while a reply is being typed are defects."],
        };

  // D975 (mirror 760): MCP connection block readout — same copy as vanilla.
  const mcpBlockMode = (state.mcpBlock || {}).mode || "ready";
        const MCPBLOCK_COPY = {
          ready: ["ONE PASTE, EVERYTHING IN IT",
            "One copy-paste connection block replaces five separate copy buttons: endpoint, Bearer token, relay details, fingerprint and the JSON an agent needs travel together, with how-to-connect steps written for whichever transport is live."],
          notready: ["NOT READY NAMES EVERY PROBLEM",
            "A placeholder endpoint (blank, example.com, <wifi-ip>, your-relay or your-tunnel, in any case), a missing Bearer token, a relay with no relay token, or a stopped server makes the block say NOT READY YET and name every problem, while still including the values that are configured; READY appears only when no problem remains."],
          transport: ["ONLY WHAT THE TRANSPORT NEEDS",
            "The relay token line appears only for relay transport and the TLS SHA-256 fingerprint only when one is present; relay instructions describe the WebSocket plus relay-header envelope, direct instructions describe Streamable HTTP POST, and neither borrows the other's steps."],
          secrets: ["TOKENS ONLY, TREATED AS PASSWORDS",
            "Only MCP tokens ever enter the block, never account or session credentials; its rules footer says MCP-enabled only, approval happens on the device, the kill switch revokes access, and the whole block is treated as a password, copied through the sensitive clipboard."],
          defects: ["MCP CONNECTION BLOCK · DEFECTS NAMED",
            "READY over a placeholder endpoint, a missing token or a stopped server, a problem left unnamed, configured values withheld from a not-ready block, a relay token on a direct connection, an invented fingerprint, another transport's instructions, an account credential in the block, and a copy that skips the sensitive clipboard are defects."],
        };

  // D977 (mirror 761): local-texture preview readout — same copy as vanilla.
  const localTextureMode = (state.localTexture || {}).mode || "preview";
        const LOCALTEXTURE_COPY = {
          preview: ["PREVIEW ON YOUR SCREEN ONLY",
            "A texture picked from this device, or captured with its camera, can dress a prim face in your own view for zero L$ — it is labelled a local preview, so you never mistake what only you see for what the region shows everyone else."],
          never: ["THE LOCAL ID NEVER LEAVES",
            "The preview carries a synthetic id from a reserved local namespace, and that id is never transmitted to the simulator in an object-image or material message; the wire keeps the real texture, or none, exactly as it was."],
          session: ["BOUNDED AND SESSION-SCOPED",
            "Local previews live in a bounded registry for this session only: the cap is enforced before memory grows, ending the session ends the previews, and nothing local is silently promoted into your inventory or a saved outfit."],
          apply: ["APPLYING FOR REAL IS A SEPARATE ACT",
            "Making the texture real is its own deliberate step — upload or choose an inventory asset, see any cost, and confirm — never a side effect of previewing, closing the picker, or the preview expiring."],
          defects: ["LOCAL TEXTURE PREVIEW · DEFECTS NAMED",
            "A local id sent to the simulator, a preview presented as if others could see it, an unbounded registry, a preview surviving its session as a real texture, a charge for a zero-L$ preview, and applying for real without its own confirmation are defects."],
        };

  // D979 (mirror 762): unknown-RLVa-reach readout — same copy as vanilla.
  const rlvaReachMode = (state.rlvaReach || {}).mode || "known";
        const RLVAREACH_COPY = {
          known: ["A KNOWN LIMIT SAYS ITS NUMBER",
            "When RLVa gives a real reach limit and blocks your touch or sit, the notice names that maximum distance in your own language, so you know how close you must get."],
          zero: ["ZERO MEANS ZERO",
            "A genuine limit of zero is a real limit, and the notice says so plainly. Zero is never quietly treated as unknown, and unknown is never dressed up as zero."],
          unknown: ["UNKNOWN NEVER BECOMES ZERO",
            "If the limit is missing, negative, or not a usable number, the notice drops the distance and says only that RLVa blocked the action. It never invents a maximum of 0 m."],
          both: ["TOUCH AND SIT SPEAK THE SAME WAY",
            "The action sheet and the object dialog use the same words for touch and for sit, in your language every time — no surface keeps its own hardcoded English version."],
          defects: ["UNKNOWN RLVa REACH · DEFECTS NAMED",
            "Showing max 0 m for an unknown limit, hiding a genuine zero, naming a distance the viewer does not know, and one surface speaking a different language or rule from the others are defects."],
        };

  // D981 (mirror 763): radar unknown-distance readout — same copy as vanilla.
  const radarUnknownMode = (state.radarUnknown || {}).mode || "unknown";
        const RADARUNKNOWN_COPY = {
          unknown: ["UNKNOWN DISTANCE STAYS UNKNOWN",
            "A person whose distance the viewer cannot measure is never shown as in chat range and never gets a distance chip. No number is better than a made-up one."],
          zero: ["ZERO AND TWENTY STILL COUNT",
            "A genuine 0 m is a real distance and stays 0 m, and someone exactly at the 20 m chat boundary is still in range. Guarding the unknown must not erase the known edges."],
          chips: ["NO NEGATIVE CHIPS",
            "A negative, missing or non-finite distance never renders as '-5m', 'NaNm' or 'Infinitym' on radar, nearby lists or the map. The chip is dropped, the person is not."],
          wearables: ["WEARABLES WAIT FOR SYNC",
            "Your worn items are published only after the outfit has actually synced. Until then the viewer says syncing, not worn — nobody is shown wearing a half-loaded outfit."],
          defects: ["RADAR UNKNOWN DISTANCE · DEFECTS NAMED",
            "An unknown distance counted as in chat range, a '-5m' or 'NaNm' chip, a genuine zero hidden, the 20 m boundary dropped, and wearables published before sync completes are defects."],
        };

  // D983 (mirror 764): radar bearing readout — same copy as vanilla.
  const radarBearingMode = (state.radarBearing || {}).mode || "directions";
        const RADARBEARING_COPY = {
          directions: ["EIGHT DIRECTIONS, YOUR LANGUAGE",
            "North, northeast, east, southeast, south, southwest, west and northwest are each named in your language — all eight directions in all eleven locales — so a radar summary never falls back to English abbreviations."],
          unknown: ["UNKNOWN BEARING IS NOT NORTH",
            "A missing or non-finite bearing drops the direction from the summary. It never defaults to north or 0°, and the person stays listed without a made-up heading."],
          spoken: ["ONE SENTENCE, NOT GLUED FRAGMENTS",
            "The spoken summary is one localizable sentence carrying name, distance and bearing, so word order belongs to the translator. The layout may mirror for right-to-left languages; the compass does not — north stays north."],
          snapshot: ["EVERY SNAPSHOT ERROR HAS A NAME",
            "Each snapshot-upload failure kind maps to its own plain message and next step, exhaustively. A kind the viewer does not know gets an honest generic failure, never a raw code, silence, or the wrong reason."],
          defects: ["RADAR BEARING · DEFECTS NAMED",
            "An English-only direction, an unknown bearing shown as north, a summary glued from fragments, a compass flipped by a right-to-left layout, and a snapshot error with no named message are defects."],
        };

  // D985 (mirror 765): radar detail & relay gate readout — same copy as vanilla.
  const radarDetailMode = (state.radarDetail || {}).mode || "sixteen";
        const RADARDETAIL_COPY = {
          sixteen: ["SIXTEEN POINTS, YOUR LANGUAGE",
            "Radar bearings now resolve to sixteen compass points — north-northeast, east-northeast and the rest of the in-between headings included — each named in your language, so a finer heading is never rounded back to eight points or spelled as an English abbreviation."],
          roles: ["AVATAR ROLES NAMED, NOT GUESSED",
            "A person's role label comes from a typed value and is spoken in your language beside their name. When no role is known the label is simply absent — never inferred from a name, a group tag, or English fallback text."],
          relay: ["RELAY FRAMES NEED THE TOKEN",
            "An MCP relay frame that arrives without its envelope and token is refused whole, before any tool runs. The gate fails closed: a missing, malformed or mismatched token means nothing executes, however well-formed the request inside looks."],
          refusal: ["A REFUSAL THAT LEAKS NOTHING",
            "The refusal says plainly that the frame was not accepted and how to reconnect with a fresh block. It never echoes the token, never confirms which part failed, and the token itself is never logged or shown on screen."],
          defects: ["RADAR DETAIL · DEFECTS NAMED",
            "A sixteen-point heading rounded to eight, an English abbreviation fallback, a role guessed from a name, an unenveloped relay frame executed anyway, and a refusal that echoes or logs the token are defects."],
        };

  // D987 (mirror 766): people fallback readout — same copy as vanilla.
  const residentFallbackMode = (state.residentFallback || {}).mode || "bare";
        const RESIDENTFALLBACK_COPY = {
          bare: ["UNKNOWN NAME, PLAIN WORD",
            "When a person's name has not loaded yet, People shows the plain localized word for a resident in your language — never a blank row, a raw identifier, or English text hardcoded into the screen."],
          hidden: ["HIDDEN NAME, DIFFERENT WORD",
            "When names are hidden on purpose, the fallback is a deliberately different localized phrase — the equivalent of 'a resident' — so a privacy choice never reads the same as a name that simply has not arrived."],
          unfriend: ["UNFRIEND SAYS SO",
            "Removing a friend is labelled Unfriend in your language, in the same plain words as the rest of People — the destructive action is never left in English while everything around it is translated."],
          reuse: ["ADD FRIEND, ONE WORDING",
            "Add Friend reuses the one existing localized string everywhere it appears, rather than a second copy that could drift — one key, one translation, the same words on every surface."],
          defects: ["PEOPLE FALLBACKS · DEFECTS NAMED",
            "A blank or identifier-only row, English fallback text, the hidden-name phrase reused for a merely unknown name (or the reverse), an untranslated Unfriend, and a duplicated Add Friend string are defects."],
        };

  // D989 (mirror 767): offline guard readout — same copy as vanilla.
  const noticeDraftMode = (state.noticeDraft || {}).mode || "draft";
        const NOTICEDRAFT_COPY = {
          draft: ["DISCONNECTED, DRAFT KEPT",
            "Sending a group notice while disconnected is refused in plain words and the draft you wrote is kept exactly as it is — never cleared, never silently queued as if it had been sent, ready to send when the connection returns."],
          parcel: ["PARCEL SEARCH WAITS",
            "A parcel search while disconnected does not run and does not dress old results up as fresh ones; your search words stay put and the surface says plainly that it is waiting for a connection."],
          glass: ["GLASS FALLS BACK, STILL LEGIBLE",
            "When the hardware canvas behind Liquid Glass is unavailable, the software-canvas fallback takes over with the same content and readable contrast — a plainer surface, never a blank or unreadable one."],
          banbit: ["BAN POWER, ONE BIT",
            "Group-ban power is the one official permission bit (1<<51) on every shell, so the admin surface shows Ban to exactly the people who hold it — a neighbouring bit neither grants it to the wrong people nor hides it from the right ones."],
          defects: ["OFFLINE GUARDS · DEFECTS NAMED",
            "A notice draft cleared or marked sent while disconnected, stale parcel results shown as fresh, a blank Liquid Glass surface with no software fallback, and a group-ban check on any bit other than 1<<51 are defects."],
        };

  // D991 (mirror 768): recovery-order readout — same copy as vanilla.
  const voiceParkMode = (state.voicePark || {}).mode || "park";
        const VOICEPARK_COPY = {
          park: ["VOICE PARKS, THEN RECHECKS",
            "When voice connection setup fails while you are offline, recovery parks instead of spinning — and the moment connectivity returns it rechecks under the same lock, so a connection that came back mid-park goes straight to online recovery and never waits forever."],
          publish: ["DERIVED FLAGS BEFORE CAPABILITIES",
            "Account maturity and experience flags refresh before new grid capabilities are published, so no surface ever reads fresh capabilities beside stale derived flags."],
          teardown: ["CLOSE WINS OVER QUEUED WORK",
            "Closing the search index bumps a generation that queued work must match, so a job scheduled before a memory trim cannot reopen what was just closed; cache snapshots likewise tolerate entries vanishing mid-read instead of failing."],
          overlay: ["OVERLAY OPEN, FEET STILL",
            "While the radial menu, camera lens, or quick-buy overlay is open it owns the foreground and locomotion input is gated — you cannot walk, turn, or fly underneath an overlay you are still reading; closing it returns movement cleanly."],
          plurals: ["COUNTS FOLLOW THE LANGUAGE",
            "Count-bearing copy uses your language's plural rules — every quantity form the language actually has, chosen by the count itself, never a singular/plural pair picked by count equals one where the language needs more."],
          defects: ["RECOVERY ORDER · DEFECTS NAMED",
            "Voice recovery parked after connectivity returned, capabilities published ahead of their derived flags, queued index work reopening a closed index, a cache snapshot failing on concurrent removal, locomotion moving you under an open overlay, and count copy ignoring plural rules are defects."],
        };

  // D993 (mirror 769): reach & search guards readout — same copy as vanilla.
  const touchGateMode = (state.touchGate || {}).mode || "far";
        const TOUCHGATE_COPY = {
          far: ["FAR TOUCH SAYS WHY",
            "Touching something beyond your reach is gated before it acts, and the reason is named in your language — never a silent tap that does nothing, and never an English-only refusal."],
          parcel: ["PARCEL SEARCH WAITS ITS TURN",
            "Resident search on a parcel is guarded until its context is ready, so an unready search never presents itself as an empty parcel with nobody there."],
          pill: ["UPLOAD PILL NAMES THE CAPABILITY",
            "The upload capability pill says what this grid allows before you upload, and moving it into its own component changes neither its wording nor its meaning."],
          banbit: ["BAN POWER, ONE BIT ONLY",
            "Group-ban power is bit 51 alone: bit 47 only means visible in the directory and bit 54 is undefined, so neither grants a ban — and the production constant is cited before any shell flips."],
          defects: ["REACH & SEARCH GUARDS · DEFECTS NAMED",
            "A far touch failing silently or in English only, parcel resident search showing unready context as empty, an upload pill whose wording drifts when it moves, and ban power granted by bit 47 or 54 are defects."],
        };

  // D995 (mirror 770): texture handoff readout — same copy as vanilla.
  const textureHandoffMode = (state.textureHandoff || {}).mode || "retained";
        const TEXTUREHANDOFF_COPY = {
          retained: ["RAW BYTES SURVIVE THE HANDOFF",
            "A texture's raw data is retained while it passes from download to decode, so bytes already fetched are never thrown away mid-flight and fetched a second time."],
          placeholder: ["PLACEHOLDER HOLDS UNTIL IT PAINTS",
            "The surface keeps its placeholder — or the texture already showing — until the decoded texture is ready to paint, so the handoff never flashes blank."],
          release: ["RETENTION HAS AN END",
            "Once the handoff completes or fails, the retained raw copy is released; keeping every texture's raw bytes forever would grow memory without bound."],
          failure: ["FAILURE LOOKS LIKE FAILURE",
            "If decoding fails, the surface shows its error state instead of holding a loading placeholder forever, so a broken texture never reads as a slow one."],
          defects: ["TEXTURE HANDOFF · DEFECTS NAMED",
            "Raw bytes dropped across the handoff and refetched, a blank flash while decoding, raw copies retained without end, and a failed decode dressed as endless loading are defects."],
        };

  // D997 (mirror 771): radial RLVa reach readout — same copy as vanilla.
  const radialReachMode = (state.radialReach || {}).mode || "slice";
        const RADIALREACH_COPY = {
          slice: ["BLOCKED SLICE NAMES THE ACTION",
            "When RLVa blocks a radial TOUCH or SIT slice, the slice says which action is blocked instead of silently greying out, so the refusal is never a mystery."],
          known: ["KNOWN LIMIT SAYS ITS NUMBER",
            "When the reach limit is known, the announcement names the maximum distance, so you know how much closer you need to be."],
          unknown: ["UNKNOWN LIMIT SAYS NO NUMBER",
            "When the limit is unknown, the announcement stays distance-free and never invents a figure or pretends the limit was 0m."],
          spoken: ["ANNOUNCED, NOT JUST DIMMED",
            "The blocked state is announced in words a screen reader can speak, not carried by dimming or colour alone, and the slice stays reachable to hear why."],
          defects: ["RADIAL REACH · DEFECTS NAMED",
            "A blocked slice that greys out silently, a known limit withheld, an unknown limit dressed as 0m, and a refusal carried by colour alone are defects."],
        };

  // D999 (mirror 772): bearing & queued-sit readout — same copy as vanilla.
  const bearingSitMode = (state.bearingSit || {}).mode || "same";
        const BEARINGSIT_COPY = {
          same: ["SAME SPOT, NO BEARING",
            "When a target sits at your exact position there is no direction to it, so the bearing reads unknown — never North, never 0°, because zero is a real heading."],
          north: ["NORTH ONLY WHEN NORTH",
            "A target genuinely due north of you still reads North at 0°; unknown and north are different states and are never shown as each other."],
          queued: ["SIT WAITS OUT THE TELEPORT",
            "A ground-sit asked for mid-teleport is queued and named as waiting, then taken on arrival — not dropped, and not attempted while you are between places."],
          glgate: ["SOFTWARE GL GATE IS NAMED",
            "When post-processing is gated off on a software-GL path, the surface says the gate is why, instead of leaving a silently missing effect."],
          defects: ["BEARING & QUEUED SIT · DEFECTS NAMED",
            "Same-position shown as North, unknown collapsed into 0°, a queued sit dropped or fired mid-teleport, and a software-GL gate with no named reason are defects."],
        };

  // D1001 (mirror 773): land powers & PiP readout — same copy as vanilla.
  const landPipMode = (state.landPip || {}).mode || "land";
        const LANDPIP_COPY = {
          land: ["LAND POWERS FOLLOW THE OFFICIAL BITS",
            "Each land action is enabled only when its own official GP_LAND_* power bit is set; a missing bit leaves the control visible but locked with the reason named, never silently hidden and never enabled on a neighbouring bit."],
          pip: ["PIP LIVES IN WORLD TOOLS",
            "The picture-in-picture toggle has one home, in World Tools beside the other world controls; it is not duplicated in Settings, so its state can never disagree with itself."],
          sit: ["GROUND SIT, REFINED IN PLACE",
            "The refined ground-sit keeps the same control and seat; the refinement changes how the sit is taken, not where you ask for it, and standing back up stays one action."],
          skin: ["CPU SKINNING IS NAMED, NOT SILENT",
            "On a software-GLES path where GPU skinning is unavailable, avatars skin on the CPU and the surface names that path, instead of quietly degrading with no reason given."],
          defects: ["LAND & PIP \u00b7 DEFECTS NAMED",
            "A land action enabled without its bit, a locked control with no reason, a second PiP toggle that can disagree, and silent CPU skinning are defects."],
        };

  // D1003 (mirror 774): swim posture readout — same copy as vanilla.
  const swimPostureMode = (state.swimPosture || {}).mode || "swim";
        const SWIMPOSTURE_COPY = {
          swim: ["SWIMMING FOLLOWS THE WATER",
            "Posture is one value held in one place: entering water sets swimming, leaving clears it, and every surface renders that same value instead of keeping its own copy."],
          sit: ["SITTING ENDS SWIMMING, AND IT STAYS ENDED",
            "A stale writer that read the old posture must not resurrect swimming after you sit; the newest posture wins, so the AO, the HUD and the status line can never disagree about what your body is doing."],
          pip: ["PIP LABELS SPEAK YOUR LANGUAGE",
            "The picture-in-picture label is localized like every other control, with the same wording wherever it appears, never a hardcoded English string left behind in one surface."],
          shadow: ["SHADOWS NAME THE SOFTWARE-GLES GATE",
            "Where software GLES cannot carry shadows, the gate is named in the graphics surface with its reason, instead of shadows quietly vanishing with no explanation."],
          defects: ["SWIM POSTURE \u00b7 DEFECTS NAMED",
            "Swimming resurrected after a sit, two surfaces showing different postures, an unlocalized PiP label, and shadows dropped without a named gate are defects."],
        };

  // D1005 (mirror 775): notification count & offscreen gate — same copy as vanilla.
  const notifyGateMode = (state.notifyGate || {}).mode || "derived";
        const NOTIFYGATE_COPY = {
          derived: ["THE LIST IS THE COUNT",
            "The unread badge is derived from the notification list itself, never kept as a separate counter that can drift; a refresh that changes nothing re-announces nothing."],
          atomic: ["ONE CHANGE, WHOLE CHANGE",
            "Adding, restoring, expiring and persisting notifications happen as one locked transition, and expiry clears the agent, the list and do-not-disturb together, so the badge never shows a half-expired state."],
          offscreen: ["RELEASES READ THE EFFECTIVE VALUE",
            "On software GLES, sky reflections, water refraction and the planar mirror follow the gated effective setting, not the raw toggle, and their fallbacks are named instead of the passes quietly vanishing."],
          instancing: ["INSTANCING FALLS BACK, PRIMS STAY",
            "When the vertex-uniform cap is too small for static instancing, instancing turns off and prims render individually, instead of vanishing or drawing corrupt."],
          defects: ["NOTIFICATION COUNT & OFFSCREEN GATE \u00b7 DEFECTS NAMED",
            "A separate counter drifting from the list, a half-expired notification state, offscreen targets released on the raw setting, and instancing assumed where the cap forbids it are defects."],
        };

  // D1007 (mirror 776): effective graphics & radar elevation — same copy as vanilla.
  const effectiveGraphicsMode = (state.effectiveGraphics || {}).mode || "effective";
        const EFFECTIVEGRAPHICS_COPY = {
          effective: ["THE EFFECTIVE VALUE IS THE SETTING",
            "On software GLES, anisotropy and HDR resolve to LOW through one effective-value gate; the control shows that gated result with its reason, never the raw request as if it were live."],
          elevation: ["ELEVATION READS IN WORDS",
            "The radar elevation badge pairs its direction mark with a signed height in words and numbers, so above, level and below never depend on colour alone."],
          resident: ["A MISSING RECORD STILL HAS A NAME",
            "When a People resident record is missing, the fallback name stands in its place and @shownames is honoured, instead of a blank row or a raw key."],
          skinning: ["SKINNING AND INSTANCING GATE TOGETHER",
            "Where the device caps forbid GPU skinning or instancing, both fall back through one named gate and the surface says so, rather than avatars or prims quietly degrading."],
          defects: ["EFFECTIVE GRAPHICS & RADAR ELEVATION \u00b7 DEFECTS NAMED",
            "A raw anisotropy or HDR request shown as live on software GLES, an elevation badge carried by colour alone, a blank People row for a missing resident, and an unnamed skinning or instancing fallback are defects."],
        };

  // D1009 (mirror 778): pending applies & embedded names — same copy as vanilla.
  const pendingApplyMode = (state.pendingApply || {}).mode || "surface";
        const PENDINGAPPLY_COPY = {
          surface: ["THE SURFACE CAP IS NAMED",
            "On software GL the render surface runs capped at 720; the setting shows that cap as the live limit, so a softer image reads as a named ceiling rather than a broken quality choice."],
          notecard: ["EMBEDDED NAMES SURVIVE CRLF",
            "A notecard's embedded item names read identically whether its lines end in LF or CRLF; the name on screen is the name stored, with no stray carriage return eating its tail."],
          pending: ["PENDING IS A VISIBLE STATE",
            "Applying a grid environment over https shows pending in place — the trigger is held against a second submit and the current sky stays until the apply lands, then success or a specific error takes pending's place. Announcements are trimmed before they are shown, and a language names itself: pt-BR reads Português."],
          notice: ["A GROUP NOTICE SENDS ONCE",
            "The send guard holds while a group notice is in flight, so a double tap cannot post it twice; a failure keeps the draft in place and says why, ready to retry."],
          defects: ["PENDING APPLIES & EMBEDDED NAMES \u00b7 DEFECTS NAMED",
            "A hidden surface cap, a CRLF notecard losing an embedded name, an invisible or re-submittable pending apply, an untrimmed announcement, a language named in English instead of its autonym, and a double-sent group notice are defects."],
        };

  // D1011 (mirror 779-780): cap, cache & leave guards — same copy as vanilla.
  const capLeaveGuardMode = (state.capLeaveGuard || {}).mode || "cap";
        const CAPLEAVEGUARD_COPY = {
          cap: ["THE CAP MOVED, AND SAYS SO",
            "The software-GL render surface cap is now 480, down from 720; Settings names 480 as the live limit, so the softer image is explained by the current ceiling, never by a stale 720 label."],
          gridcache: ["DELETING A GRID WAITS FOR ITS CACHE",
            "Deleting a custom grid tracks its cache job and does not report the grid gone until that cache work is idle; the row stays in a named deleting state instead of vanishing while files are still being cleared."],
          voiceleave: ["ONLY THIS CALL CAN FINISH LEAVING",
            "Finishing a voice leave is identity-checked: a late completion from an earlier call cannot tear down the call that replaced it, and the current call's controls stay live until its own leave finishes."],
          pacing: ["SOFTWARE-GL PACING IS NAMED",
            "On software GL the surface is paced as well as capped, and that pacing is shown as a deliberate limit; a steadier, slower frame rate reads as the named mode, not as unexplained stutter."],
          defects: ["CAP, CACHE & LEAVE GUARDS \u00b7 DEFECTS NAMED",
            "A stale 720 cap label after the move to 480, a custom grid reported deleted while its cache job still runs, a late voice-leave completion closing a newer call, and unnamed software-GL pacing are defects."],
        };

  // D1013 (mirror 781): cap parity, PiP & modal race — same copy as vanilla.
  const capPipModalMode = (state.capPipModal || {}).mode || "parity";
        const CAPPIPMODAL_COPY = {
          parity: ["THE CAP AGREES EVERYWHERE IT IS NAMED",
            "Linux now caps the software-GL surface at 480 too, superseding its older 720, so every shell that names the limit names the same 480; a softer image is explained once, the same way, on each platform."],
          pip: ["PICTURE-IN-PICTURE LANDS WHERE IT WAS PLACED",
            "The iOS picture-in-picture placement is wired, so the small window opens in its placed seat instead of a default corner; where it sits is part of the design, not an accident of launch order."],
          modal: ["A NEWER MODAL WINS, AND STAYS WON",
            "When a modal preempts another, the newer one owns the screen and the persisted state follows it; the preempted modal does not come back on relaunch as if it had never been replaced."],
          staged: ["STAGED IS NOT SHIPPED, AND SAYS SO",
            "The macOS picture-in-picture, ground-sit and cap work is staged behind its gate, not landed; Settings and release notes must not claim it live until the gate clears and it actually ships."],
          defects: ["CAP PARITY, PiP & MODAL RACE \u00b7 DEFECTS NAMED",
            "A shell still naming 720 after the move to 480, picture-in-picture opening in a default seat instead of its placed one, a preempted modal resurrecting from persisted state, and staged work described as shipped are defects."],
        };

  // D1015 (mirror 782): shader warmup, PiP default & resampling — same copy as vanilla.
  const warmupResampleMode = (state.warmupResample || {}).mode || "warmup";
        const WARMUPRESAMPLE_COPY = {
          warmup: ["SOFTWARE RENDERING SKIPS THE WARMUP",
            "On a software OpenGL ES renderer the eager shader-variant warmup is skipped entirely, so a slow first frame is not made slower compiling variants that may never be drawn; Vulkan and real GPUs keep the warmup."],
          masks: ["OFF MEANS ITS VARIANTS GO TOO",
            "Where warmup does run, turning shadows off strips the shadow and VSM variant bits and turning skinning off strips the skinning bit, while reflections, fog and lighting stay as set; the warmed set matches the settings shown."],
          pipdefault: ["PICTURE-IN-PICTURE STARTS OFF",
            "Picture-in-picture is off by default and its saved setting keeps the same key and default through the placement policy, so the small window appears only after the resident turns it on."],
          resample: ["RESAMPLING ROUNDS, IT DOES NOT TRUNCATE",
            "Rescaled audio rounds to the nearest frame instead of flooring, so an exact duration keeps its last frame \u2014 480 frames at 48 kHz becomes 441 at 44.1 kHz, never 440."],
          defects: ["SHADER WARMUP, PiP DEFAULT & RESAMPLING \u00b7 DEFECTS NAMED",
            "Warming shader variants on a software renderer, warming shadow or skinning variants the settings have off, picture-in-picture appearing before it is enabled, and resampling that floors an exact duration a frame short are defects."],
        };

  // D1017 (mirror 784): inventory callbacks & PiP chip — same copy as vanilla.
  const inventoryCallbackMode = (state.inventoryCallback || {}).mode || "allocator";
        const INVENTORYCALLBACK_COPY = {
          allocator: ["ONE ALLOCATOR HANDS OUT CALLBACK IDS",
            "Every inventory callback id comes from a single allocator, so two in-flight inventory transactions can never be handed the same id and answer each other."],
          guard: ["A CALLBACK MUST MATCH ITS TRANSACTION",
            "A returning inventory callback is accepted only when its id matches the transaction still waiting for it; a stale or mismatched reply changes nothing on screen."],
          pipchip: ["THE PiP CHIP SPEAKS THE RESIDENT'S LANGUAGE",
            "The picture-in-picture chip label is localised across all eleven locales, so the small window names itself in the language the resident chose."],
          staged: ["STAGED AND SPEC-ONLY STAY LABELLED",
            "Work that is staged behind a gate or written as a specification is named that way; it is never presented as shipped until its shell actually lands it."],
          defects: ["INVENTORY CALLBACKS & PiP CHIP \u00b7 DEFECTS NAMED",
            "Duplicate callback ids from separate allocators, a stale inventory reply landing on a newer transaction, an English-only PiP chip, and staged or spec-only work described as shipped are defects."],
        };

  // D1019 (mirror 785): version roll & MCP clipboard — same copy as vanilla.
  const versionClipboardMode = (state.versionClipboard || {}).mode || "roll";
        const VERSIONCLIPBOARD_COPY = {
          roll: ["THE DISPLAY VERSION ROLLS AT 999",
            "The shown version counts 2.0.998, 2.0.999, then rolls to 2.1.0 \u2014 never 2.0.1000 \u2014 so the number a resident reads stays short and ordered."],
          clipboard: ["MCP COPY NOTICES SPEAK ELEVEN LANGUAGES",
            "Every MCP clipboard notice \u2014 what was copied and where it goes \u2014 is localised across all eleven locales, ten keys each, so copying a connection block never drops into English."],
          notice: ["ONE WHOLE SENTENCE, NEVER STITCHED",
            "Each copy notice is one whole localised sentence with the copied item substituted in, never fragments joined in English word order, and a missing translation falls back cleanly \u2014 never a raw key."],
          staged: ["STAGED AND SPEC-ONLY STAY LABELLED",
            "Linux landed the version roll; the MCP clipboard wording is staged on iOS and macOS and spec-only elsewhere that cycle \u2014 named that way, never presented as shipped."],
          defects: ["VERSION ROLL & MCP CLIPBOARD \u00b7 DEFECTS NAMED",
            "Showing 2.0.1000, an English-only copy notice, a notice stitched from fragments, a raw localisation key on screen, and staged wording described as shipped are defects."],
        };

  // D1021 (mirror 786): capability eviction & software-GLES gates — same copy as vanilla.
  const capabilityEvictionMode = (state.capabilityEviction || {}).mode || "evict";
        const CAPABILITYEVICTION_COPY = {
          evict: ["A MISSING CAPABILITY IS NOT CACHED FOREVER",
            "When a grid capability is absent, its NoCapability entry is evicted rather than kept as a permanent negative, so a later session can ask again instead of inheriting a stale no."],
          gates: ["SOFTWARE RENDERING GATES WHAT IT CANNOT DO",
            "On software GLES the mipmap and GGX paths are gated off up front, so the renderer degrades by decision instead of attempting work the software path cannot afford."],
          herd: ["EVICTION WITHOUT A RE-FETCH STORM",
            "Evicting the negative entry re-opens the question once, in order — it never turns into every surface re-asking at the same moment."],
          staged: ["LANDED, STAGED AND SPEC-ONLY STAY LABELLED",
            "Linux landed the mipmap gate; iOS and macOS staged the eviction, Apple was compile-only that cycle, and Android and Windows were spec-only — named that way, never presented as shipped."],
          defects: ["CAPABILITY EVICTION & SOFTWARE GATES · DEFECTS NAMED",
            "A permanent cached no, software GLES attempting gated mipmap or GGX work, an eviction that triggers a re-fetch storm, and staged or spec-only work described as shipped are defects."],
        };

  // D1023 (mirror 787): appearance sync superseding — same copy as vanilla.
  const appearanceSyncMode = (state.appearanceSync || {}).mode || "supersede";
        const APPEARANCESYNC_COPY = {
          supersede: ["AN IMMEDIATE SYNC SUPERSEDES THE SCHEDULED ONE",
            "When appearance changes now, the immediate sync replaces the in-flight mutation schedule instead of queueing behind it, so the newest look is the one that goes out — once."],
          epoch: ["THE EPOCH DECIDES WHAT IS STALE",
            "Every appearance sync carries its syncEpoch; work scheduled under an older epoch is stale on arrival and dropped, never applied over a newer look."],
          empty: ["NO DUPLICATE EMPTY SYNC IS SHOWN",
            "The superseded schedule leaves nothing behind to announce: no second empty sync, no flicker of the old look, and no progress shown for work that will not run."],
          staged: ["LANDED, STAGED AND QUEUED STAY LABELLED",
            "Android landed immediate-sync superseding and Linux mirrored it; macOS staged it, Windows was spec-only, and iOS was queued with no scheduler yet, though its MeshLod transient-capability eviction landed — named that way, never presented as shipped."],
          defects: ["APPEARANCE SYNC SUPERSEDING · DEFECTS NAMED",
            "A duplicate empty sync shown after superseding, a stale-epoch schedule applied over a newer look, the old appearance flickering back, and staged or queued work described as shipped are defects."],
        };

  // D1025 (mirror 788): EEP slider & local-region clipboard labels — same copy as vanilla.
  const eepClipboardMode = (state.eepClipboard || {}).mode || "slider";
        const EEPCLIPBOARD_COPY = {
          slider: ["EEP SLIDER LABELS SPEAK THE USER'S LANGUAGE",
            "The EEP slider's labels are localised as whole strings in eleven locales — thirty-four keys in all — so the control reads in the user's language, never hardcoded English stitched around a value."],
          clipboard: ["LOCAL-REGION CLIPBOARD NAMES WHAT IT COPIES",
            "Copying from the local region confirms what kind of thing was copied, in the same localised wording, so the confirmation is clear without showing the copied content itself."],
          invite: ["A SENSITIVE INVITE IS NEVER ECHOED BACK",
            "When the copied item is a sensitive invite, the notice names only that an invite was copied — the invite itself is never echoed into the confirmation, a log, or a label."],
          staged: ["LANDED, STAGED AND SPEC STAY LABELLED",
            "Android landed the EEP slider and local-region clipboard localisation and Linux mirrored it; iOS and macOS staged it, Windows was spec-only, and Apple's classified-detail identity was specced for Windows — named that way, never presented as shipped."],
          defects: ["EEP & CLIPBOARD LABELS · DEFECTS NAMED",
            "An English-only slider label, a raw localisation key, fragments concatenated in English word order, a sensitive invite echoed back, and staged or spec-only work described as shipped are defects."],
        };

  // D1027 (mirror 789): region-restart unnamed-landmark fallback — same copy as vanilla.
  const landmarkFallbackMode = (state.landmarkFallback || {}).mode || "unnamed";
        const LANDMARKFALLBACK_COPY = {
          unnamed: ["AN UNNAMED LANDMARK NEVER SHOWS AS A BLANK ROW",
            "When a region-restart evacuation landmark carries no name, its row shows a localised fallback label instead of empty space, so the destination stays readable and selectable under pressure."],
          named: ["A REAL NAME ALWAYS WINS OVER THE FALLBACK",
            "A landmark with a name shows that name, trimmed; the fallback fills only genuine absence — a whitespace-only name counts as absent, and a real name is never replaced by the generic label."],
          locale: ["THE FALLBACK LABEL SPEAKS ELEVEN LOCALES",
            "The fallback is one localised key carried in eleven locales, so an unnamed destination reads in the user's language — never hardcoded English and never the raw localisation key."],
          staged: ["LANDED, STAGED AND SPEC STAY LABELLED",
            "Android originated the unnamed-landmark fallback and iOS and Linux landed their mirrors; macOS staged it and Windows was spec-only, with the sell-land entry specced separately — named that way, never presented as shipped."],
          defects: ["UNNAMED LANDMARK FALLBACK · DEFECTS NAMED",
            "A blank evacuation row, a whitespace-only name treated as a real one, the fallback overriding a genuine name, an English-only label or raw key, and staged or spec-only work described as shipped are defects."],
        };

  // D1029 (mirror 790): shape-editor category labels — same copy as vanilla.
  const shapeCategoryLabelsMode = (state.shapeCategoryLabels || {}).mode || "categories";
        const SHAPECATEGORYLABELS_COPY = {
          categories: ["SHAPE CATEGORIES READ IN THE USER'S LANGUAGE",
            "The shape editor's nine category labels are localised keys carried in eleven locales, so chips, section heads and search all name a body region in the user's language — never hardcoded English."],
          identity: ["STABLE ENGLISH IDS SIT UNDER LOCALISED LABELS",
            "Category identity stays a stable English id while only the displayed label changes with locale, so saved shapes, search matching and cross-shell parity never depend on translated text."],
          cognate: ["A COGNATE IS A TRANSLATION, NOT A GAP",
            "Where a label is a true cognate — Torso in Spanish and Italian — showing the same word is correct localisation, not a missing translation; the key still resolves through the locale table."],
          staged: ["ONE MAPPING, LANDED AND STAGED LABELLED",
            "Android originated the labels and iOS and Linux landed their mirrors; macOS staged it and Windows holds a typed-key spec. One shared mapping serves chip, section and search — Android's duplicate eleven-versus-nine mapping is flagged for consolidation, not copied."],
          defects: ["SHAPE CATEGORY LABELS · DEFECTS NAMED",
            "A hardcoded English category, a raw localisation key, translated text used as identity, search matching only English, a second divergent mapping, and staged or spec-only work described as shipped are defects."],
        };

  // D1031 (mirror 791): movement-cluster labels — same copy as vanilla.
  const movementLabelsMode = (state.movementLabels || {}).mode || "labels";
        const MOVEMENTLABELS_COPY = {
          labels: ["FORWARD AND BACK SPEAK THE USER'S LANGUAGE",
            "D-pad forward and back carry localised accessibility labels in eleven locales, reusing the same joystick-action strings, so the spoken direction always matches the movement the key makes."],
          identity: ["STABLE IDS SIT UNDER LOCALISED DIRECTIONS",
            "The movement action id never localises; only its spoken label changes with language, so bindings, saved layouts and cross-shell parity never depend on translated text."],
          waypoint: ["A WAYPOINT LABEL IS DISPLAY, COORDINATES ARE IDENTITY",
            "The minimap waypoint label is localised display text in eleven locales; the waypoint itself is its coordinates, so renaming or translating the label never moves or duplicates the point."],
          staged: ["RTL NEVER SWAPS FORWARD AND BACK",
            "Reading direction may mirror text layout, but forward stays forward and back stays back. Android originated the labels (2a53c48f), iOS and Linux landed their mirrors, macOS staged it, and Windows holds the T3773-T3782 spec."],
          defects: ["MOVEMENT LABELS · DEFECTS NAMED",
            "Hardcoded English directions, a second divergent label set for the pad, a translated action id, a waypoint label used as identity, RTL swapping forward and back, and staged or spec-only work described as shipped are defects."],
        };

  // D1033 (mirror 792): prim-flag labels — same copy as vanilla.
  const primFlagLabelsMode = (state.primFlagLabels || {}).mode || "labels";
        const PRIMFLAGLABELS_COPY = {
          labels: ["FOUR PRIM FLAGS READ IN THE USER'S LANGUAGE",
            "Physical, Phantom, Temporary and Shadows carry localised toggle labels in eleven locales, each as a whole string with translator context, so a builder reads the flag's effect in their own language."],
          identity: ["FLAG IDS NEVER TRANSLATE",
            "The underlying prim-flag id stays stable under every localised label; only the words change, so saved builds, scripts and cross-shell parity never depend on translated text."],
          locked: ["LOCKED WAS ALREADY THERE, NOT RE-MINTED",
            "Locked was already localised before this set and is reused, not duplicated, so the five toggles read as one family from one string source. Temporary carries its own dedicated key rather than borrowing a neighbour's."],
          staged: ["SHADOWS WAITS FOR ITS MODEL ON iOS",
            "Android originated the labels (c95240b4), iOS and Linux landed their mirrors, macOS staged it, and Windows holds the T3793-T3802 spec. On iOS the Shadows label waits for the castShadows model rather than shipping ahead of the flag it names."],
          defects: ["PRIM FLAG LABELS · DEFECTS NAMED",
            "Hardcoded English flag names, a raw localisation key shown to the builder, a translated flag id, a second Locked string, a Shadows label with no flag behind it, and staged or spec-only work described as shipped are defects."],
        };

  // D1035 (mirror 793): bug-report notices + environment gate — same copy as vanilla.
  const bugReportEepMode = (state.bugReportEep || {}).mode || "notices";
        const BUGREPORTEEP_COPY = {
          notices: ["THIRTEEN BUG-REPORT NOTICES SPEAK THE USER'S LANGUAGE",
            "Thirteen bug-report status notices read in the user's language in eleven locales from one string source, announced politely as short status text, so sending a report never switches language mid-flow."],
          gate: ["ENVIRONMENT FETCHES STAY ENCRYPTED OR LOCAL",
            "The ExtEnvironment capability is fetched only over https, or over loopback for a local grid; a remote clear-text address is refused before any fetch, in plain words, never by silently falling back to http."],
          loopback: ["LOOPBACK IS THE ONE CLEAR-TEXT EXCEPTION, BLANK STAYS SILENT",
            "Plain http survives only on loopback, the local OpenSim case; addresses and status text are trimmed first, and a blank status is suppressed rather than announced as an empty live region."],
          staged: ["WHERE EACH SHELL STANDS",
            "Android originated both pieces (175d781e, 678987b5); iOS and Linux landed their mirrors, macOS staged the environment gate with the notice wording queued, and Windows already held the environment facet in its c778 spec."],
          defects: ["BUG-REPORT NOTICES AND ENVIRONMENT GATE · DEFECTS NAMED",
            "Hardcoded English status notices, a second divergent notice set, a remote clear-text environment fetch, a silent http fallback, loopback treated as remote, a blank announcement, and staged or spec-only work described as shipped are defects."],
        };

  // D1037 (mirror 794): canonical badge + clipboard labels — same copy as vanilla.
  const canonicalBadgeMode = (state.canonicalBadge || {}).mode || "badge";
        const CANONICALBADGE_COPY = {
          badge: ["THE CANONICAL BADGE SPEAKS THE USER'S LANGUAGE",
            "One canonical badge string reads in the user's language in eleven locales from a single string source, so the badge never mixes languages or drifts between surfaces."],
          labels: ["FOUR CLIPBOARD LABELS, ONE SOURCE",
            "The four clipboard labels read in the user's language in eleven locales from that same source; copying names what was copied in plain words, the same way everywhere."],
          payload: ["THE COPIED PAYLOAD NEVER TRANSLATES",
            "What lands on the clipboard stays exactly what the user chose: the payload is never localised, rewritten, or announced aloud; only its label speaks."],
          staged: ["WHERE EACH SHELL STANDS",
            "Android originated both pieces (2b85f794); iOS landed the canonical badge with clipboard labels staying Android-only there, Linux landed its mirror, macOS staged the clipboard labels, and Windows held a sculpt-downsample spec this cycle."],
          defects: ["CANONICAL BADGE AND CLIPBOARD LABELS · DEFECTS NAMED",
            "A second badge wording, hardcoded clipboard labels, a divergent label set, a localised or announced payload, and staged or spec-only work described as shipped are defects."],
        };

  // D1039 (mirror 795): outfit copy rollback — same copy as vanilla.
  const outfitCopyMode = (state.outfitCopy || {}).mode || "typing";
        const OUTFITCOPY_COPY = {
          typing: ["AN OUTFIT FOLDER IS TYPED, NOT GUESSED",
            "A copied outfit folder carries its FT_OUTFIT type (47) from creation, so every shell recognises it as an outfit by type, never by name or by what happens to be inside."],
          total: ["TOTAL FAILURE PURGES, THEN REMOVES",
            "When an outfit copy fails outright, the half-made folder is purged first and then removed, and the original failure is the error shown — cleanup never replaces it with its own."],
          partial: ["PARTIAL SUCCESS KEEPS WHAT LANDED",
            "If some items copied, the folder stays with what landed and the shortfall is named plainly; cancelling a copy stops it as a cancellation, never dressed up as a failure or a success."],
          staged: ["WHERE EACH SHELL STANDS",
            "Android originated the rollback (1aa7509a); Linux landed its mirror, iOS and macOS staged theirs, and Windows held the T3853–T3862 spec this cycle."],
          defects: ["OUTFIT COPY ROLLBACK · DEFECTS NAMED",
            "An untyped outfit folder, a total failure that leaves the folder behind, cleanup masking the original error, partial success purged as if nothing landed, cancellation swallowed, and staged or spec-only work described as shipped are defects."],
        };

  // D1041 (mirror 796): parcel stream trust + avatar reveal — same copy as vanilla.
  const parcelStreamMode = (state.parcelStream || {}).mode || "public";
        const PARCELSTREAM_COPY = {
          public: ["PUBLIC STREAMS STILL PLAY",
            "Parcel music and media may arrive over plain http from a public, non-grid host — the SHOUTcast and Icecast stations parcels actually use keep playing."],
          refused: ["GRID AND PRIVATE ADDRESSES NEVER GO CLEARTEXT",
            "Plain http to a trusted grid host, a loopback address or a private address is refused outright, with a neutral permanent error — login and credential traffic never shares the parcel stream's looser rule."],
          redirect: ["EVERY REDIRECT IS CHECKED AGAIN",
            "The guard runs on the first request and on every redirect after it, and an https stream may never be downgraded to http along the way."],
          avatar: ["A LOADING AVATAR IS NEVER FROZEN AS A BLOB",
            "While any avatar is LOADING or REVEALING the draw list rebuilds instead of retaining, so a silhouette placeholder is never kept as the final picture; retaining resumes once everyone is READY."],
          defects: ["PARCEL STREAM TRUST · DEFECTS NAMED",
            "Cleartext to a grid, loopback or private host, a redirect that skips the check, an https-to-http downgrade, a retained silhouette blob, and staged or spec-only work described as shipped are defects."],
        };

  // D1043 (mirror 797): composer assist — same copy as vanilla.
  const composerAssistMode = (state.composerAssist || {}).mode || "history";
        const COMPOSERASSIST_COPY = {
          history: ["HISTORY STAYS WITH ITS THREAD",
            "Sent lines can be recalled in the thread that sent them, newest first, up to fifty per thread — recall never reaches into another conversation, and stepping back past the newest line returns the draft you were writing."],
          mention: ["MENTIONS OFFER EIGHT, NEVER A WALL",
            "Typing @ offers at most eight name completions drawn from a bounded pool of forty-eight, so the list stays scannable above the composer and never buries the conversation it is helping."],
          locales: ["THE HELP SPEAKS YOUR LANGUAGE",
            "History and mention labels read in the user's language across eleven locales from one source; the name inserted into the message is the name itself, never translated or rewritten."],
          privacy: ["NO SUGGESTION, NO CHANGE",
            "When nothing matches, the composer is left exactly as typed — no placeholder row, no stolen focus; dismissing a suggestion list never alters the draft, and the chosen row is announced before it is inserted."],
          defects: ["COMPOSER ASSIST · DEFECTS NAMED",
            "History leaking across threads, an uncapped recall or suggestion list, focus stolen by an empty list, a translated or rewritten inserted name, hardcoded-English labels, and staged or spec-only work described as shipped are defects."],
        };

  // D1045 (mirror 798): BiDi isolates + recorder words — same copy as vanilla.
  const bidiRecorderMode = (state.bidiRecorder || {}).mode || "isolates";
        const BIDIRECORDER_COPY = {
          isolates: ["NAMES KEEP THEIR OWN DIRECTION",
            "A name, number or link dropped into Arabic or other right-to-left text is wrapped in a BiDi isolate, so its punctuation and digits stay attached to it instead of jumping to the wrong end of the line."],
          direction: ["THE LINE FOLLOWS ITS LANGUAGE",
            "Right-to-left text aligns and reads right-to-left, while controls that mean forward and back keep their meaning — mirroring the words never swaps what a button does."],
          recorder: ["RECORDER ERRORS SPEAK PLAINLY",
            "Thirteen recorder-error notices read in the user's language across eleven locales from one source, naming what failed in plain words instead of surfacing a raw code or hardcoded English."],
          queued: ["QUEUED IS NOT SHIPPED",
            "Composer history landed on Linux and is staged on iOS with a Windows spec; creation-date, planar-UV HUD and parcel-video wording stay queued contracts, named as queued until a shell actually carries them."],
          defects: ["BIDI + RECORDER · DEFECTS NAMED",
            "An unisolated name reordering its neighbours, an isolate wrapped twice, direction mirroring that swaps forward and back, hardcoded-English recorder errors, and staged or queued work described as shipped are defects."],
        };

  // D1047 (mirror 799): RLVa/Lovense guard labels — same copy as vanilla.
  const guardLabelsMode = (state.guardLabels || {}).mode || "labels";
        const GUARDLABELS_COPY = {
          labels: ["GUARD LABELS SPEAK YOUR LANGUAGE",
            "Twenty RLVa and Lovense guard labels read in the user's language across eleven locales from one source, so a restriction or device state is never announced in hardcoded English."],
          consent: ["CONSENT IS OPT-IN AND GRANULAR",
            "Guard control starts only when the user opts in, and each restriction or device permission is granted on its own — agreeing to one never silently agrees to the rest."],
          override: ["STOP IS ALWAYS REACHABLE",
            "The user can stop, override or clear guard control at any point, in the same language as the labels that set it, and withdrawal takes effect immediately without penalty."],
          staged: ["STAGED IS NOT SHIPPED",
            "Android extracted the twenty-label contract, macOS staged it and Windows carries a spec; a shell is only described as carrying these labels once it actually renders them."],
          defects: ["GUARD LABELS · DEFECTS NAMED",
            "Hardcoded-English guard labels, an English fallback in another locale, blanket consent, a hidden or hard-to-reach stop, invisible control, and staged or spec-only work described as shipped are defects."],
        };

  // D1049 (mirror 800): estate tools labels — same copy as vanilla.
  const estateToolsMode = (state.estateTools || {}).mode || "labels";
        const ESTATETOOLS_COPY = {
          labels: ["ESTATE TOOLS SPEAK YOUR LANGUAGE",
            "Sixteen estate-tool labels read in the user's language across eleven locales from one source, so managing land never falls back to hardcoded English."],
          kinds: ["TOOL KINDS STAY TYPED",
            "Each estate tool keeps a typed kind under its translated label; the label is for reading, never parsed back to decide what the tool does."],
          fallback: ["MANAGER FALLBACK STAYS VISIBLE",
            "When the estate manager path is unavailable, the fallback is named where the user can see it — never a silent switch, a silent success, or a silent English label."],
          staged: ["LANDED, STAGED, SPEC — NAMED AS SUCH",
            "Android extracted the sixteen-label contract, Linux landed its policy, macOS staged it and Windows carries a spec; each shell is described only by what it actually renders."],
          defects: ["ESTATE TOOLS · DEFECTS NAMED",
            "Hardcoded-English estate labels, a missing locale quietly reading English, a translated label parsed as a tool kind, a hidden manager fallback, and staged or spec-only work described as shipped are defects."],
        };

  // D1051 (mirror 801): slash command + voice badge — same copy as vanilla.
  const slashVoiceMode = (state.slashVoice || {}).mode || "slash";
        const SLASHVOICE_COPY = {
          slash: ["SLASH COMMANDS ANSWER IN YOUR LANGUAGE",
            "Twenty-three slash-command status and error messages read in the user's language across eleven locales from one source, so a command never succeeds or fails in hardcoded English."],
          voice: ["ONE VOICE STATE, SEEN AND SPOKEN",
            "The voice-mixer badge and its TalkBack description come from the same state, so what sighted users see is exactly what screen-reader users hear."],
          precedence: ["MUTED OUTRANKS SPEAKING",
            "When states overlap, muted wins over speaking and speaking wins over silent, so a muted person never flashes as talking."],
          staged: ["LANDED, STAGED, SPEC — NAMED AS SUCH",
            "Android extracted both contracts, Linux and iOS landed the voice state, macOS staged the slash words and Windows carries the voice spec; each shell is described only by what it actually renders."],
          defects: ["SLASH + VOICE · DEFECTS NAMED",
            "Hardcoded-English slash status or errors, an English fallback in another locale, a badge that disagrees with its spoken description, speaking shown over muted, a hardcoded Auto-Pilot label, and staged or spec-only work described as shipped are defects."],
        };

  // D1053 (mirror 802): shared media + object detail — same copy as vanilla.
  const sharedObjectMode = (state.sharedObject || {}).mode || "media";
        const SHAREDOBJECT_COPY = {
          media: ["SHARED MEDIA STATE READS PLAINLY",
            "Eight shared-media state and detail messages read in the user's language across eleven locales, so a parcel stream or media face never reports itself in hardcoded English."],
          object: ["OBJECT DETAIL NAMES WHAT IT SHOWS",
            "Nineteen object-detail and trait labels read in the user's language across eleven locales, with each trait kept as a typed value under its translated name."],
          source: ["ONE SOURCE FOR STATE AND TRAIT",
            "Badge, detail line and spoken description resolve from the same state or trait identity, never by parsing a translated label back into meaning."],
          staged: ["EXTRACTED, SPEC — NAMED AS SUCH",
            "Android extracted both label sets and Windows carries the object-detail spec; no shell is described as rendering words it has not landed yet."],
          defects: ["SHARED MEDIA + OBJECT · DEFECTS NAMED",
            "Hardcoded-English media state, an English fallback in another locale, a trait parsed from its translated label, badge and detail disagreeing, and spec-only work described as shipped are defects."],
        };

  // D1055 (mirror 803): geometry kind + permission mask — same copy as vanilla.
  const geometryPermMode = (state.geometryPerm || {}).mode || "kind";
        const GEOMETRYPERM_COPY = {
          kind: ["GEOMETRY KIND NAMES THE SHAPE",
            "Seven object geometry-kind and permission-mask labels read in the user's language across eleven locales, with the kind chosen by one precedence order every shell shares."],
          perm: ["PERMISSION BITS STAY BITS",
            "Each permission bit is read on its own from the mask, so a granted right is never inferred from another right or from the object's kind."],
          source: ["ONE MASK, ONE MEANING",
            "Badge, detail line and spoken description resolve from the same kind identity and permission mask, never by parsing a translated label back into meaning."],
          staged: ["EXTRACTED, SPEC — NAMED AS SUCH",
            "Android extracted the geometry-kind and permission-mask labels and Windows carries the geometry/perm spec; no shell is described as rendering words it has not landed yet."],
          defects: ["GEOMETRY + PERM · DEFECTS NAMED",
            "Hardcoded-English kind or permission words, an English fallback in another locale, kind precedence reordered per shell, a permission inferred from a label, and spec-only work described as shipped are defects."],
        };

  // D1057 (mirror 804): experiences trust + labels — same copy as vanilla.
  const experiencesTrustMode = (state.experiencesTrust || {}).mode || "trust";
        const EXPERIENCESTRUST_COPY = {
          trust: ["TRUST STATE SAYS WHY",
            "Region experiences read as trusted, allowed or blocked from one trust identity, and a blocked experience names why it is blocked and where that can change, never a silent refusal."],
          labels: ["CHAT-LOG AND POSER WORDS, ONE SOURCE",
            "Chat-log and poser/sell-land labels resolve from a single label source in the reader's language, so the tab, the detail line and the spoken name cannot drift apart."],
          source: ["ONE IDENTITY, EVERY SURFACE",
            "Badge, tab, detail and spoken description resolve from the same experience identity and trust state, never by parsing a translated label back into meaning."],
          staged: ["LANDED, STAGED, SPEC — NAMED AS SUCH",
            "Android carries the Experiences tabs and the chat-log and poser/sell-land work, Linux landed the poser slice, iOS staged the chat-log labels, and Windows carries the poser/sell-land spec; no shell is described as rendering what it has not landed yet."],
          defects: ["EXPERIENCES + LABELS · DEFECTS NAMED",
            "A blocked experience with no reason or recovery path, trust inferred from a label, chat-log or poser words hardcoded in English or falling back silently, badge and detail disagreeing, and spec-only work described as shipped are defects."],
        };

  // D1059 (mirror 805): grid-splash + experiences tabs — same copy as vanilla.
  const gridSplashTabsMode = (state.gridSplashTabs || {}).mode || "splash";
        const GRIDSPLASHTABS_COPY = {
          splash: ["SPLASH WORDS FOLLOW THE READER",
            "Three grid-splash endpoint messages read in the reader's language across eleven locales, so the first screen names its grid endpoint the same way settings does."],
          tabs: ["EXPERIENCE TABS, ONE POLICY",
            "Eighteen Experiences-tab labels read in the reader's language across eleven locales under one tab policy, so tab order and names do not change by shell."],
          source: ["KEYED, NOT COPIED",
            "Tab, detail and spoken name resolve from the same tab identity and message key, never by parsing a translated label back; a missing locale is named, never silently English."],
          staged: ["WHO HAS WHAT, PLAINLY",
            "Android and Linux carry the grid-splash words, iOS landed the Experiences tabs, macOS staged them, and Windows carries the splash spec; no shell is described as rendering what it has not landed yet."],
          defects: ["SPLASH + TABS · DEFECTS NAMED",
            "Hardcoded-English splash or tab words, a silent English fallback, tab identity parsed from a label, per-shell tab order drift, and spec-only or staged work described as shipped are defects."],
        };

  // D1061 (mirror 806): experiences caps-settling + parcel stream — same copy as vanilla.
  const experiencesSettleMode = (state.experiencesSettle || {}).mode || "settle";
        const EXPERIENCESSETTLE_COPY = {
          settle: ["WAIT FOR CAPS TO SETTLE",
            "Experiences actions stay in a named settling state until the capability set arrives whole; a half-loaded set never reads as blocked or allowed."],
          parcel: ["PARCEL STREAM SAYS WHERE IT IS",
            "Six parcel-stream status messages read in the reader's language across eleven locales, so loading, ready and failed are told apart in words, not just colour."],
          source: ["ONE STATE, EVERY SURFACE",
            "Badge, detail and spoken status resolve from the same settling identity and stream key, never parsed back from a translated label; a missing locale is named."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries caps-settling and the parcel-stream words, Linux landed chat-log labels, iOS staged then landed parcel-stream status, macOS staged the anim-pack line, and Windows carries the await-settled spec."],
          defects: ["SETTLING · DEFECTS NAMED",
            "Acting on half-settled caps, a settling state shown as blocked, hardcoded-English stream words, a silent fallback, label-parsed state, and staged or spec work described as shipped are defects."],
        };

  // D1063 (mirror 807): density-token ratchet + error fallback — same copy as vanilla.
  const densityFallbackMode = (state.densityFallback || {}).mode || "density";
        const DENSITYFALLBACK_COPY = {
          density: ["DENSITY TOKENS, NAMED AT THE CALL",
            "Density comes from a named semantic token chosen at each call site, never a raw spacing value copied in; the ratchet guardrail only tightens, so new literals cannot slip back in."],
          fallback: ["ERROR FALLBACK KEEPS ITS SOURCE",
            "Three error-fallback messages read in the reader's language across eleven locales; a surface that shows upstream words keeps them verbatim, a localized-only surface never leaks them, and a cancellation stays silent."],
          source: ["ONE RULE PER SURFACE",
            "Badge, detail and spoken status resolve from the token identity and the message key, never parsed back from a rendered label or a raw number; a missing locale is named."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the density ratchet and the error-fallback words, Linux landed the same, macOS staged it, Windows carries the spec, and iOS revalidated its parcel-stream stage under lock that cycle."],
          defects: ["DENSITY · DEFECTS NAMED",
            "Raw density literals, a guardrail loosened to make a build pass, upstream text rewritten as if local, English leaking onto a localized-only surface, a cancellation announced as an error, and staged or spec work described as shipped are defects."],
        };

  // D1065 (mirror 808): buy-land validation \u2014 same copy as vanilla.
  const buyLandValidationMode = (state.buyLandValidation || {}).mode || "validation";
        const BUYLANDVALIDATION_COPY = {
          validation: ["BUY LAND, CHECKED IN YOUR LANGUAGE",
            "Eleven buy-land validation messages read in the reader's language across eleven locales, so a purchase that cannot go through says why before any money moves."],
          spoken: ["THE BLOCK IS ANNOUNCED, NOT JUST SHOWN",
            "The validation result lands in a status region that exists before it changes: guidance stays polite, a hard block is assertive, and focus never jumps to the message."],
          source: ["ONE KEY BEHIND EVERY WORDING",
            "Badge, detail and spoken status resolve from the validation message key, never parsed back from a rendered label; a missing locale is named, not silently English."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the buy-land words and Linux landed the same policy; iOS and macOS staged their label sets, Windows had already specced buy-land and advanced anims.pack that cycle, and Apple was internal only."],
          defects: ["BUY LAND · DEFECTS NAMED",
            "Hardcoded-English validation, a block shown by colour alone, a silent failure, focus stolen by an alert, and staged or spec work described as shipped are defects."],
        };

  // D1067 (mirror 809): AO reconnect race + clipboard root — same copy as vanilla.
  const aoReconnectMode = (state.aoReconnect || {}).mode || "race";
        const AORECONNECT_COPY = {
          race: ["THE NEWEST RECONNECT OWNS THE AO",
            "When an AO reconnect is superseded — a grid switch or a newer reconnect arrives first — the stale cleanup must not tear down the live session: each attempt carries a generation token, and only the current generation may clean up or revalidate."],
          clipboard: ["THE CLIPBOARD ROOT READS IN YOUR LANGUAGE",
            "The clipboard root label resolves from its message key in the reader's language, so the top of the clipboard tree never falls back to a hardcoded English name."],
          source: ["ONE TOKEN, ONE KEY",
            "Reconnect state resolves from the generation token and clipboard wording from its label key, never parsed back from rendered text or guessed from timing order; a missing locale is named, not silently English."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the AO race fix and the clipboard root words and Linux landed the clipboard root; macOS staged its labels, Windows specced the pair that cycle, and iOS landed the earlier parcel-stream facet — named as such."],
          defects: ["RECONNECT · DEFECTS NAMED",
            "Stale cleanup killing a live AO, grid-switch revalidation racing a newer attempt, ordering guessed from timing instead of a generation token, a hardcoded clipboard root, and staged or spec work described as shipped are defects."],
        };

  // D1069 (mirror 810): bug-report upload summaries + parcel-audio — same copy as vanilla.
  const uploadSummaryMode = (state.uploadSummary || {}).mode || "summary";
        const UPLOADSUMMARY_COPY = {
          summary: ["EVERY UPLOAD OUTCOME SPEAKS YOUR LANGUAGE",
            "All sixteen bug-report upload summaries — queued, sent, partial, auth-rejected, oversized, secret-rejected, capture-failed — resolve from message keys in all eleven locales, with counts, fingerprints and HTTP codes as typed placeholders, never concatenated English."],
          plurals: ["ONE REPORT, MANY REPORTS — COUNTED PROPERLY",
            "One and many variants are distinct and each count pluralizes on its own; 'report(s)' is a defect, and a summary stored as message-id plus args re-localizes at render when the in-app language changes instead of freezing at creation."],
          parcel: ["PARCEL AUDIO IS RE-CHECKED AT PLAYBACK",
            "Cleartext parcel audio is checked again when playback starts, not only when the parcel is entered: http from a non-local source without parcel-media permission is blocked, torn down and its metadata cleared, while a local OpenSim stays exempt; the blocked reason reads in the reader's language."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the sixteen upload keys and Linux landed the upload labels, macOS staged its labels, iOS staged the earlier AO-race policy and Apple landed the parcel-audio re-check; Windows specced the cleartext pair that cycle — named as such."],
          defects: ["UPLOAD · DEFECTS NAMED",
            "Hardcoded English summaries, 'report(s)' quantity-blind plurals, a summary frozen in the old language, logs localized instead of locale-stable, resolving through system locale instead of the in-app override, and staged or spec work described as shipped are defects."],
        };

  // D1071 (mirror 811): bug-report notices + voice radar — same copy as vanilla.
  const noticeRadarMode = (state.noticeRadar || {}).mode || "notices";
        const NOTICERADAR_COPY = {
          notices: ["EIGHT NOTICES, ELEVEN LANGUAGES",
            "All eight bug-report notices resolve from message keys in all eleven locales, with counts and codes as typed placeholders in one whole sentence — never fragments glued around a number, and never 'item(s)'."],
          radar: ["A VOICE BLIP YOU CAN READ",
            "Voice on the sound radar paints a blip whose label names the speaker and whose fade follows one shared decay, so a glance tells who is talking and how recently — the blip never speaks by colour alone."],
          payload: ["THE NOTICE TRANSLATES, THE PAYLOAD DOESN'T",
            "What the reader sees localizes; the diagnostic payload underneath stays locale-stable, so support reads the same codes and fingerprints whatever language the notice was shown in."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the eight notice keys, Linux landed the notice labels and Apple landed the voice-radar blips; iOS staged its notice labels, macOS staged the earlier clipboard-root facet, and Windows specced the voice radar that cycle — named as such."],
          defects: ["NOTICES · DEFECTS NAMED",
            "Hardcoded English notices, 'item(s)' quantity-blind plurals, sentence fragments concatenated around a count, a diagnostic payload that changes with language, a radar blip with no label or a private decay, and staged or spec work described as shipped are defects."],
        };

  // D1073 (mirror 812): bug-report titles + camera mode — same copy as vanilla.
  const titleCameraMode = (state.titleCamera || {}).mode || "titles";
        const TITLECAMERA_COPY = {
          titles: ["TWELVE TITLES, ELEVEN LANGUAGES",
            "All twelve bug-report dialog titles resolve from message keys in all eleven locales, so the first words a reporter reads name the dialog in their own language — never a hardcoded English heading over a translated body."],
          camera: ["ONE DOOR FOR CAMERA MODE",
            "Camera mode changes go through one named selection entry point, so the rig, its label and its saved state can never disagree about which mode is live — no side door flips the camera behind the label's back."],
          context: ["A TITLE CARRIES ITS CONTEXT",
            "Each title key carries translator context and room to grow: a longer translation or a right-to-left reading order wraps instead of clipping, because a title squeezed to English width is a title half-read."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the twelve title keys and the camera selection entry point, and Linux landed the title labels; iOS staged its title labels that cycle, and Windows specced camera mode selection — named as such."],
          defects: ["TITLES · DEFECTS NAMED",
            "A hardcoded English dialog title, a title key with no translator context, a fixed-width heading that clips longer or right-to-left text, a camera mode flipped outside the one selection entry point, and staged or spec work described as shipped are defects."],
        };

  // D1075 (mirror 813): cache-operation status + plurals — same copy as vanilla.
  const cacheStatusMode = (state.cacheStatus || {}).mode || "status";
        const CACHESTATUS_COPY = {
          status: ["TWENTY CACHE OUTCOMES, ELEVEN LANGUAGES",
            "All twenty cache-operation status labels resolve from message keys in all eleven locales, so clearing, skipping or keeping a cache bucket reports what happened in the reader's language — never an English outcome over a translated screen."],
          distinct: ["ALREADY IS NOT SKIPPED",
            "Already-done and skipped stay distinct outcomes: one says the work was already finished, the other says it was deliberately not run, and collapsing them hides whether anything changed."],
          plural: ["COUNTS PLURALIZE BY RULE, NOT BY (S)",
            "A count picks its wording through the locale's plural rules, with the bucket name itself localized — no '(s)' shorthand and no English bucket label glued into a translated sentence."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the twenty cache labels and the plural rules, and Linux landed the cache-operation labels; macOS staged its cache labels that cycle, iOS landed its earlier title subset, and Windows specced cache operation T4303–T4312 — named as such."],
          defects: ["CACHE STATUS · DEFECTS NAMED",
            "A hardcoded English cache outcome, already-done merged into skipped, an '(s)' plural, an unlocalized bucket name inside a translated sentence, and staged or spec work described as shipped are defects."],
        };

  // D1077 (mirror 814): login-failure + local-region — same copy as vanilla.
  const loginRegionMode = (state.loginRegion || {}).mode || "login";
        const LOGINREGION_COPY = {
          login: ["FOUR LOGIN FAILURES, ELEVEN LANGUAGES",
            "Four login-failure labels resolve from message keys in all eleven locales, so a refused sign-in names its typed reason in the reader's language — the raw exception text is never the headline."],
          region: ["LOCAL REGION STARTS IN WORDS",
            "Three local-region start labels speak the reader's language too, so starting your own region reports ready, waiting or failed as a plain outcome, not a frozen English string captured at build time."],
          recovery: ["RESTORE OR CLEAR STAYS YOUR CALL",
            "A failed login or region start leaves restore and clear enabled and distinct: retrying keeps what you typed and saved, clearing is a separate deliberate act, and any timeout count pluralizes by the locale's rules."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries both label sets and Linux landed the local-region labels; iOS and macOS staged the login-failure labels that cycle, and Windows specced local region T4333–T4342 — named as such, not shipped."],
          defects: ["LOGIN + REGION · DEFECTS NAMED",
            "A raw exception as the primary message, a frozen English failure string, a timeout count with '(s)' shorthand, restore silently clearing saved input, and staged or spec work described as shipped are defects."],
        };

  // D1079 (mirror 815): capture + mic + links — same copy as vanilla.
  const captureMicMode = (state.captureMic || {}).mode || "capture";
        const CAPTUREMIC_COPY = {
          capture: ["CAPTURE FAILS OUT LOUD, IN YOUR LANGUAGE",
            "Seventeen capture and local-texture labels resolve in eleven locales, so a failed snapshot or texture pick says what happened and what survived — never a silent dismiss."],
          mic: ["MIC STARTS WITHOUT TRAPPING YOU",
            "Microphone start is asynchronous with a bounded wait: busy is a stated state with a way out, and a recording is never discarded without telling you."],
          links: ["WEB LINKS + TRAVELLER SPEAK YOUR LANGUAGE",
            "Two web-link and Traveller labels resolve in eleven locales, so opening a link or naming the Traveller surface reads in the reader's language, not frozen English."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the capture, mic and link work; iOS and Linux landed the web-link/Traveller labels, macOS staged seventeen capture-dialog labels, and Windows specced the local-texture picker T4353–T4362 — named as such, not shipped."],
          defects: ["CAPTURE + MIC · DEFECTS NAMED",
            "A PNG failure that dismisses silently, a raw error message as the headline, a recording discarded without notice, a busy state with no exit, a duplicate removed notice, and staged or spec work described as shipped are defects."],
        };

  // D1081 (mirror 816): PiP announcement + plurals — same copy as vanilla.
  const pipAnnounceMode = (state.pipAnnounce || {}).mode || "pip";
        const PIPANNOUNCE_COPY = {
          pip: ["MINI-WINDOW MOVES ARE SPOKEN, POLITELY",
            "Two picture-in-picture labels resolve in eleven locales; entering or leaving the mini-window is announced once, politely, at the transition itself — never assertively, never on every resize — in the language current at that moment, then cleared so the next move speaks fresh."],
          plurals: ["COUNTS PLURALIZE BY RULE, NOT BY (S)",
            "A count picks its wording through the locale's plural rules, so one item and many items each read correctly in every language — the '(s)' shorthand never reaches the reader."],
          ellipsis: ["LOADING LABELS END WITH ONE ELLIPSIS…",
            "A loading label trails a single ellipsis character, not three typed dots, so it reads as one pause to eye and screen reader alike and never wraps mid-thought."],
          staged: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the PiP announcement and the plurals/ellipsis pass; Linux landed the PiP announcement, iOS and macOS staged theirs, and Windows specced the mic facet T4383–T4392 — named as such, not shipped."],
          defects: ["PIP + PLURALS · DEFECTS NAMED",
            "An assertive interruption for a routine window move, an announcement on every frame or resize, a locale captured before the transition, a live region never cleared so the repeat is swallowed, '(s)' plurals, three-dot loading labels, and staged or spec work described as shipped are defects."],
        };

  // D1083 (mirror 817): plural census + link labels — same copy as vanilla.
  const pluralCensusMode = (state.pluralCensus || {}).mode || "census";
        const PLURALCENSUS_COPY = {
          census: ["EVERY (S) IS COUNTED BEFORE IT IS FIXED",
            "The census found exactly five '(s)' strings and no three-dot loading labels: two are seconds units that stay, three are genuine plurals queued for conversion in eleven locales — nothing is fixed by guesswork."],
          keep: ["A UNIT IS NOT A PLURAL",
            "A seconds unit keeps its short form because it names a measure, not a count; only strings whose wording changes with the number go through the locale's plural rules."],
          shells: ["LANDED, STAGED, QUEUED — NAMED",
            "Linux landed the plural/ellipsis policy; iOS staged five plural and six ellipsis labels in eleven locales, macOS staged six ellipsis labels with four plural keys still to come, and Android's three conversions wait behind held landings."],
          links: ["LINK LABELS SPEAK BEFORE THEY SHIP",
            "Windows specced its web-link and Traveller labels T4403–T4412 as a named spec, so the wording is reviewed in eleven locales before any shell calls it shipped."],
          defects: ["PLURAL CENSUS · DEFECTS NAMED",
            "Converting a unit as if it were a plural, leaving a genuine '(s)' uncounted, a three-dot loading label, a dormant announcement callback described as live, and staged or spec work described as shipped are defects."],
        };

  // D1085 (mirror 818): privacy shield redacted spoken — same copy as vanilla.
  const privacyShieldMode = (state.privacyShield || {}).mode || "shield";
        const PRIVACYSHIELD_COPY = {
          shield: ["THE SHIELD SPEAKS WITHOUT NAMING",
            "With Privacy Shield on, a spoken alert says only that something private arrived — four labels in eleven locales, resolved for each alert at the moment it speaks, never carrying the sender, the message body or any secret."],
          channels: ["EVERY CHANNEL KEEPS THE SAME SECRET",
            "The redaction is per channel, not per screen: voice, lock-screen and in-app spoken notices all drop sender and content the same way, so no surface leaks what another one hid."],
          shells: ["LANDED, STAGED, SPEC — NAMED",
            "Android originated the four-by-eleven labels, Linux landed the policy, iOS landed its stage a cycle later with no shield seam yet, macOS staged its labels, and Windows specced a plural-aware completeness gate T4433–T4442."],
          gate: ["A GATE THAT COUNTS PLURALS TOO",
            "Windows' completeness gate checks every locale has all four shield labels and that plural forms resolve by rule — a missing translation falls back cleanly instead of speaking a raw key."],
          defects: ["PRIVACY SHIELD · DEFECTS NAMED",
            "Speaking a sender, body or secret under the shield, resolving the wording once instead of per alert, one channel redacting while another leaks, a raw key spoken aloud, and staged or spec work described as shipped are defects."],
        };

  // D1087 (mirror 819): mic progress, wardrobe picker + brand labels — same copy as vanilla.
  const micPickerLabelsMode = (state.micPickerLabels || {}).mode || "mic";
        const MICPICKERLABELS_COPY = {
          mic: ["THE MIC NEVER WAITS ON THE SCREEN",
            "Capture and playback progress post to the UI thread without blocking, and a post that lands after stop is dropped by the still-recording flag — a stalled screen can no longer wedge recording past a focus-loss stop."],
          picker: ["THE WARDROBE PICKER ANSWERS ONCE, CURRENTLY",
            "Each filter run claims a generation up front and finishes even when worn-state changes re-emit; only the newest generation may publish, so the first result is never starved by repeated cancel-and-requeue."],
          labels: ["THE BRAND SPEAKS ITS NAME IN EVERY LOCALE",
            "Logo, crystal loader and teleport hero carry screen-reader descriptions in eleven locales — 'Linkpoint logo', 'Loading', 'Teleport transition progress' — with decorative images staying silent and custom descriptions passing through."],
          shells: ["LANDED, MIRRORED, OWED — NAMED",
            "Android originated all three fixes (b6db794e, 0b4b2cfd, c21e085e); iOS already carries the logo descriptions and the timeout plurals, and the other shells owe the mic post, the picker guard and the crystal labels."],
          defects: ["MIC, PICKER + LABELS · DEFECTS NAMED",
            "Blocking the capture loop on the UI thread, publishing a stale filter generation, last-writer-wins picker results, a hard-coded English brand description, and a decorative image announcing itself are defects."],
        };

  // D1089 (mirror 820): timeout plurals, Traveller fallback + Linux mic — same copy as vanilla.
  const timeoutTravellerMode = (state.timeoutTraveller || {}).mode || "plural";
        const TIMEOUTTRAVELLER_COPY = {
          plural: ["THE TIMEOUT COUNT CHOOSES ITS FORM AT THE CALL SITE",
            "The repaired call sites pass a plural resource, not a plain string: the selector count stays an Int for choosing the form while the formatted value stays a Long, changed together so a timeout never prints a raw key, a truncated count, or a hand-made (s)."],
          traveller: ["A MISSING TRAVELLER LABEL FALLS BACK, NOT BLANK",
            "The Traveller fallback covers one label in eleven locales: when a locale has no Traveller wording yet, the reader gets the default-language label instead of an empty row or a raw key, and the gap stays countable."],
          mic: ["THE MIC POST LANDS ON LINUX TOO",
            "Linux landed the mic-progress post policy (b3cc06b5): progress reaches the UI without blocking capture, matching Android's contract, with strict sanitizer replica checks passing and the full test run still deferred."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android repaired the timeout call sites (31194639); Apple carries the timeout format internally and staged the Traveller fallback; macOS staged the timeout plural; Windows specced the wardrobe picker guard T4483–T4492; Linux landed the mic post. Staged and spec work is not called shipped."],
          defects: ["TIMEOUT, TRAVELLER + MIC · DEFECTS NAMED",
            "A plain string where a plural belongs, selector and format counts drifting apart, a blank or raw-key Traveller fallback, staged work described as shipped, and a mic post that blocks capture are defects."],
        };

  // D1091 (mirror 821): SDK platform names, Traveller landed + BoM guard — same copy as vanilla.
  const sdkGuardMode = (state.sdkGuard || {}).mode || "sdk";
        const SDKGUARD_COPY = {
          sdk: ["TOOLS GET SDK NAMES, READERS GET MARKETING NAMES",
            "vtool is told xros for a visionOS device and xrsimulator for its simulator — never the marketing name. The mapping lives in one table, device and simulator never swap, and an unknown platform fails closed instead of guessing a name."],
          traveller: ["THE TRAVELLER FALLBACK HAS LANDED ON IOS",
            "iOS landed the Traveller fallback (680167ff): one label in eleven locales, and a locale without its own wording shows the default-language label rather than a blank row or a raw key. What was staged last cycle is shipped there now, and named so."],
          guard: ["ONLY THE NEWEST PICKER GENERATION PUBLISHES",
            "Linux landed the BoM picker generation guard (6daa1795, 3d2ce3ee): each filter run claims a generation up front, and a slow older run finishing late drops its result instead of overwriting the list the reader is already looking at."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Apple landed the vtool SDK names (s1645, 8bc0c57e) and iOS the Traveller fallback; Linux landed the generation guard; macOS staged Traveller and web-link labels; Android specced its last three (s) keys as atomic plurals; Windows specced the marketing-to-SDK mapping T4503–T4512. Staged and spec work is not called shipped."],
          defects: ["SDK NAMES, TRAVELLER + GUARD · DEFECTS NAMED",
            "A marketing name handed to vtool, device and simulator names swapped, a stale picker generation publishing over a newer list, plural keys landing one at a time, and staged work described as shipped are defects."],
        };

  // D1093 (mirror 822): planet viewport labels, AO per-slot + Filament backoff — same copy as vanilla.
  const planetAoMode = (state.planetAo || {}).mode || "planet";
        const PLANETAO_COPY = {
          planet: ["THE PLANET VIEW IS DESCRIBED ALOUD",
            "Two planet viewport description labels in eleven locales give the spoken reader what the eye gets from the globe — a description that follows the view, in the reader's language, not a silent picture. Linux landed it (5d38d918); iOS and macOS staged the same labels, with no planet surface on Apple yet."],
          ao: ["EACH AO SLOT CYCLES ON ITS OWN",
            "Android's AO per-slot cycling (88a4220f, seventeen labels in eleven locales) advances each animation slot independently — changing one slot never restarts its neighbours, and every slot is named for the spoken reader."],
          filament: ["A CRASHING FRAME BACKS OFF, IT DOES NOT LOOP",
            "The Filament Vulkan crash-loop guard spaces out begin-frame retries with a clamped backoff instead of hammering a failing renderer, and the GLES low-memory path degrades rather than dying. Windows specced the backoff T4533–T4542; Android specced the same guard."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android landed the AO per-slot cycling and planet TalkBack labels in its merge wave to c2bf41dc; Linux landed the planet viewport policy; iOS and macOS staged the planet labels; Windows specced the Filament backoff T4533–T4542. Staged and spec work is not called shipped, and Android's three (s) keys are still unlanded."],
          defects: ["PLANET, AO + FILAMENT · DEFECTS NAMED",
            "A planet view with no spoken description, one AO slot restarting the rest, a begin-frame retry loop with no backoff, a stub sit-override mode, a SmartSit yielded flag aliased to another state, and staged work described as shipped are defects."],
        };

  // D1095 (mirror 823): expandable-state labels — same copy as vanilla.
  const expandStateMode = (state.expandState || {}).mode || "state";
        const EXPANDSTATE_COPY = {
          state: ["OPEN OR SHUT, SAID IN YOUR LANGUAGE",
            "Two existing keys — expanded and collapsed — now resolve in eleven locales (Android 19487cf3), so a disclosure row speaks whether it is open or shut in the reader's own language, not in borrowed English."],
          chevron: ["THE CHEVRON IS NOT THE STATE",
            "A turned chevron is decoration for the eye; the state itself is a property the spoken reader is told, and it flips in the same moment the panel opens or closes — picture and announcement never disagree, and focus stays on the row that was toggled."],
          english: ["NO ENGLISH DEFAULT HIDES A MISSING LOCALE",
            "There is no English default behind these labels: a locale that lacks one shows up as a gap to fix, instead of quietly speaking English and looking finished."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android landed the localized state labels (19487cf3) and Linux landed the same policy (d66e7dfe); iOS and macOS staged their two-by-eleven label sets; Windows specced resilient frame timing T4553–T4562. Staged and spec work is not called shipped, and Android's three (s) keys and AO defects still remain."],
          defects: ["EXPANDABLE STATE · DEFECTS NAMED",
            "An English expanded or collapsed spoken in another locale, a chevron turned while the spoken state stays stale (or the reverse), focus lost when a panel toggles, an English default papering over a missing translation, and staged work described as shipped are defects."],
        };

  // D1097 (mirror 824): cache + picker — same copy as vanilla.
  const cachePickerMode = (state.cachePicker || {}).mode || "cache";
        const CACHEPICKER_COPY = {
          cache: ["CACHE NUMBERS, SAID IN YOUR LANGUAGE",
            "Ten cache telemetry, bucket and size-preset labels resolve in eleven locales (Android cac708a5), so how full each bucket is and which size preset is chosen read as structured, searchable labels in the reader's language — counts and bucket names only, never private names or content attached."],
          picker: ["A BUSY PICKER MUST NOT STARVE THE REST",
            "Picker filtering is bounded and yields (Android 5176cc1e): a long filter run never monopolises input or the frame, the reader can keep typing or back out, and a superseded run drops its result instead of publishing over the newer list."],
          register: ["REGISTER BEFORE YOU START, DRAW IN PHASE",
            "Handlers register before the work they watch begins, so the first event is never missed and registration happens once, not again on every restart; drawing happens in the draw phase, never mid-update where a half-changed list could paint."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android landed the cache labels and picker fixes (cac708a5, 5176cc1e) and Linux landed the cache policy (9c2f129a); iOS staged its picker guard and macOS staged its cache labels; Windows specced register-before-start T4583–T4592. Staged and spec work is not called shipped, and Android's three (s) keys and CI still remain."],
          defects: ["CACHE + PICKER · DEFECTS NAMED",
            "A hardcoded English cache label, telemetry carrying private names or content, a picker filter starving input, a handler registered after start (or registered twice), drawing out of phase, and staged work described as shipped are defects."],
        };

  // D1099 (mirror 825): AO slots + codec — same copy as vanilla.
  const aoCodecMode = (state.aoCodec || {}).mode || "slots";
        const AOCODEC_COPY = {
          slots: ["EACH AO SLOT KEEPS ITS OWN SETTINGS",
            "Per-slot AO configuration is its own record (Apple s1650, Linux AoPerSlotConfigPolicy): changing one slot's animation, timing or sit behaviour never rewrites its neighbours, and the panel names which slot is being edited so a change lands where the reader thinks it does."],
          sit: ["SIT MODE SAYS WHAT IT WILL DO",
            "Sit mode is an explicit choice, not a side effect: off, always and smart sit are named states the reader can see and change, and the stored form round-trips through the codec without quietly turning one mode into another."],
          codec: ["WHAT SAVES IS WHAT LOADS BACK",
            "The AO codec writes slot configuration in one canonical form and reads that same form back: a saved setup reloads as the setup that was saved, unknown or malformed entries fail visibly instead of half-applying, and no slot silently resets to a default."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Apple landed the AO per-slot, sit-mode and codec work (s1650) and iOS landed the picker generation guard (f908743c); Linux landed its per-slot policy (4382727a); macOS staged the picker guard; Windows specced AO slot-config, sit-mode and codec T4603–T4612; Android specced its benchmark and dropdown automation IDs, with CI, the held minimap and picker chunks and three (s) keys still owed. Staged and spec work is not called shipped."],
          defects: ["AO SLOTS + CODEC · DEFECTS NAMED",
            "Editing one slot and changing another, a sit mode that flips on save or load, a codec that drops or defaults a slot without saying so, a dropdown with no stable automation ID for assistive tooling to find, and staged work described as shipped are defects."],
        };

  // D1101 (mirror 826): cache plurals + canonical sit form — same copy as vanilla.
  const cachePluralMode = (state.cachePlural || {}).mode || "plurals";
        const CACHEPLURAL_COPY = {
          plurals: ["CACHE COUNTS FOLLOW YOUR LANGUAGE'S PLURALS",
            "Three cache-count keys run across eleven locales (Android 60d6af71): the CLDR plural category for the number picks the wording — one, few, many or other as that language actually counts — never an English one-versus-the-rest rule with translated words poured into it, and the readout flexes instead of truncating when a locale's form runs long."],
          zero: ["ZERO STAYS QUIET, THE HITS PICK THE FORM",
            "An empty bucket says nothing at all: zero counts are suppressed rather than announced as a line of zeroes, and the plural selector is keyed on the hits count itself, so the grammar always follows the number the reader is looking at."],
          sit: ["ONLY SMART IS WRITTEN DOWN",
            "The canonical AO sit-mode form (Apple 02d10712, Linux e57d7975 and b9565206) names SMART explicitly and lets the other modes decode from the one canonical spelling: there is no second way to write the same mode, so two shells can never disagree about what a saved setup means."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android landed the cache-count plurals (60d6af71); Apple landed the canonical sit-mode decode (02d10712) and Linux landed its mirror (e57d7975, b9565206); iOS staged the cache plurals; macOS staged the dropdown automation ID; Windows specced T4633–T4642. Staged and spec work is not called shipped."],
          defects: ["CACHE PLURALS + SIT FORM · DEFECTS NAMED",
            "An English plural rule wearing translated words, a zero count announced instead of suppressed, a plural selector keyed on some other number than the hits shown, a second spelling for a sit mode, and staged work described as shipped are defects."],
        };

  // D1103 (mirror 827): AO controller — same copy as vanilla.
  const aoControllerMode = (state.aoController || {}).mode || "cycling";
        const AOCONTROLLER_COPY = {
          cycling: ["EACH SLOT CYCLES ON ITS OWN CLOCK",
            "The AO controller (Apple fb6d615c) cycles animations per slot: each slot keeps its own timing and order, so a stand cycle never resets a sit or a walk, and pausing one slot leaves the others running as set."],
          transport: ["TRANSPORT AND MOUSELOOK SAY WHAT THEY HOLD",
            "Play, pause and stop act on the slot they name, and mouselook is a named state the controller holds or releases — entering mouselook never silently stops the AO, and leaving it returns control to the slot that had it."],
          yield: ["THE HUD YIELDS, SMART-SIT KEEPS ITS NAME",
            "When a worn HUD takes the screen the AO controller yields instead of fighting it for input, and smart-sit stays the named mode it was set to. One asymmetry is flagged, not hidden: a fresh Android setup defaults to SMART while a legacy Apple setup reads OFF — the readout names both until the shells agree."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Apple landed the AO controller (fb6d615c) and Linux landed the cache plurals beside it (357ff350); Android verified its AO sit handling already matched, with the fresh-default asymmetry flagged; iOS landed a doc record (887666d3); macOS staged its cache plurals; Windows specced the AO controller T4653–T4662. Staged and spec work is not called shipped."],
          defects: ["AO CONTROLLER · DEFECTS NAMED",
            "One slot's cycle resetting another, transport acting on a slot it does not name, mouselook silently stopping the AO, the controller fighting a worn HUD for input, a fresh-versus-legacy sit default hidden instead of named, and staged work described as shipped are defects."],
        };

  // D1105 (mirror 828): AO drawer — same copy as vanilla.
  const aoDrawerMode = (state.aoDrawer || {}).mode || "drawer";
        const AODRAWER_COPY = {
          drawer: ["THE DRAWER HOLDS SIT, YIELD AND MOUSELOOK",
            "The AO drawer (Apple ae0422aa, mirroring Android's WorldAoDrawer) puts the three-mode sit selector beside the yield-to-HUD and mouselook toggles, so what the AO will do on sit, under a worn HUD, and in mouselook is set in one place and named in sixteen keys across eleven locales."],
          slots: ["EVERY SLOT STEPS, SHUFFLES AND PLAYS ON TAP",
            "Each slot carries its own cycle time and shuffle, the transport steps only where canStep says a step exists, and tapping an animation plays it. Legacy sync stays Always-only, and the eleven AO slots some shells still lack are named as missing, never silently dropped from the drawer."],
          limits: ["THE DRAWER'S LIMIT IS NOT THE CODEC'S LIMIT",
            "The drawer clamps cycle time to 5–180 seconds for editing while the codec accepts 5–600, and the two ranges stay distinct instead of one quietly rewriting the other. Where a shell has no live HUD or mouselook source yet, that source reads inert and is named as such — never faked to look wired."],
          shells: ["ORIGIN, LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android is the drawer's origin and verified already matching; Apple landed the drawer UI (ae0422aa) and Linux landed its policy (ecd38367); macOS staged its drawer options; iOS staged an audit with HUD and mouselook sources still inert; Windows specced the eleven missing slots T4683–T4692. Android's queryJob race fix is internal and carries no design facet."],
          defects: ["AO DRAWER · DEFECTS NAMED",
            "A sit mode the drawer cannot name, a step offered where canStep is false, tap-to-play playing a different slot, the 5–180 editing clamp silently narrowing a stored 5–600 value, a faked HUD or mouselook source, a missing slot hidden instead of named, and staged work described as shipped are defects."],
        };

  // D1107 (mirror 829): AO parity + rename/move — same copy as vanilla.
  const aoParityMode = (state.aoParity || {}).mode || "parity";
        const AOPARITY_COPY = {
          parity: ["TWENTY-FOUR SLOTS, NONE LEFT AS A GAP",
            "iOS landed the eleven AO slots it was missing (4cf8dfd3), reaching the full twenty-four with detect precedence, a named fallback, and forty-eight ZHAO tokens — so a profile carried across shells finds every slot it names instead of silently losing the ones a shell never had."],
          rename: ["RENAME AND MOVE KEEP THE ANIMATION ITSELF",
            "Renaming or moving an AO animation changes its label or its place, never its identity: Android already behaved that way, Linux landed the same policy (d11b74f4), and macOS staged it. A move that changes nothing writes nothing — persisting a no-op move, as Apple still does, is named a defect, not a save."],
          codec: ["ONE CODEC ORDER, OR THE PROFILE LIES",
            "The AO codec's set| field order differs between Android and iOS, swapping smart-sit and mouselook on a profile carried across — the file loads, the settings are wrong, and nothing says so. Until the order aligns, that swap is a named defect; a profile must mean the same thing on every shell that opens it."],
          shells: ["CI-ONLY, LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Apple's newest landing was CI-only (s1656, no user-facing contract); iOS landed the twenty-four slots and Linux landed rename/move; Android verified already matching; macOS staged rename/move behind its gate; Windows specced the CrystalLoader draw phase T4703–T4712, a separate item named as spec, not shipped."],
          defects: ["AO PARITY · DEFECTS NAMED",
            "A slot a shell lacks dropped without naming, detect precedence overriding an explicit choice, a fallback with no name, rename or move minting a new animation, a no-op move persisted as a change, the smart-sit/mouselook codec swap, and staged or spec work described as shipped are defects."],
        };

  // D1109 (mirror 830): locale batch — same copy as vanilla.
  const localeBatchMode = (state.localeBatch || {}).mode || "batch";
        const LOCALEBATCH_COPY = {
          batch: ["THIRTY-NINE KEYS, ELEVEN LANGUAGES, FOUR SURFACES",
            "Android's batch carries Auto-Pilot, transcript, graphics and receipt wording as thirty-nine keys in eleven locales — whole sentences a translator can reorder, never fragments glued around a name or a number, with room for the longer languages to grow without truncation."],
          pilot: ["AUTO-PILOT SPEAKS YOUR LANGUAGE",
            "Auto-Pilot's announcements and controls read in the chosen language on Android, and iOS landed the same wording (baffc1eb); macOS has it staged behind its gate. A pilot that switches to English mid-route is a defect, not a fallback."],
          transcript: ["THE TRANSCRIPT KEEPS ITS WORDS LOCAL",
            "Transcript headings and notices joined the batch, and Linux landed its side (a60eb610) — sender names, times and links stay attached to the line they belong to while the words around them follow the reader's language and direction."],
          shells: ["LANDED, STAGED, UNVERIFIED — EACH NAMED AS IT IS",
            "Android is the origin of the thirty-nine keys; iOS landed Auto-Pilot and Linux landed transcript; macOS staged Auto-Pilot. Graphics and receipt wording adoption on the other shells is unverified, and staged work is named staged, never shipped."],
          defects: ["LOCALE BATCH · DEFECTS NAMED",
            "A key missing in one locale falling back to English in silence, a sentence built by concatenation, a receipt amount or date formatted for the wrong locale, translated text truncated for lack of room, and staged wording described as shipped are defects."],
        };

  // D1111 (mirror 831): export + header words — same copy as vanilla.
  const exportWordsMode = (state.exportWords || {}).mode || "export";
        const EXPORTWORDS_COPY = {
          export: ["EXPORT ERRORS SAY WHY, IN YOUR LANGUAGE",
            "Android's grid-console export errors are three keys in eleven locales (a1be594d) — each one names what could not be written and what to try next, in the reader's language, never a raw storage code left to guess at."],
          escape: ["PLACEHOLDERS SURVIVE TRANSLATION",
            "The follow-up escaped fifty placeholders across twenty-seven lines (d3a5be0e, b5e0d8df) because unescaped defaults could not compile — every substituted name, count and path is audited so a translation can reorder the sentence without breaking the value it carries."],
          header: ["SENDER HEADERS AND RECEIPTS KEEP THEIR WORDS",
            "Apple's transcript sender header is four keys in eleven locales (855beeec) and iOS landed receipt wording as eight more (56aa8fa8, catalog 4810 to 4818) — who spoke, when, and what was paid stay attached to the line they belong to."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android is the export-error origin; iOS landed receipt wording and Linux landed its Auto-Pilot announcement policy (fec8f781); macOS staged the sender header and Windows holds it as spec T4753–T4762. iOS still owes the grid-export form as a share sheet — Android's MediaStore route has no iOS equivalent to copy."],
          defects: ["EXPORT + HEADER WORDS · DEFECTS NAMED",
            "An export failure shown as a raw code or in silent English, an unescaped placeholder that breaks the build or swallows a value, a sender header detached from its message, a receipt amount in the wrong locale, MediaStore copied where a share sheet belongs, and staged or spec wording described as shipped are defects."],
        };

  // D1113 (mirror 832): upload decode + copy reasons — same copy as vanilla.
  const uploadWordsMode = (state.uploadWords || {}).mode || "decode";
        const UPLOADWORDS_COPY = {
          decode: ["UPLOAD DECODE FAILURES SPEAK PLAINLY",
            "Android's commerce upload decode errors are three keys in eleven locales (7f9ab7a9) — when a file cannot be read as the asset it claims to be, the message says so in the reader's language instead of surfacing a decoder code to guess at."],
          copy: ["COPY REASONS ARE TYPED, NOT GUESSED",
            "Task-item copy failures carry four typed reasons in eleven locales (20c62856) — the reason travels as a type the interface can act on, and its wording is looked up whole, never parsed back out of a translated sentence."],
          whole: ["WHOLE SENTENCES WITH TRANSLATOR CONTEXT",
            "Each of the seven keys is one whole sentence with room to grow in translation, never fragments concatenated around a value — word order, plural shape and reading direction belong to the locale, not to the code that raised the error."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android is the origin for both facets; iOS landed both (0538675b, catalog 4818 to 4825, no live caller wired yet) and Linux landed its upload/unpack error policy (bdc2edaa); macOS staged the copy facet with the commerce facet queued, and Windows holds the copy facet as spec T4783–T4792 with commerce queued."],
          defects: ["UPLOAD + COPY WORDS · DEFECTS NAMED",
            "A raw decoder code shown to the reader, a silent English fallback, a copy reason parsed out of translated text, an error sentence built by concatenation, a landed catalog with no caller described as user-visible, and staged or spec wording described as shipped are defects."],
        };

  // D1115 (mirror 833): counted announcement plurals — same copy as vanilla.
  const announcePluralsMode = (state.announcePlurals || {}).mode || "counted";
        const ANNOUNCEPLURALS_COPY = {
          counted: ["COUNTED ANNOUNCEMENTS PICK THEIR FORM",
            "Five counted chat announcements — new messages, group and conference, with and without a place named — are plural resources now (Android 9802eb64), resolved with the live count at announcement time in eleven locales, so one new message and five new messages are each the locale's own sentence, never a suffix glued on in code."],
          cldr: ["THE LOCALE DECIDES, NOT THE CODE",
            "Each locale picks its CLDR quantity form for the count it is given — English one and other, other locales their own categories — and the counted label is a function of the count, not a format string filled in later; the English seam is singular at exactly one."],
          stable: ["SAME LABELS, SAME COALESCER",
            "Resolved labels keep a stable identity across recompositions, and the IM and conference coalescers are keyed on the conversation plus those labels — a language change re-keys them cleanly and must neither leave a pending announcement worded in the old language nor drop it silently."],
          shells: ["LANDED, STAGED, SPEC — EACH NAMED AS IT IS",
            "Android is the origin (9802eb64); Linux landed the plurals, iOS staged them (five by eleven, 145 variations) and Apple wired the earlier upload labels live (28ca9a9e); macOS staged the upload commerce facet, and Windows holds the plurals as spec T4803–T4812."],
          defects: ["ANNOUNCEMENT PLURALS · DEFECTS NAMED",
            "A plural built by concatenation, a count formatted before the locale sees it, a coalescer keeping stale labels after a language change or dropping a pending announcement on one, a kind word that misnames the conversation, and staged or spec plurals described as shipped are defects."],
        };

  // D1117 (mirror 834): AO slot precedence \u2014 same copy as vanilla.
  const aoSlotOrderMode = (state.aoSlotOrder || {}).mode || "ground";
        const AOSLOTORDER_COPY = {
          ground: ["GROUND SIT WINS OVER SEATED",
            "When the avatar is both seated and ground-sitting, the AO plays the ground-sit slot, never the chair sit: detection checks ground-sitting before seated, so the more specific posture is the one other people see (Android PresenceAndAo, verified on main 54183e81)."],
          crouch: ["CROUCH-WALK BEFORE PLAIN CROUCH",
            "Crouching while moving forward or strafing picks the crouch-walk slot; crouching still picks plain crouch. The moving check comes first in detection, and if no crouch-walk animation is loaded the slot falls back to crouch rather than to standing."],
          names: ["SLOT NAMES FORGIVE, BLANKS DO NOT GUESS",
            "Fall, typing, crouch walk and ground sit are real AO slots, and a slot key is matched trimmed and case-insensitively \u2014 \u201c  Fly_Up \u201d resolves. A null or blank key resolves to nothing: the AO keeps its current slot instead of inventing one."],
          aliases: ["ZHAO ALIASES LAND ON THE SAME SLOTS",
            "Imported Zhao AO notecards name the same postures in their own words \u2014 fall and falling, typing, crouch walk, ground sit \u2014 and every alias lands on the one canonical slot, so an imported AO and a native one animate identically."],
          defects: ["AO SLOT ORDER \u00b7 DEFECTS NAMED",
            "A chair-sit animation playing over a ground sit, crouch-walk collapsing to standing when its animation is missing, a blank slot key silently picking a slot, an alias resolving to a different posture than the native name, and a test-alignment or catalog re-sort described as a shipped behaviour change are defects."],
        };

  // D1119 (mirror 835): minimap dual-stroke halos — same copy as vanilla.
  const minimapHalosMode = (state.minimapHalos || {}).mode || "dual";
        const MINIMAPHALOS_COPY = {
          dual: ["TWO STROKES, ANY TERRAIN",
            "Every minimap marker carries a dark outer stroke and a light inner stroke around its fill, so the same dot stays findable over pale sand, dark water, and busy parcel textures without recolouring it per region."],
          shape: ["SHAPE SAYS WHO, COLOUR JUST HELPS",
            "Self, friend, stranger, and object markers differ by shape as well as fill, so the halo never has to carry identity alone and colour-vision differences do not erase who is who."],
          scale: ["HALO HOLDS AT EVERY ZOOM",
            "The two strokes keep a constant screen width as the minimap zooms: markers grow with the map, their outlines do not thin into the terrain or swell until neighbouring dots merge."],
          overlap: ["OVERLAP STAYS READABLE",
            "When markers cluster, the outer stroke separates each dot from the one beneath it, and the self marker draws last so your own position is never buried under a crowd."],
          defects: ["MINIMAP HALOS · DEFECTS NAMED",
            "A single-stroke marker that vanishes on same-toned terrain, identity carried by colour alone, a halo that scales away at one zoom extreme, and the self marker hidden under overlapping dots are defects."],
        };

  // D1121 (mirror 836): gesture hotkeys — same copy as vanilla.
  const gestureHotkeysMode = (state.gestureHotkeys || {}).mode || "bind";
        const GESTUREHOTKEYS_COPY = {
          bind: ["ONE CHORD, ONE GESTURE",
            "Each gesture hotkey binds one key chord to one gesture, shown in Settings as the chord you press and the gesture it fires, so the binding can be read back without trying it."],
          chords: ["SYSTEM CHORDS PASS THROUGH",
            "Chords the operating system or browser owns are never consumed by a gesture binding: the system action still happens, and no gesture fires behind it."],
          typing: ["TYPING NEVER TRIGGERS",
            "While a text field has focus, gesture hotkeys stay silent — letters go into the message being typed, never into an animation."],
          conflicts: ["CONFLICTS ARE NAMED, NOT STOLEN",
            "Binding a chord that already fires another gesture names the clash and asks which binding wins, instead of silently taking the chord over."],
          defects: ["GESTURE HOTKEYS · DEFECTS NAMED",
            "A system chord swallowed by a gesture, a hotkey firing while typing in chat, a binding silently stealing another gesture's chord, and a chord shown differently from the one that fires are defects."],
        };

  // D1123 (mirror 837): MCP relay words — same copy as vanilla.
  const mcpRelayWordsMode = (state.mcpRelayWords || {}).mode || "typed";
        const MCPRELAYWORDS_COPY = {
          typed: ["RELAY STATUS IS A TYPE, NOT A SENTENCE",
            "The MCP relay reports one typed status, and every surface words that same status for itself instead of passing a ready-made English sentence around."],
          hud: ["HUD WORDS IN THE READER'S LANGUAGE",
            "MCP HUD announcements resolve from eleven message keys across eleven locales at the moment they are shown, so the words on the HUD match the language the reader chose."],
          fallback: ["A MISSING LOCALE IS NAMED",
            "When a locale has no wording for a relay or HUD message, the readout names the missing locale instead of quietly falling back to English as if nothing were absent."],
          expand: ["ROOM FOR LONGER WORDS",
            "Status and announcement text wraps in flexible-height rows rather than truncating, because translated wording runs longer than the English it replaces."],
          defects: ["MCP RELAY WORDS · DEFECTS NAMED",
            "A relay state parsed back out of its displayed label, HUD announcements hardcoded in English, a silent English fallback, and a status line clipped to fit English length are defects."],
        };

  // D1126 (mirror 838): MCP URL check — same copy as vanilla.
  const mcpUrlCheckMode = (state.mcpUrlCheck || {}).mode || "typed";
        const MCPURLCHECK_COPY = {
          typed: ["A BAD URL GETS A NAMED KIND",
            "When an MCP address fails validation, the result is one of fourteen typed kinds, so the surface can say what is actually wrong instead of showing a generic invalid-URL shrug."],
          kinds: ["ONE KIND, ONE MESSAGE",
            "Each kind resolves from seventeen message keys across eleven locales, and only the first failing check is reported, so one bad address never cascades into a pile of errors."],
          context: ["SHOW THE PART THAT FAILED",
            "The message names the part of the address that failed — scheme, host, port or path — without echoing any credential the address may carry."],
          fix: ["SAY HOW TO FIX IT",
            "Every kind carries a next step the reader can act on, such as adding the scheme or correcting the port, rather than leaving them to guess what changed."],
          defects: ["MCP URL CHECK · DEFECTS NAMED",
            "A single generic invalid-URL message for every failure, several cascading errors for one address, a credential echoed back in the message, and a kind with no fix suggested are defects."],
        };

  // D1128 (mirror 839): upload defaults — same copy as vanilla.
  const uploadDefaultsMode = (state.uploadDefaults || {}).mode || "defaults";
        const UPLOADDEFAULTS_COPY = {
          defaults: ["DEFAULTS START IN YOUR LANGUAGE",
            "An upload's suggested name and description come from four keys across eleven locales, so the form opens already worded for the reader instead of in hardcoded English."],
          thumbnail: ["THUMBNAIL LABELS SAY WHAT THEY ARE",
            "Thumbnail asset labels name the picture's job in the reader's language, never a filename or asset code standing in as the label."],
          expand: ["ROOM FOR LONGER WORDS",
            "Name, description and label rows wrap and grow with the translation — no container is sized to the English copy, and the full text stays reachable."],
          shells: ["LANDED, STAGED, IN FLIGHT — NAMED",
            "Android and Linux carry the localized defaults; macOS has them staged and iOS still has the work in flight, so no shell is claimed further along than it is."],
          defects: ["UPLOAD DEFAULTS · DEFECTS NAMED",
            "A hardcoded English default, a filename used as a thumbnail label, a row clipped to English length, and a language switch overwriting words the user already typed are defects."],
        };

  // D1130 (mirror 840): bar gating and relay host — same copy as vanilla.
  const barGateRelayMode = (state.barGateRelay || {}).mode || "bars";
        const BARGATERELAY_COPY = {
          bars: ["BARS FOLLOW REAL STATE",
            "Music and voice bars appear only while music is actually playing or voice is actually active — never merely because a stream is configured or a channel exists."],
          stay: ["ERRORS AND METERS STAY VISIBLE",
            "Bar gating never hides what the user needs: error bars and metered bars stay visible even when the music and voice bars are gated away."],
          redirect: ["RELAY REDIRECTS REFUSED WHOLE",
            "An MCP relay answer that redirects to a different host is refused entirely, never followed silently — the destination is never swapped under the user."],
          shells: ["LANDED, STAGED — NAMED",
            "Android carries the bar gating, Apple and Linux carry the relay host check, macOS has relay validation staged, and iOS still has QuickTouch staged, so no shell is claimed further along than it is."],
          defects: ["BAR GATE AND RELAY · DEFECTS NAMED",
            "A bar shown for an idle or merely configured stream, an error or meter hidden by the gate, a relay redirect followed to a swapped host, and staged work claimed as shipped are defects."],
        };

  // D1132 (mirror 841): script caution and EEP — same copy as vanilla.
  const scriptCautionEepMode = (state.scriptCautionEep || {}).mode || "caution";
        const SCRIPTCAUTIONEEP_COPY = {
          caution: ["SCRIPT CAUTION SPEAKS YOUR LANGUAGE",
            "The caution before a script runs resolves in the reader's locale across eleven languages, names what the script may do, and keeps the safe choice reachable — proceeding is never the preselected Enter target."],
          eep: ["EEP CHIPS CARRY A REAL NAME",
            "Environment preset chips show a meaningful default name instead of a blank or internal code, so the active sky is identifiable before it is applied."],
          distance: ["UNKNOWN DISTANCE IS NEVER 0 M",
            "When an RLVa distance cannot be measured it reads as unknown in words — never coerced to 0 m, which would claim the thing is already at your feet."],
          shells: ["LANDED, STAGED — NAMED",
            "Android carries the script-caution wording and EEP chips, iOS landed QuickTouch, Linux has bar-gating staged, macOS has typed core reasons staged, and Windows holds the script-caution spec, so no shell is claimed further along than it is."],
          defects: ["SCRIPT CAUTION AND EEP · DEFECTS NAMED",
            "A caution left in hardcoded English, Proceed preselected for Enter, an EEP chip with a blank or code-only name, an unknown distance shown as 0 m, and staged work claimed as shipped are defects."],
        };

  // D1134 (mirror 842): camera decode and prim shape — same copy as vanilla.
  const cameraDecodePrimMode = (state.cameraDecodePrim || {}).mode || "decode";
        const CAMERADECODEPRIM_COPY = {
          decode: ["A CAMERA IMAGE THAT WILL NOT DECODE SAYS SO",
            "When a camera image cannot be decoded, the failure is named in the reader's locale across eleven languages and the next step is a retake or a different image — the same undecodable bytes are never retried as if time would fix them."],
          prim: ["PRIM SHAPE GAPS ARE NAMED, NOT SMOOTHED OVER",
            "PRISM and RING profile curves still differ between shells (2 against Apple's 3, to verify against Firestorm), a preset click can lose the hollow nibble, and hollow/hole controls are missing — each gap is shown where it bites instead of silently approximating the shape."],
          quicktouch: ["STAGED FEEDBACK IS NOT DELIVERED FEEDBACK",
            "QuickTouch dispatch is staged on iOS and macOS: a policy that decides the feedback but has no dispatch site wired must not claim the wearer felt anything until the wiring lands."],
          shells: ["LANDED, STAGED, SPEC — NAMED",
            "Android carries the camera decode wording, Linux landed bar-gating and MCP relay status, iOS and macOS hold QuickTouch staged, and Windows holds the camera decode spec, so no shell is claimed further along than it is."],
          defects: ["CAMERA DECODE AND PRIM SHAPE · DEFECTS NAMED",
            "A generic or hardcoded-English decode error, retrying the same undecodable image, a preset click silently dropping the hollow nibble, missing hollow controls hidden from the builder, and staged dispatch claimed as delivered are defects."],
        };

  // D1136 (mirror 843): declutter and perms — same copy as vanilla.
  const declutterPermsMode = (state.declutterPerms || {}).mode || "pane";
        const DECLUTTERPERMS_COPY = {
          pane: ["THE SIDE PANE IS OPT-IN, NOT A TAX",
            "On wide and foldable screens the 44% side pane starts collapsed and a 48dp toggle rail is the only permanent affordance, with show and hide named in eleven locales — Ctrl+K pane cycling and the persistent radar run only while the pane is actually visible."],
          collapsed: ["MORE AND SETTINGS START TUCKED, NOT EMPTY",
            "The More hub's System and Account section and the Settings panels start collapsed behind 48dp toggle headers, while the brand header and Appearance stay open — search, category and deep links still expand what they point at, and the state you choose is remembered."],
          perms: ["NEXT-OWNER PERMS READ IN YOUR LANGUAGE, IN ORDER",
            "An object-buy readout names Copy, Modify and Transfer — or No transfer — in the reader's locale across eleven languages, always in that order, so what the next owner may do is never a hardcoded-English guess or a shuffled list."],
          shells: ["LANDED, SPEC, BLOCKED — NAMED",
            "Android carries the declutter slices and perm labels and Linux landed the perm labels, Windows holds the perm-label spec, iOS QuickTouch dispatch landed with its blocked path still awaiting an RLVa verdict source, and the parcel HUD surfaces failed, blocked and paused states for recovery instead of hiding them."],
          defects: ["DECLUTTER AND PERMS · DEFECTS NAMED",
            "A side pane forced open by default, every section open until it dwarfs the screen, a pending outbox or quick tile buried inside a collapsed section, perm labels hardcoded in English or out of order, and a blocked QuickTouch claimed as delivered are defects."],
        };

  // D1138 (mirror 844): hollow prims and honest staging — same copy as vanilla.
  const hollowStagedMode = (state.hollowStaged || {}).mode || "hollow";
        const HOLLOWSTAGED_COPY = {
          hollow: ["HOLLOW STAYS A QUESTION UNTIL IT REZZES",
            "The hollow shape and hole-size controls are specified for Android, not shipped, and the profile-curve value stays at 2 against Apple's 3 until an in-world rez check settles which one the grid actually renders — the builder sees the gap named, never a value quietly flipped underneath a saved build."],
          declutter: ["TUCKED ON PAPER IS NOT TUCKED ON SCREEN",
            "The Windows declutter slices for the side pane, More and Settings exist as a written spec, so the design shows the collapsed-by-default intent while labelling it spec — nobody is told their screen already starts tucked when the shell has not landed it yet."],
          perms: ["A LABEL YOU CANNOT READ IS NOT A LABEL TO GUESS",
            "The iOS object-buy next-owner perm labels are staged and get discarded if the parallel slice lands them first, and the macOS perm keys that could not be read locally stay queued unread — Copy, Modify and Transfer are shown only where the words were actually verified."],
          shells: ["ONE LANDED, THE REST NAMED AS THEY STAND",
            "Linux landed and pushed the camera decode-failure wording in eleven locales; macOS holds the script-caution group notice staged with its eleven-locale wording still owed verbatim, iOS holds the perm labels staged, and Android hollow plus Windows declutter are spec-only."],
          defects: ["HOLLOW AND STAGING · DEFECTS NAMED",
            "Flipping the profile curve from 2 to 3 without the rez check, presenting a spec or a staged slice as shipped, guessing at unreadable macOS perm keys, keeping a duplicate staged copy after the parallel slice lands, and shipping the macOS script caution in English only are defects."],
        };

  // D1140 (mirror 845): mic, clip and BuildStudio wording — same copy as vanilla.
  const micClipBuildMode = (state.micClipBuild || {}).mode || "mic";
        const MICCLIPBUILD_COPY = {
          mic: ["A DEAD MIC SAYS WHICH DEATH",
            "When recording cannot start, the failure is typed and read in the user's locale — permission, device, or recorder — never one generic English shrug; the person is told what to fix before they try speaking again."],
          clip: ["A COPIED UUID KEEPS ITS NAME IN EVERY LOCALE",
            "Clipboard and classified-item labels travel with the identifier they describe, translated as a pair, so a pasted UUID never arrives stripped of what it points at or labelled in a language the reader did not choose."],
          build: ["BUILD STUDIO SPEAKS BEFORE IT BUILDS",
            "BuildStudio's controls and prompts are localized as a set, so a builder is never asked to confirm, cancel, or publish through English-only wording while the rest of the screen speaks their language."],
          shells: ["LANDED, STAGED AND SPEC — EACH NAMED",
            "Linux landed the mic-error policy and iOS landed declutter-4 with its duplicate object-buy stage discarded; macOS holds object-buy perm labels staged, Android mic/clip/BuildStudio wording is spec-recorded with Publish #697 failed and no ship, and Windows BuildStudio wording is spec T5103–T5112."],
          defects: ["MIC, CLIP AND BUILD · DEFECTS NAMED",
            "A generic or English-only mic failure, a UUID copied without its translated label, classified or BuildStudio wording left in English, a duplicate staged copy kept after the parallel slice lands, and a spec or failed publish presented as shipped are defects."],
        };


  // D1142 (mirror 846): HUD snap, deferred report and init failure — same copy as vanilla.
  const hudSnapReportMode = (state.hudSnapReport || {}).mode || "snap";
        const HUDSNAPREPORT_COPY = {
          snap: ["A HUD SNAPS WHERE THE HAND CAN SEE IT",
            "Dragging a worn HUD shows its snap seat before release — edge, centre, or neighbour — with a keyboard move that lands on the same seats, so placement never depends on a steady pointer alone; the editor's eighteen strings still read English-only on Android, named as owed, not hidden."],
          report: ["A DEFERRED BUG REPORT WAITS ITS TURN",
            "AutoBugReporter defers instead of firing mid-session: the report is queued, named as pending, and sent when its turn comes, never silently dropped and never blocking the person who hit the bug."],
          init: ["A FAILED START NAMES ITS CLASS",
            "An init-time null failure is caught as its own class and surfaced in plain words with what did not start, instead of a blank screen or a crash with no cause; clipboard labels keep travelling with what they name."],
          shells: ["LANDED, STAGED AND SPEC — EACH NAMED",
            "iOS and Linux landed this slice and Apple merged BuildStudio, wearable and region-estate work; macOS holds its copy staged, Android HUD-snap, deferred-report and clipboard work is spec-recorded, and Windows clipboard/classified wording is spec T5133–T5142."],
          defects: ["HUD, REPORT AND INIT · DEFECTS NAMED",
            "A snap seat shown only after release, a keyboard move that cannot reach it, eighteen HUD strings left English-only without the debt named, a deferred report dropped or fired mid-session, an init failure shown as a blank screen, and spec or staged work presented as shipped are defects."],
        };

  // D1144 (mirror 847): people presence and follow — same copy as vanilla.
  const peoplePresenceMode = (state.peoplePresence || {}).mode || "presence";
        const PEOPLEPRESENCE_COPY = {
          presence: ["PRESENCE IN WORDS, NOT JUST A DOT",
            "Online, offline and unknown each read as a word beside the name, never as dot colour alone — unknown means presence was not established and must not collapse into offline; a blocked marker belongs in the person's detail view, not trailing every list row."],
          follow: ["FOLLOW AND STOP, NAMED ON THE CHIP",
            "The follow chip says what tapping it will do — Follow, then Stop following — at a 44px-plus target with the current state announced, so following someone never depends on remembering a filled-versus-outline colour."],
          surfaces: ["POLICY, STAGED AND SPEC STAY APART",
            "iOS landed the typed mic-failure policy with no recorder surface yet, macOS holds clipboard labels staged while its people keys stay unreadable and queued rather than guessed, and the Windows HUD editor is spec T5153–T5162 — none of the three is a shipped screen."],
          shells: ["WHO LANDED WHAT, SAID PLAINLY",
            "Android people presence/follow wording (9926675d, two keys in eleven locales) and Linux people labels (e4919ae9) landed, Apple verified the same contract at s1676, iOS landed mic policy (29cb7fc7), macOS staged clipboard, and Windows people wording was already spec T5143–T5152 before its HUD-editor spec."],
          defects: ["PRESENCE AND FOLLOW · DEFECTS NAMED",
            "Unknown shown as offline, presence carried by colour alone, a blocked suffix on every row, a follow chip whose label hides its next action or shrinks below the touch floor, guessed macOS people keys, and policy, staged or spec work presented as a shipped screen are defects."],
        };

  // D1146 (mirror 848): MCP full control and touch floors — same copy as vanilla.
  const mcpControlFloorsMode = (state.mcpControlFloors || {}).mode || "control";
        const MCPCONTROLFLOORS_COPY = {
          control: ["FULL CONTROL IS A NAMED PROFILE, OFF UNTIL CHOSEN",
            "Android merged MCP full control (PR #2433, nine tools under a FULL_CONTROL profile over relay frames) — the surface must name that profile, show plainly while it is on, use a fresh token per enable, and let toggling off revoke it at once; control is never a silent background state."],
          floors: ["CHIPS AND HUD CONTROLS KEEP THEIR TOUCH FLOOR",
            "Android raised chips to a 48dp floor and Apple held HUD controls at 44pt — the hit area is what counts, not the icon inside it, with clear space between neighbours so a fingertip cannot land on the wrong chip or HUD button."],
          sync: ["BOUNDED SYNC, HONEST CADENCE",
            "Apple s1677 syncs the scene at 4Hz and Android caps poll elapsed time (onPollElapsed) — presentation must not promise fresher state than that bounded cadence delivers, and a capped poll reads as waiting, not as a frozen or failed world."],
          shells: ["WHO LANDED WHAT, SAID PLAINLY",
            "Android MCP full control merged at PR #2433 with the 48dp chip floor and poll caps, Apple landed s1677 scene-sync plus the HUD floor and the s1678 banner (dfd0d972), Linux script-caution landed (f8890d57), iOS staged the mic recorder shell, macOS staged people presence, and Windows AutoBugReporter is spec T5183–T5192."],
          defects: ["CONTROL AND FLOORS · DEFECTS NAMED",
            "Full control on without its profile named, a token surviving toggle-off, chips or HUD controls below 48dp/44pt or crowded into neighbour taps, sync copy promising live state past its cadence, and staged or spec work presented as shipped are defects."],
        };

  // D1148 (mirror 849): chat assist collapse and mic shell — same copy as vanilla.
  const chatAssistCollapseMode = (state.chatAssistCollapse || {}).mode || "idle";
        const CHATASSISTCOLLAPSE_COPY = {
          idle: ["IDLE ASSIST TUCKS AWAY, COMPOSER STAYS",
            "Apple s1679 collapses the idle chat assist strip behind an inline recall trigger, mirroring Android 86f23a98 — when assist has nothing to offer, the composer is the primary layer and the strip stops charging every glance for a rarely used control."],
          recall: ["ONE LABELLED TRIGGER BRINGS IT BACK",
            "The recall trigger stays inline where the strip was, named for what it reopens and reachable by touch and keyboard alike — never hover-only — and expanding restores the assist without losing the draft, the focus, or the scroll position; collapsing never hides Send or anything required."],
          mic: ["A MIC SHELL IS NOT A RECORDER YET",
            "iOS landed MicRecorderShellPolicy (7ed559c6) with upload_mic localisation in eleven locales and the sheet wiring still owed — until that wiring lands, no surface may present the shell as a working recorder or offer a record action that goes nowhere."],
          shells: ["ORIGIN, LANDED, SPEC — NAMED APART",
            "Android is the origin (86f23a98; its c849 commit 382c0ad3 was spotless formatting only, no new contract), Apple landed s1679 (543ba699) and the iOS mic shell (7ed559c6), Linux landed ChatAssistCollapsePolicy (23dee507), Windows holds spec T5203–T5212, and macOS still owes the chat-assist collapse."],
          defects: ["ASSIST COLLAPSE · DEFECTS NAMED",
            "An idle strip permanently occupying the composer, an unlabelled or hover-only recall trigger, expanding that drops the draft, focus or scroll, collapsing that hides Send, a mic shell dressed as a working recorder, and format-only, spec or staged work presented as shipped are defects."],
        };

  // D1151 (mirror 850): zen and HUD cluster visibility — same copy as vanilla.
  const zenHudVisibilityMode = (state.zenHudVisibility || {}).mode || "zen";
        const ZENHUDVISIBILITY_COPY = {
          zen: ["ZEN IS A NAMED PRESET, NOT A VANISHING ACT",
            "Android's c850 Zen/HUD contract (382c0ad3..8cdf35fa) treats quiet as a chosen preset: entering Zen hides the HUD cluster as one named state the user can see, leave, and return to — never a side effect that strands controls with no labelled way back."],
          restore: ["THE RESTORE CHIP IS PART OF THE FEATURE",
            "Hiding the cluster without its restore chip is half a feature: iOS landed HudClusterVisibilitySettings (8bffcf9c) with the restore chip still owed, so until that chip ships the hidden state must keep a visible, keyboard-reachable way back at a full touch target."],
          cluster: ["ELEMENTS TOGGLE, THE CLUSTER REMEMBERS",
            "Visibility is per element inside one remembered cluster setting, not a pile of independent switches that forget each other — cockpit gating and hud_visibility localisation in eleven locales are still owed on iOS, and the setting must survive leaving and re-entering Zen unchanged."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "iOS landed the cluster-visibility settings (8bffcf9c, UNVERIFIED-ON-APPLE), Linux landed MCP full control (b2477a0d), macOS staged the chat-assist collapse behind its gate, Windows holds inventory-filter spec T5233-T5242, and Android's contracts A-G are spec-recorded — none of staged or spec work is a shipped screen."],
          defects: ["ZEN VISIBILITY · DEFECTS NAMED",
            "A Zen state with no labelled exit, a hidden cluster whose restore chip is missing or below the touch floor, element toggles that forget the cluster setting, English-only hud_visibility wording, and staged or spec work presented as shipped are defects."],
        };

  // D1153 (mirror 851): share-picker friend presence — same copy as vanilla.
  const shareFriendPresenceMode = (state.shareFriendPresence || {}).mode || "online";
        const SHAREFRIENDPRESENCE_COPY = {
          online: ["ONLINE FRIENDS FIRST, BY PRESENCE NOT BY LABEL",
            "Android's share-picker presence work (e3891584) puts reachable friends at the top of the recipient list: presence is the primary field when the job is choosing who can receive now, so online friends sort first and the rest follow without disappearing."],
          unknown: ["UNKNOWN READS AS A DASH, NEVER AS OFFLINE",
            "When presence is not known the picker shows —, not an offline claim: two presence keys in eleven locales carry the wording, and unknown stays a secondary, honest state beside the name rather than a guess dressed as fact."],
          sortvalue: ["SORT ON THE VALUE, SPEAK THE LABEL",
            "Ordering keys on the presence value itself, never on its translated label: Android's sort by localized-label equality was flagged, not copied, because renaming a locale must not reorder the list — labels are for reading, values are for sorting."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "Linux landed the share-friend status, iOS staged ShareFriendStatusPolicy (replica 9/9, UNVERIFIED-ON-APPLE), Windows holds spec T5253-T5262, macOS staged the HUD-visibility catalog from Apple a62d8259, and Android's lifecycle migration (81be326f) is internal with no surface to copy."],
          defects: ["SHARE PRESENCE · DEFECTS NAMED",
            "Unknown shown as offline, online friends buried under unreachable ones, sorting that breaks when a label is translated, presence carried by colour alone with no word or dash, and staged or spec work presented as shipped are defects."],
        };

  // D1155 (mirror 852): declutter and HUD cockpit — same copy as vanilla.
  const declutterHudCockpitMode = (state.declutterHudCockpit || {}).mode || "declutter";
        const DECLUTTERHUDCOCKPIT_COPY = {
          declutter: ["DECLUTTER IS A NAMED PRESET, NOT A DISAPPEARANCE",
            "Android 81be326f..ac80038d declutter slices s8/s5/s3 tuck secondary chrome behind labelled exits: like a minimal HUD preset, what hides is named, what remains stays usable, and restoring the full cluster is one obvious step, never a hunt."],
          gestures: ["GESTURES SHEET AND AO HEADER STAY REACHABLE",
            "The same Android train carries the Gestures sheet and AO header: declutter may fold panels, but the sheet opener and the AO header keep their place and touch floor, so animation control is never buried under the tidying."],
          channel: ["WORLD CHAT NAMES ITS CHANNEL IN EVERY LOCALE",
            "Apple s1683 gives the world-chat channel two keys in eleven locales and Android adds map and More wording x11: the channel a message will land in is spoken in the reader's language before sending, not inferred from an icon."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "Linux landed the HUD visibility catalog 14x11 (fc52211d, record bfcd71a8), iOS staged HudCockpitGatePolicy (replica 5/5, UNVERIFIED-ON-APPLE), macOS staged MacWorldChatChannel852 (22/22) with hud_visibility verbatim x11 still owed, Windows holds spec T5283-T5292, and Apple s1684 teleport defaults (c74160e7) landed mid-leg."],
          defects: ["DECLUTTER AND COCKPIT · DEFECTS NAMED",
            "A declutter state with no labelled exit, a Gestures sheet or AO header folded below its touch floor, a world-chat channel named in English only, HUD visibility wording missing from any of the eleven locales, and staged or spec work presented as shipped are defects."],
        };

  // D1157 (mirror 853): keyboard, D-pad and HUD focus — same copy as vanilla.
  const keyboardHudFocusMode = (state.keyboardHudFocus || {}).mode || "keys";
        const KEYBOARDHUDFOCUS_COPY = {
          keys: ["KEYBOARD AND D-PAD REACH THE HUD AND THE DRESSING ROOM",
            "Android ac80038d..96b394e3 lane1 verify pins the keyboard and D-pad paths through HUD controls and dressing: every stop is reachable by focus movement alone, focus stays visible at each stop, and no step quietly requires a pointer."],
          plural: ["UNREAD COUNTS PLURALIZE BY RULE, NOT BY APPENDING S",
            "The same Android train carries the unread-plural contract: one unread message reads singular and many read plural under each locale's own plural rules, so the count sentence is grammatical before it is translated."],
          slash: ["SLASH USAGE ANSWERS IN THE READER'S LANGUAGE",
            "Apple c74160e7..a3ca81e0 s1685 gives slash-command usage eighteen keys in eleven locales: a mistyped or bare slash command explains itself in the reader's language instead of falling back to English."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "iOS landed the HudCockpitGatePolicy seam ac1bec5c (live wiring and chip render still owed, UNVERIFIED-ON-APPLE) and Linux landed WorldChatChannelL10nPolicy 5f80d41c with record a3d3ab88; macOS staged MacHudVisibilityLabels853 verbatim 14x11, Android holds spec contracts A-D, and Windows holds transcript-search and IM-inbox spec T5303-T5312."],
          defects: ["KEYBOARD AND HUD FOCUS · DEFECTS NAMED",
            "A HUD or dressing control reachable only by pointer, focus that vanishes or traps with no obvious exit, an unread count pluralized by appending s, slash usage answered in English only, and staged or spec work presented as shipped are defects."],
        };

  // D1159 (mirror 854): phototools header, Gestures density and restore chip — same copy as vanilla.
  const lookHeaderRestoreMode = (state.lookHeaderRestore || {}).mode || "reflow";
        const LOOKHEADERRESTORE_COPY = {
          reflow: ["NARROW HEADERS STACK, THEY DO NOT SQUEEZE",
            "Android eb3506e4 reflows the phototools Look header when width runs out: title and actions stack in reading order at full touch size instead of truncating labels or shrinking targets to fit one row."],
          density: ["GESTURES SPACING READS THE DENSITY TOKEN",
            "Android 70d32472 moves Gestures sheet spacing onto the density token: compact and comfortable change the gaps from one named value, never from constants scattered through the sheet."],
          chip: ["THE RESTORE CHIP APPEARS ONLY WHEN IT HAS WORK",
            "Apple 86cf037f s1686 wires the live HUD cockpit gate and restore chip, with the iOS truth table landed at 3f2fc949: the chip shows exactly when a primary control is hidden outside zen and snapshot, and stays away otherwise."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "iOS landed the cockpit truth table 3f2fc949 and Linux landed the cockpit gate 9b6bc06b; macOS staged the cockpit wiring, Android holds the phototools and Gestures changes as spec-side contracts, and Windows holds phototools spec T5333-T5342."],
          defects: ["HEADER, DENSITY AND CHIP · DEFECTS NAMED",
            "A narrow header that truncates or shrinks its targets, Gestures spacing hard-coded past the density token, a restore chip shown with nothing hidden or missing when a primary is hidden outside zen and snapshot, and staged or spec work presented as shipped are defects."],
        };

  // D1161 (mirror 855): Gestures quick-play labels and Mini-Map chip — same copy as vanilla.
  const gestureLabelsMiniMapMode = (state.gestureLabelsMiniMap || {}).mode || "labels";
        const GESTURELABELSMINIMAP_COPY = {
          labels: ["QUICK-PLAY LABELS SPEAK THE READER'S LANGUAGE",
            "Apple fa67f05e s1688 brings the Gestures quick-play labels onto 31 namespaced world_gestures_* keys across eleven locales, following the Android aea0d64b origin: every label resolves by key, never from a hard-coded English string in the sheet."],
          fallback: ["A MISSING FIELD FALLS BACK ALONE",
            "Degradation is per field: when one label lacks a translation, that field alone reads in English while its neighbours stay in the reader's locale — a single gap never flips the whole sheet, and a raw key is never shown."],
          chip: ["THE MINI-MAP CHIP MOUNTS ONLY WHEN IT MAY",
            "iOS fb74c3d5 lands the Mini-Map chip mount policy: the chip appears exactly when its gate is open and a slot is free, and stays away during snapshot, so a capture never carries stray chrome."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "iOS landed the labels fa67f05e and the chip mount fb74c3d5, Linux landed the Gestures policy 38a34f7a, Android is verified-already at the origin, macOS staged its labels, and Windows holds spec T5353-T5362."],
          defects: ["LABELS AND CHIP · DEFECTS NAMED",
            "A hard-coded quick-play label, one missing translation flipping the whole sheet to English or leaking a raw key, a Mini-Map chip shown with its gate closed, no free slot or during snapshot, and staged or spec work presented as shipped are defects."],
        };
  // D1163 (mirror 856): Gestures gate, panel mount and density — same copy as vanilla.
  const gestureGatePanelMode = (state.gestureGatePanel || {}).mode || "gate";
        const GESTUREGATEPANEL_COPY = {
          gate: ["A DISABLED GESTURE STAYS SILENT IN CHAT",
            "iOS a86b25b8 wires the gestures_enabled gate into chat: with gestures off, a typed trigger word passes through as plain text — no expansion, no animation, no sound — so the switch the reader set is the behaviour they get."],
          panel: ["THE PANEL OPENS WHERE THE SHELL LIVES",
            "macOS stages the Gestures panel mount as a popover on the main window with an aux-window seat when detached: one panel, one state, whichever surface hosts it, and closing either seat never resets the reader's selection."],
          density: ["DENSITY MOVES SPACING, NEVER MEANING",
            "Windows spec T5383-T5392 carries the Gestures density rows: compact and comfortable change row spacing from the density token alone — labels, order and touch floor stay put, so a denser list is the same list, closer together."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "iOS landed the chat-trigger gate a86b25b8, macOS staged the panel mount, Windows holds density spec T5383-T5392, Android's 31c40108 was a trivial verify-fix with no contract to port, and Linux stays blocked on the flagged tree."],
          defects: ["GATE AND PANEL · DEFECTS NAMED",
            "A trigger expanding while gestures are disabled, a panel mount that forks state between popover and aux window, density that shrinks targets below the floor or reorders rows, and staged or spec work presented as shipped are defects."],
        };
  // D1165 (mirror 857): Gestures manager gate and Mini-Map canvas — same copy as vanilla.
  const gestureManagerCanvasMode = (state.gestureManagerCanvas || {}).mode || "manager";
        const GESTUREMANAGERCANVAS_COPY = {
          manager: ["PLAY STAYS OFF, THE REASON STAYS VISIBLE",
            "Apple s1690 cab231a4 carries gestures_enabled into the Gestures manager: with gestures off a muted banner names the state and Play is disabled, so the refusal is explained in words, never by colour or silence alone."],
          usable: ["ONLY PLAY IS GATED",
            "Search, Edit and New stay usable while Play is off: the reader can still find, fix and author gestures, and only the act the switch forbids is the act that stops."],
          canvas: ["THE MINI-MAP CANVAS FITS ITS CORNER",
            "iOS 6bcb3bcb lands the 256pt Mini-Map corner canvas, clamped to the viewport width minus 16, with a 44pt expand target; the gate, free-slot and snapshot suppression from the chip mount are unchanged."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "iOS landed the manager gate cab231a4 and the corner canvas 6bcb3bcb, macOS staged the Gestures gate, Windows holds manager-gating spec T5403-T5412, Android D970 typing, toast and far-touch were verified already present, and Linux stays blocked on the flagged tree."],
          defects: ["MANAGER AND CANVAS · DEFECTS NAMED",
            "Play enabled while gestures are off, a missing muted banner, search, Edit or New locked with Play, a canvas wider than the viewport minus 16, an expand target under 44pt, a canvas shown with its gate closed, no free slot or during snapshot, and staged or spec work presented as shipped are defects."],
        };
  // D1167 (mirror 858): backface normals, large-index, Mini-Map canvas — same copy as vanilla.
  const backfaceIndexCanvasMode = (state.backfaceIndexCanvas || {}).mode || "backface";
        const BACKFACEINDEXCANVAS_COPY = {
          backface: ["A BACK FACE LIGHTS FROM ITS OWN SIDE",
            "Android 74c28bcf flips the normal for ES2 back faces, so a surface seen from behind is lit for the side facing the viewer instead of borrowing the front face's light and reading inverted or dead."],
          index: ["MESHES COUNT PAST 65,535",
            "The same Android contract carries large meshes past the 16-bit ceiling with unsigned indices or a split above 65,535 faces, so a big build keeps every face rather than truncating or wrapping at the old limit."],
          canvas: ["THE MINI-MAP CANVAS KEEPS ITS RESERVATION HONEST",
            "Android's Mini-Map 256 canvas is specced in Compose with the 192 reservation to reconcile at land time, and macOS staged its corner canvas as MacMiniMapCornerCanvas858; the reserved seat and the drawn canvas must agree before either ships."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "Android landed the backface and large-index contract 74c28bcf, Windows holds the Filament and Vulkan backface spec T5433-T5442, iOS staged bare slash-trigger usage for /shout, /whisper, /say and channel triggers with /me silent, macOS staged the Mini-Map corner canvas, and Linux stays blocked on the flagged tree."],
          defects: ["BACKFACE AND INDEX · DEFECTS NAMED",
            "A back face lit with the front normal, a mesh truncated or wrapped at 65,535, a split that drops or duplicates faces at the seam, a Mini-Map canvas drawn wider than its reservation, a bare slash trigger failing silently or /me answering with usage, and staged or spec work presented as shipped are defects."],
        };
  // D1169 (mirror 859): declutter overflow, bare slash trigger — same copy as vanilla.
  const declutterSlashMode = (state.declutterSlash || {}).mode || "declutter";
        const DECLUTTERSLASH_COPY = {
          declutter: ["PRIMARY ACTIONS STAY IN SIGHT",
            "iOS declutter-12 e7845c64 tucks the long tail of header actions behind one explicit overflow affordance, so the actions people reach for most stay visible and the rest are one deliberate gesture away instead of crowding the bar."],
          slash: ["A BARE SLASH TRIGGER ANSWERS WITH USAGE",
            "iOS slash bare-trigger 71fab0b6 makes /shout, /whisper, /say and channel triggers typed with nothing after them answer with their usage line, so an unfinished command teaches its own shape instead of failing silently or sending an empty message."],
          bareme: ["BARE /ME IS THE ONE DIVERGENCE TO SETTLE",
            "Android treats a bare /me as literal text on channel 0 while iOS stays silent, and that split is a design call still to settle; whichever way it lands, both shells must do the same thing and say so in the usage copy."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "iOS landed declutter-12 e7845c64 and slash bare-trigger 71fab0b6 and staged declutter-5 HeaderActionCollapsePolicy, macOS staged MacSlashBareTriggerUsage859, Windows holds the slash bare-trigger spec T5453-T5462, Android holds its spec with the bare-/me divergence flagged, and Linux stays blocked on the flagged tree."],
          defects: ["DECLUTTER AND SLASH · DEFECTS NAMED",
            "A primary action hidden behind overflow, a collapsed action nobody can recognise or reach by keyboard, a bare slash trigger failing silently or sending empty, /me behaving differently per shell, and staged or spec work presented as shipped are defects."],
        };
  // D1171 (mirror 860): HUD clusters, chat chrome overflow — same copy as vanilla.
  const hudClustersMode = (state.hudClusters || {}).mode || "clusters";
        const HUDCLUSTERS_COPY = {
          clusters: ["ONE ROW EARNS THE DEFAULT",
            "Android 624b7af2 keeps HUD controls to a single 48dp row by default, so the controls used on most visits stay in reach without spending the 3D view on the long tail."],
          posture: ["CONTEXT OPENS THE CLUSTER",
            "Flying or a posture change expands the relevant HUD cluster, coverage stays inside its budget, and secondary actions sit two taps away — tucked, but never hidden without a visible way in."],
          chat: ["CHAT CHROME TUCKS BY THE SAME RULE",
            "Apple declutter-3 1f69a376 moves occasional chat chrome behind overflow while the composer and its primary actions remain visible; macOS staged the same overflow as MacChatChromeOverflow860."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "Android landed the HUD clusters in 624b7af2 and Apple landed declutter-3 1f69a376 with Stitch #468 minimap parcel overlay and #509 Experiences; iOS staged HudPostureDisclosurePolicy, macOS staged MacChatChromeOverflow860, Windows holds the script-permission Experience card spec T5483-T5492, Android holds its c860 spec, and Linux stays blocked on the flagged tree."],
          defects: ["HUD CLUSTERS · DEFECTS NAMED",
            "A required HUD action tucked with no signal, a cluster expanding without a context change, coverage over budget, a secondary action needing more than two taps, #468 shipped twice without a parity check, an Experience permission card granting silently, and staged or spec work presented as shipped are defects."],
        };
  // D1173 (mirror 861): declutter-5, HUD posture — same copy as vanilla.
  const hudPostureMode = (state.hudPosture || {}).mode || "declutter";
        const HUDPOSTURE_COPY = {
          declutter: ["FIVE ACTIONS, ONE QUIET ROW",
            "Apple declutter-5 f8ef0724 keeps the five everyday header actions in sight and tucks the rest behind one clearly signalled overflow — the lightest affordance that does the job, inline rather than a blocking dialog."],
          posture: ["POSTURE OPENS IN PLACE",
            "Apple HUD posture 84e8e324, wired on iOS in 77be2da3, expands the posture cluster in place with its expander beside Sit and Stand, so the avatar stays in view while the extra controls appear."],
          hatch: ["A DUPLICATE IS NOT A SECOND FEATURE",
            "Android verified the #468 minimap parcel overlay as a duplicate and queued its hatch-cue gap: the overlay ships once, and a for-sale or auction hatch must read by pattern and label, never by colour alone."],
          shells: ["LANDED, STAGED, SPEC — NAMED APART",
            "iOS landed the posture wiring in 77be2da3; macOS staged MacHudPostureDisclosure861; Android holds its c861 spec at e1587293 verify-only and Windows the HUD posture spec T5503-T5512; Linux stays blocked on the flagged tree."],
          defects: ["HUD POSTURE · DEFECTS NAMED",
            "An expander that does not look like a trigger, posture controls opening in a modal that hides the avatar, Sit or Stand tucked out of reach, #468 shipped twice, a hatch readable only by colour, and staged or spec work presented as shipped are defects."],
        };
  // D1175 (mirror 862): hatch cue, HUD coverage — same copy as vanilla.
  const hatchCoverageMode = (state.hatchCoverage || {}).mode || "hatch";
        const HATCHCOVERAGE_COPY = {
          hatch: ["HATCH READS WITHOUT COLOUR",
            "Android's c862 spec gives for-sale and auction parcels on the minimap a hatch pattern as well as a tint, so the parcel state survives the grayscale test — pattern and label carry the meaning, colour only helps; the land-time assert keeps showParcelsForSale out of ParcelOverlayCacheKey."],
          coverage: ["HUD COVERAGE HAS A BUDGET",
            "Windows spec T5533-T5542 budgets how much of the view HUD chrome may cover and consolidates the joystick controls into that budget instead of stacking a second cluster over the scene."],
          catalog: ["ELEVEN POSTURES, ONE CATALOG",
            "iOS staged the world_posture_controls_cd catalog at eleven entries as fragment, seam and test, and macOS staged MacHeaderActionCollapse862 carrying declutter-5 — one shared catalog, each shell wiring it in its own chrome."],
          shells: ["NOTHING LANDED, NAMED APART",
            "No platform landed in c862: iOS and macOS staged, Android and Windows hold specs, Linux stays blocked on the flagged tree; mid-leg, Apple merged PR #500 Animation Explorer at 7d59f73d and Android's 5f39b633 PSS verify awaited its audit."],
          defects: ["HATCH AND COVERAGE · DEFECTS NAMED",
            "A for-sale or auction parcel readable only by tint, a hatch that vanishes in grayscale, showParcelsForSale creeping into the overlay cache key, HUD chrome over its coverage budget, a posture entry outside the shared catalog, and staged or spec work presented as shipped are defects."],
        };
  // D1177 (mirror 863): hatch assert, posture catalog — same copy as vanilla.
  const hatchAssertMode = (state.hatchAssert || {}).mode || "hatch";
        const HATCHASSERT_COPY = {
          hatch: ["HATCH RIDES THE SALE QUADS",
            "Android's c863 correction puts the for-sale and auction hatch on the per-draw sale quads gated by showParcelsForSale, precomputed in world space and clipped to each run — never in the cached ownership bitmap, and showParcelsForSale stays out of ParcelOverlayCacheKey so toggling sale cannot serve a stale bitmap or force pointless rebuilds."],
          floor: ["EIGHT PIXELS OR NO HATCH",
            "For-sale runs hatch one way and auction runs cross-hatch, 194 segments on a 64-wide run and 12,416 worst case before culling; below an 8px projected cell the hatch is skipped and the fill remains, so the pattern never turns to texture noise, and with no legend surface the menu keeps its check icon and label only."],
          catalog: ["ELEVEN POSTURES LANDED ON IOS",
            "iOS landed the world_posture_controls_cd catalog at eleven entries verbatim from Android with a localized chip, and macOS staged the same catalog as MacPostureControlsCatalog863 — one catalog, landed and staged named apart."],
          gateway: ["EXPERIENCES GATEWAY, SPEC ONLY",
            "Windows holds the parcel RegionExperiences mutation gateway as spec T5553-T5562, Android's hatch stays spec-only behind its held queue, and Linux remains blocked on the flagged tree — no shell presents spec or staged work as shipped."],
          defects: ["HATCH ASSERT · DEFECTS NAMED",
            "Hatch baked into the ownership bitmap, showParcelsForSale added to the cache key, a 196-segment count, hatch drawn below the 8px cell floor, a legend invented where none exists, a posture outside the eleven-entry catalog, and staged or spec work presented as shipped are defects."],
        };
  // D1179 (mirror 864): startup voice guard — same copy as vanilla.
  const voiceGuardMode = (state.voiceGuard || {}).mode || "guard";
        const VOICEGUARD_COPY = {
          guard: ["STARTUP DISCONNECTED IS NOT A DROP",
            "Android's c864 guard (32666c2e, PR #2467) only treats DISCONNECTED as a drop when a non-disconnected phase was seen first and the state is still DISCONNECTED — a startup or superseded DISCONNECTED is the idle state, not an error, so it clears nothing and raises no dropped-call feedback."],
          clear: ["CONTINUITY AND INCOMING CLEAR BY DIFFERENT RULES",
            "Under that gate, call continuity clears only when no auto-reconnect is coming, so a pending reconnect keeps what it needs to resume; the incoming-call trio clears under the gate regardless of auto-reconnect — the asymmetry is verbatim from Android, not a symmetry to tidy."],
          flush: ["AN ENDED CONFERENCE FLUSHES AS FAILED",
            "When the conference has already ended, the flush invariant reports FAILED with its exact reason rather than a generic failure, so the feedback names what actually happened and what, if anything, the user can do next."],
          shells: ["IOS LANDED, THE REST NAMED APART",
            "iOS landed the translation as DisconnectVoiceClearPlan with hasSeenNonDisconnectedPhase (77f3c35e, host wiring still owed), macOS staged MacStartupVoiceGuard864, Windows holds spec T5573-T5582, Android's own leg stayed spec-only behind its lock, and Linux remains blocked on the flagged tree."],
          defects: ["VOICE GUARD · DEFECTS NAMED",
            "Clearing continuity on a startup DISCONNECTED, showing a dropped-call error before any live phase, clearing continuity while auto-reconnect is pending, sparing the incoming trio because a reconnect is coming, a generic flush failure without its exact reason, and staged or spec work presented as shipped are defects."],
        };
  // D1181 (mirror 865): typed kind, localized label — same copy as vanilla.
  const typedLabelsMode = (state.typedLabels || {}).mode || "typed";
        const TYPEDLABELS_COPY = {
          typed: ["THE KIND IS TYPED, THE LABEL IS LOCALIZED",
            "Android's c865 i18n train (18 commits to bd67a228, held queue empty) makes XrRuntimeKind and the VSync badge typed values whose words come from the locale table — code compares the kind, the surface shows the localized label, and no banner hardcodes English."],
          locales: ["ENGLISH UNCHANGED, ELEVEN LOCALES CARRIED",
            "The English strings stay byte-identical through the train while all eleven locales carry the new labels, so a typed kind never falls back to a raw key or an English sentence in a non-English session; containers flex for longer translations instead of truncating them."],
          override: ["RENDER OVERRIDE AND ARC, ELEVEN STRINGS",
            "Apple's render-override and ARC work (9274f63f) carries eleven localized strings with the same typed-kind pattern, and macOS staged that treatment — the override names what it forces in the user's language, not in a developer's shorthand."],
          shells: ["BIOMETRIC FAILURE LANDED, THE REST NAMED APART",
            "iOS landed the biometric launch-failure copy across eleven locales (049cb5d8), macOS staged render-override/ARC, Windows holds the VSync badge as spec T5593-T5602, and Linux remains blocked on the flagged tree."],
          defects: ["TYPED LABELS · DEFECTS NAMED",
            "Comparing a localized label as if it were the kind, a hardcoded English banner, a raw string key shown to the user, English copy drifting during an i18n train, a container sized only for English, and staged or spec work presented as shipped are defects."],
        };
  // D1183 (mirror 866): pad labels, editor history — same copy as vanilla.
  const padLabelsMode = (state.padLabels || {}).mode || "buttons";
        const PADLABELS_COPY = {
          buttons: ["BUTTON NAME AND SL HINT, ONE PAIR",
            "Android fa368a1b carries 32 gamepad keys across eleven locales: each button's name and its Second Life hint are a localized pair resolved from the typed button, so the hint never drifts into English beside a translated name."],
          actions: ["SHORT ACTION AND STICK WORDS, 33 KEYS",
            "Android 01e768d2 adds 33 controller keys across eleven locales for the short action and stick words; labels come from keys namespaced by feature, never concatenated fragments, and containers flex for longer translations instead of clipping them."],
          history: ["LSL HISTORY IS CAPPED, REDO CLEARS ON EDIT",
            "The LSL editor undo/redo contract (Android e8b7317d) bounds the history instead of growing it without limit, and a fresh edit clears the redo stack so redo can never resurrect a branch the user has already left."],
          shells: ["ANDROID LANDED, THE REST NAMED APART",
            "Android landed the button, action and history work; iOS staged the button keys, macOS staged the face-button labels, Windows holds the treatment as spec T5623-T5632, and Linux remains blocked on the flagged tree."],
          defects: ["PAD LABELS · DEFECTS NAMED",
            "An English button name or hint leaking into a non-English session, a name shown without its hint, concatenated label fragments, a container sized only for English, an uncapped editor history, redo surviving a fresh edit, and staged or spec work presented as shipped are defects."],
        };
  // D1185 (mirror 867): hotspot words, sky chips — same copy as vanilla.
  const hotspotWordsMode = (state.hotspotWords || {}).mode || "hotspot";
        const HOTSPOTWORDS_COPY = {
          hotspot: ["HOTSPOT STATE, SPOKEN IN LOCALE",
            "Android 45ac1b21 carries seven controller hotspot and stick-deflection keys across eleven locales: the spoken state resolves from the typed deflection, quantized in ten-percent steps, and reads centered only when both axes are zero."],
          sky: ["SKY CHIP FROM CATALOG, REGION DEFAULT LOCALIZED",
            "Apple 82c4110e localizes the sky-preset words: a catalog key names an existing chip and never creates one by itself, and Region Default is shown in the reader's locale rather than as a fixed English label."],
          buy: ["OBJECT-BUY WORDS FOLLOW THE LOCALE",
            "The same Apple train (82c4110e) localizes the object-buy strings, so the purchase surface speaks the session locale end to end instead of mixing translated chrome with English buy copy."],
          shells: ["LANDED AND STAGED, NAMED APART",
            "Android landed the hotspot keys and iOS landed its 32 button keys (a2431a4a); macOS staged the hotspot treatment, Windows holds the sky-preset treatment as spec T5643-T5652, and Linux remains blocked on the flagged tree."],
          defects: ["HOTSPOT AND SKY · DEFECTS NAMED",
            "An English hotspot state leaking into a non-English session, centered announced while an axis is deflected, unquantized chatter on every small movement, a catalog key creating a sky chip, Region Default left in English, and staged or spec work presented as shipped are defects."],
        };
  // D1187 (mirror 868): software renderer — same copy as vanilla.
  const softwareRendererMode = (state.softwareRenderer || {}).mode || "detected";
        const SOFTWARERENDERER_COPY = {
          detected: ["SOFTWARE RENDERER, NAMED PLAINLY",
            "Android 1335a264 detects a software GLES renderer and treats it as a named constrained mode, so reduced fidelity is never passed off as the settings the user chose."],
          gated: ["HEAVY PASSES HELD BACK",
            "On the software path, GPU mipmaps, shadows, offscreen post-processing and shader warmup do not run and the terrain array is capped; the hardware path is unchanged."],
          prefs: ["PREFERENCES KEPT, NOT REWRITTEN",
            "The caps are runtime guardrails, not edits to saved graphics choices: back on hardware, the chosen settings return as they were, with nothing to re-pick."],
          shells: ["LANDED AND STAGED, NAMED APART",
            "Android landed the gating (1335a264) and Apple landed hotspot words across eleven locales (d42e1c77); iOS staged the short-action keys, macOS staged its software-renderer caps, Windows holds biometric launch-failed words as spec T5673-T5682, and Linux remains blocked on the flagged tree."],
          defects: ["SOFTWARE RENDERER · DEFECTS NAMED",
            "Silently lowering saved preferences, running the heavy passes until the frame collapses, an unnamed degraded mode, changing the hardware path, and staged or spec work presented as shipped are defects."],
        };
  const actBtn = (primary = false) => ({
    minHeight: "44px",
    padding: "0 14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    cursor: "pointer",
    background: primary ? V.pri : V.surf2,
    color: primary ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink,
    border: "1px solid " + (primary ? V.pri : V.outv),
    borderRadius: V.rs,
    font: "700 10.5px/1 " + t.dfont,
    letterSpacing: ".1em",
    whiteSpace: "nowrap",
  });

  const selectStyle = {
    minHeight: "44px",
    padding: "0 10px",
    borderRadius: V.rs,
    background: V.surf2,
    color: V.ink,
    border: "1px solid " + V.outv,
    font: "600 12px/1 " + t.font,
    cursor: "pointer",
  };

  const categories = [
    "GRAPHICS",
    "CONTROLS",
    "AUDIO & VOICE",
    "NETWORK",
    "GENERAL",
    "UI & DENSITY",
  ];

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: bleed ? "6px" : "10px",
        padding: bleed ? "8px 0 16px" : "8px 16px 16px",
      }}
    >
      {/* Header Banner */}
      <div
        style={{
          padding: pad,
          background: V.surf,
          border: bleed ? "none" : "1px solid " + V.outv,
          borderLeft: bleed ? "4px solid " + V.pri : undefined,
          borderRadius: bleed ? 0 : V.rp,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: V.rs,
              background: V.surf2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: V.pri,
              border: "1px solid " + V.outv,
              flexShrink: 0,
            }}
          >
            <Icon name="settings" size={22} />
          </div>
          <div>
            <div style={{ font: "700 15px/1.2 " + t.dfont, color: V.ink }}>
              Viewer Preferences
            </div>
            <div
              style={{
                font: "400 11px/1.3 " + t.font,
                color: V.ink2,
                marginTop: "2px",
              }}
            >
              Configure rendering quality, input controls, audio mixing,
              network limits, and privacy controls
            </div>
          </div>
        </div>

        <KInteractive
          as="button"
          onClick={() => actions.notify("Preferences saved to local storage")}
          style={actBtn(true)}
          aria-label="Save preferences"
        >
          <Icon name="save" size={13} />
          <span>SAVE CHANGES</span>
        </KInteractive>
      </div>

      {/* Category Pills */}
      <div
        style={{
          display: "flex",
          gap: "6px",
          overflowX: "auto",
          paddingBottom: "2px",
        }}
      >
        {categories.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              style={{
                minHeight: "36px",
                padding: "0 12px",
                borderRadius: V.rs,
                background: active ? V.pri : V.surf2,
                color: active ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink2,
                border: "1px solid " + (active ? V.pri : V.outv),
                font: "700 10.5px/1 " + t.dfont,
                letterSpacing: ".08em",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* GRAPHICS PREFERENCES */}
      {activeCategory === "GRAPHICS" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: bleed ? "4px" : "8px",
          }}
        >
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              RENDER QUALITY & DRAW DISTANCE
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "10px",
              }}
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-draw" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Draw Distance
                </label>
                <select
                  id="pref-draw"
                  value={prefs.draw}
                  onChange={(e) => actions.setPref("draw", e.target.value)}
                  style={selectStyle}
                >
                  <option value="64 m">64 meters (Indoor / Low Lag)</option>
                  <option value="96 m">96 meters (Standard Mainland)</option>
                  <option value="128 m">128 meters (High Vista)</option>
                  <option value="256 m">256 meters (Ultra Scenic)</option>
                  <option value="512 m">512 meters (Full Sim)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-fov" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Field of View — kept across resize, rotation and folding
                </label>
                <select
                  id="pref-fov"
                  value={prefs.fov || "60°"}
                  onChange={(e) => actions.setPref("fov", e.target.value)}
                  style={selectStyle}
                >
                  <option value="45°">45° (Narrow)</option>
                  <option value="60°">60° (Standard)</option>
                  <option value="75°">75° (Wide)</option>
                  <option value="90°">90° (Widest)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-quality" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Quality Preset
                </label>
                <select
                  id="pref-quality"
                  value={prefs.quality}
                  onChange={(e) => actions.setPref("quality", e.target.value)}
                  style={selectStyle}
                >
                  {/* D251 (A6): the 7-tier Android GraphicsPreset ladder
                      (Low..Ultra, Mid recommended) — "Balanced" maps to Mid
                      per GraphicsPreset.byKey; the tier summaries are
                      Android's, verbatim, shown in the line below the grid. */}
                  <option value="Low">Low (Maximum Performance)</option>
                  <option value="Low-Mid">Low-Mid</option>
                  <option value="Mid">Mid (Recommended)</option>
                  <option value="Mid-High">Mid-High</option>
                  <option value="High">High (Fitted Mesh &amp; ALM)</option>
                  <option value="High-Ultra">High-Ultra</option>
                  <option value="Ultra">Ultra (Shadows &amp; Full Shaders)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-fps" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Target Framerate
                </label>
                <select
                  id="pref-fps"
                  value={prefs.fps}
                  onChange={(e) => actions.setPref("fps", e.target.value)}
                  style={selectStyle}
                >
                  <option value="30 fps">30 FPS (Power Saver)</option>
                  <option value="60 fps">60 FPS (Smooth)</option>
                  <option value="120 fps">120 FPS (High Refresh)</option>
                  <option value="Uncapped">Uncapped (Benchmark)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-complexity" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Max Avatar Complexity (ARC)
                </label>
                <select
                  id="pref-complexity"
                  value={prefs.complexity}
                  onChange={(e) =>
                    actions.setPref("complexity", e.target.value)
                  }
                  style={selectStyle}
                >
                  <option value="35 000">35,000 ARC (Jellydoll Crowds)</option>
                  <option value="80 000">80,000 ARC (Standard)</option>
                  <option value="150 000">150,000 ARC (High)</option>
                  <option value="No Limit">No Limit (Render All)</option>
                </select>
              </div>

              {/* D251 (A6): the rest of Android's GraphicsSettingsSection
                  (6bb511b5), stepped selects at the Android defaults and
                  endpoints — the repo has no slider component (D246 idiom). */}
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-maxObjects" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Max Rendered Objects
                </label>
                <select
                  id="pref-maxObjects"
                  value={prefs.maxObjects}
                  onChange={(e) => actions.setPref("maxObjects", e.target.value)}
                  style={selectStyle}
                >
                  <option value="300">300 (Minimum)</option>
                  <option value="500">500</option>
                  <option value="1000">1000 (Default)</option>
                  <option value="1600">1600</option>
                  <option value="2500">2500 (Maximum)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-lodFactor" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Object &amp; Mesh Detail (LOD Factor)
                </label>
                <select
                  id="pref-lodFactor"
                  value={prefs.lodFactor}
                  onChange={(e) => actions.setPref("lodFactor", e.target.value)}
                  style={selectStyle}
                >
                  <option value="0.50×">0.50× (Lowest Detail)</option>
                  <option value="0.75×">0.75×</option>
                  <option value="1.25×">1.25× (Default)</option>
                  <option value="2.00×">2.00×</option>
                  <option value="4.00×">4.00× (Maximum Detail)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-vram" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  GPU Texture Memory (VRAM Budget)
                </label>
                <select
                  id="pref-vram"
                  value={prefs.vram}
                  onChange={(e) => actions.setPref("vram", e.target.value)}
                  style={selectStyle}
                >
                  <option value="64 MB">64 MB</option>
                  <option value="128 MB">128 MB</option>
                  <option value="256 MB">256 MB (Default)</option>
                  <option value="512 MB">512 MB</option>
                  <option value="1024 MB">1024 MB</option>
                </select>
              </div>

              {/* Android's `if (shadowDetail >= 1)` gate, in toggle form:
                  the scale picker only exists while shadows are on. */}
              {toggles.shadows && (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: "6px" }}
                >
                  <label htmlFor="pref-shadowScale" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                    Shadow Map Resolution Scale
                  </label>
                  <select
                    id="pref-shadowScale"
                    value={prefs.shadowScale}
                    onChange={(e) => actions.setPref("shadowScale", e.target.value)}
                    style={selectStyle}
                  >
                    <option value="0.50×">0.50× (Softest)</option>
                    <option value="0.75×">0.75×</option>
                    <option value="1.00×">1.00× (Default)</option>
                    <option value="1.25×">1.25×</option>
                    <option value="1.50×">1.50× (Sharpest)</option>
                  </select>
                </div>
              )}
            </div>

            {/* The selected tier's Android summary, verbatim — the same
                copy the vanilla card shows as the quality row's body. */}
            <div
              style={{
                font: "400 11px/1.4 " + t.font,
                color: V.ink2,
              }}
            >
              {{
                Low: "64m draw · 500 objects · 0.75x LOD · no shadows · max battery",
                "Low-Mid": "96m draw · 750 objects · 1.0x LOD · dynamic sky · no shadows",
                Mid: "128m draw · 1000 objects · 1.25x LOD · sun shadows · glow on",
                "Mid-High": "160m draw · 1300 objects · 1.5x LOD · crisp sun shadows · dynamic res",
                High: "224m draw · 1600 objects · 2.0x LOD · sun + projector shadows · native res",
                "High-Ultra": "320m draw · 2000 objects · 2.5x LOD · high-res shadows & projectors",
                Ultra: "512m draw · 2500 objects · 4.0x LOD · max shadows, VRAM & avatars",
              }[prefs.quality] ||
                "Custom settings — move the slider or pick a tier to apply a standard Second Life quality profile"}
            </div>

            <div
              style={{
                display: "flex",
                gap: "12px",
                borderTop: "1px solid " + V.outv,
                paddingTop: "10px",
                flexWrap: "wrap",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.shadows}
                  onChange={() => actions.toggleSetting("shadows")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Real-Time Atmospheric Shadows</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.battery}
                  onChange={() => actions.toggleSetting("battery")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Battery &amp; Thermal Throttle Protection</span>
              </label>

              {/* D251 (A6): the remaining Android GraphicsSettingsSection
                  toggles, same label-wrapped 44px rows as the D246
                  CONTROLS toggles. */}
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.dynamicResolution}
                  onChange={() => actions.toggleSetting("dynamicResolution")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Dynamic Resolution Scaling</span>
              </label>
              {/* D671: applied render-scale readout, cyclable states. */}
              <div
                data-render-scale={rsMode}
                role="region"
                aria-label={"Render scale state: " + RS_COPY[rsMode][0] + ". " + RS_COPY[rsMode][1]}
                style={{
                  display: "flex", flexDirection: "column", gap: "8px",
                  border: "1px solid " + V.outv, borderRadius: V.rs,
                  background: V.surf2, padding: "10px", margin: "4px 0 8px",
                }}
              >
                <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
                  {RS_COPY[rsMode][0]}
                </div>
                <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
                  {RS_COPY[rsMode][1]}
                </div>
                <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
                  Applied scale is reported as measured; a failed or non-finite reading shows as unknown, never as a guessed 0.50×.
                </div>
                <button
                  type="button"
                  data-render-scale-cycle="true"
                  aria-label="Show next render scale state"
                  onClick={() => actions.cycleRenderScale()}
                  style={{
                    minHeight: "46px", display: "flex", alignItems: "center",
                    justifyContent: "center", border: "1px solid " + V.outv,
                    borderRadius: V.rs, background: "transparent",
                    font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                    color: V.ink, cursor: "pointer",
                  }}
                >
                  NEXT STATE
                </button>
              </div>

              {/* D677: planet render-budget readout, cyclable states. */}
              <div
                data-planet-budget={pbMode}
                role="region"
                aria-label={"Planet budget state: " + PB_COPY[pbMode][0] + ". " + PB_COPY[pbMode][1]}
                style={{
                  display: "flex", flexDirection: "column", gap: "8px",
                  border: "1px solid " + V.outv, borderRadius: V.rs,
                  background: V.surf2, padding: "10px", margin: "4px 0 8px",
                }}
              >
                <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
                  {PB_COPY[pbMode][0]}
                </div>
                <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
                  {PB_COPY[pbMode][1]}
                </div>
                <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
                  Applied budget, cap reason and scale are reported as measured; unknown stays unknown, and Leave planet is never disabled by a budget state.
                </div>
                <button
                  type="button"
                  data-planet-budget-cycle="true"
                  aria-label="Show next planet budget state"
                  onClick={() => actions.cyclePlanetBudget()}
                  style={{
                    minHeight: "46px", display: "flex", alignItems: "center",
                    justifyContent: "center", border: "1px solid " + V.outv,
                    borderRadius: V.rs, background: "transparent",
                    font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                    color: V.ink, cursor: "pointer",
                  }}
                >
                  NEXT STATE
                </button>
              </div>

              {/* D679: single viewport-host readout, cyclable states. */}
              <div
                data-viewport-host={vhMode}
                role="region"
                aria-label={"Viewport host state: " + VH_COPY[vhMode][0] + ". " + VH_COPY[vhMode][1]}
                style={{
                  display: "flex", flexDirection: "column", gap: "8px",
                  border: "1px solid " + V.outv, borderRadius: V.rs,
                  background: V.surf2, padding: "10px", margin: "4px 0 8px",
                }}
              >
                <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
                  {VH_COPY[vhMode][0]}
                </div>
                <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
                  {VH_COPY[vhMode][1]}
                </div>
                <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
                  One host, backend-keyed; recreation preserves camera, FOV and selection, and cache and LOD readings are reported as measured.
                </div>
                <button
                  type="button"
                  data-viewport-host-cycle="true"
                  aria-label="Show next viewport host state"
                  onClick={() => actions.cycleViewportHost()}
                  style={{
                    minHeight: "46px", display: "flex", alignItems: "center",
                    justifyContent: "center", border: "1px solid " + V.outv,
                    borderRadius: V.rs, background: "transparent",
                    font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                    color: V.ink, cursor: "pointer",
                  }}
                >
                  NEXT STATE
                </button>
              </div>

              {/* D681: platform-build readout, cyclable states. */}
              <div
                data-platform-build={pfMode}
                role="region"
                aria-label={"Platform build state: " + PF_COPY[pfMode][0] + ". " + PF_COPY[pfMode][1]}
                style={{
                  display: "flex", flexDirection: "column", gap: "8px",
                  border: "1px solid " + V.outv, borderRadius: V.rs,
                  background: V.surf2, padding: "10px", margin: "4px 0 8px",
                }}
              >
                <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
                  {PF_COPY[pfMode][0]}
                </div>
                <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
                  {PF_COPY[pfMode][1]}
                </div>
                <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
                  Same capability on every platform, each slice named; an absent slice is labelled with its reason, never silent.
                </div>
                <button
                  type="button"
                  data-platform-build-cycle="true"
                  aria-label="Show next platform build state"
                  onClick={() => actions.cyclePlatformBuild()}
                  style={{
                    minHeight: "46px", display: "flex", alignItems: "center",
                    justifyContent: "center", border: "1px solid " + V.outv,
                    borderRadius: V.rs, background: "transparent",
                    font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                    color: V.ink, cursor: "pointer",
                  }}
                >
                  NEXT STATE
                </button>
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.predictivePreload}
                  onChange={() => actions.toggleSetting("predictivePreload")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Predictive Texture Preloading</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.gpuSkinning}
                  onChange={() => actions.toggleSetting("gpuSkinning")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Hardware Bone Skinning (GPU)</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.skyIbl}
                  onChange={() => actions.toggleSetting("skyIbl")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>
                  Atmospheric / Dynamic Sky Lighting — horizon-faded sun/moon
                  discs, sky tone-mapped once, fullbright stays fullbright
                </span>
              </label>

              {/* D643 (Android PR #538, mirror 564; C.16): My Environments
                  picker — filters with counts, search, Active badge, RLVA
                  banner, Use Shared; no-match never reads as empty
                  inventory, unknown subtype never reads as Sky. */}
              <div data-env-picker style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ font: "700 12px/1 " + t.font, color: V.ink }}>My Environments</div>
                <div role="status" style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
                  Inventory folders loaded · {ENVIRONMENTS.length} environments · showing {envRows.length}
                </div>
                <div style={{ border: "1px solid " + V.warn, borderRadius: V.rs, padding: "8px 10px", font: "400 11px/1.5 " + t.font, color: V.ink }}>
                  RLVA locked — parcel/grid apply is disabled here; applying locally to your own view still works.
                </div>
                <input
                  value={envQuery}
                  onChange={(e) => setEnvQuery(e.target.value)}
                  placeholder="Search environments by name"
                  aria-label="Search environments by name"
                  style={{ minHeight: "44px", padding: "0 10px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf, color: V.ink, font: "400 12px/1 " + t.font }}
                />
                <div role="radiogroup" aria-label="Filter environments by type" style={{ display: "flex", gap: "6px", overflowX: "auto" }}>
                  {["All", "Sky", "Water", "Day Cycle"].map((f) => (
                    <button
                      key={f}
                      role="radio"
                      aria-checked={envFilter === f}
                      onClick={() => setEnvFilter(f)}
                      style={{ flex: "none", minHeight: "44px", padding: "0 12px", border: "1px solid " + (envFilter === f ? V.pri : V.outv), borderRadius: V.rs, background: envFilter === f ? V.surf2 : "transparent", color: envFilter === f ? V.pri : V.ink, font: "600 10.5px/1 " + t.font, cursor: "pointer" }}
                    >
                      {f} ({f === "All" ? ENVIRONMENTS.length : ENVIRONMENTS.filter((e) => e.kind === f).length})
                    </button>
                  ))}
                </div>
                {envRows.length === 0 && (
                  <>
                    <div role="status" style={{ font: "400 12px/1.6 " + t.font, color: V.ink2 }}>
                      No environments match {envQuery.trim() ? "\u201c" + envQuery.trim() + "\u201d" : "this filter"}
                      {envFilter !== "All" ? " in " + envFilter : ""} — your inventory is not empty; clear the search or pick All.
                    </div>
                    <button
                      onClick={() => { setEnvFilter("All"); setEnvQuery(""); }}
                      style={{ minHeight: "44px", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", color: V.pri, font: "700 11px/1 " + t.font, cursor: "pointer" }}
                    >
                      CLEAR SEARCH + FILTER
                    </button>
                  </>
                )}
                {envRows.map((e) => (
                  <div
                    key={e.name}
                    style={{ minHeight: "56px", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", border: envActive === e.name ? "2px solid " + V.pri : "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "8px 10px" }}
                  >
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", font: "600 12px/1.4 " + t.font, color: V.ink }}>{e.name}</span>
                      <span style={{ display: "block", font: "400 11px/1.4 " + t.font, color: V.ink2 }}>
                        {e.kind === "Unknown type" ? "Unknown type — subtype not reported, not assumed Sky" : e.kind}
                      </span>
                    </span>
                    {envActive === e.name && (
                      <span style={{ flex: "none", padding: "4px 8px", borderRadius: "999px", background: V.bdg, color: V.onbdg, font: "700 10px/1 " + t.font }}>ACTIVE</span>
                    )}
                    <button
                      aria-label={"Apply " + e.name + " locally"}
                      onClick={() => { setEnvActive(e.name); actions.notify(e.name + " applied locally"); }}
                      style={{ flex: "none", minHeight: "44px", padding: "0 10px", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", color: V.pri, font: "700 10.5px/1 " + t.font, cursor: "pointer" }}
                    >
                      APPLY LOCAL
                    </button>
                    <button
                      aria-label={"Apply " + e.name + " to parcel (RLVA locked)"}
                      aria-disabled="true"
                      onClick={() => actions.notify("Parcel apply is RLVA-locked — local apply still works")}
                      style={{ flex: "none", minHeight: "44px", padding: "0 10px", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", color: V.ink2, opacity: 0.72, font: "700 10.5px/1 " + t.font, cursor: "pointer" }}
                    >
                      PARCEL
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => { setEnvActive("Shared"); actions.notify("Using the shared region environment"); }}
                  style={{ minHeight: "44px", border: "1px solid " + V.pri, borderRadius: V.rs, background: "transparent", color: V.pri, font: "700 11px/1 " + t.font, cursor: "pointer" }}
                >
                  {envActive === "Shared" ? "SHARED ENVIRONMENT ACTIVE" : "USE SHARED (REGION) ENVIRONMENT"}
                </button>
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.glow}
                  onChange={() => actions.toggleSetting("glow")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Glow / Bloom</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* CONTROLS PREFERENCES — D246 (A4 piece 1): the Settings half of
          Android's ControlsSettingsScreen (M1, 738b1860 / cb2c91d2).
          Hardware input toggles, controller preset, left-stick mode and
          axis tuning at the Android InputConfig defaults; the visual
          controller diagram is D247 (A4 piece 2) and the 24-row action
          list + bind dialog is D248 (A4 piece 3), both below. */}
      {activeCategory === "CONTROLS" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: bleed ? "4px" : "8px",
          }}
        >
          {/* D683: focus-provenance readout, cyclable states. */}
          <div
            data-focus-provenance={fpMode}
            role="region"
            aria-label={"Focus provenance state: " + FP_COPY[fpMode][0] + ". " + FP_COPY[fpMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {FP_COPY[fpMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {FP_COPY[fpMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One wrapper, one ring, every surface — focus is always visible, always labelled, and always returns to its trigger.
            </div>
            <button
              type="button"
              data-focus-provenance-cycle="true"
              aria-label="Show next focus provenance state"
              onClick={() => actions.cycleFocusProvenance()}
              style={{
                minHeight: "46px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D685: localization-ratchet readout, cyclable states. */}
          <div
            data-localization={lzMode}
            role="region"
            aria-label={"Localization state: " + LZ_COPY[lzMode][0] + ". " + LZ_COPY[lzMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LZ_COPY[lzMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LZ_COPY[lzMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Per surface, per state — coverage is measured where the strings live, and the ceiling only ever falls.
            </div>
            <button
              type="button"
              data-localization-cycle="true"
              aria-label="Show next localization state"
              onClick={() => actions.cycleLocalization()}
              style={{
                minHeight: "46px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D685: world-tools capability readout, cyclable states. */}
          <div
            data-world-tools={wtMode}
            role="region"
            aria-label={"World tools state: " + WT_COPY[wtMode][0] + ". " + WT_COPY[wtMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {WT_COPY[wtMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {WT_COPY[wtMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Every capability, or read-only with the reason — a world tool never guesses its way to enabled.
            </div>
            <button
              type="button"
              data-world-tools-cycle="true"
              aria-label="Show next world tools state"
              onClick={() => actions.cycleWorldTools()}
              style={{
                minHeight: "46px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D687: teleport-failure readout, cyclable states. */}
          <div
            data-teleport-failure={tfMode}
            role="region"
            aria-label={"Teleport failure state: " + TF_COPY[tfMode][0] + ". " + TF_COPY[tfMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TF_COPY[tfMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TF_COPY[tfMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Friendly reason first, raw token never — and only unexpected failures report themselves.
            </div>
            <button
              type="button"
              data-teleport-failure-cycle="true"
              aria-label="Show next teleport failure state"
              onClick={() => actions.cycleTeleportFailure()}
              style={{
                minHeight: "46px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D689: profile/contacts readout, cyclable states. */}
          <div
            data-profile-contacts={pcMode}
            role="region"
            aria-label={"Profile and contacts state: " + PC_COPY[pcMode][0] + ". " + PC_COPY[pcMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PC_COPY[pcMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PC_COPY[pcMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Nothing invented, nothing merged on a name, nothing sent until it is sent.
            </div>
            <button
              type="button"
              data-profile-contacts-cycle="true"
              aria-label="Show next profile and contacts state"
              onClick={() => actions.cycleProfileContacts()}
              style={{
                minHeight: "46px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D691: staged-engine readout, cyclable states. */}
          <div
            data-staged-engine={seMode}
            role="region"
            aria-label={"Staged engine state: " + SE_COPY[seMode][0] + ". " + SE_COPY[seMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SE_COPY[seMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SE_COPY[seMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Stable stays default, experimental stays reachable, and nothing coerces in silence.
            </div>
            <button
              type="button"
              data-staged-engine-cycle="true"
              aria-label="Show next staged engine state"
              onClick={() => actions.cycleStagedEngine()}
              style={{
                minHeight: "46px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D693: state-observation readout, cyclable states. */}
          <div
            data-state-observation={soMode}
            role="region"
            aria-label={"State observation state: " + SO_COPY[soMode][0] + ". " + SO_COPY[soMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SO_COPY[soMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SO_COPY[soMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One owner, derived not stored, and nothing stale wearing a fresh label.
            </div>
            <button
              type="button"
              data-state-observation-cycle="true"
              aria-label="Show next state observation state"
              onClick={() => actions.cycleStateObservation()}
              style={{
                minHeight: "46px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D695: voice/identity readout, cyclable states. */}
          <div
            data-voice-identity={viMode}
            role="region"
            aria-label={"Voice and identity state: " + VI_COPY[viMode][0] + ". " + VI_COPY[viMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {VI_COPY[viMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {VI_COPY[viMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The cue appears only when pressing it can work; identity refresh follows the agent and session, not the name.
            </div>
            <button
              type="button"
              data-voice-identity-cycle="true"
              aria-label="Show next voice and identity state"
              onClick={() => actions.cycleVoiceIdentity()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D697: unpack readout, cyclable states. */}
          <div
            data-unpack-rez={urMode}
            role="region"
            aria-label={"Unpack state: " + UR_COPY[urMode][0] + ". " + UR_COPY[urMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {UR_COPY[urMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {UR_COPY[urMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Distance travels with the rez; the done line counts only what verified.
            </div>
            <button
              type="button"
              data-unpack-rez-cycle="true"
              aria-label="Show next unpack state"
              onClick={() => actions.cycleUnpackRez()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D700: session/language readout, cyclable states. */}
          <div
            data-session-language={slMode}
            role="region"
            aria-label={"Session and language state: " + SL_COPY[slMode][0] + ". " + SL_COPY[slMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SL_COPY[slMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SL_COPY[slMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Logout is a transition with a named split; language change keeps the user's own text.
            </div>
            <button
              type="button"
              data-session-language-cycle="true"
              aria-label="Show next session and language state"
              onClick={() => actions.cycleSessionLanguage()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D702: capability/hub readout, cyclable states. */}
          <div
            data-capability-hub={chMode}
            role="region"
            aria-label={"Capability and hub state: " + CH_COPY[chMode][0] + ". " + CH_COPY[chMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CH_COPY[chMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CH_COPY[chMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Pending is unknown, not empty; a label that does not predict its contents is a defect.
            </div>
            <button
              type="button"
              data-capability-hub-cycle="true"
              aria-label="Show next capability and hub state"
              onClick={() => actions.cycleCapabilityHub()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D704: chat-log export readout, cyclable states. */}
          <div
            data-chat-log-export={ceMode}
            role="region"
            aria-label={"Chat log export state: " + CE_COPY[ceMode][0] + ". " + CE_COPY[ceMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CE_COPY[ceMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CE_COPY[ceMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Scope, count, and filename stated up front; empty and pending are read, not exported or proven.
            </div>
            <button
              type="button"
              data-chat-log-export-cycle="true"
              aria-label="Show next chat log export state"
              onClick={() => actions.cycleChatLogExport()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D706: deadline/storage readout, cyclable states. */}
          <div
            data-deadline-storage={dsMode}
            role="region"
            aria-label={"Deadline and storage state: " + DS_COPY[dsMode][0] + ". " + DS_COPY[dsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DS_COPY[dsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DS_COPY[dsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Configured deadline, named timeout, known non-live orphans only — live and foreign stores stay.
            </div>
            <button
              type="button"
              data-deadline-storage-cycle="true"
              aria-label="Show next deadline and storage state"
              onClick={() => actions.cycleDeadlineStorage()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D708: profile/SLurl readout, cyclable states. */}
          <div
            data-profile-slurl={psMode}
            role="region"
            aria-label={"Profile and SLurl state: " + PS_COPY[psMode][0] + ". " + PS_COPY[psMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PS_COPY[psMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PS_COPY[psMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Connected and uncached means loading; the hub steps aside; a SLurl asks first, in your language.
            </div>
            <button
              type="button"
              data-profile-slurl-cycle="true"
              aria-label="Show next profile and SLurl state"
              onClick={() => actions.cycleProfileSlurl()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D710: profile-offline readout, cyclable states. */}
          <div
            data-profile-offline={poMode}
            role="region"
            aria-label={"Profile offline state: " + PO_COPY[poMode][0] + ". " + PO_COPY[poMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PO_COPY[poMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PO_COPY[poMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Disconnected means unavailable with the reason; loading is only for a fetch that is actually running.
            </div>
            <button
              type="button"
              data-profile-offline-cycle="true"
              aria-label="Show next profile offline state"
              onClick={() => actions.cycleProfileOffline()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D712: bounded-download readout, cyclable states. */}
          <div
            data-bounded-download={bdMode}
            role="region"
            aria-label={"Bounded download state: " + BD_COPY[bdMode][0] + ". " + BD_COPY[bdMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BD_COPY[bdMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BD_COPY[bdMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Declared or streamed, the cap decides — and who stopped a download is always said plainly.
            </div>
            <button
              type="button"
              data-bounded-download-cycle="true"
              aria-label="Show next bounded download state"
              onClick={() => actions.cycleBoundedDownload()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D714: grid-sweep readout, cyclable states. */}
          <div
            data-grid-sweep={gsMode}
            role="region"
            aria-label={"Grid sweep state: " + GS_COPY[gsMode][0] + ". " + GS_COPY[gsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GS_COPY[gsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GS_COPY[gsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Load first, match cleaned names, keep the default — a sweep explains every removal it makes.
            </div>
            <button
              type="button"
              data-grid-sweep-cycle="true"
              aria-label="Show next grid sweep state"
              onClick={() => actions.cycleGridSweep()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D716: cap-verdict readout, cyclable states. */}
          <div
            data-cap-verdict={cvMode}
            role="region"
            aria-label={"Cap verdict state: " + CV_COPY[cvMode][0] + ". " + CV_COPY[cvMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CV_COPY[cvMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CV_COPY[cvMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The verdict is recorded before cleanup — a cancel that follows a refusal never rewrites it.
            </div>
            <button
              type="button"
              data-cap-verdict-cycle="true"
              aria-label="Show next cap verdict state"
              onClick={() => actions.cycleCapVerdict()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D718: status-notice readout, cyclable states. */}
          <div
            data-status-notice={snMode}
            role="region"
            aria-label={"Status notice state: " + SN_COPY[snMode][0] + ". " + SN_COPY[snMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SN_COPY[snMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SN_COPY[snMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The notice carries its kind, not pre-rendered words — a language change re-renders it; nothing rewrites it behind its owner.
            </div>
            <button
              type="button"
              data-status-notice-cycle="true"
              aria-label="Show next status notice state"
              onClick={() => actions.cycleStatusNotice()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D720: profile-notice readout, cyclable states. */}
          <div
            data-profile-notice={pnMode}
            role="region"
            aria-label={"Profile notice state: " + PN_COPY[pnMode][0] + ". " + PN_COPY[pnMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PN_COPY[pnMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PN_COPY[pnMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Identity and kind are data; the words render from them in the current language, placeholders intact.
            </div>
            <button
              type="button"
              data-profile-notice-cycle="true"
              aria-label="Show next profile notice state"
              onClick={() => actions.cycleProfileNotice()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D722: teleport-notice readout, cyclable states. */}
          <div
            data-teleport-notice={tnMode}
            role="region"
            aria-label={"Teleport notice state: " + TN_COPY[tnMode][0] + ". " + TN_COPY[tnMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TN_COPY[tnMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TN_COPY[tnMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Reason, expected and auto-report are identity; the words render from them in the current language.
            </div>
            <button
              type="button"
              data-teleport-notice-cycle="true"
              aria-label="Show next teleport notice state"
              onClick={() => actions.cycleTeleportNotice()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              LOGIN ERROR READOUT
            </div>
          </div>
          {/* D724: login-error readout, cyclable states. */}
          <div
            data-login-error={leMode}
            role="region"
            aria-label={"Login error state: " + LE_COPY[leMode][0] + ". " + LE_COPY[leMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LE_COPY[leMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LE_COPY[leMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The code is identity; canonical words render from it, unknown and critical detail stay verbatim.
            </div>
            <button
              type="button"
              data-login-error-cycle="true"
              aria-label="Show next login error state"
              onClick={() => actions.cycleLoginErrorNotice()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              RELEASE SYMBOLS READOUT
            </div>
          </div>
          {/* D726: release-symbols readout, cyclable states. */}
          <div
            data-release-symbols={rsMode}
            role="region"
            aria-label={"Release symbols state: " + RS_COPY[rsMode][0] + ". " + RS_COPY[rsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RS_COPY[rsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RS_COPY[rsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Names survive the release; gates scope platform patches; partial coverage is named, never implied.
            </div>
            <button
              type="button"
              data-release-symbols-cycle="true"
              aria-label="Show next release symbols state"
              onClick={() => actions.cycleReleaseSymbols()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              TEST ENVIRONMENT READOUT
            </div>
          </div>
          {/* D728: test-environment readout, cyclable states. */}
          <div
            data-test-environment={teMode}
            role="region"
            aria-label={"Test environment state: " + TE_COPY[teMode][0] + ". " + TE_COPY[teMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TE_COPY[teMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TE_COPY[teMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Tested arch equals built arch; cache holds only verified downloads; plurals carry their number.
            </div>
            <button
              type="button"
              data-test-environment-cycle="true"
              aria-label="Show next test environment state"
              onClick={() => actions.cycleTestEnvironment()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              OBSERVABLE STORES READOUT
            </div>
          </div>
          {/* D730: observable-stores readout, cyclable states. */}
          <div
            data-observable-stores={osMode}
            role="region"
            aria-label={"Observable stores state: " + OS_COPY[osMode][0] + ". " + OS_COPY[osMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {OS_COPY[osMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {OS_COPY[osMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One owner per store; unchanged invalidates nobody; every CI leg named.
            </div>
            <button
              type="button"
              data-observable-stores-cycle="true"
              aria-label="Show next observable stores state"
              onClick={() => actions.cycleObservableStores()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              FULL SUITE READOUT
            </div>
          </div>
          {/* D732: full-suite readout, cyclable states. */}
          <div
            data-full-suite={fsMode}
            role="region"
            aria-label={"Full suite state: " + FS_COPY[fsMode][0] + ". " + FS_COPY[fsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {FS_COPY[fsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {FS_COPY[fsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Registered equals run; every window fresh; gaps named, never silent.
            </div>
            <button
              type="button"
              data-full-suite-cycle="true"
              aria-label="Show next full suite state"
              onClick={() => actions.cycleFullSuite()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              NARROW PANEL READOUT
            </div>
          </div>
          {/* D734: narrow-panel readout, cyclable states. */}
          <div
            data-narrow-panel={npMode}
            role="region"
            aria-label={"Narrow panel state: " + NP_COPY[npMode][0] + ". " + NP_COPY[npMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NP_COPY[npMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NP_COPY[npMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Panel width decides; identity stacks; labels stay whole.
            </div>
            <button
              type="button"
              data-narrow-panel-cycle="true"
              aria-label="Show next narrow panel state"
              onClick={() => actions.cycleNarrowPanel()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D736: panel-consumer readout, cyclable states. */}
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PANEL CONSUMER READOUT
            </div>
          </div>
          <div
            data-panel-consumer={pcMode}
            role="region"
            aria-label={"Panel consumer state: " + PC_COPY[pcMode][0] + ". " + PC_COPY[pcMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PC_COPY[pcMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PC_COPY[pcMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Wired, not just written; remainder counted; verdicts named.
            </div>
            <button
              type="button"
              data-panel-consumer-cycle="true"
              aria-label="Show next panel consumer state"
              onClick={() => actions.cyclePanelConsumer()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D738: renderer-recovery readout, cyclable states. */}
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              RENDERER RECOVERY READOUT
            </div>
          </div>
          <div
            data-renderer-recovery={rrMode}
            role="region"
            aria-label={"Renderer recovery state: " + RR_COPY[rrMode][0] + ". " + RR_COPY[rrMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RR_COPY[rrMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RR_COPY[rrMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One revert, named once; retry explicit and bounded.
            </div>
            <button
              type="button"
              data-renderer-recovery-cycle="true"
              aria-label="Show next renderer recovery state"
              onClick={() => actions.cycleRendererRecovery()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D740: marker-durability readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              MARKER DURABILITY READOUT
            </div>
          </div>
          <div
            data-marker-durability={mdMode}
            role="region"
            aria-label={"Marker durability state: " + MD_COPY[mdMode][0] + ". " + MD_COPY[mdMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MD_COPY[mdMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MD_COPY[mdMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Durable before risky, cleared durably, clean writes nothing.
            </div>
            <button
              type="button"
              data-marker-durability-cycle="true"
              aria-label="Show next marker durability state"
              onClick={() => actions.cycleMarkerDurability()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D742: attempt-gate readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              ATTEMPT GATE READOUT
            </div>
          </div>
          <div
            data-attempt-gate={agMode}
            role="region"
            aria-label={"Attempt gate state: " + AG_COPY[agMode][0] + ". " + AG_COPY[agMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {AG_COPY[agMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {AG_COPY[agMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Optional failure skips one item; attempts fly single, marked first.
            </div>
            <button
              type="button"
              data-attempt-gate-cycle="true"
              aria-label="Show next attempt gate state"
              onClick={() => actions.cycleAttemptGate()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D744: safe-mode readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              SAFE MODE READOUT
            </div>
          </div>
          <div
            data-safe-mode={smMode}
            role="region"
            aria-label={"Safe mode state: " + SM_COPY[smMode][0] + ". " + SM_COPY[smMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SM_COPY[smMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SM_COPY[smMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Engine held, app usable; the latch exits on a successful retry only.
            </div>
            <button
              type="button"
              data-safe-mode-cycle="true"
              aria-label="Show next safe mode state"
              onClick={() => actions.cycleSafeMode()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D746: deferred-staging readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              DEFERRED STAGING READOUT
            </div>
          </div>
          <div
            data-deferred-staging={dsMode}
            role="region"
            aria-label={"Deferred staging state: " + DS_COPY[dsMode][0] + ". " + DS_COPY[dsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DS_COPY[dsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DS_COPY[dsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              First frame first; optional work is bounded, recorded, and cancellable.
            </div>
            <button
              type="button"
              data-deferred-staging-cycle="true"
              aria-label="Show next deferred staging state"
              onClick={() => actions.cycleDeferredStaging()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D748: session-recovery readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              SESSION RECOVERY READOUT
            </div>
          </div>
          <div
            data-session-recovery={srMode}
            role="region"
            aria-label={"Session recovery state: " + SR_COPY[srMode][0] + ". " + SR_COPY[srMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SR_COPY[srMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SR_COPY[srMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Recovery is a named, bounded state — never a silent spinner or an endless loop.
            </div>
            <button
              type="button"
              data-session-recovery-cycle="true"
              aria-label="Show next session recovery state"
              onClick={() => actions.cycleSessionRecovery()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D750: live-recovery readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              LIVE RECOVERY READOUT
            </div>
          </div>
          <div
            data-live-recovery={lrMode}
            role="region"
            aria-label={"Live recovery state: " + LR_COPY[lrMode][0] + ". " + LR_COPY[lrMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LR_COPY[lrMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LR_COPY[lrMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Recovery copy follows observed connectivity and window state — never a timer or a guess.
            </div>
            <button
              type="button"
              data-live-recovery-cycle="true"
              aria-label="Show next live recovery state"
              onClick={() => actions.cycleLiveRecovery()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D752: capability-honesty readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              CAPABILITY HONESTY READOUT
            </div>
          </div>
          <div
            data-capability-honesty={chMode}
            role="region"
            aria-label={"Capability honesty state: " + CH_COPY[chMode][0] + ". " + CH_COPY[chMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CH_COPY[chMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CH_COPY[chMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Unknown is a state of its own — it is never rendered as unavailable, offline, or empty.
            </div>
            <button
              type="button"
              data-capability-honesty-cycle="true"
              aria-label="Show next capability honesty state"
              onClick={() => actions.cycleCapabilityHonesty()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D754: presence-verb-gate readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              PRESENCE & VERB GATE READOUT
            </div>
          </div>
          <div
            data-presence-verb-gate={pvMode}
            role="region"
            aria-label={"Presence and verb gate state: " + PV_COPY[pvMode][0] + ". " + PV_COPY[pvMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PV_COPY[pvMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PV_COPY[pvMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A timeout is not a failure verdict — verify before any resend.
            </div>
            <button
              type="button"
              data-presence-verb-gate-cycle="true"
              aria-label="Show next presence and verb gate state"
              onClick={() => actions.cyclePresenceVerbGate()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D756: held-intent readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              HELD INTENT READOUT
            </div>
          </div>
          <div
            data-held-intent={hiMode}
            role="region"
            aria-label={"Held intent state: " + HI_COPY[hiMode][0] + ". " + HI_COPY[hiMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HI_COPY[hiMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HI_COPY[hiMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Pending is a promise to ask again — not a result.
            </div>
            <button
              type="button"
              data-held-intent-cycle="true"
              aria-label="Show next held intent state"
              onClick={() => actions.cycleHeldIntent()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D758: supersede-confirm readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              SUPERSEDE & CONFIRM READOUT
            </div>
          </div>
          <div
            data-supersede-confirm={scMode}
            role="region"
            aria-label={"Supersede and confirm state: " + SC_COPY[scMode][0] + ". " + SC_COPY[scMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SC_COPY[scMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SC_COPY[scMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Newest intent wins — and it says what it is.
            </div>
            <button
              type="button"
              data-supersede-confirm-cycle="true"
              aria-label="Show next supersede and confirm state"
              onClick={() => actions.cycleSupersedeConfirm()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D760: retained-gate readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              RETAINED RESULT & ARCHIVE GATE READOUT
            </div>
          </div>
          <div
            data-retained-gate={rgMode}
            role="region"
            aria-label={"Retained result and archive gate state: " + RG_COPY[rgMode][0] + ". " + RG_COPY[rgMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RG_COPY[rgMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RG_COPY[rgMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Kept once, judged first, absent stays absent.
            </div>
            <button
              type="button"
              data-retained-gate-cycle="true"
              aria-label="Show next retained result and archive gate state"
              onClick={() => actions.cycleRetainedGate()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D763: terminal-outcome readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              TERMINAL STATE & RETAINED OUTCOME READOUT
            </div>
          </div>
          <div
            data-terminal-outcome={toMode}
            role="region"
            aria-label={"Terminal state and retained outcome state: " + TO_COPY[toMode][0] + ". " + TO_COPY[toMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TO_COPY[toMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TO_COPY[toMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Terminal renders, outcome sanitised, nothing fabricated.
            </div>
            <button
              type="button"
              data-terminal-outcome-cycle="true"
              aria-label="Show next terminal state and retained outcome state"
              onClick={() => actions.cycleTerminalOutcome()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D766: failure-notice readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              CONNECT FAILURE NOTICE READOUT
            </div>
          </div>
          <div
            data-failure-notice={fnMode}
            role="region"
            aria-label={"Connect failure notice state: " + FN_COPY[fnMode][0] + ". " + FN_COPY[fnMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {FN_COPY[fnMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {FN_COPY[fnMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Notice where it failed, details sanitised, Retry only when real.
            </div>
            <button
              type="button"
              data-failure-notice-cycle="true"
              aria-label="Show next connect failure notice state"
              onClick={() => actions.cycleFailureNotice()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D768: rearm-gate readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              RECONNECT RE-ARM GATE READOUT
            </div>
          </div>
          <div
            data-rearm-gate={rgMode}
            role="region"
            aria-label={"Reconnect re-arm gate state: " + RG_COPY[rgMode][0] + ". " + RG_COPY[rgMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RG_COPY[rgMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RG_COPY[rgMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Preference gates the timer, never the truth of the failure.
            </div>
            <button
              type="button"
              data-rearm-gate-cycle="true"
              aria-label="Show next reconnect re-arm gate state"
              onClick={() => actions.cycleRearmGate()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D770: exhausted-surface readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              EXHAUSTED SURFACE READOUT
            </div>
          </div>
          <div
            data-exhausted-surface={esMode}
            role="region"
            aria-label={"Exhausted surface state: " + ES_COPY[esMode][0] + ". " + ES_COPY[esMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ES_COPY[esMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ES_COPY[esMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The terminal truth lives where the user stands, bound to its episode.
            </div>
            <button
              type="button"
              data-exhausted-surface-cycle="true"
              aria-label="Show next exhausted surface state"
              onClick={() => actions.cycleExhaustedSurface()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D772: retry-budget readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              RETRY BUDGET READOUT
            </div>
          </div>
          <div
            data-retry-budget={rbMode}
            role="region"
            aria-label={"Retry budget state: " + RB_COPY[rbMode][0] + ". " + RB_COPY[rbMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RB_COPY[rbMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RB_COPY[rbMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Count the attempts where the user can see them; keep their hands where they left them.
            </div>
            <button
              type="button"
              data-retry-budget-cycle="true"
              aria-label="Show next retry budget state"
              onClick={() => actions.cycleRetryBudget()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D774: locale-decimal readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              LOCALE DECIMAL READOUT
            </div>
          </div>
          <div
            data-locale-decimal={ldMode}
            role="region"
            aria-label={"Locale decimal state: " + LD_COPY[ldMode][0] + ". " + LD_COPY[ldMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LD_COPY[ldMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LD_COPY[ldMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Read the number the way its owner wrote it; refuse it where they can fix it.
            </div>
          {/* D776: decimal-display readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              DECIMAL DISPLAY READOUT
            </div>
          </div>
          <div
            data-decimal-display={ddMode}
            role="region"
            aria-label={"Decimal display state: " + DD_COPY[ddMode][0] + ". " + DD_COPY[ddMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DD_COPY[ddMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DD_COPY[ddMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Show the number the way its own field will read it back.
            </div>
          {/* D778: docked-reopen readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              DOCKED-PANE REOPEN READOUT
            </div>
          </div>
          <div
            data-docked-reopen={drMode}
            role="region"
            aria-label={"Docked pane reopen state: " + DR_COPY[drMode][0] + ". " + DR_COPY[drMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DR_COPY[drMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DR_COPY[drMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Name the pane, restore that pane, spend the chip once.
            </div>
            <button
              type="button"
              data-docked-reopen-cycle="true"
              aria-label="Show next docked pane reopen state"
              onClick={() => actions.cycleDockedReopen()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D780: reopen-consumer readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              REOPEN CONSUMER READOUT
            </div>
          </div>
          <div
            data-reopen-consumer={rcMode}
            role="region"
            aria-label={"Reopen consumer state: " + RC_COPY[rcMode][0] + ". " + RC_COPY[rcMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RC_COPY[rcMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RC_COPY[rcMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Wire the chip, match the dock, split the languages.
            </div>
            <button
              type="button"
              data-reopen-consumer-cycle="true"
              aria-label="Show next reopen consumer state"
              onClick={() => actions.cycleReopenConsumer()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D782: font-banner-stack readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              FONT BANNER STACK READOUT
            </div>
          </div>
          <div
            data-font-banner-stack={fbsMode}
            role="region"
            aria-label={"Font banner stack state: " + FBS_COPY[fbsMode][0] + ". " + FBS_COPY[fbsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {FBS_COPY[fbsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {FBS_COPY[fbsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Scale the text, cap the banner, restore in order.
            </div>
            <button
              type="button"
              data-font-banner-stack-cycle="true"
              aria-label="Show next font banner stack state"
              onClick={() => actions.cycleFontBannerStack()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D784: snapshot-sound-cap readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              SNAPSHOT SOUND CAP READOUT
            </div>
          </div>
          <div
            data-snapshot-sound-cap={sscMode}
            role="region"
            aria-label={"Snapshot sound cap state: " + SSC_COPY[sscMode][0] + ". " + SSC_COPY[sscMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SSC_COPY[sscMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SSC_COPY[sscMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Walk it strictly, cap the width, reopen the same panel.
            </div>
            <button
              type="button"
              data-snapshot-sound-cap-cycle="true"
              aria-label="Show next snapshot sound cap state"
              onClick={() => actions.cycleSnapshotSoundCap()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          </div>
          {/* D786: gate-sound-retain readout, cyclable states. */}
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              GATE SOUND RETAIN READOUT
            </div>
          </div>
          <div
            data-gate-sound-retain={gsrMode}
            role="region"
            aria-label={"Gate sound retain state: " + GSR_COPY[gsrMode][0] + ". " + GSR_COPY[gsrMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GSR_COPY[gsrMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GSR_COPY[gsrMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Show only what can run, release every duck, keep the state.
            </div>
            <button
              type="button"
              data-gate-sound-retain-cycle="true"
              aria-label="Show next gate sound retain state"
              onClick={() => actions.cycleGateSoundRetain()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          {/* D788: stand-sound-payload readout, cyclable states. */}
          <div
            data-stand-sound-payload={sspMode}
            role="region"
            aria-label={"Stand sound payload state: " + SSP_COPY[sspMode][0] + ". " + SSP_COPY[sspMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SSP_COPY[sspMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SSP_COPY[sspMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Whole labels, one attach, one owner, discard asks once.
            </div>
            <button
              type="button"
              data-stand-sound-payload-cycle="true"
              aria-label="Show next stand sound payload state"
              onClick={() => actions.cycleStandSoundPayload()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
            <button
              type="button"
              data-decimal-display-cycle="true"
              aria-label="Show next decimal display state"
              onClick={() => actions.cycleDecimalDisplay()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D790: flexi-budget readout, cyclable states. */}
          <div
            data-flexi-budget={fbMode}
            role="region"
            aria-label={"Flexi budget state: " + FB_COPY[fbMode][0] + ". " + FB_COPY[fbMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {FB_COPY[fbMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {FB_COPY[fbMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              48m inclusive, divisors 1-4, stagger spread, no burst.
            </div>
            <button
              type="button"
              data-flexi-budget-cycle="true"
              aria-label="Show next flexi budget state"
              onClick={() => actions.cycleFlexiBudget()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D792: pending-inert readout, cyclable states. */}
          <div
            data-pending-inert={piMode}
            role="region"
            aria-label={"Pending inert state: " + PI_COPY[piMode][0] + ". " + PI_COPY[piMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PI_COPY[piMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PI_COPY[piMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Pending labelled, closed inert, reopen staggered.
            </div>
            <button
              type="button"
              data-pending-inert-cycle="true"
              aria-label="Show next pending inert state"
              onClick={() => actions.cyclePendingInert()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D794: ui-cues readout, cyclable states. */}
          <div
            data-ui-cues={ucMode}
            role="region"
            aria-label={"UI cues state: " + UC_COPY[ucMode][0] + ". " + UC_COPY[ucMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {UC_COPY[ucMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {UC_COPY[ucMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One event, one cue; mute means silent.
            </div>
            <button
              type="button"
              data-ui-cues-cycle="true"
              aria-label="Show next UI cues state"
              onClick={() => actions.cycleUiCues()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D796: cue-consumer readout, cyclable states. */}
          <div
            data-cue-consumer={ccMode}
            role="region"
            aria-label={"Cue consumer state: " + CC_COPY[ccMode][0] + ". " + CC_COPY[ccMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CC_COPY[ccMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CC_COPY[ccMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Claimed once; performed means heard.
            </div>
            <button
              type="button"
              data-cue-consumer-cycle="true"
              aria-label="Show next cue consumer state"
              onClick={() => actions.cycleCueConsumer()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D798: snooze-cues readout, cyclable states. */}
          <div
            data-snooze-cues={scMode}
            role="region"
            aria-label={"Snooze and cue sites state: " + SC_COPY[scMode][0] + ". " + SC_COPY[scMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SC_COPY[scMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SC_COPY[scMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Snoozed stays quiet; unsnooze counts only what follows.
            </div>
            <button
              type="button"
              data-snooze-cues-cycle="true"
              aria-label="Show next snooze and cue sites state"
              onClick={() => actions.cycleSnoozeCues()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D800: cue-lifecycle readout, cyclable states. */}
          <div
            data-cue-lifecycle={clMode}
            role="region"
            aria-label={"Cue and snooze lifecycle state: " + CL_COPY[clMode][0] + ". " + CL_COPY[clMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CL_COPY[clMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CL_COPY[clMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One close, one cue; expiry wakes and saves clean.
            </div>
            <button
              type="button"
              data-cue-lifecycle-cycle="true"
              aria-label="Show next cue and snooze lifecycle state"
              onClick={() => actions.cycleCueLifecycle()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D802: cue-volume readout, cyclable states. */}
          <div
            data-cue-volume={cueMode}
            role="region"
            aria-label={"Cue volume and commit state: " + CUEV_COPY[cueMode][0] + ". " + CUEV_COPY[cueMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CUEV_COPY[cueMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CUEV_COPY[cueMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Feedback follows the finished gesture, not every tick.
            </div>
            <button
              type="button"
              data-cue-volume-cycle="true"
              aria-label="Show next cue volume and commit state"
              onClick={() => actions.cycleCueVolume()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D804: IK-arbitration readout, cyclable states. */}
          <div
            data-ik-arbitration={ikMode}
            role="region"
            aria-label={"IK constraint arbitration state: " + IK_COPY[ikMode][0] + ". " + IK_COPY[ikMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {IK_COPY[ikMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {IK_COPY[ikMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One joint, one winner; the chain keeps the minimum.
            </div>
            <button
              type="button"
              data-ik-arbitration-cycle="true"
              aria-label="Show next IK constraint arbitration state"
              onClick={() => actions.cycleIkArbitration()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D806: Places/presets readout, cyclable states. */}
          <div
            data-places-presets={ppMode}
            role="region"
            aria-label={"Places and presets state: " + PP_COPY[ppMode][0] + ". " + PP_COPY[ppMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PP_COPY[ppMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PP_COPY[ppMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One list, one name, one exposure, one toggle.
            </div>
            <button
              type="button"
              data-places-presets-cycle="true"
              aria-label="Show next Places and presets state"
              onClick={() => actions.cyclePlacesPresets()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D808: edit-history readout, cyclable states. */}
          <div
            data-edit-history={ehMode}
            role="region"
            aria-label={"Edit history state: " + EH_COPY[ehMode][0] + ". " + EH_COPY[ehMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {EH_COPY[ehMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {EH_COPY[ehMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Fifty decisions, labelled values, one commit each.
            </div>
            <button
              type="button"
              data-edit-history-cycle="true"
              aria-label="Show next edit history state"
              onClick={() => actions.cycleEditHistory()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D810: Places-travel readout, cyclable states. */}
          <div
            data-places-travel={ptMode}
            role="region"
            aria-label={"Places travel state: " + PT_COPY[ptMode][0] + ". " + PT_COPY[ptMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PT_COPY[ptMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PT_COPY[ptMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One door, confirmed landings, per-grid lists.
            </div>
            <button
              type="button"
              data-places-travel-cycle="true"
              aria-label="Show next Places travel state"
              onClick={() => actions.cyclePlacesTravel()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D812: settings-search readout, cyclable states. */}
          <div
            data-settings-search={ssMode}
            role="region"
            aria-label={"Settings search state: " + SS_COPY[ssMode][0] + ". " + SS_COPY[ssMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SS_COPY[ssMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SS_COPY[ssMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Localised keywords, folded accents, tokens intact.
            </div>
            <button
              type="button"
              data-settings-search-cycle="true"
              aria-label="Show next settings search state"
              onClick={() => actions.cycleSettingsSearch()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D814: inventory share-picker readout, cyclable states. */}
          <div
            data-share-picker={spMode}
            role="region"
            aria-label={"Inventory share state: " + SP_COPY[spMode][0] + ". " + SP_COPY[spMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SP_COPY[spMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SP_COPY[spMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Recipient first, reasons visible, leaving asks.
            </div>
            <button
              type="button"
              data-share-picker-cycle="true"
              aria-label="Show next inventory share state"
              onClick={() => actions.cycleSharePicker()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D816: data-saver/reminders/channels readout, cyclable states. */}
          <div
            data-data-saver={dsMode}
            role="region"
            aria-label={"Data saver and reminders state: " + DS_COPY[dsMode][0] + ". " + DS_COPY[dsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DS_COPY[dsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DS_COPY[dsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Costs named, kinds separated, actions in place.
            </div>
            <button
              type="button"
              data-data-saver-cycle="true"
              aria-label="Show next data saver and reminders state"
              onClick={() => actions.cycleDataSaver()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D818: texture-safety/reminders readout, cyclable states. */}
          <div
            data-texture-safety={tsMode}
            role="region"
            aria-label={"Texture safety state: " + TS_COPY[tsMode][0] + ". " + TS_COPY[tsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TS_COPY[tsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TS_COPY[tsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Checked first, place kept, reminders their own kind.
            </div>
            <button
              type="button"
              data-texture-safety-cycle="true"
              aria-label="Show next texture safety state"
              onClick={() => actions.cycleTextureSafety()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D820: outfit-link/reminder-teleport readout, cyclable states. */}
          <div
            data-outfit-link={olMode}
            role="region"
            aria-label={"Outfit link state: " + OL_COPY[olMode][0] + ". " + OL_COPY[olMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {OL_COPY[olMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {OL_COPY[olMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Unlink only, menus with contents, travel by choice.
            </div>
            <button
              type="button"
              data-outfit-link-cycle="true"
              aria-label="Show next outfit link state"
              onClick={() => actions.cycleOutfitLink()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D822: spend-guardrail/lost-and-found readout, cyclable states. */}
          <div
            data-spend-guard={sgMode}
            role="region"
            aria-label={"Spend guardrail state: " + SG_COPY[sgMode][0] + ". " + SG_COPY[sgMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SG_COPY[sgMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SG_COPY[sgMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Friction matched to the stakes, cancel always safe.
            </div>
            <button
              type="button"
              data-spend-guard-cycle="true"
              aria-label="Show next spend guardrail state"
              onClick={() => actions.cycleSpendGuard()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D824: plain-words/entry-pass readout, cyclable states. */}
          <div
            data-plain-words={pwMode}
            role="region"
            aria-label={"Plain words state: " + PW_COPY[pwMode][0] + ". " + PW_COPY[pwMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PW_COPY[pwMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PW_COPY[pwMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Clear words, honest terms, nothing sent invalid.
            </div>
            <button
              type="button"
              data-plain-words-cycle="true"
              aria-label="Show next plain words state"
              onClick={() => actions.cyclePlainWords()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D826: ledger/wording/sale-guard readout, cyclable states. */}
          <div
            data-ledger-words={lwMode}
            role="region"
            aria-label={"Ledger and wording state: " + LW_COPY[lwMode][0] + ". " + LW_COPY[lwMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LW_COPY[lwMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LW_COPY[lwMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One store, one key form, guards before the tap.
            </div>
            <button
              type="button"
              data-ledger-words-cycle="true"
              aria-label="Show next ledger and wording state"
              onClick={() => actions.cycleLedgerWords()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D828: offer-wording/share-guard readout, cyclable states. */}
          <div
            data-share-give={shMode}
            role="region"
            aria-label={"Offer and share guard state: " + SH_COPY[shMode][0] + ". " + SH_COPY[shMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SH_COPY[shMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SH_COPY[shMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Named sender, whole-item check, no silent move.
            </div>
            <button
              type="button"
              data-share-give-cycle="true"
              aria-label="Show next offer and share guard state"
              onClick={() => actions.cycleShareGive()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D830: DM-history/sound/wording readout, cyclable states. */}
          <div
            data-dm-sound={dmMode}
            role="region"
            aria-label={"DM history, sound and wording state: " + DM_COPY[dmMode][0] + ". " + DM_COPY[dmMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DM_COPY[dmMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DM_COPY[dmMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Labelled source, repeats kept, preview is not a pick.
            </div>
            <button
              type="button"
              data-dm-sound-cycle="true"
              aria-label="Show next DM history, sound and wording state"
              onClick={() => actions.cycleDmSound()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D832: DM-sync/peer readout, cyclable states. */}
          <div
            data-dm-sync={dmSyncMode}
            role="region"
            aria-label={"DM sync and peer verification state: " + DMSYNC_COPY[dmSyncMode][0] + ". " + DMSYNC_COPY[dmSyncMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DMSYNC_COPY[dmSyncMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DMSYNC_COPY[dmSyncMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Merge, don’t replace; verify identity, not address.
            </div>
            <button
              type="button"
              data-dm-sync-cycle="true"
              aria-label="Show next DM sync and peer verification state"
              onClick={() => actions.cycleDmSync()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D834: banner/offer/HUD-media readout, cyclable states. */}
          <div
            data-banner-offer={bannerOfferMode}
            role="region"
            aria-label={"Banner, offer and HUD media state: " + BANNEROFFER_COPY[bannerOfferMode][0] + ". " + BANNEROFFER_COPY[bannerOfferMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BANNEROFFER_COPY[bannerOfferMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BANNEROFFER_COPY[bannerOfferMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One surface, your answer, no guessing.
            </div>
            <button
              type="button"
              data-banner-offer-cycle="true"
              aria-label="Show next banner, offer and HUD media state"
              onClick={() => actions.cycleBannerOffer()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D836: banner-controls/offer/mute readout, cyclable states. */}
          <div
            data-banner-mute={bannerMuteMode}
            role="region"
            aria-label={"Banner controls, offer and mute state: " + BANNERMUTE_COPY[bannerMuteMode][0] + ". " + BANNERMUTE_COPY[bannerMuteMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BANNERMUTE_COPY[bannerMuteMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BANNERMUTE_COPY[bannerMuteMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One way out, your answer, named channels.
            </div>
            <button
              type="button"
              data-banner-mute-cycle="true"
              aria-label="Show next banner controls, offer and mute state"
              onClick={() => actions.cycleBannerMute()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D838: themed-button state readout, cyclable states. */}
          <div
            data-button-state={buttonStateMode}
            role="region"
            aria-label={"Themed button state: " + BUTTONSTATE_COPY[buttonStateMode][0] + ". " + BUTTONSTATE_COPY[buttonStateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BUTTONSTATE_COPY[buttonStateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BUTTONSTATE_COPY[buttonStateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One state, spoken plainly, shown too.
            </div>
            <button
              type="button"
              data-button-state-cycle="true"
              aria-label="Show next themed button state"
              onClick={() => actions.cycleButtonState()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D840: find-original / honest-verdict readout, cyclable states. */}
          <div
            data-find-original={findOriginalMode}
            role="region"
            aria-label={"Find original and honest verdicts: " + FINDORIGINAL_COPY[findOriginalMode][0] + ". " + FINDORIGINAL_COPY[findOriginalMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {FINDORIGINAL_COPY[findOriginalMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {FINDORIGINAL_COPY[findOriginalMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Say what happened, then the next step.
            </div>
            <button
              type="button"
              data-find-original-cycle="true"
              aria-label="Show next find original and honest verdict state"
              onClick={() => actions.cycleFindOriginal()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D842: teleport-recovery readout, cyclable states. */}
          <div
            data-teleport-recovery={teleportRecoveryMode}
            role="region"
            aria-label={"Teleport recovery and no silent defaults: " + TELEPORTRECOVERY_COPY[teleportRecoveryMode][0] + ". " + TELEPORTRECOVERY_COPY[teleportRecoveryMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TELEPORTRECOVERY_COPY[teleportRecoveryMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TELEPORTRECOVERY_COPY[teleportRecoveryMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Recover in the open, or not at all.
            </div>
            <button
              type="button"
              data-teleport-recovery-cycle="true"
              aria-label="Show next teleport recovery state"
              onClick={() => actions.cycleTeleportRecovery()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D844: HUD disclosure readout, cyclable states. */}
          <div
            data-hud-disclosure={hudDisclosureMode}
            role="region"
            aria-label={"HUD disclosure and atomic swaps: " + HUDDISCLOSURE_COPY[hudDisclosureMode][0] + ". " + HUDDISCLOSURE_COPY[hudDisclosureMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HUDDISCLOSURE_COPY[hudDisclosureMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HUDDISCLOSURE_COPY[hudDisclosureMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Less on screen, nothing lost.
            </div>
            <button
              type="button"
              data-hud-disclosure-cycle="true"
              aria-label="Show next HUD disclosure state"
              onClick={() => actions.cycleHudDisclosure()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          </div>
          {/* D846: cache-clear readout, cyclable states. */}
          <div
            data-cache-clear={cacheClearMode}
            role="region"
            aria-label={"Cache clear states: " + CACHECLEAR_COPY[cacheClearMode][0] + ". " + CACHECLEAR_COPY[cacheClearMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CACHECLEAR_COPY[cacheClearMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CACHECLEAR_COPY[cacheClearMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Pending, done, or failed — never guessed.
            </div>
            <button
              type="button"
              data-cache-clear-cycle="true"
              aria-label="Show next cache clear state"
              onClick={() => actions.cycleCacheClear()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          </div>
          {/* D848: announcer readout, cyclable states. */}
          <div
            data-announcer-exit={announcerExitMode}
            role="region"
            aria-label={"Announcer and exit states: " + ANNOUNCEREXIT_COPY[announcerExitMode][0] + ". " + ANNOUNCEREXIT_COPY[announcerExitMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ANNOUNCEREXIT_COPY[announcerExitMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ANNOUNCEREXIT_COPY[announcerExitMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Announced, not imposed — focus stays put.
            </div>
            <button
              type="button"
              data-announcer-exit-cycle="true"
              aria-label="Show next announcer state"
              onClick={() => actions.cycleAnnouncerExit()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D850: parcel-draft readout, cyclable states. */}
          <div
            data-parcel-draft={parcelDraftMode}
            role="region"
            aria-label={"Parcel draft and outfit states: " + PARCELDRAFT_COPY[parcelDraftMode][0] + ". " + PARCELDRAFT_COPY[parcelDraftMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PARCELDRAFT_COPY[parcelDraftMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PARCELDRAFT_COPY[parcelDraftMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Saved means confirmed — drafts wait, they do not vanish.
            </div>
            <button
              type="button"
              data-parcel-draft-cycle="true"
              aria-label="Show next parcel draft state"
              onClick={() => actions.cycleParcelDraft()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D852: worn-mirror readout, cyclable states. */}
          <div
            data-worn-mirror={wornMirrorMode}
            role="region"
            aria-label={"Parcel mirror and worn states: " + WORNMIRROR_COPY[wornMirrorMode][0] + ". " + WORNMIRROR_COPY[wornMirrorMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {WORNMIRROR_COPY[wornMirrorMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {WORNMIRROR_COPY[wornMirrorMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Same contract, each shell's own idiom — parity is behaviour, not pixels.
            </div>
            <button
              type="button"
              data-worn-mirror-cycle="true"
              aria-label="Show next worn mirror state"
              onClick={() => actions.cycleWornMirror()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D854: bounded-overflow readout, cyclable states. */}
          <div
            data-bounded-overflow={boundedOverflowMode}
            role="region"
            aria-label={"Bounded switcher and overflow states: " + BOUNDEDOVERFLOW_COPY[boundedOverflowMode][0] + ". " + BOUNDEDOVERFLOW_COPY[boundedOverflowMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BOUNDEDOVERFLOW_COPY[boundedOverflowMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BOUNDEDOVERFLOW_COPY[boundedOverflowMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Cap the row, keep the labels whole \u2014 overflow is a door, not a squeeze.
            </div>
            <button
              data-bounded-overflow-cycle="true"
              onClick={state.cycleBoundedOverflow}
              aria-label="Show next bounded overflow state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D856: pane-title / lookbook readout, cyclable states. */}
          <div
            data-pane-title={paneTitleMode}
            role="region"
            aria-label={"Pane title and lookbook states: " + PANETITLE_COPY[paneTitleMode][0] + ". " + PANETITLE_COPY[paneTitleMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PANETITLE_COPY[paneTitleMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PANETITLE_COPY[paneTitleMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Name the pane for the page inside it \u2014 the header and the announcement never disagree.
            </div>
            <button
              data-pane-title-cycle="true"
              onClick={state.cyclePaneTitle}
              aria-label="Show next pane title state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D858: commerce-hold / reconnect readout, cyclable states. */}
          <div
            data-commerce-hold={commerceHoldMode}
            role="region"
            aria-label={"Commerce hold and reconnect states: " + COMMERCEHOLD_COPY[commerceHoldMode][0] + ". " + COMMERCEHOLD_COPY[commerceHoldMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {COMMERCEHOLD_COPY[commerceHoldMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {COMMERCEHOLD_COPY[commerceHoldMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Confirm with the numbers in front of you \u2014 then the sheet holds until the answer arrives.
            </div>
            <button
              data-commerce-hold-cycle="true"
              onClick={state.cycleCommerceHold}
              aria-label="Show next commerce hold state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D860: drag-payload / stylus readout, cyclable states. */}
          <div
            data-drag-stylus={dragStylusMode}
            role="region"
            aria-label={"Drag payload and stylus states: " + DRAGSTYLUS_COPY[dragStylusMode][0] + ". " + DRAGSTYLUS_COPY[dragStylusMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DRAGSTYLUS_COPY[dragStylusMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DRAGSTYLUS_COPY[dragStylusMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Lift it, see where it would land, then let go \u2014 nothing moves on a guess.
            </div>
            <button
              data-drag-stylus-cycle="true"
              onClick={state.cycleDragStylus}
              aria-label="Show next drag and stylus state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D862: english-ratchet readout, cyclable states. */}
          <div
            data-english-ratchet={englishRatchetMode}
            role="region"
            aria-label={"English ratchet states: " + ENGLISHRATCHET_COPY[englishRatchetMode][0] + ". " + ENGLISHRATCHET_COPY[englishRatchetMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ENGLISHRATCHET_COPY[englishRatchetMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ENGLISHRATCHET_COPY[englishRatchetMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              If it reads in English, it came from the catalog \u2014 or it is counted.
            </div>
            <button
              data-english-ratchet-cycle="true"
              onClick={state.cycleEnglishRatchet}
              aria-label="Show next english ratchet state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D864: thread-switcher readout, cyclable states. */}
          <div
            data-thread-switcher={threadSwitcherMode}
            role="region"
            aria-label={"Thread switcher states: " + THREADSWITCHER_COPY[threadSwitcherMode][0] + ". " + THREADSWITCHER_COPY[threadSwitcherMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {THREADSWITCHER_COPY[threadSwitcherMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {THREADSWITCHER_COPY[threadSwitcherMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Six in sight, the rest one honest tap away.
            </div>
            <button
              data-thread-switcher-cycle="true"
              onClick={state.cycleThreadSwitcher}
              aria-label="Show next thread switcher state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D866: state-semantics readout, cyclable states. */}
          <div
            data-state-semantics={stateSemanticsMode}
            role="region"
            aria-label={"State semantics states: " + STATESEMANTICS_COPY[stateSemanticsMode][0] + ". " + STATESEMANTICS_COPY[stateSemanticsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {STATESEMANTICS_COPY[stateSemanticsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {STATESEMANTICS_COPY[stateSemanticsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Heard as well as seen — and sharing still asks first.
            </div>
            <button
              data-state-semantics-cycle="true"
              onClick={state.cycleStateSemantics}
              aria-label="Show next state semantics state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D868: RLVa live-gate readout, cyclable states. */}
          <div
            data-rlva-gate={rlvaGateMode}
            role="region"
            aria-label={"RLVa gate states: " + RLVAGATE_COPY[rlvaGateMode][0] + ". " + RLVAGATE_COPY[rlvaGateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RLVAGATE_COPY[rlvaGateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RLVAGATE_COPY[rlvaGateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Checked at the moment of the act — and a block always explains itself.
            </div>
            <button
              data-rlva-gate-cycle="true"
              onClick={state.cycleRlvaGate}
              aria-label="Show next RLVa gate state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D870: thread-announcer readout, cyclable states. */}
          <div
            data-thread-announcer={threadAnnouncerMode}
            role="region"
            aria-label={"Thread announcer states: " + THREADANNOUNCER_COPY[threadAnnouncerMode][0] + ". " + THREADANNOUNCER_COPY[threadAnnouncerMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {THREADANNOUNCER_COPY[threadAnnouncerMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {THREADANNOUNCER_COPY[threadAnnouncerMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Bound to its thread, polite by default — and a block answers where it happened.
            </div>
            <button
              data-thread-announcer-cycle="true"
              onClick={state.cycleThreadAnnouncer}
              aria-label="Show next thread announcer state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D872: in-thread strip readout, cyclable states. */}
          <div
            data-in-thread-strip={inThreadStripMode}
            role="region"
            aria-label={"In-thread strip states: " + INTHREADSTRIP_COPY[inThreadStripMode][0] + ". " + INTHREADSTRIP_COPY[inThreadStripMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {INTHREADSTRIP_COPY[inThreadStripMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {INTHREADSTRIP_COPY[inThreadStripMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Selected is the open thread — and one thread, no strip at all.
            </div>
            <button
              data-in-thread-strip-cycle="true"
              onClick={state.cycleInThreadStrip}
              aria-label="Show next in-thread strip state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D874: conference gate readout, cyclable states. */}
          <div
            data-conference-gate={conferenceGateMode}
            role="region"
            aria-label={"Conference gate states: " + CONFERENCEGATE_COPY[conferenceGateMode][0] + ". " + CONFERENCEGATE_COPY[conferenceGateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CONFERENCEGATE_COPY[conferenceGateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CONFERENCEGATE_COPY[conferenceGateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Can dismiss means not authenticating — nothing else.
            </div>
            <button
              data-conference-gate-cycle="true"
              onClick={state.cycleConferenceGate}
              aria-label="Show next conference gate state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D876: hover & health readout, cyclable states. */}
          <div
            data-hover-health={hoverHealthMode}
            role="region"
            aria-label={"Hover and health states: " + HOVERHEALTH_COPY[hoverHealthMode][0] + ". " + HOVERHEALTH_COPY[hoverHealthMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HOVERHEALTH_COPY[hoverHealthMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HOVERHEALTH_COPY[hoverHealthMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One name, heard once — colour never speaks alone.
            </div>
            <button
              data-hover-health-cycle="true"
              onClick={state.cycleHoverHealth}
              aria-label="Show next hover and health state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D878: kicked banner readout, cyclable states. */}
          <div
            data-kicked-banner={kickedBannerMode}
            role="region"
            aria-label={"Kicked banner states: " + KICKEDBANNER_COPY[kickedBannerMode][0] + ". " + KICKEDBANNER_COPY[kickedBannerMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {KICKEDBANNER_COPY[kickedBannerMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {KICKEDBANNER_COPY[kickedBannerMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One honest exit — acknowledge, then choose where to go.
            </div>
            <button
              data-kicked-banner-cycle="true"
              onClick={state.cycleKickedBanner}
              aria-label="Show next kicked banner state"
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D880: destination health readout, cyclable states. */}
          <div
            data-destination-health={destinationHealthMode}
            role="region"
            aria-label={"Destination health states: " + DESTINATIONHEALTH_COPY[destinationHealthMode][0] + ". " + DESTINATIONHEALTH_COPY[destinationHealthMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DESTINATIONHEALTH_COPY[destinationHealthMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DESTINATIONHEALTH_COPY[destinationHealthMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Known and fresh, or no badge — silence beats a guess.
            </div>
            <button
              data-destination-health-cycle="true"
              aria-label="Show next destination health state"
              onClick={state.cycleDestinationHealth}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D882: layout parity readout, cyclable states. */}
          <div
            data-layout-health={layoutHealthMode}
            role="region"
            aria-label={"Layout parity states: " + LAYOUTHEALTH_COPY[layoutHealthMode][0] + ". " + LAYOUTHEALTH_COPY[layoutHealthMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LAYOUTHEALTH_COPY[layoutHealthMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LAYOUTHEALTH_COPY[layoutHealthMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One pack, one measure — wherever it renders.
            </div>
            <button
              data-layout-health-cycle="true"
              aria-label="Show next layout parity state"
              onClick={state.cycleLayoutHealth}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D884: badge voice readout, cyclable states. */}
          <div
            data-badge-voice={badgeVoiceMode}
            role="region"
            aria-label={"Badge voice states: " + BADGEVOICE_COPY[badgeVoiceMode][0] + ". " + BADGEVOICE_COPY[badgeVoiceMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BADGEVOICE_COPY[badgeVoiceMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BADGEVOICE_COPY[badgeVoiceMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Heard once, where it sits — never twice, never not at all.
            </div>
            <button
              data-badge-voice-cycle="true"
              aria-label="Show next badge voice state"
              onClick={state.cycleBadgeVoice}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D886: onboarding gate readout, cyclable states. */}
          <div
            data-onboarding-gate={onboardingGateMode}
            role="region"
            aria-label={"Onboarding gate states: " + ONBOARDINGGATE_COPY[onboardingGateMode][0] + ". " + ONBOARDINGGATE_COPY[onboardingGateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ONBOARDINGGATE_COPY[onboardingGateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ONBOARDINGGATE_COPY[onboardingGateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              To the world first — everything else can wait its turn.
            </div>
            <button
              data-onboarding-gate-cycle="true"
              aria-label="Show next onboarding gate state"
              onClick={state.cycleOnboardingGate}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D888: active grid readout, cyclable states. */}
          <div
            data-active-grid={activeGridMode}
            role="region"
            aria-label={"Active grid states: " + ACTIVEGRID_COPY[activeGridMode][0] + ". " + ACTIVEGRID_COPY[activeGridMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ACTIVEGRID_COPY[activeGridMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ACTIVEGRID_COPY[activeGridMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One grid, one cache, one fog — named, not assumed.
            </div>
            <button
              data-active-grid-cycle="true"
              aria-label="Show next active grid state"
              onClick={state.cycleActiveGrid}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D890: sealed reasons readout, cyclable states. */}
          <div
            data-sealed-reasons={sealedReasonsMode}
            role="region"
            aria-label={"Sealed reasons states: " + SEALEDREASONS_COPY[sealedReasonsMode][0] + ". " + SEALEDREASONS_COPY[sealedReasonsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SEALEDREASONS_COPY[sealedReasonsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SEALEDREASONS_COPY[sealedReasonsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One sealed reason — spoken locally, acted on once.
            </div>
            <button
              data-sealed-reasons-cycle="true"
              aria-label="Show next sealed reasons state"
              onClick={state.cycleSealedReasons}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D892: names/sound/destinations readout, cyclable states. */}
          <div
            data-name-sound-dest={nameSoundDestMode}
            role="region"
            aria-label={"Names sound destinations states: " + NAMESOUNDDEST_COPY[nameSoundDestMode][0] + ". " + NAMESOUNDDEST_COPY[nameSoundDestMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NAMESOUNDDEST_COPY[nameSoundDestMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NAMESOUNDDEST_COPY[nameSoundDestMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Shown in place — never rewritten underneath.
            </div>
            <button
              data-name-sound-dest-cycle="true"
              aria-label="Show next names sound destinations state"
              onClick={state.cycleNameSoundDest}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D894: spoken-values readout, cyclable states. */}
          <div
            data-spoken-values={spokenValuesMode}
            role="region"
            aria-label={"Spoken values states: " + SPOKENVALUES_COPY[spokenValuesMode][0] + ". " + SPOKENVALUES_COPY[spokenValuesMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SPOKENVALUES_COPY[spokenValuesMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SPOKENVALUES_COPY[spokenValuesMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Heard in place — unknown is a word, not a number.
            </div>
            <button
              data-spoken-values-cycle="true"
              aria-label="Show next spoken values state"
              onClick={state.cycleSpokenValues}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D896: body-close-guard readout, cyclable states. */}
          <div
            data-body-close-guard={bodyCloseGuardMode}
            role="region"
            aria-label={"Body close guard states: " + BODYCLOSEGUARD_COPY[bodyCloseGuardMode][0] + ". " + BODYCLOSEGUARD_COPY[bodyCloseGuardMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BODYCLOSEGUARD_COPY[bodyCloseGuardMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BODYCLOSEGUARD_COPY[bodyCloseGuardMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Bounded on the way in — asked on the way out.
            </div>
            <button
              data-body-close-guard-cycle="true"
              aria-label="Show next body close guard state"
              onClick={state.cycleBodyCloseGuard}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D898: locale-order readout, cyclable states. */}
          <div
            data-locale-order={localeOrderMode}
            role="region"
            aria-label={"Locale order states: " + LOCALEORDER_COPY[localeOrderMode][0] + ". " + LOCALEORDER_COPY[localeOrderMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LOCALEORDER_COPY[localeOrderMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LOCALEORDER_COPY[localeOrderMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Your language orders the list — the theme proves both polarities.
            </div>
            <button
              data-locale-order-cycle="true"
              aria-label="Show next locale order state"
              onClick={state.cycleLocaleOrder}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D900: cartographic-map readout, cyclable states. */}
          <div
            data-carto-map={cartoMapMode}
            role="region"
            aria-label={"Cartographic map states: " + CARTOMAP_COPY[cartoMapMode][0] + ". " + CARTOMAP_COPY[cartoMapMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CARTOMAP_COPY[cartoMapMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CARTOMAP_COPY[cartoMapMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One water token, every shell — contrast proven where it lands.
            </div>
            <button
              data-carto-map-cycle="true"
              aria-label="Show next cartographic map state"
              onClick={state.cycleCartoMap}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D902: hud-stack readout, cyclable states. */}
          <div
            data-hud-stack={hudStackMode}
            role="region"
            aria-label={"HUD stack states: " + HUDSTACK_COPY[hudStackMode][0] + ". " + HUDSTACK_COPY[hudStackMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HUDSTACK_COPY[hudStackMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HUDSTACK_COPY[hudStackMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Prove it where it lands — panel, scrim and scene together.
            </div>
            <button
              data-hud-stack-cycle="true"
              aria-label="Show next HUD stack state"
              onClick={state.cycleHudStack}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          {/* D904: notecard-draft readout, cyclable states. */}
          <div
            data-notecard-draft={notecardDraftMode}
            role="region"
            aria-label={"Notecard draft states: " + NOTECARDDRAFT_COPY[notecardDraftMode][0] + ". " + NOTECARDDRAFT_COPY[notecardDraftMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NOTECARDDRAFT_COPY[notecardDraftMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NOTECARDDRAFT_COPY[notecardDraftMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Keep the words; say plainly when you cannot.
            </div>
            <button
              data-notecard-draft-cycle="true"
              aria-label="Show next notecard draft state"
              onClick={state.cycleNotecardDraft}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D906: dm-cap-scrim readout, cyclable states. */}
          <div
            data-dm-cap-scrim={dmCapScrimMode}
            role="region"
            aria-label={"DM cap and scrim states: " + DMCAPSCRIM_COPY[dmCapScrimMode][0] + ". " + DMCAPSCRIM_COPY[dmCapScrimMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DMCAPSCRIM_COPY[dmCapScrimMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DMCAPSCRIM_COPY[dmCapScrimMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Bound the cache; keep the map readable; name the gate.
            </div>
            <button
              data-dm-cap-scrim-cycle="true"
              aria-label="Show next DM cap and scrim state"
              onClick={state.cycleDmCapScrim}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D908: unlock-gate readout, cyclable states. */}
          <div
            data-unlock-gate={unlockGateMode}
            role="region"
            aria-label={"Biometric unlock gate states: " + UNLOCKGATE_COPY[unlockGateMode][0] + ". " + UNLOCKGATE_COPY[unlockGateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {UNLOCKGATE_COPY[unlockGateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {UNLOCKGATE_COPY[unlockGateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Fail closed; speak once; tighten only.
            </div>
            <button
              data-unlock-gate-cycle="true"
              aria-label="Show next biometric unlock gate state"
              onClick={state.cycleUnlockGate}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D910: announce-once readout, cyclable states. */}
          <div
            data-announce-once={announceOnceMode}
            role="region"
            aria-label={"Announce-once feedback states: " + ANNOUNCEONCE_COPY[announceOnceMode][0] + ". " + ANNOUNCEONCE_COPY[announceOnceMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ANNOUNCEONCE_COPY[announceOnceMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ANNOUNCEONCE_COPY[announceOnceMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Restore quiet; repeat speaks; unknown silent.
            </div>
            <button
              data-announce-once-cycle="true"
              aria-label="Show next announce-once feedback state"
              onClick={state.cycleAnnounceOnce}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D912: restart-evacuation readout, cyclable states. */}
          <div
            data-restart-evac={restartEvacMode}
            role="region"
            aria-label={"Restart evacuation states: " + RESTARTEVAC_COPY[restartEvacMode][0] + ". " + RESTARTEVAC_COPY[restartEvacMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RESTARTEVAC_COPY[restartEvacMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RESTARTEVAC_COPY[restartEvacMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Name from parameter; cancel matched; favorites first.
            </div>
            <button
              data-restart-evac-cycle="true"
              aria-label="Show next restart evacuation state"
              onClick={state.cycleRestartEvac}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D914: name-loc-gate readout, cyclable states. */}
          <div
            data-name-loc-gate={nameLocGateMode}
            role="region"
            aria-label={"RLVa name and location gate states: " + NAMELOCGATE_COPY[nameLocGateMode][0] + ". " + NAMELOCGATE_COPY[nameLocGateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NAMELOCGATE_COPY[nameLocGateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NAMELOCGATE_COPY[nameLocGateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Hidden means hidden everywhere; queue bounded.
            </div>
            <button
              data-name-loc-gate-cycle="true"
              aria-label="Show next RLVa name and location gate state"
              onClick={state.cycleNameLocGate}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D916: sender-mask readout, cyclable states. */}
          <div
            data-sender-mask={senderMaskMode}
            role="region"
            aria-label={"Sender mask and fetch queue states: " + SENDERMASK_COPY[senderMaskMode][0] + ". " + SENDERMASK_COPY[senderMaskMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SENDERMASK_COPY[senderMaskMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SENDERMASK_COPY[senderMaskMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Mask at display; queue in order; merge once.
            </div>
            <button
              data-sender-mask-cycle="true"
              aria-label="Show next sender mask and fetch queue state"
              onClick={state.cycleSenderMask}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D918: store-bounds readout, cyclable states. */}
          <div
            data-store-bounds={storeBoundsMode}
            role="region"
            aria-label={"Bounded store and biometric failure states: " + STOREBOUNDS_COPY[storeBoundsMode][0] + ". " + STOREBOUNDS_COPY[storeBoundsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {STOREBOUNDS_COPY[storeBoundsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {STOREBOUNDS_COPY[storeBoundsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Cap named; oldest lines first; failure spoken.
            </div>
            <button
              data-store-bounds-cycle="true"
              aria-label="Show next bounded store and biometric failure state"
              onClick={state.cycleStoreBounds}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D920: diagnostic-gate readout, cyclable states. */}
          <div
            data-diag-gate={diagGateMode}
            role="region"
            aria-label={"Diagnostic gate and failure isolation states: " + DIAGGATE_COPY[diagGateMode][0] + ". " + DIAGGATE_COPY[diagGateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DIAGGATE_COPY[diagGateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DIAGGATE_COPY[diagGateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Blank stays blank; re-gated at click; failure isolated.
            </div>
            <button
              data-diag-gate-cycle="true"
              aria-label="Show next diagnostic gate and failure isolation state"
              onClick={state.cycleDiagGate}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D922: biometric/plural/sheet readout, cyclable states. */}
          <div
            data-bio-plural={bioPluralMode}
            role="region"
            aria-label={"Biometric reason, plural and sheet width states: " + BIOPLURAL_COPY[bioPluralMode][0] + ". " + BIOPLURAL_COPY[bioPluralMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BIOPLURAL_COPY[bioPluralMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BIOPLURAL_COPY[bioPluralMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Reason named; count governs form; window sizes sheet.
            </div>
            <button
              data-bio-plural-cycle="true"
              aria-label="Show next biometric reason, plural and sheet width state"
              onClick={state.cycleBioPlural}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D924: handoff/sound-cache/recv-banner readout, cyclable states. */}
          <div
            data-handoff-banner={handoffBannerMode}
            role="region"
            aria-label={"Region handoff, UI-sound cache and blocked-receive banner states: " + HANDOFFBANNER_COPY[handoffBannerMode][0] + ". " + HANDOFFBANNER_COPY[handoffBannerMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HANDOFFBANNER_COPY[handoffBannerMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HANDOFFBANNER_COPY[handoffBannerMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Reversal honoured; publish atomic; block explained.
            </div>
            <button
              data-handoff-banner-cycle="true"
              aria-label="Show next region handoff, UI-sound cache and blocked-receive banner state"
              onClick={state.cycleHandoffBanner}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D926: tier/link/bounded-store readout, cyclable states. */}
          <div
            data-tier-link={tierLinkMode}
            role="region"
            aria-label={"Tier propagation, link verification and bounded store states: " + TIERLINK_COPY[tierLinkMode][0] + ". " + TIERLINK_COPY[tierLinkMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TIERLINK_COPY[tierLinkMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TIERLINK_COPY[tierLinkMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Values first; user choice kept; proof per shell.
            </div>
            <button
              data-tier-link-cycle="true"
              aria-label="Show next tier propagation, link verification and bounded store state"
              onClick={state.cycleTierLink}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div>
            <button
              type="button"
              data-locale-decimal-cycle="true"
              aria-label="Show next locale decimal state"
              onClick={() => actions.cycleLocaleDecimal()}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D928: storage-contributor readout, cyclable states. */}
          <div
            data-storage-contributor={storageContributorMode}
            role="region"
            aria-label={"Storage contributor and reclaim priority states: " + STORAGECONTRIBUTOR_COPY[storageContributorMode][0] + ". " + STORAGECONTRIBUTOR_COPY[storageContributorMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {STORAGECONTRIBUTOR_COPY[storageContributorMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {STORAGECONTRIBUTOR_COPY[storageContributorMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Named, ordered, counted once.
            </div>
            <button
              data-storage-contributor-cycle="true"
              aria-label="Show next storage contributor and reclaim priority state"
              onClick={state.cycleStorageContributor}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D930: filamat-store readout, cyclable states. */}
          <div
            data-filamat-store={filamatStoreMode}
            role="region"
            aria-label={"Compiled material store states: " + FILAMATSTORE_COPY[filamatStoreMode][0] + ". " + FILAMATSTORE_COPY[filamatStoreMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {FILAMATSTORE_COPY[filamatStoreMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {FILAMATSTORE_COPY[filamatStoreMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Deterministic names, measured bytes, honest shortfall.
            </div>
            <button
              data-filamat-store-cycle="true"
              aria-label="Show next compiled material store state"
              onClick={state.cycleFilamatStore}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D932: persisted-breadcrumbs readout, cyclable states. */}
          <div
            data-persisted-crumbs={persistedCrumbsMode}
            role="region"
            aria-label={"Persisted breadcrumbs states: " + PERSISTEDCRUMBS_COPY[persistedCrumbsMode][0] + ". " + PERSISTEDCRUMBS_COPY[persistedCrumbsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PERSISTEDCRUMBS_COPY[persistedCrumbsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PERSISTEDCRUMBS_COPY[persistedCrumbsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Structured fields, one provider, honest absence.
            </div>
            <button
              data-persisted-crumbs-cycle="true"
              aria-label="Show next persisted breadcrumbs state"
              onClick={state.cyclePersistedCrumbs}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D934: ui-sound-effects readout, cyclable states. */}
          <div
            data-ui-sound-fx={uiSoundFxMode}
            role="region"
            aria-label={"UI-sound effects states: " + UISOUNDFX_COPY[uiSoundFxMode][0] + ". " + UISOUNDFX_COPY[uiSoundFxMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {UISOUNDFX_COPY[uiSoundFxMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {UISOUNDFX_COPY[uiSoundFxMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Own cue, cached whole, gated repeats.
            </div>
            <button
              data-ui-sound-fx-cycle="true"
              aria-label="Show next UI-sound effects state"
              onClick={state.cycleUiSoundFx}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D936: picker-flush-host readout, cyclable states. */}
          <div
            data-picker-host={pickerHostMode}
            role="region"
            aria-label={"Picker, flush and host states: " + PICKERHOST_COPY[pickerHostMode][0] + ". " + PICKERHOST_COPY[pickerHostMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PICKERHOST_COPY[pickerHostMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PICKERHOST_COPY[pickerHostMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Loading is not empty; level, lazy, owned.
            </div>
            <button
              data-picker-host-cycle="true"
              aria-label="Show next picker, flush and host state"
              onClick={state.cyclePickerHost}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D938: cue-stop readout, cyclable states. */}
          <div
            data-cue-stop={cueStopMode}
            role="region"
            aria-label={"Event cue and lifecycle states: " + CUESTOP_COPY[cueStopMode][0] + ". " + CUESTOP_COPY[cueStopMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CUESTOP_COPY[cueStopMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CUESTOP_COPY[cueStopMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Named cues; background stops, inactive does not.
            </div>
            <button
              data-cue-stop-cycle="true"
              aria-label="Show next event cue and lifecycle state"
              onClick={state.cycleCueStop}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D941: payment-cue readout, cyclable states. */}
          <div
            data-payment-cue={paymentCueMode}
            role="region"
            aria-label={"Payment cue states: " + PAYMENTCUE_COPY[paymentCueMode][0] + ". " + PAYMENTCUE_COPY[paymentCueMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PAYMENTCUE_COPY[paymentCueMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PAYMENTCUE_COPY[paymentCueMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              New payment, one cue; same payment, silence.
            </div>
            <button
              data-payment-cue-cycle="true"
              aria-label="Show next payment cue state"
              onClick={state.cyclePaymentCue}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D943: translation-epoch / event-cue readout, cyclable states. */}
          <div
            data-cue-epoch={cueEpochMode}
            role="region"
            aria-label={"Translation epoch and event cue states: " + CUEEPOCH_COPY[cueEpochMode][0] + ". " + CUEEPOCH_COPY[cueEpochMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CUEEPOCH_COPY[cueEpochMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CUEEPOCH_COPY[cueEpochMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Clear first, epoch last; every event its own cue.
            </div>
            <button
              data-cue-epoch-cycle="true"
              aria-label="Show next translation epoch and event cue state"
              onClick={state.cycleCueEpoch}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D945: queued-chat / alert-cue readout, cyclable states. */}
          <div
            data-queued-chat={queuedChatMode}
            role="region"
            aria-label={"Queued chat and alert cue states: " + QUEUEDCHAT_COPY[queuedChatMode][0] + ". " + QUEUEDCHAT_COPY[queuedChatMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {QUEUEDCHAT_COPY[queuedChatMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {QUEUEDCHAT_COPY[queuedChatMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Held, not lost; sent in order, once connected.
            </div>
            <button
              data-queued-chat-cycle="true"
              aria-label="Show next queued chat and alert cue state"
              onClick={state.cycleQueuedChat}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D947: HTTP-deadline readout, cyclable states. */}
          <div
            data-http-deadline={httpDeadlineMode}
            role="region"
            aria-label={"HTTP deadline states: " + HTTPDEADLINE_COPY[httpDeadlineMode][0] + ". " + HTTPDEADLINE_COPY[httpDeadlineMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HTTPDEADLINE_COPY[httpDeadlineMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HTTPDEADLINE_COPY[httpDeadlineMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Waiting counts. The deadline is the whole wait.
            </div>
            <button
              data-http-deadline-cycle="true"
              aria-label="Show next HTTP deadline state"
              onClick={state.cycleHttpDeadline}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D949: touch-distance readout, cyclable states. */}
          <div
            data-touch-distance={touchDistanceMode}
            role="region"
            aria-label={"Touch distance states: " + TOUCHDISTANCE_COPY[touchDistanceMode][0] + ". " + TOUCHDISTANCE_COPY[touchDistanceMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TOUCHDISTANCE_COPY[touchDistanceMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TOUCHDISTANCE_COPY[touchDistanceMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Unknown is not zero, and it is not permission either.
            </div>
            <button
              data-touch-distance-cycle="true"
              aria-label="Show next touch distance state"
              onClick={state.cycleTouchDistance}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D951: keyword-highlight readout, cyclable states. */}
          <div
            data-keyword-highlight={keywordHighlightMode}
            role="region"
            aria-label={"Keyword highlight states: " + KEYWORDHIGHLIGHT_COPY[keywordHighlightMode][0] + ". " + KEYWORDHIGHLIGHT_COPY[keywordHighlightMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {KEYWORDHIGHLIGHT_COPY[keywordHighlightMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {KEYWORDHIGHLIGHT_COPY[keywordHighlightMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Seen clears the count; the mark stays findable.
            </div>
            <button
              data-keyword-highlight-cycle="true"
              aria-label="Show next keyword highlight state"
              onClick={state.cycleKeywordHighlight}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          {/* D953: nearby-name-identity readout, cyclable states. */}
          <div
            data-nearby-name-identity={nearbyNameIdentityMode}
            role="region"
            aria-label={"Nearby name identity states: " + NEARBYNAMEIDENTITY_COPY[nearbyNameIdentityMode][0] + ". " + NEARBYNAMEIDENTITY_COPY[nearbyNameIdentityMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NEARBYNAMEIDENTITY_COPY[nearbyNameIdentityMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NEARBYNAMEIDENTITY_COPY[nearbyNameIdentityMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Hidden names stay hidden; identity decides the exceptions.
            </div>
            <button
              data-nearby-name-identity-cycle="true"
              aria-label="Show next nearby name identity state"
              onClick={state.cycleNearbyNameIdentity}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              POSER ANIMATION UPLOAD
            </div>
          </div>
          {/* D955: poser-anim-upload readout, cyclable states. */}
          <div
            data-poser-anim-upload={poserAnimUploadMode}
            role="region"
            aria-label={"Poser animation upload states: " + POSERANIMUPLOAD_COPY[poserAnimUploadMode][0] + ". " + POSERANIMUPLOAD_COPY[poserAnimUploadMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {POSERANIMUPLOAD_COPY[poserAnimUploadMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {POSERANIMUPLOAD_COPY[poserAnimUploadMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Validation is free; only a checked file can cost anything.
            </div>
            <button
              data-poser-anim-upload-cycle="true"
              aria-label="Show next poser animation upload state"
              onClick={state.cyclePoserAnimUpload}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              EXTERNAL LINK LAUNCH
            </div>
          </div>
          {/* D957: external-link-launch readout, cyclable states. */}
          <div
            data-external-link-launch={externalLinkLaunchMode}
            role="region"
            aria-label={"External link launch states: " + EXTERNALLINKLAUNCH_COPY[externalLinkLaunchMode][0] + ". " + EXTERNALLINKLAUNCH_COPY[externalLinkLaunchMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {EXTERNALLINKLAUNCH_COPY[externalLinkLaunchMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {EXTERNALLINKLAUNCH_COPY[externalLinkLaunchMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Leaving the viewer is a decision, never a side effect.
            </div>
            <button
              data-external-link-launch-cycle="true"
              aria-label="Show next external link launch state"
              onClick={state.cycleExternalLinkLaunch}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              MINIMAP LABELS
            </div>
          </div>
          {/* D960: minimap-labels readout, cyclable states. */}
          <div
            data-minimap-labels={minimapLabelsMode}
            role="region"
            aria-label={"Minimap labels states: " + MINIMAPLABELS_COPY[minimapLabelsMode][0] + ". " + MINIMAPLABELS_COPY[minimapLabelsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MINIMAPLABELS_COPY[minimapLabelsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MINIMAPLABELS_COPY[minimapLabelsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A label you can read is a label you can hear.
            </div>
            <button
              data-minimap-labels-cycle="true"
              aria-label="Show next minimap labels state"
              onClick={state.cycleMinimapLabels}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              HUD ANCHOR, FREEZE & SEARCH
            </div>
          </div>
          {/* D962: hud-anchor-freeze readout, cyclable states. */}
          <div
            data-hud-anchor-freeze={hudAnchorFreezeMode}
            role="region"
            aria-label={"HUD anchor freeze states: " + HUDANCHORFREEZE_COPY[hudAnchorFreezeMode][0] + ". " + HUDANCHORFREEZE_COPY[hudAnchorFreezeMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HUDANCHORFREEZE_COPY[hudAnchorFreezeMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HUDANCHORFREEZE_COPY[hudAnchorFreezeMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The HUD lives in screen space; the camera never moves it.
            </div>
            <button
              data-hud-anchor-freeze-cycle="true"
              aria-label="Show next HUD anchor freeze state"
              onClick={state.cycleHudAnchorFreeze}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              GESTURE LOAD & TOUCH NOTICE
            </div>
          </div>
          {/* D964: gesture-load readout, cyclable states. */}
          <div
            data-gesture-load={gestureLoadMode}
            role="region"
            aria-label={"Gesture load states: " + GESTURELOAD_COPY[gestureLoadMode][0] + ". " + GESTURELOAD_COPY[gestureLoadMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GESTURELOAD_COPY[gestureLoadMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GESTURELOAD_COPY[gestureLoadMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A gesture is ready only when its item and asset agree.
            </div>
            <button
              data-gesture-load-cycle="true"
              aria-label="Show next gesture load state"
              onClick={state.cycleGestureLoad}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              STREAM METADATA & SETTINGS SEARCH
            </div>
          </div>
          {/* D966: stream-metadata readout, cyclable states. */}
          <div
            data-stream-meta={streamMetaMode}
            role="region"
            aria-label={"Stream metadata states: " + STREAMMETA_COPY[streamMetaMode][0] + ". " + STREAMMETA_COPY[streamMetaMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {STREAMMETA_COPY[streamMetaMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {STREAMMETA_COPY[streamMetaMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Old words never outlive the stream they describe.
            </div>
            <button
              data-stream-meta-cycle="true"
              aria-label="Show next stream metadata state"
              onClick={state.cycleStreamMeta}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              NOTECARD EMBEDDED ITEMS
            </div>
          </div>
          {/* D968: notecard-embed readout, cyclable states. */}
          <div
            data-notecard-embed={notecardEmbedMode}
            role="region"
            aria-label={"Notecard embed states: " + NOTECARDEMBED_COPY[notecardEmbedMode][0] + ". " + NOTECARDEMBED_COPY[notecardEmbedMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NOTECARDEMBED_COPY[notecardEmbedMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NOTECARDEMBED_COPY[notecardEmbedMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The marker and its item are one thing, everywhere.
            </div>
            <button
              data-notecard-embed-cycle="true"
              aria-label="Show next notecard embed state"
              onClick={state.cycleNotecardEmbed}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              TYPING, TOASTS & FAR TOUCH
            </div>
          </div>
          {/* D970: typing-toast readout, cyclable states. */}
          <div
            data-typing-toast={typingToastMode}
            role="region"
            aria-label={"Typing and toast states: " + TYPINGTOAST_COPY[typingToastMode][0] + ". " + TYPINGTOAST_COPY[typingToastMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TYPINGTOAST_COPY[typingToastMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TYPINGTOAST_COPY[typingToastMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A hint that outlives its moment stops being a hint.
            </div>
            <button
              data-typing-toast-cycle="true"
              aria-label="Show next typing and toast state"
              onClick={state.cycleTypingToast}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              QUICK-REPLY TOASTS
            </div>
          </div>
          {/* D972: quick-reply toast readout, cyclable states. */}
          <div
            data-quick-reply={quickReplyMode}
            role="region"
            aria-label={"Quick-reply toast states: " + QUICKREPLY_COPY[quickReplyMode][0] + ". " + QUICKREPLY_COPY[quickReplyMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {QUICKREPLY_COPY[quickReplyMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {QUICKREPLY_COPY[quickReplyMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The fastest reply is the one that never needed a toast.
            </div>
            <button
              data-quick-reply-cycle="true"
              aria-label="Show next quick-reply toast state"
              onClick={state.cycleQuickReply}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              MCP CONNECTION BLOCK
            </div>
          </div>
          {/* D975: MCP connection block readout, cyclable states. */}
          <div
            data-mcp-block={mcpBlockMode}
            role="region"
            aria-label={"MCP connection block states: " + MCPBLOCK_COPY[mcpBlockMode][0] + ". " + MCPBLOCK_COPY[mcpBlockMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MCPBLOCK_COPY[mcpBlockMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MCPBLOCK_COPY[mcpBlockMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A connection block should tell the truth before it asks to be trusted.
            </div>
            <button
              data-mcp-block-cycle="true"
              aria-label="Show next MCP connection block state"
              onClick={state.cycleMcpBlock}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              LOCAL TEXTURE PREVIEW
            </div>
          </div>
          {/* D977: local texture preview readout, cyclable states. */}
          <div
            data-local-texture={localTextureMode}
            role="region"
            aria-label={"Local texture preview states: " + LOCALTEXTURE_COPY[localTextureMode][0] + ". " + LOCALTEXTURE_COPY[localTextureMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LOCALTEXTURE_COPY[localTextureMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LOCALTEXTURE_COPY[localTextureMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A preview that only you can see should say so before you trust it.
            </div>
            <button
              data-local-texture-cycle="true"
              aria-label="Show next local texture preview state"
              onClick={state.cycleLocalTexture}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              UNKNOWN RLVa REACH
            </div>
          </div>
          {/* D979: unknown RLVa reach readout, cyclable states. */}
          <div
            data-rlva-reach={rlvaReachMode}
            role="region"
            aria-label={"Unknown RLVa reach states: " + RLVAREACH_COPY[rlvaReachMode][0] + ". " + RLVAREACH_COPY[rlvaReachMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RLVAREACH_COPY[rlvaReachMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RLVAREACH_COPY[rlvaReachMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Say the number only when you actually know it.
            </div>
            <button
              data-rlva-reach-cycle="true"
              aria-label="Show next unknown RLVa reach state"
              onClick={state.cycleRlvaReach}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              RADAR UNKNOWN DISTANCE
            </div>
          </div>
          {/* D981: radar unknown distance readout, cyclable states. */}
          <div
            data-radar-unknown={radarUnknownMode}
            role="region"
            aria-label={"Radar unknown distance states: " + RADARUNKNOWN_COPY[radarUnknownMode][0] + ". " + RADARUNKNOWN_COPY[radarUnknownMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RADARUNKNOWN_COPY[radarUnknownMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RADARUNKNOWN_COPY[radarUnknownMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Unknown is a state, not a number.
            </div>
            <button
              data-radar-unknown-cycle="true"
              aria-label="Show next radar unknown distance state"
              onClick={state.cycleRadarUnknown}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              RADAR BEARING
            </div>
          </div>
          {/* D983: radar bearing readout, cyclable states. */}
          <div
            data-radar-bearing={radarBearingMode}
            role="region"
            aria-label={"Radar bearing states: " + RADARBEARING_COPY[radarBearingMode][0] + ". " + RADARBEARING_COPY[radarBearingMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RADARBEARING_COPY[radarBearingMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RADARBEARING_COPY[radarBearingMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Direction is spoken, not assumed.
            </div>
            <button
              data-radar-bearing-cycle="true"
              aria-label="Show next radar bearing state"
              onClick={state.cycleRadarBearing}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              RADAR DETAIL & RELAY GATE
            </div>
          </div>
          {/* D985: radar detail & relay gate readout, cyclable states. */}
          <div
            data-radar-detail={radarDetailMode}
            role="region"
            aria-label={"Radar detail states: " + RADARDETAIL_COPY[radarDetailMode][0] + ". " + RADARDETAIL_COPY[radarDetailMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RADARDETAIL_COPY[radarDetailMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RADARDETAIL_COPY[radarDetailMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Finer detail, same honesty; no token, no run.
            </div>
            <button
              data-radar-detail-cycle="true"
              aria-label="Show next radar detail state"
              onClick={state.cycleRadarDetail}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              PEOPLE FALLBACKS
            </div>
          </div>
          {/* D987: people fallback readout, cyclable states. */}
          <div
            data-resident-fallback={residentFallbackMode}
            role="region"
            aria-label={"People fallback states: " + RESIDENTFALLBACK_COPY[residentFallbackMode][0] + ". " + RESIDENTFALLBACK_COPY[residentFallbackMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RESIDENTFALLBACK_COPY[residentFallbackMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RESIDENTFALLBACK_COPY[residentFallbackMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A name you don't know yet still reads like a person.
            </div>
            <button
              data-resident-fallback-cycle="true"
              aria-label="Show next people fallback state"
              onClick={state.cycleResidentFallback}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              OFFLINE GUARDS
            </div>
          </div>
          {/* D989: offline guard readout, cyclable states. */}
          <div
            data-notice-draft={noticeDraftMode}
            role="region"
            aria-label={"Offline guard states: " + NOTICEDRAFT_COPY[noticeDraftMode][0] + ". " + NOTICEDRAFT_COPY[noticeDraftMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NOTICEDRAFT_COPY[noticeDraftMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NOTICEDRAFT_COPY[noticeDraftMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Losing the connection should not lose your words.
            </div>
            <button
              data-notice-draft-cycle="true"
              aria-label="Show next offline guard state"
              onClick={state.cycleNoticeDraft}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              RECOVERY ORDER
            </div>
          </div>
          {/* D991: recovery-order readout, cyclable states. */}
          <div
            data-voice-park={voiceParkMode}
            role="region"
            aria-label={"Recovery order states: " + VOICEPARK_COPY[voiceParkMode][0] + ". " + VOICEPARK_COPY[voiceParkMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {VOICEPARK_COPY[voiceParkMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {VOICEPARK_COPY[voiceParkMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Order is part of the interface: what the user sees must never race what the session knows.
            </div>
            <button
              data-voice-park-cycle="true"
              aria-label="Show next recovery order state"
              onClick={state.cycleVoicePark}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              REACH & SEARCH GUARDS
            </div>
          </div>
          {/* D993: reach & search guards readout, cyclable states. */}
          <div
            data-touch-gate={touchGateMode}
            role="region"
            aria-label={"Reach and search guard states: " + TOUCHGATE_COPY[touchGateMode][0] + ". " + TOUCHGATE_COPY[touchGateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TOUCHGATE_COPY[touchGateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TOUCHGATE_COPY[touchGateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A gate you can read beats a tap that silently does nothing.
            </div>
            <button
              data-touch-gate-cycle="true"
              aria-label="Show next reach and search guard state"
              onClick={state.cycleTouchGate}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              TEXTURE HANDOFF
            </div>
          </div>
          {/* D995: texture handoff readout, cyclable states. */}
          <div
            data-texture-handoff={textureHandoffMode}
            role="region"
            aria-label={"Texture handoff states: " + TEXTUREHANDOFF_COPY[textureHandoffMode][0] + ". " + TEXTUREHANDOFF_COPY[textureHandoffMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TEXTUREHANDOFF_COPY[textureHandoffMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TEXTUREHANDOFF_COPY[textureHandoffMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Keep the bytes until the picture is on the wall, then let them go.
            </div>
            <button
              data-texture-handoff-cycle="true"
              aria-label="Show next texture handoff state"
              onClick={state.cycleTextureHandoff}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad, background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp, display: "flex",
              flexDirection: "column", gap: "12px",
            }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              RADIAL REACH
            </div>
          </div>
          {/* D997: radial RLVa reach readout, cyclable states. */}
          <div
            data-radial-reach={radialReachMode}
            role="region"
            aria-label={"Radial reach states: " + RADIALREACH_COPY[radialReachMode][0] + ". " + RADIALREACH_COPY[radialReachMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {RADIALREACH_COPY[radialReachMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {RADIALREACH_COPY[radialReachMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A greyed slice owes you the reason, in words you can hear.
            </div>
            <button
              data-radial-reach-cycle="true"
              aria-label="Show next radial reach state"
              onClick={state.cycleRadialReach}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BEARING & QUEUED SIT
            </div>
          </div>
          {/* D999: bearing & queued-sit readout, cyclable states. */}
          <div
            data-bearing-sit={bearingSitMode}
            role="region"
            aria-label={"Bearing and queued sit states: " + BEARINGSIT_COPY[bearingSitMode][0] + ". " + BEARINGSIT_COPY[bearingSitMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BEARINGSIT_COPY[bearingSitMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BEARINGSIT_COPY[bearingSitMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Unknown is a state of its own, never a zero in disguise.
            </div>
            <button
              data-bearing-sit-cycle="true"
              aria-label="Show next bearing and queued sit state"
              onClick={state.cycleBearingSit}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              LAND POWERS & PIP
            </div>
          </div>
          {/* D1001: land powers & PiP readout, cyclable states. */}
          <div
            data-land-pip={landPipMode}
            role="region"
            aria-label={"Land powers and PiP states: " + LANDPIP_COPY[landPipMode][0] + ". " + LANDPIP_COPY[landPipMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LANDPIP_COPY[landPipMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LANDPIP_COPY[landPipMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A locked control you can see and question beats one that vanished.
            </div>
            <button
              data-land-pip-cycle="true"
              aria-label="Show next land powers and PiP state"
              onClick={state.cycleLandPip}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SWIM POSTURE
            </div>
          </div>
          {/* D1003: swim posture readout, cyclable states. */}
          <div
            data-swim-posture={swimPostureMode}
            role="region"
            aria-label={"Swim posture states: " + SWIMPOSTURE_COPY[swimPostureMode][0] + ". " + SWIMPOSTURE_COPY[swimPostureMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SWIMPOSTURE_COPY[swimPostureMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SWIMPOSTURE_COPY[swimPostureMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One posture, one writer of record; the surface only renders it.
            </div>
            <button
              data-swim-posture-cycle="true"
              aria-label="Show next swim posture state"
              onClick={state.cycleSwimPosture}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              NOTIFICATION COUNT & OFFSCREEN GATE
            </div>
          </div>
          {/* D1005: notification count & offscreen gate readout, cyclable states. */}
          <div
            data-notify-gate={notifyGateMode}
            role="region"
            aria-label={"Notification count and offscreen gate states: " + NOTIFYGATE_COPY[notifyGateMode][0] + ". " + NOTIFYGATE_COPY[notifyGateMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NOTIFYGATE_COPY[notifyGateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NOTIFYGATE_COPY[notifyGateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The list is authoritative; counts and gate verdicts are derived, never kept twice.
            </div>
            <button
              data-notify-gate-cycle="true"
              aria-label="Show next notification count and offscreen gate state"
              onClick={state.cycleNotifyGate}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              EFFECTIVE GRAPHICS & RADAR ELEVATION
            </div>
          </div>
          {/* D1007: effective graphics & radar elevation readout, cyclable states. */}
          <div
            data-effective-graphics={effectiveGraphicsMode}
            role="region"
            aria-label={"Effective graphics and radar elevation states: " + EFFECTIVEGRAPHICS_COPY[effectiveGraphicsMode][0] + ". " + EFFECTIVEGRAPHICS_COPY[effectiveGraphicsMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {EFFECTIVEGRAPHICS_COPY[effectiveGraphicsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {EFFECTIVEGRAPHICS_COPY[effectiveGraphicsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Gated values are shown as gated; badges carry words, not colour alone.
            </div>
            <button
              data-effective-graphics-cycle="true"
              aria-label="Show next effective graphics and radar elevation state"
              onClick={state.cycleEffectiveGraphics}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PENDING APPLIES & EMBEDDED NAMES
            </div>
          </div>
          {/* D1009: pending applies & embedded names readout, cyclable states. */}
          <div
            data-pending-apply={pendingApplyMode}
            role="region"
            aria-label={"Pending apply and embedded name states: " + PENDINGAPPLY_COPY[pendingApplyMode][0] + ". " + PENDINGAPPLY_COPY[pendingApplyMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PENDINGAPPLY_COPY[pendingApplyMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PENDINGAPPLY_COPY[pendingApplyMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Pending shows where it started and holds its trigger; names are shown as stored.
            </div>
            <button
              data-pending-apply-cycle="true"
              aria-label="Show next pending apply and embedded name state"
              onClick={state.cyclePendingApply}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CAP, CACHE & LEAVE GUARDS
            </div>
          </div>
          {/* D1011: cap, cache & leave guards readout, cyclable states. */}
          <div
            data-cap-leave-guard={capLeaveGuardMode}
            role="region"
            aria-label={"Cap, cache and leave guard states: " + CAPLEAVEGUARD_COPY[capLeaveGuardMode][0] + ". " + CAPLEAVEGUARD_COPY[capLeaveGuardMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CAPLEAVEGUARD_COPY[capLeaveGuardMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CAPLEAVEGUARD_COPY[capLeaveGuardMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Current limits are named in place; deletion and leaving finish only for the thing that started them.
            </div>
            <button
              data-cap-leave-guard-cycle="true"
              aria-label="Show next cap, cache and leave guard state"
              onClick={state.cycleCapLeaveGuard}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CAP PARITY, PiP & MODAL RACE
            </div>
          </div>
          {/* D1013: cap parity, PiP & modal race readout, cyclable states. */}
          <div
            data-cap-pip-modal={capPipModalMode}
            role="region"
            aria-label={"Cap parity, picture-in-picture and modal race states: " + CAPPIPMODAL_COPY[capPipModalMode][0] + ". " + CAPPIPMODAL_COPY[capPipModalMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CAPPIPMODAL_COPY[capPipModalMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CAPPIPMODAL_COPY[capPipModalMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One named limit, a placed small window, and the newest modal owns both screen and saved state.
            </div>
            <button
              data-cap-pip-modal-cycle="true"
              aria-label="Show next cap parity, picture-in-picture and modal race state"
              onClick={state.cycleCapPipModal}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SHADER WARMUP, PiP DEFAULT & RESAMPLING
            </div>
          </div>
          {/* D1015: shader warmup, PiP default & resampling readout, cyclable states. */}
          <div
            data-warmup-resample={warmupResampleMode}
            role="region"
            aria-label={"Shader warmup, picture-in-picture default and resampling states: " + WARMUPRESAMPLE_COPY[warmupResampleMode][0] + ". " + WARMUPRESAMPLE_COPY[warmupResampleMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {WARMUPRESAMPLE_COPY[warmupResampleMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {WARMUPRESAMPLE_COPY[warmupResampleMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              No warmup the device cannot afford, no variants for features that are off, and no frame lost to rounding down.
            </div>
            <button
              data-warmup-resample-cycle="true"
              aria-label="Show next shader warmup, picture-in-picture default and resampling state"
              onClick={state.cycleWarmupResample}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              INVENTORY CALLBACKS &amp; PiP CHIP
            </div>
          </div>
          {/* D1017: inventory callback & PiP chip readout, cyclable states. */}
          <div
            data-inventory-callback={inventoryCallbackMode}
            role="region"
            aria-label={"Inventory callback and picture-in-picture chip states: " + INVENTORYCALLBACK_COPY[inventoryCallbackMode][0] + ". " + INVENTORYCALLBACK_COPY[inventoryCallbackMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {INVENTORYCALLBACK_COPY[inventoryCallbackMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {INVENTORYCALLBACK_COPY[inventoryCallbackMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One id, one waiting transaction, and the chip in the resident's own language.
            </div>
            <button
              data-inventory-callback-cycle="true"
              aria-label="Show next inventory callback and picture-in-picture chip state"
              onClick={state.cycleInventoryCallback}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              VERSION ROLL &amp; MCP CLIPBOARD
            </div>
          </div>
          {/* D1019: version roll & MCP clipboard readout, cyclable states. */}
          <div
            data-version-clipboard={versionClipboardMode}
            role="region"
            aria-label={"Display version roll and MCP clipboard states: " + VERSIONCLIPBOARD_COPY[versionClipboardMode][0] + ". " + VERSIONCLIPBOARD_COPY[versionClipboardMode][1]}
            style={{
              display: "flex", flexDirection: "column", gap: "8px",
              border: "1px solid " + V.outv, borderRadius: V.rs,
              background: V.surf2, padding: "10px", margin: "4px 0 8px",
            }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {VERSIONCLIPBOARD_COPY[versionClipboardMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {VERSIONCLIPBOARD_COPY[versionClipboardMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              2.0.999 rolls to 2.1.0, and copying says so in the resident's language.
            </div>
            <button
              data-version-clipboard-cycle="true"
              aria-label="Show next display version roll and MCP clipboard state"
              onClick={state.cycleVersionClipboard}
              style={{
                minHeight: "48px", display: "flex", alignItems: "center",
                justifyContent: "center", border: "1px solid " + V.outv,
                borderRadius: V.rs, background: "transparent",
                font: "700 10px/1 " + t.font, letterSpacing: ".08em",
                color: V.ink, cursor: "pointer",
              }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{ padding: pad, background: V.surf, border: bleed ? "none" : "1px solid " + V.outv, borderRadius: bleed ? 0 : V.rp, display: "flex", flexDirection: "column", gap: "12px" }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              CAPABILITY EVICTION &amp; SOFTWARE GATES
            </div>
          </div>
          {/* D1021: capability eviction & software-GLES gates readout, cyclable states. */}
          <div
            data-capability-eviction={capabilityEvictionMode}
            role="region"
            aria-label={"Capability eviction and software rendering gate states: " + CAPABILITYEVICTION_COPY[capabilityEvictionMode][0] + ". " + CAPABILITYEVICTION_COPY[capabilityEvictionMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CAPABILITYEVICTION_COPY[capabilityEvictionMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CAPABILITYEVICTION_COPY[capabilityEvictionMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A stale no is evicted, and software rendering declines work it cannot afford.
            </div>
            <button
              data-capability-eviction-cycle="true"
              aria-label="Show next capability eviction and software rendering gate state"
              onClick={state.cycleCapabilityEviction}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{ padding: pad, background: V.surf, border: bleed ? "none" : "1px solid " + V.outv, borderRadius: bleed ? 0 : V.rp, display: "flex", flexDirection: "column", gap: "12px" }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              APPEARANCE SYNC SUPERSEDING
            </div>
          </div>
          {/* D1023: appearance sync superseding readout, cyclable states. */}
          <div
            data-appearance-sync={appearanceSyncMode}
            role="region"
            aria-label={"Appearance sync superseding states: " + APPEARANCESYNC_COPY[appearanceSyncMode][0] + ". " + APPEARANCESYNC_COPY[appearanceSyncMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {APPEARANCESYNC_COPY[appearanceSyncMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {APPEARANCESYNC_COPY[appearanceSyncMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The newest appearance syncs once; the schedule it replaced stays silent.
            </div>
            <button
              data-appearance-sync-cycle="true"
              aria-label="Show next appearance sync superseding state"
              onClick={state.cycleAppearanceSync}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
            style={{ padding: pad, background: V.surf, border: bleed ? "none" : "1px solid " + V.outv, borderRadius: bleed ? 0 : V.rp, display: "flex", flexDirection: "column", gap: "12px" }}
          >
            <div style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}>
              EEP & CLIPBOARD LABELS
            </div>
          </div>
          {/* D1025: EEP slider & local-region clipboard labels readout, cyclable states. */}
          <div
            data-eep-clipboard={eepClipboardMode}
            role="region"
            aria-label={"EEP slider and local-region clipboard label states: " + EEPCLIPBOARD_COPY[eepClipboardMode][0] + ". " + EEPCLIPBOARD_COPY[eepClipboardMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {EEPCLIPBOARD_COPY[eepClipboardMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {EEPCLIPBOARD_COPY[eepClipboardMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Labels read in your language; a sensitive invite stays unshown.
            </div>
            <button
              data-eep-clipboard-cycle="true"
              aria-label="Show next EEP slider and local-region clipboard label state"
              onClick={state.cycleEepClipboard}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              DECLUTTER AND PERMS
            </div>
          {/* D1136: declutter and perms readout, cyclable states. */}
          <div
            data-declutter-perms={declutterPermsMode}
            role="region"
            aria-label={"Declutter and perms states: " + DECLUTTERPERMS_COPY[declutterPermsMode][0] + ". " + DECLUTTERPERMS_COPY[declutterPermsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DECLUTTERPERMS_COPY[declutterPermsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DECLUTTERPERMS_COPY[declutterPermsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Tucked by default, remembered when opened, pending never buried.
            </div>
            <button
              data-declutter-perms-cycle="true"
              aria-label="Show next declutter and perms state"
              onClick={state.cycleDeclutterPerms}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              HOLLOW PRIMS AND HONEST STAGING
            </div>
          {/* D1138: hollow prims and honest staging readout, cyclable states. */}
          <div
            data-hollow-staged={hollowStagedMode}
            role="region"
            aria-label={"Hollow prims and honest staging states: " + HOLLOWSTAGED_COPY[hollowStagedMode][0] + ". " + HOLLOWSTAGED_COPY[hollowStagedMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HOLLOWSTAGED_COPY[hollowStagedMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HOLLOWSTAGED_COPY[hollowStagedMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Staged is not shipped, spec is not staged, a guess is not a label.
            </div>
            <button
              data-hollow-staged-cycle="true"
              aria-label="Show next hollow prims and honest staging state"
              onClick={state.cycleHollowStaged}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              MIC, CLIP AND BUILDSTUDIO WORDING
            </div>
          {/* D1140: mic, clip and BuildStudio wording readout, cyclable states. */}
          <div
            data-mic-clip-build={micClipBuildMode}
            role="region"
            aria-label={"Mic, clip and BuildStudio wording states: " + MICCLIPBUILD_COPY[micClipBuildMode][0] + ". " + MICCLIPBUILD_COPY[micClipBuildMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MICCLIPBUILD_COPY[micClipBuildMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MICCLIPBUILD_COPY[micClipBuildMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Typed failure, paired label, localized confirm — or it is not ready.
            </div>
            <button
              data-mic-clip-build-cycle="true"
              aria-label="Show next mic, clip and BuildStudio wording state"
              onClick={state.cycleMicClipBuild}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              HUD SNAP, DEFERRED REPORT AND INIT FAILURE
            </div>
          {/* D1142: HUD snap, deferred report and init failure readout, cyclable states. */}
          <div
            data-hud-snap-report={hudSnapReportMode}
            role="region"
            aria-label={"HUD snap, deferred report and init failure states: " + HUDSNAPREPORT_COPY[hudSnapReportMode][0] + ". " + HUDSNAPREPORT_COPY[hudSnapReportMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HUDSNAPREPORT_COPY[hudSnapReportMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HUDSNAPREPORT_COPY[hudSnapReportMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Visible seat, queued report, named failure — or it is not ready.
            </div>
            <button
              data-hud-snap-report-cycle="true"
              aria-label="Show next HUD snap, deferred report and init failure state"
              onClick={state.cycleHudSnapReport}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PEOPLE PRESENCE AND FOLLOW
            </div>
          {/* D1144: people presence and follow readout, cyclable states. */}
          <div
            data-people-presence={peoplePresenceMode}
            role="region"
            aria-label={"People presence and follow states: " + PEOPLEPRESENCE_COPY[peoplePresenceMode][0] + ". " + PEOPLEPRESENCE_COPY[peoplePresenceMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PEOPLEPRESENCE_COPY[peoplePresenceMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PEOPLEPRESENCE_COPY[peoplePresenceMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Words first, colour second — or presence is not readable.
            </div>
            <button
              data-people-presence-cycle="true"
              aria-label="Show next people presence and follow state"
              onClick={state.cyclePeoplePresence}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              MCP FULL CONTROL AND TOUCH FLOORS
            </div>
          {/* D1146: MCP full control and touch floors readout, cyclable states. */}
          <div
            data-mcp-control-floors={mcpControlFloorsMode}
            role="region"
            aria-label={"MCP full control and touch floor states: " + MCPCONTROLFLOORS_COPY[mcpControlFloorsMode][0] + ". " + MCPCONTROLFLOORS_COPY[mcpControlFloorsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MCPCONTROLFLOORS_COPY[mcpControlFloorsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MCPCONTROLFLOORS_COPY[mcpControlFloorsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Control you can see, targets you can hit.
            </div>
            <button
              data-mcp-control-floors-cycle="true"
              aria-label="Show next MCP full control and touch floor state"
              onClick={state.cycleMcpControlFloors}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CHAT ASSIST COLLAPSE AND MIC SHELL
            </div>
          {/* D1148: chat assist collapse and mic shell readout, cyclable states. */}
          <div
            data-chat-assist-collapse={chatAssistCollapseMode}
            role="region"
            aria-label={"Chat assist collapse and mic shell states: " + CHATASSISTCOLLAPSE_COPY[chatAssistCollapseMode][0] + ". " + CHATASSISTCOLLAPSE_COPY[chatAssistCollapseMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CHATASSISTCOLLAPSE_COPY[chatAssistCollapseMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CHATASSISTCOLLAPSE_COPY[chatAssistCollapseMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Quiet when idle, one tap back.
            </div>
            <button
              data-chat-assist-collapse-cycle="true"
              aria-label="Show next chat assist collapse and mic shell state"
              onClick={state.cycleChatAssistCollapse}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              ZEN AND HUD CLUSTER VISIBILITY
            </div>
          {/* D1151: zen and HUD cluster visibility readout, cyclable states. */}
          <div
            data-zen-hud-visibility={zenHudVisibilityMode}
            role="region"
            aria-label={"Zen and HUD cluster visibility states: " + ZENHUDVISIBILITY_COPY[zenHudVisibilityMode][0] + ". " + ZENHUDVISIBILITY_COPY[zenHudVisibilityMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ZENHUDVISIBILITY_COPY[zenHudVisibilityMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ZENHUDVISIBILITY_COPY[zenHudVisibilityMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Quiet by choice, back by chip.
            </div>
            <button
              data-zen-hud-visibility-cycle="true"
              aria-label="Show next zen and HUD cluster visibility state"
              onClick={state.cycleZenHudVisibility}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SHARE-PICKER FRIEND PRESENCE
            </div>
          {/* D1153: share-picker friend presence readout, cyclable states. */}
          <div
            data-share-friend-presence={shareFriendPresenceMode}
            role="region"
            aria-label={"Share-picker friend presence states: " + SHAREFRIENDPRESENCE_COPY[shareFriendPresenceMode][0] + ". " + SHAREFRIENDPRESENCE_COPY[shareFriendPresenceMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SHAREFRIENDPRESENCE_COPY[shareFriendPresenceMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SHAREFRIENDPRESENCE_COPY[shareFriendPresenceMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Reachable first, unknown honest.
            </div>
            <button
              data-share-friend-presence-cycle="true"
              aria-label="Show next share-picker friend presence state"
              onClick={state.cycleShareFriendPresence}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              DECLUTTER AND HUD COCKPIT
            </div>
          {/* D1155: declutter and HUD cockpit readout, cyclable states. */}
          <div
            data-declutter-hud-cockpit={declutterHudCockpitMode}
            role="region"
            aria-label={"Declutter and HUD cockpit states: " + DECLUTTERHUDCOCKPIT_COPY[declutterHudCockpitMode][0] + ". " + DECLUTTERHUDCOCKPIT_COPY[declutterHudCockpitMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DECLUTTERHUDCOCKPIT_COPY[declutterHudCockpitMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DECLUTTERHUDCOCKPIT_COPY[declutterHudCockpitMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Tucked, never vanished.
            </div>
            <button
              data-declutter-hud-cockpit-cycle="true"
              aria-label="Show next declutter and HUD cockpit state"
              onClick={state.cycleDeclutterHudCockpit}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              KEYBOARD, D-PAD AND HUD FOCUS
            </div>
          {/* D1157: keyboard, D-pad and HUD focus readout, cyclable states. */}
          <div
            data-keyboard-hud-focus={keyboardHudFocusMode}
            role="region"
            aria-label={"Keyboard, D-pad and HUD focus states: " + KEYBOARDHUDFOCUS_COPY[keyboardHudFocusMode][0] + ". " + KEYBOARDHUDFOCUS_COPY[keyboardHudFocusMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {KEYBOARDHUDFOCUS_COPY[keyboardHudFocusMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {KEYBOARDHUDFOCUS_COPY[keyboardHudFocusMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Focus visible, exit obvious.
            </div>
            <button
              data-keyboard-hud-focus-cycle="true"
              aria-label="Show next keyboard, D-pad and HUD focus state"
              onClick={state.cycleKeyboardHudFocus}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PHOTOTOOLS HEADER, GESTURES DENSITY, RESTORE CHIP
            </div>
          {/* D1159: phototools header, Gestures density and restore chip readout, cyclable states. */}
          <div
            data-look-header-restore={lookHeaderRestoreMode}
            role="region"
            aria-label={"Phototools header, Gestures density and restore chip states: " + LOOKHEADERRESTORE_COPY[lookHeaderRestoreMode][0] + ". " + LOOKHEADERRESTORE_COPY[lookHeaderRestoreMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LOOKHEADERRESTORE_COPY[lookHeaderRestoreMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LOOKHEADERRESTORE_COPY[lookHeaderRestoreMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Stack narrow, chip only when needed.
            </div>
            <button
              data-look-header-restore-cycle="true"
              aria-label="Show next phototools header, Gestures density and restore chip state"
              onClick={state.cycleLookHeaderRestore}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              GESTURES QUICK-PLAY LABELS, MINI-MAP CHIP
            </div>
          {/* D1161: Gestures quick-play labels and Mini-Map chip readout, cyclable states. */}
          <div
            data-gesture-labels-mini-map={gestureLabelsMiniMapMode}
            role="region"
            aria-label={"Gestures quick-play labels and Mini-Map chip states: " + GESTURELABELSMINIMAP_COPY[gestureLabelsMiniMapMode][0] + ". " + GESTURELABELSMINIMAP_COPY[gestureLabelsMiniMapMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GESTURELABELSMINIMAP_COPY[gestureLabelsMiniMapMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GESTURELABELSMINIMAP_COPY[gestureLabelsMiniMapMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One field falls back, the sheet stays localised.
            </div>
            <button
              data-gesture-labels-mini-map-cycle="true"
              aria-label="Show next Gestures quick-play labels and Mini-Map chip state"
              onClick={state.cycleGestureLabelsMiniMap}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              GESTURES GATE, PANEL MOUNT, DENSITY
            </div>
          {/* D1163: Gestures gate, panel mount and density readout, cyclable states. */}
          <div
            data-gesture-gate-panel={gestureGatePanelMode}
            role="region"
            aria-label={"Gestures gate, panel mount and density states: " + GESTUREGATEPANEL_COPY[gestureGatePanelMode][0] + ". " + GESTUREGATEPANEL_COPY[gestureGatePanelMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GESTUREGATEPANEL_COPY[gestureGatePanelMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GESTUREGATEPANEL_COPY[gestureGatePanelMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Off means off — in chat first.
            </div>
            <button
              data-gesture-gate-panel-cycle="true"
              aria-label="Show next Gestures gate, panel mount and density state"
              onClick={state.cycleGestureGatePanel}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              GESTURES MANAGER GATE, MINI-MAP CANVAS
            </div>
          {/* D1165: Gestures manager gate and Mini-Map canvas readout, cyclable states. */}
          <div
            data-gesture-manager-canvas={gestureManagerCanvasMode}
            role="region"
            aria-label={"Gestures manager gate and Mini-Map canvas states: " + GESTUREMANAGERCANVAS_COPY[gestureManagerCanvasMode][0] + ". " + GESTUREMANAGERCANVAS_COPY[gestureManagerCanvasMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GESTUREMANAGERCANVAS_COPY[gestureManagerCanvasMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GESTUREMANAGERCANVAS_COPY[gestureManagerCanvasMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Gate the act, not the whole room.
            </div>
            <button
              data-gesture-manager-canvas-cycle="true"
              aria-label="Show next Gestures manager gate and Mini-Map canvas state"
              onClick={state.cycleGestureManagerCanvas}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BACKFACE LIGHT, LARGE MESHES, MINI-MAP CANVAS
            </div>
          {/* D1167: backface, large-index and Mini-Map canvas readout, cyclable states. */}
          <div
            data-backface-index-canvas={backfaceIndexCanvasMode}
            role="region"
            aria-label={"Backface, large-index and Mini-Map canvas states: " + BACKFACEINDEXCANVAS_COPY[backfaceIndexCanvasMode][0] + ". " + BACKFACEINDEXCANVAS_COPY[backfaceIndexCanvasMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BACKFACEINDEXCANVAS_COPY[backfaceIndexCanvasMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BACKFACEINDEXCANVAS_COPY[backfaceIndexCanvasMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Light the side you see; count past the old ceiling.
            </div>
            <button
              data-backface-index-canvas-cycle="true"
              aria-label="Show next backface, large-index and Mini-Map canvas state"
              onClick={state.cycleBackfaceIndexCanvas}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              DECLUTTER OVERFLOW, BARE SLASH TRIGGER
            </div>
          {/* D1169: declutter overflow and bare slash trigger readout, cyclable states. */}
          <div
            data-declutter-slash={declutterSlashMode}
            role="region"
            aria-label={"Declutter overflow and bare slash trigger states: " + DECLUTTERSLASH_COPY[declutterSlashMode][0] + ". " + DECLUTTERSLASH_COPY[declutterSlashMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DECLUTTERSLASH_COPY[declutterSlashMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DECLUTTERSLASH_COPY[declutterSlashMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Show the everyday actions; tuck the rest one gesture away.
            </div>
            <button
              data-declutter-slash-cycle="true"
              aria-label="Show next declutter overflow and bare slash trigger state"
              onClick={state.cycleDeclutterSlash}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              HUD CLUSTERS, CHAT CHROME OVERFLOW
            </div>
          {/* D1171: HUD clusters and chat chrome overflow readout, cyclable states. */}
          <div
            data-hud-clusters={hudClustersMode}
            role="region"
            aria-label={"HUD cluster and chat chrome overflow states: " + HUDCLUSTERS_COPY[hudClustersMode][0] + ". " + HUDCLUSTERS_COPY[hudClustersMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HUDCLUSTERS_COPY[hudClustersMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HUDCLUSTERS_COPY[hudClustersMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Default to one row; let context, not clutter, open the rest.
            </div>
            <button
              data-hud-clusters-cycle="true"
              aria-label="Show next HUD cluster and chat chrome overflow state"
              onClick={state.cycleHudClusters}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              DECLUTTER-5, HUD POSTURE
            </div>
          {/* D1173: declutter-5 and HUD posture readout, cyclable states. */}
          <div
            data-hud-posture={hudPostureMode}
            role="region"
            aria-label={"Declutter and HUD posture states: " + HUDPOSTURE_COPY[hudPostureMode][0] + ". " + HUDPOSTURE_COPY[hudPostureMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HUDPOSTURE_COPY[hudPostureMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HUDPOSTURE_COPY[hudPostureMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Expand in place; keep Sit, Stand and the avatar in sight.
            </div>
            <button
              data-hud-posture-cycle="true"
              aria-label="Show next declutter and HUD posture state"
              onClick={state.cycleHudPosture}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              HATCH CUE, HUD COVERAGE
            </div>
          {/* D1175: hatch cue and HUD coverage readout, cyclable states. */}
          <div
            data-hatch-coverage={hatchCoverageMode}
            role="region"
            aria-label={"Hatch cue and HUD coverage states: " + HATCHCOVERAGE_COPY[hatchCoverageMode][0] + ". " + HATCHCOVERAGE_COPY[hatchCoverageMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HATCHCOVERAGE_COPY[hatchCoverageMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HATCHCOVERAGE_COPY[hatchCoverageMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Pattern and label carry it; colour is the helper, never the message.
            </div>
            <button
              data-hatch-coverage-cycle="true"
              aria-label="Show next hatch cue and HUD coverage state"
              onClick={state.cycleHatchCoverage}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              HATCH ASSERT, POSTURE CATALOG
            </div>
          {/* D1177: hatch assert and posture catalog readout, cyclable states. */}
          <div
            data-hatch-assert={hatchAssertMode}
            role="region"
            aria-label={"Hatch assert and posture catalog states: " + HATCHASSERT_COPY[hatchAssertMode][0] + ". " + HATCHASSERT_COPY[hatchAssertMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HATCHASSERT_COPY[hatchAssertMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HATCHASSERT_COPY[hatchAssertMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Pattern carries the parcel state; the cache key stays out of it.
            </div>
            <button
              data-hatch-assert-cycle="true"
              aria-label="Show next hatch assert and posture catalog state"
              onClick={state.cycleHatchAssert}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              STARTUP VOICE GUARD
            </div>
          {/* D1179: startup voice guard readout, cyclable states. */}
          <div
            data-voice-guard={voiceGuardMode}
            role="region"
            aria-label={"Startup voice guard states: " + VOICEGUARD_COPY[voiceGuardMode][0] + ". " + VOICEGUARD_COPY[voiceGuardMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {VOICEGUARD_COPY[voiceGuardMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {VOICEGUARD_COPY[voiceGuardMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Idle is not an error; only a live phase ending is a drop.
            </div>
            <button
              data-voice-guard-cycle="true"
              aria-label="Show next startup voice guard state"
              onClick={state.cycleVoiceGuard}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              TYPED KIND, LOCALIZED LABEL
            </div>
          {/* D1181: typed kind, localized label readout, cyclable states. */}
          <div
            data-typed-labels={typedLabelsMode}
            role="region"
            aria-label={"Typed kind and localized label states: " + TYPEDLABELS_COPY[typedLabelsMode][0] + ". " + TYPEDLABELS_COPY[typedLabelsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TYPEDLABELS_COPY[typedLabelsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TYPEDLABELS_COPY[typedLabelsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Compare the kind; show the localized label.
            </div>
            <button
              data-typed-labels-cycle="true"
              aria-label="Show next typed kind and localized label state"
              onClick={state.cycleTypedLabels}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PAD LABELS, EDITOR HISTORY
            </div>
          {/* D1183: pad labels, editor history readout, cyclable states. */}
          <div
            data-pad-labels={padLabelsMode}
            role="region"
            aria-label={"Pad labels and editor history states: " + PADLABELS_COPY[padLabelsMode][0] + ". " + PADLABELS_COPY[padLabelsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PADLABELS_COPY[padLabelsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PADLABELS_COPY[padLabelsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Name the button in the reader's language; keep its hint beside it.
            </div>
            <button
              data-pad-labels-cycle="true"
              aria-label="Show next pad labels and editor history state"
              onClick={state.cyclePadLabels}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              HOTSPOT WORDS, SKY CHIPS
            </div>
          {/* D1185: hotspot words, sky chips readout, cyclable states. */}
          <div
            data-hotspot-words={hotspotWordsMode}
            role="region"
            aria-label={"Hotspot words and sky chips states: " + HOTSPOTWORDS_COPY[hotspotWordsMode][0] + ". " + HOTSPOTWORDS_COPY[hotspotWordsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {HOTSPOTWORDS_COPY[hotspotWordsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {HOTSPOTWORDS_COPY[hotspotWordsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Speak the deflection in the reader's language; centered means truly centered.
            </div>
            <button
              data-hotspot-words-cycle="true"
              aria-label="Show next hotspot words and sky chips state"
              onClick={state.cycleHotspotWords}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SOFTWARE RENDERER
            </div>
          {/* D1187: software renderer readout, cyclable states. */}
          <div
            data-software-renderer={softwareRendererMode}
            role="region"
            aria-label={"Software renderer states: " + SOFTWARERENDERER_COPY[softwareRendererMode][0] + ". " + SOFTWARERENDERER_COPY[softwareRendererMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SOFTWARERENDERER_COPY[softwareRendererMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SOFTWARERENDERER_COPY[softwareRendererMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Shed the expensive passes, keep the world and the user's choices intact.
            </div>
            <button
              data-software-renderer-cycle="true"
              aria-label="Show next software renderer state"
              onClick={state.cycleSoftwareRenderer}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PLURAL CENSUS + LINK LABELS
            </div>
          {/* D1083: plural census readout, cyclable states. */}
          <div
            data-plural-census={pluralCensusMode}
            role="region"
            aria-label={"Plural census and link label states: " + PLURALCENSUS_COPY[pluralCensusMode][0] + ". " + PLURALCENSUS_COPY[pluralCensusMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PLURALCENSUS_COPY[pluralCensusMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PLURALCENSUS_COPY[pluralCensusMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Count first, convert by rule, and name what is only staged.
            </div>
            <button
              data-plural-census-cycle="true"
              aria-label="Show next plural census and link label state"
              onClick={state.cyclePluralCensus}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PRIVACY SHIELD SPOKEN NOTICES
            </div>
          {/* D1085: privacy shield readout, cyclable states. */}
          <div
            data-privacy-shield={privacyShieldMode}
            role="region"
            aria-label={"Privacy shield spoken notice states: " + PRIVACYSHIELD_COPY[privacyShieldMode][0] + ". " + PRIVACYSHIELD_COPY[privacyShieldMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PRIVACYSHIELD_COPY[privacyShieldMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PRIVACYSHIELD_COPY[privacyShieldMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Say that something arrived; never say who sent it or what it says.
            </div>
            <button
              data-privacy-shield-cycle="true"
              aria-label="Show next privacy shield spoken notice state"
              onClick={state.cyclePrivacyShield}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              MIC, WARDROBE PICKER + BRAND LABELS
            </div>
          {/* D1087: mic, picker + brand labels readout, cyclable states. */}
          <div
            data-mic-picker-labels={micPickerLabelsMode}
            role="region"
            aria-label={"Mic, wardrobe picker and brand label states: " + MICPICKERLABELS_COPY[micPickerLabelsMode][0] + ". " + MICPICKERLABELS_COPY[micPickerLabelsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MICPICKERLABELS_COPY[micPickerLabelsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MICPICKERLABELS_COPY[micPickerLabelsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Progress posts, never blocks; the newest filter wins; the brand names itself or stays silent.
            </div>
            <button
              data-mic-picker-labels-cycle="true"
              aria-label="Show next mic, wardrobe picker and brand label state"
              onClick={state.cycleMicPickerLabels}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              TIMEOUT PLURALS + TRAVELLER FALLBACK
            </div>
          {/* D1089: timeout plurals, Traveller fallback + Linux mic readout, cyclable states. */}
          <div
            data-timeout-traveller={timeoutTravellerMode}
            role="region"
            aria-label={"Timeout plural, Traveller fallback and mic states: " + TIMEOUTTRAVELLER_COPY[timeoutTravellerMode][0] + ". " + TIMEOUTTRAVELLER_COPY[timeoutTravellerMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TIMEOUTTRAVELLER_COPY[timeoutTravellerMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TIMEOUTTRAVELLER_COPY[timeoutTravellerMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Plural form and printed count move together; a missing label falls back; landed is not staged.
            </div>
            <button
              data-timeout-traveller-cycle="true"
              aria-label="Show next timeout plural, Traveller fallback and mic state"
              onClick={state.cycleTimeoutTraveller}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SDK NAMES + PICKER GENERATION GUARD
            </div>
          {/* D1091: SDK platform names, Traveller landed + BoM guard readout, cyclable states. */}
          <div
            data-sdk-guard={sdkGuardMode}
            role="region"
            aria-label={"SDK platform name, Traveller and picker generation states: " + SDKGUARD_COPY[sdkGuardMode][0] + ". " + SDKGUARD_COPY[sdkGuardMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SDKGUARD_COPY[sdkGuardMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SDKGUARD_COPY[sdkGuardMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One mapping table for tool names; the newest generation wins; landed is not staged.
            </div>
            <button
              data-sdk-guard-cycle="true"
              aria-label="Show next SDK platform name, Traveller and picker generation state"
              onClick={state.cycleSdkGuard}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PLANET VIEWPORT + AO SLOTS
            </div>
          {/* D1093: planet viewport labels, AO per-slot + Filament backoff readout, cyclable states. */}
          <div
            data-planet-ao={planetAoMode}
            role="region"
            aria-label={"Planet viewport, AO slot and Filament backoff states: " + PLANETAO_COPY[planetAoMode][0] + ". " + PLANETAO_COPY[planetAoMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PLANETAO_COPY[planetAoMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PLANETAO_COPY[planetAoMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Spoken description follows the view; each AO slot cycles on its own; a crashing frame backs off instead of looping.
            </div>
            <button
              data-planet-ao-cycle="true"
              aria-label="Show next planet viewport, AO slot and Filament backoff state"
              onClick={state.cyclePlanetAo}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              EXPANDABLE STATE LABELS
            </div>
          {/* D1095: expandable-state labels readout, cyclable states. */}
          <div
            data-expand-state={expandStateMode}
            role="region"
            aria-label={"Expandable state label states: " + EXPANDSTATE_COPY[expandStateMode][0] + ". " + EXPANDSTATE_COPY[expandStateMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {EXPANDSTATE_COPY[expandStateMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {EXPANDSTATE_COPY[expandStateMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Open or shut is spoken in your language; the chevron only points; no English default covers a gap.
            </div>
            <button
              data-expand-state-cycle="true"
              aria-label="Show next expandable state label state"
              onClick={state.cycleExpandState}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CACHE LABELS + PICKER FAIRNESS
            </div>
          {/* D1097: cache + picker readout, cyclable states. */}
          <div
            data-cache-picker={cachePickerMode}
            role="region"
            aria-label={"Cache and picker states: " + CACHEPICKER_COPY[cachePickerMode][0] + ". " + CACHEPICKER_COPY[cachePickerMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CACHEPICKER_COPY[cachePickerMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CACHEPICKER_COPY[cachePickerMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Cache labels carry counts, not private names; the picker yields; handlers register before start.
            </div>
            <button
              data-cache-picker-cycle="true"
              aria-label="Show next cache and picker state"
              onClick={state.cycleCachePicker}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              AO SLOTS + SIT-MODE CODEC
            </div>
          {/* D1099: AO slots + codec readout, cyclable states. */}
          <div
            data-ao-codec={aoCodecMode}
            role="region"
            aria-label={"AO slots and codec states: " + AOCODEC_COPY[aoCodecMode][0] + ". " + AOCODEC_COPY[aoCodecMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {AOCODEC_COPY[aoCodecMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {AOCODEC_COPY[aoCodecMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One slot edited, neighbours untouched; sit mode explicit; the codec round-trips.
            </div>
            <button
              data-ao-codec-cycle="true"
              aria-label="Show next AO slots and codec state"
              onClick={state.cycleAoCodec}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CACHE PLURALS + CANONICAL SIT FORM
            </div>
          {/* D1101: cache plurals + canonical sit form readout, cyclable states. */}
          <div
            data-cache-plural={cachePluralMode}
            role="region"
            aria-label={"Cache plurals and sit form states: " + CACHEPLURAL_COPY[cachePluralMode][0] + ". " + CACHEPLURAL_COPY[cachePluralMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CACHEPLURAL_COPY[cachePluralMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CACHEPLURAL_COPY[cachePluralMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Plurals by CLDR category; zero suppressed; only SMART spelled out.
            </div>
            <button
              data-cache-plural-cycle="true"
              aria-label="Show next cache plurals and sit form state"
              onClick={state.cycleCachePlural}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              AO CONTROLLER
            </div>
          {/* D1103: AO controller readout, cyclable states. */}
          <div
            data-ao-controller={aoControllerMode}
            role="region"
            aria-label={"AO controller states: " + AOCONTROLLER_COPY[aoControllerMode][0] + ". " + AOCONTROLLER_COPY[aoControllerMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {AOCONTROLLER_COPY[aoControllerMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {AOCONTROLLER_COPY[aoControllerMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Per-slot cycling; named transport; HUD yields; defaults named.
            </div>
            <button
              data-ao-controller-cycle="true"
              aria-label="Show next AO controller state"
              onClick={state.cycleAoController}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              AO DRAWER
            </div>
          {/* D1105: AO drawer readout, cyclable states. */}
          <div
            data-ao-drawer={aoDrawerMode}
            role="region"
            aria-label={"AO drawer states: " + AODRAWER_COPY[aoDrawerMode][0] + ". " + AODRAWER_COPY[aoDrawerMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {AODRAWER_COPY[aoDrawerMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {AODRAWER_COPY[aoDrawerMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One drawer; canStep gates stepping; limits stay distinct.
            </div>
            <button
              data-ao-drawer-cycle="true"
              aria-label="Show next AO drawer state"
              onClick={state.cycleAoDrawer}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              AO PARITY + RENAME/MOVE
            </div>
          {/* D1107: AO parity + rename/move readout, cyclable states. */}
          <div
            data-ao-parity={aoParityMode}
            role="region"
            aria-label={"AO parity states: " + AOPARITY_COPY[aoParityMode][0] + ". " + AOPARITY_COPY[aoParityMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {AOPARITY_COPY[aoParityMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {AOPARITY_COPY[aoParityMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Twenty-four slots; rename keeps identity; one codec order.
            </div>
            <button
              data-ao-parity-cycle="true"
              aria-label="Show next AO parity state"
              onClick={state.cycleAoParity}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              AUTO-PILOT + TRANSCRIPT WORDS
            </div>
          {/* D1109: locale batch readout, cyclable states. */}
          <div
            data-locale-batch={localeBatchMode}
            role="region"
            aria-label={"Locale batch states: " + LOCALEBATCH_COPY[localeBatchMode][0] + ". " + LOCALEBATCH_COPY[localeBatchMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LOCALEBATCH_COPY[localeBatchMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LOCALEBATCH_COPY[localeBatchMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              39 keys × 11 locales; whole sentences, room to grow.
            </div>
            <button
              data-locale-batch-cycle="true"
              aria-label="Show next locale batch state"
              onClick={state.cycleLocaleBatch}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              EXPORT ERRORS + SENDER HEADERS
            </div>
          {/* D1111: export + header words readout, cyclable states. */}
          <div
            data-export-words={exportWordsMode}
            role="region"
            aria-label={"Export and header word states: " + EXPORTWORDS_COPY[exportWordsMode][0] + ". " + EXPORTWORDS_COPY[exportWordsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {EXPORTWORDS_COPY[exportWordsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {EXPORTWORDS_COPY[exportWordsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              3 + 4 + 8 keys × 11 locales; placeholders escaped, errors actionable.
            </div>
            <button
              data-export-words-cycle="true"
              aria-label="Show next export and header word state"
              onClick={state.cycleExportWords}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              UPLOAD DECODE + COPY REASONS
            </div>
          {/* D1113: upload decode + copy reasons readout, cyclable states. */}
          <div
            data-upload-words={uploadWordsMode}
            role="region"
            aria-label={"Upload and copy word states: " + UPLOADWORDS_COPY[uploadWordsMode][0] + ". " + UPLOADWORDS_COPY[uploadWordsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {UPLOADWORDS_COPY[uploadWordsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {UPLOADWORDS_COPY[uploadWordsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              3 + 4 keys × 11 locales; typed reasons, whole sentences.
            </div>
            <button
              data-upload-words-cycle="true"
              aria-label="Show next upload and copy word state"
              onClick={state.cycleUploadWords}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              COUNTED ANNOUNCEMENT PLURALS
            </div>
          {/* D1115: counted announcement plurals readout, cyclable states. */}
          <div
            data-announce-plurals={announcePluralsMode}
            role="region"
            aria-label={"Counted announcement states: " + ANNOUNCEPLURALS_COPY[announcePluralsMode][0] + ". " + ANNOUNCEPLURALS_COPY[announcePluralsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ANNOUNCEPLURALS_COPY[announcePluralsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ANNOUNCEPLURALS_COPY[announcePluralsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              5 plurals × 11 locales; the count picks the form.
            </div>
            <button
              data-announce-plurals-cycle="true"
              aria-label="Show next counted announcement state"
              onClick={state.cycleAnnouncePlurals}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              AO SLOT ORDER
            </div>
          {/* D1117: AO slot precedence readout, cyclable states. */}
          <div
            data-ao-slot-order={aoSlotOrderMode}
            role="region"
            aria-label={"AO slot order states: " + AOSLOTORDER_COPY[aoSlotOrderMode][0] + ". " + AOSLOTORDER_COPY[aoSlotOrderMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {AOSLOTORDER_COPY[aoSlotOrderMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {AOSLOTORDER_COPY[aoSlotOrderMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Specific posture first; blank names keep the current slot.
            </div>
            <button
              data-ao-slot-order-cycle="true"
              aria-label="Show next AO slot order state"
              onClick={state.cycleAoSlotOrder}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              MINIMAP MARKER HALOS
            </div>
          {/* D1119: minimap dual-stroke halo readout, cyclable states. */}
          <div
            data-minimap-halos={minimapHalosMode}
            role="region"
            aria-label={"Minimap halo states: " + MINIMAPHALOS_COPY[minimapHalosMode][0] + ". " + MINIMAPHALOS_COPY[minimapHalosMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MINIMAPHALOS_COPY[minimapHalosMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MINIMAPHALOS_COPY[minimapHalosMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Dark outside, light inside; shape carries identity.
            </div>
            <button
              data-minimap-halos-cycle="true"
              aria-label="Show next minimap halo state"
              onClick={state.cycleMinimapHalos}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              GESTURE HOTKEYS
            </div>
          {/* D1121: gesture hotkey readout, cyclable states. */}
          <div
            data-gesture-hotkeys={gestureHotkeysMode}
            role="region"
            aria-label={"Gesture hotkey states: " + GESTUREHOTKEYS_COPY[gestureHotkeysMode][0] + ". " + GESTUREHOTKEYS_COPY[gestureHotkeysMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GESTUREHOTKEYS_COPY[gestureHotkeysMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GESTUREHOTKEYS_COPY[gestureHotkeysMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              System chords pass through; typing never triggers.
            </div>
            <button
              data-gesture-hotkeys-cycle="true"
              aria-label="Show next gesture hotkey state"
              onClick={state.cycleGestureHotkeys}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              MCP RELAY WORDS
            </div>
          {/* D1123: MCP relay words readout, cyclable states. */}
          <div
            data-mcp-relay-words={mcpRelayWordsMode}
            role="region"
            aria-label={"MCP relay word states: " + MCPRELAYWORDS_COPY[mcpRelayWordsMode][0] + ". " + MCPRELAYWORDS_COPY[mcpRelayWordsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MCPRELAYWORDS_COPY[mcpRelayWordsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MCPRELAYWORDS_COPY[mcpRelayWordsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Typed status in; local wording out.
            </div>
            <button
              data-mcp-relay-words-cycle="true"
              aria-label="Show next MCP relay word state"
              onClick={state.cycleMcpRelayWords}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              MCP URL CHECK
            </div>
          {/* D1126: MCP URL check readout, cyclable states. */}
          <div
            data-mcp-url-check={mcpUrlCheckMode}
            role="region"
            aria-label={"MCP URL check states: " + MCPURLCHECK_COPY[mcpUrlCheckMode][0] + ". " + MCPURLCHECK_COPY[mcpUrlCheckMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MCPURLCHECK_COPY[mcpUrlCheckMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MCPURLCHECK_COPY[mcpUrlCheckMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Typed kind in; one fixable message out.
            </div>
            <button
              data-mcp-url-check-cycle="true"
              aria-label="Show next MCP URL check state"
              onClick={state.cycleMcpUrlCheck}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              UPLOAD DEFAULTS
            </div>
          {/* D1128: upload defaults readout, cyclable states. */}
          <div
            data-upload-defaults={uploadDefaultsMode}
            role="region"
            aria-label={"Upload defaults states: " + UPLOADDEFAULTS_COPY[uploadDefaultsMode][0] + ". " + UPLOADDEFAULTS_COPY[uploadDefaultsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {UPLOADDEFAULTS_COPY[uploadDefaultsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {UPLOADDEFAULTS_COPY[uploadDefaultsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Four keys, eleven locales; your edits stay yours.
            </div>
            <button
              data-upload-defaults-cycle="true"
              aria-label="Show next upload defaults state"
              onClick={state.cycleUploadDefaults}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BARS AND RELAY HOST
            </div>
          {/* D1130: bar gating and relay host readout, cyclable states. */}
          <div
            data-bar-gate-relay={barGateRelayMode}
            role="region"
            aria-label={"Bar gating and relay states: " + BARGATERELAY_COPY[barGateRelayMode][0] + ". " + BARGATERELAY_COPY[barGateRelayMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BARGATERELAY_COPY[barGateRelayMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BARGATERELAY_COPY[barGateRelayMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Actual state shows the bar; a swapped host never does.
            </div>
            <button
              data-bar-gate-relay-cycle="true"
              aria-label="Show next bar gating and relay state"
              onClick={state.cycleBarGateRelay}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SCRIPT CAUTION AND EEP
            </div>
          {/* D1132: script caution and EEP readout, cyclable states. */}
          <div
            data-script-caution-eep={scriptCautionEepMode}
            role="region"
            aria-label={"Script caution and EEP states: " + SCRIPTCAUTIONEEP_COPY[scriptCautionEepMode][0] + ". " + SCRIPTCAUTIONEEP_COPY[scriptCautionEepMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SCRIPTCAUTIONEEP_COPY[scriptCautionEepMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SCRIPTCAUTIONEEP_COPY[scriptCautionEepMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Caution earns its friction; a name you can read, a distance you can trust.
            </div>
            <button
              data-script-caution-eep-cycle="true"
              aria-label="Show next script caution and EEP state"
              onClick={state.cycleScriptCautionEep}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CAMERA DECODE AND PRIM SHAPE
            </div>
          {/* D1134: camera decode and prim shape readout, cyclable states. */}
          <div
            data-camera-decode-prim={cameraDecodePrimMode}
            role="region"
            aria-label={"Camera decode and prim shape states: " + CAMERADECODEPRIM_COPY[cameraDecodePrimMode][0] + ". " + CAMERADECODEPRIM_COPY[cameraDecodePrimMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CAMERADECODEPRIM_COPY[cameraDecodePrimMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CAMERADECODEPRIM_COPY[cameraDecodePrimMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A bad image, named plainly; a shape gap shown, not smoothed.
            </div>
            <button
              data-camera-decode-prim-cycle="true"
              aria-label="Show next camera decode and prim shape state"
              onClick={state.cycleCameraDecodePrim}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              UNNAMED LANDMARK FALLBACK
            </div>
          {/* D1027: region-restart unnamed-landmark fallback readout, cyclable states. */}
          <div
            data-landmark-fallback={landmarkFallbackMode}
            role="region"
            aria-label={"Region-restart unnamed-landmark fallback states: " + LANDMARKFALLBACK_COPY[landmarkFallbackMode][0] + ". " + LANDMARKFALLBACK_COPY[landmarkFallbackMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LANDMARKFALLBACK_COPY[landmarkFallbackMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LANDMARKFALLBACK_COPY[landmarkFallbackMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              An unnamed destination still reads as a place you can choose.
            </div>
            <button
              data-landmark-fallback-cycle="true"
              aria-label="Show next region-restart unnamed-landmark fallback state"
              onClick={state.cycleLandmarkFallback}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SHAPE CATEGORY LABELS
            </div>
          {/* D1029: shape-editor category label readout, cyclable states. */}
          <div
            data-shape-category-labels={shapeCategoryLabelsMode}
            role="region"
            aria-label={"Shape-editor category label states: " + SHAPECATEGORYLABELS_COPY[shapeCategoryLabelsMode][0] + ". " + SHAPECATEGORYLABELS_COPY[shapeCategoryLabelsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SHAPECATEGORYLABELS_COPY[shapeCategoryLabelsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SHAPECATEGORYLABELS_COPY[shapeCategoryLabelsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The label changes with language; the category underneath does not.
            </div>
            <button
              data-shape-category-labels-cycle="true"
              aria-label="Show next shape-editor category label state"
              onClick={state.cycleShapeCategoryLabels}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              MOVEMENT LABELS
            </div>
          {/* D1031: movement-cluster label readout, cyclable states. */}
          <div
            data-movement-labels={movementLabelsMode}
            role="region"
            aria-label={"Movement-cluster label states: " + MOVEMENTLABELS_COPY[movementLabelsMode][0] + ". " + MOVEMENTLABELS_COPY[movementLabelsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {MOVEMENTLABELS_COPY[movementLabelsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {MOVEMENTLABELS_COPY[movementLabelsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One string source for pad and stick; direction stays physical.
            </div>
            <button
              data-movement-labels-cycle="true"
              aria-label="Show next movement-cluster label state"
              onClick={state.cycleMovementLabels}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PRIM FLAG LABELS
            </div>
          {/* D1033: prim-flag label readout, cyclable states. */}
          <div
            data-prim-flag-labels={primFlagLabelsMode}
            role="region"
            aria-label={"Prim-flag label states: " + PRIMFLAGLABELS_COPY[primFlagLabelsMode][0] + ". " + PRIMFLAGLABELS_COPY[primFlagLabelsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PRIMFLAGLABELS_COPY[primFlagLabelsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PRIMFLAGLABELS_COPY[primFlagLabelsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              One flag family, stable ids; translation changes the label, never the prim.
            </div>
            <button
              data-prim-flag-labels-cycle="true"
              aria-label="Show next prim-flag label state"
              onClick={state.cyclePrimFlagLabels}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BUG-REPORT NOTICES + ENVIRONMENT GATE
            </div>
          {/* D1035: bug-report notice + environment gate readout, cyclable states. */}
          <div
            data-bug-report-eep={bugReportEepMode}
            role="region"
            aria-label={"Bug-report notice and environment gate states: " + BUGREPORTEEP_COPY[bugReportEepMode][0] + ". " + BUGREPORTEEP_COPY[bugReportEepMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BUGREPORTEEP_COPY[bugReportEepMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BUGREPORTEEP_COPY[bugReportEepMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Status words localise, transport rules do not bend; a refusal says why.
            </div>
            <button
              data-bug-report-eep-cycle="true"
              aria-label="Show next bug-report and environment gate state"
              onClick={state.cycleBugReportEep}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CANONICAL BADGE + CLIPBOARD LABELS
            </div>
          {/* D1037: canonical badge + clipboard label readout, cyclable states. */}
          <div
            data-canonical-badge={canonicalBadgeMode}
            role="region"
            aria-label={"Canonical badge and clipboard label states: " + CANONICALBADGE_COPY[canonicalBadgeMode][0] + ". " + CANONICALBADGE_COPY[canonicalBadgeMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CANONICALBADGE_COPY[canonicalBadgeMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CANONICALBADGE_COPY[canonicalBadgeMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Labels name the copy; they never touch the copied thing.
            </div>
            <button
              data-canonical-badge-cycle="true"
              aria-label="Show next canonical badge and clipboard label state"
              onClick={state.cycleCanonicalBadge}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              OUTFIT COPY ROLLBACK
            </div>
          {/* D1039: outfit copy rollback readout, cyclable states. */}
          <div
            data-outfit-copy={outfitCopyMode}
            role="region"
            aria-label={"Outfit copy rollback states: " + OUTFITCOPY_COPY[outfitCopyMode][0] + ". " + OUTFITCOPY_COPY[outfitCopyMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {OUTFITCOPY_COPY[outfitCopyMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {OUTFITCOPY_COPY[outfitCopyMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Rollback removes the copy that never was; it never touches the outfit you had.
            </div>
            <button
              data-outfit-copy-cycle="true"
              aria-label="Show next outfit copy rollback state"
              onClick={state.cycleOutfitCopy}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PARCEL STREAM TRUST + AVATAR REVEAL
            </div>
          {/* D1041: parcel stream trust + avatar reveal readout, cyclable states. */}
          <div
            data-parcel-stream={parcelStreamMode}
            role="region"
            aria-label={"Parcel stream trust and avatar reveal states: " + PARCELSTREAM_COPY[parcelStreamMode][0] + ". " + PARCELSTREAM_COPY[parcelStreamMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PARCELSTREAM_COPY[parcelStreamMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PARCELSTREAM_COPY[parcelStreamMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The parcel chose the station; the grid sent your credentials. The two never share a trust rule.
            </div>
            <button
              data-parcel-stream-cycle="true"
              aria-label="Show next parcel stream trust state"
              onClick={state.cycleParcelStream}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              COMPOSER ASSIST
            </div>
          {/* D1043: composer assist readout, cyclable states. */}
          <div
            data-composer-assist={composerAssistMode}
            role="region"
            aria-label={"Composer assist states: " + COMPOSERASSIST_COPY[composerAssistMode][0] + ". " + COMPOSERASSIST_COPY[composerAssistMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {COMPOSERASSIST_COPY[composerAssistMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {COMPOSERASSIST_COPY[composerAssistMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Recall is memory with an address: this thread, this draft, nobody else's words.
            </div>
            <button
              data-composer-assist-cycle="true"
              aria-label="Show next composer assist state"
              onClick={state.cycleComposerAssist}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BIDI ISOLATES + RECORDER WORDS
            </div>
          {/* D1045: BiDi isolates + recorder words readout, cyclable states. */}
          <div
            data-bidi-recorder={bidiRecorderMode}
            role="region"
            aria-label={"BiDi isolate and recorder states: " + BIDIRECORDER_COPY[bidiRecorderMode][0] + ". " + BIDIRECORDER_COPY[bidiRecorderMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BIDIRECORDER_COPY[bidiRecorderMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BIDIRECORDER_COPY[bidiRecorderMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Direction is presentation, never identity: the name stays itself, whichever way the line runs.
            </div>
            <button
              data-bidi-recorder-cycle="true"
              aria-label="Show next BiDi and recorder state"
              onClick={state.cycleBidiRecorder}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              RLVA + LOVENSE GUARD LABELS
            </div>
          {/* D1047: guard labels readout, cyclable states. */}
          <div
            data-guard-labels={guardLabelsMode}
            role="region"
            aria-label={"Guard label states: " + GUARDLABELS_COPY[guardLabelsMode][0] + ". " + GUARDLABELS_COPY[guardLabelsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GUARDLABELS_COPY[guardLabelsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GUARDLABELS_COPY[guardLabelsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Control you cannot read is control you did not consent to: the words and the exit travel together.
            </div>
            <button
              data-guard-labels-cycle="true"
              aria-label="Show next guard label state"
              onClick={state.cycleGuardLabels}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              ESTATE TOOLS LABELS
            </div>
          {/* D1049: estate tools readout, cyclable states. */}
          <div
            data-estate-tools={estateToolsMode}
            role="region"
            aria-label={"Estate tool states: " + ESTATETOOLS_COPY[estateToolsMode][0] + ". " + ESTATETOOLS_COPY[estateToolsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {ESTATETOOLS_COPY[estateToolsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {ESTATETOOLS_COPY[estateToolsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Land tools are permission tools: the words, the kind, and the fallback each stay readable on their own.
            </div>
            <button
              data-estate-tools-cycle="true"
              aria-label="Show next estate tool state"
              onClick={state.cycleEstateTools}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SLASH COMMANDS + VOICE BADGE
            </div>
          {/* D1051: slash + voice readout, cyclable states. */}
          <div
            data-slash-voice={slashVoiceMode}
            role="region"
            aria-label={"Slash and voice states: " + SLASHVOICE_COPY[slashVoiceMode][0] + ". " + SLASHVOICE_COPY[slashVoiceMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SLASHVOICE_COPY[slashVoiceMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SLASHVOICE_COPY[slashVoiceMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A command's answer and a voice badge are both status: each reads once, in one language, from one state.
            </div>
            <button
              data-slash-voice-cycle="true"
              aria-label="Show next slash and voice state"
              onClick={state.cycleSlashVoice}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              SHARED MEDIA + OBJECT DETAIL
            </div>
          {/* D1053: shared media + object readout, cyclable states. */}
          <div
            data-shared-object={sharedObjectMode}
            role="region"
            aria-label={"Shared media and object states: " + SHAREDOBJECT_COPY[sharedObjectMode][0] + ". " + SHAREDOBJECT_COPY[sharedObjectMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {SHAREDOBJECT_COPY[sharedObjectMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {SHAREDOBJECT_COPY[sharedObjectMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A media badge and an object trait are both identity: name them once, in the reader's language, from the value itself.
            </div>
            <button
              data-shared-object-cycle="true"
              aria-label="Show next shared media and object state"
              onClick={state.cycleSharedObject}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              GEOMETRY KIND + PERMISSION MASK
            </div>
          {/* D1055: geometry/perm readout, cyclable states. */}
          <div
            data-geometry-perm={geometryPermMode}
            role="region"
            aria-label={"Geometry and permission states: " + GEOMETRYPERM_COPY[geometryPermMode][0] + ". " + GEOMETRYPERM_COPY[geometryPermMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GEOMETRYPERM_COPY[geometryPermMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GEOMETRYPERM_COPY[geometryPermMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A shape and a permission are both identity: name them once, in the reader's language, from the value itself.
            </div>
            <button
              data-geometry-perm-cycle="true"
              aria-label="Show next geometry and permission state"
              onClick={state.cycleGeometryPerm}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              EXPERIENCES TRUST + LABELS
            </div>
          {/* D1057: experiences trust readout, cyclable states. */}
          <div
            data-experiences-trust={experiencesTrustMode}
            role="region"
            aria-label={"Experiences trust states: " + EXPERIENCESTRUST_COPY[experiencesTrustMode][0] + ". " + EXPERIENCESTRUST_COPY[experiencesTrustMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {EXPERIENCESTRUST_COPY[experiencesTrustMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {EXPERIENCESTRUST_COPY[experiencesTrustMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Trust is a permission the resident can see: name the state, the reason, and the way back.
            </div>
            <button
              data-experiences-trust-cycle="true"
              aria-label="Show next experiences trust state"
              onClick={state.cycleExperiencesTrust}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              GRID SPLASH + EXPERIENCE TABS
            </div>
          {/* D1059: grid-splash + experiences tabs readout, cyclable states. */}
          <div
            data-grid-splash-tabs={gridSplashTabsMode}
            role="region"
            aria-label={"Grid splash and experiences tabs states: " + GRIDSPLASHTABS_COPY[gridSplashTabsMode][0] + ". " + GRIDSPLASHTABS_COPY[gridSplashTabsMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {GRIDSPLASHTABS_COPY[gridSplashTabsMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {GRIDSPLASHTABS_COPY[gridSplashTabsMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The first screen and the tab row are where trust starts: same words, reader's language, every shell.
            </div>
            <button
              data-grid-splash-tabs-cycle="true"
              aria-label="Show next grid splash and experiences tabs state"
              onClick={state.cycleGridSplashTabs}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              EXPERIENCES SETTLING + PARCEL STREAM
            </div>
          {/* D1061: experiences caps-settling + parcel stream readout, cyclable states. */}
          <div
            data-experiences-settle={experiencesSettleMode}
            role="region"
            aria-label={"Experiences settling states: " + EXPERIENCESSETTLE_COPY[experiencesSettleMode][0] + ". " + EXPERIENCESSETTLE_COPY[experiencesSettleMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {EXPERIENCESSETTLE_COPY[experiencesSettleMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {EXPERIENCESSETTLE_COPY[experiencesSettleMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Settling is a state with a name, not a spinner with a guess: wait for the whole set, then decide.
            </div>
            <button
              data-experiences-settle-cycle="true"
              aria-label="Show next experiences settling state"
              onClick={state.cycleExperiencesSettle}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              DENSITY TOKENS + ERROR FALLBACK
            </div>
          {/* D1063: density-token ratchet + error-fallback readout, cyclable states. */}
          <div
            data-density-fallback={densityFallbackMode}
            role="region"
            aria-label={"Density and error fallback states: " + DENSITYFALLBACK_COPY[densityFallbackMode][0] + ". " + DENSITYFALLBACK_COPY[densityFallbackMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {DENSITYFALLBACK_COPY[densityFallbackMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {DENSITYFALLBACK_COPY[densityFallbackMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A token is a promise other surfaces can keep: name it once, choose it per call, and let the guardrail hold the line.
            </div>
            <button
              data-density-fallback-cycle="true"
              aria-label="Show next density and error fallback state"
              onClick={state.cycleDensityFallback}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              BUY LAND VALIDATION
            </div>
          {/* D1065: buy-land validation readout, cyclable states. */}
          <div
            data-buy-land-validation={buyLandValidationMode}
            role="region"
            aria-label={"Buy land validation states: " + BUYLANDVALIDATION_COPY[buyLandValidationMode][0] + ". " + BUYLANDVALIDATION_COPY[buyLandValidationMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {BUYLANDVALIDATION_COPY[buyLandValidationMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {BUYLANDVALIDATION_COPY[buyLandValidationMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Land is the expensive click: the reason it cannot be bought deserves the same care as the price.
            </div>
            <button
              data-buy-land-validation-cycle="true"
              aria-label="Show next buy land validation state"
              onClick={state.cycleBuyLandValidation}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              AO RECONNECT + CLIPBOARD ROOT
            </div>
          {/* D1067: AO reconnect readout, cyclable states. */}
          <div
            data-ao-reconnect={aoReconnectMode}
            role="region"
            aria-label={"AO reconnect states: " + AORECONNECT_COPY[aoReconnectMode][0] + ". " + AORECONNECT_COPY[aoReconnectMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {AORECONNECT_COPY[aoReconnectMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {AORECONNECT_COPY[aoReconnectMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A reconnect is a race you can lose twice: once to the network, once to your own cleanup.
            </div>
            <button
              data-ao-reconnect-cycle="true"
              aria-label="Show next AO reconnect state"
              onClick={state.cycleAoReconnect}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BUG-REPORT UPLOAD SUMMARIES
            </div>
          {/* D1069: upload summary readout, cyclable states. */}
          <div
            data-upload-summary={uploadSummaryMode}
            role="region"
            aria-label={"Upload summary states: " + UPLOADSUMMARY_COPY[uploadSummaryMode][0] + ". " + UPLOADSUMMARY_COPY[uploadSummaryMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {UPLOADSUMMARY_COPY[uploadSummaryMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {UPLOADSUMMARY_COPY[uploadSummaryMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A bug report about a failure should not fail in a second language.
            </div>
            <button
              data-upload-summary-cycle="true"
              aria-label="Show next upload summary state"
              onClick={state.cycleUploadSummary}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BUG-REPORT NOTICES + VOICE RADAR
            </div>
          {/* D1071: notice + radar readout, cyclable states. */}
          <div
            data-notice-radar={noticeRadarMode}
            role="region"
            aria-label={"Notice and radar states: " + NOTICERADAR_COPY[noticeRadarMode][0] + ". " + NOTICERADAR_COPY[noticeRadarMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {NOTICERADAR_COPY[noticeRadarMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {NOTICERADAR_COPY[noticeRadarMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A notice about a bug should read like it was written for its reader.
            </div>
            <button
              data-notice-radar-cycle="true"
              aria-label="Show next notice and radar state"
              onClick={state.cycleNoticeRadar}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BUG-REPORT TITLES + CAMERA MODE
            </div>
          {/* D1073: title + camera readout, cyclable states. */}
          <div
            data-title-camera={titleCameraMode}
            role="region"
            aria-label={"Title and camera states: " + TITLECAMERA_COPY[titleCameraMode][0] + ". " + TITLECAMERA_COPY[titleCameraMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {TITLECAMERA_COPY[titleCameraMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {TITLECAMERA_COPY[titleCameraMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              The heading is the promise; the dialog has to keep it in every language.
            </div>
            <button
              data-title-camera-cycle="true"
              aria-label="Show next title and camera state"
              onClick={state.cycleTitleCamera}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CACHE-OPERATION STATUS + PLURALS
            </div>
          {/* D1075: cache status readout, cyclable states. */}
          <div
            data-cache-status={cacheStatusMode}
            role="region"
            aria-label={"Cache status states: " + CACHESTATUS_COPY[cacheStatusMode][0] + ". " + CACHESTATUS_COPY[cacheStatusMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CACHESTATUS_COPY[cacheStatusMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CACHESTATUS_COPY[cacheStatusMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              A cache report should say what changed, what did not, and why — in words the reader owns.
            </div>
            <button
              data-cache-status-cycle="true"
              aria-label="Show next cache status state"
              onClick={state.cycleCacheStatus}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{ font: "700 12px/1 " + t.dfont, color: V.ink2, letterSpacing: ".08em" }}
            >
              LOGIN FAILURE + LOCAL REGION
            </div>
          {/* D1077: login/region readout, cyclable states. */}
          <div
            data-login-region={loginRegionMode}
            role="region"
            aria-label={"Login and region states: " + LOGINREGION_COPY[loginRegionMode][0] + ". " + LOGINREGION_COPY[loginRegionMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {LOGINREGION_COPY[loginRegionMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {LOGINREGION_COPY[loginRegionMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Say why it failed, what is still saved, and what the next tap will do.
            </div>
            <button
              data-login-region-cycle="true"
              aria-label="Show next login and region state"
              onClick={state.cycleLoginRegion}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CAPTURE, MIC + WEB LINKS
            </div>
          {/* D1079: capture/mic readout, cyclable states. */}
          <div
            data-capture-mic={captureMicMode}
            role="region"
            aria-label={"Capture and microphone states: " + CAPTUREMIC_COPY[captureMicMode][0] + ". " + CAPTUREMIC_COPY[captureMicMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {CAPTUREMIC_COPY[captureMicMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {CAPTUREMIC_COPY[captureMicMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Keep what was captured, say what failed, and always leave a way back.
            </div>
            <button
              data-capture-mic-cycle="true"
              aria-label="Show next capture and microphone state"
              onClick={state.cycleCaptureMic}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              PIP ANNOUNCEMENT + PLURALS
            </div>
          {/* D1081: PiP/plurals readout, cyclable states. */}
          <div
            data-pip-announce={pipAnnounceMode}
            role="region"
            aria-label={"Picture-in-picture and plural states: " + PIPANNOUNCE_COPY[pipAnnounceMode][0] + ". " + PIPANNOUNCE_COPY[pipAnnounceMode][1]}
            style={{ display: "flex", flexDirection: "column", gap: "8px", border: "1px solid " + V.outv, borderRadius: V.rs, background: V.surf2, padding: "10px", margin: "4px 0 8px" }}
          >
            <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
              {PIPANNOUNCE_COPY[pipAnnounceMode][0]}
            </div>
            <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
              {PIPANNOUNCE_COPY[pipAnnounceMode][1]}
            </div>
            <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
              Speak once, politely, in the current language — then clear the stage.
            </div>
            <button
              data-pip-announce-cycle="true"
              aria-label="Show next picture-in-picture and plural state"
              onClick={state.cyclePipAnnounce}
              style={{ minHeight: "48px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid " + V.outv, borderRadius: V.rs, background: "transparent", font: "700 10px/1 " + t.font, letterSpacing: ".08em", color: V.ink, cursor: "pointer" }}
            >
              NEXT STATE
            </button>
          </div>
          <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              HARDWARE INPUT & AXIS TUNING
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "10px",
              }}
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-gamepadPreset" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Controller Preset
                </label>
                <select
                  id="pref-gamepadPreset"
                  value={prefs.gamepadPreset}
                  onChange={(e) => actions.applyGamepadPreset(e.target.value)}
                  style={selectStyle}
                >
                  <option value="SL Standard">SL Standard</option>
                  <option value="SL Camera & Flycam">SL Camera &amp; Flycam</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-leftStickMode" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Left Stick Horizontal Axis
                </label>
                <select
                  id="pref-leftStickMode"
                  value={prefs.leftStickMode}
                  onChange={(e) => actions.setPref("leftStickMode", e.target.value)}
                  style={selectStyle}
                >
                  <option value="Twin-Stick (Move & Strafe)">Twin-Stick (Move &amp; Strafe)</option>
                  <option value="SL Classic (Move & Turn)">SL Classic (Move &amp; Turn)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-stickDeadzone" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Stick Deadzone
                </label>
                <select
                  id="pref-stickDeadzone"
                  value={prefs.stickDeadzone}
                  onChange={(e) => actions.setPref("stickDeadzone", e.target.value)}
                  style={selectStyle}
                >
                  <option value="4%">4% (Tight)</option>
                  <option value="10%">10%</option>
                  <option value="15%">15% (Default)</option>
                  <option value="25%">25%</option>
                  <option value="40%">40% (Loose)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-lookSensitivity" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Camera Look Sensitivity
                </label>
                <select
                  id="pref-lookSensitivity"
                  value={prefs.lookSensitivity}
                  onChange={(e) => actions.setPref("lookSensitivity", e.target.value)}
                  style={selectStyle}
                >
                  <option value="0.25×">0.25× (Slow)</option>
                  <option value="0.50×">0.50×</option>
                  <option value="1.00×">1.00× (Default)</option>
                  <option value="1.50×">1.50×</option>
                  <option value="2.50×">2.50× (Fast)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-turnSpeed" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Keyboard / Stick Turn Speed
                </label>
                <select
                  id="pref-turnSpeed"
                  value={prefs.turnSpeed}
                  onChange={(e) => actions.setPref("turnSpeed", e.target.value)}
                  style={selectStyle}
                >
                  <option value="0.8 rad/s">0.8 rad/s (Slow)</option>
                  <option value="1.5 rad/s">1.5 rad/s</option>
                  <option value="2.1 rad/s">2.1 rad/s (Default)</option>
                  <option value="3.0 rad/s">3.0 rad/s</option>
                  <option value="4.0 rad/s">4.0 rad/s (Fast)</option>
                </select>
              </div>
            </div>

            <div
              style={{
                font: "400 11px/1.4 " + t.font,
                color: V.ink2,
              }}
            >
              {prefs.gamepadPreset === "SL Camera & Flycam"
                ? "Left stick Move & Turn, D-Pad Camera Orbit, LT/RT Zoom, LB Sit/Stand, RB Mouselook, R3 Reset Camera"
                : "Twin-stick movement & camera rotation, A Jump, B Crouch, X Interact, Y Fly, LT/RT Zoom, D-Pad Move"}
              {" · "}
              {prefs.leftStickMode === "SL Classic (Move & Turn)"
                ? "Left stick moves & turns like W/A/S/D; Right stick orbits camera"
                : "Left stick moves & strafes; Right stick rotates camera"}
            </div>

            {/* D247 (A4 piece 2): the visual controller diagram — the
                16-button twin-stick silhouette + assign panel, following
                Android's ControllerMappingDiagram structure. */}
            <GamepadDiagram />

            {/* D248 (A4 piece 3): the 24-row action list + bind dialog —
                Android's BindingRow + capture / conflict dialogs. The
                dialog is a portal; it renders null until a chip opens it. */}
            <BindingList />
            <BindDialog />

            <div
              style={{
                display: "flex",
                gap: "12px",
                borderTop: "1px solid " + V.outv,
                paddingTop: "10px",
                flexWrap: "wrap",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.keyboardEnabled}
                  onChange={() => actions.toggleSetting("keyboardEnabled")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Hardware Keyboard (SL Standard) — WASD / Arrows move, Shift+A/D strafe, E/C jump/crouch, F fly, M mouselook</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.gamepadEnabled}
                  onChange={() => actions.toggleSetting("gamepadEnabled")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Game Controller (Second Life Twin-Stick) — Left stick moves, Right stick rotates camera, A jump, B crouch, Y fly, LT/RT zoom</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.invertLookY}
                  onChange={() => actions.toggleSetting("invertLookY")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Invert Look Y (Pitch) — Flip the right stick&apos;s up/down camera direction</span>
              </label>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.invertLookX}
                  onChange={() => actions.toggleSetting("invertLookX")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Invert Look X (Yaw) — Flip the right stick&apos;s left/right camera direction</span>
              </label>

              {/* D637 (Android PR #487): gyro look is a modifier over
                  the base camera, never a replacement — touch/stick
                  look keep working, recenter resets the reference
                  pose (no snap-back), no-sensor/stereo states say so. */}
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1.4 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.gyroCamera}
                  onChange={() => actions.toggleSetting("gyroCamera")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Gyro Camera (Tilt to Look) — Touch and stick look keep working alongside it. The HUD Recenter chip sets how you&apos;re holding the device now as straight ahead; it does not snap the camera back. Pauses in stereo/VR; unavailable without a gyroscope.</span>
              </label>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-gyroSensitivity" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Gyro Sensitivity — slow, deliberate pans still register
                </label>
                <select
                  id="pref-gyroSensitivity"
                  value={prefs.gyroSensitivity || "1.00×"}
                  onChange={(e) => actions.setPref("gyroSensitivity", e.target.value)}
                  style={selectStyle}
                >
                  <option value="0.25×">0.25× (Slow)</option>
                  <option value="0.50×">0.50×</option>
                  <option value="1.00×">1.00× (Default)</option>
                  <option value="1.50×">1.50×</option>
                  <option value="2.50×">2.50× (Fast)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AUDIO & VOICE PREFERENCES */}
      {activeCategory === "AUDIO & VOICE" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: bleed ? "4px" : "8px",
          }}
        >
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              VOLUME & SPATIAL AUDIO
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "10px",
              }}
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-volume" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Master Volume
                </label>
                <select
                  id="pref-volume"
                  value={prefs.volume}
                  onChange={(e) => actions.setPref("volume", e.target.value)}
                  style={selectStyle}
                >
                  <option value="Muted">Muted</option>
                  <option value="25%">25%</option>
                  <option value="50%">50%</option>
                  <option value="70%">70% (Default)</option>
                  <option value="100%">100% (Maximum)</option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Voice Chat System
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    minHeight: "44px",
                  }}
                >
                  <input
                    type="checkbox"
                    id="pref-voice"
                    checked={toggles.voice}
                    onChange={() => actions.toggleSetting("voice")}
                    style={{ accentColor: V.pri, cursor: "pointer" }}
                  />
                  <label
                    htmlFor="pref-voice"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      minHeight: "44px",
                      font: "500 12px/1 " + t.font,
                      color: V.ink,
                      cursor: "pointer",
                    }}
                  >
                    Enable Spatial 3D Voice Audio (Vivox)
                  </label>
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: "12px",
                borderTop: "1px solid " + V.outv,
                paddingTop: "10px",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  gap: "8px",
                  cursor: "pointer",
                  font: "500 12px/1 " + t.font,
                  color: V.ink,
                }}
              >
                <input
                  type="checkbox"
                  checked={toggles.mediaAuto}
                  onChange={() => actions.toggleSetting("mediaAuto")}
                  style={{ accentColor: V.pri, cursor: "pointer" }}
                />
                <span>Autoplay Parcel Music & Shared Media (MOAP)</span>
              </label>
            </div>

            {/* D627 (Android PR #568): head-tracked spatial audio —
                object sounds only; status derived from six gates. */}
            {(() => {
              const spatial = spatialAudioStatus(
                toggles.headTrackedSpatialAudio,
                SPATIAL_AUDIO_SAMPLE_GATES
              );
              return (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                    borderTop: "1px solid " + V.outv,
                    paddingTop: "10px",
                  }}
                >
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      minHeight: "44px",
                      gap: "8px",
                      cursor: "pointer",
                      font: "500 12px/1 " + t.font,
                      color: V.ink,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={toggles.headTrackedSpatialAudio}
                      onChange={() =>
                        actions.toggleSetting("headTrackedSpatialAudio")
                      }
                      style={{ accentColor: V.pri, cursor: "pointer" }}
                    />
                    <span>Head-Tracked Spatial Audio</span>
                    <span
                      style={{
                        marginLeft: "auto",
                        font: "700 10px/1 " + t.dfont,
                        letterSpacing: ".08em",
                        color: spatial.active ? V.pri : V.ink2,
                      }}
                    >
                      {spatial.route}
                    </span>
                  </label>
                  <div
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                    style={{ font: "500 12px/1.35 " + t.font, color: V.ink2 }}
                  >
                    {spatial.summary} Object sounds only — voice is not
                    rerouted.
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* NETWORK PREFERENCES */}
      {activeCategory === "NETWORK" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: bleed ? "4px" : "8px",
          }}
        >
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              BANDWIDTH & CONNECTION LIMITS
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "10px",
              }}
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-bandwidth" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Maximum Bandwidth
                </label>
                <select
                  id="pref-bandwidth"
                  value={prefs.bandwidth}
                  onChange={(e) => actions.setPref("bandwidth", e.target.value)}
                  style={selectStyle}
                >
                  <option value="500 kbps">500 kbps (Mobile Hotspot)</option>
                  <option value="1 500 kbps">
                    1,500 kbps (Standard Cable)
                  </option>
                  <option value="3 000 kbps">
                    3,000 kbps (Broadband Fiber)
                  </option>
                  <option value="10 000 kbps">
                    10,000 kbps (Uncapped LAN)
                  </option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-cacheLimit" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Disk Cache Capacity
                </label>
                <select
                  id="pref-cacheLimit"
                  value={prefs.cacheLimit}
                  onChange={(e) =>
                    actions.setPref("cacheLimit", Number(e.target.value))
                  }
                  style={selectStyle}
                >
                  <option value={256}>256 MB</option>
                  <option value={512}>512 MB (Default)</option>
                  <option value={1024}>1,024 MB (1 GB)</option>
                  <option value={2048}>2,048 MB (2 GB)</option>
                </select>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: "8px",
                borderTop: "1px solid " + V.outv,
                paddingTop: "10px",
              }}
            >
              <KInteractive
                as="button"
                onClick={() => actions.setScreen("Cache")}
                style={actBtn(false)}
              >
                <Icon name="hard-drive" size={13} />
                <span>OPEN ADVANCED CACHE MANAGER...</span>
              </KInteractive>
            </div>
          </div>
        </div>
      )}

      {/* GENERAL PREFERENCES */}
      {activeCategory === "GENERAL" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: bleed ? "4px" : "8px",
          }}
        >
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              CONTENT RATINGS & PRIVACY
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "10px",
              }}
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <label htmlFor="pref-maturity" style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Maturity Rating Access
                </label>
                <select
                  id="pref-maturity"
                  value={prefs.maturity}
                  onChange={(e) => actions.setPref("maturity", e.target.value)}
                  style={selectStyle}
                >
                  <option value="General">General (PG only)</option>
                  <option value="Moderate">General & Moderate (PG/M)</option>
                  <option value="Adult">
                    General, Moderate & Adult (PG/M/A)
                  </option>
                </select>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  RestrainedLove (RLV) Protocol
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    minHeight: "44px",
                  }}
                >
                  <input
                    type="checkbox"
                    id="pref-rlv"
                    checked={toggles.rlv}
                    onChange={() => actions.toggleSetting("rlv")}
                    style={{ accentColor: V.pri, cursor: "pointer" }}
                  />
                  <label
                    htmlFor="pref-rlv"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      minHeight: "44px",
                      font: "500 12px/1 " + t.font,
                      color: V.ink,
                      cursor: "pointer",
                    }}
                  >
                    Enable RLV Script API Extensions
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* D253 (M4, item 8): the app self-update row — Android's
              UpdateSettingsRow. The status line follows updateState
              (idle / checking / up to date / available / downloading /
              permission / failed); the button runs the manual check,
              which ignores the throttle and the skip list, per Android. */}
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              APP UPDATES
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Icon name="download" size={18} style={{ color: V.pri }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    font: "600 12px/1.2 " + t.font,
                    color: V.ink,
                  }}
                >
                  Check for updates
                </div>
                <div
                  style={{
                    font: "400 12px/1.4 " + t.font,
                    color: V.ink2,
                    marginTop: "4px",
                  }}
                >
                  {updateStatusText(
                    state.updateState,
                    state.updateRelease,
                    state.updateProgress,
                    state.updateError,
                    state.viewerVersion
                  )}
                </div>
              </div>
              <div
                onClick={() => actions.checkUpdatesManual()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.checkUpdatesManual();
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Check for updates"
                style={actBtn(true)}
              >
                CHECK FOR UPDATES
              </div>
            </div>
          </div>
        </div>
      )}

      {/* UI & DENSITY PREFERENCES */}
      {activeCategory === "UI & DENSITY" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: bleed ? "4px" : "8px",
          }}
        >
          <div
            style={{
              padding: pad,
              background: V.surf,
              border: bleed ? "none" : "1px solid " + V.outv,
              borderRadius: bleed ? 0 : V.rp,
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div
              style={{
                font: "700 12px/1 " + t.dfont,
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              LAYOUT PACK & THEME DENSITY
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "10px",
              }}
            >
              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Interface Density
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    minHeight: "44px",
                  }}
                >
                  <input
                    type="checkbox"
                    id="pref-dense"
                    checked={dense}
                    onChange={(e) => actions.setDense(e.target.checked)}
                    style={{ accentColor: V.pri, cursor: "pointer" }}
                  />
                  <label
                    htmlFor="pref-dense"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      minHeight: "44px",
                      font: "500 12px/1 " + t.font,
                      color: V.ink,
                      cursor: "pointer",
                    }}
                  >
                    Compact Density Mode (Tighter Margins)
                  </label>
                </div>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: "6px" }}
              >
                <div style={{ font: "600 12px/1.2 " + t.font, color: V.ink }}>
                  Large Type Display
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    minHeight: "44px",
                  }}
                >
                  <input
                    type="checkbox"
                    id="pref-largetype"
                    checked={toggles.largeType}
                    onChange={() => actions.toggleSetting("largeType")}
                    style={{ accentColor: V.pri, cursor: "pointer" }}
                  />
                  <label
                    htmlFor="pref-largetype"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      minHeight: "44px",
                      font: "500 12px/1 " + t.font,
                      color: V.ink,
                      cursor: "pointer",
                    }}
                  >
                    High-Legibility Enlarged Typography
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
