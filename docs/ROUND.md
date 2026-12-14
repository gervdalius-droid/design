# Apvalinimas — a rounded end

An open end unit whose top, bottom and shelves are a quarter round seen from above. The customer's kitchen has one at
the end of a row; it was drawn in SolidCraft, while the builder drew it as a square box.

- Engine, views and drawings: `round_patches.py` (build-time patches of `src/lib/engine.js`, `room.js`, `realistic.js`,
  `drawings.js`, `partdrw.js` and `iso.js`).
- Presets and settings: `src/ui/75-round.js`. The 3-D view's part mesh is in `src/ui/48-view3.js`.
- Tests: `test/engine/round_check.js`, `test/ui/round_test.py` and `test/ui/round_edit_test.py`.

## How it is used

- **The chooser.** "Apvali galinė lentyna" appears among the wall cabinets (330 × 720 × 330, a full quarter round) and
  among the base ones. The base one is 300 × 820 × 560, with R300 at the front corner. It is 820 mm tall because a
  construction has no legs: that is as high as a base cabinet on 100 mm legs. Both are 3-D constructions rounded on the
  right, open there, with two fixed shelves (a space filled with shelves, `adj: false`). Their card shows a drawn icon,
  because a front picture cannot show the curve.
- **Size → Forma** (any 3-D construction):
  - **Priekinis kampas:** Stačiakampė, Apvali kairėje or Apvali dešinėje.
  - **Spindulys:** a radius. Empty means the smaller of the width and the depth.

  Rounding a side switches off the boards the curve would cut (that side and the front) and remembers which.
  Going back to square, or to the other side, switches them on again. A message names what changed.

## The data

```
c.box.round = { side: 'L' | 'R', r: '' | mm, off: ['front', 'right', …] }   // off: what rounding switched off (the UI's)
```

The parts a rounded construction gives carry:

```
p.outline  the board's outline in its own frame (x along L, y along W, as its program and its drawing see face A),
           counter-clockwise, no point twice
p.arc      { r, len, cx, cy, side, eb, ebFac, edges, run }  the curved edge: radius, its length on this board, its centre in
           the board's frame, its banding (hand-applied), the two blank edges it replaced (edges[0] holds its banding
           setting), and its first and last point in p.outline
p.paths    + { face:'A', name:'APVALINIMAS', pts, depth: T − skin, round:true }  the router's path
```

The board is still cut as its blank, `L × W` in every list. The curve is routed afterwards.

## The engine

- `roundPlan(c)` is exported as `DBEngine.roundPlan`. It gives the cabinet seen from above: x to the right, y from the
  front to the back, counter-clockwise. That is a rectangle whose front corner on that side is a quarter circle of radius
  r. The circle is centred r from that corner, so when r = W = D it is centred on the back corner of the other side. It
  returns null for a square cabinet. The room's plan and the drawings' room plan draw this same outline.
- In `buildBox`, after the sketch:
  - Every lying board (bottom, top, shelves) is clipped against the plan (Sutherland–Hodgman), turned into the board's
    own frame and stored as `p.outline`. A board the curve misses, such as one set back behind it, stays square.
  - **The router path** runs outside the curve, offset by the tool's radius (`R.rout.dia / 2`), cutting through all but
    the skin (`R.rout.skin`), like the app's other through-routing. Where the curve meets an edge at a tangent, the path
    leads in or out along that edge. Otherwise it carries on along the circle until the tool is clear of the board.
    It keeps the part on its right, as every outside contour of the app does: on face A it runs clockwise round the
    curve's centre, whichever way up the board lies. A board no thicker than the skin is not routed (it is warned).
  - **Banding:**
    - the curve and the open end are banded as the front edge is (or as the end is, when the front is not);
    - an edge set by hand (`c.ebEdit`) keeps what was set, and the curve's banding follows the setting of `p.arc.edges[0]`;
    - an edge the curve takes away entirely is not banded on the machine (the router would cut its banding off);
    - the curve is banded by hand, and its length counts in the part's banding length (`export.js`: `ebLen`).
  - **Joints:** a fixed shelf is joined to the back as well as to the side (only when the construction really is rounded:
    `roundPlan` is not null). The open end has no side, so a shelf held by one side only would hang on its end.
  - **Warnings:**
    - adjustable shelves that reach the open end, which would rest on pins on one side only;
    - a fixed shelf held by one board only (no back, or one too thin to drill);
    - a hole in what the router takes away, or so near the curve that the router cuts into it, and an edge bore where the
      curve took the edge away;
    - a board too thin to route;
    - an upright board that sticks past the curve by more than 2 mm (a board the curve meets at a tangent is out by a
      fraction of a millimetre at its inner corner);
    - a radius too big (cut down to the smaller of W and D) or under 20 mm (nothing is rounded);
    - one line on breaking out, sanding and banding the curve by hand, with its total length.

## The views and the drawings

- **3-D view** (`nv3Board`): the outline extruded, with the sketch's through-holes inside it. In edge mode each side is in
  the colour of its own edge, the curve's in the curve's; a click on the curve cycles its banding (none → carcass edge → as
  the fronts), as a click on an edge does.
- **The room:**
  - the 3-D canvas (`faces3d`): both faces and one side per outline edge, the material's photo laid as on a box;
  - the SVG picture (`draw3d`): only the faces turned to the viewer, with a curve's sides as one band;
  - the plan: the footprint with the curve, off the wall by the cabinet's gap as its rectangle is.

  What places and checks cabinets (`planRect`) keeps the rectangle.
- **Realistic picture:** a mesh from the outline, its texture laid as `boxUV` lays it.
- **Drawings:** a shaped part keeps its box for the order of drawing (`solve`) and draws its own faces
  (`shapedFaces`). The sides along a curve become one band, so there are no seams in any view.
- **Part drawing:**
  - the finished outline (solid) over the blank (dashed);
  - banding along the pieces of edges left and along the curve;
  - R and a leader;
  - where the curve starts and ends, as ordinates (instead of the tool path's box);
  - a **Forma** row;
  - edge rows that say an edge is the curve;
  - a note on routing and finishing it.
- **Joints picture** (`iso.js`): the outline, culled and banded the same way.

## Tests

- `test/engine/round_check.js` (in `run_all.py`, on the engine as shipped) builds 500 random constructions. They vary:
  - size and board thickness;
  - side and radius: empty, small, too big, too small;
  - shelves, fixed and loose, and a partition;
  - the open end off, or every board on.

  It checks that:
  - the plan is convex and centred where it should be;
  - every rounded board's outline is inside its blank and the plan, convex and counter-clockwise, with the curve on it;
  - the tool never cuts into the part, runs along the whole curve at its radius, and goes into the program;
  - banding, the shelf-to-back joint and every warning work, including adjustable shelves and edge bores;
  - the cabinet and part sheets come out clean, with the R on rounded parts.

  A path planted at half the tool's radius fails on every rounded board.
- `test/ui/round_test.py` drives the page (33 checks):
  - the chooser;
  - the preset;
  - the 3-D mesh;
  - Forma: sides, radius, square again, and the boards and messages;
  - the room plan and 3-D, and 40 random rounded ends drawn in the 3-D room, every face shaded;
  - the sheets;
  - no page errors.
- `test/ui/round_edit_test.py` edits a rounded end the way a person would (29 checks):
  - undo and redo of the side and the radius;
  - square again after a board was switched on by hand;
  - a radius typed wrong;
  - copying the cabinet;
  - save, reload and reopen;
  - English;
  - the CNC build and its ZIP;
  - the Shape group on a phone, at 1280 and at 1440: its choices in one row, its note whole.
