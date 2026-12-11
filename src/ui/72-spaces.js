/* =====================================================================
   72-spaces.js — Erdvės: the inside of a 3-D construction (c.kind 'box') drawn as spaces (docs/SPACES.md).

     c.box.space   the tree. A split: { id, dir:'v' (side by side) | 'h' (levels, from the bottom), sizes:['*','450','40%',
                   'W/3','2*'], kids:[…], dids:[a divider's own id], divs:['fix' | 'adj'] (levels), T }; a space that is not
                   split: { id, fill:{ front:'' | 'doors' | 'drawers', nf, hw, inset, in:'' | 'shelves' | 'rail', n, adj, down } }
     c.box.vars    the construction's own variables [[name, formula]] — W, H, D, t are always there
   The engine (space_patches.py) turns the tree into partitions, shelves, fronts and rails on every build, so the 3-D view,
   the joints, the edges, the drawings and the CNC programs all come from it; r.box.space.nodes is where each space and
   each divider landed, in mm.

     topic 'bx-space'  what is selected (a space, a divider or a group of parts), the variables
     the drawing       the construction from the front, every space and every divider a button. The line tool: drag
                       across a space → a shelf, up and down → a partition, a line past the space → across the spaces it
                       crosses; near the middle → equal parts (they stay equal when the size changes); the hanging rail
                       tool puts a rail at the height of the line.
   Own state: NV.sp = { sel: 'n:<id>' | 'd:<split id>:<i>', tool: 'sel' | 'line', kind: 'fix' | 'adj' | 'rail',
   view: null (by the topic) | 'draw' | '3d', drag }.
   ===================================================================== */
NV.sp = { sel: null, tool: 'sel', kind: 'fix', view: null, drag: null };

/* ----------------------------------------------------------------- the tree */
function nspOn(c) { return !!(c && c.kind === 'box' && c.box && c.box.space && typeof c.box.space === 'object'); }
function nspNew() { return 'q' + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7); }
function nspIsSplit(n) { return !!(n && Array.isArray(n.kids) && n.kids.length > 1 && (n.dir === 'v' || n.dir === 'h')); }
function nspFind(n, id, par, i) {
  if (!n || typeof n !== 'object') return null;
  if (n.id === id) return { n: n, par: par || null, i: i == null ? -1 : i };
  var k = Array.isArray(n.kids) ? n.kids : [];
  for (var j = 0; j < k.length; j++) { var f = nspFind(k[j], id, n, j); if (f) return f; }
  return null;
}
function nspNorm(n) {   // sizes / dids / divs as long as the parts ask
  if (!nspIsSplit(n)) return n;
  var k = n.kids.length;
  n.sizes = (n.sizes || []).slice(0, k); while (n.sizes.length < k) n.sizes.push('*');
  n.dids = (n.dids || []).slice(0, k - 1); while (n.dids.length < k - 1) n.dids.push(nspNew());
  if (n.dir === 'h') { n.divs = (n.divs || []).slice(0, k - 1); while (n.divs.length < k - 1) n.divs.push(n.div === 'adj' ? 'adj' : 'fix'); }
  return n;
}
function nspFresh(n) {   // a copy with ids of its own
  var m = JSON.parse(JSON.stringify(n));
  (function f(q) { if (!q || typeof q !== 'object') return; q.id = nspNew(); if (Array.isArray(q.dids)) q.dids = q.dids.map(function () { return nspNew(); }); (q.kids || []).forEach(f); })(m);
  return m;
}
function nspPut(c, id, m) { var f = nspFind(c.box.space, id); if (!f) return; if (!f.par) c.box.space = m; else f.par.kids[f.i] = m; }
function nspT(c, inf) { var r = inf && inf.r; return (r && r.dims && +r.dims.t) || num(c.thick) || 18; }
function nspSp(inf) { return (inf && inf.r && inf.r.box && inf.r.box.space) || null; }
function nspRec(inf, id) { var s = nspSp(inf); return s ? s.nodes.filter(function (x) { return x.id === id; })[0] || null : null; }
function nspInf() { return S._info && S._info[S.sel]; }
function nspIsNum(s) { return /^\s*\d+([.,]\d+)?\s*$/.test(String(s == null ? '' : s)); }
function nspIsStar(s) { s = String(s == null ? '*' : s).trim(); return s === '' || /^(\d*[.,]?\d*)\*$/.test(s); }
function nspStarW(s) { s = String(s == null ? '*' : s).trim(); if (s === '') return 1; var m = /^(\d*[.,]?\d*)\*$/.exec(s); return m ? (m[1] ? +m[1].replace(',', '.') : 1) : 0; }
function nspR1(v) { return Math.round(v * 10) / 10; }
function nspLen(rec, dir) { return rec ? (dir === 'v' ? rec.x1 - rec.x0 : rec.z1 - rec.z0) : 0; }
/* a size as written: '*', '2*', mm, n %, or a formula of W, H, D, t and the variables → null when it does not read */
function nspCheck(c, s) {
  s = String(s == null ? '' : s).trim().replace(/\s+/g, '');
  if (s === '' || s === '*') return '*';
  if (/^\d*[.,]?\d*\*$/.test(s)) return s.replace(',', '.');
  var pc = /%$/.test(s), ex = pc ? s.slice(0, -1) : s;
  if (!E.spaceExpr || !E.spaceVars) return s;
  var v = E.spaceExpr(ex, E.spaceVars(c, num(c.thick) || 18).V);
  return v == null || !(v > 0) ? null : s;
}
function nspFillTxt(f) {
  f = f || {}; var a = [];
  if (f.front === 'doors') a.push(+f.nf === 2 ? L('dvejos durys', 'two doors') : L('durys', 'door'));
  if (f.front === 'drawers') a.push(L('stalčiai ×', 'drawers ×') + (+f.nf || 3));
  if (f.front !== 'drawers' && f.in === 'shelves') a.push((+f.n || 1) + ' ' + L('lent.', 'shelf') + (f.adj === false ? '' : L(' (reg.)', ' (adj.)')));
  if (f.front !== 'drawers' && f.in === 'rail') a.push(L('pakaba', 'rail'));
  return a.join(' · ') || L('tuščia', 'empty');
}

/* ----------------------------------------------------------------- changes */
/* a space's fill shared out between the parts it is split into (lens: their sizes in mm) */
function nspShare(f, dir, lens) {
  f = f || {}; var tot = lens.reduce(function (a, b) { return a + b; }, 0) || 1;
  return lens.map(function (L0, j) {
    var g = JSON.parse(JSON.stringify(f));
    if (g.front === 'doors') delete g.nf;   // by the new width
    if (dir === 'h') {
      if (g.in === 'rail' && j > 0) { delete g.in; delete g.down; }   // the rail stays in the lowest part, under its new top
      if (g.in === 'shelves') { var n2 = Math.round((+f.n || 1) * L0 / tot); if (n2 < 1) { delete g.in; delete g.n; delete g.adj; } else g.n = n2; }
      if (g.front === 'drawers') g.nf = Math.max(1, Math.round((+f.nf || 3) * L0 / tot));
    }
    return g;
  });
}
/* can part i of split P give its place to several parts without moving the others? */
function nspFlat(P, i, dir) {
  if (!P || P.dir !== dir || !nspIsSplit(P)) return false;
  var s = (P.sizes || [])[i];
  if (nspIsNum(s)) return true;
  return String(s == null ? '*' : s).trim().replace(/^1\*$/, '*').replace(/^$/, '*') === '*' && (P.sizes || []).filter(nspIsStar).length === 1;
}
/* put parts (sizes sz, divider dv) in the place of node f.n: into its own split when that runs the same way and can take them
   without moving the others, else as a new split there */
function nspPlace(c, inf, f, dir, sz, parts, dv) {
  var k = parts.length, T = nspT(c, inf), j, nd = [], dvs = [], P = f.par;
  for (j = 0; j < k - 1; j++) { nd.push(nspNew()); dvs.push(dv === 'adj' ? 'adj' : 'fix'); }
  if (nspFlat(P, f.i, dir)) {
    nspNorm(P);
    var old = String(P.sizes[f.i]).trim(), nz = sz.slice();
    if (nspIsNum(old)) {   // it had a size in mm: the parts share exactly that
      var tot = +old.replace(',', '.') - (+P.T > 0 ? +P.T : T) * (k - 1), fixed = 0, nf = 0;
      nz.forEach(function (x) { if (nspIsStar(x)) nf += nspStarW(x); else fixed += +x; });
      var each = nf ? (tot - fixed) / nf : 0; nz = nz.map(function (x) { return nspIsStar(x) ? String(nspR1(each * nspStarW(x))) : x; });
    }
    [].splice.apply(P.kids, [f.i, 1].concat(parts)); [].splice.apply(P.sizes, [f.i, 1].concat(nz));
    [].splice.apply(P.dids, [f.i, 0].concat(nd)); if (P.dir === 'h') [].splice.apply(P.divs, [f.i, 0].concat(dvs));
    return { split: P.id, at: f.i, first: parts[0].id };
  }
  var m = { id: nspNew(), dir: dir, sizes: sz.slice(), kids: parts, dids: nd };
  if (dir === 'h') m.divs = dvs;
  if (f.par) f.par.kids[f.i] = m; else c.box.space = m;
  return { split: m.id, at: 0, first: parts[0].id };
}
/* split a space that is not split into parts of sizes sz (['*','*','*']); lens: their sizes in mm */
function nspDivide(c, inf, id, dir, sz, dv, lens) {
  var f = nspFind(c.box.space, id); if (!f || nspIsSplit(f.n)) return null;
  var fills = nspShare(f.n.fill, dir, lens || sz.map(function () { return 1; })), parts = fills.map(function (fl, j) { return { id: j ? nspNew() : f.n.id, fill: fl }; });
  return nspPlace(c, inf, f, dir, sz, parts, dv);
}
/* a node cut by a line (dir 'h': at the height pos, 'v': at x = pos, the new board T thick) → [below / left, above / right]:
   what is below stays below, what is above goes above; a partition the line crosses becomes two, one each side of the new
   shelf (the lower keeps its id, and so its joint settings). null: the line lies on a board that is there already. */
function nspCut(c, inf, n, dir, pos, T) {
  var rec = nspRec(inf, n.id); if (!rec) return null;
  var a0 = dir === 'h' ? rec.z0 : rec.x0, a1 = dir === 'h' ? rec.z1 : rec.x1;
  if (!nspIsSplit(n)) { var fs = nspShare(n.fill, dir, [pos - T / 2 - a0, a1 - pos - T / 2]); return [{ id: n.id, fill: fs[0] }, { id: nspNew(), fill: fs[1] }]; }
  nspNorm(n);
  var cp = function (m, id, dids) { var o = { id: id, dir: n.dir, sizes: n.sizes.slice(), kids: m, dids: dids }; if (n.T) o.T = n.T; if (n.divs) o.divs = n.divs.slice(); return o; };
  if (n.dir !== dir) {   // across its parts: each part is cut
    var A = [], B = [];
    for (var i = 0; i < n.kids.length; i++) { var p = nspCut(c, inf, n.kids[i], dir, pos, T); if (!p) return null; A.push(p[0]); B.push(p[1]); }
    return [cp(A, n.id, n.dids.slice()), cp(B, nspNew(), n.dids.map(function () { return nspNew(); }))];
  }
  var j = -1, j0 = 0, j1 = 0;   // along its parts: only the part the line runs through is cut
  n.kids.forEach(function (q, k) { var kr = nspRec(inf, q.id); if (!kr || j >= 0) return; var s0 = dir === 'h' ? kr.z0 : kr.x0, s1 = dir === 'h' ? kr.z1 : kr.x1; if (pos > s0 && pos < s1) { j = k; j0 = s0; j1 = s1; } });
  if (j < 0) return null;
  var qq = nspCut(c, inf, n.kids[j], dir, pos, T); if (!qq) return null;
  var spec = function (list, len) { return list.some(nspIsStar) ? String(nspR1(len)) : '*'; };   // the cut piece takes the rest, unless another part already does
  var aS = n.sizes.slice(0, j), bS = n.sizes.slice(j + 1); aS.push(spec(aS, pos - T / 2 - j0)); bS.unshift(spec(bS, j1 - pos - T / 2));
  var mk = function (id, K, Sz, D, V) { if (K.length === 1) return K[0]; var o = { id: id, dir: dir, sizes: Sz, kids: K, dids: D }; if (n.T) o.T = n.T; if (V) o.divs = V; return o; };
  return [mk(n.id, n.kids.slice(0, j).concat([qq[0]]), aS, n.dids.slice(0, j), n.divs && n.divs.slice(0, j)),
          mk(nspNew(), [qq[1]].concat(n.kids.slice(j + 1)), bS, n.dids.slice(j), n.divs && n.divs.slice(j))];
}
/* take divider i of split id away: parts i and i + 1 become one */
function nspUnsplit(c, inf, id, i) {
  var f = nspFind(c.box.space, id); if (!f || !nspIsSplit(f.n) || i < 0 || i >= f.n.kids.length - 1) return null;
  var n = nspNorm(f.n), A = n.kids[i], B = n.kids[i + 1], sa = String(n.sizes[i] == null ? '*' : n.sizes[i]).trim(), sb = String(n.sizes[i + 1] == null ? '*' : n.sizes[i + 1]).trim();
  var T = +n.T > 0 ? +n.T : nspT(c, inf), s;
  if (nspIsStar(sa) && nspIsStar(sb)) s = String(nspStarW(sa) + nspStarW(sb)) + '*';   // two shares → one of both
  else if (nspIsStar(sa) || nspIsStar(sb)) s = '*';
  else if (nspIsNum(sa) && nspIsNum(sb)) s = String(nspR1(+sa.replace(',', '.') + +sb.replace(',', '.') + T));
  else { var ra = nspRec(inf, A.id), rb = nspRec(inf, B.id); s = ra && rb ? String(nspR1(nspLen(ra, n.dir) + nspLen(rb, n.dir) + T)) : '*'; }
  if (s === '1*') s = '*';
  var keep = nspIsSplit(A) ? A : nspIsSplit(B) ? B : (A.fill && (A.fill.front || A.fill.in)) || !(B.fill && (B.fill.front || B.fill.in)) ? A : B, lost = nspIsSplit(A) && nspIsSplit(B);
  n.kids.splice(i, 2, keep); n.sizes.splice(i, 2, s); n.dids.splice(i, 1); if (n.divs) n.divs.splice(i, 1);
  if (n.kids.length === 1) { nspPut(c, n.id, n.kids[0]); return { id: n.kids[0].id, lost: lost }; }
  return { id: keep.id, lost: lost };
}
/* where a line drawn from a to b ([x, z] in mm) goes: the space or group it divides, the sizes before and after it, or why not */
function nspPlan(c, inf, a, b, kind) {
  var sp = nspSp(inf); if (!sp || !a || !b) return null;
  var dir = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 'h' : 'v';   // across: a shelf between levels · up and down: a partition
  var pos = dir === 'h' ? a[1] : a[0], lo = Math.min(dir === 'h' ? a[0] : a[1], dir === 'h' ? b[0] : b[1]), hi = Math.max(dir === 'h' ? a[0] : a[1], dir === 'h' ? b[0] : b[1]);
  var px = dir === 'h' ? (lo + hi) / 2 : pos, pz = dir === 'h' ? pos : (lo + hi) / 2;
  var at = function (x, z) { return sp.nodes.filter(function (n) { return n.leaf && x > n.x0 && x < n.x1 && z > n.z0 && z < n.z1; })[0]; };
  var L0 = at(px, pz) || at(dir === 'h' ? a[0] : pos, dir === 'h' ? pos : a[1]);
  var base = { dir: dir, pos: pos, lo: lo, hi: hi, ok: false };
  if (!L0) return Object.assign(base, { why: L('Brėžkite per erdvę, ne per plokštę', 'Draw across a space, not along a board') });
  if (kind === 'rail') {
    if (dir !== 'h') return Object.assign(base, { why: L('Pakabos vamzdis brėžiamas skersai', 'A rail is drawn across') });
    if (L0.fill && L0.fill.front === 'drawers') return Object.assign(base, { why: L('Stalčių erdvėje pakabos nebūna', 'No rail where the drawers are') });
    var down = Math.round(L0.z1 - pos);
    if (down < 30 || pos - L0.z0 < 30) return Object.assign(base, { node: L0, why: L('Per arti krašto', 'Too close to the edge') });
    return { dir: 'h', pos: pos, lo: L0.x0, hi: L0.x1, ok: true, rail: true, node: L0, down: down, txt: L('Pakaba ', 'Rail ') + fmt(down) + L(' mm nuo viršaus', ' mm from the top') };
  }
  var byPath = {}; sp.nodes.forEach(function (n) { byPath[n.path] = n; });
  var tg = L0;
  for (var g = 0; g < 20; g++) {   // a line past the space by more than 20 mm divides the group the space is in
    var e0 = dir === 'h' ? tg.x0 : tg.z0, e1 = dir === 'h' ? tg.x1 : tg.z1; if (!(lo < e0 - 20 || hi > e1 + 20)) break;
    var pp = tg.path.replace(/\.\d+$/, ''); if (pp === tg.path || !byPath[pp]) break; tg = byPath[pp];
  }
  var T = nspT(c, inf), s0 = dir === 'h' ? tg.z0 : tg.x0, s1 = dir === 'h' ? tg.z1 : tg.x1, len = s1 - s0;
  var eq = Math.abs(pos - (s0 + s1) / 2) <= Math.max(8, len * 0.025), before = eq ? (len - T) / 2 : Math.round((pos - s0 - T / 2) / 5) * 5, after = len - T - before;
  var out = { dir: dir, pos: s0 + before + T / 2, lo: dir === 'h' ? tg.x0 : tg.z0, hi: dir === 'h' ? tg.x1 : tg.z1, node: tg, eq: eq, before: nspR1(before), after: nspR1(after), T: T };
  if (before < 60 || after < 60) return Object.assign(out, { ok: false, why: L('Per arti krašto — erdvė būtų mažesnė nei 60 mm', 'Too close to the edge — a space would be under 60 mm') });
  var cutAt = out.pos, tight = sp.nodes.some(function (n) {   // a space the line crosses inside the group: 60 mm on each side of it too
    if (!n.leaf || n.x0 < tg.x0 - 0.5 || n.x1 > tg.x1 + 0.5 || n.z0 < tg.z0 - 0.5 || n.z1 > tg.z1 + 0.5) return false;
    var m0 = dir === 'h' ? n.z0 : n.x0, m1 = dir === 'h' ? n.z1 : n.x1; return cutAt > m0 && cutAt < m1 && (cutAt - T / 2 - m0 < 60 || m1 - cutAt - T / 2 < 60); });
  if (tight) return Object.assign(out, { ok: false, why: dir === 'h' ? L('Per arti kitos lentynos — erdvė būtų mažesnė nei 60 mm', 'Too close to another shelf — a space would be under 60 mm') : L('Per arti kitos pertvaros — erdvė būtų mažesnė nei 60 mm', 'Too close to another partition — a space would be under 60 mm') });
  var tn = nspFind(c.box.space, tg.id); if (!tn || !nspCut(c, inf, JSON.parse(JSON.stringify(tn.n)), dir, cutAt, T)) return Object.assign(out, { ok: false, why: L('Linija eina išilgai esamos plokštės', 'The line runs along a board that is there') });
  var what = dir === 'v' ? L('Pertvara', 'Partition') : kind === 'adj' ? L('Reguliuojama lentyna', 'Adjustable shelf') : L('Lentyna', 'Shelf');
  return Object.assign(out, { ok: true, txt: what + ': ' + (eq ? L('lygiomis dalimis', 'equal parts') : fmt(out.before) + ' + ' + fmt(out.after) + ' mm') });
}
function nspLineApply(c, inf, P, kind) {
  if (!P) return false;
  if (!P.ok) { if (P.why) toast(P.why, true); return false; }
  if (P.rail) {
    var f = nspFind(c.box.space, P.node.id); if (!f) return false;
    var fl = f.n.fill = f.n.fill || {}; fl.in = 'rail'; fl.down = P.down; delete fl.n; delete fl.adj;
    NV.sp.sel = 'n:' + P.node.id; save(); return true;
  }
  var f = nspFind(c.box.space, P.node.id), parts = f && nspCut(c, inf, f.n, P.dir, P.pos, P.T);
  if (!parts) { toast(L('Linija eina išilgai esamos plokštės', 'The line runs along a board that is there'), true); return false; }
  var res = nspPlace(c, inf, f, P.dir, P.eq ? ['*', '*'] : [String(P.before), '*'], parts, kind);
  NV.sp.sel = 'd:' + res.split + ':' + res.at; save(); return true;
}
/* the old way (c.box.inner / c.box.fronts) as spaces: compartments side by side, fixed shelves as levels, adjustable ones and
   fronts in their levels; a front over several levels takes them as one (their fixed shelves stay, evenly spaced) */
function nspFromOld(c, inf) {
  var r = inf && inf.r, bx = r && r.box, root = { id: nspNew(), fill: {} };
  if (!bx || !bx.cavity) return root;
  var cav = bx.cavity, comps = bx.comps && bx.comps.length ? bx.comps : [cav[0]], sh = (bx.boards || []).filter(function (b) { return b.kind === 'shelf'; });
  var col = function (k) {
    var fix = sh.filter(function (b) { return !b.adj && b.col === k; }).sort(function (a, b) { return a.ext[2][0] - b.ext[2][0]; });
    var lv = [], z = cav[2][0]; fix.forEach(function (b) { lv.push({ z0: z, z1: b.ext[2][0], f: {} }); z = b.ext[2][1]; }); lv.push({ z0: z, z1: cav[2][1], f: {} });
    lv.forEach(function (q) { var na = sh.filter(function (b) { return b.adj && b.col === k && b.ext[2][0] >= q.z0 - 0.5 && b.ext[2][1] <= q.z1 + 0.5; }).length; if (na) q.f = { in: 'shelves', n: na, adj: true }; });
    (c.box.fronts || []).filter(function (fr) { return (+fr.col || 0) === k; }).sort(function (a, b) { return (+b.cell || 0) - (+a.cell || 0); }).forEach(function (fr) {
      var cell = +fr.cell || 0, span = Math.max(1, +fr.span || 1); if (!lv[cell]) return;
      if (span > 1 && lv[cell + span - 1]) { var nIn = 0; for (var j = cell; j < cell + span; j++) nIn += (lv[j].f.n || 0); var q2 = { z0: lv[cell].z0, z1: lv[cell + span - 1].z1, f: {} }; nIn += span - 1; if (nIn) q2.f = { in: 'shelves', n: nIn, adj: false }; lv.splice(cell, span, q2); }
      var F = lv[cell].f; F.front = fr.kind === 'drawers' ? 'drawers' : 'doors'; if (fr.kind === 'drawers') { F.nf = +fr.nDrawers || 3; delete F.in; delete F.n; } else if (+fr.nDoors) F.nf = +fr.nDoors;
      ['hw', 'rail', 'hinge', 'hingeSide'].forEach(function (key) { if (fr[key]) F[key] = fr[key]; }); if (fr.inset) F.inset = true;
    });
    if (lv.length === 1) return { id: nspNew(), fill: lv[0].f };
    return { id: nspNew(), dir: 'h', sizes: lv.map(function (q, j) { return j === lv.length - 1 ? '*' : String(nspR1(q.z1 - q.z0)); }), kids: lv.map(function (q) { return { id: nspNew(), fill: q.f }; }),
      dids: lv.slice(1).map(function () { return nspNew(); }), divs: lv.slice(1).map(function () { return 'fix'; }) };
  };
  if (comps.length === 1) return col(0);
  return { id: nspNew(), dir: 'v', sizes: comps.map(function (q, k) { return k === comps.length - 1 ? '*' : String(nspR1(q[1] - q[0])); }), kids: comps.map(function (q, k) { return col(k); }), dids: comps.slice(1).map(function () { return nspNew(); }) };
}

/* ----------------------------------------------------------------- what is selected */
function nspSel(c) {
  var s = NV.sp.sel || '', m;
  if (!nspOn(c)) return null;
  if ((m = /^d:([^:]+):(\d+)$/.exec(s))) { var f = nspFind(c.box.space, m[1]); if (f && nspIsSplit(f.n) && +m[2] < f.n.kids.length - 1) return { kind: 'div', f: f, i: +m[2] }; }
  if ((m = /^n:(.+)$/.exec(s))) { var g = nspFind(c.box.space, m[1]); if (g) return { kind: nspIsSplit(g.n) ? 'group' : 'leaf', f: g }; }
  return null;
}
function nspView() { return NV.sp.view || (NV.topic === 'bx-space' ? 'draw' : '3d'); }

/* ----------------------------------------------------------------- the drawing */
function nspPicture(c, inf) {
  var r = inf && inf.r, sp = nspSp(inf);
  if (!r || !sp || !r.box || !r.box.cavity) return { a: 1.2, html: '<div class="nve-nopic"><b>' + L('Brėžinio dar nėra', 'No drawing yet') + '</b><span>' + L('Įrašykite plotį, aukštį ir gylį.', 'Enter the width, height and depth.') + '</span><button type="button" class="nv-btn sm" data-nv="go" data-topic="bx-dims">' + L('Įrašyti dydį', 'Enter the size') + '</button></div>' };
  var W = +r.dims.W || num(c.W), H = +r.dims.H || num(c.H), M = Math.max(W, H), pad = Math.max(50, M * 0.085);
  var vb = [-pad, -pad * 0.7, W + pad * 1.9, H + pad * 1.55], Y = function (z) { return nspR1(H - z); };
  var fs = Math.max(13, M / 62), sel = nspSel(c), selId = sel && sel.kind !== 'div' ? sel.f.n.id : null, ns = 'vector-effect="non-scaling-stroke"';
  var rc = function (cls, x0, x1, z0, z1, ex) { return '<rect class="' + cls + '" x="' + nspR1(x0) + '" y="' + Y(z1) + '" width="' + nspR1(Math.max(0, x1 - x0)) + '" height="' + nspR1(Math.max(0, z1 - z0)) + '" ' + ns + (ex || '') + '/>'; };
  var leaves = sp.nodes.filter(function (n) { return n.leaf; }), vis = r.visual || {};
  var s = '<svg class="nsp-svg" viewBox="' + vb.join(' ') + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
  s += rc('nsp-out', 0, W, 0, H);
  leaves.forEach(function (n) { s += rc('nsp-sp' + (n.id === selId ? ' on' : ''), n.x0, n.x1, n.z0, n.z1); });
  if (sel && sel.kind === 'group') { var gr = nspRec(inf, sel.f.n.id); if (gr) s += rc('nsp-grp', gr.x0, gr.x1, gr.z0, gr.z1); }
  /* the boards seen from the front (not the back or a front board) */
  (r.box.boards || []).forEach(function (b) {
    var e = b.ext; if (!e) return; var d = [0, 1, 2].map(function (k) { return e[k][1] - e[k][0]; });
    if (d[1] <= Math.min(d[0], d[2])) return;
    s += rc('nsp-bd' + (b.adj ? ' adj' : '') + (b.kind === 'part' || b.kind === 'shelf' ? ' in' : ''), e[0][0], e[0][1], e[2][0], e[2][1]);
  });
  /* hanging rails */
  (vis.rails || []).forEach(function (q) {
    s += '<line class="nsp-rail" x1="' + nspR1(q.x0 + 6) + '" y1="' + Y(q.z) + '" x2="' + nspR1(q.x1 - 6) + '" y2="' + Y(q.z) + '" stroke-width="' + Math.max(10, M / 140) + '"/>';
    [q.x0, q.x1 - 14].forEach(function (x) { s += rc('nsp-railh', x, x + 14, q.z - 18, q.z + 18); });
  });
  /* the fronts, see-through: doors with the opening marks (the point to the hinges), drawers with their handle */
  (vis.doors || []).forEach(function (d) {
    var x0 = d.x, x1 = d.x + d.w, z0 = d.z, z1 = d.z + d.h, hx = d.hingeLeft ? x0 : x1, ox = d.hingeLeft ? x1 : x0;
    s += rc('nsp-fr', x0, x1, z0, z1);
    if (d.hingeLeft != null) s += '<path class="nsp-op" d="M' + nspR1(ox) + ' ' + Y(z1) + 'L' + nspR1(hx) + ' ' + Y((z0 + z1) / 2) + 'L' + nspR1(ox) + ' ' + Y(z0) + '" ' + ns + '/>';
  });
  (vis.drawers || []).forEach(function (f) {
    s += rc('nsp-fr dr', f.x, f.x + f.w, f.bottom, f.bottom + f.h);
    var hm = f.x + f.w / 2, hw = Math.min(160, f.w * 0.3), hz = f.bottom + f.h - Math.min(40, f.h * 0.22);
    s += '<line class="nsp-hd" x1="' + nspR1(hm - hw / 2) + '" y1="' + Y(hz) + '" x2="' + nspR1(hm + hw / 2) + '" y2="' + Y(hz) + '" ' + ns + '/>';
  });
  /* the outer sizes, and the parts of the selected group along its side */
  var pc = function (v) { return (Math.round(v * 1e4) / 100) + '%'; }, PX = function (x) { return pc((x - vb[0]) / vb[2]); }, PY = function (z) { return pc((H - z - vb[1]) / vb[3]); };
  var dt = '', tk = fs * 0.45;   // the numbers of the dimension lines: in the button layer, at a size that can be read
  var dimH = function (x0, x1, y, txt, cls) { dt += '<span class="nsp-dt' + (cls ? ' ' + cls : '') + '" style="left:' + PX((x0 + x1) / 2) + ';top:' + PY(H - y) + '">' + txt + '</span>';
    return '<g class="nsp-dim"><line x1="' + nspR1(x0) + '" y1="' + nspR1(y) + '" x2="' + nspR1(x1) + '" y2="' + nspR1(y) + '" ' + ns + '/><line x1="' + nspR1(x0) + '" y1="' + nspR1(y - tk) + '" x2="' + nspR1(x0) + '" y2="' + nspR1(y + tk) + '" ' + ns + '/><line x1="' + nspR1(x1) + '" y1="' + nspR1(y - tk) + '" x2="' + nspR1(x1) + '" y2="' + nspR1(y + tk) + '" ' + ns + '/></g>'; };
  var dimV = function (z0, z1, x, txt, cls) { var y0 = Y(z0), y1 = Y(z1); dt += '<span class="nsp-dt v' + (cls ? ' ' + cls : '') + '" style="left:' + PX(x) + ';top:' + PY((z0 + z1) / 2) + '">' + txt + '</span>';
    return '<g class="nsp-dim"><line x1="' + nspR1(x) + '" y1="' + y0 + '" x2="' + nspR1(x) + '" y2="' + y1 + '" ' + ns + '/><line x1="' + nspR1(x - tk) + '" y1="' + y0 + '" x2="' + nspR1(x + tk) + '" y2="' + y0 + '" ' + ns + '/><line x1="' + nspR1(x - tk) + '" y1="' + y1 + '" x2="' + nspR1(x + tk) + '" y2="' + y1 + '" ' + ns + '/></g>'; };
  s += dimH(0, W, H + pad * 0.55, fmt(W)) + dimV(0, H, -pad * 0.55, fmt(H));
  var G = sel ? (sel.kind === 'group' ? sel.f.n : sel.kind === 'div' ? sel.f.n : sel.f.par) : null, gR = G && nspRec(inf, G.id);
  if (gR && nspIsSplit(G)) {
    var kids = G.kids.map(function (k) { return nspRec(inf, k.id); }).filter(Boolean);
    kids.forEach(function (k) { s += G.dir === 'v' ? dimH(k.x0, k.x1, -pad * 0.3, fmt(Math.round(k.x1 - k.x0)), 'g') : dimV(k.z0, k.z1, W + pad * 0.42, fmt(Math.round(k.z1 - k.z0)), 'g'); });
  }
  s += '</svg>';
  /* the button layer: per cent of the viewBox, like the cabinet picture (30-editor.js) */
  var box = function (x0, x1, z0, z1) { return 'left:' + pc((x0 - vb[0]) / vb[2]) + ';top:' + pc((H - z1 - vb[1]) / vb[3]) + ';width:' + pc((x1 - x0) / vb[2]) + ';height:' + pc((z1 - z0) / vb[3]); };
  var lay = '';
  leaves.forEach(function (n) {
    var on = n.id === selId;
    lay += '<button type="button" class="nsp-hit' + (on ? ' on' : '') + '" data-nv="nspSel" data-v="n:' + esc(n.id) + '" style="' + box(n.x0, n.x1, n.z0, n.z1) + '" aria-pressed="' + on + '" aria-label="' +
      esc(L('Erdvė ', 'Space ') + n.nr + ': ' + fmt(Math.round(n.x1 - n.x0)) + ' × ' + fmt(Math.round(n.z1 - n.z0)) + ' mm, ' + nspFillTxt(n.fill)) + '"><span class="nsp-lb" aria-hidden="true"><b>' + n.nr + '</b><span class="sz">' +
      fmt(Math.round(n.x1 - n.x0)) + ' × ' + fmt(Math.round(n.z1 - n.z0)) + '</span><i>' + esc(nspFillTxt(n.fill)) + '</i></span></button>';
  });
  var grab = Math.max(14, M * 0.012);
  sp.nodes.forEach(function (n) {
    (n.divs || []).forEach(function (d) {
      var v = n.dir === 'v', on = sel && sel.kind === 'div' && sel.f.n.id === n.id && sel.i === d.i, m2 = Math.max(0, (grab - d.T) / 2);
      var st = v ? box(d.at - m2, d.at + d.T + m2, n.z0, n.z1) : box(n.x0, n.x1, d.at - m2, d.at + d.T + m2);
      lay += '<button type="button" class="nsp-div ' + (v ? 'v' : 'h') + (on ? ' on' : '') + '" data-nv="nspSel" data-v="d:' + esc(n.id) + ':' + d.i + '" style="' + st + '" aria-pressed="' + !!on + '" aria-label="' +
        esc(v ? L('Pertvara', 'Partition') : d.adj ? L('Reguliuojama lentyna', 'Adjustable shelf') : L('Lentyna', 'Shelf')) + '"></button>';
    });
  });
  if (NV.sp.tool === 'line') lay += '<div class="nsp-draw k-' + NV.sp.kind + '" data-nsp-draw="1" data-vb="' + vb.join(' ') + '" data-h="' + H + '"></div>';
  lay += dt + '<svg class="nsp-live" viewBox="' + vb.join(' ') + '" aria-hidden="true"></svg><div class="nsp-tag" hidden></div>';
  return { a: vb[2] / vb[3], html: s + lay };
}
/* the tools over the drawing */
function nspTools() {
  var tl = NV.sp.tool, kd = NV.sp.kind;
  var b = function (v, ico, lab, on, tip) { return '<button type="button" data-nv="nspTool" data-v="' + v + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" title="' + esc(tip) + '">' + ico + '<span>' + lab + '</span></button>'; };
  var hint = tl === 'line'
    ? (kd === 'rail' ? L('Brėžkite skersai erdvės — ten kabos vamzdis.', 'Draw across a space — the rail hangs there.') : L('Vilkite per erdvę: skersai — lentyna, išilgai — pertvara. Ties viduriu — lygiomis dalimis. Esc — baigti.', 'Drag across a space: across — a shelf, up and down — a partition. Near the middle — equal parts. Esc — done.'))
    : L('Spustelėkite erdvę ar plokštę, kad ją keistumėte.', 'Click a space or a board to change it.');
  return '<div class="nsp-tools"><div class="seg" role="group" aria-label="' + esc(L('Įrankis', 'Tool')) + '">' +
    b('sel', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2l9 5-4 1-2 4z"/></svg>', L('Rinktis', 'Select'), tl === 'sel', L('Pasirinkti erdvę ar plokštę', 'Select a space or a board')) +
    b('fix', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12" stroke-width="2.4"/></svg>', L('Lentyna / pertvara', 'Shelf / partition'), tl === 'line' && kd === 'fix', L('Brėžti liniją: lentyna arba pertvara', 'Draw a line: a shelf or a partition')) +
    b('adj', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12" stroke-width="2.4" stroke-dasharray="2.5 2"/></svg>', L('Reguliuojama', 'Adjustable'), tl === 'line' && kd === 'adj', L('Brėžti reguliuojamą lentyną (ant laikiklių)', 'Draw an adjustable shelf (on pins)')) +
    b('rail', '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h12" stroke-width="2"/><path d="M8 6v3M6 12l2-3 2 3"/></svg>', L('Pakaba', 'Rail'), tl === 'line' && kd === 'rail', L('Brėžti pakabos vamzdį', 'Draw a hanging rail')) +
    '</div><span class="nsp-hint">' + hint + '</span></div>';
}
function nspViewSeg() {
  var v = nspView();
  return '<div class="seg nve-view" role="group" aria-label="' + esc(L('Vaizdas', 'View')) + '">' + [['3d', '3D'], ['draw', L('Brėžinys', 'Drawing')]].map(function (o) {
    var on = v === o[0]; return '<button type="button" id="nsp-view-' + o[0] + '" data-nv="nspView" data-v="' + o[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</div>';
}

/* ----------------------------------------------------------------- drawing a line */
function nspScreen(x, z) {   // a point of the drawing (mm) → where it is on the screen (the tests draw there)
  var sv = document.querySelector('.nsp-svg'), c = cur(), inf = nspInf(); if (!sv || !inf || !inf.r) return null;
  var H = +inf.r.dims.H || num(c.H), pt = sv.createSVGPoint(); pt.x = x; pt.y = H - z; var q = pt.matrixTransform(sv.getScreenCTM()); return [q.x, q.y];
}
function nspGeo(d) {
  var pic = d.closest('.nve-pic') || d.parentNode, rc = pic.getBoundingClientRect(), vb = d.getAttribute('data-vb').split(' ').map(Number);
  return { rc: rc, vb: vb, H: +d.getAttribute('data-h'), pic: pic };
}
function nspMm(g, e) { return [g.vb[0] + (e.clientX - g.rc.left) / g.rc.width * g.vb[2], g.H - (g.vb[1] + (e.clientY - g.rc.top) / g.rc.height * g.vb[3])]; }
function nspLive() {
  var D = NV.sp.drag, sv = document.querySelector('.nsp-live'), tag = document.querySelector('.nsp-tag'); if (!sv) return;
  if (!D) { sv.innerHTML = ''; if (tag) tag.hidden = true; return; }
  var c = cur(), inf = nspInf(), H = D.g.H, P = nspPlan(c, inf, D.a, D.b, NV.sp.kind), R1 = nspR1, h = '', ns = ' vector-effect="non-scaling-stroke"';
  h += '<line class="nsp-raw" x1="' + R1(D.a[0]) + '" y1="' + R1(H - D.a[1]) + '" x2="' + R1(D.b[0]) + '" y2="' + R1(H - D.b[1]) + '"' + ns + '/>';
  if (P && Math.hypot(D.b[0] - D.a[0], D.b[1] - D.a[1]) > 8) {
    if (P.node) h += '<rect class="nsp-tg" x="' + R1(P.node.x0) + '" y="' + R1(H - P.node.z1) + '" width="' + R1(P.node.x1 - P.node.x0) + '" height="' + R1(P.node.z1 - P.node.z0) + '"' + ns + '/>';
    var x1, y1, x2, y2; if (P.dir === 'h') { x1 = P.lo; x2 = P.hi; y1 = y2 = H - P.pos; } else { x1 = x2 = P.pos; y1 = H - P.lo; y2 = H - P.hi; }
    h += '<line class="nsp-ln' + (P.ok ? '' : ' bad') + (P.rail ? ' rail' : NV.sp.kind === 'adj' ? ' adj' : '') + '" x1="' + R1(x1) + '" y1="' + R1(y1) + '" x2="' + R1(x2) + '" y2="' + R1(y2) + '"' + ns + '/>';
    if (tag) { tag.hidden = false; tag.className = 'nsp-tag' + (P.ok ? '' : ' bad'); tag.textContent = P.ok ? P.txt : P.why;
      tag.style.left = Math.round(D.cx - D.g.rc.left + 14) + 'px'; tag.style.top = Math.round(D.cy - D.g.rc.top + 14) + 'px'; }
  } else if (tag) tag.hidden = true;
  sv.innerHTML = h;
}
document.addEventListener('pointerdown', function (e) {
  var d = e.target && e.target.closest ? e.target.closest('[data-nsp-draw]') : null; if (!d || e.button !== 0) return;
  e.preventDefault(); var g = nspGeo(d), a = nspMm(g, e);
  NV.sp.drag = { a: a, b: a, g: g, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY };
  try { d.setPointerCapture(e.pointerId); } catch (er) {}
  nspLive();
});
document.addEventListener('pointermove', function (e) { var D = NV.sp.drag; if (!D) return; D.b = nspMm(D.g, e); D.cx = e.clientX; D.cy = e.clientY; nspLive(); });
document.addEventListener('pointerup', function (e) {
  var D = NV.sp.drag; if (!D) return; NV.sp.drag = null;
  var c = cur(), inf = nspInf(); if (!c || !nspOn(c)) { nspLive(); return; }
  if (Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < 10) {   // a click, not a line: the space under it
    var sp = nspSp(inf), q = sp && sp.nodes.filter(function (n) { return n.leaf && D.a[0] > n.x0 && D.a[0] < n.x1 && D.a[1] > n.z0 && D.a[1] < n.z1; })[0];
    if (q) { NV.sp.sel = 'n:' + q.id; NV.topic = 'bx-space'; render(); } else nspLive();
    return;
  }
  var P = nspPlan(c, inf, D.a, D.b, NV.sp.kind);
  if (nspLineApply(c, inf, P, NV.sp.kind)) { NV.topic = 'bx-space'; render(); } else nspLive();
});
document.addEventListener('pointercancel', function () { if (NV.sp.drag) { NV.sp.drag = null; nspLive(); } });
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape' || S.home || S.tab !== 'cab') return;
  if (NV.sp.drag) { NV.sp.drag = null; nspLive(); e.preventDefault(); return; }
  var a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
  if (NV.sp.tool === 'line' && nspOn(cur())) { NV.sp.tool = 'sel'; render(); e.preventDefault(); }
});

/* ----------------------------------------------------------------- the topic */
function nspIntro(c) {
  var old = c.box && ((c.box.inner || []).length || (c.box.fronts || []).length);
  return '<div class="nvt nsp">' + nvtNote(L('Vidų braižykite erdvėmis: nubrėžkite liniją per erdvę — skersai bus lentyna, išilgai — pertvara. Dydžiai rašomi mm, % arba formulėmis (W/2, a+20), tad pakeitus plotį ar aukštį viskas persiskaičiuoja: plokštės, jungtys, fasadai, programos.',
      'Draw the inside as spaces: draw a line across a space — across makes a shelf, up and down a partition. Sizes are mm, % or formulas (W/2, a+20), so a new width or height recalculates everything: boards, joints, fronts, programs.'), 'nvt-lead') +
    '<div class="nsp-start"><button type="button" class="nv-btn" data-nv="nspStart">' + L('Pradėti braižyti erdvėmis', 'Start drawing in spaces') + '</button>' +
    (old ? '<p class="nsp-note">' + L('Esamos pertvaros, lentynos ir fasadai bus perkelti į erdves. Senas aprašas lieka — jį grąžinsite skiltyje „Daugiau“.', 'The partitions, shelves and fronts you have are moved into spaces. The old description is kept — "More" brings it back.') + '</p>' : '') +
    '</div>' + (c.box && c.box.spaceOff ? '<div class="nvt-acts"><button type="button" class="nv-btn sm ghost" data-nv="nspBack">' + L('Grąžinti ankstesnes erdves', 'Bring back the earlier spaces') + '</button></div>' : '') + '</div>';
}
function nspSizeField(c, inf, P, i, label) {
  var k = P.kids[i], rec = nspRec(inf, k.id), mm = rec ? Math.round(nspLen(rec, P.dir)) : null, v = (P.sizes || [])[i]; v = v == null || v === '' ? '*' : String(v);
  var id = 'nsp-size-' + esc(k.id);
  return '<label class="f nsp-size" for="' + id + '"><span>' + label + '</span><span class="nsp-in"><input id="' + id + '" type="text" spellcheck="false" autocomplete="off" data-nv-change="nspSize" data-p="' + esc(P.id) + '" data-i="' + i + '" value="' + esc(v) + '">' +
    (mm != null ? '<b class="nsp-eq">= ' + fmt(mm) + ' mm</b>' : '') + '</span></label>';
}
function nspSizeHint() { return '<p class="nsp-help">' + L('<b>*</b> — dalijasi likusia vieta (<b>2*</b> — dvigubai), <b>450</b> — mm, <b>40%</b>, <b>W/3</b>, <b>a+20</b> — formulė.', '<b>*</b> — shares what is left (<b>2*</b> — twice), <b>450</b> — mm, <b>40%</b>, <b>W/3</b>, <b>a+20</b> — a formula.') + '</p>'; }
function nspSeg(act, opts, cur0) {
  return '<div class="seg" role="group">' + opts.map(function (q) { var on = String(q[0]) === String(cur0); return '<button type="button" data-nv="' + act + '" data-v="' + q[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + q[1] + '</button>'; }).join('') + '</div>';
}
function nspNumIn(key, label, v, ph, unit) {
  return '<label class="nsp-sm" for="nsp-f-' + key + '"><span>' + label + '</span><input id="nsp-f-' + key + '" type="text" inputmode="decimal" data-nv-change="nspFill" data-k="' + key + '" value="' + esc(v == null ? '' : v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' + (unit ? '<i>' + unit + '</i>' : '') + '</label>';
}
function nspChk(key, label, on) { return '<label class="nsp-chk"><input type="checkbox" data-nv-change="nspFill" data-k="' + key + '"' + (on ? ' checked' : '') + '> ' + label + '</label>'; }
function nspLeafHtml(c, inf, f) {
  var n = f.n, rec = nspRec(inf, n.id), F = n.fill || {}, P = f.par, h = '';
  var title = L('Erdvė ', 'Space ') + (rec ? rec.nr : '') + (rec ? ' <small>' + fmt(Math.round(rec.x1 - rec.x0)) + ' × ' + fmt(Math.round(rec.z1 - rec.z0)) + ' mm</small>' : '');
  if (P) h += nspSizeField(c, inf, P, f.i, P.dir === 'v' ? L('Plotis', 'Width') : L('Aukštis', 'Height')) + nspSizeHint();
  h += '<div class="nsp-row"><span class="nsp-lbl">' + L('Priekyje', 'In front') + '</span>' + nspSeg('nspFront', [['', L('Nieko', 'Nothing')], ['doors', L('Durys', 'Doors')], ['drawers', L('Stalčiai', 'Drawers')]], F.front || '') + '</div>';
  if (F.front === 'doors') h += '<div class="nsp-row nsp-sub">' + nspSeg('nspNf', [['', L('Pagal plotį', 'By width')], ['1', '1'], ['2', '2']], F.nf ? String(F.nf) : '') + nspChk('inset', L('Įleistos į angą', 'Inset'), F.inset) + '</div>';
  if (F.front === 'drawers') {
    var hws = Object.keys((E.R && E.R.runner) || {}), hv = F.hw || 'BLUM TANDEMBOX';
    h += '<div class="nsp-row nsp-sub">' + nspNumIn('nf', L('Kiek', 'How many'), F.nf || 3) +
      '<label class="nsp-sm" for="nsp-f-hw"><span>' + L('Bėgeliai', 'Runners') + '</span><select id="nsp-f-hw" data-nv-change="nspFill" data-k="hw">' + hws.map(function (k) { return '<option' + (k === hv ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></label>' +
      nspChk('inset', L('Įleisti', 'Inset'), F.inset) + '</div>';
  }
  if (F.front !== 'drawers') {
    h += '<div class="nsp-row"><span class="nsp-lbl">' + L('Viduje', 'Inside') + '</span>' + nspSeg('nspIn', [['', L('Tuščia', 'Empty')], ['shelves', L('Lentynos', 'Shelves')], ['rail', L('Pakaba', 'Rail')]], F.in || '') + '</div>';
    if (F.in === 'shelves') h += '<div class="nsp-row nsp-sub">' + nspNumIn('n', L('Kiek', 'How many'), F.n || 1) + nspChk('adj', L('Reguliuojamos (ant laikiklių)', 'Adjustable (on pins)'), F.adj !== false) + '</div>';
    if (F.in === 'rail') h += '<div class="nsp-row nsp-sub">' + nspNumIn('down', L('Nuo viršaus', 'From the top'), F.down || '', '60', 'mm') + '</div>';
  }
  h += '<div class="nsp-row"><span class="nsp-lbl">' + L('Padalinti', 'Divide') + '</span><div class="nsp-btns">' +
    [['v2', '↔ 2', L('Į 2 dalis šalia viena kitos (pertvara)', 'Into 2 side by side (a partition)')], ['v3', '↔ 3', L('Į 3 dalis šalia (2 pertvaros)', 'Into 3 side by side')], ['h2', '↕ 2', L('Į 2 aukštus (lentyna)', 'Into 2 levels (a shelf)')], ['h3', '↕ 3', L('Į 3 aukštus (2 lentynos)', 'Into 3 levels')]].map(function (q) {
      return '<button type="button" class="nv-btn sm ghost" data-nv="nspSplit" data-v="' + q[0] + '" title="' + esc(q[2]) + '">' + q[1] + '</button>'; }).join('') + '</div></div>';
  if (P) {
    var v = P.dir === 'v', k = P.kids.length;
    h += '<div class="nvt-acts nsp-acts">' +
      (f.i > 0 ? '<button type="button" class="nv-btn sm ghost" data-nv="nspMerge" data-v="' + esc(P.id) + ':' + (f.i - 1) + '">' + (v ? L('← Sujungti su kairiąja', '← Join with the left') : L('↓ Sujungti su apatine', '↓ Join with the one below')) + '</button>' : '') +
      (f.i < k - 1 ? '<button type="button" class="nv-btn sm ghost" data-nv="nspMerge" data-v="' + esc(P.id) + ':' + f.i + '">' + (v ? L('Sujungti su dešiniąja →', 'Join with the right →') : L('Sujungti su viršutine ↑', 'Join with the one above ↑')) + '</button>' : '') +
      '<button type="button" class="nv-btn sm ghost" data-nv="nspSel" data-v="n:' + esc(P.id) + '">' + L('↑ Visa grupė', '↑ The whole group') + '</button></div>';
  }
  return nvtGrp(title, '', h, 'nsp-leaf');
}
function nspDivHtml(c, inf, f, i) {
  var n = nspNorm(f.n), v = n.dir === 'v', rec = nspRec(inf, n.id), d = rec && rec.divs && rec.divs[i], h = '';
  var a = nspRec(inf, n.kids[i].id), b = nspRec(inf, n.kids[i + 1].id);
  var title = (v ? L('Pertvara', 'Partition') : (n.divs[i] === 'adj' ? L('Reguliuojama lentyna', 'Adjustable shelf') : L('Lentyna', 'Shelf'))) +
    (a && b ? ' <small>' + L('tarp erdvių', 'between') + ' ' + (a.leaf ? a.nr : '…') + L(' ir ', ' and ') + (b.leaf ? b.nr : '…') + '</small>' : '');
  if (!v) h += '<div class="nsp-row"><span class="nsp-lbl">' + L('Tipas', 'Type') + '</span>' + nspSeg('nspDiv', [['fix', L('Fiksuota (jungtys)', 'Fixed (joints)')], ['adj', L('Reguliuojama (laikikliai)', 'Adjustable (pins)')]], n.divs[i]) + '</div>';
  h += nspSizeField(c, inf, n, i, v ? L('Erdvė kairėje', 'Space on the left') : L('Erdvė žemiau', 'Space below')) +
    nspSizeField(c, inf, n, i + 1, v ? L('Erdvė dešinėje', 'Space on the right') : L('Erdvė aukščiau', 'Space above')) + nspSizeHint();
  h += '<label class="nsp-sm" for="nsp-T"><span>' + L('Storis', 'Thickness') + '</span><input id="nsp-T" type="text" inputmode="decimal" data-nv-change="nspT" data-p="' + esc(n.id) + '" value="' + esc(n.T || '') + '" placeholder="' + nspT(c, inf) + '"><i>mm</i></label>' +
    '<p class="nsp-help">' + L('Storis — visoms šios grupės ' + (v ? 'pertvaroms' : 'lentynoms') + '; tuščia — kaip korpuso.', 'Thickness — for every divider of this group; empty — as the carcass.') + '</p>';
  h += '<div class="nvt-acts nsp-acts"><button type="button" class="nv-btn sm ghost danger" data-nv="nspMerge" data-v="' + esc(n.id) + ':' + i + '">' + (v ? L('Pašalinti pertvarą', 'Remove the partition') : L('Pašalinti lentyną', 'Remove the shelf')) + '</button>' +
    '<button type="button" class="nv-btn sm ghost" data-nv="nspSel" data-v="n:' + esc(n.id) + '">' + L('↑ Visa grupė', '↑ The whole group') + '</button></div>';
  return nvtGrp(title, '', h, 'nsp-div');
}
function nspGroupHtml(c, inf, f) {
  var n = nspNorm(f.n), v = n.dir === 'v', rec = nspRec(inf, n.id), h = '';
  var title = L('Grupė', 'Group') + ' <small>' + nvtPl(n.kids.length, 'dalis', 'dalys', 'dalių', 'part', 'parts') + (v ? L(' šalia viena kitos', ' side by side') : L(' aukštais', ' in levels')) + (rec ? ' · ' + fmt(Math.round(rec.x1 - rec.x0)) + ' × ' + fmt(Math.round(rec.z1 - rec.z0)) + ' mm' : '') + '</small>';
  n.kids.forEach(function (k, i) {
    var kr = nspRec(inf, k.id);
    h += '<div class="nsp-part">' + nspSizeField(c, inf, n, i, (v ? L('Dalis ', 'Part ') : L('Aukštas ', 'Level ')) + (i + 1) + (kr && kr.leaf ? ' · ' + L('erdvė ', 'space ') + kr.nr : '')) +
      '<button type="button" class="nv-btn sm ghost" data-nv="nspSel" data-v="n:' + esc(k.id) + '">' + L('Rinktis', 'Select') + '</button></div>';
    if (i < n.kids.length - 1 && !v) h += '<div class="nsp-row nsp-sub nsp-divrow"><span class="nsp-lbl">' + L('lentyna', 'shelf') + '</span>' +
      '<div class="seg" role="group">' + [['fix', L('Fiksuota', 'Fixed')], ['adj', L('Reguliuojama', 'Adjustable')]].map(function (q) { var on = n.divs[i] === q[0]; return '<button type="button" data-nv="nspDivAt" data-v="' + esc(n.id) + ':' + i + ':' + q[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + q[1] + '</button>'; }).join('') + '</div></div>';
  });
  h += nspSizeHint() + '<div class="nvt-acts nsp-acts"><button type="button" class="nv-btn sm" data-nv="nspAddPart" data-v="' + esc(n.id) + '">' + (v ? L('+ Dalis šalia', '+ A part beside') : L('+ Aukštas', '+ A level')) + '</button>' +
    (f.par ? '<button type="button" class="nv-btn sm ghost" data-nv="nspSel" data-v="n:' + esc(f.par.id) + '">' + L('↑ Visa grupė', '↑ The whole group') + '</button>' : '') + '</div>';
  return nvtGrp(title, '', h, 'nsp-group');
}
function nspVarsHtml(c, inf) {
  var vars = Array.isArray(c.box.vars) ? c.box.vars : [], VV = E.spaceVars ? E.spaceVars(c, nspT(c, inf)) : { V: {}, bad: [] }, V = VV.V || {};
  var h = '<p class="nsp-vb">' + ['W', 'H', 'D', 't'].map(function (k) { return '<span><b>' + k + '</b> ' + fmt(nspR1(V[k] || 0)) + '</span>'; }).join('') + '</p>';
  vars.forEach(function (v, i) {
    var bad = VV.bad && VV.bad.indexOf(v[0]) >= 0;
    h += '<div class="nsp-var' + (bad ? ' bad' : '') + '"><input type="text" aria-label="' + esc(L('Pavadinimas', 'Name')) + '" data-nv-change="nspVar" data-i="' + i + '" data-k="0" value="' + esc(v[0] || '') + '" spellcheck="false">' +
      '<span>=</span><input type="text" aria-label="' + esc(L('Formulė', 'Formula')) + '" data-nv-change="nspVar" data-i="' + i + '" data-k="1" value="' + esc(v[1] == null ? '' : v[1]) + '" spellcheck="false">' +
      '<b class="nsp-eq">' + (bad ? '?' : '= ' + fmt(nspR1(V[v[0]] || 0))) + '</b><button type="button" class="nv-btn sm ghost" data-nv="nspVarDel" data-i="' + i + '" aria-label="' + esc(L('Pašalinti', 'Remove')) + '">×</button></div>';
  });
  h += '<div class="nvt-acts"><button type="button" class="nv-btn sm ghost" data-nv="nspVarAdd">' + L('+ Kintamasis', '+ Variable') + '</button></div>';
  return nvtGrp(L('Kintamieji', 'Variables'), L('rašykite juos dydžiuose — pakeitus vieną, keičiasi visur', 'use them in sizes — change one, it changes everywhere'), h, 'nsp-vars');
}
function nspBody(c, inf) {
  if (!nspOn(c)) return nspIntro(c);
  var sel = nspSel(c), h = '';
  if (!sel) {
    var sp = nspSp(inf), lv = sp ? sp.nodes.filter(function (n) { return n.leaf; }) : [];
    h += nvtNote(L('Spustelėkite erdvę brėžinyje arba įjunkite liniją ir brėžkite: skersai — lentyna, išilgai — pertvara.', 'Click a space in the drawing, or take the line and draw: across — a shelf, up and down — a partition.'), 'nvt-lead') +
      nvtGrp(L('Erdvės', 'Spaces'), nvtPl(lv.length, 'erdvė', 'erdvės', 'erdvių', 'space', 'spaces'), '<div class="nsp-list">' + lv.map(function (n) {
        return '<button type="button" class="nsp-li" data-nv="nspSel" data-v="n:' + esc(n.id) + '"><b>' + n.nr + '</b><span>' + fmt(Math.round(n.x1 - n.x0)) + ' × ' + fmt(Math.round(n.z1 - n.z0)) + '</span><i>' + esc(nspFillTxt(n.fill)) + '</i></button>'; }).join('') + '</div>');
  } else if (sel.kind === 'leaf') h += nspLeafHtml(c, inf, sel.f);
  else if (sel.kind === 'div') h += nspDivHtml(c, inf, sel.f, sel.i);
  else h += nspGroupHtml(c, inf, sel.f);
  h += nspVarsHtml(c, inf);
  h += nvtAdv('nsp-more', L('Daugiau', 'More'), '<div class="nvt-acts"><button type="button" class="nv-btn sm ghost" data-nv="nspOff">' + L('Išjungti erdves — grįžti prie plokščių pagal mm', 'Turn spaces off — back to boards by mm') + '</button></div>');
  return '<div class="nvt nsp">' + h + '</div>';
}

/* ----------------------------------------------------------------- commands */
NVA.nspTool = function (el, v) { if (v === 'sel') NV.sp.tool = 'sel'; else { NV.sp.tool = 'line'; NV.sp.kind = v; } NV.sp.view = 'draw'; };
NVA.nspView = function (el, v) { NV.sp.view = v === '3d' ? '3d' : 'draw'; };
NVA.nspSel = function (el, v) { NV.sp.sel = v; NV.topic = 'bx-space'; };
NVA.nspStart = function () {
  var c = cur(), inf = nspInf(); if (!c || c.kind !== 'box') return false;
  var t0; try { t0 = nspFromOld(c, inf); } catch (e) { if (window.console) console.error(e); t0 = { id: nspNew(), fill: {} }; }
  c.box.space = t0; c.box.vars = c.box.vars || []; delete c.box.spaceOff;
  NV.sp.sel = null; NV.sp.tool = 'line'; NV.sp.kind = 'fix'; NV.sp.view = 'draw'; NV.topic = 'bx-space'; save();
  toast(L('Brėžkite liniją per erdvę: skersai — lentyna, išilgai — pertvara', 'Draw a line across a space: across — a shelf, up and down — a partition'));
};
NVA.nspOff = function () { var c = cur(); if (!nspOn(c)) return false; c.box.spaceOff = c.box.space; delete c.box.space; NV.sp.sel = null; NV.sp.tool = 'sel'; save(); toast(L('Erdvės išjungtos — galioja ankstesnės pertvaros, lentynos ir fasadai', 'Spaces off — the earlier partitions, shelves and fronts apply')); };
NVA.nspBack = function () { var c = cur(); if (!c || !c.box || !c.box.spaceOff) return false; c.box.space = c.box.spaceOff; delete c.box.spaceOff; NV.sp.view = 'draw'; save(); };
NVA.nspSplit = function (el, v) {
  var c = cur(), inf = nspInf(), s = nspSel(c); if (!s || s.kind !== 'leaf') return false;
  var dir = v.charAt(0), k = +v.charAt(1) || 2, sz = []; for (var j = 0; j < k; j++) sz.push('*');
  var rec = nspRec(inf, s.f.n.id), len = rec ? nspLen(rec, dir) - nspT(c, inf) * (k - 1) : k, lens = sz.map(function () { return len / k; });
  if (len / k < 60) { toast(L('Per maža erdvė dalinti į ' + k, 'Too small to divide into ' + k), true); return false; }
  var res = nspDivide(c, inf, s.f.n.id, dir, sz, 'fix', lens); if (!res) return false;
  NV.sp.sel = 'n:' + res.first; save();
};
NVA.nspMerge = function (el, v) {
  var c = cur(), inf = nspInf(), m = /^(.+):(\d+)$/.exec(v || ''); if (!m || !nspOn(c)) return false;
  var res = nspUnsplit(c, inf, m[1], +m[2]); if (!res) return false;
  NV.sp.sel = 'n:' + res.id; save();
  if (res.lost) toast(L('Sujungta — antrosios dalies vidus pašalintas (Ctrl+Z grąžina)', 'Joined — the second part\'s inside was removed (Ctrl+Z brings it back)'));
};
NVA.nspAddPart = function (el, v) {
  var c = cur(), f = nspOn(c) && nspFind(c.box.space, v); if (!f || !nspIsSplit(f.n)) return false;
  var n = nspNorm(f.n); n.kids.push({ id: nspNew(), fill: {} }); n.sizes.push('*'); n.dids.push(nspNew()); if (n.divs) n.divs.push('fix');
  NV.sp.sel = 'n:' + n.kids[n.kids.length - 1].id; save();
};
NVA.nspFront = function (el, v) {
  var c = cur(), s = nspSel(c); if (!s || s.kind !== 'leaf') return false;
  var F = s.f.n.fill = s.f.n.fill || {}; if ((F.front || '') === (v || '')) return false; if (v) F.front = v; else delete F.front;
  if (v === 'drawers') { delete F.in; delete F.n; delete F.adj; delete F.down; F.nf = 3; } else delete F.nf;   // a count of doors is no count of drawers
  save();
};
NVA.nspNf = function (el, v) { var c = cur(), s = nspSel(c); if (!s || s.kind !== 'leaf') return false; var F = s.f.n.fill = s.f.n.fill || {}; if (v) F.nf = +v; else delete F.nf; save(); };
NVA.nspIn = function (el, v) {
  var c = cur(), s = nspSel(c); if (!s || s.kind !== 'leaf') return false;
  var F = s.f.n.fill = s.f.n.fill || {}; if (v) F.in = v; else delete F.in;
  if (v === 'shelves') { F.n = F.n || 2; if (F.adj == null) F.adj = true; } else { delete F.n; delete F.adj; }
  if (v !== 'rail') delete F.down;
  save();
};
NVA.nspDiv = function (el, v) { var c = cur(), s = nspSel(c); if (!s || s.kind !== 'div') return false; var n = nspNorm(s.f.n); if (n.dir !== 'h') return false; n.divs[s.i] = v === 'adj' ? 'adj' : 'fix'; save(); };
NVA.nspDivAt = function (el, v) { var c = cur(), m = /^(.+):(\d+):(fix|adj)$/.exec(v || ''), f = m && nspOn(c) && nspFind(c.box.space, m[1]); if (!f || !nspIsSplit(f.n) || f.n.dir !== 'h') return false; nspNorm(f.n).divs[+m[2]] = m[3]; save(); };
NVA.nspVarAdd = function () {
  var c = cur(); if (!nspOn(c)) return false; c.box.vars = Array.isArray(c.box.vars) ? c.box.vars : [];
  var used = {}; c.box.vars.forEach(function (v) { used[v[0]] = 1; }); var nm = 'abcdefgpqrsuvxyz'.split('').filter(function (x) { return !used[x]; })[0] || 'v' + (c.box.vars.length + 1);
  c.box.vars.push([nm, '100']); save();
};
NVA.nspVarDel = function (el, v, i) { var c = cur(); if (!nspOn(c) || !Array.isArray(c.box.vars) || !c.box.vars[i]) return false; c.box.vars.splice(i, 1); save(); };
/* fields: written when left (change), read the way the engine reads them */
NVC.nspSize = function (el) {
  var c = cur(), f = nspOn(c) && nspFind(c.box.space, el.getAttribute('data-p')), i = +el.getAttribute('data-i'); if (!f || !nspIsSplit(f.n)) return false;
  var v = nspCheck(c, el.value); if (v == null) { toast(L('Neaiškus dydis: ', 'Size not understood: ') + el.value + L(' — rašykite *, 450, 40% arba W/3', ' — write *, 450, 40% or W/3'), true); return true; }
  nspNorm(f.n).sizes[i] = v; save();
};
NVC.nspT = function (el) { var c = cur(), f = nspOn(c) && nspFind(c.box.space, el.getAttribute('data-p')); if (!f) return false; var v = num(el.value); if (v > 0) f.n.T = v; else delete f.n.T; save(); };
NVC.nspFill = function (el) {
  var c = cur(), s = nspSel(c); if (!s || s.kind !== 'leaf') return false;
  var F = s.f.n.fill = s.f.n.fill || {}, k = el.getAttribute('data-k');
  if (el.type === 'checkbox') F[k] = el.checked;
  else if (k === 'hw') F.hw = el.value;
  else { var v = num(el.value); if (v > 0) F[k] = k === 'down' ? v : Math.round(v); else delete F[k]; }
  save();
};
NVC.nspVar = function (el) {
  var c = cur(), i = +el.getAttribute('data-i'), k = +el.getAttribute('data-k'); if (!nspOn(c) || !Array.isArray(c.box.vars) || !c.box.vars[i]) return false;
  var v = String(el.value || '').trim();
  if (k === 0) {
    if (!/^[A-Za-z_]\w*$/.test(v) || /^(W|H|D|t)$/.test(v)) { toast(L('Pavadinimas — raidės ir skaičiai, pradžioje raidė; ne W, H, D, t', 'A name — letters and digits, a letter first; not W, H, D, t'), true); return true; }
    var old = c.box.vars[i][0];
    if (c.box.vars.some(function (q, j) { return j !== i && q[0] === v; })) { toast(L('Toks kintamasis jau yra', 'That variable is there already'), true); return true; }
    c.box.vars[i][0] = v;
    if (old && old !== v) {   // its uses follow the new name
      var re = new RegExp('\\b' + old + '\\b', 'g'), walk = function (n) { if (!n) return; if (Array.isArray(n.sizes)) n.sizes = n.sizes.map(function (s) { return typeof s === 'string' ? s.replace(re, v) : s; }); (n.kids || []).forEach(walk); };
      walk(c.box.space); c.box.vars.forEach(function (q, j) { if (j !== i && typeof q[1] === 'string') q[1] = q[1].replace(re, v); });
    }
  } else c.box.vars[i][1] = v;
  save();
};

/* ----------------------------------------------------------------- the topic, the editor and the old topics */
nvTopic({ key: 'bx-space', order: 11, icon: nvtIcon('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M11 4v16M11 12h9"/><path d="M5.5 18.5l3-3" stroke-dasharray="1.6 1.8"/>'), label: function () { return L('Erdvės', 'Spaces'); }, applies: nvtFor('box'), body: function (c, inf) { return nspBody(c, inf); } });
NVTOPICS.forEach(function (tp) {   // the old inside and fronts: only without spaces (the tree replaces them)
  if (tp.key !== 'bx-inner' && tp.key !== 'bx-fronts') return;
  var a0 = tp.applies; tp.applies = function (c) { return (!a0 || a0(c)) && !nspOn(c); };
});
var nspPic0 = nvePicture;
nvePicture = function (c, inf) { return c && nspOn(c) ? nspPicture(c, inf) : nspPic0(c, inf); };
var nspTopic0 = NVA.topic;
NVA.topic = function (el, v) {
  if ((v === 'bx-inner' || v === 'bx-fronts') && nspOn(cur())) v = 'bx-space';
  if (v === 'bx-space' || NV.topic === 'bx-space') { NV.sp.view = null; if (v !== 'bx-space') NV.sp.tool = 'sel'; }
  return nspTopic0(el, v);
};
var nspGo0 = nvGo;
nvGo = function (o) {
  if (o && (o.topic === 'bx-inner' || o.topic === 'bx-fronts') && S.proj) { var c = o.sel != null ? S.proj.cabinets[o.sel] : cur(); if (nspOn(c)) o = Object.assign({}, o, { topic: 'bx-space' }); }
  if (o && o.topic === 'bx-space') NV.sp.view = null;
  return nspGo0(o);
};
NVAFTER.push(function () {   // another cabinet: nothing of the last one stays selected
  var c = cur(); if (!c || S.tab !== 'cab') return;
  if (NV.sp.cab !== c.id) { NV.sp.cab = c.id; NV.sp.sel = null; NV.sp.tool = 'sel'; NV.sp.view = null; }
});

/* ----------------------------------------------------------------- presets drawn as spaces */
T.lt.pSpRobe = 'Spinta (erdvės)'; T.en.pSpRobe = 'Wardrobe (spaces)';
T.lt.pSpShelf = 'Lentyna (erdvės)'; T.en.pSpShelf = 'Bookcase (spaces)';
T.lt.pSpChest = 'Komoda (erdvės)'; T.en.pSpChest = 'Chest (spaces)';
var NSP_PRE = {
  pSpRobe: { vars: [['virsus', '350']], space: { dir: 'v', sizes: ['*', '*'], kids: [
    { dir: 'h', sizes: ['*', 'virsus'], kids: [{ fill: { front: 'doors', in: 'rail' } }, { fill: { front: 'doors' } }] },
    { dir: 'h', sizes: ['540', '*', 'virsus'], kids: [{ fill: { front: 'drawers', nf: 3 } }, { fill: { front: 'doors', in: 'shelves', n: 3, adj: false } }, { fill: { front: 'doors' } }] }] } },
  pSpShelf: { vars: [['apacia', '420']], space: { dir: 'h', sizes: ['apacia', '*'], kids: [
    { fill: { front: 'doors' } },
    { dir: 'v', sizes: ['*', '*'], kids: [{ fill: { in: 'shelves', n: 3, adj: false } }, { fill: { in: 'shelves', n: 3, adj: false } }] }] } },
  pSpChest: { vars: [], space: { dir: 'v', sizes: ['*', '*'], kids: [{ fill: { front: 'drawers', nf: 4 } }, { fill: { front: 'doors', in: 'shelves', n: 1, adj: true } }] } }
};
[{ k: 'pSpRobe', type: 'ŪKINĖ', W: 1200, H: 2400, D: 600 }, { k: 'pSpShelf', type: 'ŪKINĖ', W: 900, H: 2000, D: 350 }, { k: 'pSpChest', type: 'PASTATOMOS', W: 1000, H: 800, D: 500 }]
  .forEach(function (p) { PRESETS.push(Object.assign({ box: true, secs: [], space: true }, p)); });
var nspFromPreset = fromPreset;
fromPreset = function (pr) {
  var c = nspFromPreset(pr); if (!pr || !pr.box || c.kind !== 'box') return c;
  var d = NSP_PRE[pr.k];
  if (d) { c.box.space = nspFresh(d.space); c.box.vars = JSON.parse(JSON.stringify(d.vars)); c.name = ''; c.box.boards.back.T = 3; }   // a nailed 3 mm back, as such furniture has: no connectors in the long edges of the top and bottom
  else if (pr.k === 'pBox') { c.box.space = { id: nspNew(), fill: {} }; c.box.vars = []; }   // a new free construction starts as one empty space
  return c;
};
NVH_GROUPS.push({ lt: 'Braižomos erdvėmis', en: 'Drawn as spaces', hint: ['vidus brėžiamas linijomis — dydžiai formulėmis', 'the inside drawn with lines — sizes as formulas'], ids: PRESETS.map(function (p, i) { return NSP_PRE[p.k] ? i : -1; }).filter(function (i) { return i >= 0; }), row: true });
Object.assign(NVH_DESC, {
  pSpRobe: ['Dvi dalys: pakaba ir stalčiai su lentynomis; viršaus aukštis — vienas kintamasis.', 'Two parts: a rail, and drawers with shelves; the top height is one variable.'],
  pSpShelf: ['Durys apačioje, dvi lentynų dalys viršuje.', 'Doors below, two parts of shelves above.'],
  pSpChest: ['Stalčiai ir durys su lentyna — pakeiskite plotį, viskas persiskaičiuoja.', 'Drawers, and a door with a shelf — change the width, everything follows.'],
  pBox: ['Laisva konstrukcija: vidų brėžiate linijomis — lentynos, pertvaros, fasadai.', 'A free construction: draw the inside with lines — shelves, partitions, fronts.']
});
