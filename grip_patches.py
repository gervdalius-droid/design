# Handles (Dec 2026, from the customer's GOLA kitchen drawn in SolidWorks — CARGO_GOLA, PAS_JUOSTOS_2xT / 3xT_BOX_GOLA, UKINE_LENT —
# and the workshop's handles). c.grip = { type, C, off, top, mat } on a cabinet; none — as before (a handle only drawn in 3-D):
#   'bar'   a handle screwed on: its two screw places marked (Ø5 × 2) on the front's back; C = hole spacing (empty: by the front)
#   'push'  push to open: no handle — TIP-ON in the hardware, hinges without a spring
#   'edge'  GTV HEXA on the front's edge (drawers: the top edge; doors: the top edge by the opening side, the bottom edge on a wall
#           cabinet, the opening edge on a tall one); 4 mm between fronts; its two screw places marked on the back, off mm from the edge
#   'gola'  VELLO (GTV) handleless profiles: C between fronts over each other (30 mm apart), L under the top (the top front 35 mm below
#           the sides' top; top: 'none' leaves it out); the sides and partitions milled where a profile passes (24 × 56 / 72, or the
#           catalogue's enlarged 25.5 × 57.5 / 75.6 when the router is bigger than R6); mat 'board': a strip of the front material at the
#           back of the channel instead of the aluminium profile
# Every cabinet: the front tie rail stands R.grip.railSb (2 mm) behind the sides' front edges — behind an L profile its depth + 2 mm.
# r.visual.grips — what the 3-D view draws: { kind:'bar' | 'hexa' | 'L' | 'C', … } in the cabinet's frame.
GRIP_BLOCK = r'''  /* ---- handles (c.grip, grip_patches.py): screw marks for a handle on the fronts' backs, the HEXA on an edge, TIP-ON for push to open,
     the VELLO profiles: their channels milled in the sides / partitions they cross, the profiles (or the board strips) in the lists */
  var gripVis = [];
  if (gT) (function () {
    var fronts = out.filter(function (p) { return p.place && (p.role === 'FASADAS' || p.role === 'DURYS') && !/IMITACIJA|FIKSUOTAS/.test(p.name); });
    var bb = function (p) { var q = p.place, pts = [[0, 0, 0], [p.L, 0, 0], [0, p.W, 0], [p.L, p.W, 0], [0, 0, p.T], [p.L, 0, p.T], [0, p.W, p.T], [p.L, p.W, p.T]].map(function (a) { return [0, 1, 2].map(function (k) { return q.o[k] + a[0] * q.u[k] + a[1] * q.v[k] - a[2] * q.n[k]; }); });
      return [0, 1, 2].map(function (k) { return [Math.min.apply(null, pts.map(function (v) { return v[k]; })), Math.max.apply(null, pts.map(function (v) { return v[k]; }))]; }); };
    var loc = function (p, P) { var q = p.place, d = [P[0] - q.o[0], P[1] - q.o[1], P[2] - q.o[2]]; return [d[0] * q.u[0] + d[1] * q.u[1] + d[2] * q.u[2], d[0] * q.v[0] + d[1] * q.v[1] + d[2] * q.v[2]]; };
    var mark = function (p, P) { var l = loc(p, P); if (l[0] < 5 || l[1] < 5 || l[0] > p.L - 5 || l[1] > p.W - 5) return false; hole(p, 'A', l[0], l[1], R.post.markD, R.post.markDepth, { mark:true, op:'grip' }); return true; };
    var hwC = {}, addHw = function (item, n) { hwC[item] = (hwC[item] || 0) + n; };
    var kindC = hungC ? 'wall' : Htot > 1300 ? 'tall' : 'base', floorZ = -legHeight(c), clampZ = function (z, a, b) { return Math.max(a, Math.min(b, z)); };
    var list = fronts.map(function (p) { var b = bb(p); return { p:p, x0:b[0][0], x1:b[0][1], y0:b[1][0], z0:b[2][0], z1:b[2][1], w:b[0][1] - b[0][0], h:b[2][1] - b[2][0],
      door:p.role === 'DURYS' && !p.cargo && !p.drawer, lift:!!p.lift, hl:p.hingeLeft }; });
    var nDoors = 0;
    list.forEach(function (f) {
      var horiz = !f.door || f.lift, open = f.door && !f.lift ? (f.hl === false ? f.x0 : f.x1) : null, inw = open == null ? 0 : (open === f.x0 ? 1 : -1);   // inw: from the opening edge into the door
      if (f.door) nDoors++;
      if (gT === 'push') { addHw(f.door ? (f.lift ? 'TIP-ON pakeliamam fasadui (Push to open)' : 'TIP-ON durims (Push to open)') : f.p.cargo ? 'TIP-ON cargo (Push to open)' : 'TIP-ON BLUMOTION stalčiui (Push to open)', f.door && !f.lift && f.h > 1300 ? 2 : 1); return; }
      if (gT === 'bar') {
        var Cb = +grip.C > 0 ? +grip.C : f.door && !f.lift ? 128 : f.w >= 700 ? 320 : f.w >= 500 ? 192 : f.w >= 380 ? 160 : 128, A, B, zc;
        if (horiz) { zc = f.lift ? f.z0 + GR0.bar.top : f.h <= 300 ? (f.z0 + f.z1) / 2 : f.z1 - GR0.bar.top; var xc = (f.x0 + f.x1) / 2;
          if (Cb > f.w - 40) { warnOnce('rankena C=' + Cb + ' netelpa ant fasado (' + num(f.w) + '×' + num(f.h) + ' mm) — rankenos žymės nepridėtos'); return; }
          A = [xc - Cb / 2, f.y0, zc]; B = [xc + Cb / 2, f.y0, zc]; }
        else { var xd = open + inw * GR0.bar.edge;
          zc = kindC === 'base' ? f.z1 - GR0.bar.top - Cb / 2 : kindC === 'wall' ? f.z0 + GR0.bar.top + Cb / 2 : clampZ(floorZ + 1050, f.z0 + Cb / 2 + 60, f.z1 - Cb / 2 - 60);
          if (Cb > f.h - 120) { warnOnce('rankena C=' + Cb + ' netelpa ant durų (' + num(f.w) + '×' + num(f.h) + ' mm) — rankenos žymės nepridėtos'); return; }
          A = [xd, f.y0, zc - Cb / 2]; B = [xd, f.y0, zc + Cb / 2]; }
        if (mark(f.p, A) && mark(f.p, B)) f.p.note += '; rankenos C=' + Cb + ' varžtų žymės galinėje pusėje';
        addHw('Rankena C=' + Cb, 1); gripVis.push({ kind:'bar', a:A, b:B, C:Cb }); return;
      }
      if (gT === 'edge') {
        var Ce = +grip.C > 0 ? +grip.C : f.door && !f.lift ? 160 : f.w >= 600 ? 320 : f.w >= 450 ? 256 : f.w >= 350 ? 192 : 160, Le = GR0.hexa.L[Ce] || Ce + 30, off = +grip.off > 0 ? +grip.off : GR0.hexa.off, ed, P1, P2, mid;
        if (horiz) { ed = f.lift ? 'bottom' : 'top'; var zE = ed === 'top' ? f.z1 - off : f.z0 + off, xm = (f.x0 + f.x1) / 2;
          if (Le > f.w - 20) { warnOnce('HEXA L=' + Le + ' netelpa ant fasado (' + num(f.w) + '×' + num(f.h) + ' mm) — rankenos žymės nepridėtos'); return; }
          P1 = [xm - Ce / 2, f.y0, zE]; P2 = [xm + Ce / 2, f.y0, zE]; mid = [xm, f.y0, ed === 'top' ? f.z1 : f.z0]; }
        else if (kindC === 'tall') { ed = 'side'; var zm = clampZ(floorZ + 1050, f.z0 + Le / 2 + 40, f.z1 - Le / 2 - 40), xE = open + inw * off;
          P1 = [xE, f.y0, zm - Ce / 2]; P2 = [xE, f.y0, zm + Ce / 2]; mid = [open, f.y0, zm]; }
        else { ed = kindC === 'wall' ? 'bottom' : 'top'; var xn = f.w >= Le + 60 ? open + inw * (Le / 2 + 30) : (f.x0 + f.x1) / 2, zD = ed === 'top' ? f.z1 - off : f.z0 + off;
          if (Le > f.w - 20) { warnOnce('HEXA L=' + Le + ' netelpa ant durų (' + num(f.w) + '×' + num(f.h) + ' mm) — rankenos žymės nepridėtos'); return; }
          P1 = [xn - Ce / 2, f.y0, zD]; P2 = [xn + Ce / 2, f.y0, zD]; mid = [xn, f.y0, ed === 'top' ? f.z1 : f.z0]; }
        if (mark(f.p, P1) && mark(f.p, P2)) f.p.note += '; HEXA C=' + Ce + ' (' + (ed === 'top' ? 'viršutiniame' : ed === 'bottom' ? 'apatiniame' : 'atidarymo') + ' krašte), varžtų žymės ' + num(off) + ' mm nuo krašto galinėje pusėje';
        addHw('GTV HEXA rankena C=' + Ce + ' L=' + Le, 1); gripVis.push({ kind:'hexa', mid:mid, edge:ed, L:Le, C:Ce, dirX:inw || 0 }); return;
      }
    });
    if (gT === 'push' && nDoors) warnOnce('Push to open: durims — lankstai be spyruoklės (be pritraukimo), TIP-ON pagal durų dydį — patikrinkite furnitūrą');
    if (gT === 'gola') (function () {
      var G = GR0.gola, big = R.rout.dia / 2 > G.cornerR + 0.01, dN0 = big ? G.bigD : G.depth, sides = out.filter(function (p) { return p.place && Math.abs(p.place.n[0]) > 0.9 && /^(KAIRE|DESINE|PERTVARA)$/.test(p.role) && p.xi == null; });
      var sb = sides.map(function (p) { return { p:p, b:bb(p) }; }), runs = [];
      /* the C profiles: where two fronts stand over each other cmGap apart; one profile for each height, over the fronts it serves */
      list.forEach(function (A) { list.forEach(function (Bq) { if (A === Bq) return; var g0 = Bq.z0 - A.z1, ov = Math.min(A.x1, Bq.x1) - Math.max(A.x0, Bq.x0);
        if (g0 < gapH - 6 || g0 > gapH + 6 || ov < Math.min(A.w, Bq.w) / 2) return; var zc = Math.round((A.z1 + Bq.z0) / 2 * 10) / 10;
        var r0 = runs.filter(function (q) { return q.kind === 'C' && Math.abs(q.zc - zc) < 1.5; })[0]; if (!r0) runs.push(r0 = { kind:'C', zc:zc, x0:1e9, x1:-1e9 });
        r0.x0 = Math.min(r0.x0, A.x0, Bq.x0); r0.x1 = Math.max(r0.x1, A.x1, Bq.x1); }); });
      var zTopS = sb.length ? Math.max.apply(null, sb.map(function (q) { return q.b[2][1]; })) : H + hb;
      if (golaL && list.length) runs.push({ kind:'L', zc:zTopS - G.hL / 2, x0:Math.min.apply(null, list.map(function (f) { return f.x0; })), x1:Math.max.apply(null, list.map(function (f) { return f.x1; })), top:zTopS });
      var nP = 0;
      runs.forEach(function (rn) {
        var GB = G.board, brd = grip.mat === 'board';
        var hP = brd ? (rn.kind === 'L' ? GB.hL : GB.hC) : rn.kind === 'L' ? G.hL : G.hC, hN = brd ? hP : rn.kind === 'L' ? (big ? G.bigL : G.hL) : (big ? G.bigC : G.hC);
        var dN = brd ? GB.d + (big ? R.rout.dia / 2 : 0) : dN0;   // board: square corners for the block — the notch the cutter's radius deeper (hidden behind it)
        var z0 = rn.kind === 'L' ? rn.top - hN : rn.zc - hN / 2, z1 = rn.kind === 'L' ? rn.top + R.rout.air / 2 : rn.zc + hN / 2;   // the L channel runs out over the sides' top
        var cut = sb.filter(function (q) { return q.b[0][1] > rn.x0 - t - 8 && q.b[0][0] < rn.x1 + t + 8 && q.b[2][0] < rn.zc && q.b[2][1] > rn.zc; });
        var px0 = cut.length ? Math.min(rn.x0, Math.min.apply(null, cut.map(function (q) { return q.b[0][0]; }))) : rn.x0, px1 = cut.length ? Math.max(rn.x1, Math.max.apply(null, cut.map(function (q) { return q.b[0][1]; }))) : rn.x1;
        if (px1 - px0 < W - 1) warnOnce('VELLO ' + rn.kind + ' profilis ne per visą spintelės plotį (' + num(Math.round(px1 - px0)) + ' mm) — kitų kolonų fasadai neatitinka, patikrinkite');
        cut.forEach(function (q) {   // the channel: a pocket through the board (but the skin) from its front edge, R.rout.air past it
          var p = q.p, xm = (q.b[0][0] + q.b[0][1]) / 2, C3 = [[xm, -10, z0], [xm, dN, z0], [xm, dN, z1], [xm, -10, z1]].map(function (P) { return loc(p, P); });
          var rect = C3.map(function (l) { return [Math.max(-R.rout.air + 1, Math.min(p.L + R.rout.air - 1, l[0])), Math.max(-R.rout.air + 1, Math.min(p.W + R.rout.air - 1, l[1]))]; });
          var r0 = R.rout.dia / 2, loops = [], dd = r0, qq, ccw = function (Q) { return polyArea(Q) < 0 ? Q.slice().reverse() : Q; };
          while ((qq = offsetPoly(rect, dd)) && loops.length < 60) { loops.push(ccw(qq)); dd += r0 * 0.95; }
          if (!loops.length) { warnOnce(p.short || p.name + ': VELLO išpjova per maža frezai — NEPROGRAMUOTA'); return; }
          loops.reverse(); p.paths = p.paths || [];
          loops.forEach(function (lp, k) { p.paths.push({ face:'A', name:'VELLO_' + rn.kind + (k ? '_' + (k + 1) : ''), pts:lp.map(function (v) { return [Math.round(v[0] * 1000) / 1000, Math.round(v[1] * 1000) / 1000]; }), depth:p.T - R.rout.skin }); });
          // the board's outline with its notch (3-D, drawings): the blank's rectangle less the channel
          var xs = rect.map(function (v) { return v[0]; }), ys = rect.map(function (v) { return v[1]; }), nx0 = Math.max(0, Math.min.apply(null, xs)), nx1 = Math.min(p.L, Math.max.apply(null, xs)), ny0 = Math.max(0, Math.min.apply(null, ys)), ny1 = Math.min(p.W, Math.max.apply(null, ys));
          p.notches = (p.notches || []).concat([[nx0, ny0, nx1, ny1]]);
          (p.holes || []).forEach(function (h) { if (h.face !== 'E' && h.x != null && h.x > nx0 - 4 && h.x < nx1 + 4 && h.y > ny0 - 4 && h.y < ny1 + 4) warnOnce((p.short || p.name) + ': skylė ' + num(Math.round(h.x)) + ' × ' + num(Math.round(h.y)) + ' VELLO išpjovos vietoje — patikrinkite'); });
          p.note += '; VELLO ' + rn.kind + ' išpjova ' + num(Math.round((nx1 - nx0) * 10) / 10) + ' × ' + num(Math.round((ny1 - ny0) * 10) / 10) + ' mm prie priekinio krašto (frezuojama, paliekama ' + R.rout.skin + ' mm — išlaužti)';
        });
        nP++;
        if (brd) {   // the channel from the front board (the customer's KAIT / KRIAUKLE _GOLA_MED): flanges GB.d deep over the full width, the web GB.grip back
          var zB = rn.kind === 'L' ? rn.top - GB.hL : rn.zc - GB.hC / 2, zT = rn.kind === 'L' ? rn.top : rn.zc + GB.hC / 2, len = Math.round((px1 - px0) * 10) / 10;
          var mk = function (nmP, w, h, at, lying, note) { var sp = panel(nm('VELLO_' + rn.kind + nP + '_' + nmP), 'PLOKSTE', len, w, fT, note);
            if (lying) place(sp, [px0, 0, at], X, Y, Z); else place(sp, [px0, GB.d, at], X, Z, Y);
            sp.mat = mFac; sp.eb = lying ? { y0:eFac, y1:'', x0:'', x1:'' } : { y0:'', y1:'', x0:'', x1:'' }; orient(sp); rightHanded(sp); out.push(sp); };
          mk('APACIA', GB.d, 0, zB + fT, true, 'VELLO ' + rn.kind + ' iš plokštės: apatinė lentelė (priekinis kraštas matomas)');
          mk('NUGARA', (zT - (rn.kind === 'C' ? fT : 0)) - (zB + fT), 0, zB + fT, false, 'VELLO ' + rn.kind + ' iš plokštės: kanalo galas ' + GB.grip + ' mm nuo priekio');
          if (rn.kind === 'C') mk('VIRSUS', GB.d, 0, zT, true, 'VELLO C iš plokštės: viršutinė lentelė (priekinis kraštas matomas)');
          warnOnce('VELLO ' + rn.kind + ' iš plokštės: lentelės per visą plotį ' + num(len) + ' mm šonų išpjovose — jų tvirtinimas negręžiamas, patikrinkite');
        } else { addHw('VELLO ' + rn.kind + ' profilis L=' + Math.round(px1 - px0), 1); addHw('VELLO laikiklių komplektas PA-MOUNT-GL-00', 1); }
        gripVis.push({ kind:rn.kind, x0:px0, x1:px1, z0:rn.kind === 'L' ? rn.top - hP : rn.zc - hP / 2, z1:rn.kind === 'L' ? rn.top : rn.zc + hP / 2, d:brd ? GB.d : G.depth, mat:brd ? 'board' : 'metal' });
      });
      sides.forEach(function (p) { if (p.notches && !p.outline) p.outline = notchOutline(p.L, p.W, p.notches); });
      if (nP && big) sides.forEach(function (p) { if (p.notches) p.note += ' (katalogo padidinta išpjova: freza Ø' + num(R.rout.dia) + ' > R' + G.cornerR + ')'; });   // always so with the workshop's cutter: a note, not a warning
      if (!nP) warnOnce('VELLO: nėra kur dėti profilio — fasadai neišdėstyti viena virš kitos ir viršutinis L išjungtas');
    })();
    Object.keys(hwC).forEach(function (k) { hw.push({ item:k, qty:hwC[k], unit:/profilis/.test(k) ? 'vnt.' : /komplektas/.test(k) ? 'kompl.' : 'vnt.' }); });
  })();
'''

NOTCH_FN = r'''/* a board's outline with rectangular notches cut from its edges (grip_patches.py: VELLO channels): counter-clockwise, in the board's
   frame; each notch [x0, y0, x1, y1] touches one edge or a corner */
function notchOutline(L, W, ns) {
  var e = 0.01, C = [[0, 0], [L, 0], [L, W], [0, W]], S = [[0, 0], [L, 0], [L, W], [0, W]], D = [[1, 0], [0, 1], [-1, 0], [0, -1]], M = [[0, 1], [-1, 0], [0, -1], [1, 0]], Ln = [L, W, L, W];
  var touch = function (n) { return [n[1] <= e, n[2] >= L - e, n[3] >= W - e, n[0] <= e]; };
  var par = function (n, i) { return i === 0 ? [n[0], n[2], n[3]] : i === 1 ? [n[1], n[3], L - n[0]] : i === 2 ? [L - n[2], L - n[0], W - n[1]] : [W - n[3], W - n[1], n[2]]; };
  var inside = function (P) { return ns.some(function (n) { return P[0] >= n[0] - e && P[0] <= n[2] + e && P[1] >= n[1] - e && P[1] <= n[3] + e; }); };
  var out = [], at = function (i, a, d) { return [S[i][0] + a * D[i][0] + d * M[i][0], S[i][1] + a * D[i][1] + d * M[i][1]]; };
  for (var i = 0; i < 4; i++) {
    if (!inside(C[i])) out.push(C[i].slice());
    ns.filter(function (n) { var tc = touch(n); return tc[i] && tc.indexOf(true) === i; }).map(function (n) { return par(n, i); }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (q) {
      if (q[0] > e) out.push(at(i, q[0], 0)); out.push(at(i, Math.max(0, q[0]), q[2])); out.push(at(i, Math.min(Ln[i], q[1]), q[2])); if (q[1] < Ln[i] - e) out.push(at(i, q[1], 0)); });
  }
  return out.map(function (q) { return [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000]; });
}
'''

PATCHES = [
    ('engine', "function cncDefaults(c) {", NOTCH_FN + "function cncDefaults(c) {"),
    # the workshop's handle numbers
    ('engine', "  facade: { sideGap:3, gap:3, zoneGapRails:2, insetGap:2, dishGap:4 },",
     "  facade: { sideGap:3, gap:3, zoneGapRails:2, insetGap:2, dishGap:4 }, grip: { railSb:2, edgeGap:4, bar:{ C:[96, 128, 160, 192, 224, 256, 320], edge:40, top:50 }, hexa:{ C:[32, 96, 160, 192, 256, 320], L:{ 32:50, 96:150, 160:190, 192:225, 256:290, 320:360 }, off:15 }, gola:{ depth:24, cGap:30, topGap:35, hL:56, hC:72, bigL:57.5, bigC:75.6, bigD:25.5, cornerR:6, board:{ d:37, grip:19, hL:69, hC:98 } } },   // grip: handles (grip_patches.py); railSb: the front tie rail behind the sides' front edges"),
    # the cabinet's handle and the gaps it needs
    ('engine', "  var visB = !!vis.B && hungC;\n",
     "  var visB = !!vis.B && hungC;\n"
     "  /* handles (c.grip, grip_patches.py): HEXA on an edge — 4 mm between fronts; VELLO — 30 mm between fronts over each other (gapH), 35 mm\n"
     "     under the top for an L profile; the front tie rail R.grip.railSb behind the front edges, behind an L profile its depth more */\n"
     "  var grip = c.grip && /^(bar|push|edge|gola)$/.test(c.grip.type) && !c.dishwasher ? c.grip : null, gT = grip ? grip.type : '', GR0 = R.grip;\n"
     "  var golaL = gT === 'gola' && grip.top !== 'none' && !hungC;\n"
     "  if (gT === 'edge' && (fg.mid === '' || fg.mid == null || !isFinite(+fg.mid))) gap = GR0.edgeGap;\n"
     "  var gapH = gT === 'gola' ? GR0.gola.cGap : gap, golaB = gT === 'gola' && grip.mat === 'board', rSb = GR0.railSb + (golaL ? GR0.gola.depth : 0);   // golaB: the channels built from the front board (the L block ties the sides: no front rail)\n"),
    ('engine', "  var zTopF = fg.top === '' || fg.top == null || !isFinite(+fg.top) ? zTop0 : topRef - Math.max(0, +fg.top) + gap;",
     "  var golaRef = topFull && !tOver ? H - t : topRef;   // a VELLO L profile under a full top: its channel is measured from the top's underside\n"
     "  var zTopF = fg.top === '' || fg.top == null || !isFinite(+fg.top) ? (gT === 'gola' ? (golaL ? golaRef - GR0.gola.topGap : zTop0 - gap) + gapH : zTop0 + gapH - gap) : topRef - Math.max(0, +fg.top) + gapH;"),
    ('engine', "sp = splitFronts(secH, n, s.frontH, gap), fbs = [0];", "sp = splitFronts(secH, n, s.frontH, gapH), fbs = [0];"),
    ('engine', "if (fh - gap < 40) { warnOnce(lbl(si) + ': per daug stalčių šiam aukščiui — ' + n + ' fasadai po ' + num(fh - gap) + ' mm",
     "if (fh - gapH < 40) { warnOnce(lbl(si) + ': per daug stalčių šiam aukščiui — ' + n + ' fasadai po ' + num(fh - gapH) + ' mm"),
    ('engine', "facades.push({ w:FW, h:fh - gap,", "facades.push({ w:FW, h:fh - gapH,"),
    ('engine', "var dsp = horiz ? splitFronts(secH, nd, s.frontH, gap) : null", "var dsp = horiz ? splitFronts(secH, nd, s.frontH, gapH) : null"),
    ('engine', "var dh = horiz ? dsp.mods[k] - gap : secH - gap;", "var dh = horiz ? dsp.mods[k] - gapH : secH - gapH;"),
    ('engine', "fgaps:{ l:sideGapL, r:sideGapR, mid:gap, top:topRef - zTopF + gap,", "fgaps:{ l:sideGapL, r:sideGapR, mid:gap, midH:gapH, top:topRef - zTopF + gapH,"),
    # the front tie rail: rSb behind the sides' front edges
    ('engine', "    if (rl.front === 'h') {\n      pF = panel(nm('JUOSTA_PRIEKIS')", "    if (rl.front === 'h' && !(golaL && golaB)) {\n      pF = panel(nm('JUOSTA_PRIEKIS')"),
    ('engine', "    } else if (rl.front === 'v') {\n      var zf = H - rw;", "    } else if (rl.front === 'v' && !(golaL && golaB)) {\n      var zf = H - rw;"),
    ('engine', "'A', function (a) { return { x:hx, yf:a }; }); seam('railF', [t, 0, H - t/2], Y, rw);\n      place(pF, [t, 0, H], X, Y, Z);",
     "'A', function (a) { return { x:hx, yf:a + rSb }; }); seam('railF', [t, rSb, H - t/2], Y, rw);\n      place(pF, [t, rSb, H], X, Y, Z);"),
    ('engine', "'A', function (a) { return { x:zf + a - t, yf:t/2 }; }); seam('railF', [t, t/2, zf], Z, rw);\n      place(pF, [t, t, zf], X, Z, Y);",
     "'A', function (a) { return { x:zf + a - t, yf:t/2 + rSb }; }); seam('railF', [t, t/2 + rSb, zf], Z, rw);\n      place(pF, [t, t + rSb, zf], X, Z, Y);"),
    # the handles, after the parts were turned (their marks and channels in each part's final frame)
    ('engine', "  /* constructions whose 5 mm long-edge holes cannot be turned on the machine: say what to change */",
     GRIP_BLOCK + "  /* constructions whose 5 mm long-edge holes cannot be turned on the machine: say what to change */"),
    ('engine', "leds:ledVis }", "leds:ledVis, grips:gripVis }"),
]

# the new sentences in English (wTxt): put before the live phrases, as warn_en_patches.py's FIRST
import json as _json
from warn_en_patches import FIRST as _WFIRST
GRIP_EN = [
    ["Push to open: durims — lankstai be spyruoklės (be pritraukimo), TIP-ON pagal durų dydį — patikrinkite furnitūrą", "Push to open: doors — hinges without a spring (no soft close), TIP-ON by the door's size — check the hardware"],
    ["VELLO: nėra kur dėti profilio — fasadai neišdėstyti viena virš kitos ir viršutinis L išjungtas", "VELLO: nowhere for a profile — no fronts over each other and the top L is off"],
    [" mm) — kitų kolonų fasadai neatitinka, patikrinkite", " mm) — the other columns' fronts do not line up, check"],
    [" iš plokštės: lentelės per visą plotį ", " from the board: strips over the full width "],
    [" mm šonų išpjovose — jų tvirtinimas negręžiamas, patikrinkite", " mm in the sides' notches — their fixing is not drilled, check"],
    [": VELLO išpjova per maža frezai — NEPROGRAMUOTA", ": VELLO notch too small for the cutter — NOT PROGRAMMED"],
    [" VELLO išpjovos vietoje — patikrinkite", " in a VELLO notch — check"],
    [" profilis ne per visą spintelės plotį (", " profile not over the cabinet's full width ("],
    ["VELLO išpjovos padidintos (", "VELLO notches enlarged ("],
    [" mm), nes freza Ø", " mm), as the cutter Ø"],
    [" didesnė už R6 kampus", " is bigger than the R6 corners"],
    [" mm) — rankenos žymės nepridėtos", " mm) — no handle marks added"],
    [" netelpa ant fasado (", " does not fit on the front ("],
    [" netelpa ant durų (", " does not fit on the door ("],
    ["rankena C=", "handle C="],
]
PATCHES.append(('app', 'var WARN_EN = [' + _json.dumps(_WFIRST[0], ensure_ascii=False), 'var WARN_EN = [' + ', '.join(_json.dumps(p, ensure_ascii=False) for p in GRIP_EN) + ', ' + _json.dumps(_WFIRST[0], ensure_ascii=False)))

# the editor's front zone (zoneInfo, the live app) as the engine makes it with a handle: HEXA 4 mm, VELLO 30 / 35 mm
PATCHES.append(('app', "  var Hz = (fv('top') != null ? H - (topFull && o.topOverFacade && o.topMount !== 'inside' ? t_ : 0) - Math.max(0, fv('top')) + gp : zTop0) - Math.max(-hb_, fv('bot') != null ? fv('bot') : 0);",
  "  var gT_ = c.grip && /^(bar|push|edge|gola)$/.test(c.grip.type) && !c.dishwasher ? c.grip.type : '', GRp = E.R.grip || { edgeGap:4, gola:{ cGap:30, topGap:35 } };   // handles (grip_patches.py)\n"
  "  if (gT_ === 'edge' && fv('mid') == null) gp = GRp.edgeGap;\n"
  "  var gpH = gT_ === 'gola' ? GRp.gola.cGap : gp, tOv_ = topFull && o.topOverFacade && o.topMount !== 'inside', topRef_ = H - (tOv_ ? t_ : 0), golaL_ = gT_ === 'gola' && c.grip.top !== 'none' && !(c.type === 'PAKABINAMOS' || c.hang === true);\n"
  "  var Hz = (fv('top') != null ? topRef_ - Math.max(0, fv('top')) + gpH : gT_ === 'gola' ? (golaL_ ? (topFull && !tOv_ ? H - t_ : topRef_) - GRp.gola.topGap : zTop0 - gp) + gpH : zTop0 + gpH - gp) - Math.max(-hb_, fv('bot') != null ? fv('bot') : 0);"))

# partitions under the moved front rail: behind a standing rail they start at its back face, the lying rail's joint at its real place
PATCHES.append(('engine', "  var y0p = rl.front === 'v' ? t : 0,", "  var y0p = rl.front === 'v' && !(golaL && golaB) ? t + rSb : 0,"))
PATCHES.append(('engine', "seam1('partF' + n1, 'L', [xc, 0, H - t], Y, rw);\n        endBores(p, 'x1', Lp - cm.cam.fromEdge, jf.L, function (a) { return a - y0p; }, Dp); railFace(pF, xc - t, jf.L, function (a) { return inP(a - y0p); }); }",
  "seam1('partF' + n1, 'L', [xc, rSb, H - t], Y, rw);\n        endBores(p, 'x1', Lp - cm.cam.fromEdge, jf.L, function (a) { return a + rSb - y0p; }, Dp); railFace(pF, xc - t, jf.L, function (a) { return inP(a + rSb - y0p); }); }"))
