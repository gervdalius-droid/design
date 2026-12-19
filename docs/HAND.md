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
