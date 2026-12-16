# Laisvas modelis — boards drawn in 3-D, faces as formulas

A 3-D construction (`c.kind === 'box'`) can be a **free model**: no boards made from settings, no spaces; every board is
drawn in the 3-D view and tied to the others, as in a parametric CAD program. The engine then does what it does for every
construction: joints where a board's edge meets another's face, edge banding on the free edges, shelf pins for an
adjustable shelf, the CNC programs.

- Engine: `model_patches.py` (build-time patches of `src/lib/engine.js`; constructions without `c.box.model` build as before).
- Editor: `src/ui/74-model.js`, `src/ui/74-model.css`; hooks in `src/ui/48-view3.js` (`mdBar`, `mdPtr`, `mdDecor`).
- Tests: `test/engine/model_check.js` (in `test/run_all.py`), `test/ui/model_test.py`.

## How it is used

**Start.** Nauja spintelė → *Laisvas modeliavimas* → **Laisvas modelis** (an empty W × H × D box, the side tool in hand), or
*Dydis → Modeliuoti laisvai* on any 3-D construction. *Modelis → Karkasas* puts in two sides, a bottom and a top between
them, and a nailed 3 mm back over everything, all tied together.

**Tools over the 3-D view** (keys 1–4, Esc back to Rinktis):

| Tool | What it puts in |
|---|---|
| Gulsčia (2) | a lying board: bottom, shelf, top |
| Šonas (3) | an upright board along the depth: side, partition |
| Skersai (4) | an upright board across: back, front panel |

Move over the model: a green board fills the place up to the nearest boards (or the construction's size) at the
pointer, and a click puts it there. Its faces are tied to those boards (`P1.x1`, `P2.x0`). Along its thickness it is:
- on the face under the pointer;
- or the distance from the board under it (`P3.z1 + 392`);
- or at the construction's end (`0`, `H`).

**Rinktis (1).** A click on a board selects it.
- **Blue balls:** drag them to move its edges.
- **Orange arrows:** drag them to move the whole board along its thickness.
- **Landing on a face:** a face dropped on another board's face (or the construction's end) is tied to it.
- **Landing elsewhere:** the face keeps its link and the distance changes.

Delete removes the board; Ctrl+Z undoes.

**The board's panel** (topic *Modelis*):
- **Basics:** name, what it is, material (carcass / front / thin back), and adjustable (on pins) for a lying board.
- **Faces:** every face is a formula, for example `450`, `W/2`, `H - t`, `P2.x1`, `P3.z1 + 300`, `P3.h`. The shorter names
  `.w`, `.d`, `.h` and `.t` mean width, depth, height and thickness. Empty means the construction's own face.
- **Thickness face:** for the thickness only one face is given, *apačia/viršus* (low/high), plus the thickness `T`.
  Empty means the construction's board.
- **Shape:** corner notch, slanted corner, round corner, cutout. The sizes are formulas, where `L` is the board's length
  and `B` its width.
- **Copies:** a copy, or ×3. Each copy sits so far from the one before along the thickness and follows it.
- **Hide, Delete:** a deleted board's links are frozen to the numbers they had.

**Nuolydis (a sloped board).** A lying board's panel has *Nuolydis*: *Gulsčia* (level), *Priekis–galas* (front–back) or
*Kairė–dešinė* (left–right). A tilted board's top runs from *Viršus ties y0/x0* (`za`) to *Viršus ties y1/x1* (`zb`), both
formulas (`H`, `H - 400`); the head shows its length along the slope and its angle.
- **Tilting cuts the boards under it** (each gets a *Pagal nuožulnią* shape step, which can be changed or removed):
  - boards at its ends, across its axis (the sides of a front–back slope) reach up to its top and hold it — drilled;
  - boards under it (a partition, the low side of a left–right slope) stop under it — it rests on them;
  - boards at its low or high end (the back behind a front–back slope) are cut level with its top.
- **Joints:** its two edges along the slope are drilled into the boards that hold it (cam, dowel, confirmat as set), at
  their usual spacing along the slope. Where it only rests on an edge or butts with its square end, nothing can be drilled
  (the bores would be at an angle): a warning says to fix it with brackets.
- **Its ends are cut square:** it is shortened so that no corner leaves its span (the top face stays on the za → zb line).
- **A board it goes through** without a *Pagal nuožulnią* step is warned about.
- **Level again:** *Gulsčia* removes the tilt and the cuts it made.
- A sloped board has handles along its span and across it only; its heights are the two formulas. New boards are not
  planned against it (its box is not its shape).

**Durys (5) / Stalčiai (6).** Move over a gap between boards: the opening (between the nearest boards left and right,
below and above, at the front) turns orange, and a click puts the doors or drawers in. The opening's edges are the boards'
faces (`P1.x1`, `P6.x0`, `P3.z1`, `P4.z0`), so the fronts follow when the boards move or W changes. The fronts are made by
the constructions' own front rules (`buildBox`, *doors and drawers on the openings*):
- **Overlay:** full on a board whose role is *Šonas*, *Dugnas* or *Viršus*, half on a partition or shelf; or inset.
- **Hinges:** Blum hinges with plate marks on the board at the hinge side (automatic, left or right; two doors by width).
- **Drawers:** the runners' marks on both boards, and the board boxes for TANDEMBOX, LEGRABOX, MERIVOBOX, GTV / DTC ball and
  undermount.
- **Runner length:** the longest that fits before the nearest board behind the opening, unless one is typed.

A click on a door or a drawer selects its opening. The panel has doors or drawers, how many, hinge side, runners and
length, inset, and the opening's edges as formulas.

**The step list** (nothing selected) holds every board in the order made, with its size, shape steps and problems, and
an eye to hide it. The construction's variables are below; they work in every formula, and a renamed variable is renamed
in every formula.

## The data

```
c.box.model.items = [{ id:'P3', name, role:'side'|'bottom'|'top'|'shelf'|'part'|'back'|'front'|'other',
  ax:0|1|2 (thickness axis: x, y from the front, z up), T:'' (formula), at:'lo'|'hi',
  a:{ x0, x1, y0, y1, z0, z1 } (formulas; the thickness axis has one, by `at`), mat:'carc'|'fac'|'back', adj, hide,
  sl:{ k:0|1 (0 front–back: rises along y; 1 left–right: along x), za, zb (formulas: its top at the start / end of its span) },
  ops:[{ id, k:'notch'|'slant'|'radius'|'cut'|'clip', c:'00'|'10'|'11'|'01', a, b, x, y, w, h, ref (clip: the sloped board),
         f (clip: 'top' up to its top face | 'bottom' under it) }] }]
c.box.model.fronts = [{ id:'F1', kind:'doors'|'drawers', a:{ x0, x1, z0, z1, y } (formulas: the opening and its front plane),
  nf (doors: '' by width, 1, 2; drawers: how many), hw, rail ('' = the longest that fits), inset, hinge, hingeSide:'auto'|'left'|'right', hide }]
c.box.vars = [[name, formula]]          // shared with the spaces editor
```

## The engine

`modelCompile(c, t)` works out every face:
- It follows references with a loop guard. A loop, an unknown board or a formula that does not read becomes a warning,
  and the face takes the construction's own face.
- Each item becomes a board for `buildBox`: `{ id:'m'+id, ax, T, ext, role, kind, adj, … }`.
- Boards that go through each other or stick out of W × H × D are warned about.
- An adjustable shelf is made 1 mm narrower at each end and set back as the cabinets' shelves are.

In `buildBox`, a model:
- replaces the outer boards, their covers and corners, the spaces, the inner boards and the fronts;
- uses the box W × D × H as its cavity;
- names parts by the board's id (key `P3` or `P3_NAME`);
- gives `p.mat` from the board's material;
- bands front-material boards with the front edge.

`r.box.model` gives the editor each item's faces, thickness and problems, and each opening (`fronts`: its rectangle,
front plane, depth behind it, runner length).

Openings: `modelCompile` turns `M.fronts` into the constructions' rectangle fronts (`rect`), with the opening's own front plane
(`y`) and the face of the nearest board behind it (`yBack`, the runners' room). In `buildBox` the front plane is set for each
model opening. A model board whose role is side / bottom / top counts as an outer board for the overlay (`fOuter`); the
others are half overlaid as partitions.

Sloped boards: `modelCompile` works out each tilted item's section in (s, z) (`slopeGeo`: the top line A → B, its unit
direction `d`, the upward normal `nU`, its length and angle, shortened so the square-cut ends stay in the span) and gives a
board `{ ax:-1, sl, ext:its bounding box }`; its z faces (`P4.z0`, `P4.z1`) are that box. In `buildBox` its part is placed
along the slope (X along the slope, face A on top); the general contacts skip it, and its own joints run along the slope at
its two ends (edge bores in its end edges, face holes in the boards across its axis). It is banded on its front edge. A
`clip` shape step cuts a standing board along the slope's top or bottom face: in the slope's own plane along the line, across
it level at the lower of the two heights over the board's thickness (Sutherland–Hodgman on the outline).

Shapes (`modelShape`) are the outline in the board's two axes, every corner as cut.
- **The outline:** the part gets `p.outline` and a through outside contour as a sketch operation (op `out`).
- **Cutouts:** each is a through inside contour (op `in`).
- **Order:** these run before the user's own sketch operations, so the router, the 3-D view and the drawings take them
  as they take a drawn outline.
- **Lost holes:** a hole or edge bore the shape cuts away is warned about.

## Not yet

- Sloped boards tilted about the z axis, or bevel-cut (mitred) ends: a sloped board is square-cut and tilts front–back or
  left–right only.
- Fixing of a front-material board other than by the construction's joints.
