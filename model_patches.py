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
      if (it.sl && ax === 2) { var G0 = slopeGeo(it); v = hi ? G0.zr[1] : G0.zr[0]; }
      else if (ax === +it.ax) { var T = thick(it), gHi = it.at === 'hi', g = ev(it, f[0] + (gHi ? '1' : '0')); v = hi === gHi ? g : g + (hi ? T : -T); }
      else v = ev(it, f);
    } catch (e) { state[k] = 0; throw e; }
    state[k] = 2; val[k] = v; return v;
  }
  /* a sloped board (it.sl = { k: the axis it is not tilted about … 0: front–back slope, 1: left–right; za, zb: the height of
     its top face at the start and the end of its span along the other axis }): its section in (s, z) */
  function slopeGeo(it) {
    if (it._g) return it._g;
    var k = it.sl.k === 1 ? 1 : 0, sA = k === 0 ? 1 : 0, T = thick(it), s0 = ev(it, AX[sA] + '0'), s1 = ev(it, AX[sA] + '1');
    var evz = function (q) { var x = it.sl[q]; if (x == null || String(x).trim() === '') return S3[2]; var r = modelExpr(x, V, face); if (r.err) { bad[it.id + '.' + q] = r.err; if (r.cyc) throw { msg:r.err, cyc:true }; return S3[2]; } return r.v; };
    var za = evz('za'), zb = evz('zb'), len = Math.hypot(s1 - s0, zb - za) || 1, d = [(s1 - s0) / len, (zb - za) / len], nU = [-d[1], d[0]];
    if (nU[1] < 0) nU = [-nU[0], -nU[1]];
    /* its ends are cut square: shorten it so that no corner leaves its span [s0, s1] (the top face stays on the line za → zb) */
    var cut = nU[0] * T / (d[0] || 1), ta = Math.max(0, cut), tb = Math.min(len, len + cut); if (tb - ta < 1) tb = ta + 1;
    var A = [s0 + d[0] * ta, za + d[1] * ta], B = [s0 + d[0] * tb, za + d[1] * tb]; len = tb - ta;
    var C = [B[0] - T * nU[0], B[1] - T * nU[1]], D2 = [A[0] - T * nU[0], A[1] - T * nU[1]], zs = [A[1], B[1], C[1], D2[1]], ss = [A[0], B[0], C[0], D2[0]];
    return (it._g = { k:k, s:sA, A:A, B:B, d:d, nU:nU, len:len, T:T, zr:[Math.min.apply(null, zs), Math.max.apply(null, zs)], sr:[Math.min.apply(null, ss), Math.max.apply(null, ss)],
      ang:Math.round(Math.atan2(Math.abs(zb - za), Math.abs(s1 - s0)) * 1800 / Math.PI) / 10 });
  }
  var safe = function (id, f) { try { return face(id, f); } catch (e) { bad[id + '.' + f] = bad[id + '.' + f] || e.msg; val[id + '.' + f] = dflt(f); state[id + '.' + f] = 2; return val[id + '.' + f]; } };
  var boards = [], nr = 0, shSet = shelfSetSb(c), shSb = shSet == null ? R.shelf.setback : shSet;
  items.forEach(function (it) { delete it._g; });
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
    if (it.sl) {   // tilted: its own section, no axis of its own
      var G;
      try { G = slopeGeo(it); } catch (er) { warn.push(lt + ': nuožulni plokštė — ' + er.msg); inf.skip = true; return; }
      ['za', 'zb'].forEach(function (q) { if (bad[it.id + '.' + q]) { inf.bad[q] = bad[it.id + '.' + q]; warn.push(lt + ': formulė ' + q + ' netinka — ' + inf.bad[q] + '; imama ' + num(S3[2]) + ' mm'); } });
      var kE = e[G.k]; inf.slope = { k:G.k, len:Math.round(G.len * 10) / 10, ang:G.ang, A:G.A, B:G.B, nU:G.nU, T:G.T };
      if (G.len < 20 || kE[1] - kE[0] < 20) { warn.push(lt + ': nuožulni plokštė per maža — praleista'); inf.skip = true; return; }
      var extS = [0, 0, 0]; extS[G.k] = kE.slice(); extS[G.s] = G.sr.slice(); extS[2] = G.zr.slice(); inf.ext = extS;
      nr++;
      boards.push({ id:'m' + it.id, mid:it.id, ax:-1, sl:Object.assign({ k0:kE[0], k1:kE[1] }, G), T:G.T, ext:extS, role:MODEL_ROLE[it.role] || MODEL_ROLE.other, kind:'slope', col:-1,
        lt:lt, nr:nr, mnm:it.id + (it.name ? '_' + safeName(it.name).toUpperCase() : ''), mmat:it.mat === 'fac' || it.mat === 'back' ? it.mat : 'carc', thin:G.T < 12, item:it });
      return;
    }
    var ax = +it.ax, ext = e.map(function (r) { return r.slice(); }), adj = ax === 2 && !!it.adj;
    if (adj) { var cl = R.shelf.clearW / 2; ext[0] = [ext[0][0] + cl, ext[0][1] - cl]; ext[1] = [ext[1][0] + shSb, ext[1][1]]; }   // on pins: the clearance at the ends, set back as the cabinets' shelves
    nr++;
    boards.push({ id:'m' + it.id, mid:it.id, ax:ax, T:T, ext:ext, role:MODEL_ROLE[it.role] || MODEL_ROLE.other, kind:ax === 2 ? 'shelf' : ax === 0 ? 'part' : 'mback', adj:adj, col:-1,
      lt:lt, nr:nr, mnm:it.id + (it.name ? '_' + safeName(it.name).toUpperCase() : ''), mmat:it.mat === 'fac' || it.mat === 'back' ? it.mat : 'carc', mback:it.role === 'back', fOuter:it.role === 'side' || it.role === 'bottom' || it.role === 'top', thin:T < 12, item:it });
  });
  /* boards that go through each other */
  for (var i = 0; i < boards.length; i++) for (var j = i + 1; j < boards.length; j++) {
    if (boards[i].sl || boards[j].sl) continue;   // a tilted board's box is not its shape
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
  var slopes = {}; boards.forEach(function (bd) { if (bd.sl) slopes[bd.mid] = bd.sl; });
  return { boards:boards, fronts:fronts, warn:warn, info:{ items:info, fronts:finfo, vars:V, n:boards.length }, val:val, slopes:slopes };
}
/* a board's shape steps → its outline (the router cuts round it) and its cutouts, in the board's own axes (the two axes but
   its thickness, in order: the first one u, the second v; 0 at the board's low corner) */
function modelShape(bd, V, warn, val, slopes) {
  var it = bd.item, ops = Array.isArray(it.ops) ? it.ops : []; if (!ops.length || bd.sl) return null;
  var ip = [0, 1, 2].filter(function (a) { return a !== bd.ax; }), L1 = bd.ext[ip[0]][1] - bd.ext[ip[0]][0], L2 = bd.ext[ip[1]][1] - bd.ext[ip[1]][0];
  var ref = function (id, f) { var k = id + '.' + f; if (f === 'w' || f === 'd' || f === 'h') { var a = { w:'x', d:'y', h:'z' }[f]; return (val[id + '.' + a + '1'] || 0) - (val[id + '.' + a + '0'] || 0); }
    if (!Object.prototype.hasOwnProperty.call(val, k)) throw { msg:'nėra „' + k + '“' }; return val[k]; };
  var V2 = Object.assign({}, V, { L:L1, B:L2 });
  var ev = function (s) { var r = modelExpr(s, V2, ref); return r.err ? null : r.v; };
  var corner = {}, cuts = [], clips = [], lt = bd.lt, okOps = {};
  ops.forEach(function (op, n) {
    if (!op || op.off) return; var tag = lt + ': forma #' + (n + 1) + ' (' + ({ notch:'išpjova kampe', slant:'nuožulnus kampas', radius:'apvalus kampas', cut:'išpjova viduje', clip:'pagal nuožulnią' }[op.k] || op.k) + ') — ';
    if (op.k === 'clip') {   // cut along a sloped board (its top face: this board reaches up to its top, it sits between; its bottom face: it rests on this board)
      var G = slopes && slopes[op.ref]; if (!G) { warn.push(tag + 'nuožulnios plokštės „' + (op.ref || '') + '“ nėra'); return; }
      var off = op.f === 'bottom' ? G.T : 0, P0 = [G.A[0] - off * G.nU[0], G.A[1] - off * G.nU[1]], e0 = bd.ext[ip[0]][0], e1 = bd.ext[ip[1]][0];
      if (ip[1] !== 2) { warn.push(tag + 'gulsčios plokštės pagal nuožulnią nenukerpamos'); return; }
      if (ip[0] === G.s) clips.push({ a:G.nU[0], b:G.nU[1], c:G.nU[0] * (P0[0] - e0) + G.nU[1] * (P0[1] - e1) });   // in the slope's own plane: along the line
      else if (bd.ax === G.s && Math.abs(G.d[0]) > 1e-9) {   // across it: level, at the lower of its two faces
        var zl = function (x) { return P0[1] + (x - P0[0]) * G.d[1] / G.d[0]; }, zc = Math.min(zl(bd.ext[G.s][0]), zl(bd.ext[G.s][1]));
        clips.push({ a:0, b:1, c:zc - e1 });
      } else { warn.push(tag + 'ši plokštė nekerta nuožulnios'); return; }
      okOps[op.id] = 1; return;
    }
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
  /* cut along sloped boards: keep a·u + b·v ≤ c (Sutherland–Hodgman) */
  clips.forEach(function (h) {
    var inn = function (q) { return h.a * q[0] + h.b * q[1] <= h.c + 1e-9; }, cut = function (p1, p2) { var f1 = h.a * p1[0] + h.b * p1[1] - h.c, f2 = h.a * p2[0] + h.b * p2[1] - h.c, t = f1 / (f1 - f2); return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t]; }, o2 = [];
    for (var i = 0; i < pts.length; i++) { var cP = pts[i], pP = pts[(i + pts.length - 1) % pts.length], ci = inn(cP), pi = inn(pP);
      if (ci) { if (!pi) o2.push(cut(pP, cP)); o2.push(cP); } else if (pi) o2.push(cut(pP, cP)); }
    pts = o2.filter(function (q, k) { var r = o2[(k + 1) % o2.length]; return Math.hypot(r[0] - q[0], r[1] - q[1]) > 0.01; });
  });
  if (clips.length && pts.length < 3) { warn.push(lt + ': nukirpus pagal nuožulnią nieko neliko — patikrinkite'); return { outline:null, cuts:cuts, ip:ip, ok:{} }; }
  var area = 0; for (var q = 0; q < pts.length; q++) { var r2 = pts[(q + 1) % pts.length]; area += pts[q][0] * r2[1] - r2[0] * pts[q][1]; }
  var changed = Object.keys(corner).length || Math.abs(area / 2 - L1 * L2) > 1;
  return { outline:changed ? pts : null, cuts:cuts, ip:ip, ok:okOps };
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
               "  if (MDL) boards.forEach(function (bd) { if (!bd.mid) return; var sh = modelShape(bd, MDL.info.vars, warn, MDL.val, MDL.slopes); if (!sh) return; var p = bd.p, q = p.place, ax = bd.ax;\n"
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
    [": skylių, kurias forma nupjauna — ", ": holes the shape cuts away — "], [": nuožulni plokštė — ", ": sloped board — "], [": nuožulni plokštė per maža — praleista", ": the sloped board is too small — left out"],
    [" (pagal nuožulnią) — ", " (along a sloped board) — "], ["nuožulnios plokštės „", "sloped board “"], ["“ nėra", "” not found"], ["gulsčios plokštės pagal nuožulnią nenukerpamos", "a lying board is not cut along a sloped one"], ["ši plokštė nekerta nuožulnios", "this board does not meet the sloped one"],
    [": nukirpus pagal nuožulnią nieko neliko — patikrinkite", ": nothing is left after the cut along the sloped board — check"], [": nuožulni plokštė remiasi į kraštą — jungtis negręžiama, tvirtinkite kampuočiais", ": the sloped board rests on an edge — no joint drilled, fix it with brackets"], [": nuožulnios plokštės galas — jungtis negręžiama, tvirtinkite kampuočiais", ": the end of the sloped board — no joint drilled, fix it with brackets"], [": kertasi su nuožulnia plokšte — pridėkite formą „pagal nuožulnią“", ": goes through the sloped board — add the shape “along a sloped board”"], [": modelio anga per maža (", ": the model's opening is too small ("], [" mm) — fasadas praleistas", " mm) — no front put in"], ["; pakeiskite formą arba jungtis", "; change the shape or the joints"],
]
MODEL_EN = [[k.replace('“', '”').replace('„', '“'), v] for k, v in MODEL_EN]   # wTxt turns „ “ into “ ” before the pairs
PATCHES.append(('app', 'var WARN_EN = [' + _json.dumps(_GEN[0], ensure_ascii=False), 'var WARN_EN = [' + ', '.join(_json.dumps(p, ensure_ascii=False) for p in MODEL_EN) + ', ' + _json.dumps(_GEN[0], ensure_ascii=False)))

# a sloped board in buildBox: its panel, no generic contacts (its box is not its shape), its joints along the slope, its edge, its note
SLOPE_PANEL = r"""    if (bd.sl) {   // a sloped board (model_patches.py): its length along the slope, its width along its axis, face A its top
      var G = bd.sl, U3 = [0, 0, 0], N3 = [0, 0, 0], K3 = [0, 0, 0], O3 = [0, 0, 0];
      U3[G.s] = G.d[0]; U3[2] = G.d[1]; N3[G.s] = G.nU[0]; N3[2] = G.nU[1]; K3[G.k] = 1; O3[G.s] = G.A[0]; O3[2] = G.A[1]; O3[G.k] = G.k0;
      var pS = panel(nm(bd.mnm), bd.role, Math.round(G.len * 10) / 10, G.k1 - G.k0, bd.T, ''); place(pS, O3, U3, K3, N3);
      pS.mat = bd.mmat === 'fac' ? (mat.facade || mCarc) : bd.mmat === 'back' || bd.thin ? (bd.thin ? boxThinMat(mat, bd.T, true) : mBack) : mCarc; pS.mid = bd.mid; pS.slope = { ang:G.ang, k:G.k };
      bd.p = pS; bd.fr = null; bd.o = O3; bd.camFace = 'A'; bd.occ = [];
      return;
    }
"""
SLOPE_JOINTS = r"""  /* a sloped board (model_patches.py): its ends along its axis meet the faces of the boards that stand across that axis — the
     seam runs along the slope; edge bores in its end edge, the face holes in the other board */
  boards.forEach(function (P) { if (!P.sl) return; var G = P.sl;
    boards.forEach(function (Q) {
      if (Q.sl || Q.ax !== G.k) return;
      var dir = Math.abs(G.k1 - Q.ext[G.k][0]) < 0.01 ? 1 : Math.abs(G.k0 - Q.ext[G.k][1]) < 0.01 ? -1 : 0; if (!dir) return;
      var M0 = [G.A[0] - G.nU[0] * P.T / 2, G.A[1] - G.nU[1] * P.T / 2], t0 = 0, t1 = G.len;
      [[G.s, 0], [2, 1]].forEach(function (q) { var a = q[0], i = q[1], lo = Q.ext[a][0] + 0.5, hi = Q.ext[a][1] - 0.5, dd = G.d[i], m = M0[i];
        if (Math.abs(dd) < 1e-9) { if (m < lo || m > hi) { t0 = 1; t1 = 0; } return; }
        var ta = (lo - m) / dd, tb = (hi - m) / dd; if (ta > tb) { var x = ta; ta = tb; tb = x; } t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); });
      var w = t1 - t0; if (w < 30) return;
      var key = 'b_' + boxPair(P.id, Q.id), label = cap(P.lt) + ' – ' + Q.lt;
      if (P.thin || Q.thin) { var th = P.thin ? P : Q; if (!seenThin[th.id]) { seenThin[th.id] = 1; warnOnce(cap(th.lt) + ' ' + num(th.T) + ' mm: plona plokštė — jungčių negręžiama, tvirtinama vinimis / kabėmis'); } return; }
      var res = resolveBox(J[key] || {}, w, label, false, Math.min(P.T, Q.T)), plane = dir > 0 ? Q.ext[G.k][0] : Q.ext[G.k][1], qFace = faceAt(Q, plane), edgeK = dir > 0 ? 'y1' : 'y0';
      var at3 = function (tt) { var pt = [0, 0, 0]; pt[G.s] = M0[0] + G.d[0] * tt; pt[2] = M0[1] + G.d[1] * tt; pt[G.k] = plane; return pt; };
      var addE = function (a, d, depth) { edge(P.p, edgeK, Math.round((t0 + a) * 1000) / 1000, d, depth); P.occ.push(fpEdge(P, edgeK, t0 + a, d, Math.min(depth, R.post.edgeMaxZ), key)); };
      var addF = function (a, d, depth, thr) { var l = loc(Q, at3(t0 + a)); hole(Q.p, qFace, l.x, l.y, d, depth, thr ? { through:true } : null); Q.occ.push(fpFace(Q, qFace, l.x, l.y, d, depth, !!thr, key)); };
      if (res.type === 'cam') {
        res.pos.forEach(function (a) { var ce = cm.cam.fromEdge; hole(P.p, P.camFace, t0 + a, edgeK === 'y0' ? ce : P.p.W - ce, cm.cam.d, cm.cam.depth); addE(a, cm.bolt.d, cm.bolt.depthEdge); addF(a, cm.bolt.d, cm.bolt.depthFace); });
        res.dowels.forEach(function (a) { addE(a, cm.dowel.d, cm.dowel.depthEdge); addF(a, cm.dowel.d, cm.dowel.depthFace); });
      } else if (res.type === 'dowel') res.pos.forEach(function (a) { addE(a, cm.dowel.d, cm.dowel.depthEdge); addF(a, cm.dowel.d, cm.dowel.depthFace); });
      else res.pos.forEach(function (a) { addE(a, cf.pilot.d, cf.pilot.depth); addF(a, cf.d, 0, true); });
      nJ++;
      var sd = { type:res.type, pos:res.pos.slice(), dowels:res.dowels.slice(), n:res.n, e:res.e, manual:res.cust, custom:!!(J[key] && (J[key].type || J[key].n || J[key].e || J[key].pos)),
                 defPos:res.base.pos.slice(), defN:res.base.n, defE:Math.round(res.base.e * 10) / 10, minGap:res.minGap, minEdge:res.minEdge };
      jointsInfo.push(Object.assign({ key:key, label:label, dflt:res.dfl, w:w, single:true, split:false, box:{ P:P.id, Q:Q.id } }, sd, { sides:{ L:sd, R:sd } }));
      var d3 = [0, 0, 0]; d3[G.s] = G.d[0]; d3[2] = G.d[1]; seams.push({ key:key, side:'L', o:at3(t0), d:d3, w:w });
    });
    /* the boards it crosses (by its real section, not its box): one cut by its bottom face rests on it — no joint the machine
       can drill (the bores would be at an angle); one not cut along it goes through it */
    var sec = [G.A, G.B, [G.B[0] - G.nU[0] * P.T, G.B[1] - G.nU[1] * P.T], [G.A[0] - G.nU[0] * P.T, G.A[1] - G.nU[1] * P.T]];
    boards.forEach(function (Q) { if (Q.sl || Math.min(G.k1, Q.ext[G.k][1]) - Math.max(G.k0, Q.ext[G.k][0]) < 0.5) return;
      if (Q.ax === G.s && !Q.thin && (Math.abs(G.sr[1] - Q.ext[G.s][0]) < 0.6 || Math.abs(G.sr[0] - Q.ext[G.s][1]) < 0.6) && Math.min(G.zr[1], Q.ext[2][1]) - Math.max(G.zr[0], Q.ext[2][0]) > 0.5) {
        warnOnce(cap(P.lt) + ' – ' + Q.lt + ': nuožulnios plokštės galas — jungtis negręžiama, tvirtinkite kampuočiais'); return; }
      var cl = Q.item && (Q.item.ops || []).filter(function (o) { return o.k === 'clip' && o.ref === P.mid && !o.off; })[0];
      if (cl && cl.f === 'bottom') { warnOnce(cap(P.lt) + ' – ' + Q.lt + ': nuožulni plokštė remiasi į kraštą — jungtis negręžiama, tvirtinkite kampuočiais'); return; }
      if (cl) return;
      var r = [[Q.ext[G.s][0] + 0.5, Q.ext[2][0] + 0.5], [Q.ext[G.s][1] - 0.5, Q.ext[2][0] + 0.5], [Q.ext[G.s][1] - 0.5, Q.ext[2][1] - 0.5], [Q.ext[G.s][0] + 0.5, Q.ext[2][1] - 0.5]];
      var sep = [[1, 0], [0, 1], G.d, G.nU].some(function (n) { var pa = sec.map(function (q) { return q[0] * n[0] + q[1] * n[1]; }), pb = r.map(function (q) { return q[0] * n[0] + q[1] * n[1]; });
        return Math.max.apply(null, pa) <= Math.min.apply(null, pb) || Math.max.apply(null, pb) <= Math.min.apply(null, pa); });
      if (!sep) warnOnce(cap(P.lt) + ' – ' + Q.lt + ': kertasi su nuožulnia plokšte — pridėkite formą „pagal nuožulnią“');
    });
  });
"""
PATCHES += [
    ('engine', "    var sg = bd.outer ? (bd.hi ? -1 : 1) : 1, fr = boxFrame(bd.ax, sg), e = bd.ext;", SLOPE_PANEL + "    var sg = bd.outer ? (bd.hi ? -1 : 1) : 1, fr = boxFrame(bd.ax, sg), e = bd.ext;"),
    ('engine', "  boards.forEach(function (P) { boards.forEach(function (Q) {\n    if (P === Q) return;", "  boards.forEach(function (P) { boards.forEach(function (Q) {\n    if (P === Q || P.sl || Q.sl) return;"),
    ('engine', "    seams.push({ key:key, side:'L', o:so, d:d3, w:w });\n  });\n  };\n", "    seams.push({ key:key, side:'L', o:so, d:d3, w:w });\n  });\n" + SLOPE_JOINTS + "  };\n"),
    ('engine', "    var p = bd.p, fr = bd.fr;\n", "    var p = bd.p, fr = bd.fr;\n    if (bd.sl) { p.eb[bd.sl.k === 0 ? 'x0' : 'y0'] = (bd.mmat === 'fac' && ed.facade) || eCarc || 'KRAŠTAS'; return; }   // a sloped board: its front edge\n"),
    ('engine', "    var p = bd.p, q = p.place, ax = function (v)", "    if (bd.sl) { bd.p.note = 'viršutinė pusė viršuje, nuožulni ' + num(bd.sl.ang) + '°, X — išilgai nuolydžio'; return; }\n    var p = bd.p, q = p.place, ax = function (v)"),
]
