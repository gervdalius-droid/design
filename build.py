#!/usr/bin/env python3
"""Build the new Spintelių kūrėjas (builder2) into one self-contained index.html.

    python3 build.py            → index.html
    python3 build.py --check    → also loads it in headless Chrome and fails on page errors
    python3 build.py --out scratch/x/plain.html --plain-engine
                                → without the corrections to the live engine (PATCHES 'engine'): what the live app drills
    python3 build.py --out scratch/x/index.html --ui 30-editor,31-topics
                                → a private build: only the shared files (src/ui/0*, 10-checks, 99-*) plus the
                                  named ones — so work in progress in the other src/ui files cannot break it

How the page is put together (see docs/ARCHITECTURE.md):

  src/lib/*.js          the live app's modules, UNCHANGED (engine, export, report, room, drawings …)
  src/lib/app.js        the live app's own UI script, UNCHANGED — one closure. It is cut in two at its boot line
                        (document.documentElement.lang = …; render();) and everything in src/ui/*.js is placed
                        between the halves, INSIDE that closure. A function declared again in src/ui/ replaces the
                        live one (the later declaration wins), so the new interface overrides render(), the views
                        and the live refresh while every command, rule and export of the live app keeps working.
  src/lib/legacy_*.css  the live app's styles (still needed by the embedded widgets), then src/ui/*.css on top.

Bringing in a newer live app = replacing src/lib/ (tools/sync_legacy.py) and building again; this script lists the
live functions the new interface overrides so they can be compared after such an update.
"""
import os, re, sys, glob, hashlib

R = os.path.dirname(os.path.abspath(__file__))
rd = lambda p: open(os.path.join(R, p), encoding='utf-8').read()

LIB = ['engine', 'export', 'zip', 'sketch', 'look', 'realistic', 'front', 'photos', 'art', 'fittings',
       'assembly', 'iso', 'step', 'room', 'drawings', 'workshop_sheets', 'fitpics', 'asmdraw', 'partdrw', 'report_tpl', 'report']
BOOT = "document.documentElement.lang = S.lang;\nrender();"

# Fixes to the live modules, applied at build time (src/lib stays the untouched live code). Each must match exactly once —
# when the live app fixes it itself the build stops here and the patch can be dropped.
PATCHES = [
    # 3-D view: a confirmat's head was always drawn on face B of the drilled part. An outside back (on the rear edges)
    # has face A outwards, so its screws were shown inside the cabinet, as if they came through the sides.
    # Picture only — holes and programs are not touched.
    ('assembly',
     "const faceName=confirmat?(h.face==='B'?'A':'B'):(h.face||'A'),",
     "const nvAx=[0,1,2].reduce((m,i)=>Math.abs(pl.n[i])>Math.abs(pl.n[m])?i:m,0),nvSg=pl.n[nvAx]>0?1:-1,nvA=pl.o[nvAx],nvAll=(r.panels||[]).filter(q=>q.place&&!q.drawerOf&&q.role!=='FASADAS'&&q.role!=='DURYS').reduce((acc,q)=>{[0,q.L].forEach(a=>[0,q.W].forEach(b=>[0,q.T].forEach(d=>acc.push(q.place.o[nvAx]+a*q.place.u[nvAx]+b*q.place.v[nvAx]-d*q.place.n[nvAx]))));return acc;},[]),nvOut=nvSg>0?Math.max(...nvAll):Math.min(...nvAll),"
     "faceName=confirmat?(Math.abs(nvA-nvOut)<.5?'A':(h.face==='B'?'A':'B')):(h.face||'A'),"),
    # 3-D view: with the door open the hinge's arm stayed on the side and its cup went with the door, nothing between
    # them — the hinge looked like a loose piece on the side panel. Two links now join arm and cup at any opening.
    ('assembly',
     "if(V.mode==='assembly')meshFaces('hinge',1,mapH,'#c6cdd1',tf,!right);",
     "if(V.mode==='assembly')meshFaces('hinge',1,mapH,'#c6cdd1',tf,!right);"
     "if(V.mode==='assembly'&&angle>.06){const nvA=[right?x+w-20:x+20,34,hz],nvC=tf([cx,7,hz]),nvM=[(nvA[0]+nvC[0])*.5,(nvA[1]+nvC[1])*.5-10,hz];rod(nvA,nvM,5.5,'#9aa4aa');rod(nvM,nvC,6.5,'#c3cbd0');}"),
    # ---- Drawer runners, corrected against Blum's planning sheets (docs/RUNNERS.md has the drawings' numbers and sources).
    # Blum fixes two things to the drawer box's reference line R (the top of the board under the box):
    #   TANDEMBOX: cabinet profile screws R + 33, front fixing R + 47.5 / 79.5      MERIVOBOX: cabinet profile screws R + 54,
    #   front fixing R + 33.5 / 65.5, base underside R + 20.
    # The engine drills every TANDEMBOX front 65.5 / 97.5 above its own bottom edge, i.e. R is 18 mm above a front's bottom edge.
    # (1) For the lowest drawer the profile row was right (18 + 33). For every drawer above it the row was put 33 above the
    #     front's bottom edge — 18 mm too low for the holes in its own front: the front ended up 18 mm low, into the one below.
    ('engine', '"BLUM TANDEMBOX": { marks:[19,28,37,261,293,453], up:33,',
               '"BLUM TANDEMBOX": { marks:[19,28,37,261,293,453], up:33, fa:18,'),
    ('engine', "function runnerUp(rt) {",
               "function runnerFa(rt) { return rt && rt.merivo ? +R.merivo.fa || 0 : rt && +rt.fa || 0; }   /* how far a front's bottom edge hangs below its box's reference line */\nfunction runnerUp(rt) {"),
    ('engine', "var rt = R.runner[r.type], up = runnerUp(rt); var x = Math.max(up, r.fb + up - t);",
               "var rt = R.runner[r.type], up = runnerUp(rt); var x = Math.max(up, r.fb + runnerFa(rt) + up - t);"),
    ('engine', "var rt = R.runner[r.type], up = runnerUp(rt), x = Math.max(up, r.fb + up - t);",
               "var rt = R.runner[r.type], up = runnerUp(rt), x = Math.max(up, r.fb + runnerFa(rt) + up - t);"),
    ('engine', "var up = runnerUp(rt), axis = Math.max(zlo + up, fb + up), mks = runnerMarks(rt, rail);",
               "var up = runnerUp(rt), axis = Math.max(zlo + up, fb + runnerFa(rt) + up), mks = runnerMarks(rt, rail);"),
    # (1b) the same reference for the holes in the lowest front over a cabinet bottom thicker than 18 mm (the box stands on it)
    ('engine', "var fc = rt.facade, mk = o.tbFront === 'mark', dyF = Math.max(0, -f.bottom);",
               "var fc = rt.facade, mk = o.tbFront === 'mark', dyF = Math.max(0, -f.bottom, t - (+rt.fa || 0) - f.bottom);"),
    # (2) MERIVOBOX had TANDEMBOX's 33 (the live app says so itself: "not verified on a MERIVOBOX"). Blum: 54 above the
    #     reference, the base's underside 20 above it (34 under the screws); NL 270–350 has its rear screws at 197 / 229.
    ('engine', "merivo: { up:33, marks:'37, 261, 293', perLen:'', ded:51, shorter:26, boxShorter:10, t:16, below:24,",
               "merivo: { up:54, fa:18, marks:'19, 37, 69, 261, 293', perLen:'270: 19,37,69,197,229; 300: 19,37,69,197,229; 350: 19,37,69,197,229', ded:51, shorter:26, boxShorter:10, t:16, below:34,"),
    ('engine', "axis:Math.max(t + up, f.bottom + up), top:Math.min(f.bottom + f.h - +R.merivo.topGap, innerTop)",
               "axis:Math.max(t + up, f.bottom + (+R.merivo.fa || 0) + up), top:Math.min(f.bottom + f.h - +R.merivo.topGap, innerTop)"),

    # ---- TANDEMBOX as the workshop makes it (Nov 2026): antaro **M sides on every drawer**; a low drawer has Blum's steel
    #      back, a higher one a 16 mm chipboard back (C 167 / D 199) and gallery rails on the M side. The shop cuts the base
    #      (and that back); the live engine listed only the runner set. Cutting sizes from Blum's TANDEMBOX antaro planning
    #      sheets ("Cutting – 16 mm chipboard"): base LW − 75 × NL − 24, chipboard back LW − 87 × back height; the box's base
    #      underside 9 mm above its reference line R (the top of the board under it, docs/RUNNERS.md). Gallery rails per side:
    #      C 1, D 2. All of it in R.tbox (workshop settings can change it); section / front field tbH: auto | M | C | D.
    ('engine', "  facade: { sideGap:3,",
               "  tbox: { backH:{ M:84, C:167, D:199 }, backHoles:{ D:[8, 40, 104, 136, 168] }, rails:{ C:1, D:2 }, ded:75, backDed:87, shorter:24, baseUp:9, t:16, topGap:10 },   // TANDEMBOX antaro, M sides (above)\n"
               "  facade: { sideGap:3,"),
    ('engine', "function merivoPick(want, ext, room) {",
               "/* TANDEMBOX (M sides always): which back the drawer gets — M: Blum's steel back; C / D: a chipboard back and gallery rails.\n"
               "   room: from the box's reference line R up to where the box must stop; a height fits when back + base offset ≤ room. */\n"
               "/* galMax: how high above the reference line the front's fixing holes may go (its top edge − 8); a box chosen by itself is never one\n"
               "   whose gallery hole would miss the front (C on a 230 front: the hole at 225.5 was skipped, the gallery not fixed) */\n"
               "function tbPick(want, room, galMax) {\n"
               "  var F = R.ffix && R.ffix['BLUM TANDEMBOX'], galOk = function (k) { return galMax == null || !F || !F.gal || (F.galFor || []).indexOf(k) < 0 || F.gal.every(function (y) { return y <= galMax + 0.01; }); };\n"
               "  /* C / D: the chipboard back stands on the 16 mm base, so the box reaches baseUp + base + back above R (D: 9 + 16 + 199 = 224, Blum's D height) */\n"
               "  var T = R.tbox, fits = function (k) { return +T.backH[k] + +T.baseUp + (k === 'M' ? 0 : +T.t || 16) <= room + 0.01; }, auto = ['D', 'C', 'M'].filter(function (k) { return fits(k) && galOk(k); })[0] || null;\n"
               "  var code = want && want !== 'auto' && T.backH[want] ? want : auto, note = '';\n"
               "  if (code && !fits(code)) { note = 'TANDEMBOX ' + code + ' (galas ' + T.backH[code] + ' mm) netelpa — ' + (auto ? 'imamas ' + auto : 'per žemas fasadas'); code = auto; }\n"
               "  if (!code) return null;\n"
               "  return { code:code, backH:+T.backH[code], rails:code === 'M' ? 0 : +(T.rails[code] || 1), steel:code === 'M', note:note };\n"
               "}\n"
               "/* TANDEMBOX parts for one drawer: the 16 mm base, and for C / D the chipboard back; ctx as merivoParts (axis = the cabinet profile row) */\n"
               "function tbParts(ctx, warnOnce) {\n"
               "  var T = R.tbox, LW = ctx.x1 - ctx.x0, rail = +ctx.rail || 500, Rz = ctx.axis - +R.runner['BLUM TANDEMBOX'].up, bt = +T.t || 16;\n"
               "  var pk = tbPick(ctx.want, ctx.top - Rz, ctx.frontTop != null ? ctx.frontTop - 8 - Rz : null);\n"
               "  if (!pk) { warnOnce(ctx.lbl + ': fasadas per žemas TANDEMBOX dėžei (M ' + T.backH.M + ' mm) — dugnas nepridėtas'); return null; }\n"
               "  if (pk.note) warnOnce(ctx.lbl + ': ' + pk.note);\n"
               "  var BW = LW - +T.ded, BD = rail - +T.shorter, bx0 = ctx.x0 + +T.ded / 2, zs = Rz + +T.baseUp;\n"
               "  if (BW < 100) { warnOnce(ctx.lbl + ': anga per siaura TANDEMBOX dėžei — dugnas nepridėtas'); return null; }\n"
               "  /* a runner longer than the inside depth: no box (its base and back would run into the back); a cabinet says so here, a\n"
               "     construction's drawer code already has */\n"
               "  if (ctx.room != null && rail > ctx.room + 0.01) { if (ctx.sayRoom) warnOnce(ctx.lbl + ': bėgelis ' + rail + ' mm ilgesnis nei telpa (' + num(ctx.room) + ' mm) — rinkitės trumpesnį'); return null; }\n"
               "  if (!ctx.matOwn && ctx.carcT && Math.abs(ctx.carcT - bt) > 0.3) warnOnce('TANDEMBOX ' + (pk.steel ? 'dugnas pjaunamas' : 'dugnas ir galas pjaunami') + ' iš ' + num(bt) + ' mm plokštės, korpusas ' + num(ctx.carcT) + ' mm — nurodykite stalčių dugno / galo medžiagą (' + num(bt) + ' mm)');\n"
               "  var pb = panel(ctx.name('DUGNAS'), 'STALC_DUGNAS', BW, BD, bt, ctx.lbl + ', TANDEMBOX ' + pk.code + ' dugnas (LW − ' + num(+T.ded) + ', NL − ' + num(+T.shorter) + '), priekis Y=0');\n"
               "  place(pb, [bx0, ctx.y0, zs + bt], X, Y, Z); pb.mat = ctx.mat; pb.drawerOf = ctx.pname;\n"
               "  var parts = [pb], hw = [];\n"
               "  if (pk.steel) hw.push({ item:'BLUM TANDEMBOX plieninis galas M, LW=' + num(LW), qty:1, unit:'vnt.' });\n"
               "  else {\n"
               "    var GW = LW - +T.backDed, gx0 = ctx.x0 + +T.backDed / 2;\n"
               "    var pg = panel(ctx.name('GALAS'), 'STALC_GALAS', GW, pk.backH, bt, ctx.lbl + ', TANDEMBOX ' + pk.code + ' galas (LW − ' + num(+T.backDed) + '), ant dugno, apačia Y=0');\n"
               "    place(pg, [gx0, ctx.y0 + BD, zs + bt], X, Z, neg(Y)); pg.mat = ctx.mat; pg.eb.y1 = ctx.eb; pg.drawerOf = ctx.pname; parts.push(pg);\n"
               "    if (T.backHoles && T.backHoles[pk.code]) [9, GW - 9].forEach(function (x) { T.backHoles[pk.code].forEach(function (d) { if (pk.backH - d > 5) hole(pg, 'A', x, pk.backH - d, R.legs.markD, R.legs.markDepth, { mark:true }); }); });   // back fixing screws, from the top (Blum D)\n"
               "    hw.push({ item:'BLUM TANDEMBOX galerija L=' + rail, qty:2 * pk.rails, unit:'vnt.' });\n"
               "  }\n"
               "  return { parts:parts, pick:pk, hw:hw, box:{ code:pk.code, backH:pk.backH, rails:pk.rails, steel:pk.steel, zs:zs, bx0:bx0, bx1:bx0 + BW, y0:ctx.y0, len:BD } };\n"
               "}\n"
               "function merivoPick(want, ext, room) {"),
    # the drawer sections of a cabinet …
    ('engine', "    f.mv = res.box; U('BLUM MERIVOBOX (dugnas, galas ir bėgelių skylės)');\n  });",
               "    f.mv = res.box; U('BLUM MERIVOBOX (dugnas, galas ir bėgelių skylės)');\n  });\n"
               "  /* ---- Blum TANDEMBOX (M sides): the shop cuts the base, and for a high drawer the chipboard back (tbParts) */\n"
               "  facades.concat(innerDr).forEach(function (f) {\n"
               "    var rt = R.runner[f.hw]; if (f.hw !== 'BLUM TANDEMBOX' || !rt || o.tbParts === false) return;\n"
               "    var k = f.col || 0, s2 = (c.sections || []).filter(function (q) { return Math.min(cols - 1, Math.max(0, Math.floor(+q.col || 0))) === k; })[f.sec] || {}, rail = +(f.inner ? f.rail : s2.rail) || 500;\n"
               "    var lbl2 = (f.inner ? 'vidinis stalčius ' : 'stalčius ') + (cols > 1 ? (k + 1) + '.' : '') + (f.sec + 1) + '.' + (f.idx + 1), up = +rt.up;\n"
               "    var innerTop = (topFull ? H - t : (rl.front === 'v' ? H - rw : H - t)) - 3, nb = nBox + 1;\n"
               "    var res = tbParts({ x0:ix0(k), x1:ix1(k), y0:+f.set || 0, axis:Math.max(t + up, f.bottom + (f.inner ? 0 : +rt.fa || 0) + up), top:Math.min(f.bottom + f.h - +R.tbox.topGap, innerTop, f.boxTop != null ? f.boxTop : 1e9), frontTop:f.inner ? null : f.bottom + f.h, rail:rail, room:Dside - clearBackK(k) - 2, sayRoom:true,\n"
               "      want:f.inner ? f.tbH : s2.tbH, name:function (q) { return nm('STALC' + nb + '_' + q); }, mat:mDrw, matOwn:!!mat.drawer, carcT:t, eb:eCarc, pname:f.pname, lbl:lbl2 }, warnOnce);\n"
               "    if (!res) return;\n"
               "    nBox++; res.parts.forEach(function (q) { out.push(q); }); res.hw.forEach(function (h) { hw.push(h); });\n"
               "    if (f.inner) { var fpT = R.inner.types[f.tbH] || R.inner.types.M, fpW = ix1(k) - ix0(k) - +fpT.fp; hw.push({ item:'BLUM TANDEMBOX vidinio stalčiaus ' + (f.tbH === 'M' ? 'priekis Z31L1036A' : 'skersinė galerija ZRG.1046Z') + ', L=' + num(fpW), qty:1, unit:'vnt.' }); hw.push({ item:'BLUM TANDEMBOX vidinio stalčiaus priekio tvirtinimas', qty:1, unit:'kompl.' }); }\n"
               "    var fp = out.filter(function (q) { return q.name === f.pname; })[0]; if (fp) fp.tb = res.box; f.tb = res.box;\n"
               "  });"),
    # … and the drawer fronts of a 3-D construction
    ('engine', "          else hw.push({ item:'BLUM MERIVOBOX L=' + rail, qty:1, unit:'kompl.' }); }\n      }",
               "          else hw.push({ item:'BLUM MERIVOBOX L=' + rail, qty:1, unit:'kompl.' }); }\n"
               "        if (hwN === 'BLUM TANDEMBOX' && o.tbParts !== false) { var nbT = nBoxF + 1;\n"
               "          var tres = tbParts(Object.assign({}, ctx, { top:Math.min(fb + hD - +R.tbox.topGap, zhi - 3), frontTop:fb + hD, rail:rail, want:fr0.tbH, name:function (q) { return nm('STALC' + nbT + '_' + q); }, mat:mDrw, matOwn:!!mat.drawer, carcT:t, eb:eCarc }), warnOnce);\n"
               "          if (tres) { nBoxF++; tres.parts.forEach(function (q) { out.push(q); }); tres.hw.forEach(function (h) { hw.push(h); }); p.tb = f.tb = tres.box; } }\n"
               "      }"),

    # ---- the cabinet sheet (Nov 2026). (1) the parts list sits at the bottom of the left column, the views on top;
    #      (2) "Surinkimo schema" is the 3-D view as it is with "Jungtys" on — the carcass pulled apart with its
    #      connectors, the drawers in their place with their runners — drawn by three.js (src/ui/66-drwsnap.js, given to
    #      the sheets as opts.snap); the part numbers go where each board lands in that picture. Without three.js
    #      (offline) the sheet keeps its own line drawing.
    ('drawings', "  var yT = vb.bottom + 8, rh = Math.max(2.7, Math.min(5, (bottomY - yT - 8) / nRows)), fs = Math.min(2.7, rh * 0.58);",
                 "  var rh = Math.max(2.7, Math.min(4, (bottomY - vb.bottom - 16) / nRows)), yT = Math.max(vb.bottom + 8, bottomY - 2 - rh * nRows), fs = Math.min(2.7, rh * 0.58);   // the list at the bottom of the column"),
    ('drawings', "  var V = viewIso(ISO_D), boxes = cabBoxes(r, { plinth:false, fit:true, c:c }); explode(r, boxes);\n"
                 "  var order = solve(boxes, V), fp = fitPic(order, area[0] + 4, area[2] + 4, area[1] - area[0] - 8, area[3] - area[2] - 8);\n"
                 "  svg += viewTitle(AX, top, L.expl, L.nts);\n"
                 "  var anchors = {};\n"
                 "  svg += drawBoxes(order, fp.m, { lw:0.26, shade:true, after:connectorLines(r, boxes, V, function (q) { return fp.m(q); }, order, anchors) });",
                 "  var SNAP = null; try { SNAP = meta.snap ? meta.snap(c, r, { w:area[1] - area[0] - 30, h:area[3] - area[2] - 8 }) : null; } catch (eS) { SNAP = null; }\n"
                 "  var V = viewIso(ISO_D), boxes = cabBoxes(r, { plinth:false, fit:true, c:c }); explode(r, boxes);\n"
                 "  var order = SNAP ? [] : solve(boxes, V), fp;\n"
                 "  if (SNAP) { var bw0 = area[1] - area[0] - 30, bh0 = area[3] - area[2] - 8, kS = Math.min(bw0 / SNAP.w, bh0 / SNAP.h), ixS = area[0] + (area[1] - area[0] - SNAP.w * kS) / 2, iyS = area[2] + 4 + (bh0 - SNAP.h * kS) / 2;\n"
                 "    fp = { m:function (q) { return [ixS + q[0] * kS, iyS + q[1] * kS]; }, pb:[0, SNAP.w, SNAP.h, 0] }; }   // picture pixels → sheet\n"
                 "  else fp = fitPic(order, area[0] + 4, area[2] + 4, area[1] - area[0] - 8, area[3] - area[2] - 8);\n"
                 "  svg += viewTitle(AX, top, L.expl, L.nts);\n"
                 "  var anchors = {};\n"
                 "  if (SNAP) { var i0 = fp.m([0, 0]); svg += '<image x=\"' + f2(i0[0]) + '\" y=\"' + f2(i0[1]) + '\" width=\"' + f2(SNAP.w * kS) + '\" height=\"' + f2(SNAP.h * kS) + '\" preserveAspectRatio=\"none\" href=\"' + SNAP.url + '\"/>'; }\n"
                 "  else svg += drawBoxes(order, fp.m, { lw:0.26, shade:true, after:connectorLines(r, boxes, V, function (q) { return fp.m(q); }, order, anchors) });"),
    ('drawings', "    if (!g.main) return;   // balloons only on the carcass and the fronts: drawer boxes and fittings are in the lists\n",
                 "    if (!g.main) return;   // balloons only on the carcass and the fronts: drawer boxes and fittings are in the lists\n"
                 "    if (SNAP) { var sp = g.members.map(function (q) { return SNAP.pts[q.name]; }).filter(Boolean)[0]; if (sp && !gotNr[g.nr]) { gotNr[g.nr] = 1; items.push({ a:fp.m(sp), n:g.nr, ps:g.members.map(function (q) { return q.name; }) }); }\n"
                 "      g.members.forEach(function (q) { var pq = SNAP.pts[q.name]; if (pq) { var mq = fp.m(pq); svg += '<g data-p=\"' + esc(q.name) + '\" class=\"ps-pt\"><circle cx=\"' + f2(mq[0]) + '\" cy=\"' + f2(mq[1]) + '\" r=\"0\" fill=\"none\"/></g>'; } });   // where each board is in the picture: the assembly station rings it\n"
                 "      return; }\n"),
    ('drawings', "  var meta = { project:opts.project || proj.name || '', date:opts.date || '', paper:opts.paper || 'A3' };",
                 "  var meta = { project:opts.project || proj.name || '', date:opts.date || '', paper:opts.paper || 'A3', snap:opts.snap || null };"),
    ('app', "paper:pp, only:o === 'all' || o === 'furn' ? null : oi, RM:RM });",
            "paper:pp, only:o === 'all' || o === 'furn' ? null : oi, RM:RM, snap:typeof nvdSnap === 'function' ? nvdSnap : null });"),
    ('app', "  var day = new Date().toISOString().slice(0, 10), key = JSON.stringify([S.proj, S.settings, S.lang, pp, o, oi, day]);",
            "  var day = new Date().toISOString().slice(0, 10), key = JSON.stringify([S.proj, S.settings, S.lang, pp, o, oi, day, typeof nvdReady === 'function' && nvdReady(), !!parts]);   // the 3-D assembly picture once three.js is there"),

    # ---- admin prices: a TANDEMBOX drawer's base / back are parts now (above) — no second, estimated box on top
    ('app', "if (E.R.runner[f.hw] && (E.R.runner[f.hw].ball || E.R.runner[f.hw].under || (E.R.runner[f.hw].merivo && f.mv))) return;",
            "if (f.tb || (E.R.runner[f.hw] && (E.R.runner[f.hw].ball || E.R.runner[f.hw].under || (E.R.runner[f.hw].merivo && f.mv)))) return;"),
    # ---- grain direction per part (c.grain[key] = 'W': the grain runs along the part's width). The part keeps its frame
    #      (long side along X, as the machine needs it); the label's arrow turns (report.js grainVert), NOTES says so and the
    #      Nesting app turns the rectangle for a grain board; the builder's own board estimate turns it too.
    ('engine', "      applyEbEdit(p, ov, eCarc, eFac);\n    });",
               "      applyEbEdit(p, ov, eCarc, eFac);\n    });\n    var grn = c.grain || {}; out.forEach(function (p) { if (grn[p.key] === 'W') p.grainVert = true; else delete p.grainVert; });"),
    ('export', "      parts.push({ name:p.name, short:p.short, cab:c.nr, role:p.role, mat:p.mat || '', L:p.L, W:p.W, T:p.T, qty:1,",
               "      parts.push({ name:p.name, short:p.short, cab:c.nr, role:p.role, mat:p.mat || '', L:p.L, W:p.W, T:p.T, qty:1, grainVert:!!p.grainVert,"),
    ('export', "               ebFac:p.ebFac ? { F:p.ebFac.eb1, B:p.ebFac.eb2, L:p.ebFac.eb3, R:p.ebFac.eb4 } : null };",
               "               ebFac:p.ebFac ? { F:p.ebFac.eb1, B:p.ebFac.eb2, L:p.ebFac.eb3, R:p.ebFac.eb4 } : null, grainVert:!!p.grainVert };"),
    ('report', "    if (mt > 0 && Math.abs(mt - p.T) > 0.3) { p.flag = true; nFlag++; p.note = 'PATIKRINTI: MEDZIAGA ' + p.mat + ' (' + numText(mt) + ' mm) NEATITINKA STORIO ' + numText(p.T) + ' mm'; }",
               "    if (mt > 0 && Math.abs(mt - p.T) > 0.3) { p.flag = true; nFlag++; p.note = 'PATIKRINTI: MEDZIAGA ' + p.mat + ' (' + numText(mt) + ' mm) NEATITINKA STORIO ' + numText(p.T) + ' mm'; }\n    if (p.grainVert) p.note = (p.note ? p.note + '; ' : '') + 'TEKSTURA SKERSAI (ISILGAI W)';"),
    ('app', "    if (grain) { w = p.L; h = p.W; }",
            "    if (grain) { w = p.grainVert ? p.W : p.L; h = p.grainVert ? p.L : p.W; }"),
    # ---- 2OP / face-B programs: the panel is turned over END FOR END (step2xxl 2.15, XXL Fix): the front (edgebanded) edge stays at
    #      the machine base, the left and right ends swap, X is mirrored (was: over the long edge, Y mirrored).
    ('engine', "  var mach = function (h, up) { return { x:h.x, y:(up === 'A') ? h.y : DY - h.y }; };   // all holes are given as seen from face A; B up mirrors Y",
               "  var mach = function (h, up) { return { x:(up === 'A') ? h.x : DX - h.x, y:h.y }; };   // all holes are given as seen from face A; B up: the panel is turned over END FOR END (step2xxl 2.15) — the front (edgebanded) edge stays at the base, X is mirrored"),
    ('engine', "      var yUp = function (y) { return (up === 'A') ? y : DY - y; };\n      if (e.edge === 'x0') { F = 3; Xp = DZ/2; Yp = yUp(e.pos); sx = e.depth; }\n      else if (e.edge === 'x1') { F = 2; Xp = DZ/2; Yp = yUp(e.pos); sx = DX - e.depth; }\n      else { F = ((e.edge === 'y0') === (up === 'A')) ? 4 : 5; Xp = e.pos; Yp = DZ/2; sx = e.pos; }",
               "      var lft = (e.edge === 'x0') === (up === 'A');   // turned end for end (B up) the ends swap: x0 goes to the right\n      if (e.edge === 'x0' || e.edge === 'x1') { F = lft ? 3 : 2; Xp = DZ/2; Yp = e.pos; sx = lft ? e.depth : DX - e.depth; }\n      else { F = e.edge === 'y0' ? 4 : 5; Xp = up === 'A' ? e.pos : DX - e.pos; Yp = DZ/2; sx = Xp; }   // the long edges keep their sides"),
    ('engine', "      var front = (e.edge === 'y0') === (up1 === 'A');",
               "      var front = e.edge === 'y0', x1op = up1 === 'A' ? e.pos : DX - e.pos;   // end for end keeps the front edge at Y=0"),
    ('engine', "      out.push({ F:front ? 3 : 2, X:DZ/2, Y:DX - e.pos, Z:-Math.min(e.depth, R.post.edgeMaxZ), D:e.d, N:'P', sx:front ? e.depth : DY - e.depth });",
               "      out.push({ F:front ? 3 : 2, X:DZ/2, Y:DX - x1op, Z:-Math.min(e.depth, R.post.edgeMaxZ), D:e.d, N:'P', sx:front ? e.depth : DY - e.depth });"),
    ('engine', "  var routes = function (up) {   // grooves on the face that is up, in this program's coordinates (B up: Y mirrored)\n    return GR.filter(function (g) { return g.face === up; }).map(function (g) {\n      var y0 = up === 'A' ? g.y0 : DY - g.y1, y1 = up === 'A' ? g.y1 : DY - g.y0, dep = Math.min(g.depth, DZ - R.rout.skin);\n      return groovePath({ x0:g.x0, x1:g.x1, y0:y0, y1:y1 }, DX, DY, dep, g.name || 'GROOVE');",
               "  var routes = function (up) {   // grooves on the face that is up, in this program's coordinates (B up: turned end for end, X mirrored)\n    return GR.filter(function (g) { return g.face === up; }).map(function (g) {\n      var x0 = up === 'A' ? g.x0 : DX - g.x1, x1 = up === 'A' ? g.x1 : DX - g.x0, dep = Math.min(g.depth, DZ - R.rout.skin);\n      return groovePath({ x0:x0, x1:x1, y0:g.y0, y1:g.y1 }, DX, DY, dep, g.name || 'GROOVE');"),
    ('engine', "      var P = g.pts.map(function (q) { return [q[0], up === 'A' ? q[1] : DY - q[1]]; }); if (up === 'B') P.reverse();",
               "      var P = g.pts.map(function (q) { return [up === 'A' ? q[0] : DX - q[0], q[1]]; }); if (up === 'B') P.reverse();"),
    ('engine', "' -- THIS PROGRAM DRILLS THE OTHER FACE: panel turned over about X (long edge stays, Y mirrored)'",
               "' -- THIS PROGRAM DRILLS THE OTHER FACE: panel turned over end for end (front edge stays at the base, left and right ends swap, X mirrored)'"),
    ('engine', "    if (kind === 'flip' && op === 2) L.push('; 2OP: panel turned over about the X axis after 1OP (long edge stays in place, Y is mirrored)');",
               "    if (kind === 'flip' && op === 2) L.push('; 2OP: panel turned over end for end after 1OP (front edge stays at the base, left and right ends swap, X is mirrored)');"),
    ('app', "  var my = function (y) { return up === 'A' ? y : W - y; };",
            "  var my = function (y) { return y; }, mx = function (x) { return up === 'A' ? x : L - x; };   // face B up: turned end for end (step2xxl 2.15) — the front stays at the bottom, the ends swap"),
    ('app', '\'<div class="ebgrid">\' + b(up === \'B\' ? \'y0\' : \'y1\', \'top\', p.L) + b(\'x0\', \'left\', p.W) + \'<span class="ebpart" style="height:\' + ph + \'px"></span>\' + b(\'x1\', \'right\', p.W) + b(up === \'B\' ? \'y1\' : \'y0\', \'bot\', p.L) + \'</div></div>\';',
            '\'<div class="ebgrid">\' + b(\'y1\', \'top\', p.L) + b(up === \'B\' ? \'x1\' : \'x0\', \'left\', p.W) + \'<span class="ebpart" style="height:\' + ph + \'px"></span>\' + b(up === \'B\' ? \'x0\' : \'x1\', \'right\', p.W) + b(\'y0\', \'bot\', p.L) + \'</div></div>\';'),
    ('app', "  var X = function (x) { return pad + x * k; }, Y = function (y) { return pad + (W - y) * k; };\n  var my = function (y) { return y; }, mx = function (x) { return up === 'A' ? x : L - x; };",
            "  var my = function (y) { return y; }, mx = function (x) { return up === 'A' ? x : L - x; };\n  var X = function (x) { return pad + mx(x) * k; }, Y = function (y) { return pad + (W - y) * k; };"),
    ('app', "X(g.x0).toFixed(1) + '\" y=\"' + Y(Math.max(ya, yb))", "Math.min(X(g.x0), X(g.x1)).toFixed(1) + '\" y=\"' + Y(Math.max(ya, yb))"),
    ('app', "    if (e.edge === 'x0') { x1 = X(0); x2 = X(0) + dpx; y1 = y2 = Y(my(e.pos)); }\n    else if (e.edge === 'x1') { x1 = X(L); x2 = X(L) - dpx; y1 = y2 = Y(my(e.pos)); }",
            "    var inw = X(L) > X(0) ? 1 : -1;   // inwards from the x0 end (B up: x0 is on the right)\n    if (e.edge === 'x0') { x1 = X(0); x2 = X(0) + inw * dpx; y1 = y2 = Y(my(e.pos)); }\n    else if (e.edge === 'x1') { x1 = X(L); x2 = X(L) - inw * dpx; y1 = y2 = Y(my(e.pos)); }"),
    # ---- part drawings (src/lib/partdrw.js): after a cabinet's sheets, one sheet per machined part of its parts list
    ('drawings', "    if (!plan.hw) list.push({ id:'c' + i + 'b', cab:i, cont:true, title:L.cab + ' ' + nm2 + ' — ' + L.cont, make:function (m) { return sheetCabList(c, inf.r, i + 1, m, plan.restRows, plan.restFrom, false); } });\n  });",
                 "    if (!plan.hw) list.push({ id:'c' + i + 'b', cab:i, cont:true, title:L.cab + ' ' + nm2 + ' — ' + L.cont, make:function (m) { return sheetCabList(c, inf.r, i + 1, m, plan.restRows, plan.restFrom, false); } });\n    if (root.DBPartDrw && opts.parts) { try { root.DBPartDrw.add(kit(), list, c, inf.r, i, nm2); } catch (e) { if (root.console) console.error('part drawings', e); } }\n  });"),
    ('drawings', "    return { id:sh.id, cab:sh.cab, cont:!!sh.cont, title:sh.title, svg:svg, error:sh.error }; });",
                 "    return { id:sh.id, cab:sh.cab, cont:!!sh.cont, part:!!sh.part, names:sh.names, title:sh.title, svg:svg, error:sh.error }; });"),
    ('drawings', "var api = { iconSvg:iconSvg,",
                 "function wrapTxt(s, w, size) { var out = [], cur = ''; String(s || '').split(/\\s+/).forEach(function (wd) { var t2 = cur ? cur + ' ' + wd : wd; if (tw(t2, size) > w && cur) { out.push(cur); cur = wd; } else cur = t2; }); if (cur) out.push(cur); return out; }\nfunction kit() { return { L:L, lang:curLang, f2:f2, txt:txt, line:line, rect:rect, dim:dim, tw:tw, sheetOpen:sheetOpen, titleBlock:titleBlock, viewTitle:viewTitle, table:table, LETTER:LETTER, clip:clip, cabLists:cabLists, groupName:groupName, arrowA:arrow, wrap:wrapTxt }; }\nvar api = { kit:kit, iconSvg:iconSvg,"),
    ('app', "kiekvienai spintelei — vaizdai su matmenimis ir surinkimo schema su detalių ir furnitūros sąrašu.',",
            "kiekvienai spintelei — vaizdai su matmenimis ir surinkimo schema su detalių ir furnitūros sąrašu. Detalių brėžiniai (skylės ir visi matmenys) — atskirai, perjungus viršuje: į surinkimo PDF jie nepatenka.',"),
    ('app', "and for every cabinet its dimensioned views and an assembly diagram with the parts and hardware lists.',",
            "and for every cabinet its dimensioned views and an assembly diagram with the parts and hardware lists. Part drawings (holes and every dimension) are a separate set — switch above; they are never in the assembly PDF.',"),
    # ---- part drawings are a set of their own (opts.parts): never in the assembly drawings, so they are not printed by accident
    ('drawings', "  return list.map(function (sh, k) { var svg; try { svg = sh.make(",
                 "  if (opts.parts) list = list.filter(function (sh) { return sh.part; });   // the part drawings alone, numbered on their own\n  return list.map(function (sh, k) { var svg; try { svg = sh.make("),
    ('app', "function drwSheets(only, paper) {\n  var pp = paper || S.drwPaper;",
            "function drwSheets(only, paper, parts) {\n  if (parts === undefined && S.drwSet === 'simple') return nvmSimple(only);   // the plain A4 set (src/lib/asmdraw.js), only where it is asked for: PDF from Gamyba, ZIP and ShopFlow say which set they want\n  var pp = paper || S.drwPaper; if (parts === undefined) parts = S.drwSet === 'parts';   // which set: the assembly drawings (default) or the part drawings"),
    # the plain A4 set has one paper size and its own PDF
    ('app', '    \'<div class="f"><span>\' + t(\'drwPaper\') + \'</span>\' + [\'A3\', \'A4\'].map(function (pp) { return \'<button type="button" class="btn\' + (S.drwPaper === pp ? \' on\' : \'\') + \'" data-act="drwpaper" data-v="\' + pp + \'" aria-pressed="\' + (S.drwPaper === pp) + \'">\' + pp + \'</button>\'; }).join(\'\') + \'</div>\' +\n',
            '    (S.drwSet === \'simple\' ? \'\' : \'<div class="f"><span>\' + t(\'drwPaper\') + \'</span>\' + [\'A3\', \'A4\'].map(function (pp) { return \'<button type="button" class="btn\' + (S.drwPaper === pp ? \' on\' : \'\') + \'" data-act="drwpaper" data-v="\' + pp + \'" aria-pressed="\' + (S.drwPaper === pp) + \'">\' + pp + \'</button>\'; }).join(\'\') + \'</div>\') +\n'),
    ('app', 'function drawingsPdf(list, paper) {\n',
            'function drawingsPdf(list, paper) {\n  if (list.length && list[0].plain) return nvplPdf(list);   // the plain set: A4 (src/ui/60-make.js)\n'),
    ('app', "paper:pp, only:o === 'all' || o === 'furn' ? null : oi, RM:RM",
            "paper:pp, only:o === 'all' || o === 'furn' ? null : oi, RM:RM, parts:!!parts"),
    ('app', "    var list = []; try { list = DR ? drwSheets('all', 'A3') : []; } catch (e) { list = []; }",
            "    var list = []; try { list = DR ? drwSheets('all', 'A3', false) : []; } catch (e) { list = []; }"),
    ('app', "' + t('drwTitle') + ' <span class=\"unit\">· ' + list.length + ' ' + t('drwSheets') + '</span></h2><p class=\"note\" style=\"margin:0;max-width:760px\">' + t('drwLead') + '</p></div>' +",
            "' + (S.drwSet === 'parts' ? (S.lang === 'lt' ? 'Detalių brėžiniai' : 'Part drawings') : t('drwTitle')) + ' <span class=\"unit\">· ' + list.length + ' ' + t('drwSheets') + '</span></h2><p class=\"note\" style=\"margin:0;max-width:760px\">' + (S.drwSet === 'parts' ? drwPartsLead() : S.drwSet === 'simple' ? drwSimpleLead() : t('drwLead')) + '</p>' + drwSetSeg() + '</div>' +"),
    ('app', "savePdf(S._drw || drwSheets(), projName() + '_brezinai' +", "savePdf(S._drw || drwSheets(), projName() + (S.drwSet === 'parts' ? '_detaliu_brezinai' : S.drwSet === 'simple' ? '_surinkimas' : '_brezinai') +"),
    ('app', "<p class=\"note\" style=\"margin:0\">' + t('drwZip') + '</p>", "<p class=\"note\" style=\"margin:0\">' + (S.drwSet === 'parts' || S.drwSet === 'simple' ? '' : t('drwZip')) + '</p>"),
    # the ZIP carries the plain set
    ('app', "    var list = []; try { list = DR ? drwSheets('all', 'A3', false) : []; } catch (e) { list = []; }\n    return (list.length ? drawingsPdf(list, 'A3').catch(function () { return null; }) : Promise.resolve(null)).then(function (pdf) { return zipFiles(pj, xl, pdf); });\n",
            "    return nvplWork().then(function (list) {   // the plain A4 set (src/ui/60-make.js)\n      return list.length ? drawingsPdf(list, 'A3').catch(function () { return null; }) : null; }).then(function (pdf) { return zipFiles(pj, xl, pdf); });\n"),
    ('app', "(S.drwSet === 'parts' || S.drwSet === 'simple' ? '' : t('drwZip'))",
            "(S.drwSet === 'simple' ? t('drwZip') : '')"),
    # ---- Išdėstymas front view: the neighbouring walls' cabinets drawn from the side in the corners, as an elevation of the room
    ('room', "function frontCab(c, i, it, bad, act) {",
             '/* the neighbouring walls\' cabinets seen from the side at the corners — as in an elevation of the room (and SolidWorks):\n   standing on the wall before (its end meets this wall\'s start) they take [0, depth] of this wall, on the wall after\n   [len − depth, len]; the one nearest the viewer drawn last, over the others and over this wall\'s cabinet in the corner */\nfunction frontSideViews(wi, ps0) {\n  var proj = C.o.proj, L = proj.layout, G = geo(L), k = C.fr.k, out = \'\', wp = prevWall(L, wi), wn = nextWall(L, wi), lst = [];\n  placed(proj).forEach(function (o) { var it = o.it, c = o.c; if (c.kind === \'panel\' && cabW(c) < 40 && cabD(c) < 40) return;\n    var d = depthF(c), a, b, near;\n    if (wp >= 0 && it.wall === wp && wp !== wi) { a = 0; b = d; near = it.x + cabW(c); }                      // nearer the corner = nearer the viewer\n    else if (wn >= 0 && it.wall === wn && wn !== wi) { a = G[wi].len - d; b = G[wi].len; near = -it.x; }\n    else return;\n    lst.push({ c:c, it:it, a:a, b:b, near:near, back:it.wall === wp ? 0 : 1 }); });\n  lst.sort(function (p, q) { return p.near - q.near; });\n  lst.forEach(function (q) { var c = q.c, z0 = z0Of(c, q.it, L), h = cabH(c), ft = frontT(c), lh = legH(c), xa = fX(wi, q.a), xb = fX(wi, q.b), fr = q.back ? xa : xb;\n    var s = \'<g class="rm-sidev" pointer-events="none">\';\n    s += \'<rect class="rm-sv-body" x="\' + xa.toFixed(1) + \'" y="\' + fY(z0 + h).toFixed(1) + \'" width="\' + (xb - xa).toFixed(1) + \'" height="\' + (h * k).toFixed(1) + \'"/>\';\n    if (ft) { var fw = Math.max(1, ft * k); s += \'<rect class="rm-sv-front" x="\' + (q.back ? xa : xb - fw).toFixed(1) + \'" y="\' + fY(z0 + h).toFixed(1) + \'" width="\' + fw.toFixed(1) + \'" height="\' + (h * k).toFixed(1) + \'"/>\'; }\n    if (lh && !c.dishwasher && level(c) !== \'wall\') [60, cabD(c) - 60].forEach(function (dy) { var lx = q.back ? xa + (cabD(c) - dy + ft) * k : xb - (cabD(c) - dy + ft) * k;\n      s += \'<rect class="rm-leg" x="\' + (lx - 15 * k).toFixed(1) + \'" y="\' + fY(lh).toFixed(1) + \'" width="\' + Math.max(1.5, 30 * k).toFixed(1) + \'" height="\' + (lh * k).toFixed(1) + \'"/>\'; });\n    var wt = wtOf(c); if (wt && L.worktop && level(c) !== \'wall\') { var top = z0 + h, wd = Math.min(q.b - q.a + 20, (wt.W || cabD(c)) + 0);\n      s += \'<rect class="rm-top" x="\' + (q.back ? xa : xb - wd * k).toFixed(1) + \'" y="\' + fY(top + wt.T).toFixed(1) + \'" width="\' + (wd * k).toFixed(1) + \'" height="\' + Math.max(1.5, wt.T * k).toFixed(1) + \'"/>\'; }\n    out += s + \'<title>\' + esc(cabName(c, proj.cabinets.indexOf(c)) + \' — \' + T(\'rmWall\') + \' \' + LETTER[q.it.wall]) + \'</title></g>\'; });\n  return out;\n}\nfunction frontCab(c, i, it, bad, act) {'),
    ('room', "  if (D && D.mode === 'add' && D.cand && F.ws.indexOf(D.cand.wall) >= 0) s += frontGhost(D.cand);",
             "  F.ws.forEach(function (wi) { s += frontSideViews(wi); });   // the corners: the neighbouring walls' cabinets from the side\n  if (D && D.mode === 'add' && D.cand && F.ws.indexOf(D.cand.wall) >= 0) s += frontGhost(D.cand);"),
    # ---- Išdėstymas 3-D: first look into the room the walls make — an L straight into its corner (as SolidWorks' isometric), a U at its middle wall
    ('room', "function setup3d() {\n  var L = C.o.proj.layout, G = geo(L), xs = [0], ys = [0];",
             "function setup3d() {\n  var L = C.o.proj.layout, G = geo(L), xs = [0], ys = [0];\n  var vkey = (C.o.proj.id || '') + ':' + G.length; if (V.thFor !== vkey) { V.thFor = vkey; var nn = [0, 0]; G.forEach(function (g) { nn[0] += g.n[0]; nn[1] += g.n[1]; });   // the walls' normals point into the room: look along them\n    V.th = G.length === 1 || (Math.abs(nn[0]) < 1e-6 && Math.abs(nn[1]) < 1e-6) ? 0.55 : Math.atan2(nn[0], nn[1]) + (G.length >= 3 ? 0.35 : 0); V.ph = 0.5; V.px3 = 0; V.py3 = 0; }"),
    ('room', "  var cx = x0 + w * k / 2, cy = fY(z0 + h) + Math.min(18, h * k / 2);\n  if (sel && !act && !(D && D.mode === 'rsz')) s += rszHandles(",
             "  var vis0 = it.x, vis1 = it.x + w; if (!act) { var Lw = C.o.proj.layout, Gw = geo(Lw), vr = vRange(c, it, Lw), wp0 = prevWall(Lw, it.wall), wn0 = nextWall(Lw, it.wall);   // the number where the cabinet is seen — not under a neighbouring wall's cabinet drawn from the side\n    placed(C.o.proj).forEach(function (o) { if (o.c === c || !vOverlap(vr, vRange(o.c, o.it, Lw))) return; if (o.it.wall === wp0 && wp0 !== it.wall) vis0 = Math.max(vis0, depthF(o.c)); else if (o.it.wall === wn0 && wn0 !== it.wall) vis1 = Math.min(vis1, Gw[it.wall].len - depthF(o.c)); });\n    if (vis1 - vis0 < 40) { vis0 = it.x; vis1 = it.x + w; } }\n  var cx = fX(it.wall, (vis0 + vis1) / 2), cy = fY(z0 + h) + Math.min(18, h * k / 2);\n  if (sel && !act && !(D && D.mode === 'rsz')) s += rszHandles("),
    # ---- inner drawers behind doors: Blum TANDEMBOX inner drawer with the aluminium front piece
    ('engine', '  rail: 100,\n',
              "  rail: 100,\n  /* Blum TANDEMBOX inner drawers (catalogue: inner drawer M / inner pull-out C, D): the space each takes (NL + 3 table), the\n     aluminium front piece's cut width LW − fp; setback = how far the runner and box sit back from the carcass front */\n  inner: { setback:0, top:21, types:{ M:{ space:115.5, fp:132 }, C:{ space:157, fp:122 }, D:{ space:189, fp:122 } } },\n"),
    ('engine', '  var runners = [], facades = [], doors = [], shelves = [], shelfInfo = [];',
              '  var runners = [], facades = [], doors = [], shelves = [], shelfInfo = [], innerDr = [];'),
    ('engine', "        if (+s.innerDrawers > 0 && !fridge) warn.push(lbl(si) + ': vidiniai stalčiai už durų dar nepalaikomi — nebraižomi ir negręžiami');\n",
              ''),
    ('engine', '        var dsp = horiz ? splitFronts(secH, nd, s.frontH, gap) : null, dzs = [0];',
              "        /* inner drawers behind the doors (Blum TANDEMBOX inner drawer, M sides): stacked from the section's bottom (or under its top),\n           each takes Blum's stacking pitch for its type (configurator, axis to axis: M 115.5, C 157, D 189) and the top one 21 more; the front is Blum's aluminium front piece cut to\n           LW − 132 (C / D: the cross gallery, LW − 122) — no wooden part; base and back as a TANDEMBOX drawer (tbParts). The door\n           hinges keep clear of them (their plates are not beside a runner). */\n        var nIn = s.kind === 'doors' && !fridge && !cargo ? Math.max(0, Math.min(6, Math.round(+s.innerDrawers || 0))) : 0;\n        if (nIn) {\n          var iHw = s.innerHw || 'BLUM TANDEMBOX';\n          if (iHw !== 'BLUM TANDEMBOX') warn.push(lbl(si) + ': vidiniai stalčiai už durų dar nepalaikomi su „' + iHw + '“ — tik BLUM TANDEMBOX');\n          else {\n            var iTy = R.inner.types[s.innerType] ? s.innerType : 'M', iSp = +R.inner.types[iTy].space, iZ0 = Math.max(yCur, t), iZ1 = Math.min(yCur + secH, t + Lside - (topFull ? 0 : t));\n            var nFit = Math.max(0, Math.floor((iZ1 - iZ0 - (+R.inner.top || 0) + 0.01) / iSp)), iRail = +s.innerRail || 500, iSet = +R.inner.setback || 0;\n            if (nFit < nIn) warn.push(lbl(si) + ': telpa tik ' + nFit + ' vidiniai stalčiai ' + iTy + ' (' + num(iSp) + ' mm kiekvienam) — kiti nepridėti');\n            for (var ii = 0; ii < Math.min(nIn, nFit); ii++) {\n              var iZb = s.innerPos === 'top' ? iZ1 - (+R.inner.top || 0) - (ii + 1) * iSp : iZ0 + ii * iSp;\n              innerDr.push({ inner:true, w:FW, h:iSp, bottom:iZb, x:F0, hw:iHw, sec:si, idx:ii, col:col, tbH:iTy, rail:iRail, set:iSet });\n              runners.push({ fb:iZb - runnerFa(R.runner[iHw]), type:iHw, col:col, rail:iRail, set:iSet });   // no front below it: the runner row is up above the space's bottom\n              hw.push({ item:iHw + ' L=' + iRail, qty:1, unit:'kompl.' });\n            }\n          }\n        }\n        var dsp = horiz ? splitFronts(secH, nd, s.frontH, gap) : null, dzs = [0];"),
    ('engine', '          divs.forEach(function (d) { if (d.z + t/2 > dz && d.z + t/2 < dz + dh) {',
              "          innerDr.forEach(function (q) { if (q.sec !== si || q.col !== col || q.bottom + q.h < dz || q.bottom > dz + dh) return; if (q.bottom - dz < dh/2) lo = Math.max(lo, q.bottom + q.h + clr - dz); else hi = Math.min(hi, q.bottom - clr - dz); });   // hinges above / below the inner drawers\n          if (hingedSec && lo > hi) warnOnce(lbl(si) + ': vidiniai stalčiai užima vietą lankstams — sumažinkite jų skaičių');\n          divs.forEach(function (d) { if (d.z + t/2 > dz && d.z + t/2 < dz + dh) {"),
    ('engine', 'var x = Math.max(up, r.fb + runnerFa(rt) + up - t); runnerMarks(rt, r.rail).forEach(function (m) {',
              'var x = Math.max(up, r.fb + runnerFa(rt) + up - t); runnerMarks(rt, r.rail).map(function (m0) { return m0 + (+r.set || 0); }).forEach(function (m) {'),
    ('engine', '        runnerMarks(rt, r.rail).forEach(function (m) { if (!(m - y0p > 0 && m - y0p < Dp)) return;',
              '        runnerMarks(rt, r.rail).map(function (m0) { return m0 + (+r.set || 0); }).forEach(function (m) { if (!(m - y0p > 0 && m - y0p < Dp)) return;'),
    ('engine', 'doors.forEach(function (d) { d.z += hb; }); facades.forEach(function (f) { f.bottom += hb; });',
              'doors.forEach(function (d) { d.z += hb; }); facades.forEach(function (f) { f.bottom += hb; }); innerDr.forEach(function (f) { f.bottom += hb; });'),
    ('engine', 'visual:{ doors:doors, drawers:facades,',
              'visual:{ doors:doors, drawers:facades, inner:innerDr,'),
    ('engine', '        var ns = Math.round(+s.shelves), z0 = Math.max(yCur, t), z1 = Math.min(yCur + secH, topFull ? H - t : H - t);',
              "        var ns = Math.round(+s.shelves), z0 = Math.max(yCur, t), z1 = Math.min(yCur + secH, topFull ? H - t : H - t);\n        innerDr.forEach(function (q) { if (q.sec !== si || q.col !== col) return; if (s.innerPos === 'top') z1 = Math.min(z1, q.bottom - t); else z0 = Math.max(z0, q.bottom + q.h); });   // shelves above (or under) the inner drawers"),
    # ---- routing drawn by hand (Detalių operacijos)
    # (1) a closed outline (cut out, cut round, a pocket's rings) was routed without its last side: the path stopped at
    #     the last corner and lifted, so a rectangle got three sides of four. The loop is closed here.
    #     A shape that reaches past the part was refused when it went more than 20 mm out; now what the cutter does is cut
    #     off at the part (E.nvClip of src/ui/38-route.js: its centre's path ends where the cutter has just left the board),
    #     so a line drawn across runs from edge to edge and a cut-out over an edge becomes a notch.
    #     Each path also carries its operation and the routing options of src/ui/38-route.js.
    ('engine', "loops.forEach(function (lp, k) { p.paths.push({ face:face, name:'ESKIZAS_' + (i + 1) + (loops.length > 1 ? '_' + (k + 1) : ''), pts:lp.map(function (q) { return [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000]; }), depth:dep }); });",
               "if (op !== 'on') loops = loops.map(function (lp) { return lp.concat([lp[0]]); });\n"
               "    if (api.nvClip) { var nvC = api.nvClip(loops, p.L, p.W, C0, op, o.pts, s.t); loops = nvC.loops; if (!loops.length) { if (s.through) nThr--; warn.push(tag + (nvC.why === 'small' ? 'kontūras per mažas frezai ø' + num(C0.dia) : nvC.why === 'neck' ? 'kontūras vietomis siauresnis už frezą ø' + num(C0.dia) : 'visa operacija už detalės') + ' — NEPROGRAMUOTA'); return; } }\n"
               "    loops.forEach(function (lp, k) { p.paths.push({ face:face, name:'ESKIZAS_' + (i + 1) + (loops.length > 1 ? '_' + (k + 1) : ''), pts:lp.map(function (q) { return [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000]; }), depth:dep, op:op, cam:s.cam || null }); });"),
    #     … so only a drilled hole is still refused for lying outside (and one whose centre is off the part altogether)
    ('engine', "if (o.pts.some(function (q) { return q[0] < -air || q[0] > p.L + air || q[1] < -air || q[1] > p.W + air; })) { warn.push(tag + 'išeina daugiau nei ' + air + ' mm už detalės — NEPROGRAMUOTA'); return; }",
               "if ((op === 'drill' || !api.nvClip) && o.pts.some(function (q) { return q[0] < -air || q[0] > p.L + air || q[1] < -air || q[1] > p.W + air; })) { warn.push(tag + 'išeina daugiau nei ' + air + ' mm už detalės — NEPROGRAMUOTA'); return; }\n"
               "    if (op === 'drill' && s.t === 'circle' && ((+s.x || 0) < 0 || (+s.x || 0) > p.L || (+s.y || 0) < 0 || (+s.y || 0) > p.W)) { warn.push(tag + 'skylės centras už detalės — NEPROGRAMUOTA'); return; }"),
    # (2) a path with routing options (lead-in, lead-out, passes …) gets its moves from src/ui/38-route.js; without options
    #     the live moves, unchanged — except a closed ring shorter than the 30 mm way down (a pocket's inner rings): the live
    #     ramp along it and back was close to a plunge; it is gone round as a spiral instead
    ('engine', "return routeMoves(P[0], P.slice(1).map(function (q) { return { x:q[0], y:q[1] }; }), Math.min(g.depth, DZ - R.rout.skin), g.name);",
               "var nvD = Math.min(g.depth, DZ - R.rout.skin), nvM = api.nvRoute ? api.nvRoute(P, nvD, g, R.rout, { DX:DX, DY:DY }) : null; return nvM ? { name:g.name, moves:nvM } : routeMoves(P[0], P.slice(1).map(function (q) { return { x:q[0], y:q[1] }; }), nvD, g.name);"),

    # ---- the drawing tool (src/ui/37-sketch.js): where a point lands is decided there (ends, middles, centres, on a line,
    #      crossings, perpendicular, horizontal / vertical …), it draws what was caught, and a dragged shape is caught by the
    #      point it was taken by. The live snapping stays as the fallback.
    ('app', "function snap(P, X, prev, e, exclId) {",
            "function snap(P, X, prev, e, exclId, drag) {\n    if (typeof nvsSnap === 'function') { var nvS = nvsSnap(P, X, prev, e, exclId, drag, mmPx(svgEl()), grid()); if (nvS) return nvS; }"),
    ('app', "    g.innerHTML = s; hud(X);",
            "    if (typeof nvsMarks === 'function') s += nvsMarks(X, snapInfo, cur, u, function (q) { return sP(X, q); }, D);\n    g.innerHTML = s; hud(X);"),
    ('app', "var base = o.t === 'line' ? o.pts[0] : [o.x, o.y], tgt = snap([base[0] + P[0] - D.start[0], base[1] + P[1] - D.start[1]], X, null, e, sh.id).p,",
            "var base = (typeof nvsBase === 'function' && nvsBase(o, D.start)) || (o.t === 'line' ? o.pts[0] : [o.x, o.y]), tgt = (snapInfo = snap([base[0] + P[0] - D.start[0], base[1] + P[1] - D.start[1]], X, null, e, sh.id, { move:o })).p,"),
    ('app', "var Q = snap(P, X, null, e, sh.id).p, h = D.h;",
            "var Q = (snapInfo = snap(P, X, null, e, sh.id, { grip:D.h, o:o })).p, h = D.h;"),
    ('app', "      redrawSvg(X); return;",
            "      redrawSvg(X); live(X); return;"),
    # the cutter's whole way (lead-in, lead-out, where it starts) on the drawing, and the routing options of a shape
    ('app', "stroke-linejoin=\"round\" stroke-linecap=\"round\" pointer-events=\"none\"/>'; });",
            "stroke-linejoin=\"round\" stroke-linecap=\"round\" pointer-events=\"none\"/>'; });\n  if (!preview && typeof nvqSvg === 'function') s += nvqSvg(p, list, selId, P, u);"),
    ('app', "'</div>' + ops + how + ws + '</div>';",
            "'</div>' + ops + how + (typeof nvqProps === 'function' ? nvqProps(c, p, r, sh, idx) : '') + ws + '</div>';"),
    # the example project: its TANDEMBOX boxes are cut here (base and back, 16 mm), so it names their board too — without it the
    # 16 mm parts went to the cutting list under the 18 mm carcass board
    ('app', "k.mat = { carc:'LMDP balta 18 (pavyzdys)', facade:'LMDP antracitas 18 (pavyzdys)', back:'LMDP balta 18 (pavyzdys)' };",
            "k.mat = { carc:'LMDP balta 18 (pavyzdys)', facade:'LMDP antracitas 18 (pavyzdys)', back:'LMDP balta 18 (pavyzdys)', drawer:'LMDP balta 16 (pavyzdys)' };"),
]
sys.path.insert(0, R)
from blum_patches import PATCHES as BLUM_PATCHES   # Blum E-SERVICES / catalogue rules (docs/BLUM_RULES.md)
PATCHES = PATCHES + BLUM_PATCHES
from room_patches import PATCHES as ROOM_PATCHES   # the measured room (src/ui/41-survey.js)
PATCHES = PATCHES + ROOM_PATCHES
from drawer_patches import PATCHES as DRAWER_PATCHES   # drawer box joints: two confirmats, front and back aligned
PATCHES = PATCHES + DRAWER_PATCHES
from gap_patches import PATCHES as GAP_PATCHES   # cabinets standing off the wall
PATCHES = PATCHES + GAP_PATCHES
from kitchen_patches import PATCHES as KITCHEN_PATCHES   # inner drawer behind a drawer front, blind corner fronts
from kitchen_patches import INLINE as KITCHEN_INLINE
PATCHES = PATCHES + KITCHEN_PATCHES + KITCHEN_INLINE
from extra_patches import PATCHES as EXTRA_PATCHES   # extra boards with joints (c.extras kind 'board')
PATCHES = PATCHES + EXTRA_PATCHES
from shelf_patches import PATCHES as SHELF_PATCHES   # per-shelf fixed / adjustable, shelf-pin row of any length
PATCHES = PATCHES + SHELF_PATCHES
from space_patches import PATCHES as SPACE_PATCHES   # 3-D construction as a tree of spaces (docs/SPACES.md)
PATCHES = PATCHES + SPACE_PATCHES
from warn_en_patches import PATCHES as WARN_EN_PATCHES   # the engine's sentences in English (wTxt)
PATCHES = PATCHES + WARN_EN_PATCHES
from file_patches import PATCHES as FILE_PATCHES   # the project list changes only on Save / Save as (src/ui/15-file.js, docs/SAVING.md)
PATCHES = PATCHES + FILE_PATCHES
from joint_patches import PATCHES as JOINT_PATCHES   # joints nobody chose: one the machine can drill and the board can take
PATCHES = PATCHES + JOINT_PATCHES
from round_patches import PATCHES as ROUND_PATCHES   # a rounded end: lying boards with a quarter-round corner (c.box.round)
PATCHES = PATCHES + ROUND_PATCHES
from grip_patches import PATCHES as GRIP_PATCHES   # handles: screwed, push to open, HEXA on the edge, VELLO profiles (c.grip, docs/GRIPS.md)
PATCHES = PATCHES + GRIP_PATCHES
from depth_patches import PATCHES as DEPTH_PATCHES   # standing cabinets 555 deep by default
PATCHES = PATCHES + DEPTH_PATCHES
from hang_patches import PATCHES as HANG_PATCHES   # hanging: top and bottom between the sides, plaušas back
PATCHES = PATCHES + HANG_PATCHES
from rebate_patches import PATCHES as REBATE_PATCHES   # įfrezuojamas plaušas (in a rebate)
PATCHES = PATCHES + REBATE_PATCHES
from follow_patches import PATCHES as FOLLOW_PATCHES   # connectors where the boards really meet
PATCHES = PATCHES + FOLLOW_PATCHES
from model_patches import PATCHES as MODEL_PATCHES   # the free model: boards drawn in 3-D, faces as formulas (c.box.model, docs/MODEL.md)
PATCHES = PATCHES + MODEL_PATCHES
from hand_patches import PATCHES as HAND_PATCHES   # rankiniai darbai: designer extras made by hand, the wooden L handle, glass fronts, wall-hung units (docs/HAND.md)
PATCHES = PATCHES + HAND_PATCHES
from std_patches import PATCHES as STD_PATCHES   # the workshop's standard on new cabinets: front widths, upright grain, air gap
PATCHES = PATCHES + STD_PATCHES
from near_patches import PATCHES as NEAR_PATCHES   # 3 mm from a front to a board or a deeper cabinet beside it
PATCHES = PATCHES + NEAR_PATCHES
from name_patches import PATCHES as NAME_PATCHES   # loose boards (plinth, wall panel) called by their own name
PATCHES = PATCHES + NAME_PATCHES
from step_patches import PATCHES as STEP_PATCHES   # where each worktop piece lies, for the STEP file
PATCHES = PATCHES + STEP_PATCHES
from hdf_patches import PATCHES as HDF_PATCHES   # no fibreboard behind an oven or a fridge (c.cnc.hdfOpen)
PATCHES = PATCHES + HDF_PATCHES

def patched(n, t):
    for (m, old, new) in PATCHES:
        if m == n and not (m == 'engine' and '--plain-engine' in sys.argv):   # --plain-engine: the live engine as it is (test/ui/golden_test.py compares the interface alone)
            if t.count(old) != 1: sys.exit("build.py: patch for src/lib/%s.js no longer matches exactly once — the live app changed there; review PATCHES." % n)
            t = t.replace(old, new)
    return t

def arg(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else None

def main():
    # every correction (this file's and the *_patches.py modules'), for the drawings program (db repo, drawings/builder_sheets.py) that rebuilds the live modules
    import json as _json; open(os.path.join(R, 'patches.json'), 'w', encoding='utf-8').write(_json.dumps([list(p) for p in PATCHES], ensure_ascii=False))
    app_live = rd('src/lib/app.js'); app = patched('app', app_live)
    if app.count(BOOT) != 1:
        sys.exit("build.py: the boot line of src/lib/app.js was not found exactly once — the live app changed its start-up; adjust BOOT.")
    cut = app.index(BOOT)
    ui_js = sorted(glob.glob(os.path.join(R, 'src/ui/*.js')))
    ui_css = sorted(glob.glob(os.path.join(R, 'src/ui/*.css')))
    out = arg('--out') or 'index.html'
    only = arg('--ui')
    if only is not None:
        keep = [k for k in only.split(',') if k]
        sel = lambda p: os.path.basename(p)[0] == '0' or os.path.basename(p).startswith(('10-checks', '99-')) or any(os.path.basename(p).startswith(k) for k in keep)
        ui_js = [p for p in ui_js if sel(p)]; ui_css = [p for p in ui_css if sel(p)]
    overlay = ''.join('\n/* ======== src/ui/%s ======== */\n%s\n' % (os.path.basename(p), open(p, encoding='utf-8').read()) for p in ui_js)
    closure = app[:cut] + overlay + app[cut:]

    # which live functions does the new interface replace? (top-level declarations with the same name)
    decl = re.compile(r'^function ([A-Za-z_$][\w$]*)\s*\(', re.M)
    legacy_fns = set(decl.findall(app_live))
    over = sorted(set(decl.findall(overlay)) & legacy_fns)
    dup = sorted(n for n in set(decl.findall(overlay)) if len(re.findall(r'^function %s\s*\(' % re.escape(n), overlay, re.M)) > 1)
    if dup:
        sys.exit("build.py: declared more than once in src/ui/: " + ', '.join(dup))

    css = ''.join('<style>\n%s\n</style>\n' % rd('src/lib/legacy_%d.css' % i) for i in range(12))
    css += ''.join('<style>\n/* src/ui/%s */\n%s\n</style>\n' % (os.path.basename(p), open(p, encoding='utf-8').read()) for p in ui_css)
    head = rd('src/head.html')
    js = '<script>\n' + rd('vendor/jszip.min.js') + '\n</script>\n'
    js += ''.join('<script>' + patched(n, rd('src/lib/%s.js' % n)) + '</script>\n' for n in LIB)
    build_id = hashlib.sha1((js + closure).encode('utf-8')).hexdigest()[:10]   # what this page computes with: every module (with its corrections) and the interface
    js += '<script>window.NV_BUILD="%s"</script>\n' % build_id
    js += '<script>' + closure + '</script>\n'
    shared = arg('--shared') or 'shared/'   # on the workshop's site: --shared /hub/shared/ (tools/deploy.py)
    # sign-in, cloud saving and "one editor per project" — the live app's own scripts, unchanged, loaded exactly as there
    # (copies next to the page so it also runs outside app.dedesbaldai.lt; tools/sync_legacy.py refreshes them)
    viewer = '--viewer' in sys.argv   # builder/viewer.html: the 3-D view alone for ShopFlow's assembly station (src/ui/95-viewer.js) —
    if not viewer:                    # no sign-in, no cloud, no locks; nothing it is shown is ever saved (localStorage writes are dropped)
        js += ''.join('<script src="%s"%s></script>\n' % (s, ' defer' if 'notices' in s else '') for s in
                      ['workshop-auth.js', shared + 'notices.js', 'cloud.js', shared + 'project-lock.js', 'locks.js', shared + 'back.js', shared + 'matpick.js', shared + 'kainynas.js'])
    else:
        head = ('<script>window.NV_VIEWER = true; document.documentElement.classList.add("nvv");\n'
                '(function () { var ls; try { ls = window.localStorage; } catch (e) { return; } if (!ls) return; var P = Storage.prototype, set = P.setItem, rem = P.removeItem, clr = P.clear;\n'
                '  P.setItem = function (k, v) { if (this === ls) return; return set.call(this, k, v); }; P.removeItem = function (k) { if (this === ls) return; return rem.call(this, k); }; P.clear = function () { if (this === ls) return; return clr.call(this); }; })();</script>\n'
                '<meta name="robots" content="noindex,nofollow">\n') + head
    if re.search(r'</script', overlay, re.I):   # an inline script must never contain its own end tag
        sys.exit("build.py: a src/ui script contains '</script' — write it as '<\\/script'")
    page = ('<!doctype html>\n<html lang="lt" data-theme="light">\n<head>\n' + head + css + '</head>\n<body>\n'
            '<div id="app"></div>\n<div id="toast" class="toast" hidden></div>\n' + js + '</body>\n</html>\n')
    outp = os.path.join(R, out); os.makedirs(os.path.dirname(outp), exist_ok=True)   # an absolute --out is taken as it is
    open(outp, 'w', encoding='utf-8').write(page)
    print('%s  %.2f MB  ·  ui: %s' % (out, len(page.encode('utf-8')) / 1e6, ' '.join(os.path.basename(p) for p in ui_js + ui_css)))
    print('overrides of live functions (%d): %s' % (len(over), ', '.join(over)))
    print('live app.js sha1 ' + hashlib.sha1(app_live.encode('utf-8')).hexdigest()[:12])
    print('build ' + build_id)
    if '--check' in sys.argv:
        check(out)

def check(out='index.html'):
    """Load the page in headless Chrome: any page error or console error fails the build."""
    sys.path.insert(0, os.path.join(R, 'tools'))
    import http.server, threading
    from cdp import Chrome
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=R, **k)
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with Chrome() as c:
        c.goto('http://127.0.0.1:%d/%s' % (srv.server_address[1], out), wait=2.0)
        ok = c.eval("!!(window.__dbk && document.getElementById('app').children.length)")
        logs = [l for l in c.drain_logs() if 'favicon' not in l and ('[pageerror]' in l or '[error]' in l)]
    srv.shutdown()
    for l in logs:
        print('  ' + l[:600])
    if not ok or logs:
        sys.exit('build.py --check: the page did not start cleanly')
    print('check: page starts, no errors')

if __name__ == '__main__':
    main()
