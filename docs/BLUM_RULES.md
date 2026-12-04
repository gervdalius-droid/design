# Blum rules in the builder (Dec 2026)

Source: Blum E-SERVICES **Product Configurator** (signed in as Dėdės Baldai, detailed configuration, cabinet 600 with
18 mm sides → LW 564, NL 500, front 596 × 18, overlays 16) and Blum's *Catalogue and technical manual 2024/2025*
(cabinet profile fixing position tables). Applied at build time by `blum_patches.py` (after build.py's PATCHES).
Raw notes as collected: `docs/blum_rules_notes.md`.

Every box hangs on its **reference line R** = the top of the board under the box (docs/RUNNERS.md). FA = how far the
front stands out past the cabinet side's inner face (side) / below R (bottom).

## Drawer boxes (16 mm chipboard base / back — Blum's cutting lists; the carcass stays 18 mm)

| | screw row | base | back | front fixing Ø10 × 12 (x = dx + FA; y above R) | back screw holes |
|---|---|---|---|---|---|
| TANDEMBOX antaro (M sides) | R + 33 | LW − 75 × NL − 24 | LW − 87 × 84 / 167 / 199 | dx 15.5; 47.5, 79.5 (+207.5 C/D gallery) | D: 9 from ends, 8/40/104/136/168 under the top |
| MERIVOBOX | R + 54 | LW − 51 × NL − 26 | LW − 51 × 60.5 / 83 / 121 / 184 | dx 20.5; 33.5, 65.5 | 11 from ends, 10/42 under the top |
| **LEGRABOX** (new) | R + 38 | LW − 35 × NL − 10 | LW − 38 × N 39 · M 63 · K 101 · C 148 · F 212 | dx 14; N 45.5/61.5 · M,K 51/83 · C 51/83/179 · F 51/83/179/211/243 | 9 from ends; N 19/35 · M 19/51 · K 19/51/83 · C 19/51/115/131 · F 19/51/147/179 above the base |

LEGRABOX space from R: N 80, M 106, K 144, C 193, F 257 (sides 66.5 / 90.5 / 128.5 / 177 / 241). Height field on the drawer
section: auto (highest that fits) or N … F. Part numbers listed: sides 770{h}{NL}2S, front fixing ZF7{h}70E2 (F: ZF7C + ZF7M),
back fixing ZB7{h}000S.

## Cabinet profile screw positions from the cabinet front edge (marks Ø5 × 2)

* TANDEMBOX: NL 270: 19, 37, 115, 133 · 300/350: 19, 37, 133, 165 · 400: 19, 37, 165, 229 · 450: 19, 37, 165, 261 (578, 30 kg);
  NL ≥ 500 kept as the shop's SWOOD pattern 19, 28, 37, 261, 293, 453 (576, 65 kg: 19, 28, 37, 115, 261, 293, (453)).
* MERIVOBOX 450 (40 kg): 270–350: 19, 37, 69, 197, 229 · 400–600: 19, 37, 69, 261, 293.
* LEGRABOX 750 (40 kg): 270: 19, 37, 69, 197 · 300–350: 19, 37, 69, 229, 261 · 400–500: 19, 37, 69, 243, 261, 293 ·
  550–600: + 357 · 650 (753, 70 kg): 19, 28, 37, 69, 243, 261, 293, 357, 453.

## Inner drawers (TANDEMBOX)

Configurator "Vidinis stalčius" M: same base / back; front piece Z31L1036A cut LW − 132 (432 for LW 564) + ZIF.71M0.
Stacking (axis to axis): M 115.5, C 157, D 189; the top one needs 103.5 above its screw row (+21 over the pitch).

## Hinges (CLIP top BLUMOTION 110°, cruciform plate 0 / 3 / 6 / 9 mm)

Boring distance TB (3 … 7) from the door's real overlay FA: full overlay 71B3550 FA = TB + 11 − MD; half overlay
(on a partition) 71B3650 FA = TB + 1.5 − MD; inset 71B3750 FA = TB − 7. Cup Ø35 × 13 at TB + 17.5 from the door edge.
Each door's note names the hinge, TB and plate. `R.hinge.autoTB = false` goes back to the fixed 22.5.

## TANDEM / MOVENTO (wooden drawers — screw rows only; the box stays the shop's)

* TANDEM 560H (30 kg): 250–270: 19, 37, 69, 133 · 285–380: 19, 37, 69, 165, 261 · 400–420: 19, 37, 69, 165, 229 ·
  435–480: 19, 37, 69, 165, 261 · 500–560: 19, 37, 69, 243, 261, 284 · 600: 19, 37, 69, 243, 261, 325.
  (The old single pattern 37 / 165 / 229 is Blum's only for NL 400–420.) Blum drawer: inside width LW − 42 (16 mm sides), NL − 10.
* **MOVENTO** 760H (40 kg, new runner type): 250–270: 19, 37, 69, 197 · 300–350: 19, 37, 69, 261 · 380–600: 19, 37, 69, 243, 261, 293.
  Screw row height: as TANDEM (37) — check on the first drawer.

## AVENTOS lift systems (new door "hinge" choices: AVENTOS HK top / HL top / HF top)

* **HK top** (KH 205–600): side marks 36 below the top panel's underside at 37, 69, 133, 165 from the front edge (4 × Ø4 × 35
  screws); front bracket marks 62 below the top's underside (= 62 + SOB − top gap from the front's top), then +32 ×3, 12.5 + side
  overlay in from each side edge. Mechanism by LF = KH × front weight (incl. 2 handles): 420–1610 22K2300, 930–2800 22K2500,
  1730–5200 22K2700, 3200–9000 22K2900; caps 22K8001, EXPANDO bracket 20S42E1 ×2.
* **HL top** (KH 300–580): side marks 37.5 below the top's underside at 91.5 / 102.5 and 100.5 below at 215.5 / 226.5; front
  bracket marks 203 below the top's underside, +32 ×3 (configurator case KH 400 — check with the template). 22L2500 (SA 390–580),
  lever arm 22L3800, caps 22.8000, 20S42E1 ×2, stabiliser 22Q1076U cut to width.
* **HF top** (KH 480–1200): mechanism by LF (2700–13500 22F2500, 10000–19300 22F2800) and hardware only — the configurator
  failed on HF, so no drilling yet.
* The front weight is estimated (board 700 kg/m³ + 0.4 kg handles); the note on the front shows LF and the mechanism.

## STEP models (Dec 2026)
Downloaded from E-SERVICES → CAD/CAM duomenų paslauga (STEP, simplified LOW) into "blum fittings" on Dalius's Mac; packed by
`python3 -I tools/blumfit_pack.py assets/blumfit_spec.json assets/blumfit.json` (run in the folder of the .step files; needs
cadquery-ocp + shapely) and merged into DBFit at build time (blum_patches.py). Used by the 3-D view (48-view3.js) and the
drawings (drawings.js patches): CLIP top 71B3550 / 71B3650 / 71B3750 chosen per door by its overlay (hingeApp, `d.hA`) with plate
173L6100; LEGRABOX 750.5001S + sides 770N/M/K/C/F5002S; MERIVOBOX 450.5001B + 470M5002S (scaled to N/K/E); MOVENTO 760H5000SU;
AVENTOS HK 22K2700 / HL 22L2500 / HF 22F2500 on the sides under the top (top offsets hk 36, hl 76, hf 44 — by eye, check).
Picture only: holes and programs are unchanged.
