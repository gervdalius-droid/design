# Handles (Rankenos)

`c.grip = { type, C, off, top, mat, v, vSide }` on a cabinet — chosen in the **Rankenos** topic (`src/ui/32-grip.js`), worked out in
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
- `v: true` (with `vSide: 'L' | 'R'`, left by default) — the vertical channel from the front board at one side (the customer's
  UKINE_SALD_GOLA_MED; the topic: Kanalas → Vertikalus šone). Instead of the C / L channels, outside the carcass on that side:
  - that carcass side cut `board.d` (37) shorter at the front; a 37 mm strip of the front board (`VELLO_V_APACIA`, the side's
    thickness, its front edge banded) takes its place, the same length as the side;
  - the channel's back `VELLO_V_NUGARA`: `board.vW` (51) wide, 19–37 mm behind the front, from the side's outer face out;
  - the outer visible side `VELLO_V_SONAS` in the front board: from the carcass bottom to its top, from 1 mm before the fronts'
    face to the back; its front and top edges banded (a wall unit's bottom too);
  - a bottom under the sides and a full top on them run on 51 mm to the outer side (that end not banded); a bottom or top
    between the sides stays;
  - the fronts reach `board.vOv` (19) over the channel's back (32 mm left to grip), the usual gaps between them (no 30 mm);
    doors hang on the other side (one door per row: a pair side by side is warned about); the front tie rail stands behind
    the strip (37 + 2 mm);
  - the side's holes keep their places in the cabinet: its front shelf pins (37 from the front, on the cut) go 37 further back,
    marks in the cut-off front (runner, hinge) go onto the strip, a hole close to the new edge is warned about;
  - the cabinet takes 51 + the front thickness (69) more on that side: `sideWidths` (the room) counts it (`gripChan`), side
    panels stand outside it.
  UKINE_SALD (carcass 584 × 2846 × 600, channel on the left): inner side 0–18 × 37–600 × 18–2828, strip 0–18 × 0–37, back
  −51–0 × 19–37, outer side −69 to −51 × −19–600 × 0–2846, bottom and top −51–584 — as the model (its outer side is 3 mm
  deeper: its fronts stand 3 mm off the carcass). The fixing of the strips and the outer side is not drilled (a warning).

## Every cabinet: the front tie rail 2 mm back
`R.grip.railSb` = 2: the front rail (lying or standing) stands 2 mm behind the sides' front edges (the customer: "pull it in so
there is no problem"), behind an L profile its depth + 2 (26 mm). Only the rail's holes in the sides move.

## SolidWorks → Builder
`db/drawings/db_drawings/to_builder.py` sets `grip` from the model's parts: GOLA / VELLO profiles → `gola` (no L profile →
`top: 'none'`; a board channel standing up at a side → `v: true, vSide`), HEXA → `edge`, TIP-ON → `push`; the measured 30 mm gap is left to the rule.
