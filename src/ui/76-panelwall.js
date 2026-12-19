/* =====================================================================
   76-panelwall.js — Skydų siena: a panelled wall or headboard (interior designers' sheets K, A1, children's rooms).
   A free model (c.kind 'box', 74-model.js) made by the engine's panelWall(): panels in rows and columns with joints,
   cut-outs drawn on the panels. Glued to the wall, mitres on the saw, cut-outs by hand — no CNC program (hand_patches.py).
   c.panelWall = { W, H, T, joint, colsTxt, rowsTxt, mitre:{ L, R, T, B }, cuts:[{ what, x, z, w, h }], sig }
   Changing a field rebuilds the panels (hand edits of single boards are then replaced: the hint says so).
   ===================================================================== */
T.lt.pPanelWall = 'Skydų siena'; T.en.pPanelWall = 'Panel wall';
PRESETS.push({ k: 'pPanelWall', type: 'PASTATOMOS', W: 2400, H: 1200, D: 18, box: true, secs: [], model: true, panelWall: true });
(function () {   // into the "Laisvas modeliavimas" group of the picker
  var i = PRESETS.length - 1, g = NVH_GROUPS.filter(function (x) { return x.lt === 'Laisvas modeliavimas'; })[0];
  if (g) g.ids.push(i);
})();
NVH_DESC.pPanelWall = ['Sienos ar galvūgalio skydai eilėmis ir stulpeliais su tarpais, išpjovos rozetėms — klijuojama, be CNC.', 'Wall or headboard panels in rows and columns with joints, cut-outs for sockets — glued, no CNC.'];

function pwList(s) {   // "3" → 3 equal; "600, 600, 1160" → those sizes
  var a = String(s == null ? '' : s).split(/[;,\s]+/).map(function (x) { return num(x); }).filter(function (x) { return x > 0; });
  return a.length > 1 ? a : a.length ? Math.max(1, Math.round(a[0])) : 1;
}
function pwSig(c) { var P = c.panelWall; return JSON.stringify([P.W, P.H, P.T, P.joint, P.colsTxt, P.rowsTxt, P.mitre, P.cuts, c.mat && c.mat.facade, c.edge && c.edge.facade]); }
function pwOneMat(c) {   // one material: the panels are front material; the carcass fields follow it (no "no carcass material" issue)
  c.mat = c.mat || {}; c.edge = c.edge || {};
  var m = c.mat.facade || c.mat.carc || '', e = c.edge.facade || c.edge.carc || '';
  c.mat.facade = c.mat.carc = m; c.edge.facade = c.edge.carc = e;
}
function pwRegen(c) {
  pwOneMat(c); var P = c.panelWall, g = E.panelWall({ name: c.name, W: num(P.W), H: num(P.H), T: num(P.T), joint: P.joint === '' ? '' : num(P.joint),
    cols: pwList(P.colsTxt), rows: pwList(P.rowsTxt), mat: c.mat && c.mat.facade, edge: c.edge && c.edge.facade, mitre: P.mitre,
    cuts: (P.cuts || []).filter(function (q) { return num(q.w) > 0 && num(q.h) > 0; }).map(function (q) { return { what: q.what || '', x: num(q.x), z: num(q.z), w: num(q.w), h: num(q.h) }; }) });
  c.W = g.W; c.H = g.H; c.D = g.D; c.thick = g.thick; c.legH = 0; c.cnc = Object.assign(c.cnc || {}, { legs: false, feet: false, joinery: 'none' });
  c.box = Object.assign(c.box || {}, { model: g.box.model, vars: (c.box && c.box.vars) || [] }); delete c.box.space;
  P.cols = g.panelWall.cols; P.rows = g.panelWall.rows; P.sig = pwSig(c);
}
var pwFromPreset = fromPreset;
fromPreset = function (pr) {
  var c = pwFromPreset(pr); if (!pr || !pr.panelWall) return c;
  c.name = L('Skydų siena', 'Panel wall');
  c.panelWall = { W: pr.W, H: pr.H, T: 18, joint: 20, colsTxt: '3', rowsTxt: '2', mitre: { L: false, R: false, T: false, B: false }, cuts: [] };
  pwRegen(c); return c;
};
NVAFTER.push(function () {   // a field changed: rebuild the panels once
  var c = cur(); if (!c || !c.panelWall || c.kind !== 'box') return;
  var m0 = JSON.stringify([c.mat, c.edge]); pwOneMat(c);
  if (c.panelWall.sig !== pwSig(c)) { pwRegen(c); save(); render(); } else if (m0 !== JSON.stringify([c.mat, c.edge])) { save(); render(); }
});

nvTopic({ key: 'bx-pwall', order: 10, icon: nvtIcon('<rect x="3" y="4" width="8" height="7"/><rect x="13" y="4" width="8" height="7"/><rect x="3" y="13" width="8" height="7"/><rect x="13" y="13" width="8" height="7"/>'),
  label: function () { return L('Skydų siena', 'Panel wall'); },
  applies: function (c) { return c.kind === 'box' && !!c.panelWall; },
  body: function (c) {
    var P = c.panelWall, m = P.mitre || {}, b = 'c.panelWall.';
    var sz = '<div class="nv-fields">' + fN(L('Plotis W', 'Width W'), b + 'W', P.W, 's') + fN(L('Aukštis H', 'Height H'), b + 'H', P.H, 's') +
      fN(L('Storis', 'Thickness'), b + 'T', P.T, 's') + fN(L('Tarpas', 'Joint'), b + 'joint', P.joint, 's') + '</div>';
    var grid = '<div class="nv-fields">' + fT(L('Stulpeliai', 'Columns'), b + 'colsTxt', P.colsTxt, '', 'grow') + fT(L('Eilės (nuo apačios)', 'Rows (from the floor)'), b + 'rowsTxt', P.rowsTxt, '', 'grow') + '</div>' +
      '<p class="nv-hint">' + L('Skaičius — tiek lygių skydų; arba dydžiai per kablelį (600, 600, 1160) — paskutinis gauna, kas lieka. Dabar: ', 'A number — that many equal panels; or sizes with commas (600, 600, 1160) — the last one takes what is left. Now: ') +
      esc((P.cols || []).map(function (v) { return num(Math.round(v)); }).join(' + ')) + ' × ' + esc((P.rows || []).map(function (v) { return num(Math.round(v)); }).join(' + ')) + '</p>';
    var mit = '<div class="nv-fields">' + chk(b + 'mitre.L', m.L, L('kairė', 'left')) + chk(b + 'mitre.R', m.R, L('dešinė', 'right')) + chk(b + 'mitre.T', m.T, L('viršus', 'top')) + chk(b + 'mitre.B', m.B, L('apačia', 'bottom')) + '</div>';
    var cuts = (P.cuts || []).map(function (q, i) { var k = b + 'cuts.' + i + '.';
      return '<div class="nv-fields nvt-hrow">' + fT(L('Kam', 'For'), k + 'what', q.what || '', '', 'grow') + fN('X', k + 'x', q.x, 's') + fN('Z', k + 'z', q.z, 's') + fN('W', k + 'w', q.w, 's') + fN('H', k + 'h', q.h, 's') +
        '<button type="button" class="nv-btn sm ghost" data-nvpw="rm" data-i="' + i + '" title="' + L('Pašalinti', 'Remove') + '">×</button></div>'; }).join('');
    return nvtGrp(L('Dydis', 'Size'), L('visa siena', 'the whole wall'), sz) +
      nvtGrp(L('Skydai', 'Panels'), L('eilės ir stulpeliai', 'rows and columns'), grid) +
      nvtGrp(L('Nuožulos 45°', 'Mitres 45°'), L('išorinės briaunos, pjūklu', 'outer edges, on the saw'), mit) +
      nvtGrp(L('Išpjovos', 'Cut-outs'), L('rozetės, šviestuvai — rankomis', 'sockets, lights — by hand'),
        '<p class="nv-hint nvt-lead">' + L('X, Z — apatinis kairys išpjovos kampas nuo sienos apačios kairės.', 'X, Z — the cut-out\'s low left corner from the wall\'s low left.') + '</p>' + cuts +
        '<div class="nvt-acts"><button type="button" class="nv-btn sm" data-nvpw="add">+ ' + L('Išpjova', 'Cut-out') + '</button></div>') +
      nvtNote(L('Skydai klijuojami ant sienos, nuožulos ir išpjovos daromos rankomis — CNC programų nėra. Pakeitus laukus skydai perkuriami.', 'Panels are glued to the wall, mitres and cut-outs made by hand — no CNC programs. Changing a field rebuilds the panels.'));
  } });
app.addEventListener('click', function (e) {
  var bt = e.target && e.target.closest && e.target.closest('[data-nvpw]'); if (!bt) return;
  var c = cur(); if (!c || !c.panelWall) return; var P = c.panelWall; P.cuts = P.cuts || [];
  if (bt.getAttribute('data-nvpw') === 'add') P.cuts.push({ what: L('rozetė', 'socket'), x: 100, z: 300, w: 70, h: 70 }); else P.cuts.splice(+bt.getAttribute('data-i'), 1);
  save(); render();
});
(function () {   // the wall's size is set here, not in Dydis (that would not rebuild the panels)
  var tp = NVTOPICS.filter(function (x) { return x.key === 'bx-dims'; })[0]; if (!tp) return;
  var a0 = tp.applies; tp.applies = function (c) { return (!a0 || a0(c)) && !(c && c.panelWall); };
})();
