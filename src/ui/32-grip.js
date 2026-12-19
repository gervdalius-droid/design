/* 32-grip.js — the cabinet's handles (grip_patches.py does the work in the engine):
     c.grip = { type:'bar' | 'push' | 'edge' | 'gola', C, off, top, mat }   — none: as before, a handle only drawn when "Rankenos" is ticked
   bar  — a handle screwed on: its two screw places marked on the front's back (C = hole spacing; empty: by the front's size)
   push — push to open: TIP-ON in the hardware, hinges without a spring
   edge — GTV HEXA on the front's edge, 4 mm between fronts, its screws marked `off` mm from the edge on the back
   gola — VELLO L / C profiles: 30 mm between fronts over each other, 35 mm under the top (L); the sides milled for the profiles;
          mat 'board' — the channel's back from the front board instead of aluminium; v — one vertical channel from the front board at the side vSide ('L' / 'R')
   "Visoms projekto spintelėms" copies the choice to every cabinet with fronts and keeps it for new ones (S.proj.gripDef). */
var NVG_TYPES = function () { return [['', L('Nepasirinkta', 'Not chosen')], ['bar', L('Prisukama', 'Screwed on')], ['push', 'Push to open'], ['edge', L('Ant krašto (HEXA)', 'On the edge (HEXA)')], ['wood', L('Medžio L profilis', 'Wooden L profile')], ['gola', L('VELLO profilis', 'VELLO profile')]]; };
function nvgHas(c) { return !!c && !c.kind && !c.dishwasher && typeof nvtHasFront === 'function' && nvtHasFront(c); }
function nvgNote(ty) {
  return ty === 'bar' ? L('Rankenos varžtų vietos pažymimos fasado galinėje pusėje (Ø5 × 2): stalčiuose — per vidurį (aukštesniuose 50 mm nuo viršaus), duryse — 40 mm nuo atidarymo krašto, apatinėse viršuje, pakabinamose apačioje, aukštose ~1050 mm nuo grindų.',
      'The handle\'s screw places are marked on the front\'s back (Ø5 × 2): drawers — in the middle (taller ones 50 mm below the top), doors — 40 mm from the opening edge, at the top on base units, at the bottom on wall units, ~1050 mm above the floor on tall ones.')
    : ty === 'push' ? L('Be rankenų: furnitūroje — TIP-ON (durims, stalčiams), duris kabinkite ant lankstų be spyruoklės.', 'No handles: TIP-ON in the hardware (doors, drawers); hang the doors on hinges without a spring.')
    : ty === 'edge' ? L('GTV HEXA ant fasado krašto: tarpai tarp fasadų 4 mm. Stalčiuose — viršutiniame krašte per vidurį, duryse — viršuje prie atidarymo krašto (pakabinamose apačioje, aukštose — atidarymo krašte). Varžtų vietos pažymimos galinėje pusėje.',
      'GTV HEXA on the front\'s edge: 4 mm between fronts. Drawers — on the top edge in the middle, doors — at the top by the opening edge (wall units at the bottom, tall ones on the opening edge). The screw places are marked on the back.')
    : ty === 'golaV' ? L('VELLO be rankenų: vienas vertikalus kanalas spintelės šone, iš fasado plokštės — kaip aukštoje UKINE_SALD_GOLA_MED.', 'VELLO handleless: one vertical channel at the cabinet\'s side, from the front board — as the tall UKINE_SALD_GOLA_MED.')
    : ty === 'wood' ? L('Masyvo medžio L profilis (30 × 20 × 10) klijuojamas ant fasado atidaromo krašto rankomis — tarpai tarp fasadų 20 mm. Stalčiuose ir atverčiamuose — per visą plotį, duryse — atidarymo krašte (aukštose 900 mm apie 1050 nuo grindų). CNC programų nėra: rankena — brėžiniuose ir sąraše kaip rankinis darbas.', 'A solid-wood L profile (30 × 20 × 10) glued by hand on the front\'s opening edge — 20 mm between fronts. Drawers and flaps — over the full width, doors — on the opening edge (tall ones 900 mm about 1050 above the floor). No CNC programs: the handle is on the drawings and in the list as hand work.')
    : ty === 'gola' ? L('VELLO (GTV): tarp fasadų viena virš kitos — 30 mm ir C profilis, po viršumi — 35 mm ir L profilis. Šonai ir pertvaros frezuojami profilio vietoje (išpjova nuo priekinio krašto), priekinė surišimo juosta atitraukiama už profilio.',
      'VELLO (GTV): 30 mm and a C profile between fronts over each other, 35 mm and an L profile under the top. The sides and partitions are milled where a profile passes (a notch from the front edge); the front tie rail stands behind the profile.')
    : L('Rankena tik nupiešiama 3D vaizde (varnelė „Rankenos“) — fasadai negręžiami, tarpai pagal taisyklę.', 'The handle is only drawn in the 3-D view (tick "Handles") — nothing is marked on the fronts, the gaps follow the rule.');
}
function nvgBody(c, inf) {
  var g = c.grip || {}, ty = /^(bar|push|edge|gola|wood)$/.test(g.type) ? g.type : '', b = 'c.grip.', h = '<div class="nvt nvt-grip">', GR = E.R.grip || {}, r = inf && inf.r;
  h += nvtGrp(L('Rankenos', 'Handles'), L('kaip atidaromi fasadai', 'how the fronts open'), nvtSegF('', b + 'type', ty, NVG_TYPES()) + nvtNote(nvgNote(ty === 'gola' && g.v ? 'golaV' : ty)));
  if (ty === 'bar') h += nvtGrp(L('Rankena', 'Handle'), '', nvtSegF(L('Skylių atstumas C, mm', 'Hole spacing C, mm'), b + 'C', String(g.C || ''), [['', L('Pagal fasadą', 'By the front')]].concat((GR.bar ? GR.bar.C : [96, 128, 160, 192, 256, 320]).map(function (v) { return [String(v), String(v)]; }))));
  if (ty === 'edge') h += nvtGrp('GTV HEXA', '', nvtSegF(L('Dydis', 'Size'), b + 'C', String(g.C || ''), [['', L('Pagal fasadą', 'By the front')]].concat((GR.hexa ? GR.hexa.C : []).map(function (v) { return [String(v), 'C ' + v + ' · L ' + ((GR.hexa.L || {})[v] || '')]; }))) +
    '<div class="nv-fields">' + fN(L('Varžtai nuo krašto, mm', 'Screws from the edge, mm'), b + 'off', g.off || (GR.hexa ? GR.hexa.off : 15), 's') + '</div>');
  var gV = ty === 'gola' && !!g.v, GBv = (GR.gola && GR.gola.board) || { d:37, grip:19, vW:51, vOv:19 }, fTv = +((c.cnc || {}).facadeT) || 18;
  if (ty === 'gola') h += nvtGrp(L('Kanalas', 'Channel'), '', nvtSegF('', b + 'v', gV ? 'v' : '', [['', L('Tarp fasadų (C / L)', 'Between fronts (C / L)')], ['v', L('Vertikalus šone', 'Vertical at the side')]]) +
    (gV ? nvtSegF(L('Kurioje pusėje', 'Which side'), b + 'vSide', g.vSide === 'R' ? 'R' : '', [['', L('Kairėje', 'Left')], ['R', L('Dešinėje', 'Right')]]) +
      nvtNote(L('Iš fasado plokštės, kaip UKINE_SALD_GOLA_MED: tos pusės šonas priekyje sutrumpinamas ' + GBv.d + ' mm, jo vietoje — ' + GBv.d + ' mm fasado lentelė; už jos ' + GBv.vW + ' mm kanalo galas (' + GBv.grip + ' mm nuo priekio) ir išorinis matomas šonas, 1 mm prieš fasadus. Fasadai užeina ' + GBv.vOv + ' mm ant kanalo (rankenai lieka ' + (GBv.vW - GBv.vOv) + ' mm), durų lankstai — kitoje pusėje, tarp fasadų įprasti tarpai. Spintelė užima ' + (GBv.vW + fTv) + ' mm daugiau; dugnas po šonais ir viršus ant jų pailginami iki išorinio šono.',
        'From the front board, as UKINE_SALD_GOLA_MED: that side is cut ' + GBv.d + ' mm shorter at the front and a ' + GBv.d + ' mm front-board strip takes its place; outside it a ' + GBv.vW + ' mm channel back (' + GBv.grip + ' mm behind the front) and the outer visible side, 1 mm before the fronts. The fronts reach ' + GBv.vOv + ' mm over the channel (' + (GBv.vW - GBv.vOv) + ' mm left to grip), the door hinges go on the other side, the usual gaps between fronts. The cabinet takes ' + (GBv.vW + fTv) + ' mm more; a bottom under the sides and a top on them run on to the outer side.')) : ''));
  if (ty === 'gola' && !gV) h += nvtGrp('VELLO', '',
    (c.hang === true || c.type === 'PAKABINAMOS' ? nvtNote(L('Pakabinamai spintelei L profilis viršuje nededamas — tik C tarp fasadų.', 'A wall unit gets no L profile on top — only C between fronts.'))
      : nvtSegF(L('Viršuje', 'At the top'), b + 'top', g.top === 'none' ? 'none' : '', [['', L('L profilis (35 mm)', 'L profile (35 mm)')], ['none', L('Be L — tik C tarp fasadų', 'No L — only C between fronts')]])) +
    nvtSegF(L('Profilis', 'Profile'), b + 'mat', g.mat === 'board' ? 'board' : '', [['', L('Aliuminis', 'Aluminium')], ['board', L('Iš fasado plokštės', 'From the front board')]]) +
    nvtNote(g.mat === 'board' ? L('Kanalas iš 18 mm fasado lentelių per visą spintelės plotį: C — 98 mm blokas (dvi 37 mm lentelės ir 62 mm galas), L — 69 mm (37 mm lentelė ir 51 mm galas), rankenos gylis 19 mm. Šonuose — stačiakampės išpjovos; priekinės surišimo juostos nėra (ją atstoja L blokas).',
      'A channel of 18 mm front-board strips over the cabinet\'s full width: C — a 98 mm block (two 37 mm strips and a 62 mm back), L — 69 mm (a 37 mm strip and a 51 mm back), 19 mm deep grip. Square notches in the sides; no front tie rail (the L block takes its place).')
      : L('Aliuminiai GTV VELLO L (55,5 × 23,5) ir C (71,6 × 23,5) profiliai, laikikliai PA-MOUNT-GL-00. Šonuose — katalogo išpjovos.', 'Aluminium GTV VELLO L (55.5 × 23.5) and C (71.6 × 23.5) profiles, brackets PA-MOUNT-GL-00. Catalogue notches in the sides.')));
  if (ty && r) {   // what it gives here, from the engine
    var hwL = (r.hardware || []).filter(function (x) { return /Rankena|HEXA|TIP-ON|VELLO|L rankena/.test(x.item); }).map(function (x) { return '<li>' + esc(x.item) + ' — ' + x.qty + ' ' + esc(x.unit || '') + '</li>'; }).join('');
    var wL = (r.warnings || []).filter(function (w) { return /VELLO|HEXA|rankena|Push to open|išpjov/i.test(w); }).map(function (w) { return '<li>' + esc(typeof warnTxt === 'function' ? warnTxt(w) : w) + '</li>'; }).join('');
    h += nvtGrp(L('Šiai spintelei', 'For this cabinet'), '', (hwL ? '<ul class="nvg-list">' + hwL + '</ul>' : '<p class="nv-hint">' + L('Furnitūros nepridėta.', 'No hardware added.') + '</p>') + (wL ? '<ul class="nvg-list nvg-warn">' + wL + '</ul>' : ''));
  }
  var n = (S.proj.cabinets || []).filter(nvgHas).length;
  if (n > 1 || ty) h += '<div class="nvt-acts"><button type="button" class="nv-btn sm" data-nvg="all">' + L('Taikyti visoms projekto spintelėms', 'Apply to every cabinet in the project') + (n > 1 ? ' (' + n + ')' : '') + '</button></div>' +
    '<p class="nv-hint">' + L('Naujoms spintelėms bus parinkta ta pati rankena.', 'New cabinets get the same handle.') + '</p>';
  return h + '</div>';
}
if (typeof NVE_OPTIONAL === 'object') NVE_OPTIONAL.grip = 1;   // beside Priedai: the guided road (Toliau →) passes it by unless something is open there
nvTopic({ key: 'grip', order: 48, icon: nvtIcon('<rect x="4" y="3.5" width="16" height="17" rx="1.5"/><path d="M8 8.5h8M8 8.5v2M16 8.5v2"/>'), label: function () { return L('Rankenos', 'Handles'); }, applies: nvgHas, body: nvgBody });
app.addEventListener('click', function (e) {
  var bt = e.target && e.target.closest && e.target.closest('[data-nvg="all"]'); if (!bt) return;
  var c = cur(); if (!c) return; var g = JSON.parse(JSON.stringify(c.grip || {})), n = 0;
  S.proj.cabinets.forEach(function (k) { if (k !== c && nvgHas(k)) { k.grip = JSON.parse(JSON.stringify(g)); n++; } });
  S.proj.gripDef = g.type ? g : null; save(); render();
  toast(L('Rankena pritaikyta dar ' + n + ' spintelėms', 'The handle was applied to ' + n + ' more cabinets'));
});
var nvgNewCabinet = newCabinet;
newCabinet = function (type) { var c = nvgNewCabinet(type); if (c && !c.grip && S.proj && S.proj.gripDef && S.proj.gripDef.type) c.grip = JSON.parse(JSON.stringify(S.proj.gripDef)); return c; };

/* the 3-D shapes: a bar handle on its posts; HEXA over the front's edge; the VELLO L / C profile in the carcass (web at the back of the channel, flanges) */
function nv3Grip(q, grp, t) {
  var metal = { metalness: 0.72, roughness: 0.32 }, al = '#b4bbbf', th = t || 18;
  if (q.kind === 'bar') { var y = q.a[1], a = [q.a[0], y - 26, q.a[2]], b = [q.b[0], y - 26, q.b[2]];
    grp.add(nv3Rod(a, b, 5, '#3c4447', metal)); [a, b].forEach(function (p) { grp.add(nv3Rod(p, [p[0], y, p[2]], 4, '#565f62', metal)); }); return; }
  if (q.kind === 'hexa' && q.wood) { metal = { metalness: 0, roughness: 0.7 }; al = '#a9764a'; }   // a solid-wood L profile (hand_patches.py)
  if (q.kind === 'hexa') { var y0 = q.mid[1], Lh = q.L, x = q.mid[0], z = q.mid[2];
    if (q.edge === 'side') { var out = q.dirX > 0 ? -1 : 1;   // dirX points from the opening edge into the door
      grp.add(nv3Box([out < 0 ? x - 3 : x, y0 - 1.5, z - Lh / 2], [3, th + 1.5, Lh], al, metal));
      grp.add(nv3Box([out < 0 ? x - 3 : x - 14, y0 - 4, z - Lh / 2], [17, 2.5, Lh], al, metal)); return; }
    var top = q.edge === 'top';
    grp.add(nv3Box([x - Lh / 2, y0 - 1.5, top ? z : z - 3], [Lh, th + 1.5, 3], al, metal));
    grp.add(nv3Box([x - Lh / 2, y0 - 4, top ? z - 14 : z - 3], [Lh, 2.5, 17], al, metal)); return; }
  if (q.kind === 'L' || q.kind === 'C') { var len = q.x1 - q.x0, d = q.d || 24, hh = q.z1 - q.z0;
    grp.add(nv3Box([q.x0, d - 5, q.z0], [len, 5, hh], al, metal));
    grp.add(nv3Box([q.x0, 0, q.z0], [len, d, 5], al, metal));
    if (q.kind === 'C') grp.add(nv3Box([q.x0, 0, q.z1 - 5], [len, d, 5], al, metal)); }
}
