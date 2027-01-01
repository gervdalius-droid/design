# Plain assembly drawings (Brėžiniai → "Paprasti surinkimui")

The owner's template (v5), one A4 landscape sheet per cabinet in the order of the work, after an overview of each wall.

- `src/lib/asmdraw.js` — the sheets (`DBAsm.sheets`), the materials (`DBAsm.prepare(S.proj.look)`): photos and colours on the boards,
  an arrow only where the photo has a clear grain (measured; a photo lying on its side is turned).
- `src/lib/workshop_sheets.js` — the fittings' names, the hand work, the parts' names (`WorkshopSheets.kit`) and the check that every
  part is on exactly one sheet (`WorkshopSheets.check`; a missing part is named above the sheets).
- `src/ui/60-make.js` — `nvmSimple()`, its own A4 PDF `nvplPdf()`.
- Both `src/lib` files are the same as in ai.ngineer (`furniture-ai/skills/kitchen-builder/scripts/`): change them in both places.
- The ZIP and ShopFlow's handoff carry this set (`nvplWork()`); the A3 assembly drawings go instead when a sheet fails or a part would be
  on no sheet. ai.ngineer's export replaces `DBDraw.sheets`: then its own sheets are used. Gamyba's own PDF button (NVA.mpdf) gives the same set.
- For ShopFlow's assembly station (scanned panel = orange): `data-p` on every board's shape, `<g class="ps-bl" data-ps>` on the numbers,
  `<g data-ps>` + `rect.ps-bg` on the list lines (this exact form is also what the parts check counts). A photo lies UNDER the shape, never
  inside the group, or it would cover the orange. The photos in the handoff are light (`selfContained(svg, true)`).
- Test: `test/ui/simple_test.py`.
