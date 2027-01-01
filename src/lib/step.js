/* step.js — the furniture as a STEP file (ISO 10303-21, AP214): every board an exact solid with its own holes, grooves and
   cut-outs, in an assembly project → cabinet → board, in millimetres, Z up. No libraries; runs in the page and in node.

   DBStep.board(b)   b = { L, W, T, outline?, cuts:[{ poly, side:'T'|'B'|'X', depth }], holes:[{ side:'T'|'B'|'X', x, y, d, depth }],
                           bores:[{ edge:'x0'|'x1'|'y0'|'y1', pos, d, depth }] }          (T: from z = T down, B: from z = 0 up, X: right through)
                     → { solid, left, plain }   left: how many holes could not be shown as they are; plain: only the blank could be made
   DBStep.rod(d, h)  → a cylinder standing on z = 0
   DBStep.file(model, meta)   model = { name, groups:[{ name, at, parts:[{ name, note, color, at, solid }] }] },  at = { o, x, z }
                     → the text of the file

   How a board is made. Everything cut with straight or drawn lines (outline, grooves, pockets, openings) is laid over each other
   in plan: the lines are split where they cross, and on both sides of every piece it is known from which height to which there is
   board (a column). Where the columns differ there is a wall; where the top or the bottom height changes there is the border of a
   face. Round holes are then set in as true cylinders. Two holes meet only as a cam and its bolt bore do; that seam is a true
   curve on both. Each solid is checked — every edge used once in each direction — before it is written. */
(function (root) {
'use strict';
var EPS = 1e-4;
function K(v) { return Math.round(v * 1e4); }
function R4(v) { v = Math.round(v * 1e6) / 1e6; return v === 0 ? 0 : v; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function area(P) { var s = 0; for (var i = 0; i < P.length; i++) { var q = P[(i + 1) % P.length]; s += P[i][0] * q[1] - q[0] * P[i][1]; } return s / 2; }
function inside(x, y, P) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
function segDist(x, y, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }
function ngon(x, y, r, n) { var P = []; for (var i = 0; i < n; i++) { var a = 2 * Math.PI * (i + 0.5) / n; P.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return P; }

/* ------------------------------------------------------------------ one solid: points, edges, faces */
function Body() { this.v = []; this.vk = {}; this.e = []; this.ek = {}; this.f = []; }
Body.prototype.vert = function (p) { var k = K(p[0]) + ',' + K(p[1]) + ',' + K(p[2]); if (this.vk[k] == null) { this.vk[k] = this.v.length; this.v.push([R4(p[0]), R4(p[1]), R4(p[2])]); } return this.vk[k]; };
Body.prototype.line = function (a, b) {   // → [edge, forward]
  var k = a < b ? a + '_' + b : b + '_' + a; if (this.ek[k] == null) { this.ek[k] = this.e.length; this.e.push({ t:'L', a:a, b:b }); }
  var i = this.ek[k]; return [i, this.e[i].a === a];
};
/* a full circle about the axis z through c, counter-clockwise, starting in the direction x */
Body.prototype.circle = function (c, z, x, r) { var v = this.vert(add(c, x, r)); this.e.push({ t:'C', a:v, b:v, c:c, z:z, x:x, r:r }); return this.e.length - 1; };
Body.prototype.curve = function (pts) {   // a smooth closed curve through the points (cubic, C2)
  var n = pts.length, d = [0, 1, 2].map(function (k) { return ring(pts.map(function (p) { return p[k]; })); }), D = function (i) { i = (i + n) % n; return [d[0][i], d[1][i], d[2][i]]; }, mix = function (a, b, s, t) { return [0, 1, 2].map(function (k) { return (a[k] * s + b[k] * t) / 3; }); };
  var c = [pts[0], mix(D(0), D(1), 2, 1)]; for (var i = 1; i < n; i++) c.push(D(i)); c.push(mix(D(n - 1), D(0), 1, 2), pts[0]);
  var v = this.vert(pts[0]); this.e.push({ t:'B', a:v, b:v, p:c, n:n }); return this.e.length - 1;
};
function ring(P) {   // (d[i-1] + 4 d[i] + d[i+1]) / 6 = P[i] all the way round: converges by half a digit a step
  var n = P.length, d = P.slice(); for (var k = 0; k < 60; k++) for (var i = 0; i < n; i++) d[i] = (6 * P[i] - d[(i + n - 1) % n] - d[(i + 1) % n]) / 4; return d;
}
Body.prototype.plane = function (o, n, x, loops) { var f = { t:'P', o:o, z:n, x:x, loops:loops }; this.f.push(f); return f; };
Body.prototype.tube = function (o, z, x, r, loops) { var f = { t:'Y', o:o, z:z, x:x, r:r, loops:loops, inw:true }; this.f.push(f); return f; };
Body.prototype.sound = function () {   // closed: every edge once each way
  var n = {}; this.f.forEach(function (f) { f.loops.forEach(function (l) { l.forEach(function (q) { var u = n[q[0]] = n[q[0]] || [0, 0]; u[q[1] ? 0 : 1]++; }); }); });
  for (var i = 0; i < this.e.length; i++) if (!n[i] || n[i][0] !== 1 || n[i][1] !== 1) return false;
  return this.f.length > 3;
};

/* ------------------------------------------------------------------ the plan: lines laid over each other */
function planOf(b) {
  var T = b.T, out = b.outline && b.outline.length > 2 ? b.outline : [[0, 0], [b.L, 0], [b.L, b.W], [0, b.W]], polys = [out].concat(b.cuts.map(function (c) { return c.poly; })), isles = b.cuts.map(function (c) { return c.isle; }).filter(Boolean);
  var bb = polys.map(function (P) { var x = P.map(function (q) { return q[0]; }), y = P.map(function (q) { return q[1]; }); return [Math.min.apply(null, x), Math.max.apply(null, x), Math.min.apply(null, y), Math.max.apply(null, y)]; });
  var col = function (x, y) {   // the board at this point: [from, to] or null
    if (!inside(x, y, out)) return null; var lo = 0, hi = T;
    for (var i = 0; i < b.cuts.length; i++) { var c = b.cuts[i], q = bb[i + 1]; if (x < q[0] || x > q[1] || y < q[2] || y > q[3] || !inside(x, y, c.poly) || (c.isle && inside(x, y, c.isle))) continue;
      if (c.side === 'X') return null; if (c.side === 'T') hi = Math.min(hi, T - c.depth); else lo = Math.max(lo, c.depth); }
    return hi - lo > 0.02 ? [R4(lo), R4(hi)] : null; };
  var segs = []; polys.concat(isles).forEach(function (P) { for (var i = 0; i < P.length; i++) { var q = P[(i + 1) % P.length]; if (Math.hypot(q[0] - P[i][0], q[1] - P[i][1]) > EPS) segs.push({ a:P[i], b:q, t:[0, 1] }); } });
  for (var i = 0; i < segs.length; i++) for (var j = i + 1; j < segs.length; j++) split(segs[i], segs[j]);
  var V = [], vk = {}, E = {}, vid = function (x, y) { var k = K(x) + ',' + K(y); if (vk[k] == null) { vk[k] = V.length; V.push([R4(x), R4(y)]); } return vk[k]; };
  segs.forEach(function (s) { s.t.sort(function (p, q) { return p - q; }); var last = null; s.t.forEach(function (t) { var v = vid(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t); if (last != null && last !== v) E[last < v ? last + '_' + v : v + '_' + last] = last < v ? [last, v] : [v, last]; last = v; }); });
  var edges = [];
  Object.keys(E).forEach(function (k) { var e = E[k], p = V[e[0]], q = V[e[1]], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, h = 0.003;
    var Lc = col(mx - dy / l * h, my + dx / l * h), Rc = col(mx + dy / l * h, my - dx / l * h);
    if (Lc || Rc) if (!Lc || !Rc || Lc[0] !== Rc[0] || Lc[1] !== Rc[1]) edges.push({ a:e[0], b:e[1], L:Lc, R:Rc }); });
  return { V:V, edges:edges, col:col, T:T };
}
function split(s, r) {
  var ax = s.a[0], ay = s.a[1], dx = s.b[0] - ax, dy = s.b[1] - ay, cx = r.a[0], cy = r.a[1], ex = r.b[0] - cx, ey = r.b[1] - cy;
  if (Math.max(ax, s.b[0]) < Math.min(cx, r.b[0]) - EPS || Math.max(cx, r.b[0]) < Math.min(ax, s.b[0]) - EPS || Math.max(ay, s.b[1]) < Math.min(cy, r.b[1]) - EPS || Math.max(cy, r.b[1]) < Math.min(ay, s.b[1]) - EPS) return;
  var on = function (u, x, y) { var ux = u.b[0] - u.a[0], uy = u.b[1] - u.a[1], l2 = ux * ux + uy * uy, t = ((x - u.a[0]) * ux + (y - u.a[1]) * uy) / l2; if (t > 0 && t < 1 && Math.hypot(u.a[0] + t * ux - x, u.a[1] + t * uy - y) < EPS) u.t.push(t); };
  on(s, cx, cy); on(s, r.b[0], r.b[1]); on(r, ax, ay); on(r, s.b[0], s.b[1]);
  var den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9 * Math.hypot(dx, dy) * Math.hypot(ex, ey)) return;
  var t = ((cx - ax) * ey - (cy - ay) * ex) / den, u = ((cx - ax) * dy - (cy - ay) * dx) / den;
  if (t > 0 && t < 1 && u > 0 && u < 1) { s.t.push(t); r.t.push(u); }
}
/* closed borders of a surface: half-edges with the surface on their left, joined into loops */
function borders(pl, pick) {
  var V = pl.V, go = {}, all = [];
  pl.edges.forEach(function (e) { var l = pick(e.L), r = pick(e.R); if (l === r) return;
    if (l != null) put(e.a, e.b, l); if (r != null) put(e.b, e.a, r); });
  function put(a, b, z) { var h = { a:a, b:b, z:z, an:Math.atan2(V[b][1] - V[a][1], V[b][0] - V[a][0]) }; (go[a + '@' + z] = go[a + '@' + z] || []).push(h); all.push(h); }
  var loops = [];
  all.forEach(function (h0) { if (h0.u) return; var l = [], h = h0, guard = 0;
    while (h && !h.u && guard++ < 1e5) { h.u = true; l.push(h.a); var back = h.an + Math.PI, c = (go[h.b + '@' + h.z] || []).filter(function (q) { return !q.u; }), best = null, bw = 9;
      c.forEach(function (q) { var w = (back - q.an) % (2 * Math.PI); if (w <= 1e-9) w += 2 * Math.PI; if (w < bw) { bw = w; best = q; } });   // the tightest turn to the left: loops touching in a point stay apart
      h = best; }
    loops.push({ z:h0.z, v:l, A:area(l.map(function (i) { return V[i]; })) }); });
  return loops;
}
function group(pl, loops) {   // outer borders with the openings in them
  var V = pl.V, P = function (l) { return l.v.map(function (i) { return V[i]; }); }, outs = loops.filter(function (l) { return l.A > 0; }); outs.forEach(function (o) { o.P = P(o); o.holes = []; });
  loops.filter(function (l) { return l.A < 0; }).forEach(function (h) { var Q = P(h), best = null, m = [(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2];
    outs.forEach(function (o) { if (o.z === h.z && o.A > -h.A && inside(m[0], m[1], o.P) && (!best || o.A < best.A)) best = o; }); if (best) best.holes.push(h); });
  return outs;
}

/* ------------------------------------------------------------------ a board */
function board(b0) {
  var b = { L:+b0.L, W:+b0.W, T:+b0.T, outline:b0.outline, cuts:(b0.cuts || []).filter(function (c) { return c.poly && c.poly.length > 2 && (c.side === 'X' || c.depth > 0.02); }).map(function (c) { return c.side !== 'X' && c.depth >= b0.T - 0.02 ? { poly:c.poly, isle:c.isle, side:'X' } : c; }) }, left = 0, res = null;
  if (!(b.L > 0 && b.W > 0 && b.T > 0)) return null;
  var holes = (b0.holes || []).filter(function (h) { return h.d > 0.2 && (h.side === 'X' || h.depth > 0.02); }).map(function (h) { return { side:h.side !== 'X' && h.depth >= b.T - 0.02 ? 'X' : h.side, x:+h.x, y:+h.y, r:h.d / 2, depth:Math.min(+h.depth || 0, b.T), mark:!!h.mark }; });
  /* holes that touch another hole (not its own centre) or a cut-out become many-sided cut-outs in the plan; a mark that touches anything is left out */
  for (var pass = 0; pass < 4; pass++) {
    var pl = planOf(b), keep = [], more = [], moved = false;
    holes.forEach(function (h, i) {
      var c = pl.col(h.x, h.y), bad = !c || pl.edges.some(function (e) { return segDist(h.x, h.y, pl.V[e.a], pl.V[e.b]) < h.r + 0.02; }) ||
        holes.some(function (q, j) { if (i === j) return false; var d = Math.hypot(q.x - h.x, q.y - h.y); return d > EPS * 5 && d < q.r + h.r + 0.02 && !(q.mark && !h.mark) && zMeet(h, q, b.T); });
      if (!bad) { h.c = c; keep.push(h); return; }
      if (h.mark) { moved = true; return; }
      moved = true; more.push({ poly:ngon(h.x, h.y, h.r, 32), side:h.side, depth:h.depth }); });
    holes = keep; b.cuts = b.cuts.concat(more); if (!moved) break; }
  try { res = make(b, pl, holes, b0.bores || []); left = res.left; } catch (e) { res = null; }
  if (res && res.B.every(function (x) { return x.sound(); })) return { solid:res.B, left:left, plain:false };
  var bare = { L:b.L, W:b.W, T:b.T, outline:b.outline, cuts:[] }, n = (b0.holes || []).length + (b0.bores || []).length + (b0.cuts || []).length;
  try { res = make(bare, planOf(bare), [], []); if (res.B.every(function (x) { return x.sound(); })) return { solid:res.B, left:n, plain:true }; } catch (e2) { /* the blank */ }
  bare.outline = null; return { solid:make(bare, planOf(bare), [], []).B, left:n, plain:true };
}
function zRange(h, T) { return h.side === 'X' ? [0, T] : h.side === 'T' ? [T - h.depth, T] : [0, h.depth]; }
function zMeet(a, b, T) { var p = zRange(a, T), q = zRange(b, T); return p[0] < q[1] + 0.02 && q[0] < p[1] + 0.02; }
function make(b, pl, holes, bores) {
  var B = new Body(), V = pl.V, T = b.T, left = 0, Z = [0, 0, 1], X = [1, 0, 0], U = [0, 0, -1];
  var tops = group(pl, borders(pl, function (c) { return c ? c[1] : null; })), bots = group(pl, borders(pl, function (c) { return c ? c[0] : null; }));
  var lev = V.map(function () { return {}; }), mark = function (o) { [o].concat(o.holes).forEach(function (l) { l.v.forEach(function (i) { lev[i][o.z] = 1; }); }); }; tops.forEach(mark); bots.forEach(mark);
  var at = function (i, z) { return B.vert([V[i][0], V[i][1], z]); };
  var loop = function (l, z, rev) { var v = rev ? l.v.slice().reverse() : l.v; return v.map(function (i, k) { return B.line(at(i, z), at(v[(k + 1) % v.length], z)); }); };
  var P0 = function (o) { return [V[o.v[0]][0], V[o.v[0]][1], o.z]; };
  tops.forEach(function (o) { o.f = B.plane(P0(o), Z, X, [loop(o, o.z)].concat(o.holes.map(function (h) { return loop(h, o.z); }))); });
  bots.forEach(function (o) { o.f = B.plane(P0(o), U, X, [loop(o, o.z, true)].concat(o.holes.map(function (h) { return loop(h, o.z, true); }))); });
  var walls = [];
  var side = function (i, a, z) { return Object.keys(lev[i]).map(Number).filter(function (q) { return q > a + 1e-9 && q < z - 1e-9; }).sort(function (p, q) { return p - q; }); };
  var wall = function (p, q, a, z) {   // the board is on the left of p → q: outward on the right
    var d = unit([V[q][0] - V[p][0], V[q][1] - V[p][1], 0]), n = [d[1], -d[0], 0], ring = [[p, a], [q, a]].concat(side(q, a, z).map(function (h) { return [q, h]; }), [[q, z], [p, z]], side(p, a, z).reverse().map(function (h) { return [p, h]; }));
    var f = B.plane([V[p][0], V[p][1], a], n, d, [ring.map(function (r, k) { var s = ring[(k + 1) % ring.length]; return B.line(at(r[0], r[1]), at(s[0], s[1])); })]);
    walls.push({ f:f, n:n, d:d, p:V[p], q:V[q], a:a, z:z }); };
  var minus = function (c, o) { if (!c) return []; if (!o || o[1] <= c[0] || o[0] >= c[1]) return [c]; var r = []; if (o[0] > c[0]) r.push([c[0], o[0]]); if (o[1] < c[1]) r.push([o[1], c[1]]); return r; };
  pl.edges.forEach(function (e) { minus(e.L, e.R).forEach(function (r) { wall(e.a, e.b, r[0], r[1]); }); minus(e.R, e.L).forEach(function (r) { wall(e.b, e.a, r[0], r[1]); }); });
  /* round holes: those on one centre are one turned shape, its radius by height */
  var ax = {}; holes.forEach(function (h) { var k = Math.round(h.x * 2000) + ',' + Math.round(h.y * 2000); (ax[k] = ax[k] || { x:h.x, y:h.y, c:h.c, h:[] }).h.push(h); });
  var shafts = Object.keys(ax).map(function (k) { var s = ax[k], lo = s.c[0], hi = s.c[1], zs = [lo, hi]; s.h.forEach(function (h) { if (h.side === 'T') zs.push(T - h.depth); if (h.side === 'B') zs.push(h.depth); });
    zs = zs.filter(function (z) { return z >= lo && z <= hi; }).sort(function (p, q) { return q - p; }).filter(function (z, i, a) { return !i || a[i - 1] - z > 0.005; });
    s.s = []; for (var i = 0; i < zs.length - 1; i++) { var m = (zs[i] + zs[i + 1]) / 2, r = 0; s.h.forEach(function (h) { var q = zRange(h, T); if (m > q[0] && m < q[1]) r = Math.max(r, h.r); });
      var l = s.s[s.s.length - 1]; if (l && l.r === r) l.b = zs[i + 1]; else s.s.push({ r:r, t:zs[i], b:zs[i + 1], in:[] }); }
    return s; }).filter(function (s) { return s.s.some(function (q) { return q.r > 0; }); });
  /* edge bores: from the wall they start on, until they end or open into a cam's pocket */
  var W = { x0:[1, 0], x1:[-1, 0], y0:[0, 1], y1:[0, -1] }, taken = [], runs = [];
  bores.forEach(function (e) {
    var g = W[e.edge], r = e.d / 2, zc = T / 2; if (!g || !(r > 0.1) || !(e.depth > 0)) return;
    var s0 = e.edge === 'x0' ? [0, e.pos] : e.edge === 'x1' ? [b.L, e.pos] : e.edge === 'y0' ? [e.pos, 0] : [e.pos, b.W], best = null;
    walls.forEach(function (w) { if (w.n[0] * g[0] + w.n[1] * g[1] > -0.9999) return; var s = (w.p[0] - s0[0]) * g[0] + (w.p[1] - s0[1]) * g[1], la = (w.p[0] - s0[0]) * w.d[0] + (w.p[1] - s0[1]) * w.d[1], lb = (w.q[0] - s0[0]) * w.d[0] + (w.q[1] - s0[1]) * w.d[1];
      if (s < -0.01 || s > e.depth - 0.5 || la > -r - 0.01 || lb < r + 0.01 || w.a > zc - r - 0.01 || w.z < zc + r + 0.01) return; if (!best || s < best.s) best = { w:w, s:s }; });
    if (!best) { left++; return; }
    var end = e.depth, cam = null, lat = [-g[1], g[0]], sm = function (s) { return [-r, 0, r].every(function (q) { var c = pl.col(s0[0] + g[0] * s + lat[0] * q, s0[1] + g[1] * s + lat[1] * q); return c && c[0] < zc - r && c[1] > zc + r; }); };
    for (var s = best.s + 0.5; s < end; s += 0.5) if (!sm(s)) { end = s - 1; left++; break; }
    shafts.forEach(function (h) { var inn = (h.x - s0[0]) * g[0] + (h.y - s0[1]) * g[1], off = (h.x - s0[0]) * lat[0] + (h.y - s0[1]) * lat[1];
      h.s.forEach(function (q) { if (!q.r || Math.abs(off) >= q.r + r || q.b >= zc + r || q.t <= zc - r) return;
        var whole = q.b <= zc - r - 0.01 && q.t >= zc + r + 0.01 && Math.abs(off) + r < q.r - 0.05, near = inn - Math.sqrt(Math.max(0, q.r * q.r - Math.pow(Math.max(0, Math.abs(off) - r), 2))), side = whole ? Math.sqrt(q.r * q.r - Math.pow(Math.abs(off) + r, 2)) : 0;
        if (near < best.s || near >= end) return;
        if (whole && end >= inn - side + 0.01 && inn - side > best.s + 0.05) { end = inn; cam = { h:h, q:q, inn:inn, off:off }; }
        else { end = near - 0.1; cam = null; left++; } }); });
    var bx = [s0[0] + g[0] * best.s, s0[1] + g[1] * best.s, s0[0] + g[0] * end, s0[1] + g[1] * end], rr = [Math.min(bx[0], bx[2]) - (g[0] ? 0 : r), Math.max(bx[0], bx[2]) + (g[0] ? 0 : r), Math.min(bx[1], bx[3]) - (g[1] ? 0 : r), Math.max(bx[1], bx[3]) + (g[1] ? 0 : r)];
    if (end - best.s < 0.3 || taken.some(function (q) { return rr[0] < q[1] + 0.02 && rr[1] > q[0] - 0.02 && rr[2] < q[3] + 0.02 && rr[3] > q[2] - 0.02; })) { left++; return; }
    taken.push(rr); runs.push({ w:best.w, r:r, a:[s0[0] + g[0] * best.s, s0[1] + g[1] * best.s, zc], s0:s0, g:g, lat:lat, len:end - best.s, cam:cam, zc:zc }); });
  /* a bore: the opening in the wall, the tube, its flat end or the curve where it meets the cam's pocket */
  runs.forEach(function (q) { var z = [-q.g[0], -q.g[1], 0], x = Z, y = cross(z, x), c0 = B.circle(q.a, z, x, q.r), c1; q.w.f.loops.push([[c0, false]]);
    if (q.cam) { var R = q.cam.q.r, pts = [], N = 24; for (var i = 0; i < N; i++) { var a = 2 * Math.PI * i / N, p = [0, 1, 2].map(function (k) { return q.r * (Math.cos(a) * x[k] + Math.sin(a) * y[k]); }), l = p[0] * q.lat[0] + p[1] * q.lat[1] - q.cam.off, s = q.cam.inn - Math.sqrt(R * R - l * l);
        pts.push([q.s0[0] + q.g[0] * s + p[0], q.s0[1] + q.g[1] * s + p[1], q.zc + p[2]]); }
      c1 = B.curve(pts); q.cam.q.in.push([[c1, true]]); q.cam.h.from = (q.cam.h.from || []).concat([[-q.g[0], -q.g[1]]]); }
    else { var ec = [q.a[0] + q.g[0] * q.len, q.a[1] + q.g[1] * q.len, q.zc]; c1 = B.circle(ec, z, x, q.r); B.plane(ec, z, x, [[[c1, true]]]); }
    var sm = B.line(B.e[c0].a, B.e[c1].a); B.tube(q.a, z, x, q.r, [[[c0, true], sm, [c1, false], [sm[0], !sm[1]]]]); });
  shafts.forEach(function (h) {
    var fr = h.from || [], x = X; if (fr.length) { var bw = -9; for (var i = 0; i < 16; i++) { var a = Math.PI * i / 8, d = [Math.cos(a), Math.sin(a)], w = -Math.max.apply(null, fr.map(function (f) { return f[0] * d[0] + f[1] * d[1]; })); if (w > bw + 1e-9) { bw = w; x = [R4(d[0]), R4(d[1]), 0]; } } x = unit(x); }   // the tube's own seam away from the bores that open into it
    var C = function (z, r) { return B.circle([h.x, h.y, z], Z, x, r); }, S = h.s, up = null, find = function (L, z) { return L.filter(function (o) { return Math.abs(o.z - z) < 1e-6 && inside(h.x, h.y, o.P) && !o.holes.some(function (q) { return inside(h.x, h.y, q.v.map(function (i) { return V[i]; })); }); })[0]; };
    S.forEach(function (q, k) { var nx = S[k + 1]; 
      if (!k && q.r) { up = C(q.t, q.r); find(tops, q.t).f.loops.push([[up, false]]); }
      if (q.r) { var dn = C(q.b, q.r), sm = B.line(B.e[up].a, B.e[dn].a); B.tube([h.x, h.y, q.b], Z, x, q.r, [[[up, true], sm, [dn, false], [sm[0], !sm[1]]]].concat(q.in));
        if (!nx) find(bots, q.b).f.loops.push([[dn, true]]);
        else if (!nx.r) { B.plane([h.x, h.y, q.b], Z, x, [[[dn, true]]]); up = null; }
        else { var ot = C(q.b, nx.r); if (nx.r < q.r) B.plane([h.x, h.y, q.b], Z, x, [[[dn, true]], [[ot, false]]]); else B.plane([h.x, h.y, q.b], U, x, [[[ot, false]], [[dn, true]]]); up = ot; } }
      else if (nx && nx.r) { up = C(q.b, nx.r); B.plane([h.x, h.y, q.b], U, x, [[[up, false]]]); } }); });
  return { B:parts(B), left:left };
}
function parts(B) {   // a board cut right through falls apart into separate solids
  var at = B.e.map(function () { return []; }), seen = [], out = []; B.f.forEach(function (f, i) { f.loops.forEach(function (l) { l.forEach(function (q) { at[q[0]].push(i); }); }); });
  B.f.forEach(function (f, i) { if (seen[i]) return; var st = [i], grp = []; seen[i] = 1; while (st.length) { var k = st.pop(); grp.push(k); B.f[k].loops.forEach(function (l) { l.forEach(function (q) { at[q[0]].forEach(function (m) { if (!seen[m]) { seen[m] = 1; st.push(m); } }); }); }); } out.push(grp); });
  if (out.length < 2) return [B];
  return out.map(function (g) { var N = new Body(), me = {}; N.v = B.v; N.f = g.map(function (i) { var f = B.f[i]; return Object.assign({}, f, { loops:f.loops.map(function (l) { return l.map(function (q) { if (me[q[0]] == null) { me[q[0]] = N.e.length; N.e.push(B.e[q[0]]); } return [me[q[0]], q[1]]; }); }) }); }); return N; });
}
function rod(d, h) {   // standing on z = 0
  var B = new Body(), Z = [0, 0, 1], X = [1, 0, 0], a = B.circle([0, 0, h], Z, X, d / 2), b = B.circle([0, 0, 0], Z, X, d / 2), s = B.line(B.e[a].a, B.e[b].a);
  B.plane([0, 0, h], Z, X, [[[a, true]]]); B.plane([0, 0, 0], [0, 0, -1], X, [[[b, false]]]); var f = B.tube([0, 0, 0], Z, X, d / 2, [[[a, false], [s[0], s[1]], [b, true], [s[0], !s[1]]]]); f.inw = false; return [B];
}
/* what the solid holds, in mm³ — from its faces (divergence theorem); the tests compare it with the sizes and with a CAD program's answer */
function volume(Bs) {
  var V = 0; Bs.forEach(function (B) { B.f.forEach(function (f) { f.loops.forEach(function (l) { var P = []; l.forEach(function (q) { var e = B.e[q[0]], n = 720, p = [], i; if (e.t === 'L') p = [B.v[q[1] ? e.a : e.b]]; else if (e.t === 'C') { var y = cross(e.z, e.x); for (i = 0; i < n; i++) { var a = 2 * Math.PI * i / n; p.push([0, 1, 2].map(function (k) { return e.c[k] + e.r * (Math.cos(a) * e.x[k] + Math.sin(a) * y[k]); })); } if (!q[1]) p.reverse(); } P = P.concat(p); });
    if (f.t !== 'P') return; var N = [0, 0, 0]; for (var i = 0; i < P.length; i++) N = add(N, cross(sub(P[i], f.o), sub(P[(i + 1) % P.length], f.o)), 0.5); var A = N[0] * f.z[0] + N[1] * f.z[1] + N[2] * f.z[2]; V += A * (f.o[2] * f.z[2]); }); }); });
  return V;   // only flat faces across z count: walls and upright tubes have no part in it (edge bores are left out)
}

/* ------------------------------------------------------------------ the file */
function str(s) { var o = '', hex = ''; s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ');
  for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c > 126) { hex += ('000' + c.toString(16).toUpperCase()).slice(-4); continue; } if (hex) { o += '\\X2\\' + hex + '\\X0\\'; hex = ''; } o += c === 39 ? "''" : c === 92 ? '\\\\' : s[i]; }
  return "'" + o + (hex ? '\\X2\\' + hex + '\\X0\\' : '') + "'"; }
function n(v) { v = Math.round(v * 1e6) / 1e6; if (v === 0) return '0.'; var s = String(v); if (/e/.test(s)) s = v.toFixed(9); return s.indexOf('.') < 0 ? s + '.' : s; }
function file(M, meta) {
  meta = meta || {}; var out = [], id = 0, memo = {};
  var w = function (s) { out.push('#' + (++id) + '=' + s + ';'); return '#' + id; }, one = function (s) { return memo[s] || (memo[s] = w(s)); };
  var pt = function (p) { return one("CARTESIAN_POINT('',(" + p.map(n).join(',') + '))'); }, dir = function (d) { return one("DIRECTION('',(" + d.map(function (v) { return n(Math.abs(v) < 1e-12 ? 0 : Math.round(v * 1e12) / 1e12); }).join(',') + '))'); };
  var ax = function (o, z, x) { return one("AXIS2_PLACEMENT_3D(''," + pt(o) + ',' + dir(z) + ',' + dir(x) + ')'); };
  var ac = w("APPLICATION_CONTEXT('core data for automotive mechanical design processes')"); w("APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000," + ac + ')');
  var pc = w("PRODUCT_CONTEXT(''," + ac + ",'mechanical')"), dc = w("PRODUCT_DEFINITION_CONTEXT('part definition'," + ac + ",'design')");
  var mm = w('(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))'), rad = w('(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))'), sr = w('(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())');
  var un = w("UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(0.001)," + mm + ",'distance_accuracy_value','confusion accuracy')");
  var ctx = w('(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((' + un + '))GLOBAL_UNIT_ASSIGNED_CONTEXT((' + [mm, rad, sr].join(',') + "))REPRESENTATION_CONTEXT('',''))");
  var O = ax([0, 0, 0], [0, 0, 1], [1, 0, 0]), styles = [], prods = [], seq = 0;
  var product = function (name, note, rep) { var p = w('PRODUCT(' + str('P' + (++seq)) + ',' + str(name) + ',' + str(note) + ',(' + pc + '))'), f = w("PRODUCT_DEFINITION_FORMATION('',''," + p + ')'), d = w("PRODUCT_DEFINITION('design',''," + f + ',' + dc + ')'), s = w("PRODUCT_DEFINITION_SHAPE('',''," + d + ')'); w('SHAPE_DEFINITION_REPRESENTATION(' + s + ',' + rep + ')'); prods.push(p); return { d:d, rep:rep }; };
  var style = function (c) { c = /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#d9d6d0'; var v = [1, 3, 5].map(function (i) { return n(Math.round(parseInt(c.substr(i, 2), 16) / 255 * 1e4) / 1e4); }); var k = one("COLOUR_RGB(''," + v.join(',') + ')');
    return one('PRESENTATION_STYLE_ASSIGNMENT((' + one('SURFACE_STYLE_USAGE(.BOTH.,' + one("SURFACE_SIDE_STYLE('',(" + one('SURFACE_STYLE_FILL_AREA(' + one("FILL_AREA_STYLE('',(" + one("FILL_AREA_STYLE_COLOUR(''," + k + ')') + '))') + ')') + '))') + ')') + '))'); };
  var solid = function (B, name) {
    var vx = {}, V = function (i) { return vx[i] || (vx[i] = w("VERTEX_POINT(''," + pt(B.v[i]) + ')')); };
    var E = B.e.map(function (e) { var g; if (e.t === 'L') { var a = B.v[e.a], d = sub(B.v[e.b], a), l = Math.hypot(d[0], d[1], d[2]); g = w("LINE(''," + pt(a) + ',' + one("VECTOR(''," + dir(unit(d)) + ',' + n(l) + ')') + ')'); }
      else if (e.t === 'C') g = w("CIRCLE(''," + ax(e.c, e.z, e.x) + ',' + n(e.r) + ')');
      else { var ks = [], i; for (i = 0; i <= e.n; i++) ks.push(n(i)); g = w("B_SPLINE_CURVE_WITH_KNOTS('',3,(" + e.p.map(pt).join(',') + '),.UNSPECIFIED.,.T.,.F.,(4,' + new Array(e.n).join('1,') + '4),(' + ks.join(',') + '),.UNSPECIFIED.)'); }
      return w("EDGE_CURVE(''," + V(e.a) + ',' + V(e.b) + ',' + g + ',.T.)'); });
    var F = B.f.map(function (f) { var s = f.t === 'P' ? w("PLANE(''," + ax(f.o, f.z, f.x) + ')') : w("CYLINDRICAL_SURFACE(''," + ax(f.o, f.z, f.x) + ',' + n(f.r) + ')');
      var bs = f.loops.map(function (l, i) { var L = w("EDGE_LOOP('',(" + l.map(function (q) { return one("ORIENTED_EDGE('',*,*," + E[q[0]] + ',' + (q[1] ? '.T.' : '.F.') + ')'); }).join(',') + '))'); return w((i ? 'FACE_BOUND' : 'FACE_OUTER_BOUND') + "(''," + L + ',.T.)'); });
      return w("ADVANCED_FACE('',(" + bs.join(',') + '),' + s + ',' + (f.inw ? '.F.' : '.T.') + ')'); });
    return w('MANIFOLD_SOLID_BREP(' + str(name) + ',' + w("CLOSED_SHELL('',(" + F.join(',') + '))') + ')'); };
  var hang = function (par, kid, name, at) {
    var u = w("NEXT_ASSEMBLY_USAGE_OCCURRENCE(" + str('U' + (++seq)) + ',' + str(name) + ",''," + par.d + ',' + kid.d + ',$)'), s = w("PRODUCT_DEFINITION_SHAPE('',''," + u + ')'), t = w("ITEM_DEFINED_TRANSFORMATION('',''," + O + ',' + ax(at.o, at.z, at.x) + ')');
    var r = w("(REPRESENTATION_RELATIONSHIP('',''," + kid.rep + ',' + par.rep + ')REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION(' + t + ')SHAPE_REPRESENTATION_RELATIONSHIP())'); w('CONTEXT_DEPENDENT_SHAPE_REPRESENTATION(' + r + ',' + s + ')'); };
  var asm = function (name, note, ats) { var it = [O]; ats.forEach(function (a) { var k = ax(a.o, a.z, a.x); if (it.indexOf(k) < 0) it.push(k); }); return product(name, note, w("SHAPE_REPRESENTATION(''," + '(' + it.join(',') + '),' + ctx + ')')); };
  var root0 = asm(M.name, M.note, M.groups.map(function (g) { return g.at; }));
  M.groups.forEach(function (g) { var G = asm(g.name, g.note, g.parts.map(function (p) { return p.at; })); hang(root0, G, g.name, g.at);
    g.parts.forEach(function (p) { var S = p.solid.map(function (B) { var s = solid(B, p.name); styles.push(w("STYLED_ITEM('',(" + style(p.color) + '),' + s + ')')); return s; });
      hang(G, product(p.name, p.note, w("ADVANCED_BREP_SHAPE_REPRESENTATION(''," + '(' + [O].concat(S).join(',') + '),' + ctx + ')')), p.name, p.at); }); });
  w("PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(" + prods.join(',') + '))');
  if (styles.length) w("MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION('',(" + styles.join(',') + '),' + ctx + ')');
  return "ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('furniture assembly, mm'),'2;1');\nFILE_NAME(" + str(meta.file || 'model.step') + ',' + str(meta.date || new Date().toISOString().slice(0, 19)) + ",(''),('')," + str(meta.by || '') + ',' + str(meta.by || '') + ",'');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n" + out.join('\n') + '\nENDSEC;\nEND-ISO-10303-21;\n';
}

/* ------------------------------------------------------------------ the project: cabinets where they stand in the room
   o = { proj, infos:[{ r }], E:DBEngine, RM:DBRoom, color(material), name, worktops:{ pieces, spots }, words:{ worktops, leg, rail, plinth, side } }
   → { model, left, plain:[names], loose }   Closed doors and drawers, as on the drawings. Fittings (hinges, runners, handles) are not in it. */
function thick(P, r, off) {   // what a cutter of radius r takes along a line: [{ poly, isle }]
  var cl = P.length > 3 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 0.01;
  if (cl && off) { var Q = P.slice(0, -1), o = off(Q, -r), i = off(Q, r); if (o) return [{ poly:o, isle:i || undefined }]; }
  var out = [], N = [], sharp = false, k, a, b; P = P.filter(function (q, i) { return !i || Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) > 0.01; }); if (P.length < 2) return [{ poly:ngon(P[0][0], P[0][1], r, 32) }];
  for (k = 0; k < P.length - 1; k++) { var l = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); N.push([-(P[k + 1][1] - P[k][1]) / l, (P[k + 1][0] - P[k][0]) / l]); if (k && N[k][0] * N[k - 1][0] + N[k][1] * N[k - 1][1] < 0.5) sharp = true; }
  if (!sharp) { var Lf = [], Rt = [], cap = function (c, n0, s) { var r0 = []; for (var i = 1; i < 12; i++) { var t = Math.PI * i / 12, x = n0[0] * Math.cos(t) * s + n0[1] * Math.sin(t) * s, y = n0[1] * Math.cos(t) * s - n0[0] * Math.sin(t) * s; r0.push([c[0] + x * r, c[1] + y * r]); } return r0; };
    for (k = 0; k < P.length; k++) { a = N[Math.max(0, k - 1)]; b = N[Math.min(N.length - 1, k)]; var m = [a[0] + b[0], a[1] + b[1]], q = 2 / (m[0] * m[0] + m[1] * m[1]) * r; Lf.push([P[k][0] + m[0] * q, P[k][1] + m[1] * q]); Rt.push([P[k][0] - m[0] * q, P[k][1] - m[1] * q]); }
    return [{ poly:Lf.concat(cap(P[P.length - 1], N[N.length - 1], 1), Rt.reverse(), cap(P[0], N[0], -1)) }]; }
  for (k = 0; k < P.length - 1; k++) { var n0 = N[k]; out.push({ poly:[[P[k][0] + n0[0] * r, P[k][1] + n0[1] * r], [P[k][0] - n0[0] * r, P[k][1] - n0[1] * r], [P[k + 1][0] - n0[0] * r, P[k + 1][1] - n0[1] * r], [P[k + 1][0] + n0[0] * r, P[k + 1][1] + n0[1] * r]] }); }
  P.forEach(function (q) { out.push({ poly:ngon(q[0], q[1], r, 32) }); }); return out;
}
function panelSpec(p, E) {   // the engine's part → board(): its own frame, face A up when it is right-handed
  var q = p.place, c = cross(q.u, q.v), up = c[0] * q.n[0] + c[1] * q.n[1] + c[2] * q.n[2] > 0, R = E.R, T = p.T, S = function (f) { return (f === 'B') === up ? 'B' : 'T'; }, skin = R.rout.skin, cuts = [], outline = p.outline && p.outline.length > 2 ? p.outline : null, sk = {};
  var deep = function (d) { return d >= T - skin - 0.01; }, cut = function (c0, f, d) { cuts.push(deep(d) ? { poly:c0.poly, isle:c0.isle, side:'X' } : { poly:c0.poly, isle:c0.isle, side:S(f), depth:d }); };
  (p.sketch || []).forEach(function (s) { sk[s.n] = s; });
  var done = {}; (p.paths || []).forEach(function (g) { var m = /^ESKIZAS_(\d+)/.exec(g.name || ''), s = m && sk[m[1]], rr = ((g.cam && +g.cam.dia) || R.rout.dia) / 2;
    if (g.round || (!m && outline)) return;   // the way round a shaped part: its outline says it
    if (s && s.closed && s.pts.length > 2) { var thr = deep(g.depth);
      if (s.op === 'out' && thr) { if (!outline && s.pts.every(function (v) { return v[0] > -0.01 && v[1] > -0.01 && v[0] < p.L + 0.01 && v[1] < p.W + 0.01; })) outline = s.pts; if (outline) return; }
      if (s.op === 'pocket' || (s.op === 'in' && thr)) { if (!done[s.n]) cut({ poly:s.pts }, g.face, g.depth); done[s.n] = 1; return; } }
    thick(g.pts, rr, E.offsetPoly).forEach(function (c0) { cut(c0, g.face, g.depth); }); });
  (p.grooves || []).forEach(function (g) { cut({ poly:[[g.x0, g.y0], [g.x1, g.y0], [g.x1, g.y1], [g.x0, g.y1]] }, g.face, Math.min(g.depth, T - skin)); });
  var n = q.n.map(Number), at = up ? { o:add(q.o, n, -T), z:n, x:q.u } : { o:q.o, z:[-n[0], -n[1], -n[2]], x:q.u };
  return { at:at, spec:{ L:p.L, W:p.W, T:T, outline:outline, cuts:cuts,
    holes:p.noCnc ? [] : (p.holes || []).map(function (h) { return h.mark ? { side:S(h.face), x:h.x, y:h.y, d:R.post.markD, depth:R.post.markDepth, mark:true } : { side:h.through ? 'X' : S(h.face), x:h.x, y:h.y, d:h.d, depth:h.depth }; }),
    bores:p.noCnc ? [] : (p.edges || []).map(function (e) { return { edge:e.edge, pos:e.pos, d:e.d, depth:Math.min(e.depth, R.post.edgeMaxZ) }; }) } };
}
function model(o) {
  var E = o.E, RM = o.RM, proj = o.proj, L = proj.layout, wd = o.words || {}, G = L && RM && RM.geo ? RM.geo(L) : [], at = {}, groups = [], left = 0, plain = [], loose = 0, far = 0;
  if (L && RM) RM.placed(proj).forEach(function (q) { at[q.i] = q.it; });
  var box = function (name, note, mat, x0, x1, y0, y1, z0, z1) { if (!(x1 - x0 > 0.01 && y1 - y0 > 0.01 && z1 - z0 > 0.01)) return null; return { name:name, note:note, color:o.color(mat || ''), at:{ o:[x0, y0, z0], z:[0, 0, 1], x:[1, 0, 0] }, solid:board({ L:x1 - x0, W:y1 - y0, T:z1 - z0 }).solid }; };
  var note = function (mat, a, b, c) { return [mat, [a, b, c].map(function (v) { return Math.round(v * 10) / 10; }).join(' x ')].filter(Boolean).join(', '); };
  var wall = function (w, x, back, z) { var g = G[w]; return { o:[g.P[0] + g.d[0] * x + g.n[0] * back, -(g.P[1] + g.d[1] * x + g.n[1] * back), z], z:[0, 0, 1], x:[g.d[0], -g.d[1], 0] }; };   // cabinet axes (x along the wall, y to the back, z up) at the front-left corner
  proj.cabinets.forEach(function (c, i) {
    var r = o.infos[i] && o.infos[i].r; if (!r) return; var it = at[i], D = +c.D || 0, parts = [], nr = (i + 1) + '-';
    (r.panels || []).forEach(function (p) { if (!p.place || !(p.L > 0 && p.W > 0 && p.T > 0)) { loose++; return; } var s = panelSpec(p, E), b = board(s.spec); if (!b) return; left += b.left; if (b.plain) plain.push(p.short || p.name);
      parts.push({ name:p.short || p.name, note:note(p.mat, p.L, p.W, p.T), color:o.color(p.mat || ''), at:s.at, solid:b.solid }); });
    var v = r.visual || {}, pl = v.plinth; if (pl) parts.push(box(nr + (wd.plinth || 'COKOLIS'), note(pl.mat, pl.x1 - pl.x0, pl.z1 - pl.z0, pl.t), pl.mat, pl.x0, pl.x1, pl.y0, pl.y0 + pl.t, pl.z0, pl.z1));
    ((E.sidePanels && E.sidePanels(c)) || []).forEach(function (q) { parts.push(box(nr + (wd.side || 'SONINE') + '-' + q.side, note(q.mat, q.y1 - q.y0, q.z1 - q.z0, q.x1 - q.x0), q.mat, q.x0, q.x1, q.y0, q.y1, q.z0, q.z1)); });
    if (c.hang !== true) (r.legs || []).forEach(function (g, k) { if (g.h > 0.5) parts.push({ name:nr + (wd.leg || 'KOJA') + '-' + (k + 1), note:'', color:'#2b3230', at:{ o:[g.x, g.y, -g.h], z:[0, 0, 1], x:[1, 0, 0] }, solid:rod(g.d || 40, g.h) }); });
    (v.rails || []).forEach(function (q, k) { if (q.x1 - q.x0 > 1) parts.push({ name:nr + (wd.rail || 'SKERSINIS') + '-' + (k + 1), note:'', color:'#b4bcc1', at:{ o:[q.x0, q.y != null ? q.y : D / 2, q.z], z:[1, 0, 0], x:[0, 0, 1] }, solid:rod(25, q.x1 - q.x0) }); });
    (c.extras || []).forEach(function (x) { if (!x.kind) loose += Math.max(1, Math.round(+x.qty || 1)); });
    parts = parts.filter(Boolean); if (!parts.length) return;
    var w = +(c.dishwasher ? c.dishWidth : c.W) || 600, a = it ? wall(it.wall, it.x, D, RM.z0Of(c, it, L)) : { o:[far, -3000, 0], z:[0, 0, 1], x:[1, 0, 0] }; if (!it) far += w + 200;   // without a place in the room: in a row of their own
    groups.push({ name:(i + 1) + ' ' + (c.name || (wd.cabinet || 'SPINTELE')), note:[w, +c.H || 0, D].join(' x '), at:a, parts:parts });
    if (!it && r.worktop) { var t = r.worktop; parts.push(box(nr + 'STALVIRSIS', note(t.mat, t.x1 - t.x0, t.y1 - t.y0, t.z1 - t.z0), t.mat, t.x0, t.x1, t.y0, t.y1, t.z0, t.z1)); } });
  /* worktops: the pieces as they are cut — joined along the wall, shortened in the corner */
  var wt = o.worktops || { pieces:[], spots:[] }, tops = []; wt.pieces.forEach(function (q, k) { var s = (wt.spots || [])[k]; if (!s || !(q.L > 0)) return; var b = box(q.cab + '-' + q.name, note(q.mat, q.L, q.W, q.T), q.mat || 'stalvirsis', 0, q.L, 0, q.W, 0, q.T); b.at = wall(s.wall, s.a0, s.front, s.top); tops.push(b); });
  if (tops.length) groups.push({ name:wd.worktops || 'Stalvirsiai', note:'', at:{ o:[0, 0, 0], z:[0, 0, 1], x:[1, 0, 0] }, parts:tops });
  return { model:{ name:o.name || 'PROJEKTAS', note:'', groups:groups }, left:left, plain:plain, loose:loose };
}
var api = { board:board, rod:rod, model:model, panelSpec:panelSpec, file:file, volume:volume, ngon:ngon };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DBStep = api;
})(typeof window !== 'undefined' ? window : this);
