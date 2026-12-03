# Blum rules from Blum E-SERVICES (Product Configurator, signed in as Dėdės Baldai, Dec 2026) and Blum's catalogue
# 2024/2025 — the numbers and where each came from are in docs/BLUM_RULES.md. Applied after the PATCHES of build.py, in
# this order; each `old` must match exactly once in the (already patched) live module.

PATCHES = [
    # ---- R: front fixing per box system (Blum "Front drilling distances" — measured from the box's reference line R = the top
    #      of the board under the box, and from the cabinet side's inner face + the front's overlay FA), LEGRABOX box sizes
    ('engine', "  shelf:  { clearW:2, setback:20 },",
               "  /* front fixing (Blum planning sheets): Ø10 × 12 holes at dx + FA from the front's side edge (FA = overlay over the\n"
               "     cabinet side), ys above the box's reference line R; TANDEMBOX C / D: + the gallery holder's hole */\n"
               "  ffix: { 'BLUM TANDEMBOX':{ dx:15.5, ys:[47.5, 79.5], gal:[207.5], galFor:['C', 'D'] },\n"
               "          'BLUM MERIVOBOX':{ dx:20.5, ys:[33.5, 65.5] },\n"
               "          'BLUM LEGRABOX':{ dx:14, by:{ N:[45.5, 61.5], M:[51, 83], K:[51, 83], C:[51, 83, 179], F:[51, 83, 179, 211, 243] } } },\n"
               "  /* LEGRABOX (Blum configurator, 16 mm chipboard base / back): base LW − 35 × NL − 10, back LW − 38 × back height standing\n"
               "     on the base; space from R (screw row R + 38): N 80, M 106, K 144, C 193, F 257; back screw holes 9 from its ends,\n"
               "     above the base (backHoles); drawer side heights N 66.5, M 90.5, K 128.5, C 177, F 241 */\n"
               "  lgx: { backH:{ N:39, M:63, K:101, C:148, F:212 }, space:{ N:80, M:106, K:144, C:193, F:257 }, sideH:{ N:66.5, M:90.5, K:128.5, C:177, F:241 },\n"
               "         backHoles:{ N:[19, 35], M:[19, 51], K:[19, 51, 83], C:[19, 51, 115, 131], F:[19, 51, 147, 179] }, holeEnd:9,\n"
               "         ded:35, backDed:38, shorter:10, baseUp:7.4, t:16, topGap:10 },\n"
               "  shelf:  { clearW:2, setback:20 },"),
    # ---- the runner types: LEGRABOX (new), MERIVOBOX gets its front fixing, TANDEMBOX its screw rows for the short lengths
    ('engine', '    "BLUM MERIVOBOX": { merivo:true, facade:null },',
               '    "BLUM MERIVOBOX": { merivo:true, facade:{ d:10, depth:12 } },\n'
               '    /* Blum LEGRABOX: cabinet profile 750 (40 kg) screw positions per nominal length (Blum "Cabinet profile fixing\n'
               '       positions"), the row 38 above the box\'s reference line R; the shop cuts base and back (lgxParts) */\n'
               '    "BLUM LEGRABOX": { lgx:true, marks:[19,37,69,243,261,293], up:38, fa:18, facade:{ d:10, depth:12 },\n'
               "                       perLen:'270: 19,37,69,197; 300: 19,37,69,229,261; 350: 19,37,69,229,261; 400: 19,37,69,243,261,293; 450: 19,37,69,243,261,293; 500: 19,37,69,243,261,293; 550: 19,37,69,243,261,293,357; 600: 19,37,69,243,261,293,357; 650: 19,28,37,69,243,261,293,357,453' },"),
    ('engine', '"BLUM TANDEMBOX": { marks:[19,28,37,261,293,453], up:33, fa:18,',
               "\"BLUM TANDEMBOX\": { marks:[19,28,37,261,293,453], up:33, fa:18, perLen:'270: 19,37,115,133; 300: 19,37,133,165; 350: 19,37,133,165; 400: 19,37,165,229; 450: 19,37,165,261',"),
    ('engine', '  if (!rt.ball) return rt.marks.slice();',
               '  if (!rt.ball) { var oL = rt.perLen ? lenList(rt.perLen, +rail || 500) : null; return (oL || rt.marks).slice().sort(function (a, c) { return a - c; }); }'),
    ('engine', 'var DRAWER_HW = ["BLUM TANDEM", "BLUM TANDEMBOX", "BLUM MERIVOBOX",',
               'var DRAWER_HW = ["BLUM TANDEM", "BLUM TANDEMBOX", "BLUM LEGRABOX", "BLUM MERIVOBOX",'),
    # ---- MERIVOBOX chipboard back: the back fixing's screw holes (Blum: 11 from the back's ends, 10 and 42 under its top)
    ('engine', "  place(pg, [bx0, ctx.y0 + BD, zs], X, Z, neg(Y)); pg.mat = ctx.mat; pg.eb.y1 = ctx.eb; pg.drawerOf = ctx.pname;",
               "  place(pg, [bx0, ctx.y0 + BD, zs], X, Z, neg(Y)); pg.mat = ctx.mat; pg.eb.y1 = ctx.eb; pg.drawerOf = ctx.pname;\n"
               "  [11, BW - 11].forEach(function (x) { [10, 42].forEach(function (d) { if (pk.backH - d > 5) hole(pg, 'A', x, pk.backH - d, R.legs.markD, R.legs.markDepth, { mark:true }); }); });   // back fixing screws (Blum)"),
    # ---- the front fixing holes from the box's reference line and the front's real overlay, every system (frontFix)
    ('engine', "function merivoPick(want, ext, room) {",
               "/* LEGRABOX height for a box: the highest of F, C, K, M, N whose space (R.lgx.space, from R) fits under `room`; a chosen\n"
               "   one that does not fit falls back to the auto one (with a note) */\n"
               "function lgxPick(want, room) {\n"
               "  var G = R.lgx, fits = function (k) { return +G.space[k] <= room + 0.01; }, auto = ['F', 'C', 'K', 'M', 'N'].filter(fits)[0] || null;\n"
               "  var code = want && want !== 'auto' && G.space[want] ? want : auto, note = '';\n"
               "  if (code && !fits(code)) { note = 'LEGRABOX ' + code + ' (' + G.space[code] + ' mm) netelpa — ' + (auto ? 'imamas ' + auto : 'per žemas fasadas'); code = auto; }\n"
               "  return code ? { code:code, backH:+G.backH[code], space:+G.space[code], note:note } : null;\n"
               "}\n"
               "/* LEGRABOX parts for one drawer: the 16 mm base and chipboard back (on the base, at its rear), the back's screw marks,\n"
               "   Blum's part numbers; ctx as tbParts (axis = the cabinet profile row) */\n"
               "function lgxParts(ctx, warnOnce) {\n"
               "  var G = R.lgx, LW = ctx.x1 - ctx.x0, rail = +ctx.rail || 500, Rz = ctx.axis - +R.runner['BLUM LEGRABOX'].up, bt = +G.t || 16;\n"
               "  var pk = lgxPick(ctx.want, ctx.top - Rz);\n"
               "  if (!pk) { warnOnce(ctx.lbl + ': fasadas per žemas LEGRABOX dėžei (N ' + G.space.N + ' mm) — dėžė nepridėta'); return null; }\n"
               "  if (pk.note) warnOnce(ctx.lbl + ': ' + pk.note);\n"
               "  if (rail + 3 > ctx.room + 0.01) warnOnce(ctx.lbl + ': LEGRABOX ' + rail + ' mm reikia ' + num(rail + 3) + ' mm vidinio gylio, yra ' + num(ctx.room));\n"
               "  var BW = LW - +G.ded, BD = rail - +G.shorter, bx0 = ctx.x0 + +G.ded / 2, zs = Rz + +G.baseUp;\n"
               "  if (BW < 100) { warnOnce(ctx.lbl + ': anga per siaura LEGRABOX dėžei — dėžė nepridėta'); return null; }\n"
               "  if (!ctx.matOwn && ctx.carcT && Math.abs(ctx.carcT - bt) > 0.3) warnOnce('LEGRABOX dugnas ir galas pjaunami iš ' + num(bt) + ' mm plokštės, korpusas ' + num(ctx.carcT) + ' mm — nurodykite stalčių dugno / galo medžiagą (' + num(bt) + ' mm)');\n"
               "  var pb = panel(ctx.name('DUGNAS'), 'STALC_DUGNAS', BW, BD, bt, ctx.lbl + ', LEGRABOX ' + pk.code + ' dugnas (LW − ' + num(+G.ded) + ', NL − ' + num(+G.shorter) + '), priekis Y=0');\n"
               "  place(pb, [bx0, ctx.y0, zs + bt], X, Y, Z); pb.mat = ctx.mat; pb.drawerOf = ctx.pname;\n"
               "  var GW = LW - +G.backDed, gx0 = ctx.x0 + +G.backDed / 2;\n"
               "  var pg = panel(ctx.name('GALAS'), 'STALC_GALAS', GW, pk.backH, bt, ctx.lbl + ', LEGRABOX ' + pk.code + ' galas (LW − ' + num(+G.backDed) + '), stovi ant dugno gale, apačia Y=0');\n"
               "  place(pg, [gx0, ctx.y0 + BD - bt, zs + bt], X, Z, neg(Y)); pg.mat = ctx.mat; pg.eb.y1 = ctx.eb; pg.drawerOf = ctx.pname;\n"
               "  [+G.holeEnd, GW - +G.holeEnd].forEach(function (x) { (G.backHoles[pk.code] || []).forEach(function (y) { if (y < pk.backH - 4) hole(pg, 'A', x, y, R.legs.markD, R.legs.markDepth, { mark:true }); }); });   // back fixing screws (Blum)\n"
               "  var h = pk.code, nl = Math.round(rail), hw = [{ item:'BLUM LEGRABOX šonai ' + h + ' (770' + h + nl + '2S)', qty:1, unit:'kompl.' },\n"
               "    { item:'BLUM LEGRABOX fasado tvirtinimas ' + (h === 'F' ? 'ZF7C70E2 + ZF7M70E2' : 'ZF7' + h + '70E2'), qty:h === 'F' ? 2 : 1, unit:'kompl.' },\n"
               "    { item:'BLUM LEGRABOX MDP galo tvirtinimas ZB7' + h + '000S', qty:1, unit:'kompl.' }];\n"
               "  return { parts:[pb, pg], pick:pk, hw:hw, box:{ code:pk.code, backH:pk.backH, zs:zs, bx0:bx0, bx1:bx0 + BW, y0:ctx.y0, len:BD } };\n"
               "}\n"
               "/* which box a front gets (TANDEMBOX M / C / D, LEGRABOX N … F), from the same rule the box uses */\n"
               "function boxCode(hwN, s, fTop, innerTop, R0) {\n"
               "  if (hwN === 'BLUM TANDEMBOX' && R.tbox) { var a = tbPick(s.tbH, Math.min(fTop - +R.tbox.topGap, innerTop) - R0); return a ? a.code : 'M'; }\n"
               "  if (hwN === 'BLUM LEGRABOX') { var b = lgxPick(s.lgxH, Math.min(fTop - +R.lgx.topGap, innerTop) - R0); return b ? b.code : 'M'; }\n"
               "  return '';\n"
               "}\n"
               "/* the front fixing holes (or Ø5 marks) of a TANDEMBOX / MERIVOBOX / LEGRABOX front: w × h front, its bottom edge at fb,\n"
               "   the box's reference line at R0 (same z), faL / faR = how far the front's edges stand out past the cabinet sides' inner\n"
               "   faces (Blum's FA); face A = the front's inner side */\n"
               "function frontFix(p, w, h, fb, hwN, R0, faL, faR, mk, warnOnce, code) {\n"
               "  var F = R.ffix[hwN]; if (!F) return;\n"
               "  var fc = (R.runner[hwN] || {}).facade || {}, tb = (R.runner['BLUM TANDEMBOX'] || {}).facade || {}, d = +fc.d || +tb.d || 10, dep = +fc.depth || +tb.depth || 12;\n"
               "  var ys = F.by ? (F.by[code] || F.by.M) : F.ys.concat(F.gal && F.galFor.indexOf(code) >= 0 ? F.gal : []);\n"
               "  ys.forEach(function (yy) { var y = R0 + yy - fb;\n"
               "    if (y > h - 8 || y < 8) { warnOnce('fasadas ' + num(w) + '×' + num(h) + ': per žemas ' + hwN.replace('BLUM ', '') + ' tvirtinimo skylei ' + num(y) + ' mm — praleista'); return; }\n"
               "    [faL + F.dx, w - faR - F.dx].forEach(function (x) { if (mk) hole(p, 'A', x, y, R.legs.markD, R.legs.markDepth, { mark:true }); else hole(p, 'A', x, y, d, dep); }); });\n"
               "}\n"
               "function merivoPick(want, ext, room) {"),
    ('engine', "      fc = Object.assign({}, fc, { ys:fc.ys.map(function (y) { return y + dyF; }), yGallery:fc.yGallery + dyF });\n",
               "      var k0 = f.col || 0, s0 = (c.sections || []).filter(function (q) { return Math.min(cols - 1, Math.max(0, Math.floor(+q.col || 0))) === k0; })[f.sec] || {};\n"
               "      var R0 = Math.max(t, f.bottom + runnerFa(rt)), iTop0 = (topFull ? H - t : (rl.front === 'v' ? H - rw : H - t)) - 3;\n"
               "      frontFix(p, f.w, f.h, f.bottom, f.hw, R0, ix0(k0) - f.x, f.x + f.w - ix1(k0), mk, warnOnce, boxCode(f.hw, s0, f.bottom + f.h, iTop0, R0));\n"
               "      if (false) {\n"),
    ('engine', "      if (f.h >= 250) p.warnings.push('TANDEMBOX viršutinė tvirtinimo skylė 225.5 — patikrinti pagal Blum lentelę šiam stalčiaus aukščiui');\n",
               "      }\n"),
    ('engine', "        if (rt && rt.facade && o.tbFront !== 'off') { var fc = rt.facade, mk = o.tbFront === 'mark';\n"
               "          [fc.fromSide, FW - fc.fromSide].forEach(function (x) { fc.ys.concat(hD >= 250 ? [fc.yGallery] : []).forEach(function (y) { if (y > hD - 1) return; if (mk) hole(p, 'A', x, y, R.legs.markD, R.legs.markDepth, { mark:true }); else hole(p, 'A', x, y, fc.d, fc.depth); }); }); }",
               "        if (rt && rt.facade && o.tbFront !== 'off') { var mk = o.tbFront === 'mark', R0f = Math.max(zlo, fb + runnerFa(rt));\n"
               "          frontFix(p, FW, hD, fb, hwN, R0f, cx[0] - x0, x0 + FW - cx[1], mk, warnOnce, boxCode(hwN, fr0, fb + hD, zhi - 3, R0f)); }"),
    # ---- LEGRABOX boxes: a cabinet's drawer sections …
    ('engine', "    var fp = out.filter(function (q) { return q.name === f.pname; })[0]; if (fp) fp.tb = res.box; f.tb = res.box;\n  });",
               "    var fp = out.filter(function (q) { return q.name === f.pname; })[0]; if (fp) fp.tb = res.box; f.tb = res.box;\n  });\n"
               "  /* ---- Blum LEGRABOX: the shop cuts the base and the chipboard back (lgxParts) */\n"
               "  facades.forEach(function (f) {\n"
               "    var rt = R.runner[f.hw]; if (!rt || !rt.lgx) return;\n"
               "    var k = f.col || 0, s2 = (c.sections || []).filter(function (q) { return Math.min(cols - 1, Math.max(0, Math.floor(+q.col || 0))) === k; })[f.sec] || {}, rail = +s2.rail || 500;\n"
               "    var lbl2 = 'stalčius ' + (cols > 1 ? (k + 1) + '.' : '') + (f.sec + 1) + '.' + (f.idx + 1), up = +rt.up;\n"
               "    var innerTop = (topFull ? H - t : (rl.front === 'v' ? H - rw : H - t)) - 3, nb = nBox + 1;\n"
               "    var res = lgxParts({ x0:ix0(k), x1:ix1(k), y0:0, axis:Math.max(t + up, f.bottom + runnerFa(rt) + up), top:Math.min(f.bottom + f.h - +R.lgx.topGap, innerTop), room:Dside - clearBackK(k), rail:rail,\n"
               "      want:s2.lgxH, name:function (q) { return nm('STALC' + nb + '_' + q); }, mat:mDrw, matOwn:!!mat.drawer, carcT:t, eb:eCarc, pname:f.pname, lbl:lbl2 }, warnOnce);\n"
               "    if (!res) return;\n"
               "    nBox++; res.parts.forEach(function (q) { out.push(q); }); res.hw.forEach(function (h) { hw.push(h); });\n"
               "    var fp = out.filter(function (q) { return q.name === f.pname; })[0]; if (fp) fp.lg = res.box; f.lg = res.box; f.tbH = res.pick.code;\n"
               "  });"),
    # … and the drawer fronts of a 3-D construction
    ('engine', "          if (tres) { nBoxF++; tres.parts.forEach(function (q) { out.push(q); }); tres.hw.forEach(function (h) { hw.push(h); }); p.tb = f.tb = tres.box; } }",
               "          if (tres) { nBoxF++; tres.parts.forEach(function (q) { out.push(q); }); tres.hw.forEach(function (h) { hw.push(h); }); p.tb = f.tb = tres.box; } }\n"
               "        if (rt.lgx) { var nbL = nBoxF + 1;\n"
               "          var lres = lgxParts(Object.assign({}, ctx, { top:Math.min(fb + hD - +R.lgx.topGap, zhi - 3), rail:rail, want:fr0.lgxH, name:function (q) { return nm('STALC' + nbL + '_' + q); }, mat:mDrw, matOwn:!!mat.drawer, carcT:t, eb:eCarc }), warnOnce);\n"
               "          if (lres) { nBoxF++; lres.parts.forEach(function (q) { out.push(q); }); lres.hw.forEach(function (h) { hw.push(h); }); p.lg = f.lg = lres.box; } }"),
    # ---- hinges: Blum CLIP top BLUMOTION 110° — the cup's boring distance TB from the door's real overlay FA over the side
    #      (Blum overlay tables: full overlay 71B3550 FA = TB + 11 − MD, half overlay 71B3650 FA = TB + 1.5 − MD, inset 71B3750
    #      FA = TB − 7; MD = mounting plate 0 / 3 / 6 / 9 mm, cruciform 173L61x0; TB 3 … 7); the cup centre is TB + 17.5 from the edge
    ('engine', "var hingesPerDoor = function (h) {",
               "/* which Blum hinge a door with overlay fa needs, its boring distance tb and mounting plate md (R.hinge.autoTB) */\n"
               "function hingeApp(fa) {\n"
               "  var app = fa >= 10 ? 'full' : fa > 0.5 ? 'half' : 'inset', k = app === 'full' ? 11 : app === 'half' ? 1.5 : -7, mds = app === 'inset' ? [0] : [0, 3, 6, 9], md = 0, tb = null;\n"
               "  for (var i = 0; i < mds.length; i++) { var v = fa - k + mds[i]; if (v >= 3 - 1e-6 && v <= 7 + 1e-6) { md = mds[i]; tb = v; break; } }\n"
               "  var ok = tb != null; if (!ok) tb = Math.max(3, Math.min(7, fa - k));\n"
               "  tb = Math.round(tb * 10) / 10;\n"
               "  return { app:app, tb:tb, md:md, ok:ok, cup:tb + 17.5, code:app === 'full' ? '71B3550' : app === 'half' ? '71B3650' : '71B3750', plate:'173L61' + md + '0',\n"
               "           name:(app === 'full' ? 'pilna užlaida' : app === 'half' ? 'pusė užlaidos' : 'įleistos') };\n"
               "}\n"
               "var hingesPerDoor = function (h) {"),
    ('engine', "      var hr = R.hinge, xc = d.hingeLeft ? hr.cupFromEdge : d.w - hr.cupFromEdge, dir = d.hingeLeft ? 1 : -1;",
               "      var hr = R.hinge, kH = d.col || 0, faH = d.hingeLeft ? ix0(kH) - d.x : d.x + d.w - ix1(kH), hA = hingeApp(faH), cupE = hr.autoTB !== false ? hA.cup : hr.cupFromEdge;\n"
               "      var xc = d.hingeLeft ? cupE : d.w - cupE, dir = d.hingeLeft ? 1 : -1;\n"
               "      p.note += '; Blum ' + hA.code + ' (' + hA.name + ', užlaida ' + num(Math.round(faH * 10) / 10) + '), TB ' + num(hA.tb) + ', plokštelė ' + hA.md + ' mm ' + hA.plate;\n"
               "      if (!hA.ok) warnOnce('durys ' + num(d.w) + '×' + num(d.h) + ': užlaida ' + num(faH) + ' mm netinka Blum ' + hA.code + ' lankstui (TB 3–7) — patikrinkite');"),
    ('engine', "          var xc = hl ? hr.cupFromEdge : dw - hr.cupFromEdge, dir = hl ? 1 : -1;",
               "          var faD = hl ? cx[0] - dx : dx + dw - cx[1], hA = hingeApp(faD), cupE = hr.autoTB !== false ? hA.cup : hr.cupFromEdge;\n"
               "          var xc = hl ? cupE : dw - cupE, dir = hl ? 1 : -1;\n"
               "          pd.note += '; Blum ' + hA.code + ' (' + hA.name + ', užlaida ' + num(Math.round(faD * 10) / 10) + '), TB ' + num(hA.tb) + ', plokštelė ' + hA.md + ' mm ' + hA.plate;\n"
               "          if (!hA.ok) warnOnce(lbl + ': užlaida ' + num(faD) + ' mm netinka Blum ' + hA.code + ' lankstui (TB 3–7) — patikrinkite');"),
]
