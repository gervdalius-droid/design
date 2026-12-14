# A rounded end (Dec 2026, from the customer's kitchen drawn in SolidCraft: an open end unit whose top, bottom and shelves are a
# quarter round). c.box.round = { side:'L' | 'R', r } on a 3-D construction (c.kind 'box', usually without the front and that side):
# seen from above, the cabinet's front corner on that side is a quarter circle of radius r (empty: the smaller of the width and the
# depth — a full quarter round about the back corner of the other side when they are equal). Every lying board takes that outline:
#   p.outline   the board's outline in its own frame (x along L, y along W, as its program and its drawing see face A), counter-
#               clockwise — the 3-D view, the room and the drawings draw it (src/ui/75-round.js, the module patches below)
#   p.arc       { r, len, cx, cy } the curved edge: radius, length on this board, centre in the board's frame
#   p.paths     'APVALINIMAS': the router's path along the curve, outside it by the tool's radius, through but the skin
# The board is still cut as its rectangle (L × W in the lists); the curve is routed after, like a through sketch cut.
ENGINE_BLOCK = r'''  /* ---- a rounded end (c.box.round = { side:'L' | 'R', r }, round_patches.py): every lying board takes the cabinet's outline seen from
     above — a rectangle with its front corner on that side a quarter circle of radius r (empty: the smaller of W and D) */
  (function () {
    var rd = bx.round; if (!rd || (rd.side !== 'L' && rd.side !== 'R')) return;
    var mx = Math.min(W, D);
    if (+rd.r > mx + 0.01) warnOnce('apvalinimas R' + num(+rd.r) + ' didesnis už plotį ar gylį — sumažintas iki R' + num(mx));
    if (+rd.r > 0 && +rd.r < 20) { warnOnce('apvalinimas R' + num(+rd.r) + ' per mažas — neapvalinta'); return; }
    var RP = roundPlan({ kind:'box', W:W, D:D, box:{ round:rd } }); if (!RP) return;
    var C0 = R.rout, rt = C0.dia / 2, Rr = RP.r, cx = RP.cx, cy = RP.cy, a0 = RP.a0, a1 = RP.a1, nSeg = RP.nSeg, Lft = RP.left, plan = RP.pts;
    var on = function (rr, a) { return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; };
    var clip = function (P, A, Bq) {   // Sutherland–Hodgman: keep the side of the edge A→B on the left (the inside of a counter-clockwise outline)
      var inside = function (q) { return (Bq[0] - A[0]) * (q[1] - A[1]) - (Bq[1] - A[1]) * (q[0] - A[0]) >= -1e-9; }, out2 = [];
      var cut = function (p1, p2) { var dx = p2[0] - p1[0], dy = p2[1] - p1[1], ex = Bq[0] - A[0], ey = Bq[1] - A[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) return p2;
        var s = ((A[0] - p1[0]) * ey - (A[1] - p1[1]) * ex) / den; return [p1[0] + dx * s, p1[1] + dy * s]; };
      for (var k = 0; k < P.length; k++) { var cP = P[k], pP = P[(k + P.length - 1) % P.length], ci = inside(cP), pi = inside(pP);
        if (ci) { if (!pi) out2.push(cut(pP, cP)); out2.push(cP); } else if (pi) out2.push(cut(pP, cP)); }
      return out2;
    };
    // an upright board the curve would cut (the side or the front at that end, a partition): it stays square, so it sticks out
    var outP = function (q) { for (var k = 0; k < plan.length; k++) { var A = plan[k], Bq = plan[(k + 1) % plan.length], ex = Bq[0] - A[0], ey = Bq[1] - A[1], l = Math.hypot(ex, ey) || 1;
      if ((ex * (q[1] - A[1]) - ey * (q[0] - A[0])) / l < -2) return true; } return false; };   // a board the curve meets at a tangent is out by a hair at its inner corner
    boards.forEach(function (bd) { if (bd.ax === 2 || !bd.ext) return; var e = bd.ext;
      if ([[e[0][0], e[1][0]], [e[0][1], e[1][0]], [e[0][1], e[1][1]], [e[0][0], e[1][1]]].some(outP)) warnOnce((bd.lt || bd.id) + ': kyšo už apvalinimo — ' +
        (bd.id === 'back' ? 'sumažinkite spindulį arba nugaros atitraukimą' : bd.outer ? 'išjunkite šią plokštę (apvali pusė atvira)' : 'perkelkite ją arčiau sienos')); });
    // an adjustable shelf that reaches the open end rests on pins on one side only (one between a side and a partition has both)
    var upright = function (x, bd) { return boards.some(function (u) { return u !== bd && u.ax === 0 && u.ext && (Math.abs(u.ext[0][0] - x) < 3 || Math.abs(u.ext[0][1] - x) < 3) &&
      u.ext[2][0] < bd.ext[2][1] && u.ext[2][1] > bd.ext[2][0] && u.ext[1][0] < bd.ext[1][1] && u.ext[1][1] > bd.ext[1][0]; }); };
    if (boards.some(function (bd) { return bd.kind === 'shelf' && bd.adj && bd.ext && !upright(Lft ? bd.ext[0][0] : bd.ext[0][1], bd); }))
      warnOnce('apvalinimas: reguliuojamos lentynos remtųsi kaiščiais tik vienoje pusėje — padarykite jas fiksuotas (jos tvirtinamos prie šono ir nugaros)');
    var nR = 0, curveLen = 0, ov0 = c.ebEdit || {};
    var tolA = Rr * (1 - Math.cos(Math.PI / 4 / nSeg)) + 0.05;   // a point the clipping puts on a chord of the curve lies inside the circle by up to the chord's sagitta
    boards.forEach(function (bd) {
      if (bd.ax !== 2) return;   // lying boards only: bottom, top, shelves
      var e = bd.ext, rect = [[e[0][0], e[1][0]], [e[0][1], e[1][0]], [e[0][1], e[1][1]], [e[0][0], e[1][1]]], P = rect;
      for (var k = 0; k < plan.length && P.length; k++) P = clip(P, plan[k], plan[(k + 1) % plan.length]);
      if (P.length < 3) { warnOnce(bd.lt + ': visa už apvalinimo — patikrinkite matmenis'); return; }
      // the part of the curve this board has (a board set back or narrower has less of it)
      var onArc = function (q) { return Math.abs(Math.hypot(q[0] - cx, q[1] - cy) - Rr) < tolA && (Lft ? q[0] <= cx + 1e-6 : q[0] >= cx - 1e-6) && q[1] <= cy + 1e-6; };
      var flags = P.map(onArc), angs = P.filter(onArc).map(function (q) { var a = Math.atan2(q[1] - cy, q[0] - cx); if (a < a0 - 1e-6) a += 2 * Math.PI; return a; });
      if (angs.length < 2) return;   // the curve misses this board (it lies behind it)
      var b0 = Math.min.apply(null, angs), b1 = Math.max.apply(null, angs);
      if (b1 - b0 < 1e-4) return;
      var p = bd.p, q3 = p.place, loc = function (pt) { var d3 = [pt[0] - q3.o[0], pt[1] - q3.o[1], 0]; return [d3[0] * q3.u[0] + d3[1] * q3.u[1], d3[0] * q3.v[0] + d3[1] * q3.v[1]]; };
      var LP = P.map(loc), ar = 0; for (k = 0; k < LP.length; k++) { var n2 = LP[(k + 1) % LP.length]; ar += LP[k][0] * n2[1] - n2[0] * LP[k][1]; }
      if (ar < 0) { LP.reverse(); flags.reverse(); }
      var keepI = LP.map(function (q, k2) { var r2 = LP[(k2 + 1) % LP.length]; return Math.hypot(r2[0] - q[0], r2[1] - q[1]) > 0.01; });   // a corner the curve starts on comes out of the clipping twice
      LP = LP.filter(function (q, k2) { return keepI[k2]; }); flags = flags.filter(function (f, k2) { return keepI[k2]; });
      p.outline = LP.map(function (q) { return [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000]; });
      // the curve's run along the outline: its first and last point (the drawings take it from here, not by measuring)
      var i0 = -1, nL = flags.length; for (k = 0; k < nL; k++) if (flags[k] && !flags[(k + nL - 1) % nL]) { i0 = k; break; }
      var i1 = i0; while (i0 >= 0 && flags[(i1 + 1) % nL] && (i1 + 1) % nL !== i0) i1 = (i1 + 1) % nL;
      var cL = loc([cx, cy]), len = Rr * (b1 - b0);
      p.arc = { r:Rr, len:Math.round(len), cx:Math.round(cL[0] * 1000) / 1000, cy:Math.round(cL[1] * 1000) / 1000, side:rd.side, run:i0 >= 0 ? [i0, i1] : null };
      // the router's path: outside the curve by the tool's radius; where the curve meets an edge at a tangent, out along that edge, else on
      // along the circle until the tool is clear of the board. It runs with the part on its right, as every outside contour of the app
      // (applySketch) — so on face A it goes clockwise round the curve's centre, whichever way the board lies
      var tp = [], m = Math.max(8, Math.ceil(nSeg * (b1 - b0) / (Math.PI / 2))), dA = (rt + C0.leadIn) / (Rr + rt);
      var tan0 = Math.abs(b0 - a0) < 1e-6, tan1 = Math.abs(b1 - a1) < 1e-6;
      var s0 = tan0 ? b0 : b0 - dA, s1 = tan1 ? b1 : b1 + dA;
      if (tan0) { var t0 = on(Rr + rt, b0), d0 = [Math.sin(b0), -Math.cos(b0)]; tp.push([t0[0] + d0[0] * C0.leadIn, t0[1] + d0[1] * C0.leadIn]); }
      for (k = 0; k <= m; k++) tp.push(on(Rr + rt, s0 + (s1 - s0) * k / m));
      if (tan1) { var t1 = on(Rr + rt, b1), d1 = [-Math.sin(b1), Math.cos(b1)]; tp.push([t1[0] + d1[0] * C0.leadIn, t1[1] + d1[1] * C0.leadIn]); }
      var LT = tp.map(loc), sw = 0; for (k = 0; k + 1 < LT.length; k++) sw += (LT[k][0] - cL[0]) * (LT[k + 1][1] - cL[1]) - (LT[k][1] - cL[1]) * (LT[k + 1][0] - cL[0]);
      if (sw > 0) LT.reverse();   // counter-clockwise round the centre would leave the part on the left
      p.paths = p.paths || [];
      if (p.T - C0.skin > 0.1) p.paths.push({ face:'A', name:'APVALINIMAS', pts:LT.map(function (q) { return [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000]; }), depth:p.T - C0.skin, round:true });
      else warnOnce(bd.lt + ': ' + num(p.T) + ' mm per plona frezuoti lanką paliekant ' + C0.skin + ' mm — apvalinkite rankomis');
      // banding: the curve is banded (by hand, after routing) as the front edge, or as the open end when the front is not; an edge the user set
      // keeps what they set; an edge the curve took away entirely is not banded on the machine (the router would cut its banding off)
      var wmid = function (a, b) { return [q3.o[0] + a * q3.u[0] + b * q3.v[0], q3.o[1] + a * q3.u[1] + b * q3.v[1]]; };
      var mids = { x0:wmid(0, p.W / 2), x1:wmid(p.L, p.W / 2), y0:wmid(p.L / 2, 0), y1:wmid(p.L / 2, p.W) }, ks = Object.keys(mids);
      var kFront = ks.slice().sort(function (a, b) { return mids[a][1] - mids[b][1]; })[0];
      var kEnd = ks.slice().sort(function (a, b) { return Lft ? mids[a][0] - mids[b][0] : mids[b][0] - mids[a][0]; })[0];
      var ov = ov0[p.key] || {}, set = function (k2) { return ov[k2] === true || ov[k2] === false || ov[k2] === 'fac'; };
      var band = set(kFront) ? p.eb[kFront] || '' : p.eb[kFront] || p.eb[kEnd] || '', bandFac = !!(p.ebFac && p.ebFac[set(kFront) || p.eb[kFront] ? kFront : kEnd]);
      var Lp = p.L, Wp = p.W, onE = function (k2, q) { return k2 === 'y0' ? Math.abs(q[1]) < 0.005 : k2 === 'y1' ? Math.abs(q[1] - Wp) < 0.005 : k2 === 'x0' ? Math.abs(q[0]) < 0.005 : Math.abs(q[0] - Lp) < 0.005; };
      var left = function (k2) { for (var a2 = 0; a2 < LP.length; a2++) { var u2 = LP[a2], w2 = LP[(a2 + 1) % LP.length]; if (onE(k2, u2) && onE(k2, w2) && Math.hypot(w2[0] - u2[0], w2[1] - u2[1]) > 0.5) return true; } return false; };
      [kFront, kEnd].forEach(function (k2) {
        if (!left(k2)) { p.eb[k2] = ''; if (p.ebFac) delete p.ebFac[k2]; return; }
        if (set(k2) || !band) return;
        p.eb[k2] = band; if (bandFac) { p.ebFac = p.ebFac || {}; p.ebFac[k2] = true; } });
      p.arc.eb = band; p.arc.ebFac = bandFac; p.arc.edges = [kFront, kEnd];
      // a hole in what the router takes away, or so near the curve that the router cuts into it
      var inOut = function (x, y) { var c2 = false; for (var a2 = 0, b2 = LP.length - 1; a2 < LP.length; b2 = a2++) if ((LP[a2][1] > y) !== (LP[b2][1] > y) && x < (LP[b2][0] - LP[a2][0]) * (y - LP[a2][1]) / (LP[b2][1] - LP[a2][1]) + LP[a2][0]) c2 = !c2; return c2; };
      var dOut = function (q) { var m2 = Infinity; for (var a3 = 0; a3 < LP.length; a3++) { var u3 = LP[a3], w3 = LP[(a3 + 1) % LP.length], dx = w3[0] - u3[0], dy = w3[1] - u3[1], l2 = dx * dx + dy * dy, tt = l2 ? Math.max(0, Math.min(1, ((q[0] - u3[0]) * dx + (q[1] - u3[1]) * dy) / l2)) : 0;
        m2 = Math.min(m2, Math.hypot(q[0] - u3[0] - tt * dx, q[1] - u3[1] - tt * dy)); } return m2; };
      var AP = []; if (i0 >= 0) for (var k3 = i0, g3 = 0; g3 <= LP.length; g3++, k3 = (k3 + 1) % LP.length) { AP.push(LP[k3]); if (k3 === i1) break; }   // the curve itself, not its whole circle
      var nearArc = function (q) { var m2 = Infinity; for (var a3 = 0; a3 + 1 < AP.length; a3++) { var u3 = AP[a3], w3 = AP[a3 + 1], dx = w3[0] - u3[0], dy = w3[1] - u3[1], l2 = dx * dx + dy * dy, tt = l2 ? Math.max(0, Math.min(1, ((q[0] - u3[0]) * dx + (q[1] - u3[1]) * dy) / l2)) : 0;
        m2 = Math.min(m2, Math.hypot(q[0] - u3[0] - tt * dx, q[1] - u3[1] - tt * dy)); } return m2; };
      (p.holes || []).forEach(function (h) { if (h.x == null || h.y == null || h.face === 'E') return;
        if (!inOut(h.x, h.y) || nearArc([h.x, h.y]) < (+h.d || 0) / 2 + 0.5) warnOnce(bd.lt + ': skylė ' + num(h.x) + ' × ' + num(h.y) + ' apvalinimo vietoje — patikrinkite'); });
      (p.edges || []).forEach(function (e2) { var q = e2.edge === 'y0' ? [e2.pos, 0] : e2.edge === 'y1' ? [e2.pos, p.W] : e2.edge === 'x0' ? [0, e2.pos] : [p.L, e2.pos];   // an edge bore where the curve took the edge away
        if (!inOut(q[0], q[1]) && dOut(q) > 0.5) warnOnce(bd.lt + ': krašto skylė ' + num(e2.pos) + ' apvalinimo vietoje — patikrinkite jungtis'); });
      p.note += '; apvalinimas R' + num(Rr) + ' (' + (Lft ? 'kairėje' : 'dešinėje') + '), lenktas kraštas ' + num(Math.round(len)) + ' mm — ' + (p.T - C0.skin > 0.1 ? 'frezuojamas CNC' : 'apvalinamas rankomis');
      nR++; curveLen += len;
    });
    if (nR) warnOnce('apvalinimas R' + num(Rr) + ': ' + nR + ' det. frezuojamos kiaurai paliekant ' + C0.skin + ' mm — išlaužkite rankomis, nušlifuokite ir laminuokite lenktą kraštą (' + num(Math.round(curveLen)) + ' mm)');
    // a fixed shelf the open end leaves with one joint (no back, or one too thin to drill) hangs on one side
    boards.forEach(function (bd) { if (bd.kind !== 'shelf' || bd.adj) return;
      var nj = jointsInfo.filter(function (j) { return j.box && (j.box.P === bd.id || j.box.Q === bd.id); }).length;
      if (nj < 2) warnOnce(bd.lt + ': laikosi tik prie vienos plokštės — įjunkite nugarą (bent 12 mm) arba pridėkite pertvarą'); });
  })();
'''

ROUND_PLAN = r'''/* a rounded end (c.box.round = { side:'L' | 'R', r }, round_patches.py): the cabinet seen from above — x to the right, y from the
   front to the back, counter-clockwise — a rectangle with its front corner on that side a quarter circle of radius r (empty or too
   big: the smaller of W and D); null when it is square. Its centre, angles and number of pieces come with it (the boards and the
   router's path are cut from it; the room's plan draws it) */
function roundPlan(c) {
  var rd = c && c.kind === 'box' && c.box && c.box.round, W = +(c && c.W), D = +(c && c.D);
  if (!rd || (rd.side !== 'L' && rd.side !== 'R') || !(W > 0 && D > 0)) return null;
  var mx = Math.min(W, D), Rr = +rd.r > 0 ? Math.min(+rd.r, mx) : mx; if (Rr < 20) return null;
  var Lft = rd.side === 'L', cx = Lft ? Rr : W - Rr, cy = Rr, a0 = Lft ? Math.PI : 1.5 * Math.PI, a1 = a0 + Math.PI / 2;
  var nSeg = Math.max(16, Math.min(96, Math.ceil(Rr * Math.PI / 2 / 5))), arc = [];
  for (var i = 0; i <= nSeg; i++) { var a = a0 + (a1 - a0) * i / nSeg; arc.push([cx + Rr * Math.cos(a), cy + Rr * Math.sin(a)]); }
  var plan = Lft ? [[W, 0], [W, D], [0, D]].concat(arc) : [[0, 0]].concat(arc, [[W, D], [0, D]]);
  plan = plan.filter(function (q, k) { var r2 = plan[(k + 1) % plan.length]; return Math.hypot(r2[0] - q[0], r2[1] - q[1]) > 1e-6; });   // the curve ends on a corner when r is the width or the depth
  return { pts:plan, r:Rr, cx:cx, cy:cy, a0:a0, a1:a1, nSeg:nSeg, left:Lft };
}
'''

PATCHES = [
    ('engine', "function buildBox(c, idx, projName) {", ROUND_PLAN + "function buildBox(c, idx, projName) {"),
    ('engine', "var api = { R:R, shelfSetSb", "var api = { roundPlan:roundPlan, R:R, shelfSetSb"),
    ('engine',
     "  if (nJ) warnOnce('3D konstrukcija: jungtys gręžiamos pagal spintelių taisykles",
     ENGINE_BLOCK + "  if (nJ) warnOnce('3D konstrukcija: jungtys gręžiamos pagal spintelių taisykles"),
]

SHAPE_FACES = r'''/* a shaped part's faces seen from where dep looks (dep(point): its distance from the viewer, larger is farther): the two faces and
   the sides turned towards the viewer, a run of sides that turns smoothly (a curve) as one band — no seams on a curve. A, B: its two
   outlines, point for point; each face { p:[points], n:outward normal } */
function shapeFaces(A, B, dep) {
  var n = A.length, avg = function (P) { return [0, 1, 2].map(function (k) { return P.reduce(function (s0, v) { return s0 + v[k]; }, 0) / P.length; }); }, ctr = avg(A.concat(B));
  var outward = function (P) { var nx = 0, ny = 0, nz = 0; for (var a = 0; a < P.length; a++) { var c = P[a], e = P[(a + 1) % P.length]; nx += (c[1] - e[1]) * (c[2] + e[2]); ny += (c[2] - e[2]) * (c[0] + e[0]); nz += (c[0] - e[0]) * (c[1] + e[1]); }
    var l = Math.hypot(nx, ny, nz) || 1, nn = [nx / l, ny / l, nz / l], c2 = avg(P); return (nn[0] * (c2[0] - ctr[0]) + nn[1] * (c2[1] - ctr[1]) + nn[2] * (c2[2] - ctr[2])) < 0 ? [-nn[0], -nn[1], -nn[2]] : nn; };
  var sees = function (P, nn) { var c = avg(P); return dep([c[0] + nn[0], c[1] + nn[1], c[2] + nn[2]]) < dep(c) - 1e-7; };
  var out = [], i, k;
  [A, B].forEach(function (P) { var nn = outward(P); if (sees(P, nn)) out.push({ p:P, n:nn }); });
  var sq = [], sn = []; for (i = 0; i < n; i++) { sq.push([A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]]); sn.push(outward(sq[i])); }
  var vis = sn.map(function (nn, j) { return sees(sq[j], nn); }), smooth = function (i1, i2) { return sn[i1][0] * sn[i2][0] + sn[i1][1] * sn[i2][1] + sn[i1][2] * sn[i2][2] > 0.906; };   // under 25°: one surface
  var s0 = 0; for (i = 0; i < n; i++) { var pv = (i + n - 1) % n; if (vis[i] && !(vis[pv] && smooth(pv, i))) { s0 = i; break; } }
  var run = null, flush = function () { if (!run) return; var top = [], bot = [], nn = [0, 0, 0];
    for (k = 0; k <= run.length; k++) { var j = (run.i0 + k) % n; top.push(A[j]); bot.unshift(B[j]); }
    for (k = 0; k < run.length; k++) { var m = sn[(run.i0 + k) % n]; nn = [nn[0] + m[0], nn[1] + m[1], nn[2] + m[2]]; }
    var l = Math.hypot(nn[0], nn[1], nn[2]) || 1; out.push({ p:top.concat(bot), n:[nn[0] / l, nn[1] / l, nn[2] / l] }); run = null; };
  for (k = 0; k < n; k++) { i = (s0 + k) % n;
    if (!vis[i]) { flush(); continue; }
    if (run && smooth((i + n - 1) % n, i)) run.length++; else { flush(); run = { i0:i, length:1 }; } }
  flush();
  return out;
}
'''

# ---- the room (room.js): the SVG drawing, the canvas picture and the parts list for the realistic picture draw a shaped part as its
# outline: two faces and a side along every edge, instead of the box of its blank
ROOM_HELPER = r'''/* a part routed to a shape (p.outline — a rounded end, round_patches.py): its two faces as polygons in the cabinet's coordinates
   (a: face A, b: face B), and its outline in its own frame (l) */
function partPrism(p) {
  if (!p || !p.place || !p.outline || p.outline.length < 3) return null;
  var q = p.place, at = function (a, b, t) { return [0, 1, 2].map(function (k) { return q.o[k] + a * q.u[k] + b * q.v[k] - t * q.n[k]; }); };
  var l = p.outline, n = l.length, best = 0, bi = 0;   // start where the outline turns (three points in a line give a face no direction)
  for (var i = 0; i < n; i++) { var A = l[(i + n - 1) % n], B = l[i], C = l[(i + 1) % n], cr = Math.abs((B[0] - A[0]) * (C[1] - B[1]) - (B[1] - A[1]) * (C[0] - B[0])); if (cr > best) { best = cr; bi = i; } }
  var L2 = l.slice(bi).concat(l.slice(0, bi));
  return { a:L2.map(function (pt) { return at(pt[0], pt[1], 0); }), b:L2.map(function (pt) { return at(pt[0], pt[1], p.T); }), l:L2, L:p.L, W:p.W };
}
'''

DRAW3D_PRISM = r'''  var prism = function (tr, pr, cls, cab) {   // a shaped part: the faces that look this way, a curve's sides as one band (round_patches.py)
    var at = function (p) { var t = tr(p); return P3(t[0], t[1], t[2]); };
    shapeFaces(pr.a, pr.b, function (p) { return at(p)[2]; }).forEach(function (f) {
      var k = Math.abs(f.n[2]) > 0.7 ? (f.n[2] > 0 ? 't' : 'b') : f.n[1] < -0.7 ? 'f' : f.n[1] > 0.7 ? 'k' : 's', q = f.p.map(at);
      faces.push({ q:q, cls:cls + ' f' + k, cab:cab, z:q.reduce(function (s0, v) { return s0 + v[2]; }, 0) / q.length }); });
  };
'''

FACES3D_PRISM = r'''  var prism = function (tr, pr, e, color, o) {   // a shaped part (round_patches.py): faces turned outwards, the material's photo laid as on its box
    var A = pr.a.map(tr), B = pr.b.map(tr), n = A.length, all = A.concat(B), aw = all.map(W3), ctr = [0, 1, 2].map(function (k) { return aw.reduce(function (s, v) { return s + v[k]; }, 0) / aw.length; });
    var c = [[e[0], e[2], e[4]], [e[1], e[2], e[4]], [e[1], e[3], e[4]], [e[0], e[3], e[4]], [e[0], e[2], e[5]]].map(tr);
    var tex = o.tex && o.tex.name && LK && LK.has(o.tex.name) ? o.tex : null, axes = tex ? [r3unit(r3sub(c[1], c[0])), r3unit(r3sub(c[3], c[0])), r3unit(r3sub(c[4], c[0]))] : null;
    var put = function (pts) {
      var w = pts.map(W3), nn = [0, 0, 0];
      for (var k = 0; k < w.length; k++) { var p1 = w[k], p2 = w[(k + 1) % w.length]; nn[0] += (p1[1] - p2[1]) * (p1[2] + p2[2]); nn[1] += (p1[2] - p2[2]) * (p1[0] + p2[0]); nn[2] += (p1[0] - p2[0]) * (p1[1] + p2[1]); }   // Newell
      var fc = [0, 1, 2].map(function (k) { return w.reduce(function (s, v) { return s + v[k]; }, 0) / w.length; });
      if (r3dot(nn, r3sub(fc, ctr)) < 0) { pts = pts.slice().reverse(); w = w.slice().reverse(); }
      // face() and the photo's frame take the normal from the first three points: start where they turn most (on a curve, or with
      // three points in a line, the first three would give a weak or no normal)
      var best = -1, bk = 0; for (var k2 = 0; k2 < w.length; k2++) { var q0 = w[k2], q1 = w[(k2 + 1) % w.length], q2 = w[(k2 + 2) % w.length], cr = Math.hypot.apply(null, r3cross(r3sub(q1, q0), r3sub(q2, q0)));
        if (cr > best) { best = cr; bk = k2; } }
      if (bk) pts = pts.slice(bk).concat(pts.slice(0, bk));
      face(pts, color, o, tex ? LK.frame(tex.name, c[0], axes, tex.g || 0, r3unit(r3cross(r3sub(pts[1], pts[0]), r3sub(pts[2], pts[0]))), [e[1] - e[0], e[3] - e[2], e[5] - e[4]]) : null);
    };
    put(A); put(B);
    for (var i = 0; i < n; i++) { var j = (i + 1) % n; put([A[i], A[j], B[j], B[i]]); }
  };
'''

REAL_PRISM = r'''      if (it.prism) {   // a shaped part (round_patches.py): its outline in the room, two faces and the sides, the photo of its material laid flat
        var pr = it.prism, nP = pr.l.length, pos = [], uv = [], tx = it.o.tex && texs[it.o.tex.name], lk = tx ? tx.look : {}, iw = tx ? tx.w : 1000, ih = tx ? tx.h : 1000;
        var rot = !!lk.rot, Lu = rot ? pr.W : pr.L, Lv = rot ? pr.L : pr.W, kk, s0 = 0, t0 = 0;   // as boxUV lays it: the grain along the part's length
        if (lk.fit !== false) { kk = Math.min(iw / Lu, ih / Lv); s0 = (iw - Lu * kk) / 2; t0 = (ih - Lv * kk) / 2; } else kk = iw / Math.max(20, +lk.mm || 1000);
        var VA = pr.a.map(function (p) { return V3(it.tr(p)); }), VB = pr.b.map(function (p) { return V3(it.tr(p)); });
        var tri = THREE.ShapeUtils.triangulateShape(pr.l.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), []);
        var push = function (v, a, b) { var x = rot ? b : a, y = rot ? a : b; pos.push(v.x, v.y, v.z); uv.push((s0 + x * kk) / iw, 1 - (t0 + y * kk) / ih); };
        tri.forEach(function (t3) { [0, 1, 2].forEach(function (k) { push(VA[t3[k]], pr.l[t3[k]][0], pr.l[t3[k]][1]); }); [2, 1, 0].forEach(function (k) { push(VB[t3[k]], pr.l[t3[k]][0], pr.l[t3[k]][1]); }); });
        for (var si = 0, run = 0; si < nP; si++) { var sj = (si + 1) % nP, dl = Math.hypot(pr.l[sj][0] - pr.l[si][0], pr.l[sj][1] - pr.l[si][1]), tt = VA[si].distanceTo(VB[si]);
          push(VA[si], run, 0); push(VA[sj], run + dl, 0); push(VB[sj], run + dl, tt); push(VA[si], run, 0); push(VB[sj], run + dl, tt); push(VB[si], run, tt); run += dl; }
        var gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gP.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gP.computeVertexNormals();
        var mP = m.clone(); mP.side = THREE.DoubleSide;   // whichever way the outline turned, both faces show
        mesh = new THREE.Mesh(gP, mP); mesh.userData = { cab:it.o.cab, kind:it.kind || 'part', front:!!it.o.front, tex:it.o.tex && it.o.tex.name }; group.add(mesh); return;
      }
'''

PATCHES += [
    # an open rounded end has no side there: a fixed shelf held by one side only would hang on its end, so it is joined to the back as well
    ('engine', "    if (P.kind === 'shelf' && (Q.id === 'back' || Q.id === 'front')) return;   // shelves only rest against a back / front",
               "    if (P.kind === 'shelf' && (Q.id === 'back' || Q.id === 'front') && !(Q.id === 'back' && roundPlan({ kind:'box', W:W, D:D, box:{ round:bx.round } }))) return;   // shelves only rest against a back / front — but a rounded end's are held by it (round_patches.py)"),
    ('room', "function draw3d() {", ROOM_HELPER + SHAPE_FACES + "function draw3d() {"),
    ('room', "            ptsOf:ptsOf, ptParts:ptParts, ptBox:ptBox, normPts:normPts, PT_DEF:PT_DEF };", "            ptsOf:ptsOf, ptParts:ptParts, ptBox:ptBox, normPts:normPts, PT_DEF:PT_DEF, _scene3d:function () { return scene3d; } };   // the last 3-D picture's faces, for the tests (round_patches.py)"),
    ('room', "  // floor and walls of the room", DRAW3D_PRISM + "  // floor and walls of the room"),
    ('room', "      box(tr, mn[0], mx[0], mn[1], mx[1], mn[2], mx[2], cls + (sel ? ' sel' : ''), o.i);",
             "      var prR = partPrism(p); if (prR) prism(tr, prR, cls + (sel ? ' sel' : ''), o.i); else box(tr, mn[0], mx[0], mn[1], mx[1], mn[2], mx[2], cls + (sel ? ' sel' : ''), o.i);"),
    ('room', "add(tr, mn[0], mx[0], mn[1], mx[1], mn[2], mx[2], col, { cab:o.i, front:front, wood:wd && !hdf, tex:hdf ? null : { name:pm, g:ga } }, front ? 'front' : hdf ? 'hdf' : 'part');",
             "add(tr, mn[0], mx[0], mn[1], mx[1], mn[2], mx[2], col, { cab:o.i, front:front, wood:wd && !hdf, tex:hdf ? null : { name:pm, g:ga } }, front ? 'front' : hdf ? 'hdf' : 'part');\n"
             "      var prI = partPrism(p); if (prI && out.length) out[out.length - 1].prism = prI;   // a shaped part: drawn as its outline (round_patches.py)"),
    ('room', "  items3d(proj, C.o.infos).forEach(function (q) { box(q.tr, q.e[0], q.e[1], q.e[2], q.e[3], q.e[4], q.e[5], q.color, q.o); });",
             FACES3D_PRISM + "  items3d(proj, C.o.infos).forEach(function (q) { if (q.prism) prism(q.tr, q.prism, q.e, q.color, q.o); else box(q.tr, q.e[0], q.e[1], q.e[2], q.e[3], q.e[4], q.e[5], q.color, q.o); });"),
    ('realistic', "      if (it.kind === 'leg') {", REAL_PRISM + "      if (it.kind === 'leg') {"),
]

# ---- the drawings (drawings.js): a shaped part keeps its box for the order of drawing, and draws its own faces — the sides along a curve
# as one band, so a curve has no seams in any view
DRW_HELPER = r'''/* a shaped part (p.outline — a rounded end, round_patches.py): its two faces in the cabinet's coordinates */
function shapedOf(p) {
  if (!p || !p.place || !p.outline || p.outline.length < 3) return null;
  var q = p.place, at = function (a, b, t) { return [0, 1, 2].map(function (k) { return q.o[k] + a * q.u[k] + b * q.v[k] - t * q.n[k]; }); };
  return { a:p.outline.map(function (pt) { return at(pt[0], pt[1], 0); }), b:p.outline.map(function (pt) { return at(pt[0], pt[1], p.T); }) };
}
/* its faces seen along V (moved as its box was, e.g. in the exploded view): the two faces and the sides, a run of sides that turns
   smoothly (a curve) as one band */
function shapedFaces(b, V) {
  var sh = [0, 1, 2].map(function (k) { return b.e0 ? b.e[k][0] - b.e0[k][0] : 0; }), mv = function (q) { return [q[0] + sh[0], q[1] + sh[1], q[2] + sh[2]]; };
  var A = b.prism.a.map(mv), B = b.prism.b.map(mv), n = A.length, all = A.concat(B);
  var avg = function (P) { return [0, 1, 2].map(function (k) { return P.reduce(function (s0, v) { return s0 + v[k]; }, 0) / P.length; }); }, ctr = avg(all);
  var outward = function (P) { var nx = 0, ny = 0, nz = 0; for (var a = 0; a < P.length; a++) { var c = P[a], e = P[(a + 1) % P.length]; nx += (c[1] - e[1]) * (c[2] + e[2]); ny += (c[2] - e[2]) * (c[0] + e[0]); nz += (c[0] - e[0]) * (c[1] + e[1]); }
    var nn = unit([nx, ny, nz]); return dot(nn, sub(avg(P), ctr)) < 0 ? [-nn[0], -nn[1], -nn[2]] : nn; };
  var out = [], add = function (P, nn) { if (dot(nn, V.d) > -1e-9) return; var pts = P.map(V.pr), ar = 0;
    for (var k = 0; k < pts.length; k++) { var a2 = pts[k], c2 = pts[(k + 1) % pts.length]; ar += a2[0] * c2[1] - c2[0] * a2[1]; }
    if (Math.abs(ar) < 1e-6) return; out.push({ pts:pts, n:nn, area:Math.abs(ar) / 2 }); };
  add(A, outward(A)); add(B, outward(B));
  var sn = [], i; for (i = 0; i < n; i++) sn.push(outward([A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]]));
  var vis = sn.map(function (nn) { return dot(nn, V.d) < -1e-9; }), smooth = function (i1, i2) { return dot(sn[i1], sn[i2]) > 0.906; };   // under 25°: one surface
  var s0 = 0; for (i = 0; i < n; i++) { var pv = (i + n - 1) % n; if (vis[i] && !(vis[pv] && smooth(pv, i))) { s0 = i; break; } }
  var run = null, flush = function () { if (!run) return; var top = [], bot = [], nn = [0, 0, 0];
    for (var k = 0; k <= run.length; k++) { var j = (run.i0 + k) % n; top.push(A[j]); bot.unshift(B[j]); }
    for (k = 0; k < run.length; k++) { var m = sn[(run.i0 + k) % n]; nn = [nn[0] + m[0], nn[1] + m[1], nn[2] + m[2]]; }
    add(top.concat(bot), unit(nn)); run = null; };
  for (var k = 0; k < n; k++) { i = (s0 + k) % n;
    if (!vis[i]) { flush(); continue; }
    if (run && smooth((i + n - 1) % n, i)) run.length++; else { flush(); run = { i0:i, length:1 }; } }
  flush();
  return out;
}
'''

PATCHES += [
    ('drawings', "function cabBoxes(r, o) {", DRW_HELPER + "function cabBoxes(r, o) {"),
    ('drawings', "    out.push({ e:pbox(p), fill:partFill(p), p:p, front:fr,",
                 "    var shp = shapedOf(p); if (shp) { var eS = pbox(p); out.push({ e:eS, e0:eS.map(function (r2) { return r2.slice(); }), prism:shp, fill:partFill(p), p:p, front:fr, door:p.role === 'DURYS', drawer:!!p.drawer, hingeLeft:p.hingeLeft, pi:i, att:p.drawerOf || undefined }); return; }\n"
                 "    out.push({ e:pbox(p), fill:partFill(p), p:p, front:fr,"),
    ('drawings', "    } else\n    FACES.forEach(function (f) {",
                 "    } else if (b.prism) {   // a shaped part (round_patches.py): its own faces, in the order of its box\n"
                 "      shapedFaces(b, V).forEach(function (f) { b.faces.push(f); f.pts.forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); });\n"
                 "    } else\n    FACES.forEach(function (f) {"),
    ('drawings', "    b.hull = b.polys && xs.length ? hull2(xs.map(function (x, k) { return [x, ys[k]]; })) : hull2(all8);",
                 "    b.hull = (b.polys || b.prism) && xs.length ? hull2(xs.map(function (x, k) { return [x, ys[k]]; })) : hull2(all8);"),
]

# ---- the joints' 3-D picture (iso.js): a shaped part as its outline
PATCHES += [
    ('iso', "function drawGeo() {", SHAPE_FACES + "function drawGeo() {"),
    ('iso', "    var q = function (a, b, c) { return P(W3(p, a, b, c)); };\n",
            "    var q = function (a, b, c) { return P(W3(p, a, b, c)); };\n"
            "    if (p.outline && p.outline.length > 2) {   // a shaped part (round_patches.py): its faces that look this way, a curve as one band\n"
            "      var oA = p.outline.map(function (pt) { return W3(p, pt[0], pt[1], 0); }), oB = p.outline.map(function (pt) { return W3(p, pt[0], pt[1], Tp); });\n"
            "      shapeFaces(oA, oB, function (w) { return P(w)[2]; }).forEach(function (fc) { var f = fc.p.map(P), big = fc.p.length === oA.length && Math.abs(Math.abs(fc.n[0] * p.place.n[0] + fc.n[1] * p.place.n[1] + fc.n[2] * p.place.n[2]) - 1) < 1e-6;\n"
            "        faces.push({ f:f, cls:cls + (big ? ' big' : ' edge'), z:f.reduce(function (s0, v) { return s0 + v[2]; }, 0) / f.length }); });\n"
            "      return;\n"
            "    }\n"),
]

# ---- the part drawing (partdrw.js): the finished outline over the blank (dashed), the banding along what is left of the edges and
# along the curve, its radius, where it starts and ends, a row and a note on it
PD_RECT = """  s += '<rect x="' + f2(X(0)) + '" y="' + f2(Y(Wp)) + '" width="' + f2(Lp * s0) + '" height="' + f2(Wp * s0) + '" fill="' + EC.fill + '" stroke="' + EC.line + '" stroke-width="0.5"/>';"""
PD_SHAPE = r'''  var OL = p.outline && p.outline.length > 2 ? p.outline : null, AR = OL && p.arc;   // a shaped part (round_patches.py)
  var arcPts = [];   // the curve, in order along it: its run as the engine found it (a corner that happens to lie at radius r is not on it)
  if (AR && AR.run && OL) for (var kA = AR.run[0], gA = 0; gA <= OL.length; gA++, kA = (kA + 1) % OL.length) { arcPts.push(OL[kA]); if (kA === AR.run[1]) break; }
  if (OL) s += '<rect x="' + f2(X(0)) + '" y="' + f2(Y(Wp)) + '" width="' + f2(Lp * s0) + '" height="' + f2(Wp * s0) + '" fill="none" stroke="#a7aeaa" stroke-width="0.25" stroke-dasharray="2 1"/>' +
    '<polygon points="' + OL.map(function (q) { return f2(X(q[0])) + ',' + f2(Y(q[1])); }).join(' ') + '" fill="' + EC.fill + '" stroke="' + EC.line + '" stroke-width="0.5"/>';
  else
'''
PD_BAND = "    if (p.eb && p.eb[e]) s += line([a[0] + out[0] * 0.9, a[1] + out[1] * 0.9], [b[0] + out[0] * 0.9, b[1] + out[1] * 0.9], 1.0, fac[e] ? EC.fac : EC.band);"
PD_BAND_NEW = r'''    if (p.eb && p.eb[e] && OL) {   // a shaped part: along the pieces of this edge its outline still has
      var onE = function (q) { return e === 'y0' ? Math.abs(q[1]) < 0.005 : e === 'y1' ? Math.abs(q[1] - Wp) < 0.005 : e === 'x0' ? Math.abs(q[0]) < 0.005 : Math.abs(q[0] - Lp) < 0.005; };
      OL.forEach(function (q, k2) { var r2 = OL[(k2 + 1) % OL.length]; if (!onE(q) || !onE(r2)) return; var a2 = [X(q[0]), Y(q[1])], b2 = [X(r2[0]), Y(r2[1])];
        s += line([a2[0] + out[0] * 0.9, a2[1] + out[1] * 0.9], [b2[0] + out[0] * 0.9, b2[1] + out[1] * 0.9], 1.0, fac[e] ? EC.fac : EC.band); }); }
    else
''' + PD_BAND
PD_ARC = r'''  if (arcPts.length > 1) {   // the curve: banded (heavy, just outside it), its radius, where it starts and ends
    if (AR.eb) s += '<polyline points="' + arcPts.map(function (q) { var d = Math.hypot(q[0] - AR.cx, q[1] - AR.cy) || 1, o2 = 0.9 / s0; return f2(X(q[0] + (q[0] - AR.cx) / d * o2)) + ',' + f2(Y(q[1] + (q[1] - AR.cy) / d * o2)); }).join(' ') + '" fill="none" stroke="' + EC.band + '" stroke-width="1"/>';
    var mA = arcPts[Math.floor(arcPts.length / 2)], dA = Math.hypot(mA[0] - AR.cx, mA[1] - AR.cy) || 1, uA = [(mA[0] - AR.cx) / dA, -(mA[1] - AR.cy) / dA], MA = [X(mA[0]), Y(mA[1])], SA = [MA[0] - uA[0] * 16, MA[1] - uA[1] * 16];
    s += line(SA, [MA[0] - uA[0] * 1.2, MA[1] - uA[1] * 1.2], 0.2, EC.dim) + K.arrowA(MA, uA, EC.dim) + txt(SA[0] - uA[0] * 1.5, SA[1] - uA[1] * 1.5 + FS * 0.36, 'R' + n1(AR.r), FS, { fill:EC.dim, bold:true, anchor:uA[0] > 0 ? 'end' : 'start' });
  }
'''
PD_ORD = "  SK.concat(PA).forEach(function (sk) {"
PD_ORD_NEW = ("  if (arcPts.length > 1) [arcPts[0], arcPts[arcPts.length - 1]].forEach(function (q) { addU(xs, q[0], q[1]); addU(ys, q[1], q[0]); });   // where the curve starts and ends\n"
              "  SK.concat(PA.filter(function (pa) { return !pa.round; })).forEach(function (sk) {")
PD_ROW = "  var dt = K.table(RX, y, [{ w:30, label:T.param }"
PD_ROW_NEW = ("  if (AR) dRows.splice(5, 0, [K.lang === 'en' ? 'Shape' : 'Forma', (K.lang === 'en' ? 'rounded R' : 'apvalinimas R') + n1(AR.r) + ' · ' + n1(AR.len) + ' mm' + (AR.eb ? ' · ' + AR.eb : '')]);\n" + PD_ROW)
PD_NOTE = "  var notes = [T.datum];"
PD_NOTE_NEW = (PD_NOTE + "\n  if (AR && !PA.some(function (pa) { return pa.round; })) notes.push(K.lang === 'en' ? 'Curved edge R' + n1(AR.r) + ': too thin to route — cut the curve by hand to the solid line.' : 'Lenktas kraštas R' + n1(AR.r) + ': per plona frezuoti — lanką išpjaukite rankomis pagal ištisinę liniją.');\n  else if (AR) { var skA = (PA.filter(function (pa) { return pa.round; })[0] || {}).depth, lefA = n1(Tp - (skA || Tp));\n"
               "    notes.push(K.lang === 'en' ? 'Curved edge R' + n1(AR.r) + ': the finished outline is the solid line, the blank ' + n1(Lp) + ' × ' + n1(Wp) + ' dashed. Routed on the CNC (APVALINIMAS) leaving ' + lefA + ' mm — break out, sand' + (AR.eb ? ' and band' : '') + ' by hand.'\n"
               "      : 'Lenktas kraštas R' + n1(AR.r) + ': galutinis kontūras — ištisinė linija, ruošinys ' + n1(Lp) + ' × ' + n1(Wp) + ' — brūkšninė. Frezuojama CNC (APVALINIMAS) paliekant ' + lefA + ' mm — išlaužti, nušlifuoti' + (AR.eb ? ' ir laminuoti' : '') + ' rankomis.'); }")

PATCHES += [
    ('partdrw', PD_RECT, PD_SHAPE + PD_RECT),
    ('partdrw', PD_BAND, PD_BAND_NEW),
    ('partdrw', "  // groove sizes inside the part", PD_ARC + "  // groove sizes inside the part"),
    ('partdrw', PD_ORD, PD_ORD_NEW),
    ('partdrw', PD_ROW, PD_ROW_NEW),
    ('partdrw', PD_NOTE, PD_NOTE_NEW),
]

# ---- the plans: the room's (room.js) and the room sheet's (drawings.js) draw a rounded end's footprint with its curve; what places and
# checks the cabinets (planRect) keeps its rectangle
PATCHES += [
    ('room', "function planRect(c, it, G) {",
             "function roundPts(c, it, G) {   // a rounded end's footprint on the plan (round_patches.py), or null\n"
             "  var E2 = window.DBEngine, rp = E2 && E2.roundPlan ? E2.roundPlan(c) : null; if (!rp) return null;\n"
             "  var g = G[it.wall], D0 = cabD(c) + (typeof gapOf === 'function' ? gapOf(it) : 0); return rp.pts.map(function (q) { var a = it.x + q[0], b = D0 - q[1]; return [g.P[0] + g.d[0] * a + g.n[0] * b, g.P[1] + g.d[1] * a + g.n[1] * b]; });\n"
             "}\nfunction planRect(c, it, G) {"),
    ('room', """data-cab="' + o.i + '"><polygon points="' + r.pts.map(function (q)""",
             """data-cab="' + o.i + '"><polygon points="' + (roundPts(o.c, it, G) || r.pts).map(function (q)"""),
    ('drawings', "function cabBoxes(r, o) {",
             "function roundPlanPts(o, g, D0, mp, RM) {   // a rounded end's footprint on the room sheet (round_patches.py), or null\n"
             "  var E2 = typeof window !== 'undefined' && window.DBEngine, rp = E2 && E2.roundPlan ? E2.roundPlan(o.c) : null; if (!rp) return null; var gp = RM && RM.gapOf ? RM.gapOf(o.it) : 0;\n"
             "  return rp.pts.map(function (q) { var b = D0 - q[1] + gp; return mp([g.P[0] + g.d[0] * (o.it.x + q[0]) + g.n[0] * b, g.P[1] + g.d[1] * (o.it.x + q[0]) + g.n[1] * b]); });\n"
             "}\nfunction cabBoxes(r, o) {"),
    ('drawings', """    svg += '<polygon points="' + pts.map(function (p) { return f2(p[0]) + ',' + f2(p[1]); }).join(' ') + '" fill="' + (wallc ? 'none' : '#ffffff') + '\"""",
                 """    svg += '<polygon points="' + (roundPlanPts(o, g, D0, mp, RM) || pts).map(function (p) { return f2(p[0]) + ',' + f2(p[1]); }).join(' ') + '" fill="' + (wallc ? 'none' : '#ffffff') + '\""""),
]

# the part sheet's edge rows: an edge the curve took all of says so (its banding is the curve's, in the Shape row). On an edge means
# within 0.005 mm of it: the first chord of a curve that meets an edge at a tangent is within 0.05 of it, and is not that edge
PD_EROW = "  var edgeRow = function (e) { var v = p.eb && p.eb[e]; return EDGE_CODE[e] + (words[e] ? ' ' + words[e] : '') + ': ' + (v ? (fac[e] ? T.fac : v) : T.raw); };"
PATCHES += [
    ('partdrw', PD_EROW, PD_EROW + "\n"
     "  if (OL) { var edgeRow0 = edgeRow; edgeRow = function (e) { var onE = function (q) { return e === 'y0' ? Math.abs(q[1]) < 0.005 : e === 'y1' ? Math.abs(q[1] - Wp) < 0.005 : e === 'x0' ? Math.abs(q[0]) < 0.005 : Math.abs(q[0] - Lp) < 0.005; };\n"
     "    var left = OL.some(function (q, k2) { var r2 = OL[(k2 + 1) % OL.length]; return onE(q) && onE(r2) && Math.hypot(r2[0] - q[0], r2[1] - q[1]) > 0.5; });\n"
     "    return left ? edgeRow0(e) : EDGE_CODE[e] + ': ' + (K.lang === 'en' ? 'the curve (see Shape)' : 'lankas (žr. Forma)'); }; }"),
]

# ---- the parts list (export.js): a rounded end's curve is banded by hand after routing — its length counts in the part's banding (the
# edges the router takes away entirely are no longer banded: ENGINE_BLOCK)
EXP_FAC = "                   ebFac:p.ebFac ? { eb1:!!p.ebFac.y0, eb2:!!p.ebFac.y1, eb3:!!p.ebFac.x0, eb4:!!p.ebFac.x1 } : null,\n"
EXP_LEN = "  var ebLen = function (p) { return ((p.eb.eb1 ? p.L : 0) + (p.eb.eb2 ? p.L : 0) + (p.eb.eb3 ? p.W : 0) + (p.eb.eb4 ? p.W : 0)) * p.qty; };"
PATCHES += [
    ('export', EXP_FAC, EXP_FAC + "                   arcEb:p.arc && p.arc.eb ? p.arc.eb : undefined, arcLen:p.arc && p.arc.eb ? +p.arc.len || 0 : undefined,   // a rounded end's curve, banded by hand (round_patches.py); no field on other parts, so their list is unchanged\n"),
    ('export', EXP_LEN, EXP_LEN.replace("(p.eb.eb4 ? p.W : 0)) * p.qty", "(p.eb.eb4 ? p.W : 0) + (p.arcLen || 0)) * p.qty")),
]
