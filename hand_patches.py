# Rankiniai darbai — designer extras made by hand (Dec 2026, from the interior designers' sheets: InArch 201 / 205).
# The workshop rule: extras (wooden handles, shaker profiles, mitres, slopes, cut-outs, panelling) are made with hand tools —
# they are shown on the drawings, in the part list and in every file, but NEVER become extra CNC programs.
#
#   c.hand = [{ what, qty, unit, part }]   a hand job on this cabinet: a row "Rankinis darbas: <what>" in the hardware list
#                                          (drawings, CSV, reportlist, prices) and, with part (a part's name / short name / role),
#                                          a note on those parts ("RANKINIS DARBAS: …") on their labels and drawings
#   c.grip.type 'wood'                     a solid-wood L profile (30 × 20 × 10) glued on each front's opening edge, R.grip.wood.gap
#                                          (20 mm) between fronts; drawers / flaps: the full width; doors: the opening edge — tall
#                                          ones R.grip.wood.doorL (900) about 1050 above the floor, or c.grip.C mm. Hand work, no marks.
#   a front of glass / mirror              (its material says VEIDROD / STIKL / MIRROR / GLASS): ordered in a frame from the
#                                          supplier — no CNC program, a row "Užsakyti: …" and a note
#   c.hang === true on a floor unit        a wall-hung unit (vanity, TV base): fixed with mounting angles (R.hang)
# Every one of these goes through handWork(c, r) in the engine's api.buildCabinet, after the cabinet is built.

HAND_FN = r'''/* skydų siena (hand_patches.py): a panelled wall or headboard as a free model — panels in rows and columns with joints,
   cut-outs (sockets, wall lights) drawn on the panels; glued to the wall, mitres on the saw, cut-outs by hand: never a CNC program.
   o = { name, W, H, T (18), joint (20; 0 = butt), cols (n or [widths]), rows (n or [heights, from the floor up]), mat, edge,
         mitre:{ L, R, T, B } (true = that outer edge 45° on the saw), cuts:[{ what, x, z, w, h }] (from the wall's low left corner) } */
function panelWall(o) {
  o = o || {}; var W = +o.W || 1200, H = +o.H || 1200, T = +o.T || 18, J = o.joint == null || o.joint === '' ? R.panelWall.joint : Math.max(0, +o.joint || 0);
  var split = function (tot, s) {   // n equal parts, or the given sizes (the last one takes what is left when they do not add up)
    if (Array.isArray(s) && s.length) { var v = s.map(function (x) { return Math.max(0, +x || 0); }), sum = v.reduce(function (a, x) { return a + x; }, 0) + J * (v.length - 1);
      if (Math.abs(sum - tot) > 0.5) v[v.length - 1] = Math.max(0, v[v.length - 1] + tot - sum); return v; }
    var n = Math.max(1, Math.round(+s || 1)); return Array.apply(null, Array(n)).map(function () { return (tot - J * (n - 1)) / n; });
  };
  var cw = split(W, o.cols), rh = split(H, o.rows), items = [], k = 0, z = 0, mit = o.mitre || {};
  rh.forEach(function (h, ri) { var x = 0;
    cw.forEach(function (w, ci) { k++;
      var it = { id:'P' + k, name:'SKYDAS ' + (ri + 1) + '-' + (ci + 1), role:'other', ax:1, T:String(T), at:'lo',
        a:{ x0:String(Math.round(x * 10) / 10), x1:String(Math.round((x + w) * 10) / 10), y0:'0', z0:String(Math.round(z * 10) / 10), z1:String(Math.round((z + h) * 10) / 10) },
        mat:'fac', adj:false, ops:[], pw:{ r:ri, c:ci, L:ci === 0 && !!mit.L, R:ci === cw.length - 1 && !!mit.R, B:ri === 0 && !!mit.B, T:ri === rh.length - 1 && !!mit.T } };
      (o.cuts || []).forEach(function (q, n) {   // a cut-out drawn on the panel it lies in (in the panel's own axes: x along, z up)
        var cx = +q.x - x, cz = +q.z - z;
        if (cx >= 0 && cz >= 0 && cx + (+q.w) <= w && cz + (+q.h) <= h) it.ops.push({ id:'c' + (n + 1), k:'cut', x:String(cx), y:String(cz), w:String(+q.w), h:String(+q.h), what:q.what || '' });
      });
      items.push(it); x += w + J; });
    z += h + J; });
  var c = { v:1, kind:'box', type:'PASTATOMOS', name:o.name || 'Skydų siena', W:W, H:H, D:T, thick:T, legH:0, cols:1, dishwasher:false,
    mat:{ carc:o.mat || '', facade:o.mat || '', back:'' }, edge:{ carc:o.edge || '', facade:o.edge || '' },
    cnc:{ joinery:'none', back:'none', top:'rails', legs:false, topOverFacade:false, facadeT:T }, sections:[],
    box:{ vars:[], model:{ items:items, fronts:[] } },
    panelWall:{ W:W, H:H, T:T, joint:J, cols:cw, rows:rh, mitre:{ L:!!mit.L, R:!!mit.R, T:!!mit.T, B:!!mit.B }, cuts:(o.cuts || []).map(function (q) { return Object.assign({}, q); }) } };
  return c;
}
/* a panel wall's parts: every panel is glued to the wall, cut on the saw — the hand rows and notes, no programs */
function panelWallWork(c, r, add, warn) {
  var P = c.panelWall, its = {}; ((c.box && c.box.model && c.box.model.items) || []).forEach(function (it) { its[it.id] = it; });
  var nP = 0, nM = 0;
  r.panels.forEach(function (p) {
    var id = String(p.key || p.name || '').match(/(?:^|_)(P\d+)(?:_|$)/), it = id && its[id[1]]; p.noCnc = true; nP++;
    var notes = ['klijuojama ant sienos'];
    if (it && it.pw) { var e = ['L', 'R', 'B', 'T'].filter(function (s) { return it.pw[s]; }); if (e.length) { nM += e.length; notes.push('45° nuožula pjūklu: ' + e.map(function (s) { return { L:'kairė', R:'dešinė', B:'apačia', T:'viršus' }[s]; }).join(', ')); } }
    if (it && it.ops && it.ops.length) notes.push('išpjovos rankomis: ' + it.ops.filter(function (q) { return q.k === 'cut'; }).map(function (q) { return (q.what || 'išpjova') + ' ' + num(+q.w) + '×' + num(+q.h); }).join(', '));
    p.note = (p.note ? p.note + '; ' : '') + notes.join('; ');
  });
  add('Rankinis darbas: skydai klijuojami ant sienos', nP, 'vnt.');
  if (nM) add('Rankinis darbas: 45° nuožula pjūklu (skydų briaunos)', nM, 'vnt.');
  (P.cuts || []).forEach(function (q) {
    var inOne = ((c.box && c.box.model && c.box.model.items) || []).some(function (it) { return (it.ops || []).some(function (o) { return o.k === 'cut' && o.what === (q.what || '') && +o.w === +q.w && +o.h === +q.h; }); });
    add('Rankinis darbas: išpjova — ' + (q.what || 'išpjova') + ' ' + num(+q.w) + '×' + num(+q.h), 1, 'vnt.');
    if (!inOne) warn.push('Skydų siena: išpjova „' + (q.what || '') + '“ kerta skydų sandūrą — brėžinyje nepažymėta, daroma vietoje');
  });
  add('Montažiniai klijai (skydams)', Math.max(1, Math.ceil(P.W * P.H / 1e6 / R.panelWall.glueM2)), 'tūb.');
  r.warnings = (r.warnings || []).filter(function (w) { return !/jungt|ekscentrik|konfirmat|nesiremia|pirmą gaminį/i.test(w); });   // glued, not joined
}
/* rankiniai darbai (hand_patches.py): designer extras made by hand — on the drawings and lists, never a CNC program */
function handWork(c, r) {
  if (!r || !r.panels) return r;
  var hw = r.hardware || (r.hardware = []), warn = r.warnings || (r.warnings = []);
  var add = function (item, qty, unit) { var o = hw.filter(function (h) { return h.item === item && h.unit === unit; })[0]; if (o) o.qty += qty; else hw.push({ item:item, qty:qty, unit:unit }); };
  if (c.panelWall && c.kind === 'box') panelWallWork(c, r, add, warn);
  (c.hand || []).forEach(function (q) {
    if (!q || !String(q.what || '').trim()) return;
    var what = String(q.what).trim(), qty = +q.qty > 0 ? +q.qty : 1;
    add(q.buy ? what : 'Rankinis darbas: ' + what, qty, q.unit || 'vnt.');   // buy: a bought item (a hanging rail, a socket) in the hardware list as it is
    if (q.part) { var k = String(q.part).toUpperCase(), n = 0, anyFront = /^(FASADA[SI]|FRONTS?)$/.test(k);   // „FASADAS“ = every front of the cabinet (doors and drawer fronts alike)
      r.panels.forEach(function (p) { if ((anyFront && (p.role === 'FASADAS' || p.role === 'DURYS')) || String(p.name || '').toUpperCase().indexOf(k) >= 0 || String(p.short || '').toUpperCase() === k || p.role === k) { p.note = (p.note ? p.note + '; ' : '') + 'RANKINIS DARBAS: ' + what; n++; } });
      if (!n) warn.push('Rankinis darbas „' + what + '“: detalės „' + q.part + '“ nerasta — darbas tik sąraše'); }
  });
  /* the wooden L handle on a construction's fronts (c.kind 'box': the cabinet handle block does not run there) */
  if (c.kind === 'box' && c.grip && c.grip.type === 'wood') (function () {
    var GW = R.grip.wood, vis = r.visual || (r.visual = {}), gv = vis.grips || (vis.grips = []);
    r.panels.forEach(function (p) {
      if (!(p.role === 'FASADAS' || p.role === 'DURYS') || !p.place || /IMITACIJA|FIKSUOTAS/.test(p.name)) return;
      var q = p.place, pts = [[0, 0], [p.L, 0], [0, p.W], [p.L, p.W]].map(function (a) { return [0, 1, 2].map(function (k) { return q.o[k] + a[0] * q.u[k] + a[1] * q.v[k]; }); });
      var mn = function (k) { return Math.min.apply(null, pts.map(function (v) { return v[k]; })); }, mx = function (k) { return Math.max.apply(null, pts.map(function (v) { return v[k]; })); };
      var x0 = mn(0), x1 = mx(0), y0 = mn(1), z0 = mn(2), z1 = mx(2), w = x1 - x0, h = z1 - z0, door = p.role === 'DURYS' && !p.drawer && !p.lift;
      var Lw, mid, ed, inw = 0;
      if (!door) { ed = p.lift ? 'bottom' : 'top'; Lw = Math.round(w); mid = [(x0 + x1) / 2, y0, ed === 'top' ? z1 : z0]; }
      else { ed = 'side'; var open = p.hingeLeft === false ? x0 : x1; inw = open === x0 ? 1 : -1; Lw = Math.round(Math.min(h, +c.grip.C > 0 ? +c.grip.C : h > 1300 ? GW.doorL : h));
        mid = [open, y0, h > 1300 ? Math.max(z0 + Lw / 2, Math.min(z1 - Lw / 2, 1050)) : z1 - Lw / 2]; }
      p.note = (p.note ? p.note + '; ' : '') + 'masyvo L rankena ' + GW.a + '×' + GW.b + '×' + GW.t + ' L=' + Lw + ' ' + (ed === 'top' ? 'viršutiniame' : ed === 'bottom' ? 'apatiniame' : 'atidarymo') + ' krašte — klijuojama rankomis';
      add('Rankinis darbas: masyvo L rankena ' + GW.a + '×' + GW.b + '×' + GW.t + ' L=' + Lw, 1, 'vnt.');
      gv.push({ kind:'hexa', wood:true, mid:mid, edge:ed, L:Lw, C:0, dirX:inw });
    });
  })();
  /* glass / mirror fronts: in a frame from the supplier, nothing for the machine */
  r.panels.forEach(function (p) {
    if (!(p.role === 'FASADAS' || p.role === 'DURYS') || !/VEIDROD|STIKL|MIRROR|GLASS/i.test(p.mat || '')) return;
    p.noCnc = true; p.buy = true;
    p.note = (p.note ? p.note + '; ' : '') + 'stiklo / veidrodžio fasadas rėmelyje — užsakomas pas tiekėją, CNC programos nėra';
    add('Užsakyti: ' + p.mat + ' fasadas rėmelyje ' + Math.round(p.L) + '×' + Math.round(p.W), 1, 'vnt.');
  });
  if (r.panels.some(function (p) { return p.noCnc && p.role === 'DURYS'; })) warn.push('Stiklo / veidrodžio durys: lankstai ir jų vietos — pagal rėmelio tiekėją, patikrinkite');
  /* a wall-hung floor unit (vanity, TV base): mounting angles */
  if (c.hang === true && c.type !== 'PAKABINAMOS' && c.kind !== 'panel') add(R.hang.item, (+c.W || 0) > R.hang.wideW ? R.hang.wide : R.hang.n, 'vnt.');
  return r;
}
'''

GRIP_WOOD = r'''      if (gT === 'wood') {   /* a solid-wood L profile glued on the opening edge by hand (hand_patches.py): no marks, no program */
        var GW = GR0.wood, edW, LwF, midW;
        if (horiz) { edW = f.lift ? 'bottom' : 'top'; LwF = Math.round(f.w); midW = [(f.x0 + f.x1) / 2, f.y0, edW === 'top' ? f.z1 : f.z0]; }
        else { edW = 'side'; LwF = Math.round(Math.min(f.h, +grip.C > 0 ? +grip.C : kindC === 'tall' ? GW.doorL : f.h));
          midW = [open, f.y0, kindC === 'tall' ? clampZ(floorZ + 1050, f.z0 + LwF / 2, f.z1 - LwF / 2) : kindC === 'wall' ? f.z0 + LwF / 2 : f.z1 - LwF / 2]; }
        f.p.note += '; masyvo L rankena ' + GW.a + '×' + GW.b + '×' + GW.t + ' L=' + LwF + ' ' + (edW === 'top' ? 'viršutiniame' : edW === 'bottom' ? 'apatiniame' : 'atidarymo') + ' krašte — klijuojama rankomis';
        addHw('Rankinis darbas: masyvo L rankena ' + GW.a + '×' + GW.b + '×' + GW.t + ' L=' + LwF, 1);
        gripVis.push({ kind:'hexa', wood:true, mid:midW, edge:edW, L:LwF, C:0, dirX:inw || 0 }); return;
      }
      if (gT === 'bar') {
'''

PATCHES = [
    ('engine', "newSection:newSection,", "newSection:newSection, panelWall:panelWall,"),
    ('engine', "  led: { w:16, depth:8, from:30, end:20 },", "  led: { w:16, depth:7, from:30, end:20 },   // the workshop's LED profile is 16 × 7 (Dec 2026)"),
    ('engine', "function programs(p) {\n", HAND_FN + "function programs(p) {\n  if (p.noCnc) return { files:[], warnings:[] };   // bought or made by hand (hand_patches.py)\n"),
    ('engine', "            buildCabinet:function (c, idx, pn) { var r = buildCabinet(c, idx, pn);", "            buildCabinet:function (c, idx, pn) { var r = handWork(c, buildCabinet(c, idx, pn));"),
    ('engine', "}, grip: { railSb:2, edgeGap:4,", "}, hang: { item:'Tvirtinimo kampai (pakabinamam baldui)', n:2, wide:3, wideW:900 }, grip: { wood:{ gap:20, a:30, b:20, t:10, doorL:900 }, railSb:2, edgeGap:4,"),
    ('engine', "var grip = c.grip && /^(bar|push|edge|gola)$/.test(c.grip.type) && !c.dishwasher ? c.grip : null",
               "var grip = c.grip && /^(bar|push|edge|gola|wood)$/.test(c.grip.type) && !c.dishwasher ? c.grip : null"),
    ('engine', "  if (gT === 'edge' && (fg.mid === '' || fg.mid == null || !isFinite(+fg.mid))) gap = GR0.edgeGap;\n",
               "  if (gT === 'edge' && (fg.mid === '' || fg.mid == null || !isFinite(+fg.mid))) gap = GR0.edgeGap;\n"
               "  if (gT === 'wood' && (fg.mid === '' || fg.mid == null || !isFinite(+fg.mid))) gap = GR0.wood.gap;   // a wooden L profile: the designers' 2 cm gap\n"),
    ('engine', "      if (gT === 'bar') {\n", GRIP_WOOD),
    ('app', "var gT_ = c.grip && /^(bar|push|edge|gola)$/.test(c.grip.type) && !c.dishwasher ? c.grip.type : ''",
            "var gT_ = c.grip && /^(bar|push|edge|gola|wood)$/.test(c.grip.type) && !c.dishwasher ? c.grip.type : ''"),
    ('app', "  if (gT_ === 'edge' && fv('mid') == null) gp = GRp.edgeGap;\n",
            "  if (gT_ === 'edge' && fv('mid') == null) gp = GRp.edgeGap;\n  if (gT_ === 'wood' && fv('mid') == null) gp = (GRp.wood || { gap:20 }).gap;\n"),
]

PATCHES.append(('engine', "}, hang: { item:", "}, panelWall: { joint:20, glueM2:1.5 }, hang: { item:"))

# the new sentences in English (wTxt)
import json as _json
HAND_EN = [
    ["Stiklo / veidrodžio durys: lankstai ir jų vietos — pagal rėmelio tiekėją, patikrinkite", "Glass / mirror doors: hinges and their places follow the frame supplier — check"],
    ["“: detalės „", "”: part “"],
    ["“ nerasta — darbas tik sąraše", "” not found — the job is in the list only"],
    ["Rankinis darbas „", "Hand job “"],
]
PATCHES.append(('app', 'var WARN_EN = [', 'var WARN_EN = [' + ', '.join(_json.dumps(p, ensure_ascii=False) for p in HAND_EN) + ', '))
