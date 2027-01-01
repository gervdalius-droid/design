"""3 mm between a front and WHATEVER stands beside it in the plane of the fronts (the owner's rule, 2027-01-01). Two cabinets side by side give
1.5 + 1.5; but a board (a divider between cabinets, a side panel, a filler) or the side of a deeper cabinet gives nothing of its own, so the front
keeps the whole 3 mm from it — 1.5 there was too little for the hinges and runners to be adjusted. DBRoom.nearFronts() looks at the furniture as it
stands and writes c.near = { L, R } (mm); the engine takes the larger of it and its own gap. Gaps typed by hand stay. Called on every save, for
cabinets by the workshop's standard (c.std) and for ai.ngineer's. The same is in worxmax (db-hub: builder and the engine copies in offer)."""
ENGINE = [
    ("  var sideGapL = Math.max(0, fgv('l', sg0('L'))), sideGapR = Math.max(0, fgv('r', sg0('R'))),",
     "  var nearC = c.near || {}, nearK = function (k, d) { return Math.max(d, +nearC[k] || 0); };   // a board or a deeper cabinet beside the fronts: the whole 3 mm from it (DBRoom.nearFronts)\n  var sideGapL = Math.max(0, fgv('l', nearK('L', sg0('L')))), sideGapR = Math.max(0, fgv('r', nearK('R', sg0('R')))),"),
    ("    var dg = R.facade.dishGap, pd = panel(",
     "    var dgL = nearK('L', R.facade.dishGap / 2), dg = dgL + nearK('R', R.facade.dishGap / 2), pd = panel("),
    ("'FASADAS', W - dg, H - gap, fT, 'indaplov",   # its top follows the gap set for the cabinet, as in worxmax (level with the fronts beside it)
     "'FASADAS', W - dg, H - Math.max(0, fgv('top', gap)), fT, 'indaplov"),
    ("    place(pd, [dg / 2, 0, 0], X, Z, Y); pd.mat = mFac;",
     "    place(pd, [dgL, 0, 0], X, Z, Y); pd.mat = mFac;"),
    ("x0 = Lb ? (Lb.outer || Lb.fOuter ? Lb.ext[0][0] + sideGapF :",
     "x0 = Lb ? (Lb.outer || Lb.fOuter ? Lb.ext[0][0] + Math.max(sideGapF, +(c.near || {}).L || 0) :"),
    ("x1 = Rb ? (Rb.outer || Rb.fOuter ? Rb.ext[0][1] - sideGapF :",
     "x1 = Rb ? (Rb.outer || Rb.fOuter ? Rb.ext[0][1] - Math.max(sideGapF, +(c.near || {}).R || 0) :"),
]
ROOM = [
    ("function vOverlap(a, b) { return Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 1; }",
     r"""function vOverlap(a, b) { return Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 1; }
/* what stands beside each cabinet's fronts (near_patches.py): c.near = { L, R } = the mm the fronts keep from that side, so that 3 mm stay to a
   board (divider, side panel, filler) or to the side of a deeper cabinet. all: every cabinet (ai.ngineer), else those by the standard (c.std) */
function nearFronts(proj, all) {
  var E = window.DBEngine, L = proj.layout || { items:{}, walls:[] }, its = L.items || {}, GAP = +E.R.facade.gap || 3, out = {};
  var solids = function (c, i, it) {   // along the wall, from the wall, up: the carcass and the upright boards added to it
    var x = it ? +it.x || 0 : 0, d = (it ? gapOf(it) : 0) + cabD(c), z = it ? z0Of(c, it, L) : 0, res = [];
    if (!c.dishwasher && c.kind !== 'panel') res.push({ c:c, x:[x, x + cabW(c)], d:[d - cabD(c), d], z:[z, z + cabH(c)] });
    sideP(c).forEach(function (p) { var zb = +p.x.zb || 0; res.push({ x:[x + p.x0, x + p.x1], d:[d - p.y1, d - p.y0], z:[z + zb, z + zb + p.H] }); });
    if ((c.extras || []).some(function (e) { return e && e.kind === 'board' && (e.or === 'V' || e.or === 'F'); })) E.buildCabinet(c, i, 'N').panels.forEach(function (p) {
      if (p.xi == null || !p.place || Math.abs(p.place.n[2]) > 0.5) return; var P = p.place, b = [0, 1, 2].map(function (k) { var v = [P.u[k] * p.L, P.v[k] * p.W, -P.n[k] * p.T]; return [P.o[k] + v.reduce(function (a, q) { return a + Math.min(0, q); }, 0), P.o[k] + v.reduce(function (a, q) { return a + Math.max(0, q); }, 0)]; });
      res.push({ x:[x + b[0][0], x + b[0][1]], d:[d - b[1][1], d - b[1][0]], z:[z + b[2][0], z + b[2][1]] }); });
    return res; };
  var stand = proj.cabinets.map(function (c, i) { var it = its[c.id]; it = it && it.wall >= 0 ? it : null; return { c:c, i:i, it:it, s:solids(c, i, it) }; }), ch = false;
  stand.forEach(function (o) { var c = o.c; if (!all && !(+c.std >= 1) && !c.near) return;
    var x0 = o.it ? +o.it.x || 0 : 0, x1 = x0 + cabW(c), d0 = (o.it ? gapOf(o.it) : 0) + cabD(c), fT = frontT(c), z0 = o.it ? z0Of(c, o.it, L) : 0, n = {};
    if (fT > 0) stand.forEach(function (q) { if (q !== o && !(o.it && q.it && q.it.wall === o.it.wall)) return;
      q.s.forEach(function (s) { if (s.c === c || Math.min(s.d[1], d0 + fT) - Math.max(s.d[0], d0) < fT / 2 || Math.min(s.z[1], z0 + cabH(c)) - Math.max(s.z[0], z0) < 5) return;
        [['L', x0 - s.x[1], s.x[0] < x0 - 1], ['R', s.x[0] - x1, s.x[1] > x1 + 1]].forEach(function (k) { var need = r1(GAP - Math.max(0, k[1])); if (k[2] && k[1] > -1 && need > 0) n[k[0]] = Math.max(n[k[0]] || 0, need); }); }); });
    n = Object.assign({}, n.L ? { L:n.L } : {}, n.R ? { R:n.R } : {});
    if (JSON.stringify(n) !== JSON.stringify(c.near || {})) ch = true;
    if (n.L || n.R || !(+c.std >= 1)) c.near = n; else delete c.near; });
  return ch;
}"""),
    (" ensure:ensure, problems:problems,", " ensure:ensure, nearFronts:nearFronts, problems:problems,"),
]
APP = [
    ("  else if (k === 'l') { v = q.x; snaps = [[0, t('fgSnapOut')], [cur() && +cur().std >= 1 ? 1.5 : 3, ''],",
     "  else if (k === 'l') { v = q.x; snaps = [[0, t('fgSnapOut')], [cur() && +cur().std >= 1 ? Math.max(1.5, +(cur().near || {}).L || 0) : 3, ''],"),
    ("  else { v = W - q.x; snaps = [[0, t('fgSnapOut')], [cur() && +cur().std >= 1 ? 1.5 : 3, ''],",
     "  else { v = W - q.x; snaps = [[0, t('fgSnapOut')], [cur() && +cur().std >= 1 ? Math.max(1.5, +(cur().near || {}).R || 0) : 3, ''],"),
]
PATCHES = [('engine', a, b) for a, b in ENGINE] + [('room', a, b) for a, b in ROOM] + [('app', a, b) for a, b in APP]
# the same in the interface (src/ui), written there directly; worxmax's page gets these as replacements too (tools in db-hub: none — by hand)
UI = [
    ("  else if (k === 'l') { v = d.v0 + dx; snaps = [[0, t('fgSnapOut')], [cur() && +cur().std >= 1 ? 1.5 : 3, ''],",
     "  else if (k === 'l') { v = d.v0 + dx; snaps = [[0, t('fgSnapOut')], [cur() && +cur().std >= 1 ? Math.max(1.5, +(cur().near || {}).L || 0) : 3, ''],"),
    ("  else { v = d.v0 - dx; snaps = [[0, t('fgSnapOut')], [cur() && +cur().std >= 1 ? 1.5 : 3, ''],",
     "  else { v = d.v0 - dx; snaps = [[0, t('fgSnapOut')], [cur() && +cur().std >= 1 ? Math.max(1.5, +(cur().near || {}).R || 0) : 3, ''],"),
    ("  if (typeof nvpGuard === 'function' && nvpGuard()) return;   // produced and locked (65-produced.js) — also while only viewing\n",
     "  if (typeof nvpGuard === 'function' && nvpGuard()) return;   // produced and locked (65-produced.js) — also while only viewing\n  try { if (RM && RM.nearFronts) RM.nearFronts(S.proj); } catch (e) { if (window.console) console.error(e); }   // 3 mm from a front to a board or a deeper cabinet beside it\n"),
    ("NVA.mpdf = function () {   // all drawing sheets, freshly built (the live drwpdf prints the list last SHOWN on the drawings page)\n  if (!nvmPass()) return false;\n  var list = []; try { list = DR ? drwSheets('all', S.drwPaper, false) : []; } catch (e) { if (window.console) console.error(e); }   // the assembly drawings only — never the part drawings\n  if (!list.length) { toast(t('drwNone'), true); return false; }\n  savePdf(list, projName() + '_brezinai.pdf'); return false;\n};",
     "NVA.mpdf = function () {   // all drawing sheets, freshly built: the same plain A4 set as in the ZIP (nvplWork) — never the part drawings\n  if (!nvmPass()) return false;\n  nvplWork().then(function (list) { if (!list.length) { toast(t('drwNone'), true); return; } savePdf(list, projName() + '_brezinai.pdf'); });\n  return false;\n};"),
    ("    nvmFile('PDF', L('Brėžiniai', 'Drawings') + ' <i>' + esc(S.drwPaper || 'A3') + '</i>', L('Spausdinti surinkimui ir montavimui.', 'Print them for assembly and fitting.'),",
     "    nvmFile('PDF', L('Brėžiniai', 'Drawings') + ' <i>A4</i>', L('Spausdinti surinkimui ir montavimui.', 'Print them for assembly and fitting.'),"),
]
