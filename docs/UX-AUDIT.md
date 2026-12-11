# The first ten minutes — UX audit and what was changed (December 2026)

The audited build: app.dedesbaldai.lt/builder (3 Dec), signed out, fresh browser, at 1440 / 1280 / 1024 / 390 px.
A person who knows cabinets but has never opened the builder: new project → first drawer cabinet → the CNC files.

## What stopped them

1. **The first cabinet arrived with six blockers.** Four empty required fields (carcass and front board, both edge
   bands) and two confirmations, before anything was touched. An empty project already showed a red "1 klaida".
2. **The material fields offered nothing.** In a fresh browser the settings lists are empty; the suggestions held only
   this project's names — none, for the first cabinet.
3. **"Toliau →" skipped the design itself.** It went to the next topic *with an issue*: Dydis → Jungtys → Medžiagos →
   Patikra. Vidus (drawers, doors, shelves) was never shown on the guided road.
4. **A preset cabinet was called by its type.** "Stalčių spintelė" became "Pastatoma"; two base cabinets read the same.
5. **Words that read two ways.** "2 patvirtinti" reads as "2 confirmed". The stage tabs counted different things
   (cabinets, problems, parts).
6. **Two "Priekis" buttons**: the 3D / front switch and the 3-D camera's front angle.
7. **Old builder words**: "Baldų skirtuke", "(spintelės 1 žingsnis)".
8. **Gamyba's blocking list had no way to the fix** — every fix went through the check stage.
9. **At 1024 px** the invisible "✓ išsaugota" took the project name's width: the name showed as "V…".

## What changed

| # | Change | Where |
|---|---|---|
| 1 | The first cabinet of a project takes the boards and edge banding of the project edited last in this browser (a toast says which). Later cabinets already took the previous cabinet's. Nothing is invented: with no earlier project the fields stay empty. | `20-home.js` `nvhCarryMats` |
| 2 | The material / edge / worktop suggestions (and the shared catalogue's "savo" list) also hold every name used in this browser's projects. | `70-firstrun.js` `listOpts`, `68-kainynas.js` |
| 3 | "Toliau →" walks every topic a cabinet is made of, in order; Priedai and Gręžimas only when something is open there. Medžiagos now comes before Jungtys / Kraštai. After the last topic: the next cabinet with something open, else **Patikra** (the layout is optional). | `30-editor.js` `nveNext`, `31-topics.js` |
| 4 | Opening Vidus shows the drawing (Brėžinys): sections are clicked and dragged there. | `00-core.js` |
| 5 | A preset cabinet is *shown* as "Stalčių spintelė" (`c.nvPre`, `nvCabName`). **`c.name` stays empty**: it goes into the CNC file names, and they must not change. The name field says so. | `00-core.js`, `20-home.js`, `30-editor.js` |
| 6 | "laukia patvirtinimo"; an empty project's status is "Pradėkite nuo spintelės", not an error; the stage tabs count only problems. | `00-core.js`, `30-editor.js`, `40-room.js` |
| 7 | The switch is "3D \| Brėžinys"; the camera angles are "Iš priekio · Kampu · Iš apačios · Iš galo". | `30-editor.js`, `48-view3.js` |
| 8 | Old words replaced in the live texts at start-up. Versijos / Nustatymai labelled on wide screens. Topic labels no longer cut ("Medžiag…"). Išdėstymas marked "neprivaloma". | `70-firstrun.js/.css`, `00-core.js` |
| 9 | Every blocking line on Gamyba has its own button (Peržiūrėti sujungimus / Taisyti →). | `60-make.js` |
| 10 | "✓ išsaugota šiame kompiuteryje / debesyje" floats under the name instead of taking its width. | `00-core.js`, `70-firstrun.css` |

## Second pass — the mockup built in (same day)

| Change | Where |
|---|---|
| **Materials chosen with the project**: the new-project card asks for carcass, fronts and both edge bands, filled in from the last project. Kept with the project (`S.proj.nvMats`); the first cabinet takes them. Medžiagos has "Visam projektui — Taikyti visoms spintelėms". | `70-firstrun.js`, `20-home.js` |
| **One Peržiūra step** right after Medžiagos: joints and edges each with "Rodyti modelyje" (shown on the 3-D model without leaving the step), "Ką tikrinti?", and "Peržiūrėjau ir tvirtinu", which opens only after looking. Every "review the joints / edges" button (under the picture, Patikra, Gamyba) leads there. Jungtys and Kraštai stay as optional topics for changing them. | `31-topics.js`, `49-joints.js`, `49-ktopic.js`, `50-check.js`, `30-editor.js`, `70-firstrun.js` |
| **The road** is Dydis → Vidus → Korpusas → Medžiagos → Peržiūra; the optional topics sit under a line in the rail. | `30-editor.js` |
| **"Rodyti ▾"**: dimensions, hardware, handles, Kraštai / Jungtys, the front style and the camera angles in one menu; the toolbar keeps Surinkta / Be fasadų, Braižyti and Išplėsti. | `48-view3.js` |
| **First-cabinet checklist** "Pirmoji spintelė · 2 iš 5", gone after the first cabinet is ready (or ✕). | `70-firstrun.js` |
| **"↺ Kaip praeitą kartą"** at the top of the cabinet picker. | `70-firstrun.js` |
| Messages top right, never catching a click. | `70-firstrun.css` |

Not built from the mockup: the inspector beside the drawing under 1200 px (C5), neutral "Liko" for empty required fields (Q5),
the cloud chip in the header (Q6, `cloud.js`). "Paruošta gamybai" with the ZIP already existed.

Test: `test/ui/firstrun_test.py`; `conn_test.py` and `gate_test.py` follow Peržiūra (gate now passes in full).

## Not changed, on purpose

- **Missing materials stay errors.** They do stop production; (1) and (2) remove the cause instead of softening the
  message.
- **3D stays the main view** (a deliberate choice in `00-core.js`); only Vidus opens on the drawing.
- **The floating "☁ Prisijungti" chip** belongs to the site's `cloud.js` (the app repository), not to this one.
  Moving it into the top bar is a change there.
- **Joints and edges stay two confirmations.** Merging them into one review step is a larger change to
  `49-joints.js` / `49-ktopic.js` and the gate; worth doing next.
