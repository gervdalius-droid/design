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
               "  if (rail + 3 > ctx.room + 0.01) { warnOnce(ctx.lbl + ': LEGRABOX ' + rail + ' mm reikia ' + num(rail + 3) + ' mm vidinio gylio, yra ' + num(ctx.room)); return null; }   /* no box: it would run into the back */\n"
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
               "  if (hwN === 'BLUM TANDEMBOX' && R.tbox) { var a = tbPick(s.tbH, Math.min(fTop - +R.tbox.topGap, innerTop) - R0, fTop - 8 - R0); return a ? a.code : 'M'; }\n"
               "  if (hwN === 'BLUM LEGRABOX') { var b = lgxPick(s.lgxH, Math.min(fTop - +R.lgx.topGap, innerTop) - R0); return b ? b.code : 'M'; }\n"
               "  return '';\n"
               "}\n"
               "/* the front fixing holes (or Ø5 marks) of a TANDEMBOX / MERIVOBOX / LEGRABOX front: w × h front, its bottom edge at fb,\n"
               "   the box's reference line at R0 (same z), faL / faR = how far the front's edges stand out past the cabinet sides' inner\n"
               "   faces (Blum's FA); face A = the front's inner side */\n"
               "function frontFix(p, w, h, fb, hwN, R0, faL, faR, mk, warnOnce, code) {\n"
               "  var F = R.ffix[hwN]; if (!F) return; if (hwN !== 'BLUM TANDEMBOX') mk = true;   // the shop marks fronts (Ø5 × 2); only TANDEMBOX keeps its own setting\n"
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
               "      d.hA = hA; p.note += '; Blum ' + hA.code + ' (' + hA.name + ', užlaida ' + num(Math.round(faH * 10) / 10) + '), TB ' + num(hA.tb) + ', plokštelė ' + hA.md + ' mm ' + hA.plate;\n"
               "      if (!hA.ok) warnOnce('durys ' + num(d.w) + '×' + num(d.h) + ': užlaida ' + num(faH) + ' mm netinka Blum ' + hA.code + ' lankstui (TB 3–7) — patikrinkite');"),
    ('engine', "          var xc = hl ? hr.cupFromEdge : dw - hr.cupFromEdge, dir = hl ? 1 : -1;",
               "          var faD = hl ? cx[0] - dx : dx + dw - cx[1], hA = hingeApp(faD), cupE = hr.autoTB !== false ? hA.cup : hr.cupFromEdge;\n"
               "          var xc = hl ? cupE : dw - cupE, dir = hl ? 1 : -1;\n"
               "          pd.note += '; Blum ' + hA.code + ' (' + hA.name + ', užlaida ' + num(Math.round(faD * 10) / 10) + '), TB ' + num(hA.tb) + ', plokštelė ' + hA.md + ' mm ' + hA.plate;\n"
               "          if (!hA.ok) warnOnce(lbl + ': užlaida ' + num(faD) + ' mm netinka Blum ' + hA.code + ' lankstui (TB 3–7) — patikrinkite');"),

    # ---- AVENTOS lift systems on a doors section (hinge field): HK top, HL top, HF top (Blum configurator, docs/BLUM_RULES.md).
    #      No hinge cups; the lift mechanism's screw marks on the sides (referenced to the top panel's underside) and the
    #      front fixing brackets' marks on the front (referenced to the front's top edge + its overlay over the top);
    #      mechanism chosen by Blum's power factor LF = KH × front weight (incl. 2 handles)
    ('engine', 'var DOOR_HW   = ["BLUM LANKSTAI", "BLUM TIP-ON", "KT. LANKSTAI", "BE FURNITŪROS"];',
               'var DOOR_HW   = ["BLUM LANKSTAI", "BLUM TIP-ON", "BLUM AVENTOS HK top", "BLUM AVENTOS HL top", "BLUM AVENTOS HF top", "KT. LANKSTAI", "BE FURNITŪROS"];\n'
               "/* AVENTOS (Blum configurator, Dec 2026): side marks below the top panel's underside (rows: [down, [from the front edge …]]),\n"
               "   front bracket marks: first `ff` below the cabinet top's underside (= ff + front overlay over the top from the front's top\n"
               "   edge), then every 32 mm `fn` times, `fx` + side overlay in from each side edge; LF ranges → part numbers */\n"
               "var LIFT = R.lift = {\n"
               "  'BLUM AVENTOS HK top': { kh:[205, 600], side:[[36, [37, 69, 133, 165]]], ff:62, fn:4, fx:12.5, n:2,\n"
               "    lf:[[420, 1610, '22K2300'], [930, 2800, '22K2500'], [1730, 5200, '22K2700'], [3200, 9000, '22K2900']], extra:['AVENTOS HK top dangteliai 22K8001 K+D', 'AVENTOS fasado laikiklis EXPANDO 20S42E1 ×2'] },\n"
               "  'BLUM AVENTOS HL top': { kh:[300, 580], side:[[37.5, [91.5, 102.5]], [100.5, [215.5, 226.5]]], ff:203, fn:4, fx:12.5, n:1, check:true, byKH:[[390, 580, '22L2500']],\n"
               "    lf:null, extra:['AVENTOS HL top svertas 22L3800 (SA 390–540)', 'AVENTOS HF/HS/HL top dangteliai 22.8000', 'AVENTOS fasado laikiklis EXPANDO 20S42E1 ×2', 'AVENTOS HL top stabilizatorius 22Q1076U (pjaunamas KB)'] },\n"
               "  'BLUM AVENTOS HF top': { kh:[480, 1200], side:null, n:2, nodrill:true,\n"
               "    lf:[[2700, 13500, '22F2500'], [10000, 19300, '22F2800']], extra:['AVENTOS HF top svertai ir dangteliai (pagal KH)', 'CLIP top 120° vidurinis lankstas 70T5590BTL / 72T5590BTL'] } };\n"
               "function liftOf(s) { return s && LIFT[s.hinge] ? s.hinge : ''; }\n"
               "/* the lift set for a front w × h (mm) on a cabinet of height KH, front thickness fT: Blum's LF, the mechanism, the hardware lines */\n"
               "function liftPick(type, KH, w, h, fT, warnOnce, lbl) {\n"
               "  var L = LIFT[type], FG = Math.round((w * h / 1e6 * (fT / 1000) * 700 + 0.4) * 10) / 10, LF = Math.round(KH * FG), hw = [], code = '';\n"
               "  if (KH < L.kh[0] || KH > L.kh[1]) warnOnce(lbl + ': ' + type.replace('BLUM ', '') + ' tinka spintelės aukščiui ' + L.kh[0] + '–' + L.kh[1] + ' mm, yra ' + num(KH));\n"
               "  if (L.lf) { var m = L.lf.filter(function (q) { return LF >= q[0] && LF <= q[1]; }); code = m.length ? m[0][2] : '';\n"
               "    if (!code) warnOnce(lbl + ': ' + type.replace('BLUM ', '') + ' — galios koeficientas LF ' + LF + ' (KH ' + num(KH) + ' × ' + FG + ' kg) už Blum ribų — tikslinkite'); }\n"
               "  if (L.byKH) { var mk = L.byKH.filter(function (q) { return KH >= q[0] && KH <= q[1]; }); code = mk.length ? mk[0][2] : ''; if (!code) warnOnce(lbl + ': ' + type.replace('BLUM ', '') + ' mechanizmas šiam aukščiui (' + num(KH) + ') — tikslinkite Blum konfigūratoriuje'); }\n"
               "  hw.push({ item:type.replace('BLUM ', 'BLUM ') + (code ? ' ' + code : '') + ' (LF ' + LF + ', fasadas ~' + FG + ' kg)', qty:L.n === 2 ? 1 : 1, unit:'kompl.' });\n"
               "  L.extra.forEach(function (x) { hw.push({ item:'BLUM ' + x, qty:1, unit:'kompl.' }); });\n"
               "  return { LF:LF, FG:FG, code:code, hw:hw };\n"
               "}"),
    ('engine', "        var cargoHw = cargoOf(s), cargo = !!cargoHw, hingedSec = !fridge && !cargo && s.hinge !== 'BE FURNITŪROS';",
               "        var cargoHw = cargoOf(s), cargo = !!cargoHw, liftT = !fridge && !cargo && s.kind === 'doors' ? liftOf(s) : '', hingedSec = !fridge && !cargo && !liftT && s.hinge !== 'BE FURNITŪROS';"),
    ('engine', "          doors.push({ w:dw, h:dh, x:dx, z:dz, sec:si, hingeLeft:cargo ? undefined : hl, hinged:hingedSec && fits, ys:ys, col:col, fridge:fridge, cargo:cargo });",
               "          doors.push({ w:dw, h:dh, x:dx, z:dz, sec:si, hingeLeft:cargo || liftT ? undefined : hl, hinged:hingedSec && fits, ys:ys, col:col, fridge:fridge, cargo:cargo, lift:liftT });\n"
               "          if (liftT) { var lp = liftPick(liftT, H, dw, dh, fT, warnOnce, lbl(si)); lp.hw.forEach(function (q) { hw.push(q); }); doors[doors.length - 1].liftInfo = lp; }"),
    # side marks for the lift mechanisms (side x = cabinet z − t; reference: the top panel's underside H − t)
    ('engine', "      if (nPl) p.warnings.push('lankstų plokštelių skylės pagal Blum katalogą — NEPATIKRINTA su SWOOD modeliu');",
               "      if (nPl) p.warnings.push('lankstų plokštelių skylės pagal Blum katalogą — NEPATIKRINTA su SWOOD modeliu');\n"
               "      doors.forEach(function (d) { var L = LIFT[d.lift]; if (!L || !L.side || d.col !== myCol) return;\n"
               "        var atSide = right ? Math.abs(d.x + d.w - fx1(myCol)) < 40 : Math.abs(d.x - fx0(myCol)) < 40; if (!atSide) return;\n"
               "        L.side.forEach(function (row) { var x = (H - t) - row[0] - t; row[1].forEach(function (yy) { if (x > 5 && x < Lside - 5) hole(p, 'A', x, Yf(yy), R.post.markD, R.post.markDepth, { op:'lift', mark:true }); }); });\n"
               "        p.warnings.push(d.lift.replace('BLUM ', '') + ' mechanizmo žymės pagal Blum konfigūratorių' + (L.check ? ' — patikrinkite su šablonu' : '')); });"),
    # the front fixing brackets' marks on a lift front
    ('engine', "    var drill = o.hinges && d.hinged;",
               "    var drill = o.hinges && d.hinged, LFT = LIFT[d.lift];\n"
               "    var liftFront = function (p) { if (!LFT || LFT.nodrill || !o.hinges) return; var k = d.col || 0, faT = d.z + d.h - (H - t), faL = ix0(k) - d.x, faR = d.x + d.w - ix1(k);\n"
               "      for (var q = 0; q < LFT.fn; q++) { var y = d.h - (LFT.ff + faT + 32 * q); if (y < 10) continue; [faL + LFT.fx, d.w - faR - LFT.fx].forEach(function (x) { hole(p, 'A', x, y, R.post.markD, R.post.markDepth, { op:'lift', mark:true }); }); }\n"
               "      p.note += '; ' + d.lift.replace('BLUM ', '') + ' ' + (d.liftInfo && d.liftInfo.code || '') + ' (LF ' + (d.liftInfo ? d.liftInfo.LF : '?') + '), laikiklių žymės ' + num(LFT.ff + faT) + ' mm nuo viršaus' + (LFT.check ? ' — PATIKRINTI' : ''); };"),
    ('engine', "    place(p, [d.x, 0, d.z], X, Z, Y); p.mat = mFac; p.eb = { y0:eFac, y1:eFac, x0:eFac, x1:eFac };\n    p.hingeLeft = d.cargo ? undefined : d.hingeLeft;",
               "    liftFront(p);\n    place(p, [d.x, 0, d.z], X, Z, Y); p.mat = mFac; p.eb = { y0:eFac, y1:eFac, x0:eFac, x1:eFac };\n    p.hingeLeft = d.cargo ? undefined : d.hingeLeft; if (d.lift) p.lift = d.lift;"),

    # ---- TANDEM 560H (catalogue "Attachment of runners", 30 kg) and MOVENTO 760H (40 kg): screw rows per nominal length
    ('engine', '"BLUM TANDEM":    { marks:[37,165,229],          up:37, facade:null },',
               '"BLUM TANDEM":    { marks:[37,165,229],          up:37, facade:null, perLen:\'250: 19,37,69,133; 260: 19,37,69,133; 270: 19,37,69,133; 285: 19,37,69,165,261; 300: 19,37,69,165,261; 310: 19,37,69,165,261; 320: 19,37,69,165,261; 335: 19,37,69,165,261; 350: 19,37,69,165,261; 360: 19,37,69,165,261; 380: 19,37,69,165,261; 400: 19,37,69,165,229; 410: 19,37,69,165,229; 420: 19,37,69,165,229; 435: 19,37,69,165,261; 450: 19,37,69,165,261; 460: 19,37,69,165,261; 480: 19,37,69,165,261; 500: 19,37,69,243,261,284; 510: 19,37,69,243,261,284; 520: 19,37,69,243,261,284; 535: 19,37,69,243,261,284; 550: 19,37,69,243,261,284; 560: 19,37,69,243,261,284; 600: 19,37,69,243,261,325\' },\n'
               '    /* Blum MOVENTO 760H (40 kg): screw positions per NL (catalogue); drawer as TANDEM: LW − 42 (16 mm sides), NL − 10 */\n'
               '    "BLUM MOVENTO":   { marks:[19,37,69,243,261,293], up:37, facade:null, perLen:\'250: 19,37,69,197; 270: 19,37,69,197; 300: 19,37,69,261; 320: 19,37,69,261; 350: 19,37,69,261; 380: 19,37,69,243,261,293; 400: 19,37,69,243,261,293; 420: 19,37,69,243,261,293; 450: 19,37,69,243,261,293; 480: 19,37,69,243,261,293; 500: 19,37,69,243,261,293; 520: 19,37,69,243,261,293; 550: 19,37,69,243,261,293; 600: 19,37,69,243,261,293\' },'),
    ('engine', 'var DRAWER_HW = ["BLUM TANDEM", "BLUM TANDEMBOX",',
               'var DRAWER_HW = ["BLUM TANDEM", "BLUM MOVENTO", "BLUM TANDEMBOX",'),

    # ---- the live app's own runner menus (hard-coded lists) get LEGRABOX and MOVENTO
    ('app', "var hwOpts = [['BLUM TANDEMBOX', 'Blum TANDEMBOX'], ['BLUM MERIVOBOX', 'Blum MERIVOBOX'], ['BLUM TANDEM', 'Blum TANDEM'],",
            "var hwOpts = [['BLUM TANDEMBOX', 'Blum TANDEMBOX'], ['BLUM LEGRABOX', 'Blum LEGRABOX'], ['BLUM MERIVOBOX', 'Blum MERIVOBOX'], ['BLUM TANDEM', 'Blum TANDEM'], ['BLUM MOVENTO', 'Blum MOVENTO'],"),
    ('app', "fS(t('runner'), b + 'hw', s.hw, [['BLUM TANDEMBOX', 'Blum TANDEMBOX'], ['BLUM MERIVOBOX', 'Blum MERIVOBOX'], ['BLUM TANDEM', 'Blum TANDEM'],",
            "fS(t('runner'), b + 'hw', s.hw, [['BLUM TANDEMBOX', 'Blum TANDEMBOX'], ['BLUM LEGRABOX', 'Blum LEGRABOX'], ['BLUM MERIVOBOX', 'Blum MERIVOBOX'], ['BLUM TANDEM', 'Blum TANDEM'], ['BLUM MOVENTO', 'Blum MOVENTO'],"),
    ('app', ".concat(['BLUM TANDEMBOX', 'BLUM MERIVOBOX', 'BLUM TANDEM', 'GTV KULKINIAI H45',",
            ".concat(['BLUM TANDEMBOX', 'BLUM LEGRABOX', 'BLUM MERIVOBOX', 'BLUM TANDEM', 'BLUM MOVENTO', 'GTV KULKINIAI H45',"),
]

# ---- Blum STEP models (E-SERVICES CAD/CAM, LOW, Dec 2026) for the 3-D view and the drawings: CLIP top 71B3550 / 71B3650 /
#      71B3750 (arm + cup), plate 173L6100, LEGRABOX 750.5001S + sides 770N…F5002S, MERIVOBOX 450.5001B + 470M5002S,
#      MOVENTO 760H5000SU, AVENTOS HK 22K2700 / HL 22L2500 / HF 22F2500 — packed by tools/blumfit_pack.py into
#      assets/blumfit.json, same frame as the models already in fittings.js (x 0 = the side's inner face, y up, z along).
import json as _json, os as _os
_BF = open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'assets', 'blumfit.json'), encoding='utf-8').read().strip()
PATCHES += [
    ('fittings', "var cache = {};\n", "var cache = {};\nObject.assign(FIT_DATA, " + _BF + ");\n"),
    ('fittings', "FRONT_Z:37, HINGE:{ cupX:-6.5, doorZ:38.5 } };",
                 "FRONT_Z:37, HINGE:{ cupX:-6.5, doorZ:38.5 },\n"
                 "  HINGES:{ full:{ name:'hingeF', cupX:-6.5 }, half:{ name:'hingeH', cupX:-16 }, inset:{ name:'hingeI', cupX:-24.5 } },\n"
                 "  LGX_SIDE:{ N:'lgxSideN', M:'lgxSideM', K:'lgxSideK', C:'lgxSideC', F:'lgxSideF' }, MV_SIDE_H:91, MV_Y0:-42.1, LIFT_TOP:{ hk:36, hl:76, hf:44 } };"),
    # drawings: the hinge as Blum's model of the door's own hinge (full / half overlay / inset by its overlay), plate included
    ('drawings', "      if (FT && FT.has('hinge') && !d.inset) {   // Blum CLIP top as modelled: the arm on the side, the cup (and its links) in the door\n"
                 "        var right = !d.hingeLeft, HG = FT.HINGE, mapH = function (sx, sy, sz) { return [right ? cx + sx - HG.cupX : cx - (sx - HG.cupX), -(sz - HG.doorZ), cz + sy]; };\n"
                 "        addPr('hinge', 0, mapH, !right, METAL2, 'hinge', f.b.p.name, { plate:true, arm:true });\n"
                 "        addPr('hinge', 1, mapH, !right, METAL, 'hinge', dp.name, { cup:true });\n",
                 "      var hv = FT && FT.HINGES && FT.HINGES[(d.hA && d.hA.app) || (d.inset ? 'inset' : 'full')];\n"
                 "      if (hv && FT.has(hv.name)) {   // Blum CLIP top as modelled (71B3550 / 71B3650 / 71B3750 by the door's overlay): plate and arm on the side, the cup (and its links) in the door\n"
                 "        var right = !d.hingeLeft, HG = FT.HINGE, cxH = d.hA ? (d.hingeLeft ? d.x + d.hA.cup : d.x + d.w - d.hA.cup) : cx, mapH = function (sx, sy, sz) { return [right ? cxH + sx - hv.cupX : cxH - (sx - hv.cupX), -(sz - HG.doorZ), cz + sy]; };\n"
                 "        addPr('plate', 0, mapH, !right, METAL2, 'hinge', f.b.p.name, { plate:true });\n"
                 "        addPr(hv.name, 0, mapH, !right, METAL2, 'hinge', f.b.p.name, { arm:true });\n"
                 "        addPr(hv.name, 1, mapH, !right, METAL, 'hinge', dp.name, { cup:true });\n"),
    # drawings: LEGRABOX / MERIVOBOX / MOVENTO runners (and the LEGRABOX / MERIVOBOX steel sides) from Blum's models
    ('drawings', "    if (rtB && rtB.merivo && f.mv) {",
                 "    var hwN = f.hw || s2.hw || '', nmB = fp.name, nlB = Math.max(250, Math.min(rail, dep + 4)), YzB = function (sz) { return FT.FRONT_Z - FT.zmap(sz, nlB); }, ttB = (r.dims && r.dims.t) || 18;\n"
                 "    var mdl = FT && (hwN === 'BLUM LEGRABOX' ? 'lgxRunner' : hwN === 'BLUM MERIVOBOX' ? 'mvRunner' : hwN === 'BLUM MOVENTO' ? 'moRunner' : null);\n"
                 "    if (mdl && FT.has(mdl) && R0 - L0 >= 150) {   // Blum's runner on each side at its hole line; the steel side on it; the base and back are among the parts\n"
                 "      var upB2 = (rtB && +rtB.up) || (hwN === 'BLUM MERIVOBOX' ? 54 : 37), axB = Math.max(ttB + upB2, f.bottom + upB2);\n"
                 "      var sdN = hwN === 'BLUM LEGRABOX' ? FT.LGX_SIDE[(f.lg && f.lg.code) || (f.h >= 257 ? 'F' : f.h >= 193 ? 'C' : f.h >= 144 ? 'K' : f.h >= 106 ? 'M' : 'N')] : hwN === 'BLUM MERIVOBOX' ? 'mvSide' : null;\n"
                 "      var mvK = hwN === 'BLUM MERIVOBOX' && f.mv && f.mv.sideH ? f.mv.sideH / FT.MV_SIDE_H : 1, Ys = function (sy) { return mvK === 1 ? sy : FT.MV_Y0 + (sy - FT.MV_Y0) * mvK; };\n"
                 "      [false, true].forEach(function (rgt) { var X = function (sx) { return rgt ? R0 - sx : L0 + sx; };\n"
                 "        addPr(mdl, 0, function (sx, sy, sz) { return [X(sx), YzB(sz), axB + sy]; }, rgt, METAL2, 'runner', (rgt ? Rf : Lf).b.p.name, {});\n"
                 "        if (sdN && FT.has(sdN)) addPr(sdN, 0, function (sx, sy, sz) { return [X(sx), YzB(sz), axB + Ys(sy)]; }, rgt, METAL, 'drawer', nmB, { dside:true }); });\n"
                 "      if (hwN === 'BLUM MOVENTO') { var zbM = axB - 22.7, sHM = Math.max(60, Math.min(250, f.h - 45)), lenM = nlB - 10;   // MOVENTO: the wooden box over the runners, as TANDEM\n"
                 "        add([[L0 + 5, L0 + 21], [2, lenM], [zbM, zbM + sHM]], COL.carc, 'drawer', nmB, { dside:true }); add([[R0 - 21, R0 - 5], [2, lenM], [zbM, zbM + sHM]], COL.carc, 'drawer', nmB, { dside:true });\n"
                 "        add([[L0 + 21, R0 - 21], [2, lenM], [zbM + 13, zbM + 29]], COL.carc, 'drawer', nmB); add([[L0 + 21, R0 - 21], [lenM - 16, lenM], [zbM + 29, zbM + sHM]], COL.carc, 'drawer', nmB);\n"
                 "        add([[L0 + 21, R0 - 21], [2, 18], [zbM + 29, zbM + sHM]], COL.carc, 'drawer', nmB); }\n"
                 "      return; }\n"
                 "    if (rtB && rtB.merivo && f.mv) {"),
]
