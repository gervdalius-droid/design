# Plain assembly drawings (Brėžiniai → "Paprasti surinkimui")

The owner's template (v5), one A4 landscape sheet per cabinet in the order of the work, after the overview: the first sheet is the plan of the room
and a 3D picture of every wall, then each wall with its fronts and its inside (real colours, red sizes, opening signs and notes). Cabinet numbers
never stand on the cabinets: under those on the floor, over (or under, beside) those that hang (`codeSpots`).

- `src/lib/asmdraw.js` — the sheets (`DBAsm.sheets`), the materials (`DBAsm.prepare(S.proj.look)`): photos and colours on the boards,
  an arrow only where the photo has a clear grain (measured; a photo lying on its side is turned).
- `src/lib/fitpics.js` — what the fittings look like (`FitPics`, pictures from 3D models); MADE in `furniture-ai/tools/fitpics`, change it there.
- `src/lib/workshop_sheets.js` — the fittings' names, the hand work, the parts' names (`WorkshopSheets.kit`) and the check that every
  part is on exactly one sheet (`WorkshopSheets.check`; a missing part is named above the sheets).
- `src/ui/60-make.js` — `nvmSimple()`, its own A4 PDF `nvplPdf()`.
- All three `src/lib` files are the same as in ai.ngineer (`furniture-ai/skills/kitchen-builder/scripts/`): change them in both places, and in worxmax's `builder/index.html`.
- The ZIP and ShopFlow's handoff carry this set (`nvplWork()`); the A3 assembly drawings go instead when a sheet fails or a part would be
  on no sheet. ai.ngineer's export replaces `DBDraw.sheets`: then its own sheets are used. Gamyba's own PDF button (NVA.mpdf) gives the same set.
- For ShopFlow's assembly station (scanned panel = orange): `data-p` on every board's shape, `<g class="ps-bl" data-ps>` on the numbers,
  `<g data-ps>` + `rect.ps-bg` on the list lines (this exact form is also what the parts check counts). A photo lies UNDER the shape, never
  inside the group, or it would cover the orange. The photos in the handoff are light (`selfContained(svg, true)`).
- Test: `test/ui/simple_test.py`.
