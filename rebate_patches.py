"""Įfrezuojamas plaušas (Dec 2026): the fibreboard back set into a rebate (falcas) routed along the back edges of the sides,
the bottom and the top (or the flat back rail), instead of nailed on the back — not seen from the side.
c.cnc.hdfMount: 'nail' (default: on the back, the sides D − 3 deep) | 'in' (in the rebate: the sides the full depth D).
The rebate: R.hdf.rebW wide from the back edge (4: the 3 mm sheet and 1 mm of play) and R.hdf.rebD deep into the board (8),
along the whole part (open ends), routed with the 16 mm cutter overhanging the edge. The sheet reaches rebD − 1 into each
board and stands 1 mm in from the back edge; shelves, partitions and runners stop rebW short of the back."""

REB_JS = r"""
  /* įfrezuojamas plaušas (rebate_patches.py): the rebate in every board the sheet's edges sit in — the board's own part that the
     sheet's outline (1 mm play) reaches into, from the back edge rebW forward, along the whole board. Routed on the inner face. */
  if (hdfReb && hdfPanels[0]) (function () {
    var hp = hdfPanels[0], rc = +R.hdf.rebClr || 1, BX = function (p) { var q = p.place, m = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]];
      [0, p.L].forEach(function (a) { [0, p.W].forEach(function (b) { [0, p.T].forEach(function (cc) { for (var i = 0; i < 3; i++) { var v = q.o[i] + a * q.u[i] + b * q.v[i] - cc * q.n[i]; m[i][0] = Math.min(m[i][0], v); m[i][1] = Math.max(m[i][1], v); } }); }); }); return m; };
    var hb0 = BX(hp), fp = [[hb0[0][0] - rc, hb0[0][1] + rc], null, [hb0[2][0] - rc, hb0[2][1] + rc]], yR = D - rebW, got = [];
    out.forEach(function (p) {
      if (!p.place || p === hp || p.kind === 'panel' || /FASADAS|DURYS|STALC|PLAUSAS/.test(p.role || '')) return;
      var b = BX(p), ax = [0, 2].filter(function (i) { return Math.abs(b[i][1] - b[i][0] - p.T) < 0.01; })[0];
      if (ax == null || b[1][1] < yR + 0.5 || b[1][1] > D + 0.01) return;   // standing across x or lying across z, reaching the back
      var oth = ax === 0 ? 2 : 0, lo = Math.max(b[ax][0], fp[ax][0]), hi = Math.min(b[ax][1], fp[ax][1]);
      if (hi - lo < 0.5 || hi - lo > p.T - 0.5 || Math.min(b[oth][1], fp[oth][1]) - Math.max(b[oth][0], fp[oth][0]) < 1) return;   // the sheet reaches part-way into it
      var wb = [[0, 0], [Math.max(b[1][0], yR), b[1][1]], [0, 0]]; wb[ax] = [lo, hi]; wb[oth] = b[oth].slice();
      var q = p.place, loc = function (vec, sg) { var r = [1e9, -1e9]; [0, 1].forEach(function (i) { [0, 1].forEach(function (j) { [0, 1].forEach(function (k) {
        var w = [wb[0][i] - q.o[0], wb[1][j] - q.o[1], wb[2][k] - q.o[2]], v = sg * (w[0] * vec[0] + w[1] * vec[1] + w[2] * vec[2]); r[0] = Math.min(r[0], v); r[1] = Math.max(r[1], v); }); }); }); return r; };
      var A = loc(q.u, 1), Bv = loc(q.v, 1), Cn = loc(q.n, -1), rd = Math.round((Cn[1] - Cn[0]) * 100) / 100, face = Cn[0] < 0.01 ? 'A' : 'B';
      if (rd > p.T - R.rout.skin + 1e-6) { warn.push(p.name + ': plaušo falcas ' + num(rd) + ' mm per gilus — paliekama ' + R.rout.skin + ' mm'); return; }
      var g = { x0:Math.max(0, A[0]), x1:Math.min(p.L, A[1]), y0:Math.max(0, Bv[0]), y1:Math.min(p.W, Bv[1]), face:face, depth:rd, name:'PLAUSO_FALCAS', reb:true };
      /* a hole the rebate would open into (as deep as it goes on that face, or a bore in an end at mid-thickness): said, not moved */
      var zf = function (h) { return h.through ? [0, p.T] : h.face === face ? [0, h.depth] : [p.T - h.depth, p.T]; };
      var hit = p.holes.some(function (h) { var r = h.d / 2, z = zf(h); return h.x + r > g.x0 && h.x - r < g.x1 && h.y + r > g.y0 && h.y - r < g.y1 && z[0] < rd; }) ||
                (p.edges || []).some(function (e) { var r = e.d / 2, z0 = p.T / 2 - r; if (z0 >= rd) return false;
                  return e.edge === 'x0' || e.edge === 'x1' ? e.pos + r > g.y0 && e.pos - r < g.y1 && (e.edge === 'x0' ? g.x0 < e.depth : g.x1 > p.L - e.depth) : e.pos + r > g.x0 && e.pos - r < g.x1 && (e.edge === 'y0' ? g.y0 < e.depth : g.y1 > p.W - e.depth); });
      if (hit) warn.push(p.name + ': plaušo falcas kerta jungčių ar furnitūros skyles — patikrinkite');
      (p.grooves = p.grooves || []).push(g); p.note += ', falcas plaušui ' + num(rebW) + '×' + num(rd) + (face === 'A' ? '' : ' (kitoje pusėje)'); got.push(p.role);
    });
    if (got.length < 4) warn.push('plaušo falcas tik ' + got.length + ' detalėse iš 4 (šonai, dugnas, viršus) — patikrinkite, ar plaušas laikosi');
  })();
"""

PATCHES = [
    ('engine', "  hdf: { t:3, inset:2, mat:'HDF 3 mm' }", "  hdf: { t:3, inset:2, mat:'HDF 3 mm', rebW:4, rebD:8, rebClr:1 }"),
    ('engine', "  var tb = backTop ? t : anyHdf ? hdfT : 0;        // depth taken by the back behind the sides",
     "  var hdfReb = anyHdf && !backTop && o.hdfMount === 'in';   // įfrezuojamas plaušas: in a rebate, not on the back (rebate_patches.py)\n"
     "  if (hdfReb) { var rbWhy = !colBacks.every(function (b) { return b === 'hdf'; }) ? 'ne visose kolonose plaušas'\n"
     "      : o.top !== 'full' && ((o.rails || {}).back !== 'h' || (o.rails || {}).bottom) ? 'viršuje reikia vienos gulsčios galinės juostos'\n"
     "      : +o.bottomD > 0 && +o.bottomD < D - 0.5 ? 'dugnas sutrumpintas' : '';\n"
     "    if (rbWhy) { warn.push('plaušas neįfrezuojamas (' + rbWhy + ') — prikalamas ant galo'); hdfReb = false; } }\n"
     "  var rebW = hdfReb ? (+R.hdf.rebW || 4) : 0, rebD = +R.hdf.rebD || 8;\n"
     "  var tb = backTop ? t : anyHdf && !hdfReb ? hdfT : 0;        // depth taken by the back behind the sides"),
    ('engine', "(backV || rl.bottom) ? t : 0; };   // shelves stop", "(backV || rl.bottom) ? t : rebW; };   // shelves stop"),
    ('engine', "y1p = Dside - ((backV || rl.bottom) ? t : 0), Dp", "y1p = Dside - ((backV || rl.bottom) ? t : rebW), Dp"),
    ('engine', "    grp.forEach(function (g, i) {\n      var ph = panel(nm('PLAUSAS'",
     "    if (hdfReb) {   // one sheet in the rebates: rebD − 1 into the sides, the bottom and the top, 1 mm in from the back edge\n"
     "      var rIn = rebD - (+R.hdf.rebClr || 1), xa = t - rIn, za = t - rIn, phr = panel(nm('PLAUSAS'), 'PLAUSAS', W - 2*t + 2*rIn, H - 2*t + 2*rIn, hdfT, 'plaušo nugara — įstatoma į išfrezuotą falcą ' + num(rebW) + '×' + num(rebD) + ', nekalama');\n"
     "      place(phr, [xa, D - rebW + hdfT, za], X, Z, Y); phr.mat = mat.hdf || R.hdf.mat; hdfPanels.push(phr); grp = [];\n"
     "    }\n"
     "    grp.forEach(function (g, i) {\n      var ph = panel(nm('PLAUSAS'"),
    ('engine', "    hw.push({ item:'Kabės / vinutės plaušui', qty:1, unit:'kompl.' });", "    if (!hdfReb) hw.push({ item:'Kabės / vinutės plaušui', qty:1, unit:'kompl.' });"),
    ('engine', "  if (hb) {   // lift the carcass: the sides' bottom edges stand at z = 0", REB_JS + "  if (hb) {   // lift the carcass: the sides' bottom edges stand at z = 0"),
    # the cabinet's back: how the plaušas goes on
    ('app', "  if (anyS) h += dd(b + 'backMount'",
     "  if (bs.indexOf('hdf') >= 0) h += dd(b + 'hdfMount', o.hdfMount === 'in' ? 'in' : 'nail', [['nail', S.lang === 'lt' ? 'Prikalamas ant galo' : 'Nailed on the back'], ['in', S.lang === 'lt' ? 'Įfrezuojamas (falcas)' : 'Set in a rebate']], S.lang === 'lt' ? 'Plaušas' : 'Fibreboard');\n"
     "  if (anyS) h += dd(b + 'backMount'"),
    # per type in Settings, and on a new cabinet / a type change
    ('app', "['bottom', S.lang === 'lt' ? 'Dugnas po / tarp šonų'",
     "['hdfMount', S.lang === 'lt' ? 'Plaušas' : 'Fibreboard back', [['nail', S.lang === 'lt' ? 'Prikalamas ant galo' : 'Nailed on the back'], ['in', S.lang === 'lt' ? 'Įfrezuojamas (falcas)' : 'Set in a rebate']]], ['bottom', S.lang === 'lt' ? 'Dugnas po / tarp šonų'"),
    ('app', "bottom:ty.bottom === 'inside' ? 'inside' : 'under', bottomZ:0 };", "bottom:ty.bottom === 'inside' ? 'inside' : 'under', bottomZ:0, hdfMount:ty.hdfMount === 'in' ? 'in' : 'nail' };"),
    ('app', "['joinery', 'top', 'back', 'backFix', 'topOverFacade', 'legs', 'topMount', 'bottom']", "['joinery', 'top', 'back', 'backFix', 'topOverFacade', 'legs', 'topMount', 'bottom', 'hdfMount']"),
    # the note under the back: nailed on — or in the rebate
    ('app', "  if (bs.indexOf('hdf') >= 0) h += '<p class=\"note\" style=\"margin:4px 0 0\">' + t('bHdfNote') + '</p>';",
     "  if (bs.indexOf('hdf') >= 0) h += '<p class=\"note\" style=\"margin:4px 0 0\">' + (o.hdfMount === 'in' ? (S.lang === 'lt' ? 'Plaušas įstatomas į falcą ' + E.R.hdf.rebW + '×' + E.R.hdf.rebD + ', išfrezuotą šonų, dugno ir viršaus (galinės juostos) gale — iš šono nesimato, nekalamas. Šonai — per visą gylį.' : 'The fibreboard sits in a ' + E.R.hdf.rebW + '×' + E.R.hdf.rebD + ' rebate routed along the back of the sides, the bottom and the top (back rail) — not seen from the side, not nailed. The sides run the full depth.') : t('bHdfNote')) + '</p>';"),
]

# the warnings in English (after the first handle pair, so that the model's own anchor at the head of the list still holds)
import json as _json
from grip_patches import GRIP_EN as _GEN
REB_EN = [
    ["plaušas neįfrezuojamas (", "the fibreboard is not set in a rebate ("], ["ne visose kolonose plaušas", "not every column has a fibreboard back"], ["už orkaitės ar šaldytuvo plaušo nėra", "no fibreboard behind the oven or the fridge"],
    ["viršuje reikia vienos gulsčios galinės juostos", "the top needs one flat back rail"], [") — prikalamas ant galo", ") — nailed on the back"],
    [": plaušo falcas kerta jungčių ar furnitūros skyles — patikrinkite", ": the fibreboard rebate cuts into connector or fitting holes — check"],
    [": plaušo falcas ", ": the fibreboard rebate "], [" mm per gilus — paliekama ", " mm too deep — leaving "],
    ["plaušo falcas tik ", "the fibreboard rebate only in "], [" detalėse iš 4 (šonai, dugnas, viršus) — patikrinkite, ar plaušas laikosi", " of 4 parts (sides, bottom, top) — check the fibreboard is held"],
]
_g0 = _json.dumps(_GEN[0], ensure_ascii=False)
PATCHES.append(('app', _g0 + ', ', _g0 + ', ' + ', '.join(_json.dumps(p, ensure_ascii=False) for p in REB_EN) + ', '))
