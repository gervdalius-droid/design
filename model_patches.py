# Free model (Dec 2026, docs/MODEL.md): a 3-D construction (c.kind 'box') drawn board by board in the 3-D view, as in a
# parametric CAD program. c.box.model = { items:[…] } replaces the construction's outer boards, spaces and inner boards:
# every item is one board, an axis-aligned slab whose six faces are formulas — numbers, W / H / D / t and the construction's
# own variables (c.box.vars), and other boards' faces (P3.z1 + 300). The engine (buildBox) then does what it does for every
# construction: joints where a board's edge meets another's face, edge banding on the free edges, shelf pins for an
# adjustable shelf, the CNC programs. Shapes on a board (a corner notch, a slant, a round corner, a cutout) are steps of
# their own, cut by the router as the sketch tool's outlines are.
#
#   item = { id:'P1', name, role:'side'|'bottom'|'top'|'shelf'|'part'|'back'|'front'|'other', ax:0|1|2 (the thickness axis:
#            x, y from the front, z up), T:'' (formula; '' = the construction's board), at:'lo'|'hi' (which face of the
#            thickness axis is given), a:{ x0, x1, y0, y1, z0, z1 } (formulas; empty = the construction's own face),
#            mat:'carc'|'fac'|'back', adj (a lying board on pins), hide,
#            ops:[{ id, k:'notch'|'slant'|'radius'|'cut', c:'00'|'10'|'11'|'01' (the corner: low/high along the board's
#            first and second axis), a, b (formulas: along those axes; radius: a), x, y, w, h (a cutout, from the low corner) }] }
# Constructions without c.box.model build exactly as before.

COMPILER = r'''/* ---- the free model (model_patches.py, docs/MODEL.md): boards whose faces are formulas */
function modelOn(c) { return !!(c && c.kind === 'box' && c.box && c.box.model && Array.isArray(c.box.model.items)); }
var MODEL_FACES = ['x0', 'x1', 'y0', 'y1', 'z0', 'z1'];
var MODEL_ROLE = { side:'SONAS', bottom:'DUGNAS', top:'VIRSUS', shelf:'LENTYNA', part:'PERTVARA', back:'NUGARA', front:'PRIEKIS', other:'PLOKSTE' };
/* a formula: numbers, + − × ÷, brackets, variables, and a board's face or size (P3.z1, P3.h) → { v } or { err } */
function modelExpr(s, V, ref) {
  s = String(s == null ? '' : s).replace(/,/g, '.').replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/×/g, '*').replace(/÷/g, '/'); var i = 0;
  if (!s) return { err:'tuščia' };
  var fail = function (m) { throw { msg:m }; };
  var expr = function () { var v = term(); while (s[i] === '+' || s[i] === '-') { var o = s[i++], w = term(); v = o === '+' ? v + w : v - w; } return v; };
  var term = function () { var v = unary(); while (s[i] === '*' || s[i] === '/') { var o = s[i++], w = unary(); if (o === '/' && w === 0) fail('dalyba iš nulio'); v = o === '*' ? v * w : v / w; } return v; };
  var unary = function () { if (s[i] === '-') { i++; return -unary(); } if (s[i] === '+') { i++; return unary(); } return atom(); };
  var atom = function () {
    if (s[i] === '(') { i++; var v = expr(); if (s[i] !== ')') fail('trūksta „)“'); i++; return v; }
    var m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (m) { i += m[0].length; return +m[0]; }
    m = /^([A-Za-z_]\w*)\.(x0|x1|y0|y1|z0|z1|w|d|h|t)\b/.exec(s.slice(i));
    if (m) { i += m[0].length; if (!ref) fail('nuoroda čia negalima'); return ref(m[1], m[2]); }
    m = /^[A-Za-z_]\w*/.exec(s.slice(i));
    if (m) { if (Object.prototype.hasOwnProperty.call(V, m[0])) { i += m[0].length; return V[m[0]]; } fail('nežinomas „' + m[0] + '“'); }
    fail('neaiški vieta: „' + s.slice(i, i + 6) + '“');
  };
  try { var v = expr(); if (i !== s.length) fail('neaiški vieta: „' + s.slice(i, i + 6) + '“'); return isFinite(v) ? { v:v } : { err:'ne skaičius' }; }
  catch (e) { return { err:(e && e.msg) || 'formulė neperskaitoma', cyc:!!(e && e.cyc) }; }
}
/* the model's items → the boards buildBox works with (ext: [[x0, x1], [y0, y1], [z0, z1]]), with what the 3-D editor shows */
function modelCompile(c, t) {
  var M = c.box.model, VV = spaceVars(c, t), V = VV.V, warn = [], S3 = [V.W, V.D, V.H], AX = 'xyz';
  VV.bad.forEach(function (n) { warn.push('modelio kintamasis „' + n + '“: neaiški formulė — laikoma 0'); });
  var items = M.items.filter(function (it) { return it && typeof it.id === 'string' && /^[A-Za-z_]\w*$/.test(it.id) && it.ax >= 0 && it.ax <= 2; });
  var byId = {}, val = {}, state = {}, bad = {}, info = {};
  items.forEach(function (it) { if (!byId[it.id]) byId[it.id] = it; });
  var thick = function (it) { if (it.T === '' || it.T == null) return t; var r = modelExpr(it.T, V, face); if (r.err || !(r.v > 0)) { bad[it.id + '.T'] = r.err || 'turi būti daugiau už 0'; return t; } return r.v; };
  var dflt = function (f) { var a = AX.indexOf(f[0]); return f[1] === '1' ? S3[a] : 0; };
  var ev = function (it, f) {
    var s = it.a && it.a[f]; if (s == null || String(s).trim() === '') return dflt(f);
    var r = modelExpr(s, V, face); if (r.err) { bad[it.id + '.' + f] = r.err; if (r.cyc) throw { msg:r.err, cyc:true }; return dflt(f); }
    return r.v;
  };
  function face(id, f) {
    var it = byId[id]; if (!it) throw { msg:'nėra plokštės „' + id + '“' };
    if (f === 'w' || f === 'd' || f === 'h') { var k2 = { w:'x', d:'y', h:'z' }[f]; return face(id, k2 + '1') - face(id, k2 + '0'); }
    if (f === 't') return thick(it);
    var k = id + '.' + f; if (Object.prototype.hasOwnProperty.call(val, k)) return val[k];
    if (state[k] === 1) throw { msg:'ratas: ' + k + ' remiasi pats savimi', cyc:true };
    state[k] = 1; var v;
    try {
      var ax = AX.indexOf(f[0]), hi = f[1] === '1';
      if (ax === +it.ax) { var T = thick(it), gHi = it.at === 'hi', g = ev(it, f[0] + (gHi ? '1' : '0')); v = hi === gHi ? g : g + (hi ? T : -T); }
      else v = ev(it, f);
    } catch (e) { state[k] = 0; throw e; }
    state[k] = 2; val[k] = v; return v;
  }
  var safe = function (id, f) { try { return face(id, f); } catch (e) { bad[id + '.' + f] = bad[id + '.' + f] || e.msg; val[id + '.' + f] = dflt(f); state[id + '.' + f] = 2; return val[id + '.' + f]; } };
  var boards = [], nr = 0, shSet = shelfSetSb(c), shSb = shSet == null ? R.shelf.setback : shSet;
  items.forEach(function (it) {
    if (byId[it.id] !== it) { warn.push(it.id + ': modelio plokštės vardas kartojasi — antroji praleista'); return; }
    var T = thick(it), e = [0, 1, 2].map(function (a) { return [safe(it.id, AX[a] + '0'), safe(it.id, AX[a] + '1')]; });
    var flip = [0, 1, 2].filter(function (a) { return e[a][1] < e[a][0] - 0.01; });
    e = e.map(function (r) { return [Math.min(r[0], r[1]), Math.max(r[0], r[1])].map(function (v) { return Math.round(v * 1000) / 1000; }); });
    var inf = info[it.id] = { ext:e, T:T, bad:{}, ops:{} };
    Object.keys(bad).forEach(function (k) { if (k.indexOf(it.id + '.') === 0) inf.bad[k.slice(it.id.length + 1)] = bad[k]; });
    var lt = it.id + (it.name ? ' „' + it.name + '“' : '');
    Object.keys(inf.bad).forEach(function (f) { warn.push(lt + ': formulė ' + (f === 'T' ? 't' : f) + ' netinka — ' + inf.bad[f] + '; imama ' + (f === 'T' ? num(t) : num(dflt(f))) + ' mm'); });
    if (flip.length) warn.push(lt + ': ' + flip.map(function (a) { return AX[a]; }).join(', ') + ' — modelio plokštės pradžia toliau už pabaigą, sukeista');
    if (it.hide) return;
    var small = [0, 1, 2].filter(function (a) { return a !== +it.ax && e[a][1] - e[a][0] < 20; });
    if (small.length) { warn.push(lt + ': ' + small.map(function (a) { return AX[a] + ' ' + num(Math.round((e[a][1] - e[a][0]) * 10) / 10); }).join(', ') + ' mm — modelio plokštė per maža, praleista'); inf.skip = true; return; }
    var ax = +it.ax, ext = e.map(function (r) { return r.slice(); }), adj = ax === 2 && !!it.adj;
    if (adj) { var cl = R.shelf.clearW / 2; ext[0] = [ext[0][0] + cl, ext[0][1] - cl]; ext[1] = [ext[1][0] + shSb, ext[1][1]]; }   // on pins: the clearance at the ends, set back as the cabinets' shelves
    nr++;
    boards.push({ id:'m' + it.id, mid:it.id, ax:ax, T:T, ext:ext, role:MODEL_ROLE[it.role] || MODEL_ROLE.other, kind:ax === 2 ? 'shelf' : ax === 0 ? 'part' : 'mback', adj:adj, col:-1,
      lt:lt, nr:nr, mnm:it.id + (it.name ? '_' + safeName(it.name).toUpperCase() : ''), mmat:it.mat === 'fac' || it.mat === 'back' ? it.mat : 'carc', mback:it.role === 'back', fOuter:it.role === 'side' || it.role === 'bottom' || it.role === 'top', thin:T < 12, item:it });
  });
  /* boards that go through each other */
  for (var i = 0; i < boards.length; i++) for (var j = i + 1; j < boards.length; j++) {
    var A = boards[i], B2 = boards[j], ov = [0, 1, 2].map(function (a) { return Math.min(A.ext[a][1], B2.ext[a][1]) - Math.max(A.ext[a][0], B2.ext[a][0]); });
    if (ov.every(function (d) { return d > 0.3; })) warn.push(A.mid + '/' + B2.mid + ': modelio plokštės kertasi (' + ov.map(function (d) { return num(Math.round(d * 10) / 10); }).join(' × ') + ' mm) — pataisykite ribas');
  }
  var outE = boards.filter(function (bd) { return [0, 1, 2].some(function (a) { return bd.ext[a][0] < -0.5 || bd.ext[a][1] > S3[a] + 0.5; }); });
  if (outE.length) warn.push(outE.map(function (bd) { return bd.mid; }).join(', ') + ': modelio plokštės išeina už gabarito ' + num(V.W) + ' × ' + num(V.H) + ' × ' + num(V.D) + ' — padidinkite matmenis (kambaryje spintelė užima gabaritą)');
  /* doors and drawers on openings (M.fronts): the opening's edges are formulas too (P1.x1 … P4.z0); what is behind it (the
     nearest board) is how deep the runners may go; the runner length, when not given, is the longest that fits */
  var fronts = [], finfo = [];
  (Array.isArray(M.fronts) ? M.fronts : []).forEach(function (f) {
    if (!f || typeof f.id !== 'string') return;
    var fb = {}, evF = function (k, d) { var s2 = f.a && f.a[k]; if (s2 == null || String(s2).trim() === '') return d;
      var r = modelExpr(s2, V, function (id, fc) { try { return face(id, fc); } catch (e) { throw { msg:e.msg }; } }); if (r.err) { fb[k] = r.err; return d; } return r.v; };
    var rect = { x0:evF('x0', 0), x1:evF('x1', S3[0]), z0:evF('z0', 0), z1:evF('z1', S3[2]) }, y = evF('y', 0), lt = f.id;
    Object.keys(rect).forEach(function (k) { rect[k] = Math.round(rect[k] * 1000) / 1000; });
    Object.keys(fb).forEach(function (k) { warn.push(lt + ': formulė ' + k + ' netinka — ' + fb[k]); });
    var fi = { id:f.id, rect:rect, y:y, bad:fb, kind:f.kind }; finfo.push(fi);
    if (f.hide) return;
    if (rect.x1 - rect.x0 < 60 || rect.z1 - rect.z0 < 60) { warn.push(lt + ': modelio anga per maža (' + num(Math.round(rect.x1 - rect.x0)) + ' × ' + num(Math.round(rect.z1 - rect.z0)) + ' mm) — fasadas praleistas'); fi.skip = true; return; }
    var yB = S3[1]; boards.forEach(function (bd) { if (bd.ext[1][0] > y + 1 && bd.ext[0][0] < rect.x1 - 1 && bd.ext[0][1] > rect.x0 + 1 && bd.ext[2][0] < rect.z1 - 1 && bd.ext[2][1] > rect.z0 + 1) yB = Math.min(yB, bd.ext[1][0]); });
    var kind = f.kind === 'drawers' ? 'drawers' : 'doors', hwN = f.hw || 'BLUM TANDEMBOX', rt = R.runner[hwN], ls = (rt && rt.lengths) || [270, 300, 350, 400, 450, 500, 550, 600, 650];
    var room = yB - y - (f.inset ? (+(c.cnc && c.cnc.facadeT) || 18) : 0), fit = ls.filter(function (L) { return L <= room - 5; });
    fronts.push({ rect:rect, kind:kind, lbl:lt, inset:!!f.inset, nDoors:Math.max(1, Math.min(2, Math.round(+f.nf || ((rect.x1 - rect.x0) > 600 ? 2 : 1)))), nDrawers:Math.max(1, Math.min(8, Math.round(+f.nf || 3))),
      hw:hwN, rail:+f.rail > 0 ? +f.rail : fit.length ? fit[fit.length - 1] : ls[0], hinge:f.hinge, hingeSide:f.hingeSide, y:y, yBack:yB, mid:f.id });
    fi.room = Math.round(room); fi.rail = fronts[fronts.length - 1].rail; fi.n = kind === 'drawers' ? fronts[fronts.length - 1].nDrawers : fronts[fronts.length - 1].nDoors;
  });
  return { boards:boards, fronts:fronts, warn:warn, info:{ items:info, fronts:finfo, vars:V, n:boards.length }, val:val };
}
/* a board's shape steps → its outline (the router cuts round it) and its cutouts, in the board's own axes (the two axes but
   its thickness, in order: the first one u, the second v; 0 at the board's low corner) */
function modelShape(bd, V, warn, val) {
  var it = bd.item, ops = Array.isArray(it.ops) ? it.ops : []; if (!ops.length) return null;
  var ip = [0, 1, 2].filter(function (a) { return a !== bd.ax; }), L1 = bd.ext[ip[0]][1] - bd.ext[ip[0]][0], L2 = bd.ext[ip[1]][1] - bd.ext[ip[1]][0];
  var ref = function (id, f) { var k = id + '.' + f; if (f === 'w' || f === 'd' || f === 'h') { var a = { w:'x', d:'y', h:'z' }[f]; return (val[id + '.' + a + '1'] || 0) - (val[id + '.' + a + '0'] || 0); }
    if (!Object.prototype.hasOwnProperty.call(val, k)) throw { msg:'nėra „' + k + '“' }; return val[k]; };
  var V2 = Object.assign({}, V, { L:L1, B:L2 });
  var ev = function (s) { var r = modelExpr(s, V2, ref); return r.err ? null : r.v; };
  var corner = {}, cuts = [], lt = bd.lt, okOps = {};
  ops.forEach(function (op, n) {
    if (!op || op.off) return; var tag = lt + ': forma #' + (n + 1) + ' (' + ({ notch:'išpjova kampe', slant:'nuožulnus kampas', radius:'apvalus kampas', cut:'išpjova viduje' }[op.k] || op.k) + ') — ';
    if (op.k === 'cut') {
      var x = ev(op.x), y = ev(op.y), w = ev(op.w), h = ev(op.h);
      if ([x, y, w, h].some(function (v) { return v == null; })) { warn.push(tag + 'formulė netinka'); return; }
      if (!(w >= 20 && h >= 20)) { warn.push(tag + 'per maža, mažiausiai 20 × 20 mm'); return; }
      if (x < 20 - 0.01 || y < 20 - 0.01 || x + w > L1 - 20 + 0.01 || y + h > L2 - 20 + 0.01) { warn.push(tag + 'per arti krašto ar už plokštės, palikite bent 20 mm'); return; }
      cuts.push([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); okOps[op.id] = 1; return;
    }
    var cc = /^[01][01]$/.test(op.c) ? op.c : '00', a = ev(op.a), b = op.k === 'radius' ? a : ev(op.b);
    if (a == null || b == null) { warn.push(tag + 'formulė netinka'); return; }
    if (!(a > 0.5 && b > 0.5) || a > L1 - 20 + 0.01 || b > L2 - 20 + 0.01) { warn.push(tag + 'dydis turi būti nuo 1 iki ' + num(Math.round(Math.min(L1, L2) - 20)) + ' mm, netaikoma'); return; }
    if (op.k === 'radius' && a < 8) { warn.push(tag + 'spindulys per mažas frezai, bent 8 mm'); return; }
    corner[cc] = { k:op.k, a:a, b:b }; okOps[op.id] = 1;
  });
  /* the outline, counter-clockwise from the low corner; every corner as it is cut */
  var pts = [];
  [['00', 0, 0], ['10', L1, 0], ['11', L1, L2], ['01', 0, L2]].forEach(function (q) {
    var k = q[0], cx = q[1], cy = q[2], sx = k[0] === '1' ? -1 : 1, sy = k[1] === '1' ? -1 : 1, P = function (u, v) { return [cx + sx * u, cy + sy * v]; }, o = corner[k];
    if (!o) { pts.push([cx, cy]); return; }
    var vFirst = k === '00' || k === '11';   // the edge that runs into this corner runs along v (00, 11) or along u (10, 01)
    var p0 = vFirst ? P(0, o.b) : P(o.a, 0), p1 = vFirst ? P(o.a, 0) : P(0, o.b);
    if (o.k === 'notch') { pts.push(p0, P(o.a, o.b), p1); return; }
    if (o.k === 'slant') { pts.push(p0, p1); return; }
    var C = P(o.a, o.a), a0 = Math.atan2(p0[1] - C[1], p0[0] - C[0]), a1 = Math.atan2(p1[1] - C[1], p1[0] - C[0]), da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    var nS = Math.max(6, Math.ceil(o.a * Math.abs(da) / 4));
    for (var s = 0; s <= nS; s++) { var an = a0 + da * s / nS; pts.push([C[0] + o.a * Math.cos(an), C[1] + o.a * Math.sin(an)]); }
  });
  return { outline:Object.keys(corner).length ? pts : null, cuts:cuts, ip:ip, ok:okOps };
}
'''

PATCHES = [
    # the compiler, before the construction's build
    ('engine', "function buildBox(c, idx, projName) {", COMPILER + "function buildBox(c, idx, projName) {"),
    ('engine', "            buildBox:buildBox, spaceExpr:spaceExpr,", "            buildBox:buildBox, modelOn:modelOn, modelExpr:modelExpr, modelCompile:modelCompile, MODEL_ROLE:MODEL_ROLE, spaceExpr:spaceExpr,"),
    # the model's boards instead of the outer boards, the spaces and the inner boards
    ('engine', "  var B = {}, boards = [];\n  BOX_IDS.forEach(function (id) {\n    var s = bx.boards[id], df = BOX_DEF[id]; if (!s.on) return;",
               "  var B = {}, boards = [], MDL = modelOn(c) ? modelCompile(c, t) : null;\n  BOX_IDS.forEach(function (id) {\n    var s = bx.boards[id], df = BOX_DEF[id]; if (!s.on || MDL) return;"),
    ('engine', "  if (!boards.length) { warn.push('nėra nė vienos plokštės — pridėkite plokštes'); return empty(); }",
               "  if (MDL) { MDL.warn.forEach(warnOnce); MDL.boards.forEach(function (bd) { boards.push(bd); });\n"
               "    if (!boards.length) { var e0 = empty(); e0.warnings = ['modelis tuščias — pridėkite plokštę įrankiu virš modelio']; e0.box.model = MDL.info; return e0; } }\n"
               "  if (!boards.length) { warn.push('nėra nė vienos plokštės — pridėkite plokštes'); return empty(); }"),
    ('engine', "  var covers = [];\n  boards.forEach(function (bd, i) { boards.forEach(function (q, k) {",
               "  var covers = [];\n  if (!MDL) {   // the model's boards come with their faces\n  boards.forEach(function (bd, i) { boards.forEach(function (q, k) {"),
    ('engine', "  }); }); });\n\n  /* ---- cavity, partitions, shelves */", "  }); }); });\n  }\n\n  /* ---- cavity, partitions, shelves */"),
    ('engine', "  var cav = [0, 1, 2].map(function (a) { var lo = 0, hi = S3[a];", "  var cav = MDL ? [[0, W], [0, D], [0, H]] : [0, 1, 2].map(function (a) { var lo = 0, hi = S3[a];"),
    ('engine', "  var spc = bx.space && typeof bx.space === 'object' ? spaceCompile(c, bx, cav, t) : null, innerL = spc ? spc.inner : bx.inner;",
               "  var spc = !MDL && bx.space && typeof bx.space === 'object' ? spaceCompile(c, bx, cav, t) : null, innerL = spc ? spc.inner : MDL ? [] : bx.inner;"),
    ('engine', "  (spc ? spc.fronts : bx.fronts || []).forEach(function (fr0, fi) {",
               "  (spc ? spc.fronts : MDL ? MDL.fronts : bx.fronts || []).forEach(function (fr0, fi) {\n    if (MDL) yF = fr0.y != null ? fr0.y : cav[1][0];   // a model's opening: its own front plane"),
    ('engine', "      var roomD = (B.back ? innerFace(B.back) : cav[1][1]) - yF - back;", "      var roomD = (MDL && fr0.yBack != null ? fr0.yBack : B.back ? innerFace(B.back) : cav[1][1]) - yF - back;"),
    ('engine', "      x0 = Lb ? (Lb.outer ? Lb.ext[0][0] + sideGapF", "      x0 = Lb ? (Lb.outer || Lb.fOuter ? Lb.ext[0][0] + sideGapF"),
    ('engine', "      x1 = Rb ? (Rb.outer ? Rb.ext[0][1] - sideGapF", "      x1 = Rb ? (Rb.outer || Rb.fOuter ? Rb.ext[0][1] - sideGapF"),
    ('engine', "      z0 = lo.bd ? (lo.bd.outer ? lo.bd.ext[2][0]", "      z0 = lo.bd ? (lo.bd.outer || lo.bd.fOuter ? lo.bd.ext[2][0]"),
    ('engine', "      z1 = hiL.bd ? (hiL.bd.outer ? hiL.bd.ext[2][1] - gapF", "      z1 = hiL.bd ? (hiL.bd.outer || hiL.bd.fOuter ? hiL.bd.ext[2][1] - gapF"),
    ('engine', "!(Lb && !Lb.outer && Rb && Rb.outer) ;", "!(Lb && !(Lb.outer || Lb.fOuter) && Rb && (Rb.outer || Rb.fOuter)) ;"),
    ('engine', "    var name = bd.kind ? bd.role + bd.nr : bd.role;", "    var name = bd.mnm || (bd.kind ? bd.role + bd.nr : bd.role);"),
    ('engine', "    place(p, oo, fr.U, fr.V, fr.n); p.mat = bd.thin ? boxThinMat(mat, bd.T, bd.id === 'back') : bd.id === 'back' ? mBack : mCarc;",
               "    place(p, oo, fr.U, fr.V, fr.n); p.mat = bd.thin ? boxThinMat(mat, bd.T, bd.id === 'back') : bd.id === 'back' ? mBack : mCarc;\n"
               "    if (bd.mmat) { p.mat = bd.mmat === 'fac' ? (mat.facade || mCarc) : bd.mmat === 'back' || bd.thin ? (bd.thin ? boxThinMat(mat, bd.T, true) : mBack) : mCarc; p.mid = bd.mid; }"),
    ('engine', "      if (touched || bd.id === 'back') return;", "      if (touched || bd.id === 'back' || bd.mback) return;"),
    ('engine', "      p.eb[ek[0]] = eCarc || 'KRAŠTAS';\n    });", "      p.eb[ek[0]] = (bd.mmat === 'fac' && ed.facade) || eCarc || 'KRAŠTAS';\n    });"),
    # shapes: the outline and the cutouts as the sketch tool's operations, before the user's own; holes where the router cuts
    ('engine', "  var skx = c.sketch || {}; out.forEach(function (p) { applySketch(p, skx[p.key], warn); });\n  /* ---- a rounded end (c.box.round",
               "  var skx = c.sketch || {}, mShape = {};\n"
               "  if (MDL) boards.forEach(function (bd) { if (!bd.mid) return; var sh = modelShape(bd, MDL.info.vars, warn, MDL.val); if (!sh) return; var p = bd.p, q = p.place, ax = bd.ax;\n"
               "    MDL.info.items[bd.mid].ops = sh.ok;\n"
               "    var toP = function (uv) { var pt = [0, 0, 0]; pt[sh.ip[0]] = bd.ext[sh.ip[0]][0] + uv[0]; pt[sh.ip[1]] = bd.ext[sh.ip[1]][0] + uv[1]; pt[ax] = q.o[ax];\n"
               "      var d = [pt[0] - q.o[0], pt[1] - q.o[1], pt[2] - q.o[2]]; return [Math.round((d[0] * q.u[0] + d[1] * q.u[1] + d[2] * q.u[2]) * 1000) / 1000, Math.round((d[0] * q.v[0] + d[1] * q.v[1] + d[2] * q.v[2]) * 1000) / 1000]; };\n"
               "    var list = [];\n"
               "    if (sh.outline) { var OL = sh.outline.map(toP); if (polyArea(OL) < 0) OL.reverse(); p.outline = OL; list.push({ id:'mdl_out', t:'poly', pts:OL, closed:true, op:'out', through:true, face:'A', mdl:true }); }\n"
               "    sh.cuts.forEach(function (cq, k) { var CP = cq.map(toP); if (polyArea(CP) < 0) CP.reverse(); list.push({ id:'mdl_cut' + k, t:'poly', pts:CP, closed:true, op:'in', through:true, face:'A', mdl:true }); });\n"
               "    mShape[p.key] = list;\n"
               "    var inPoly = function (P, x, y) { var c2 = false; for (var a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > y) !== (P[b][1] > y) && x < (P[b][0] - P[a][0]) * (y - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) c2 = !c2; return c2; };\n"
               "    var gone = function (x, y) { return (p.outline && !inPoly(p.outline, x, y)) || list.some(function (s2) { return s2.op === 'in' && inPoly(s2.pts, x, y); }); };\n"
               "    var lost = (p.holes || []).filter(function (h) { return h.x != null && gone(h.x, h.y); }).length + (p.edges || []).filter(function (e2) { var qq = e2.edge === 'y0' ? [e2.pos, 0.5] : e2.edge === 'y1' ? [e2.pos, p.W - 0.5] : e2.edge === 'x0' ? [0.5, e2.pos] : [p.L - 0.5, e2.pos]; return gone(qq[0], qq[1]); }).length;\n"
               "    if (lost) warnOnce(bd.lt + ': skylių, kurias forma nupjauna — ' + lost + '; pakeiskite formą arba jungtis');\n"
               "    p.note += '; forma: ' + (sh.outline ? 'kontūras frezuojamas' : '') + (sh.outline && sh.cuts.length ? ', ' : '') + (sh.cuts.length ? sh.cuts.length + ' išpjova(-os)' : '') + ' — nupjautą kraštą laminuokite rankomis';\n"
               "  });\n"
               "  out.forEach(function (p) { var ms = mShape[p.key]; applySketch(p, ms ? ms.concat(skx[p.key] || []) : skx[p.key], warn); });\n  /* ---- a rounded end (c.box.round"),
    ('engine', "    var rd = bx.round; if (!rd || (rd.side !== 'L' && rd.side !== 'R')) return;", "    var rd = bx.round; if (MDL || !rd || (rd.side !== 'L' && rd.side !== 'R')) return;"),
    ('engine', "  var ghosts = BOX_IDS.filter(function (id) { return !B[id]; })", "  var ghosts = BOX_IDS.filter(function (id) { return !B[id] && !MDL; })"),
    ('engine', "           box:{ space:spc ? { nodes:spc.nodes, rails:spc.rails, vars:spc.vars } : null,", "           box:{ model:MDL ? MDL.info : null, space:spc ? { nodes:spc.nodes, rails:spc.rails, vars:spc.vars } : null,"),
    ('engine', "inner:bd.inner ? bd.inner.id : null }; }),", "inner:bd.inner ? bd.inner.id : null, mid:bd.mid || null }; }),"),
]

# English for the model's warnings (in front of every other pair: these phrases are the model's own)
import json as _json
from grip_patches import GRIP_EN as _GEN
MODEL_EN = [
    ["modelis tuščias — pridėkite plokštę įrankiu virš modelio", "the model is empty — add a board with a tool over the model"],
    ["modelio kintamasis „", "model variable “"], ["“: neaiški formulė — laikoma 0", "”: formula not understood — taken as 0"], ["neaiški vieta: „“", "not understood at the end"],
    [": formulė t netinka — ", ": formula t does not work — "], [": formulė ", ": formula "], [" netinka — ", " does not work — "], ["; imama ", "; taken as "],
    ["ratas: ", "a loop: "], [" remiasi pats savimi", " depends on itself"], ["nėra plokštės „", "no board “"], ["nėra „", "no “"], ["nežinomas „", "unknown “"],
    ["neaiški vieta: „", "not understood at “"], ["trūksta „)“", "missing “)”"], ["dalyba iš nulio", "division by zero"], ["nuoroda čia negalima", "a reference is not allowed here"],
    ["ne skaičius", "not a number"], ["turi būti daugiau už 0", "must be over 0"], ["formulė neperskaitoma", "the formula cannot be read"],
    [" — modelio plokštės pradžia toliau už pabaigą, sukeista", " — the model board's start is past its end, swapped"],
    [" mm — modelio plokštė per maža, praleista", " mm — the model board is too small, left out"],
    [": modelio plokštės vardas kartojasi — antroji praleista", ": the model board's name is repeated — the second left out"],
    [": modelio plokštės kertasi (", ": the model boards go through each other ("], [" mm) — pataisykite ribas", " mm) — correct the faces"],
    [": modelio plokštės išeina už gabarito ", ": the model boards stick out of the size "], [" — padidinkite matmenis (kambaryje spintelė užima gabaritą)", " — make the size bigger (in the room the cabinet takes its size)"],
    [": forma #", ": shape #"], [" (išpjova kampe) — ", " (corner notch) — "], [" (nuožulnus kampas) — ", " (slanted corner) — "], [" (apvalus kampas) — ", " (round corner) — "], [" (išpjova viduje) — ", " (cutout) — "],
    ["formulė netinka", "the formula does not work"], ["per maža, mažiausiai 20 × 20 mm", "too small, at least 20 × 20 mm"], ["per arti krašto ar už plokštės, palikite bent 20 mm", "too near an edge or off the board, keep 20 mm"],
    ["dydis turi būti nuo 1 iki ", "the size must be 1 to "], [" mm, netaikoma", " mm, not applied"], ["spindulys per mažas frezai, bent 8 mm", "the radius is too small for the router, at least 8 mm"],
    [": skylių, kurias forma nupjauna — ", ": holes the shape cuts away — "], [": modelio anga per maža (", ": the model's opening is too small ("], [" mm) — fasadas praleistas", " mm) — no front put in"], ["; pakeiskite formą arba jungtis", "; change the shape or the joints"],
]
MODEL_EN = [[k.replace('“', '”').replace('„', '“'), v] for k, v in MODEL_EN]   # wTxt turns „ “ into “ ” before the pairs
PATCHES.append(('app', 'var WARN_EN = [' + _json.dumps(_GEN[0], ensure_ascii=False), 'var WARN_EN = [' + ', '.join(_json.dumps(p, ensure_ascii=False) for p in MODEL_EN) + ', ' + _json.dumps(_GEN[0], ensure_ascii=False)))
