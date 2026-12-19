/* 35-zkitchen.js — the cabinet library sized as Dėdės Baldai builds kitchens (Dec 2026):
   standing cabinets 780 high on 100 mm legs (880 with the legs; the worktop, 10–40 mm, on top), carcass 555 deep; tall units 560 deep;
   hanging cabinets 330 deep with the front (carcass 312 + 18 front). New presets: a cutlery cabinet (2 drawers, an inner drawer
   behind the upper front), blind corner cabinets — standing and hanging, left and right (engine: kitchen_patches.py). */
var KIT = { baseH: 780, legH: 100, baseD: 555, tallD: 560, wallDTotal: 330 };
function kitWallD() { return KIT.wallDTotal - 18; }   // the carcass of a hanging cabinet: 330 with its 18 mm front
PRESETS.forEach(function (p) {
  if (p.robe || p.panel || p.box) return;
  if (p.type === 'PASTATOMOS') { p.H = KIT.baseH; p.D = KIT.baseD; }
  else if (p.type === 'PAKABINAMOS') p.D = kitWallD();
  else if (p.type === 'ŪKINĖ') p.D = KIT.tallD;   // tall units: their own carcass depth
});
var nvkNew = newCabinet;
newCabinet = function (type) {   // a cabinet started from scratch gets the same sizes
  var c = nvkNew.apply(this, arguments), ty = c.type;
  if (ty === 'PASTATOMOS') { c.H = KIT.baseH; c.D = KIT.baseD; c.legH = KIT.legH; }
  else if (ty === 'PAKABINAMOS') c.D = kitWallD();
  else if (ty === 'ŪKINĖ') { c.D = KIT.tallD; c.legH = KIT.legH; }
  return c;
};
T.lt.pCutlery = 'Stalčiai su įrankių stalčiumi'; T.en.pCutlery = 'Drawers with a cutlery drawer';
T.lt.pCornerL = 'Kampinė, aklas kairėje'; T.en.pCornerL = 'Corner, blind on the left';
T.lt.pCornerR = 'Kampinė, aklas dešinėje'; T.en.pCornerR = 'Corner, blind on the right';
T.lt.pWallCornerL = 'Pakabinama kampinė, aklas kairėje'; T.en.pWallCornerL = 'Wall corner, blind on the left';
T.lt.pWallCornerR = 'Pakabinama kampinė, aklas dešinėje'; T.en.pWallCornerR = 'Wall corner, blind on the right';
var nvkBase = PRESETS.length;
[ { k: 'pCutlery', type: 'PASTATOMOS', W: 600, H: KIT.baseH, D: KIT.baseD, secs: [['drawers', { fill: true, nDrawers: 2, hw: 'BLUM TANDEMBOX', rail: 500, innerDrawers: 1, innerType: 'M' }]] },
  { k: 'pCornerL', type: 'PASTATOMOS', W: 1200, H: KIT.baseH, D: KIT.baseD, secs: [['doors', { fill: true, nDoors: 1, shelves: 1, blindSide: 'L', blindW: 597, blindFix: 200, blindTop: 100 }]] },
  { k: 'pCornerR', type: 'PASTATOMOS', W: 1200, H: KIT.baseH, D: KIT.baseD, secs: [['doors', { fill: true, nDoors: 1, shelves: 1, blindSide: 'R', blindW: 597, blindFix: 200, blindTop: 100 }]] },
  { k: 'pWallCornerL', type: 'PAKABINAMOS', W: 900, H: 720, D: kitWallD(), secs: [['doors', { fill: true, nDoors: 1, shelves: 2, blindSide: 'L', blindW: 327, blindFix: 200 }]] },
  { k: 'pWallCornerR', type: 'PAKABINAMOS', W: 900, H: 720, D: kitWallD(), secs: [['doors', { fill: true, nDoors: 1, shelves: 2, blindSide: 'R', blindW: 327, blindFix: 200 }]] }
].forEach(function (p) { PRESETS.push(p); });
var nvkFrom = fromPreset;
fromPreset = function (pr) {
  var c = nvkFrom(pr);
  if (pr.type === 'PASTATOMOS' || pr.type === 'ŪKINĖ') c.legH = KIT.legH;
  if (pr.k === 'pCutlery') c.name = L('Stalčiai + įrankiai', 'Drawers + cutlery');
  if (/^p(Wall)?Corner/.test(pr.k)) c.name = L('Kampinė', 'Corner');
  return c;
};
/* the chooser: the cutlery and corner cabinets with the base ones, the hanging corners with the wall ones */
(function () {
  var by = function (k) { for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].k === k) return i; return -1; };
  var base = NVH_GROUPS.filter(function (g) { return g.en === 'Base'; })[0], wall = NVH_GROUPS.filter(function (g) { return g.en === 'Wall'; })[0];
  if (base) base.ids = base.ids.concat([by('pCutlery'), by('pCornerL'), by('pCornerR')]);
  if (wall) wall.ids = wall.ids.concat([by('pWallCornerL'), by('pWallCornerR')]);
  void nvkBase;
})();
Object.assign(NVH_DESC, {
  pCutlery: ['Du stalčiai, už viršutinio fasado — vidinis stalčius įrankiams.', 'Two drawers; behind the upper front an inner drawer for cutlery.'],
  pCornerL: ['Aklas kampas kairėje: korpuso plokštė karkaso plokštumoje + fiksuotas 200 fasadas, durys ant jo (vienos plokštumos lankstai), viršuje juosta.', 'Blind corner on the left: a carcass board in the carcass plane + a fixed 200 front, the door hung on it (in-line hinges), a strip on top.'],
  pCornerR: ['Aklas kampas dešinėje: korpuso plokštė karkaso plokštumoje + fiksuotas 200 fasadas, durys ant jo (vienos plokštumos lankstai), viršuje juosta.', 'Blind corner on the right: a carcass board in the carcass plane + a fixed 200 front, the door hung on it (in-line hinges), a strip on top.'],
  pWallCornerL: ['Pakabinama, aklas kampas kairėje: korpuso plokštė + fiksuotas 200 fasadas, durys ant jo.', 'Hanging, blind corner on the left: a carcass board + a fixed 200 front, the door hung on it.'],
  pWallCornerR: ['Pakabinama, aklas kampas dešinėje: korpuso plokštė + fiksuotas 200 fasadas, durys ant jo.', 'Hanging, blind corner on the right: a carcass board + a fixed 200 front, the door hung on it.']
});
