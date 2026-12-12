# Spaces (Dec 2026, docs/SPACES.md): the inside of a 3-D construction (c.kind 'box') as a tree of spaces instead of boards at
# fixed millimetres. c.box.space is the tree; c.box.vars the construction's own variables. Every build turns the tree into
# the construction's partitions, shelves and fronts (spaceCompile), so a change of W / H / D / t or of a variable moves every
# board, and the engine's own rules (joints, connectors, pins, hinges, runners, edges, programs) do the rest.
# What the engine needed for that, all inactive for constructions without c.box.space (their parts and programs are unchanged):
#   - a partition may stand between two shelves (inner part: z0 / z1), not only from the bottom board to the top one;
#   - a shelf may span between any two vertical boards (inner shelf: x0 / x1), not only one full-height compartment;
#   - a door / drawer front may sit on an opening given by its edges (front: rect {x0, x1, z0, z1});
#   - shelf-pin holes go into the vertical board at the shelf's height (two partitions may share an x above and below a shelf).

COMPILER = r'''/* ---- spaces (builder2, docs/SPACES.md): the inside of a 3-D construction as a tree. A space is split side by side (dir 'v',
   a partition between) or into levels from the bottom (dir 'h': a fixed or an adjustable shelf between); each part
   is '*' (shares what is left), mm, n% or a formula of W, H, D, t and the construction's own variables (c.box.vars [[name, formula]]).
   A space that is not split has doors or drawers or nothing in front, and shelves or a rail inside. Turned into partitions,
   shelves, fronts and rails on every build. */
function spaceExpr(s, V) {
  s = String(s == null ? '' : s).replace(/,/g, '.').replace(/\s+/g, ''); var i = 0;
  var expr = function () { var v = term(); while (s[i] === '+' || s[i] === '-') { var o = s[i++], w = term(); v = o === '+' ? v + w : v - w; } return v; };
  var term = function () { var v = unary(); while (s[i] === '*' || s[i] === '/') { var o = s[i++], w = unary(); v = o === '*' ? v * w : v / w; } return v; };
  var unary = function () { if (s[i] === '-') { i++; return -unary(); } if (s[i] === '+') { i++; return unary(); } return atom(); };
  var atom = function () {
    if (s[i] === '(') { i++; var v = expr(); if (s[i] !== ')') throw 0; i++; return v; }
    var m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (m) { i += m[0].length; return +m[0]; }
    m = /^[A-Za-z_]\w*/.exec(s.slice(i)); if (m && Object.prototype.hasOwnProperty.call(V, m[0])) { i += m[0].length; return V[m[0]]; }
    throw 0; };
  if (!s) return null;
  try { var v = expr(); return i === s.length && isFinite(v) ? v : null; } catch (e) { return null; }
}
function spaceVars(c, t) {
  var V = { W:+c.W || 0, H:+c.H || 0, D:+c.D || 0, t:t }, bad = [];
  ((c.box && Array.isArray(c.box.vars)) ? c.box.vars : []).forEach(function (v) {
    if (!v || !/^[A-Za-z_]\w*$/.test(String(v[0] || '')) || Object.prototype.hasOwnProperty.call(V, v[0])) return;
    var x = spaceExpr(v[1], V); if (x == null) bad.push(v[0]); V[v[0]] = x == null ? 0 : x; });
  return { V:V, bad:bad };
}
function spaceCompile(c, bx, cav, t) {
  var VV = spaceVars(c, t), V = VV.V, warn = [], inner = [], fronts = [], nodes = [], rails = [], nLeaf = 0, r1 = function (v) { return Math.round(v * 10) / 10; };
  VV.bad.forEach(function (n) { warn.push('kintamasis „' + n + '“: neaiški formulė — laikoma 0'); });
  var room = cav[1][1] - cav[1][0];
  /* a space that is not split: fill { front:'' | 'doors' | 'drawers', nf (how many doors / drawers; doors 0 = by width), hw, rail,
     inset, hinge, hingeSide; in:'' | 'shelves' | 'rail' (behind doors or open; not with drawers), n, adj (shelves), down (rail, from the top) } */
  var leaf = function (n, r, rec) {
    var f = n.fill || {}, w = r.x1 - r.x0, h = r.z1 - r.z0, lbl = 'erdvė ' + rec.nr, fr = f.front === 'doors' || f.front === 'drawers' ? f.front : '', k = fr === 'drawers' ? '' : f.in;
    if (k === 'shelves') {
      var ns = Math.max(1, Math.min(20, Math.round(+f.n || 1))), adj = f.adj !== false, gap = (h - ns * t) / (ns + 1);
      if (gap < 60) warn.push(lbl + ': ' + ns + ' lentynos netelpa į ' + Math.round(h) + ' mm — sumažinkite skaičių');
      else for (var j = 1; j <= ns; j++) inner.push({ id:'ss' + rec.id + '_' + j, kind:'shelf', z:r1(r.z0 + j * gap + (j - 1) * t), x0:r.x0, x1:r.x1, adj:adj,
        setback:fr === 'doors' && f.inset ? (+(c.cnc && c.cnc.facadeT) || 18) + 2 : 0 });   // behind an inset door: clear of it
    } else if (k === 'rail') { var zr = r1(r.z1 - Math.min(h - 30, +f.down > 0 ? +f.down : 60)); rails.push({ x0:rec.x0, x1:rec.x1, z:zr, clear:r1(zr - r.z0), sp:rec.id }); }
    if (fr) {
      var hwN = f.hw || 'BLUM TANDEMBOX', rt = R.runner[hwN], ls = (rt && rt.lengths) || [270, 300, 350, 400, 450, 500, 550, 600, 650];
      var fit = ls.filter(function (L) { return L <= room - (f.inset ? 18 : 0) - 5; }), rail = +f.rail > 0 ? +f.rail : fit.length ? fit[fit.length - 1] : ls[0];
      fronts.push({ rect:{ x0:r.x0, x1:r.x1, z0:r.z0, z1:r.z1 }, kind:fr, lbl:lbl + (fr === 'doors' ? ' (durys)' : ' (stalčiai)'), inset:!!f.inset,
        nDoors:Math.max(1, Math.min(2, Math.round(+f.nf || (w > 600 ? 2 : 1)))), nDrawers:Math.max(1, Math.min(8, Math.round(+f.nf || 3))),
        hw:hwN, rail:rail, hinge:f.hinge, hingeSide:f.hingeSide, sp:rec.id });
    }
  };
  var walk = function (n, r, lvl, path) {
    if (!n || typeof n !== 'object') return;
    var kids = Array.isArray(n.kids) && n.kids.length > 1 && (n.dir === 'v' || n.dir === 'h') ? n.kids : null, id = String(n.id || path.replace(/\./g, '_'));
    var rec = { id:id, path:path, x0:r1(r.x0), x1:r1(r.x1), z0:r1(r.z0), z1:r1(r.z1), dir:kids ? n.dir : null, leaf:!kids, lvl:lvl, fill:kids ? null : (n.fill || {}) };
    nodes.push(rec);
    var tiny = r.x1 - r.x0 < 60 - 0.01 || r.z1 - r.z0 < 60 - 0.01;   // too small to hold anything: left empty (warned where its size was set)
    if (tiny && kids) { rec.dir = null; rec.leaf = true; rec.fill = {}; kids = null; }
    if (!kids) { rec.nr = ++nLeaf; if (!tiny) leaf(n, r, rec); return; }
    var v = n.dir === 'v', div = v ? 'part' : n.div === 'adj' ? 'adj' : 'fix', T = +n.T > 0 ? +n.T : t;
    var a0 = v ? r.x0 : r.z0, a1 = v ? r.x1 : r.z1, k = kids.length, len = a1 - a0 - T * (k - 1);
    var wt = kids.map(function () { return 1; }), sz = kids.map(function (q, i) {   // '*' shares what is left, '2*' twice as much
      var s = String((n.sizes || [])[i] == null ? '*' : n.sizes[i]).trim().replace(',', '.'), ms = /^(\d*\.?\d*)\*$/.exec(s);
      if (s === '' || ms) { wt[i] = ms && ms[1] && +ms[1] > 0 ? +ms[1] : 1; return null; }
      var pc = /%$/.test(s), x = spaceExpr(pc ? s.slice(0, -1) : s, V);
      if (x == null) { warn.push('dydis „' + s + '“: neaiški formulė — ta dalis dalijasi likusia vieta'); return null; }
      return pc ? len * x / 100 : x; });
    var fixed = 0, nf = 0, wmin = 1e9; sz.forEach(function (x, i) { if (x == null) { nf += wt[i]; wmin = Math.min(wmin, wt[i]); } else fixed += x; });
    if (!nf && Math.abs(len - fixed) > 0.5) { warn.push('dalys ' + Math.round(fixed) + ' mm, o vietos ' + Math.round(len) + ' mm — paskutinė dalis pritaikyta'); sz[k - 1] += len - fixed; }
    else if (nf && (len - fixed) * wmin / nf < 60) { var sc = Math.max(0, len - nf / wmin * 60) / Math.max(fixed, 1); warn.push('dalys netelpa (' + Math.round(fixed) + ' mm iš ' + Math.round(len) + ' mm) — sumažintos'); sz = sz.map(function (x) { return x == null ? null : x * sc; }); fixed *= sc; }
    var each = nf ? (len - fixed) / nf : 0, p = a0, last = nf ? sz.lastIndexOf(null) : k - 1, sum = 0;
    sz = sz.map(function (x, i) { var v2 = r1(x == null ? each * wt[i] : x); sum += v2; return v2; }); sz[last] = r1(sz[last] + len - sum);   // 0.1 mm sizes, the rest to the last '*': every edge meets exactly
    kids.forEach(function (q, i) {
      var s = sz[i], cr = v ? { x0:p, x1:p + s, z0:r.z0, z1:r.z1 } : { x0:r.x0, x1:r.x1, z0:p, z1:p + s };
      if (s < 60 - 0.01) warn.push('erdvė ' + Math.round(s) + ' mm ' + (v ? 'pločio' : 'aukščio') + ' — per siaura, patikrinkite dydžius');
      walk(q, cr, lvl + 1, path + '.' + i); p += s;
      if (i < k - 1) {
        rec.divs = rec.divs || []; rec.divs.push({ i:i, at:r1(p), T:T, adj:false, id:'' });
        var did = String((n.dids && n.dids[i]) || id + '_' + i), dv = v ? 'part' : (n.divs && n.divs[i]) === 'adj' || (!(n.divs && n.divs[i]) && div === 'adj') ? 'adj' : 'fix';   // a divider's own id (its joints keep their settings when another is added) and type
        rec.divs[i].id = (v ? 'isp' : 'isd') + did; rec.divs[i].adj = !v && dv === 'adj';
        if (v) inner.push({ id:'sp' + did, kind:'part', x:p + T / 2, z0:r.z0, z1:r.z1, T:T === t ? '' : T });
        else inner.push({ id:'sd' + did, kind:'shelf', z:p, x0:r.x0, x1:r.x1, adj:dv === 'adj', T:T === t ? '' : T });
        p += T;
      }
    });
  };
  walk(bx.space, { x0:cav[0][0], x1:cav[0][1], z0:cav[2][0], z1:cav[2][1] }, 0, 'r');
  return { inner:inner, fronts:fronts, nodes:nodes, rails:rails, warn:warn, vars:V };
}
function buildBox(c, idx, projName) {'''

PATCHES = [
    ('engine', 'function buildBox(c, idx, projName) {', COMPILER),
    # the tree, once the cavity is known; partitions may stand between two shelves
    ('engine',
     "  var parts = bx.inner.filter(function (q) { return q && q.kind === 'part'; }).slice().sort(function (a, b) { return (+a.x || 0) - (+b.x || 0); });",
     "  var spc = bx.space && typeof bx.space === 'object' ? spaceCompile(c, bx, cav, t) : null, innerL = spc ? spc.inner : bx.inner;   // spaces (docs/SPACES.md)\n"
     "  if (spc) { spc.warn.forEach(warnOnce); spc.rails.forEach(function (rl) { rl.y = (cav[1][0] + cav[1][1]) / 2; hw.push({ item:'Pakabos vamzdis L=' + Math.round(rl.x1 - rl.x0 - 4), qty:1, unit:'vnt.' }, { item:'Pakabos vamzdžio laikikliai', qty:2, unit:'vnt.' }); }); }\n"
     "  var parts = innerL.filter(function (q) { return q && q.kind === 'part'; }).slice().sort(function (a, b) { return (+a.x || 0) - (+b.x || 0); });"),
    ('engine',
     "    var lo = partB.length ? partB[partB.length - 1].ext[0][1] : cav[0][0];\n"
     "    if (x0 < lo + 50 || x0 + T > cav[0][1] - 50) {",
     "    var pz = +q.z1 > +q.z0 ? [Math.max(cav[2][0], +q.z0), Math.min(cav[2][1], +q.z1)] : cav[2].slice();   // between two shelves (spaces), else bottom to top\n"
     "    var near = partB.some(function (p) { return p.ext[2][0] < pz[1] - 0.5 && p.ext[2][1] > pz[0] + 0.5 && x0 < p.ext[0][1] + 50 && x0 + T > p.ext[0][0] - 50; });\n"
     "    if (near || x0 < cav[0][0] + 50 || x0 + T > cav[0][1] - 50) {"),
    ('engine',
     "role:'PERTVARA', kind:'part', lt:'pertvara ' + (partB.length + 1), nr:partB.length + 1, ext:[[x0, x0 + T], cav[1].slice(), cav[2].slice()] };",
     "role:'PERTVARA', kind:'part', lt:'pertvara ' + (partB.length + 1), nr:partB.length + 1, ext:[[x0, x0 + T], cav[1].slice(), pz] };"),
    # compartments (old shelves and fronts by number): between the full-height partitions only
    ('engine',
     "partB.forEach(function (p) { comp.push([lo, p.ext[0][0]]); lo = p.ext[0][1]; });",
     "partB.forEach(function (p) { if (p.ext[2][0] > cav[2][0] + 0.5 || p.ext[2][1] < cav[2][1] - 0.5) return; comp.push([lo, p.ext[0][0]]); lo = p.ext[0][1]; });"),
    # shelves: between any two vertical boards (x0 / x1); too close = overlapping in width and within 30 mm in height
    ('engine',
     "  bx.inner.filter(function (q) { return q && q.kind === 'shelf'; })",
     "  innerL.filter(function (q) { return q && q.kind === 'shelf'; })"),
    ('engine',
     "z = +q.z || 0, adj = !!q.adj, cx = comp[col];",
     "z = +q.z || 0, adj = !!q.adj, cx = comp[col];\n    if (+q.x1 > +q.x0) { cx = [+q.x0, +q.x1]; col = -1; }   // spaces: from board to board"),
    ('engine',
     "o2.kind === 'shelf' && o2.col === col && z < o2.ext[2][1] + 30",
     "o2.kind === 'shelf' && o2.ext[0][0] < cx[1] - 1 && o2.ext[0][1] > cx[0] + 1 && z < o2.ext[2][1] + 30"),
    # shelf pins: the vertical board at the shelf's height
    ('engine',
     "R.shelf.clearW && !q.thin; })[0];",
     "R.shelf.clearW && !q.thin && q.ext[2][0] <= S1.ext[2][0] + 0.5 && q.ext[2][1] >= S1.ext[2][1] - 0.5; })[0];"),
    # fronts on an opening given by its edges (spaces); the old ones by compartment and opening number as before
    ('engine',
     "  (bx.fronts || []).forEach(function (fr0, fi) {\n"
     "    var lbl = 'fasadai ' + (fi + 1), col = Math.min(comp.length - 1, Math.max(0, Math.floor(+fr0.col || 0))), lv = levelsOf(col);",
     "  (spc ? spc.fronts : bx.fronts || []).forEach(function (fr0, fi) {\n"
     "    var rq = fr0.rect; if (rq) { if (B.front) { warnOnce(fr0.lbl + ': priekio plokštė uždaro konstrukciją — išjunkite „priekis“, kad būtų angos durims / stalčiams'); return; }\n"
     "      var hAt = function (z, top) { return boards.filter(function (bd) { return bd.ax === 2 && !bd.adj && Math.abs(bd.ext[2][top ? 1 : 0] - z) < 0.5 && bd.ext[0][0] <= rq.x0 + 0.5 && bd.ext[0][1] >= rq.x1 - 0.5; })[0] || null; };\n"
     "      fr0 = Object.assign({ col:0, cell:0, span:1 }, fr0); }\n"
     "    var lbl = fr0.lbl || 'fasadai ' + (fi + 1), col = rq ? -1 - fi : Math.min(comp.length - 1, Math.max(0, Math.floor(+fr0.col || 0))), lv = rq ? [{ z1:rq.z0, bd:hAt(rq.z0, true) }, { z0:rq.z1, bd:hAt(rq.z1, false) }] : levelsOf(col);"),
    ('engine',
     "    var lo = lv[cell], hiL = lv[cell + span], zlo = lo.z1, zhi = hiL.z0, cx = comp[col], inset = !!fr0.inset;",
     "    var lo = lv[cell], hiL = lv[cell + span], zlo = lo.z1, zhi = hiL.z0, cx = rq ? [rq.x0, rq.x1] : comp[col], inset = !!fr0.inset;"),
    ('engine',
     "sh.adj && sh.col === col && sh.ext[2][0] < zhi",
     "sh.adj && (rq ? sh.ext[0][0] < cx[1] && sh.ext[0][1] > cx[0] : sh.col === col) && sh.ext[2][0] < zhi"),
    # hanging rails in the pictures (the 3-D view and the drawing draw r.visual.rails, as for a wardrobe)
    ('engine',
     "visual:{ doors:vDoors, drawers:vDrawers, plinth:null, hb:0 }, dims:{ W:W, H:H, D:D, t:t },",
     "visual:{ doors:vDoors, drawers:vDrawers, plinth:null, hb:0, rails:spc ? spc.rails : [] }, dims:{ W:W, H:H, D:D, t:t },"),
    # the tree's spaces and rails for the editor (src/ui/72-spaces.js)
    ('engine',
     "box:{ openings:openings,",
     "box:{ space:spc ? { nodes:spc.nodes, rails:spc.rails, vars:spc.vars } : null, openings:openings,"),
    # the editor checks a size / a variable with the engine's own reader (src/ui/72-spaces.js)
    ('engine', "buildBox:buildBox, underDeduct:underDeduct,", "buildBox:buildBox, spaceExpr:spaceExpr, spaceVars:spaceVars, underDeduct:underDeduct,"),
    # a thin outer board of a 3-D construction (under 12 mm: a fibreboard back, nailed) is named as a cabinet's fibreboard back is
    # (c.mat.hdf, else the default "HDF 3 mm"); before, a 3 mm back went to the part list under the 18 mm back / carcass board.
    # The back setting still counts when it names a thin board ("HDF balta 3 mm", "Plaušas balta").
    ('engine', "    place(p, oo, fr.U, fr.V, fr.n); p.mat = bd.id === 'back' ? mBack : mCarc;",
     "    place(p, oo, fr.U, fr.V, fr.n); p.mat = bd.thin ? boxThinMat(mat, bd.T, bd.id === 'back') : bd.id === 'back' ? mBack : mCarc;"),
    ('engine', "function buildBox(c, idx, projName) {",
     "function boxThinMat(mat, T, back) {\n"
     "  var thk = function (n) { var m = /(\\d+(?:[.,]\\d+)?)\\s*mm/i.exec(n || ''); return m ? parseFloat(m[1].replace(',', '.')) : 0; };\n"
     "  if (mat.hdf) return mat.hdf;\n"
     "  if (back && mat.back && (thk(mat.back) ? Math.abs(thk(mat.back) - T) <= 0.3 : /HDF|plau|MDF/i.test(mat.back))) return mat.back;\n"
     "  return (R.hdf && R.hdf.mat) || 'HDF 3 mm';\n"
     "}\n"
     "function buildBox(c, idx, projName) {"),
    # the joints of a 3-D construction are drilled after its fronts, and the shelf pins after the joints: the runner and hinge-plate marks sit where the fittings need
    # them, and the connectors move round them (8 mm steps, as round any other hole). Before, a mark that met a connector was
    # left out with a warning: e.g. the lowest drawer on a board that a side / partition stands on (cam housing 34 mm up, runner
    # line 37 mm up). test/engine/space_check.js, box_fronts_check.js
    ('engine', "  /* ---- joints: the board whose end meets another's face carries the edge bores */\n  var TYPE_LT = ",
     "  /* ---- joints: the board whose end meets another's face carries the edge bores. Drilled after the fronts (runJoints() below):\n"
     "     the runner and hinge-plate marks sit where the fittings need them, the connectors move round them */\n"
     "  var nJ = 0, runJoints = function () {\n  var TYPE_LT = "),
    ('engine', "  var nJ = 0;\n  contacts.forEach(function (ct) {\n    var P = ct.P, Q = ct.Q, key = 'b_' + boxPair",
     "  nJ = 0;\n  contacts.forEach(function (ct) {\n    var P = ct.P, Q = ct.Q, key = 'b_' + boxPair"),
    ('engine', "    seams.push({ key:key, side:'L', o:so, d:d3, w:w });\n  });\n\n  /* ---- adjustable shelves",
     "    seams.push({ key:key, side:'L', o:so, d:d3, w:w });\n  });\n  };\n\n  /* ---- adjustable shelves"),
    ('engine', "  /* ---- adjustable shelves: Ø5 pin holes in the boards at their ends */\n  boards.forEach(function (S1) {",
     "  /* ---- adjustable shelves: Ø5 pin holes in the boards at their ends. Drilled last (runPins() below): a pin moves round a connector */\n"
     "  var runPins = function () {\n  boards.forEach(function (S1) {"),
    ('engine', "    hw.push({ item:'Lentynų laikikliai', qty:4, unit:'vnt.' });\n  });\n  if (pinsN) warnOnce('lentynų laikiklių skylės pagal standartą — NEPATIKRINTA su SWOOD modeliu');\n",
     "    hw.push({ item:'Lentynų laikikliai', qty:4, unit:'vnt.' });\n  });\n  if (pinsN) warnOnce('lentynų laikiklių skylės pagal standartą — NEPATIKRINTA su SWOOD modeliu');\n  };\n"),
    ('engine', "  var frontParts = out.splice(0, out.length);\n  boards.forEach(function (bd) { out.push(bd.p); });",
     "  runJoints(); runPins();\n  var frontParts = out.splice(0, out.length);\n  boards.forEach(function (bd) { out.push(bd.p); });"),
    # a door's hinge plate keeps clear of the adjustable shelves beside it and of their support holes, as on the cabinets
    # (shelf_patches.py): the plate takes ±23 mm on the board, 18–62 mm behind the front edge, and its screw marks no other hole.
    # The hinge moves to the nearest free place (up to 200 mm, inside the door, the cups apart) and a note says so, as on the
    # cabinets (eng.hingeMovedShelf); none: it stays and the mark
    # that meets a hole is left out with a warning, as before
    ('engine', "        if (hinged && o.hinges && fits) {\n          var faD = hl ? cx[0] - dx : dx + dw - cx[1], hA = hingeApp(faD)",
     "        if (hinged && o.hinges && fits && hb) (function () {\n"
     "          var half = 23, sp2 = hr.plateSpacing / 2, yM = yF + back + hr.plateFromFront, face = faceAt(hb, hx);\n"
     "          var adjS = boards.filter(function (q) { return q.ax === 2 && q.adj && Math.min(Math.abs(q.ext[0][0] - hx), Math.abs(q.ext[0][1] - hx)) < R.shelf.clearW + 0.5; });\n"
     "          var shs = adjS.filter(function (q) { return q.ext[1][0] < yM + 25; }), pr = R.pins, pins = [];   /* the support holes come later (runPins): where they will be */\n"
     "          adjS.forEach(function (q) { var zc = q.ext[2][0] - pr.below, zs = [zc]; if (bx.pinRow) pinRowXs(zc, o).forEach(function (v) { zs.push(v); });\n"
     "            [q.ext[1][0] - shSb + shelfPinF(shSb), q.ext[1][1] - pr.fromBack].forEach(function (y) { zs.forEach(function (z) { pins.push({ z:z, dy:y - yM, r:pr.d / 2 }); }); }); });\n"
     "          var markOk = function (Z) { var l = loc(hb, [hx, yM, Z]); return !clashes(hb, fpFace(hb, face, l.x, l.y, R.post.markD, R.post.markDepth, false, null)); };\n"
     "          var ok = function (y) { var Z = z0 + y;\n"
     "            if (shs.some(function (q) { return Z + half > q.ext[2][0] - 1 && Z - half < q.ext[2][1] + 1; })) return false;\n"
     "            if (pins.some(function (g) { return g.dy > -19 - g.r - 1.5 && g.dy < 25 + g.r + 1.5 && Math.abs(g.z - Z) < half + g.r + 1.5; })) return false;\n"
     "            return markOk(Z - sp2) && markOk(Z + sp2); };\n"
     "          var lo = Math.max(hr.cupD / 2 + 3, zlo + clr - z0), hi = Math.min(FH - hr.cupD / 2 - 3, zhi - clr - z0), moved = false;\n"
     "          ys.forEach(function (y, q) {\n"
     "            if (ok(y)) return;\n"
     "            var fine = function (v) { return v >= lo - 0.01 && v <= hi + 0.01 && ys.every(function (w, r) { return r === q || Math.abs(w - v) >= hr.cupD + 3; }) && ok(v); };\n"
     "            for (var s = 0.5; s <= 200; s += 0.5) { if (fine(y - s)) { ys[q] = y - s; moved = true; return; } if (fine(y + s)) { ys[q] = y + s; moved = true; return; } }\n"
     "          });\n"
     "          if (moved) warnOnce(lbl + ': lankstas perkeltas, kad plokštelė nesikirstų su lentyna ar jos laikiklių skylėmis — patikrinkite');   /* as on the cabinets */\n"
     "        })();\n"
     "        if (hinged && o.hinges && fits) {\n          var faD = hl ? cx[0] - dx : dx + dw - cx[1], hA = hingeApp(faD)"),
]
