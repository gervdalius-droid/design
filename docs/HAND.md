# Rankiniai darbai — designer extras made by hand

Interior designers' sheets ask for things the CNC does not make: solid-wood handles, shaker and milled profiles, 45° mitres
(cut on the saw), slopes, socket and light cut-outs, panelling, glass and mirror fronts. **Workshop rule: these are hand work.**
They are shown on the drawings, in the part list and in every file, and they never become extra CNC programs.

Engine: `hand_patches.py` (`handWork(c, r)` runs on every cabinet in `api.buildCabinet`). Test: `test/engine/hand_check.js`.

| Input | What comes out |
|---|---|
| `c.hand = [{ what, qty, unit, part, buy }]` | a hardware-list row `Rankinis darbas: <what>` (with `buy:true` the item as it is — a bought hanging rail, a socket) (cabinet sheets, CSV, reportlist, prices); with `part` (name, short name or role, e.g. `KAIRE`) a note `RANKINIS DARBAS: …` on those parts; a warning when no part matches |
| `c.grip.type = 'wood'` | solid-wood L profile 30×20×10 on each front's opening edge, **20 mm** between fronts (`R.grip.wood`); drawers and flaps the full width, doors the opening edge (tall doors 900 mm about 1050 above the floor, or `c.grip.C`); a note on each front, a `Rankinis darbas: masyvo L rankena … L=…` row; no marks, no programs; drawn in 3-D in wood; on free constructions (`c.kind` box) too, per front |
| a front whose material says `VEIDROD`, `STIKL`, `MIRROR` or `GLASS` | `p.noCnc` — no program; a row `Užsakyti: <material> fasadas rėmelyje W×H`; a note; a warning to check the hinges with the frame supplier |
| `c.hang === true` on a floor unit (not `PAKABINAMOS`) | `Tvirtinimo kampai (pakabinamam baldui)` ×2, ×3 over 900 mm (`R.hang`) |

## Skydų siena (panel wall)

A panelled wall or headboard (interior designers' sheets K, A1, children's rooms). New cabinet → *Laisvas modeliavimas* →
**Skydų siena**, or `E.panelWall({ name, W, H, T, joint, cols, rows, mat, edge, mitre:{L,R,T,B}, cuts:[{what,x,z,w,h}] })`.
- `cols` / `rows`: a number (equal panels) or sizes (the last one takes what is left); rows from the floor up; `joint` 20 mm
  by default (`R.panelWall.joint`), 0 = butt.
- It is a free model (`c.kind` box) of front-material boards across the wall; `c.panelWall` keeps the settings and the
  topic *Skydų siena* (`src/ui/76-panelwall.js`) rebuilds the panels when a field changes. One material: carcass = front.
- Cut-outs are drawn on the panel they lie in (shape step `cut`); one over a joint is warned about and only listed.
- `panelWallWork` (in `handWork`): every panel `noCnc`, note "klijuojama ant sienos" + its mitres and cut-outs; rows
  *Rankinis darbas: skydai klijuojami ant sienos*, *45° nuožula pjūklu*, *išpjova — …*, and *Montažiniai klijai* (1 tube per
  `R.panelWall.glueM2` m²). Joint warnings of a free model are dropped (glued, not joined).
- Tests: `test/engine/hand_check.js` §8, `test/ui/panelwall_test.py`.

## Loose boards: called by their own name (`name_patches.py`)
An extra board with joints "none" (a plinth, the wall panel over the worktop, a side panel) has `p.free`: its label is its name —
`1-COKOLIS`, `3-SIENELE` — not `1-PERTVARA`. `p.role`, `p.name`, sizes and programs are as before; boards with joints keep `PERTVARA` / `LENTYNA`.
The plain A4 sheets list such a board once, under *Montuojama vietoje*, and a cabinet's drawing shows only its piece at that cabinet.
`c.hand[].part` also matches without Lithuanian letters ("SIENELĖ" → `…_SIENELE`). Test: `test/engine/hand_check.js`.
