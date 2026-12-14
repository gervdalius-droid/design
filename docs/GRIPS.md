# Handles (Rankenos)

`c.grip = { type, C, off, top, mat }` on a cabinet — chosen in the **Rankenos** topic (`src/ui/32-grip.js`), worked out in
the engine (`grip_patches.py`). No `c.grip` (or `type` empty): exactly as before — a handle is only drawn in 3-D when
"Rankenos" is ticked, nothing on the fronts, the gaps by the rule.

| type   | what                                   | gaps                                        | on the parts                                                      | hardware |
|--------|----------------------------------------|---------------------------------------------|-------------------------------------------------------------------|----------|
| `bar`  | a handle screwed on                    | the rule (3 mm)                             | its 2 screw places, Ø5 × 2 marks on the front's back (face A)      | `Rankena C=…` |
| `push` | push to open                           | the rule                                    | —                                                                 | `TIP-ON …` per door (2 over 1300 mm), per drawer, cargo, lift; a note: hinges without a spring |
| `edge` | GTV HEXA on the front's edge           | **4 mm** between fronts (`R.grip.edgeGap`)  | its 2 screw places, marks `off` mm (15) from the edge on the back | `GTV HEXA rankena C=… L=…` |
| `gola` | VELLO (GTV) handleless profiles        | **30 mm** between fronts over each other (C profile), **35 mm** under the top (L profile) | the sides / partitions it crosses milled (a pocket from the front edge) | `VELLO L / C profilis L=…`, `VELLO laikiklių komplektas PA-MOUNT-GL-00` per profile |

Where the handle goes (`bar`, `edge`): drawers, cargo — horizontal, in the middle (a bar on a front over 300 mm 50 mm below
its top; HEXA on the top edge); a lift flap — at its bottom; doors — by the opening edge: on a base unit at the top, on a
wall unit at the bottom, on a tall unit (over 1300 mm) about 1050 mm above the floor (a bar 40 mm from the edge, HEXA on the
opening edge). `C` empty: by the front's width (bar 128–320, HEXA 160–320; doors 128 / 160).

## VELLO (from the customer's SolidWorks models, Dec 2026)
CARGO_GOLA, PAS_JUOSTOS_2xT / 3xT_BOX_GOLA: the engine gives the same fronts to the millimetre — 3 drawers 155 / 275 / 275 in
800: 0–275, 305–580, 610–765; C profiles 254–326 and 559–631; L 744–800; profiles the cabinet's full width.
- C: one profile for each height where two fronts stand over each other `gapH` apart (fronts in other columns at the same
  height share it; a profile not over the whole width is warned about).
- L: on base and tall units unless `top: 'none'` (2xT: only the C between the drawers, the top front 5 mm under the top).
  Under a full top it is measured from the top's underside.
- The channel in a side: 24 × 56 (L) / 72 (C) — the catalogue's enlarged 25.5 × 57.5 / 75.6 when the router is bigger than R6
  (the workshop's Ø15.5: R7.75 corners), routed as a pocket from 10 mm in front of the edge, leaving `R.rout.skin` (break out).
  The part gets `p.outline` with its notches (3-D view, drawings) and a note; a hole inside a notch is warned about.
- `mat: 'board'` (the customer's KAIT_2xT / 3xT and KRIAUKLE _GOLA_MED): no aluminium — the channel from 18 mm strips of the
  front board over the cabinet's full width, in square notches of the sides: C a 98 mm block (37 mm flanges top and bottom, a
  62 mm back 19 mm from the front), L 69 mm (a 37 mm flange, a 51 mm back up to the top). The notch is the cutter's radius
  deeper than 37, so the square block fits the routed corners. No front tie rail: the L block ties the sides. The strips' fixing
  is not drilled (a warning says so). The models' fronts come out to the millimetre (2xT: 0–367.5, 397.5–765; 3xT: 0–235,
  265–500, 530–765) and so do the strips.
- Not yet: the vertical channel of a tall unit (UKINE_SALD_GOLA_MED: an outer side in the front board, a 51 mm channel, the
  inner side 37 mm shorter).

## Every cabinet: the front tie rail 2 mm back
`R.grip.railSb` = 2: the front rail (lying or standing) stands 2 mm behind the sides' front edges (the customer: "pull it in so
there is no problem"), behind an L profile its depth + 2 (26 mm). Only the rail's holes in the sides move.

## SolidWorks → Builder
`db/drawings/db_drawings/to_builder.py` sets `grip` from the model's parts: GOLA / VELLO profiles → `gola` (no L profile →
`top: 'none'`), HEXA → `edge`, TIP-ON → `push`; the measured 30 mm gap is left to the rule.
