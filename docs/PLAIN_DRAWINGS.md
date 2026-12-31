# Plain assembly drawings (Brėžiniai → "Paprasti surinkimui")

The owner's template (v5), one A4 landscape sheet per cabinet in the order of the work, after an overview of each wall.

- `src/lib/asmdraw.js` — the sheets (`DBAsm.sheets`), the materials (`DBAsm.prepare(S.proj.look)`): photos and colours on the boards,
  an arrow only where the photo has a clear grain (measured; a photo lying on its side is turned).
- `src/lib/workshop_sheets.js` — the fittings' names, the hand work, the parts' names (`WorkshopSheets.kit`) and the check that every
  part is on exactly one sheet (`WorkshopSheets.check`; a missing part is named above the sheets).
- `src/ui/60-make.js` — `nvmSimple()`, its own A4 PDF `nvplPdf()`.
- Both `src/lib` files are the same as in ai.ngineer (`furniture-ai/skills/kitchen-builder/scripts/`): change them in both places.
- The assembly drawings, the part drawings, the ZIP and ShopFlow's handoff do not use this set.
- Test: `test/ui/simple_test.py`.
