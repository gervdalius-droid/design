// English mode: every engine / program / project warning must come out without Lithuanian left in it.
// usage: node test/warn_en_check.js engine.js [runs]
const fs = require('fs'), path = require('path');
const E = require(process.argv[2]);
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');   // the built page (builder2: test/engine/ → the repository root)
const a = html.indexOf('var WARN_EN = '), b = html.indexOf('function hingeLabel(v)');
const S = { lang:'en' };
const wTxt = new Function('S', html.slice(a, b) + '; return wTxt;')(S);
// random cabinets and constructions: the generators of fuzz_check.js
const fz = fs.readFileSync(path.join(__dirname, 'fuzz_check.js'), 'utf8');
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const pick = a2 => a2[Math.floor(rnd() * a2.length)];
const gen = new Function('E', 'rnd', 'pick', fz.slice(fz.indexOf('const weird'), fz.indexOf('function cab()')).replace('const fin', 'var fin') + fz.slice(fz.indexOf('function cab()'), fz.indexOf('const N =')) + '; return { cab, boxc };')(E, rnd, pick);
const LT = /[ąčęėįšųūžĄČĘĖĮŠŲŪŽ]|\b(ir|su|nėra|yra|nuo|už|kad|arba|tik|mm aukštyje|patikrinkite|praleista|nepridėt\w*|jungt\w*|lentyn\w*|skyl\w*|plokšt\w*|dugn\w*|šon\w*|bėgel\w*|stalč\w*|fasad\w*|lankst\w*|kraš\w*|vietos|anga|angos|netinkami|matmenys|tarp|netelpa|telpa|netinka|tinka|imamas|kertasi|kliūna|pagal|kai|iki|reikia|negalima|nepavyko|sumažinkite|padidinkite|tikslinkite|neaiški|laikoma|kiti|eskizas|papildoma|juosta|kampas|durys|sekcija|kolona|pertvara|dugnas|viršus|nugara|kairė|dešinė|priekis)\b/
const KEEP = /DTC PASLĖPTI|KT\. PASLĖPTO MONTAVIMO|BE FURNITŪROS|KRAŠTAS|BE MEDŽIAGOS|GUOLINIAI|KULKINIAI|SONAS|STALC|DUGNAS|PRIEKIS|GALAS|NUGARA|VIRSUS|LENTYNA|PERTVARA|FASADAS|DURYS|STALVIRSIS|PLAUSAS|KAIRE|DESINE/g;
const seen = {}; let bad = 0, total = 0;
function check(w) {
  total++; const en = wTxt(w), probe = en.replace(KEEP, '').replace(/“[^”]*”/g, '""');
  const m = LT.exec(probe);
  if (m) { const k = w.replace(/[\d.,]+/g, '#').slice(0, 90); if (!seen[k]) { seen[k] = 1; bad++; console.log('LT LEFT [' + m[0] + ']\n  lt: ' + w + '\n  en: ' + en); } }
}
const N = +process.argv[3] || 3000;
for (let run = 0; run < N; run++) {
  const c = rnd() < 0.7 ? gen.cab() : gen.boxc(); let r;
  if (c.kind === 'box' && rnd() < 0.5) {   // a rounded end (round_patches.py): its own warnings, now and then its open side switched off
    c.box = c.box || {}; c.box.round = { side:pick(['L', 'R']), r:pick(['', 10, 60, 150, 5000]) };
    if (c.box.boards && rnd() < 0.6) ['front', c.box.round.side === 'L' ? 'left' : 'right'].forEach(id => { if (c.box.boards[id]) c.box.boards[id].on = false; });
  }
  try { r = E.buildCabinet(c, 0, 'P'); } catch (e) { continue; }
  (r.warnings || []).forEach(check);
  r.panels.forEach(p => { try { E.programs(p).warnings.forEach(check); } catch (e) {} });
}
['„1-STALVIRSIS“ kampe susiduria su „2-STALVIRSIS“ — sutrumpintas 38 mm (pradžioje), patikrinkite sujungimą', '„1-STALVIRSIS-1-2“: stalviršis 4300 mm ilgesnis nei 4100 — patikrinkite plokštės ilgį arba numatykite sujungimą',
 '„1-DETALE“: papildoma detalė be ilgio ar pločio — nepridėta, įrašykite matmenis', '„2-X“: kiekis 0 — nepridėta', 'Spintelė 1 „A“: 1-DUGNAS turi 3 programas — etiketėje telpa 2 QR, A, B paleiskite pagal sąrašą',
 '„1-X“: medžiaga nenurodyta — pažymėta „BE MEDŽIAGOS“'].forEach(check);
// the rare ones the random cabinets do not reach: Blum boxes and lifts, typed hinges, sketches, extra boards, LED grooves,
// formulas, inner drawers, milling limits (the engine's own sentences, labels as the engine writes them)
['stalčius 1.1: TANDEMBOX D (galas 199 mm) netelpa — imamas M', 'stalčius 1.1: TANDEMBOX M (galas 84 mm) netelpa — per žemas fasadas',
 'stalčius 1.1: TANDEMBOX dugnas pjaunamas iš 16 mm plokštės, korpusas 18 mm — nurodykite stalčių dugno / galo medžiagą (16 mm)',
 'fasadas 396×140: per žemas LEGRABOX tvirtinimo skylei 150 mm — praleista', 'fasadas 396×140: per žemas MERIVOBOX tvirtinimo skylei 150 mm — praleista', 'fasadas 396×140: per žemas TANDEMBOX tvirtinimo skylei 150 mm — praleista',
 'matomas kairys šonas: dugnas prie jo tvirtinamas ekscentrikais (konfirmatų galvutės matytųsi šono išorėje)', 'erdvė 34 mm pločio — per siaura, patikrinkite dydžius',
 '„1-STALVIRSIS“ kampe susiduria su „2-STALVIRSIS“ — sutrumpintas 600 mm (pradžioje), patikrinkite sujungimą',
 'sekcija 1: AVENTOS HK top tinka spintelės aukščiui 300–600 mm, yra 720', 'sekcija 1: AVENTOS HF top — galios koeficientas LF 2300 (KH 720 × 9 kg) už Blum ribų — tikslinkite',
 'sekcija 1: AVENTOS HL top mechanizmas šiam aukščiui (720) — tikslinkite Blum konfigūratoriuje', 'AVENTOS HK top mechanizmo žymės pagal Blum konfigūratorių — patikrinkite su šablonu', 'AVENTOS HK top mechanizmo žymės pagal Blum konfigūratorių',
 '1-SONAS: kiaurai frezuojama paliekant 0.5 mm — išlaužkite rankomis', 'nugara dengia dugną tik kai dugnas tarp šonų ir per visą gylį — nugara stovi ant dugno',
 'fasadai gali nusileisti tik 0 mm žemiau dugno', 'sekcija 2: vidiniai stalčiai užima vietą lankstams — sumažinkite jų skaičių',
 'durys 397×700: įrašytas lankstas per arti dugno / viršaus — plokštelė patenka po plokšte, patikrinkite', 'durys 1: įrašytas lankstas kertasi — 100 mm, 600 mm; pakeiskite lankstų vietas',
 'sekcija 1.2: tarpinei vidiniams stalčiams nėra vietos tarp lankstų — nepridėta', 'cokolis netelpa su nurodytais tarpais', 'papildoma plokštė „LENTA“: be ilgio ar pločio — nepridėta',
 'papildoma plokštė „LENTA“: kertasi su LENTYNA1 — patikrinkite padėtį', 'papildoma plokštė „LENTA“: prie plonos plokštės (8 mm) jungčių negręžiama', 'papildoma plokštė „LENTA“ – SONAS: skylė tik 4.5 mm nuo krašto — gali išlūžti, patikrinkite',
 'papildoma plokštė „LENTA“ – SONAS: jungtis 120 mm kliūna kitas skyles — praleista', 'papildoma plokštė „LENTA“: nesiremia į jokią plokštę — jungčių nėra; patikrinkite X / Y / Z', 'papildomos plokštės su jungtimis — naujos jungtys, patikrinkite pirmą gaminį',
 '1-SONAS eskizas #1: išeina daugiau nei 2 mm už detalės — NEPROGRAMUOTA', 'P_1_A_SONAS: skylė 2: skylės centras už detalės — NEPROGRAMUOTA', '1-SONAS eskizas #2: gręžti galima tik apskritimą — NEPROGRAMUOTA',
 '1-SONAS eskizas #2: ø12 grąžto nėra (5, 8, 10, 15, 35) — rinkitės frezavimą', '1-SONAS eskizas #2: gylis sumažintas iki 17.5 mm (frezuojant paliekama 0.5 mm)', '1-SONAS eskizas #2: linija neuždara — frezuoti iš vidaus / išorės ar kišenę galima tik uždarą kontūrą',
 '1-SONAS eskizas #2: kontūras per mažas frezai ø8 — NEPROGRAMUOTA', '1-SONAS eskizas #2: kontūras vietomis siauresnis už frezą ø8 — NEPROGRAMUOTA', '1-SONAS eskizas #2: visa operacija už detalės — NEPROGRAMUOTA', '1-SONAS eskizas #2: kontūro nepavyko apeiti — NEPROGRAMUOTA', '1-SONAS eskizas #2: plotas per mažas frezai ø8 — NEPROGRAMUOTA',
 'dugnas sutrumpintas iki 300 mm — nugara apačioje prie dugno nepritvirtinama; rinkitės „be nugaros“ arba tvirtinkite kitaip', 'nugaros atitraukimas sumažintas iki 20 mm — spintelė per sekli',
 'sekcija 1: vidinis stalčius už stalčiaus fasado — tik su BLUM TANDEMBOX', 'sekcija 1: vidinis stalčius netelpa už viršutinio fasado (140 mm) — padidinkite jį',
 'sekcija 1: vidiniai stalčiai už durų dar nepalaikomi su „BLUM LEGRABOX“ — tik BLUM TANDEMBOX', 'sekcija 1: telpa tik 2 vidiniai stalčiai M (90 mm kiekvienam) — kiti nepridėti',
 'LED 1: spintelė be pilno viršaus (juostos) — LED griovelis nepadarytas', 'LED 1: nėra detalės LENTYNA — LED griovelis nepadarytas', 'LED 1: griovelio gylis 12 > 10 (paliekama 8 mm) — sumažinta',
 'LED 1: griovelis (40 + 17 mm nuo priekio) netelpa detalėje 50 mm — nepadarytas', 'LED 1: per trumpa detalė uždaram grioveliui — nepadarytas',
 'LED 1: LED griovelis kirto jungčių / furnitūros skyles (VIRSUS) — perkeltas 40 → 60 mm nuo priekio', 'LED 1: LED griovelis kerta jungčių ar furnitūros skyles (VIRSUS), o perkelti nėra kur — pakeiskite jungtis ar LED vietą',
 'kintamasis „a“: neaiški formulė — laikoma 0', 'dydis „W/x“: neaiški formulė — ta dalis dalijasi likusia vieta', 'dalys 600 mm, o vietos 580 mm — paskutinė dalis pritaikyta',
 '2-SONAS: į kitą pusę perkelto ekscentriko lizdas kertasi su kita skyle — patikrinkite arba grąžinkite pusę'].forEach(check);
console.log('warnings checked', total, '· with Lithuanian left', bad); process.exit(bad ? 1 : 0);
