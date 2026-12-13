# Design samples

Working, self-contained samples for Linkpoint's two signature layouts.
Each sample is governed by a standard that lives in the **Ktheme** repo
(not this repo); the sample's job is to prove the standard renders and
behaves the way the standard says.

## Samples

| Sample                                                                           | What it proves                                                                                                                                                                                                                                                                                                                               | Governing standard                                                                                                                                                      |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [linkpoint-lcars-zune-samples.html](linkpoint-lcars-zune-samples.html) — frame A | LCARS **Sweep** console for the Radar screen: pure black field, content open on black (no rounded cards), panel title `RADAR · 1020` left-aligned with its canonical screen code, rail segments labelled with real screen names (3D VIEW · 1010, CHAT · 2010, FRIENDS · 2020, INVENTORY · 3010), labelled readouts, red only as warning text | **Ktheme LCARS TNG panels study** (`docs/lcars-tng-panels-study.md` in Ktheme) + Sweep frame contract incl. `frame.labelling` in Ktheme `src/standards/layouts.v1.json` |
| [linkpoint-lcars-zune-samples.html](linkpoint-lcars-zune-samples.html) — frame B | **Zune Pivot** header over Linkpoint's grouped sections (`3d · chat · radar · people · inventory`): lowercase Segoe-light labels, the label is the control, colour-only selection, next label peeking at the edge, click-to-jump, cyclical stepping, headers and content sliding as one strip (no parallax on a pivot)                       | **Ktheme Metro-Zune study** (`docs/metro-zune-study.md` in Ktheme) + Tiles `pivot` contract in Ktheme `src/standards/layouts.v1.json`                                   |

## Notes

- Both frames live in one HTML file so they can be compared side by side;
  open it directly in a browser — no build step, no external assets.
- Screen names and codes are the canonical set from
  `docs/screen-inventory.md` in this repo.
- The minted **Metro Zune** theme (`metro-zune.json`, Ktheme runtime
  themes) is the colour/type source for frame B's discipline: black
  field, single accent `#D83B01`, neutral greys elsewhere.
- These are design samples, not app code. The React mockup in
  `docs/react/` remains the implementation track; see
  [design-ideas.md](design-ideas.md) for what moves from sample to
  mockup next.
