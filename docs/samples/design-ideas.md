# Design ideas — next work backlog

Concrete next steps for Linkpoint design, grounded in the current state
of this repo and the Ktheme standards. Split by who unblocks them.

## Buildable now (no decision needed)

1. **Open-field renderer samples for Sweep and Tiles.**
   Ktheme's preview surfaces (`iconic-previews.html`,
   `preview-surface.jsx`, `ds-docs.jsx` samples) still box content in
   rounded tinted cards, which both the LCARS study and the Zune study
   forbid. Rework the samples to open-field form — content on the black
   field, frame as the only border — using
   `samples/linkpoint-lcars-zune-samples.html` frame A as the reference
   shape. (Ktheme-side work; this repo's sample is the proof of shape.)

2. **Pivot header in the React mockup.**
   Implement the Tiles `pivot` contract (Ktheme `layouts.v1.json`) as a
   component in `docs/react/`: grouped sections
   `3d · chat · radar · people · inventory`, lowercase light labels,
   colour-only selection, next-label peek, tap-to-jump, cyclical wrap,
   proposed settle 250–300 ms ease-out. Frame B of the samples file is
   the behavioural reference. Remaining screens nest under their group
   (Map/Teleport → 3d, Friends/Groups/Notices → people,
   Outfits/Objects/Transactions → inventory).

3. **Regenerate the Sweep baseline screenshots.**
   The Ktheme baselines (`docs/screenshots/baseline/desktop_sweep_lcars.png`,
   `mobile_sweep_lcars.png`) render essentially blank — there is
   currently no visual proof of Sweep. Regenerate after item 1 lands,
   from the open-field sample, at the same sizes (1440×900, 375×667).

4. **Trapezoid vertical ends + faint field grid in renderers.**
   The Sweep contract already carries `verticalEnd: "trapezoid"` and
   `fieldGrid` fields; no renderer implements them yet. The samples
   file shows the faint grid behind the central diagram; trapezoid bar
   ends are the remaining geometry piece.

5. **Readout-vs-actionable segment styling in samples.**
   Contract rule exists (`segmentSemantics`); samples should show it
   consistently: filled segment + black label = tappable, coloured text
   on black = readout. Frame A does this; port the pattern to the
   Ktheme preview surfaces when item 1 happens.

6. **PADD-form note for Sweep on phones.**
   The TNG study notes PADDs compress the same grammar into portrait
   with a T-frame. Add a phone-width Sweep sample (or a section in the
   study's open items) before mobile Sweep work starts in the app.

## Needs Joe's decision

7. **Mockup-only palettes: `lcars_blue` and `metro_magenta`.**
   Still mockup-only in `docs/react/src/theme/palettes.js`, sharing
   parent file IDs. Zune was settled (minted as `metro-zune.json`).
   Decide per palette: mint as a real Ktheme file, fold into the parent
   file as a variant, or drop. Until decided, they stay labelled
   mockup-only everywhere (per `DESIGN_LANGUAGE.md` §3.1).

8. **Typography & motion tokenisation (DESIGN_LANGUAGE §2.3).**
   Typography and motion still live per layout variation
   (`font` / `displayFont` / `motionProfile` in
   `layout-variations.json`) instead of as design tokens alongside
   colour (§2.1) and geometry (§2.2). The pivot settle value and the
   LCARS/Zune type sizes are exactly the kind of values that belong in
   tokens. Decide whether to open a tokenisation pass now or after the
   pivot lands in the mockup (item 2) — the pass itself is buildable
   once scoped.

9. **Zune proposed values → sourced values.**
   Settle timing (250–300 ms) and header sizes in the pivot contract
   are marked *proposed*: Microsoft's guideline text publishes neither.
   The WP7 UI Design and Interaction Guide PDF was downloaded during
   the Zune research; extracting its typography/motion tables would
   replace proposals with sourced values. Decide whether that
   verification pass is worth doing before the pivot ships in the app,
   or whether the proposed values stand as product decisions.

10. **DS9 / Voyager LCARS variants.**
    They remain palette-only variants of Sweep. Decide whether they
    ever get grammar-level treatment (their on-screen frames differ
    from TNG) or stay palette swaps permanently — the TNG study does
    not license calling them TNG.
