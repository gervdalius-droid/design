# Erdvės — a construction drawn as spaces

A 3-D construction (`c.kind === 'box'`, "Laisva konstrukcija") can describe its inside as a **tree of spaces** instead of
boards at fixed millimetres. That is how imos iX and SWOOD work: you divide space, and the boards follow from the
division. Change the width, the height or one variable, and every partition, shelf, front, joint, edge and CNC program
is worked out again.

- Engine: `space_patches.py` (build-time patches of `src/lib/engine.js`).
- Editor: `src/ui/72-spaces.js` and `src/ui/72-spaces.css`.
- Tests: `test/engine/space_check.js` and `test/ui/spaces_test.py`.

## How it is used

New free constructions start as one empty space. The topic **Erdvės** comes right after *Dydis*, and the picture is the
construction's drawing. Toggle **3D / Brėžinys** in the canvas header to switch between them.

**Drawing a line.** The tools are above the drawing:

| Tool | Drag across a space | Drag up and down |
|---|---|---|
| Lentyna / pertvara | a fixed shelf | a partition |
| Reguliuojama | an adjustable shelf (on pins) | a partition |
| Pakaba | a hanging rail at that height | — |

How a line is placed:

- **Inside one space** (it may be shorter than the space): it divides that space, edge to edge.
- **Past the space by more than 20 mm**: it divides the group the space is in. Drawn across two columns, it makes one
  shelf through both. The partition between them is cut into two pieces, one below the shelf and one above. What was
  below the line stays below; what was above goes above.
- **Within about 2.5 % of the middle**: the parts are equal (`*`, `*`) and stay equal when the size changes.
- **Elsewhere**: the part before the line gets its size in mm, in 5 mm steps. The other part takes the rest (`*`).
- **Refused**, with the reason at the pointer, when:
  - a space would be under 60 mm;
  - the line runs along a board that is already there;
  - a rail is drawn up and down, or into drawers.

Esc ends the line tool, and Ctrl+Z undoes a line.

**Clicking** a space or a board selects it. The panel then shows:

- **A space:**
  - its size in its group;
  - in front: nothing, doors (1, 2 or by width; overlay or inset) or drawers (how many, which runners);
  - inside: empty, shelves (how many, fixed or adjustable) or a hanging rail (how far from the top);
  - Padalinti ↔ 2 / ↔ 3 / ↕ 2 / ↕ 3;
  - join it with the neighbour;
  - ↑ Visa grupė.
- **A board between spaces:**
  - fixed or adjustable (shelves);
  - the sizes of the spaces on both sides;
  - the thickness for the group;
  - remove it.
- **A group:** every part's size in one list, the type of each shelf, and "+ a part".

**Sizes** are written as:

| Written | Meaning |
|---|---|
| `*` | shares what is left |
| `2*` | twice as much as `*` |
| `450` | mm |
| `40%` | of the group, without its boards |
| `W/3`, `(H-t)/2`, `a+20` | a formula |

Formulas use `+ - * / ( )`, the construction's **W H D t**, and its own **variables** (`c.box.vars`, set in the topic;
each one may use the ones above it). Renaming a variable renames its uses. A size that does not read is refused when
it is typed, and the field keeps the old one.

**Presets.** They are in the group "Braižomos erdvėmis" of the new-cabinet chooser. Each one has a 3 mm nailed back, so
the top and bottom need no connectors in their long edges.

- *Spinta (erdvės)*: a rail, then drawers and shelves; the top height is one variable, `virsus`.
- *Lentyna (erdvės)*: doors below, two parts of shelves above.
- *Komoda (erdvės)*: drawers, and doors with a shelf.

**An old construction.** One that has partitions, shelves and fronts given in mm moves into spaces with "Pradėti
braižyti erdvėmis".

- Compartments become parts side by side, and fixed shelves become levels.
- Adjustable shelves and the fronts go into their levels.
- A front over several levels takes them as one: its fixed shelves stay, spaced evenly.

"Daugiau → Išjungti erdves" turns spaces off again. The old description was kept and applies again, and the tree is
kept for "Grąžinti". While spaces are on, the old topics *Vidus* and *Fasadai* are hidden, and links to them land on
*Erdvės*.

## The data

```
c.box.space = a split  { id, dir: 'v' | 'h', sizes: [...], kids: [...], dids: [...], divs: ['fix' | 'adj'], T }
            | a space  { id, fill: { front: '' | 'doors' | 'drawers', nf, hw, rail, inset, hinge, hingeSide,
                                     in: '' | 'shelves' | 'rail', n, adj, down } }
c.box.vars  = [[name, formula], ...]
```

- `dir: 'v'` means parts side by side, left to right, with a partition between each two.
- `dir: 'h'` means levels from the bottom, with a shelf between each two.
- `dids` gives each divider its own id, so the board id is `isp<did>` for a partition or `isd<did>` for a shelf. A
  shelf drawn between two others leaves the ids, and so the joint settings (`c.cnc.joints`), of the rest unchanged.
- The shelves of a space are `iss<space id>_<n>`.

## The engine

`spaceCompile(c, bx, cav, t)` walks the tree once the cavity of `buildBox` is known. It returns the construction's
inner boards and fronts:

- `inner`: partitions with `z0` / `z1` (between two shelves), and shelves with `x0` / `x1` (from board to board);
- `fronts`: a `rect`, which is the opening by its edges;
- `rails`.

Everything after that is the engine's own work for any construction: contacts found by geometry, connectors, pins,
hinges, runners, drawer boxes, edges and programs. What had to change, all of it inactive without `c.box.space`:

- a partition may stand between two shelves, and the compartments of the old model count only the full-height ones;
- a shelf may span between any two vertical boards, and "too close to another shelf" means overlapping in width;
- a front may sit on an opening given by its edges;
- shelf-pin holes go into the vertical board that is at the shelf's height;
- shelves behind an inset door are set back by the door's thickness plus 2 mm;
- hanging rails go to `r.visual.rails` (drawn by the 3-D view, as for a wardrobe) and to the hardware list ("Pakabos
  vamzdis" and its holders).

`r.box.space = { nodes, rails, vars }`: every node with its rectangle in mm, its path, its leaf number (`nr`, the
"erdvė N" of the warnings) and, for a split, its dividers.

Warnings, each in the cabinet's issues:

- a formula that does not read;
- parts that do not add up to the space;
- a space under 60 mm (it is left empty);
- shelves that do not fit.

`E.spaceExpr` / `E.spaceVars` are exported for the editor's checks.

## Tests

- `python3 tools/patched_engine.py` writes the engine the way the page runs it (lib plus every patch) to
  `scratch/engine/engine.js`, and `room.js` / `drawings.js` beside it. `test/run_all.py` runs the geometry, hole, drawer,
  English, room and sheet checks on these three (the engine as shipped), not only on the untouched live engine.
- `node test/engine/space_check.js scratch/engine/engine.js` (via `tools/jsrun.py`) builds 1500 random trees. They
  cover:
  - splits both ways, `*`, `2*`, mm, %, formulas and a variable;
  - divider ids and types;
  - doors and drawers of every runner type, overlay and inset;
  - shelves and rails.

  It checks that:
  - the spaces and the boards fill the inside;
  - every partition of the tree is a part, and every door or drawer space has its fronts;
  - no parts overlap, and everything is inside the outline;
  - every edge bore meets a face hole and every face hole an edge bore, and every seam point is drilled;
  - runner marks are level on both sides, and hinge plates sit by their cups;
  - rails are inside their space and in the hardware;
  - programs are clean;
  - 300 mm wider gives the same parts with every fixed size kept.

  `test/run_all.py` runs it, and `box_check.js` and `compare_ref.js` still pass on the patched engine.
- `test/ui/spaces_test.py` drives the real page with the mouse (64 checks).

## Fittings first, then joints, then pins

A construction's boards are drilled in this order: the fronts' fittings, then the joints, then the shelf pins.

- **Fittings.** Runner marks and hinge-plate marks sit where the fittings need them.
- **Joints.** A set of connectors that would meet a mark moves along its seam in 8 mm steps. The note for it is an
  *info*, not a warning.
- **Pins.** A shelf pin moves 10 or 20 mm round a connector.

Before, a mark that met a connector was left out with a warning. A common case was the lowest drawer on a board that a
side stands on: the cam housing is 34 mm up, the runner line 37 mm.

A door's hinge plate keeps clear of the adjustable shelves beside it and of their pins, as on the cabinets. The plate
takes ±23 mm on the board, 18–62 mm behind the front edge. The hinge moves to the nearest free place, up to 200 mm away,
inside the door and with its cups apart.

A TANDEMBOX C or D box counts its 16 mm base under the chipboard back when it is picked for the free height: D is
9 + 16 + 199 = 224 mm, Blum's D height. Before, a D box in a 213 mm opening reached into the board above.

`test/engine/space_check.js` and `box_fronts_check.js` find none of these now.

## Machine limits

- **18 mm back on a wide box.** A box over 900 mm wide with an 18 mm back "over everything" would get confirmat holes
  in the long edges of its top and bottom. The machine cannot drill those (only Ø8 in a long edge, and a part over 900 mm
  cannot be turned). So a joint nobody chose whose bores land in a part's long edge over 900 mm takes cam locks (dowels
  on boards under 17 mm) from the start (`joint_patches.py`, `test/engine/drill_check.js`: 1200 wide, 1728 tall, 16 mm).
  Confirmats chosen by hand there stay an error, which holds production back, with one click that puts cam locks
  (dowels under 17 mm) on just those joints (`eng.longEdge`, `nvcfix boxjt`, `src/ui/10-checks.js`; `checks_test.py`
  builds a 1200 mm box both ways). The presets use a 3 mm back.

## Next

These follow the plan in the parametric demo (https://claude.ai/artifact/RcevVawbk3LkEfuKiBcj2h):

- named templates with inputs (a saved tree plus its variables);
- board outlines (slant, notch, curve);
- rules (for example: drawers over 600 mm wide get a centre runner);
- rails drawn in the 3-D view's joint and edge modes.
