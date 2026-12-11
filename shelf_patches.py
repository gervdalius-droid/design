# Shelves (Dec 11): each shelf of a section can be fixed (joined like a fixed shelf) or adjustable, or as the section says
# (s.shelfFix[m] 'fix' / 'adj' / ''); the shelf-pin row takes any number of holes (c.cnc.pinsN: 3, 5, 7 …; old row = 5).
PIN_HELPER = r'''/* shelf-pin row: the holes at a shelf's pin height — c.cnc.pinsN in all (one under the shelf, the rest every pitch below / above), else the rule's ±extra */
function pinRowXs(xc, o) { var pr = R.pins, n = Math.round(+(o && o.pinsN)) > 0 ? Math.min(25, Math.round(+o.pinsN)) : 2 * pr.extra + 1, up = Math.floor((n - 1) / 2), dn = n - 1 - up, r = [], k;
  for (k = 1; k <= dn; k++) r.push(xc - k * pr.pitch); for (k = 1; k <= up; k++) r.push(xc + k * pr.pitch); return r; }
'''
PATCHES = [
    ('engine', "function cncDefaults(c) {", PIN_HELPER + "function cncDefaults(c) {"),
    ('engine', "        var manual = Array.isArray(s.shelfPos) && (s.shelfMode === 'manual'", "        var nAdjS = 0, manual = Array.isArray(s.shelfPos) && (s.shelfMode === 'manual'"),
    ('engine', "          shelves.push({ z:zc - t/2, sec:si, fixed:s.shelfAdj === false, col:col }); shInf.zc.push(zc);",
               "          var sfx = s.shelfFix && s.shelfFix[m], fxd = sfx === 'fix' ? true : sfx === 'adj' ? false : s.shelfAdj === false;   // this shelf fixed / adjustable, or as the section says\n"
               "          shelves.push({ z:zc - t/2, sec:si, fixed:fxd, col:col }); shInf.zc.push(zc); if (!fxd) nAdjS++;"),
    ('engine', "        if (s.shelfAdj !== false) hw.push({ item:'Lentynų laikikliai', qty:4*ns, unit:'vnt.' });",
               "        if (nAdjS) hw.push({ item:'Lentynų laikikliai', qty:4*nAdjS, unit:'vnt.' });"),
    ('engine', "        if (o.pins === 'row') for (var k = 1; k <= pr.extra; k++) { xs.push(xc - k*pr.pitch); xs.push(xc + k*pr.pitch); }",
               "        if (o.pins === 'row') pinRowXs(xc, o).forEach(function (v) { xs.push(v); });"),
    ('engine', "        if (o.pins === 'row') for (var q = 1; q <= pr.extra; q++) { xs.push(xc3 - q*pr.pitch); xs.push(xc3 + q*pr.pitch); }",
               "        if (o.pins === 'row') pinRowXs(xc3, o).forEach(function (v) { xs.push(v); });"),
    ('engine', "    var zs = [zc]; if (bx.pinRow) for (var k = 1; k <= pr.extra; k++) zs.push(zc - k*pr.pitch, zc + k*pr.pitch);",
               "    var zs = [zc]; if (bx.pinRow) pinRowXs(zc, o).forEach(function (v) { zs.push(v); });"),
    ('app', "pinRow:'Eilė ±2 kas 32'", "pinRow:'Eilė kas 32 mm'"),
    ('app', "pinRow:'Row ±2 at 32'", "pinRow:'Row at 32 mm'"),
    ('app', "      '<input id=\"' + id + '\" type=\"text\" inputmode=\"decimal\" data-bind=\"c.sections.' + i + '.shelfPos.' + q + '\" data-num=\"1\" data-empty=\"1\" value=\"' + (own ? esc(fmt(pos[q])) : '') + '\" placeholder=\"' + (real != null ? fmt(Math.round(real * 10) / 10) : '') + '\">' +",
            "      '<input id=\"' + id + '\" type=\"text\" inputmode=\"decimal\" data-bind=\"c.sections.' + i + '.shelfPos.' + q + '\" data-num=\"1\" data-empty=\"1\" value=\"' + (own ? esc(fmt(pos[q])) : '') + '\" placeholder=\"' + (real != null ? fmt(Math.round(real * 10) / 10) : '') + '\">' +\n"
            "      (function () { var sf = s.shelfFix && s.shelfFix[q], v0 = sf === 'fix' || sf === 'adj' ? sf : '', all = s.shelfAdj === false ? (S.lang === 'en' ? 'fixed' : 'fiksuota') : (S.lang === 'en' ? 'adjustable' : 'kilnojama');   // this shelf: fixed / adjustable / as the section\n"
            "        return '<select class=\"fh-fix\" style=\"width:116px;min-width:116px;padding:0 20px 0 7px\" title=\"' + (S.lang === 'en' ? 'As all: ' : 'Kaip visos: ') + all + '\" data-bind=\"c.sections.' + i + '.shelfFix.' + q + '\" aria-label=\"' + (S.lang === 'en' ? 'Shelf ' : 'Lentyna ') + (q + 1) + '\">' + [['', S.lang === 'en' ? 'As all' : 'Kaip visos'], ['fix', S.lang === 'en' ? 'Fixed' : 'Fiksuota'], ['adj', S.lang === 'en' ? 'Adjustable' : 'Kilnojama']].map(function (o2) { return '<option value=\"' + o2[0] + '\"' + (o2[0] === v0 ? ' selected' : '') + '>' + o2[1] + '</option>'; }).join('') + '</select>'; })() +"),
    # each fixed shelf its own joint (key shelf1, shelf2 …; an old project's common 'shelf' setting stays their default)
    ('engine', "    var J0 = J[key] || {}, split", "    var J0 = J[key] || (/^shelf\\d+$/.test(key) && J.shelf) || {}, split"),
    ('engine', "  var shelfPanels = [];\n  shelves.forEach(function (s, i) {", "  var shelfPanels = [], nFixSh = 0;\n  shelves.forEach(function (s, i) {"),
    ('engine', "      endJoint(p, Lc, s.oven ? joint('oven', dF, 'shelf', s.fridge ? 'šaldytuvo nišos lentynos' : 'orkaitės atramos') : joint('shelf', dF, 'shelf', 'fiksuotos lentynos'), 'B',",
               "      var kSh = s.oven ? 'oven' : 'shelf' + (++nFixSh);   // every fixed shelf its own joint\n"
               "      endJoint(p, Lc, s.oven ? joint('oven', dF, 'shelf', s.fridge ? 'šaldytuvo nišos lentynos' : 'orkaitės atramos') : joint(kSh, dF, 'shelf', 'fiksuota lentyna ' + nFixSh), 'B',"),
    ('engine', "      if (cols === 1) seam(s.oven ? 'oven' : 'shelf', [t, sb, s.z + t/2], Y, dF);\n      else { seamS(s.oven ? 'oven' : 'shelf', 'L', [ix0(k), sb, s.z + t/2], Y, dF); seamS(s.oven ? 'oven' : 'shelf', 'R', [ix1(k), sb, s.z + t/2], Y, dF); }",
               "      if (cols === 1) seam(kSh, [t, sb, s.z + t/2], Y, dF);\n      else { seamS(kSh, 'L', [ix0(k), sb, s.z + t/2], Y, dF); seamS(kSh, 'R', [ix1(k), sb, s.z + t/2], Y, dF); }"),
    ('app', "function tJ(k) { if (/^jk_b_/.test(k))", "function tJ(k) { var mS = /^jk_shelf(\\d+)$/.exec(k); if (mS) return (S.lang === 'en' ? 'Fixed shelf ' : 'Fiksuota lentyna ') + mS[1];\n  if (/^jk_b_/.test(k))"),
]
