# STEP download (Gamyba → Atskiri failai → 3D modelis)

`src/lib/step.js` (`DBStep`) writes the whole project as one AP214 file in mm, Z up: project → cabinet → board, each board an exact solid
with its holes, grooves and cut-outs, named as on the drawings, in the material's colour. `src/ui/61-step.js` feeds it from
`S._info` (the engine's own parts), so it can never differ from the programs. Worktops are the pieces of the cutting list
(`step_patches.py` adds where they lie). Doors and drawers closed. **Not in it:** hinges, runners, handles, appliances, hand work
(mitres, slopes), list-only extras without a place. Rounded outlines are many-sided. A hole that cannot be shown is counted and said in a message.
The same `step.js` and `61-step.js` are embedded in worxmax's `builder/index.html`: change both together.

Tests: `test/engine/step_check.js` (also by hand-worked volumes), `test/engine/step_occ.py` / `step_occ2.py` (FreeCAD: valid, same volume as cut
there, every hole on the right face, no overlaps), `test/ui/step_test.py`.
