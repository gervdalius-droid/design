"""No fibreboard (plaušas) behind a built-in oven, microwave or fridge (the owner's rule, 2027-01-01): the appliance needs the air and its plug
and pipes are there. c.cnc.hdfOpen = true: the nailed back is made in pieces, above and below the appliance, and left out behind it. A piece ends on
the board that closes the niche (the top face of its floor, the underside of its ceiling), nailed to the sides and to that board where it reaches the back; a strip under
100 mm is not made. The sides keep their depth (D − 3). Without the option every cabinet is built exactly as before. ai.ngineer sets it on
oven and fridge units. The same is in worxmax (db-hub: builder/index.html, viewer.html and the engine copies in offer)."""
ENGINE = [
    # with the back in pieces above and below the appliance the short bottom is meant to be there: nothing to warn about
    ("  if (shortBot && !airAuto && (tb > 0 || anyInside))", "  if (shortBot && !airAuto && !o.hdfOpen && (tb > 0 || anyInside))"),
    # here adjacent columns share one sheet; with an opening in one of them each column gets its own, nailed to half of the partition (as in worxmax)
    ("    colBacks.forEach(function (b, k) { if (b !== 'hdf') return; if (grp.length &&",
     "    colBacks.forEach(function (b, k) { if (b !== 'hdf') return; var pv = grp[grp.length - 1]; if (o.hdfOpen && pv && Math.abs(pv[1] - bnd[k]) < 0.01 && y1p > Dside - 0.01) { pv[3] = 1; grp.push([bnd[k], bnd[k + 1], 1, ins]); return; } if (grp.length &&"),
    ("else grp.push([bnd[k], bnd[k + 1]]); });", "else grp.push([bnd[k], bnd[k + 1], ins, ins]); });"),
    ("    grp.forEach(function (g, i) {\n      var ph = panel(nm('PLAUSAS' + (grp.length > 1 ? i + 1 : '')), 'PLAUSAS', g[1] - g[0] - 2*ins, H - 2*ins, hdfT,",
     """    /* c.cnc.hdfOpen: nothing behind an oven, a microwave or a fridge (hdf_patches.py) — the sheet in pieces above and below it, each ending on the board
       that closes the niche (the top face of its floor, the underside of its ceiling) */
    var sheets = [];
    grp.forEach(function (g) {
      var opens = [], z = ins;
      if (o.hdfOpen) for (var k = 0; k < cols; k++) { if (bnd[k] < g[0] - 0.01 || bnd[k + 1] > g[1] + 0.01) continue;
        var qs = (c.sections || []).filter(function (s) { return Math.min(cols - 1, Math.max(0, Math.floor(+s.col || 0))) === k; }), nF = qs.filter(function (s) { return s.fill; }).length;
        var hF = nF ? Math.max(0, Hz - qs.reduce(function (a, s) { return a + (s.fill ? 0 : Math.max(0, +s.height || 0)); }, 0)) / nF : 0, y = zBotF;
        qs.forEach(function (s, i) { var a = y, b = y + (s.fill ? hF : Math.max(0, +s.height || 0)); y = b; if (s.kind !== 'oven' && !(s.kind === 'doors' && s.fridge)) return;
          var za = a, zb = b; shelves.forEach(function (q) { if (!q.fixed || (q.col || 0) !== k) return; if (a > q.z - 1 && a < q.z + t + 1) za = Math.max(za, q.z + t); if (b > q.z - 1 && b < q.z + t + 1) zb = Math.min(zb, q.z); });
          opens.push([i === 0 ? 0 : za, i === qs.length - 1 ? H : zb]); });
      }
      opens.sort(function (a, b) { return a[0] - b[0]; }).concat([[H - ins, H]]).forEach(function (q) { if (q[0] - z >= (opens.length ? 100 : 0)) sheets.push([g[0] + g[2], g[1] - g[3], z, q[0]]); z = Math.max(z, q[1]); });
    });
    sheets.forEach(function (g, i) {
      var ph = panel(nm('PLAUSAS' + (sheets.length > 1 ? i + 1 : '')), 'PLAUSAS', g[1] - g[0], g[3] - g[2], hdfT,"""),
    ("      place(ph, [g[0] + ins, D, ins], X, Z, Y);", "      place(ph, [g[0], D, g[2]], X, Z, Y);"),
]
NAILS = [("    if (!hdfReb) hw.push({ item:'Kabės / vinutės plaušui'", "    if (!hdfReb && sheets.length) hw.push({ item:'Kabės / vinutės plaušui'")]
REBATE = [("      : +o.bottomD > 0 && +o.bottomD < D - 0.5 ? 'dugnas sutrumpintas' : '';",
           "      : +o.bottomD > 0 && +o.bottomD < D - 0.5 ? 'dugnas sutrumpintas'\n      : o.hdfOpen && (c.sections || []).some(function (s) { return s.kind === 'oven' || s.fridge; }) ? 'už orkaitės ar šaldytuvo plaušo nėra' : '';")]
PATCHES = [('engine', a, b) for a, b in ENGINE + NAILS + REBATE]
