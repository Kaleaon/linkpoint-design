# Wear OS Companion Design System

This specification defines the reusable Wear OS companion design tokens, OLED-safe palette resolution, spacing/tile geometry, accessibility primitives, and glanceable interaction patterns shared between `Kaleaon/linkpoint-design` and `Kaleaon/Linkpoint-Android` (`:wear`).

- **Machine-readable contract:** `docs/wear-companion-tokens.v1.json`
- **JSON Schema (Draft 2020-12):** `docs/wear-companion-tokens-schema.v1.json`
- **Validator & contrast audit:** `npm run validate:wear-tokens` / `npm run test:wear-tokens`

---

## 1. OLED-Safe 27-Property Palette Resolution & WCAG 2.1 AA Contrast Rules

Wear OS watch faces and companion screens always render an OLED-safe dark surface hierarchy synced from the phone's active Linkpoint palette key (defaulting to `cobalt`).

### 1.1 OLED Surface Luminance Caps & Contrast Floors

| Constant                  | Value     | Purpose                                                                                             |
| ------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `OLED_BACKGROUND_ARGB`    | `#000000` | Pure OLED black tile and screen ground to minimize display power and blend into circular bezels.    |
| `ON_LIGHT_ARGB`           | `#000000` | Fallback high-contrast ink for light accent containers.                                             |
| `ON_DARK_ARGB`            | `#F9FAFB` | Fallback high-contrast ink for dark containers and foreground contrast clamping.                    |
| `MAX_CARD_LUMINANCE`      | `0.035`   | Relative luminance cap for `cardSurface` and `chipDisabled` (blended toward `#000000` in 14 steps). |
| `MAX_CHIP_LUMINANCE`      | `0.065`   | Relative luminance cap for interactive `chipSurface` containers.                                    |
| `MAX_MUTED_LUMINANCE`     | `0.12`    | Relative luminance cap for `primaryContainer` and `voiceMuted` containers.                          |
| `MIN_AA_CONTRAST`         | `4.6:1`   | Resolver contrast floor (strict buffer above WCAG 2.1 AA `4.5:1`) for foreground & `on*` selection. |
| `AWAY` / `BUSY` RGB Delta | `>= 48`   | Minimum Manhattan RGB distance (`\|ΔR\| + \|ΔG\| + \|ΔB\|`) guaranteeing `AWAY` and `BUSY` differ.  |

### 1.2 Light-to-Dark Palette Fallback

All 17 Daylight (`light: true`) phone palettes deterministically resolve to OLED-safe dark counterparts on Wear OS:

- `aero` → `aero_aurora`
- `material_design` → `material_design_dark`
- `liquid_glass` → `liquid_glass_dark`
- `pipboy_manual` → `pipboy_green`
- `liquid_sky` → `aurora`
- Remaining light palettes (`retro_os`, `cassette`, `bauhaus`, `midcentury`, `paper`, `nouveau`, `calm`, `solarpunk`, `frost`, `parchment`, `win95_classic`, `aqua_pinstripe`) and unknown/empty keys → `cobalt`.

### 1.3 `WearResolvedPalette` 27-Property Semantic Token Model

`WearResolvedPalette` exposes `paletteKey` plus 26 resolved color roles (27 properties total), with default `cobalt` values verified against WCAG 2.1 AA:

| Category | Role                 | Default (`cobalt`) | Resolution Rule                                                        |
| -------- | -------------------- | ------------------ | ---------------------------------------------------------------------- |
| Surface  | `tileBackground`     | `#000000`          | Always `OLED_BACKGROUND_ARGB` (`#000000`)                              |
| Surface  | `cardSurface`        | `#111827`          | `ensureDarkSurface(surf, 0.035)`                                       |
| Surface  | `chipSurface`        | `#1F2937`          | `ensureDarkSurface(surf2, 0.065)`                                      |
| Surface  | `chipDisabled`       | `#111827`          | `ensureDarkSurface(surf, 0.035)`                                       |
| Chrome   | `outline`            | `#374961`          | Canonical `outv` hairline/border token                                 |
| Brand    | `primary`            | `#38BDF8`          | `ensureMinContrastOnDark(pri, cardSurface)`                            |
| Brand    | `onPrimary`          | `#030712`          | `pickAccessibleOnColor(primary, onpri)`                                |
| Brand    | `primaryContainer`   | `#03669D`          | `ensureDarkSurface(priC, 0.12)`                                        |
| Brand    | `onPrimaryContainer` | `#E0F2FE`          | `pickAccessibleOnColor(primaryContainer, onpriC)`                      |
| Brand    | `secondary`          | `#818CF8`          | `ensureMinContrastOnDark(sec, cardSurface)`                            |
| Brand    | `onSecondary`        | `#030712`          | `pickAccessibleOnColor(secondary, onsec)`                              |
| Presence | `online`             | `#38BDF8`          | `ensureMinContrastOnDark(ok, cardSurface)`                             |
| Presence | `away`               | `#F59E0B`          | `ensureMinContrastOnDark(warn, cardSurface)`                           |
| Presence | `onAway`             | `#000000`          | `pickAccessibleOnColor(away, onwarn)`                                  |
| Presence | `busy`               | `#F16060`          | Distinct candidate (`err` → `info` → `sec` → monochrome shift, Δ ≥ 48) |
| Presence | `onBusy`             | `#1F1F1F`          | `pickAccessibleOnColor(busy, onerr)`                                   |
| Presence | `offline`            | `#9CA3AF`          | `ensureMinContrastOnDark(ink2, cardSurface)`                           |
| Danger   | `error`              | `#F16060`          | `ensureMinContrastOnDark(err, cardSurface)`                            |
| Text     | `textPrimary`        | `#F9FAFB`          | `ensureMinContrastOnDark(ink, chipSurface)`                            |
| Text     | `textSecondary`      | `#9CA3AF`          | `ensureMinContrastOnDark(ink2, chipSurface)`                           |
| Voice    | `voiceLive`          | `#38BDF8`          | `ensureMinContrastOnDark(ok, cardSurface)`                             |
| Voice    | `onVoiceLive`        | `#1F1F1F`          | `pickAccessibleOnColor(voiceLive, onok)`                               |
| Voice    | `voiceMuted`         | `#1F2937`          | `ensureDarkSurface(surf2, 0.12)`                                       |
| Voice    | `onVoiceMuted`       | `#F9FAFB`          | `pickAccessibleOnColor(voiceMuted, textPrimary)`                       |
| Danger   | `danger`             | `#F16060`          | Direct canonical `err` fill                                            |
| Danger   | `onDanger`           | `#1F1F1F`          | `pickAccessibleOnColor(danger, onerr)`                                 |

### 1.4 Wear Compose M3 & ProtoLayout M3 Color-Scheme Mappings

Both `wearComposeColorScheme(palette)` and `wearProtoLayoutColorScheme(palette)` share an identical 29-slot M3 mapping so Wear Compose screens and ProtoLayout tiles remain visually unified:

- `primary` → `primary`, `primaryDim` / `primaryContainer` → `primaryContainer`, `onPrimary` → `onPrimary`, `onPrimaryContainer` → `onPrimaryContainer`
- `secondary` → `secondary`, `secondaryDim` / `secondaryContainer` → `chipSurface`, `onSecondary` → `onSecondary`, `onSecondaryContainer` → `textPrimary`
- `tertiary` → `away`, `tertiaryDim` → `chipDisabled`, `tertiaryContainer` → `chipSurface`, `onTertiary` → `onAway`, `onTertiaryContainer` → `textPrimary`
- `surfaceContainerLow` → `cardSurface`, `surfaceContainer` / `surfaceContainerHigh` → `chipSurface`, `onSurface` → `textPrimary`, `onSurfaceVariant` → `textSecondary`
- `outline` / `outlineVariant` → `outline`, `background` → `tileBackground`, `onBackground` → `textPrimary`
- `error` → `error`, `errorDim` / `errorContainer` → `danger`, `onError` / `onErrorContainer` → `onDanger`

---

## 2. Named Wear OS Spacing & ProtoLayout Tile Geometry Tokens

All `:wear` screens and ProtoLayout tiles consume named tokens from `WearSpacingTokens` (backed by `GeneratedWearDesignTokens`) rather than inline `.dp` or `DimensionBuilders.dp(...)` literals:

| Token                       | Value  | Target           | Usage                                                                |
| --------------------------- | ------ | ---------------- | -------------------------------------------------------------------- |
| `ScreenHorizontalPadding`   | `10dp` | Wear Compose     | Horizontal `ScreenContentPadding` inset on round & square viewports. |
| `ScreenVerticalPadding`     | `24dp` | Wear Compose     | Top/bottom `ScreenContentPadding` clearance for curved watch bezels. |
| `ListItemSpacing`           | `6dp`  | Wear Compose     | Vertical gap between `TransformingLazyColumn` cards, chips, rows.    |
| `ActionRowSpacing`          | `4dp`  | Wear Compose     | Tight gap for paired action rows and `WearReadOnlyRow` label stack.  |
| `TilePillCornerRadius`      | `20dp` | Wear ProtoLayout | Corner radius for ProtoLayout quick-action pills.                    |
| `TilePillHorizontalPadding` | `12dp` | Wear ProtoLayout | Start/end padding inside ProtoLayout quick-action pills.             |
| `TilePillVerticalPadding`   | `8dp`  | Wear ProtoLayout | Top/bottom padding inside ProtoLayout quick-action pills.            |
| `TileSpacer`                | `6dp`  | Wear ProtoLayout | Horizontal/vertical spacer between ProtoLayout tile elements.        |

---

## 3. Wear OS Accessibility Primitives

### 3.1 Accessible Auto-Dismiss Timeouts (WCAG 2.2 SC 2.2.1)

Transient confirmation banners (such as `WearCommandFeedback.Sent`, base `SENT_FEEDBACK_DURATION_MS = 2500 ms`) must never use raw `delay(...)` calls:

- **`resolveWearAccessibleTimeoutMs(...)`** queries `AccessibilityManager.calculateRecommendedTimeoutMillis`, clamps the result to at least `max(baseTimeoutMs, 0)`, and preserves `Long.MAX_VALUE` when the OS indicates transient UI should not auto-dismiss (WCAG 2.2 Techniques **G180** and **G198**).
- **`WearAccessibleAutoDismissEffect(...)`** cancels auto-dismiss when the effective timeout is `Long.MAX_VALUE`, leaving the notice visible until the next user action or navigation.

### 3.2 Non-Interactive Read-Only Containers

Never repurpose disabled interactive cards or buttons (`enabled = false`) for static information, which causes TalkBack to announce a disabled button role:

- **`WearInfoCard`**: Grouped informational card (`semantics(mergeDescendants = true)`) with optional `liveRegionMode`, preserving `TransformingLazyColumn` `SurfaceTransformation` scaling and `cardSurface` / `textPrimary` / `textSecondary` tokens.
- **`WearReadOnlyRow`**: Non-interactive list row (`semantics(mergeDescendants = true)`) spaced by `ActionRowSpacing`, preserving `SurfaceTransformation` and `chipSurface` / `textPrimary` / `textSecondary` tokens.

### 3.3 Live-Region Semantics

- **`LiveRegionMode.Polite`**: Non-blocking status updates (`WearCommandFeedback.Sending`, `WearCommandFeedback.Sent`, routine running/completed status card, camera snapshot saved card).
- **`LiveRegionMode.Assertive`**: Actionable errors and blocking states (`WearCommandFeedback.Failed` retry chip including `NoConnectedPhone`, routine failed status card, camera capture error card, IM dictation unavailable notice).

---

## 4. Glanceable Companion Patterns

Every Wear destination uses `ScreenScaffold` + `ScrollIndicator` + `TransformingLazyColumn` with `ScreenContentPadding` and `ListItemSpacing`, supports predictive back, and isolates dynamic user/region names with `isolateWearDynamicName`:

1. **Overview (`WearOverviewScreen`)**: Region & presence `WearAudioTitleCard` (tap to sync), `WearCommandFeedbackBanner`, Voice Mute toggle (`voiceLive` / `voiceMuted`), distinct Away (`away`/`onAway`) and Busy (`busy`/`onBusy`) controls, Teleport Home (guarded by confirmation dialog), local UI audio mute, and navigation chips to all sub-screens.
2. **Radar (`WearRadarScreen`)**: Nearby avatar list rendered with `WearReadOnlyRow` for clean TalkBack grouping.
3. **IM Reply (`WearImReplyScreen`)**: Unread IM threads, thread preview in `WearInfoCard`, `RemoteInput` voice/keyboard dictation (assertive fallback notice when unavailable), and canned quick replies.
4. **Outfits (`WearOutfitsScreen`)**: Active outfit summary in `WearInfoCard` and one-tap saved outfit switching with explicit offline/empty states.
5. **Routines (`WearRoutinesScreen`)**: Quick Routines list with live-region status `WearInfoCard` (`Polite` running/completed, `Assertive` failed) and active routine Stop chip.
6. **Camera (`WearCameraScreen`)**: Remote 3D camera shutter and timer chips paired with a live-region capture status `WearInfoCard`.
7. **Offers (`WearOffersScreen`)**: Pending inventory/teleport offers in `WearInfoCard` with side-by-side Accept/Decline actions (`ActionRowSpacing`) and confirmation dialog.
8. **ProtoLayout Tile (`LinkpointTileService`)**: Pure `#000000` OLED ground showing connection status, region, online friends count, unread IM count, and one-tap Voice Mute & Away pills built with `TilePill*` and `TileSpacer` tokens.
9. **Phone-to-Watch Pairing & Connectivity Status**: When `connected == false`, presence resolves to `offline` with a disconnected hint. When a command fails due to `WearCommandResult.NoConnectedPhone`, an `Assertive` `danger`/`onDanger` retry chip is displayed and scrolled into view.

---

## 5. Validation & CI

```bash
# JSON Schema meta-schema and contract validation
check-jsonschema --check-metaschema docs/wear-companion-tokens-schema.v1.json
check-jsonschema --schemafile docs/wear-companion-tokens-schema.v1.json docs/wear-companion-tokens.v1.json

# Automated schema, 27-role resolution, and 64-palette WCAG 2.1 AA OLED contrast audit
npm run validate:wear-tokens
npm run test:wear-tokens
npm run test:contracts
```
