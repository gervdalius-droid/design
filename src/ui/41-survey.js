/* 41-survey.js — the measured room (Išdėstymas): the walls as they really are, for built-in furniture.
   Each wall keeps its nominal length (layout.walls[k].len — the floor length, what the cabinets are placed along) and,
   optionally, what was measured on site (layout.walls[k].m):
     ang        the inside angle at the wall's start corner (between the previous wall and this one), ° — 90 by default
     lenM, zM   its length at a middle height zM (1200 by default)        lenT  its length at the ceiling
     side       where the extra (or missing) length is: 'L' the start corner, 'R' the end corner, 'LR' half each
     hS, hE     the ceiling height at the start / end (layout.roomH by default)
     fS, fE     the floor at the start / end, + higher than the reference (0)
     pS, pE     out of plumb at the start / end: how far the wall at the ceiling stands into the room (+) or away (−) from its foot
   and layout.obst: obstacles in front of the walls — { id, type, wall, x, w, z, h, d } (x along the wall, z up, d out from it).
   room.js (DBRoom) calls in here from a few build patches (blum_patches.py ROOM_PATCHES): the wall's angle in geo(), the drawing
   of the measured outline in the elevation, the obstacles in the plan, the 3-D and the wall sheet, the checks, and this panel. */
var DBRoomM = window.DBRoomM = (function () {
  var OB = {
    beam:  { lt:'Sija', en:'Beam', w:0, h:200, d:250, top:true },
    box:   { lt:'Boksas (dėžė)', en:'Boxing', w:200, h:0, d:200 },
    pipe:  { lt:'Vamzdis (stovas)', en:'Pipe (riser)', w:60, h:0, d:60 },
    column:{ lt:'Kolona', en:'Column', w:300, h:0, d:300 },
    rad:   { lt:'Radiatorius', en:'Radiator', w:800, h:550, d:110, z:150 },
    other: { lt:'Kita kliūtis', en:'Other obstacle', w:300, h:300, d:200, z:0 }
  };
  var n = function (v) { if (v == null || v === '') return null; var x = +String(v).replace(',', '.').replace(/\s/g, ''); return isFinite(x) ? x : null; };
  var r1 = function (v) { return Math.round(v * 10) / 10; }, fm = function (v) { return String(r1(v)).replace('.', ','); };
  function roomH(L) { return +L.roomH > 0 ? +L.roomH : 2600; }
  function obsOf(L) { return L && Array.isArray(L.obst) ? L.obst : []; }
  /* the measured values of wall wi with their defaults */
  /* a wall drawn as a sketch (42-wallsketch.js): m.poly = [[x, z], …] — its outline in its own coordinates (x along it from its
     start at the floor, z up). Where it is there, the wall's sizes are read from it. */
  function polyOf(L, wi) { var m = ((L.walls || [])[wi] || {}).m; return m && Array.isArray(m.poly) && m.poly.length >= 3 ? m.poly : null; }
  function cutH(P, z) { var xs = []; for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) xs.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); else if (a[1] === z && b[1] === z) xs.push(a[0], b[0]); } return xs.length ? [Math.min.apply(null, xs), Math.max.apply(null, xs)] : null; }
  function cutV(P, x) { var zs = []; for (var i = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) zs.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); else if (a[0] === x && b[0] === x) zs.push(a[1], b[1]); } return zs.length ? [Math.min.apply(null, zs), Math.max.apply(null, zs)] : null; }
  function polyBox(P) { var b = [1e9, 1e9, -1e9, -1e9]; P.forEach(function (p) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }); return b; }
  function M(L, wi) {
    var P = polyOf(L, wi);
    if (P) { var w0 = (L.walls || [])[wi] || {}, m0 = w0.m || {}, bb = polyBox(P), len = +w0.len || (bb[2] - bb[0]), c0 = cutV(P, Math.min(len, 0.5)), c1 = cutV(P, Math.max(0, len - 0.5)), top = cutH(P, Math.min(c0 ? c0[1] : bb[3], c1 ? c1[1] : bb[3]) - 1);
      var vv = function (k, d) { var x = n(m0[k]); return x == null ? d : x; };
      return { len:len, ang:vv('ang', 90), lenM:null, zM:1200, lenT:top ? top[1] - top[0] : len, side:'LR', hS:c0 ? c0[1] : bb[3], hE:c1 ? c1[1] : bb[3], fS:c0 ? c0[0] : 0, fE:c1 ? c1[0] : 0, pS:vv('pS', 0), pE:vv('pE', vv('pS', 0)), poly:P }; }
    var w = (L.walls || [])[wi] || {}, m = w.m || {}, len = +w.len || 0, H = roomH(L), v = function (k, d) { var x = n(m[k]); return x == null ? d : x; };
    var o = { len:len, ang:v('ang', 90), lenM:n(m.lenM), zM:v('zM', 1200), lenT:n(m.lenT), side:m.side === 'L' || m.side === 'R' ? m.side : 'LR',
              hS:v('hS', H), hE:v('hE', v('hS', H)), fS:v('fS', 0), fE:v('fE', v('fS', 0)), pS:v('pS', 0), pE:v('pE', v('pS', 0)) };
    return o;
  }
  function has(L, wi) { var m = ((L.walls || [])[wi] || {}).m; if (!m) return false; if (polyOf(L, wi)) return true; return Object.keys(m).some(function (k) { return m[k] !== '' && m[k] != null && !(k === 'side' || (k === 'ang' && +m[k] === 90)); }); }
  /* how much longer the wall is at height z than at the floor, and where: [at the start, at the end] */
  function delta(m, z) {
    var top = (m.hS + m.hE) / 2, zc = Math.max(0, Math.min(top, z)), dt = (m.lenT == null ? m.len : m.lenT) - m.len, d;
    if (m.lenM != null && m.zM > 0 && m.zM < top) { var dm = m.lenM - m.len; d = zc <= m.zM ? dm * zc / m.zM : dm + (dt - dm) * (zc - m.zM) / (top - m.zM); }
    else d = top > 0 ? dt * zc / top : 0;
    return m.side === 'L' ? [d, 0] : m.side === 'R' ? [0, d] : [d / 2, d / 2];
  }
  function range(L, wi, z) { var P = polyOf(L, wi); if (P) { var r = cutH(P, z); return r || [0, M(L, wi).len]; } var m = M(L, wi), d = delta(m, z); return [-d[0], m.len + d[1]]; }   // where the wall runs at height z, along it
  function ceilAt(L, wi, x) { var P = polyOf(L, wi); if (P) { var c = cutV(P, x); return c ? c[1] : polyBox(P)[3]; } var m = M(L, wi); return m.len > 0 ? m.hS + (m.hE - m.hS) * Math.max(0, Math.min(1, x / m.len)) : m.hS; }
  function floorAt(L, wi, x) { var P = polyOf(L, wi); if (P) { var c = cutV(P, x); return c ? c[0] : 0; } var m = M(L, wi); return m.len > 0 ? m.fS + (m.fE - m.fS) * Math.max(0, Math.min(1, x / m.len)) : m.fS; }
  function leanAt(L, wi, x, z) { var m = M(L, wi), t = m.len > 0 ? Math.max(0, Math.min(1, x / m.len)) : 0, p = m.pS + (m.pE - m.pS) * t, h = ceilAt(L, wi, x); return h > 0 ? p * Math.max(0, Math.min(h, z)) / h : 0; }
  /* the wall as measured, in its own coordinates (x along it, z up): floor-start, up the start corner, the ceiling, down the end corner */
  function outline(L, wi) {
    var P0 = polyOf(L, wi); if (P0) return P0.map(function (p) { return [+p[0], +p[1]]; });
    var m = M(L, wi), zs = [m.fS], ze = [m.fE];
    if (m.lenM != null) { zs.push(m.zM); ze.push(m.zM); }
    var pts = zs.map(function (z) { return [-delta(m, z)[0], z]; });
    pts.push([-delta(m, m.hS)[0], m.hS], [m.len + delta(m, m.hE)[1], m.hE]);
    ze.slice().reverse().forEach(function (z) { pts.push([m.len + delta(m, z)[1], z]); });
    return pts;
  }
  /* ---------------------------------------------------------------- geometry of the plan: the inside angle at each start corner */
  function geo(L) {
    var out = [], P = [0, 0], d = [1, 0];
    (L.walls || []).forEach(function (w, i) {
      if (i) { var ang = n(w.m && w.m.ang); if (ang == null || ang <= 0 || ang >= 360) ang = 90; var a = (180 - ang) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        d = [d[0] * c - d[1] * s, d[0] * s + d[1] * c].map(function (v) { var r = Math.round(v); return Math.abs(v - r) < 1e-9 ? r : v; }); }
      out.push({ P:P.slice(), d:d.slice(), n:[-d[1], d[0]], len:+w.len || 0 });
      P = [P[0] + d[0] * (+w.len || 0), P[1] + d[1] * (+w.len || 0)];
    });
    return out;
  }
  function gapEnd(L) { var G = geo(L); if (G.length < 3) return null; var g = G[G.length - 1], e = [g.P[0] + g.d[0] * g.len, g.P[1] + g.d[1] * g.len]; return Math.hypot(e[0] - G[0].P[0], e[1] - G[0].P[1]); }
  /* the four corners of a four-wall room from four lengths and the diagonal from wall A's start to wall C's start → the angles at B, C, D */
  function anglesFromDiag(L, diag) {
    var w = L.walls; if (!w || w.length !== 4) return null; var a = +w[0].len, b = +w[1].len, c = +w[2].len, d = +w[3].len, q = +diag;
    var ac = function (x, y, z) { var k = (x * x + y * y - z * z) / (2 * x * y); return k < -1 || k > 1 ? null : Math.acos(k) * 180 / Math.PI; };
    var B = ac(a, b, q), C1 = ac(b, q, a), C2 = ac(c, q, d), Dg = ac(c, d, q);
    if (B == null || C1 == null || C2 == null || Dg == null) return null;
    return { B:r1(B), C:r1(C1 + C2), D:r1(Dg) };
  }
  function norm(L) {
    var ch = false; if (!L) return false;
    if (L.obst != null && !Array.isArray(L.obst)) { L.obst = []; ch = true; }
    if (Array.isArray(L.obst)) { var keep = L.obst.filter(function (o) { return o && OB[o.type] && o.wall >= 0 && o.wall < (L.walls || []).length; }); if (keep.length !== L.obst.length) { L.obst = keep; ch = true; } }
    return ch;
  }
  /* ---------------------------------------------------------------- the checks (added to DBRoom.problems) */
  function obName(Ly, ob) { var k = 0, i = 0; obsOf(Ly).forEach(function (o) { if (o.type === ob.type) { k++; if (o.id === ob.id) i = k; } }); var t = OB[ob.type] || OB.other; return L_(t.lt, t.en) + (k > 1 ? ' ' + i : ''); }
  function L_(lt, en) { return typeof L === 'function' ? L(lt, en) : (window.S && S.lang === 'en' ? en : lt); }
  function problems(proj, Ly, G, ps, out, bad, h) {
    if (!Ly) return; DBRoomM._boxes = {}; ps.forEach(function (o) { var v0 = h.vRange(o.c, o.it, Ly); (DBRoomM._boxes[o.it.wall] = DBRoomM._boxes[o.it.wall] || []).push({ n:o.i + 1, x0:h.fx0(o.c, o.it.x), x1:h.fx1(o.c, o.it.x), z0:v0[0], z1:v0[1], name:o.c.name || '', gap:+o.it.gap > 0 ? +o.it.gap : 0 }); });
    var anyM = (Ly.walls || []).some(function (w, wi) { return has(Ly, wi); }), OBS = obsOf(Ly); if (!anyM && !OBS.length) return;
    ps.forEach(function (o) {
      var c = o.c, it = o.it, wi = it.wall, x0 = h.fx0(c, it.x), x1 = h.fx1(c, it.x), v = h.vRange(c, it, Ly), dep = h.depthF(c), nm = o.i + 1, lv = h.level(c);
      if (has(Ly, wi)) {
        var m = M(Ly, wi), zz = [v[0], v[1]]; if (m.lenM != null && m.zM > v[0] && m.zM < v[1]) zz.push(m.zM); if (m.poly) m.poly.forEach(function (q) { if (q[1] > v[0] && q[1] < v[1]) zz.push(q[1]); });
        var shortL = 0, shortR = 0, atL = 0, atR = 0;
        var topC = Math.min(ceilAt(Ly, wi, Math.max(0, x0)), ceilAt(Ly, wi, Math.min(m.len, x1))); if (m.poly) m.poly.forEach(function (q) { if (q[0] > x0 && q[0] < x1) topC = Math.min(topC, ceilAt(Ly, wi, q[0])); });
        zz = zz.map(function (z) { return Math.max(0.5, Math.min(z, topC - 0.5)); });   // the width is checked under the ceiling (over it is the ceiling check's)
        zz.forEach(function (z) { var rg = range(Ly, wi, z); if (rg[0] - x0 > shortL) { shortL = rg[0] - x0; atL = z; } if (x1 - rg[1] > shortR) { shortR = x1 - rg[1]; atR = z; } });
        if (shortL > 0.5 || shortR > 0.5) { var sL = shortL >= shortR; out.push({ kind:'mwidth', a:o.i, msg:L_('Spintelė ' + nm + ' netelpa: ties ' + fm(sL ? atL : atR) + ' mm aukščiu siena ' + (sL ? 'kairėje' : 'dešinėje') + ' trumpesnė ' + fm(sL ? shortL : shortR) + ' mm (išmatuota)',
          'Cabinet ' + nm + ' does not fit: at ' + fm(sL ? atL : atR) + ' mm up the wall is ' + fm(sL ? shortL : shortR) + ' mm shorter on the ' + (sL ? 'left' : 'right') + ' (measured)') }); bad[c.id] = 1; }
        var xsC = [Math.max(0, x0), Math.min(m.len, x1)]; if (m.poly) m.poly.forEach(function (q) { if (q[0] > x0 && q[0] < x1) xsC.push(q[0]); }); var cl = Math.min.apply(null, xsC.map(function (x) { return ceilAt(Ly, wi, x); }));
        if (v[1] > cl + 0.5) { out.push({ kind:'mceil', a:o.i, msg:L_('Spintelė ' + nm + ' aukštesnė už lubas: lubos ties ja ' + fm(cl) + ' mm, spintelė iki ' + fm(v[1]) + ' mm', 'Cabinet ' + nm + ' is taller than the ceiling: the ceiling there is ' + fm(cl) + ' mm, the cabinet reaches ' + fm(v[1]) + ' mm') }); bad[c.id] = 1; }
        if (lv !== 'wall') { var f0 = floorAt(Ly, wi, x0), f1 = floorAt(Ly, wi, x1), df = Math.abs(f1 - f0), fh = Math.max(f0, f1);
          if (df > 2 || fh > 2) out.push({ kind:'mfloor', a:o.i, msg:L_('Grindys po spintele ' + nm + ' nelygios: ' + fm(f0) + ' … ' + fm(f1) + ' mm — kojelėmis išlyginti, viršus bus ' + fm(v[1] + fh) + ' mm', 'The floor under cabinet ' + nm + ' is uneven: ' + fm(f0) + ' … ' + fm(f1) + ' mm — level it on its legs, its top ends at ' + fm(v[1] + fh) + ' mm') }); }
        var le = Math.max(leanAt(Ly, wi, x0, v[1]), leanAt(Ly, wi, x1, v[1])) - Math.min(leanAt(Ly, wi, x0, v[0]), leanAt(Ly, wi, x1, v[0]));
        if (le > 2) out.push({ kind:'mlean', a:o.i, msg:L_('Siena ties spintele ' + nm + ' ne vertikali: jos viršuje ' + fm(le) + ' mm arčiau į patalpą nei apačioje — spintelę atitraukti arba nugarą pritaikyti', 'The wall behind cabinet ' + nm + ' is out of plumb: at its top it stands ' + fm(le) + ' mm further into the room than at its foot — move the cabinet out or scribe it') });
      }
      OBS.forEach(function (ob) {
        if (ob.wall !== wi) return; var t = OB[ob.type] || OB.other, H = ceilAt(Ly, wi, ob.x + ob.w / 2), z0 = obZ(Ly, ob), z1 = z0 + obH(Ly, ob), a0 = ob.x, a1 = ob.x + ob.w;
        if (Math.min(x1, a1) - Math.max(x0, a0) > 0.5 && Math.min(v[1], z1) - Math.max(v[0], z0) > 0.5 && dep > 0.5 && +ob.d > 0.5) {
          var room = z0 > v[0] + 1 ? L_(' — po ja lieka ' + fm(z0 - v[0]) + ' mm aukščio', ' — ' + fm(z0 - v[0]) + ' mm of height is left under it') : z1 < v[1] - 1 ? L_(' — virš jos ' + fm(v[1] - z1) + ' mm', ' — ' + fm(v[1] - z1) + ' mm above it') : '';
          out.push({ kind:'mobst', a:o.i, msg:L_('Spintelė ' + nm + ' kerta kliūtį „' + obName(Ly, ob) + '“ (' + fm(ob.w) + ' × ' + fm(Math.round(obH(Ly, ob))) + ', ' + fm(ob.d) + ' mm nuo sienos)' + room, 'Cabinet ' + nm + ' runs into the obstacle "' + obName(Ly, ob) + '" (' + fm(ob.w) + ' × ' + fm(Math.round(obH(Ly, ob))) + ', ' + fm(ob.d) + ' mm out from the wall)' + room) }); bad[c.id] = 1; }
        void H;
      });
    });
  }
  function obZ(Ly, ob) { var t = OB[ob.type] || OB.other; if (t.top && (ob.z == null || ob.z === '')) return ceilAt(Ly, ob.wall, ob.x + ob.w / 2) - (+ob.h || t.h); return +ob.z || 0; }
  function obH(Ly, ob) { var h = +ob.h; if (h > 0) return h; return ceilAt(Ly, ob.wall, ob.x + ob.w / 2) - obZ(Ly, ob); }   // no height: to the ceiling
  /* ---------------------------------------------------------------- drawing: the elevation in the layout (room.js drawFront) */
  function frontWall(Ly, wi, g, fX, fY, k, esc2) {
    var pts = outline(Ly, wi);
    return '<polygon class="rm-wall rmm-wall" points="' + pts.map(function (p) { return fX(wi, p[0]).toFixed(1) + ',' + fY(p[1]).toFixed(1); }).join(' ') + '"/>';
  }
  function frontNotes(Ly, wi, fX, fY, esc2) {   // the measured sizes: drawn over the cabinets
    var m = M(Ly, wi), s = '';
    var tx = function (x, y, t, a) { return '<text class="rmm-t" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (a || 'middle') + '">' + esc2(t) + '</text>'; };
    var top = (m.lenT == null ? m.len : m.lenT), d0 = delta(m, m.hS), d1 = delta(m, m.hE);
    var row = 0, lab = [];   // the start corner's notes stacked under the ceiling, the end corner's likewise
    if (Math.abs(top - m.len) > 0.4) lab.push(L_('lubose ', 'at ceiling ') + fm(top));
    if (m.lenM != null) { var dm = delta(m, m.zM); s += '<line class="rmm-l" x1="' + fX(wi, -dm[0]).toFixed(1) + '" y1="' + fY(m.zM).toFixed(1) + '" x2="' + fX(wi, m.len + dm[1]).toFixed(1) + '" y2="' + fY(m.zM).toFixed(1) + '"/>' +
      tx((fX(wi, 0) + fX(wi, m.len)) / 2, fY(m.zM) - 4, fm(m.lenM) + L_(' ties ', ' at ') + fm(m.zM)); }
    var hh = Math.abs(m.hS - roomH(Ly)) > 0.4 || Math.abs(m.hE - m.hS) > 0.4, pp = Math.abs(m.pS) > 0.4 || Math.abs(m.pE) > 0.4, rl = [];
    if (hh) { lab.unshift('h ' + fm(m.hS)); rl.push('h ' + fm(m.hE)); }
    if (pp) { lab.push(L_('nuokrypis ', 'plumb ') + (m.pS > 0 ? '+' : '') + fm(m.pS)); rl.push(L_('nuokrypis ', 'plumb ') + (m.pE > 0 ? '+' : '') + fm(m.pE)); }
    lab.forEach(function (t, i) { s += tx(fX(wi, -d0[0]) + 4, fY(m.hS) + 14 + i * 13, t, 'start'); }); rl.forEach(function (t, i) { s += tx(fX(wi, m.len + d1[1]) - 4, fY(m.hE) + 14 + i * 13, t, 'end'); }); void row;
    if (Math.abs(m.fS) > 0.4 || Math.abs(m.fE) > 0.4) s += tx(fX(wi, 0) + 4, fY(m.fS) - 5, L_('grindys ', 'floor ') + (m.fS > 0 ? '+' : '') + fm(m.fS), 'start') + tx(fX(wi, m.len) - 4, fY(m.fE) - 5, (m.fE > 0 ? '+' : '') + fm(m.fE), 'end');
    return s;
  }
  function frontObst(Ly, ws, fX, fY, k, esc2) {
    var s = '';
    ws.forEach(function (wi) { if (!has(Ly, wi)) return;   // the measured outline once more over the cabinets: where it cuts into one, it shows
      s += '<polygon class="rmm-wall" fill="none" points="' + outline(Ly, wi).map(function (p) { return fX(wi, p[0]).toFixed(1) + ',' + fY(p[1]).toFixed(1); }).join(' ') + '"/>' + frontNotes(Ly, wi, fX, fY, esc2); });
    obsOf(Ly).forEach(function (ob) { if (ws.indexOf(ob.wall) < 0) return; var z0 = obZ(Ly, ob), h = obH(Ly, ob), x0 = fX(ob.wall, ob.x), y0 = fY(z0 + h);
      s += '<g class="rmm-ob" data-rmm-ob="' + esc2(ob.id) + '"><rect x="' + x0.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + Math.max(2, ob.w * k).toFixed(1) + '" height="' + Math.max(2, h * k).toFixed(1) + '"/>' +
        (ob.w * k > 40 && h * k > 14 ? '<text class="rmm-t" x="' + (x0 + ob.w * k / 2).toFixed(1) + '" y="' + (y0 + h * k - 5).toFixed(1) + '" text-anchor="middle">' + esc2(obName(Ly, ob) + ' · ' + fm(ob.d)) + '</text>' : '') +
        '<title>' + esc2(obName(Ly, ob) + ': ' + fm(ob.w) + ' × ' + fm(h) + ' × ' + fm(ob.d) + ' mm') + '</title></g>'; });
    return s;
  }
  /* the plan (drawPlan): corner angles that are not 90°, a room that does not close, the obstacles' footprints */
  function planMarks(Ly, G, pX, pY, esc2) {
    var s = '';
    G.forEach(function (g, wi) { if (!wi) return; var ang = M(Ly, wi).ang; if (Math.abs(ang - 90) < 0.05) return;
      s += '<text class="rmm-t" x="' + (pX(g.P[0] + (g.n[0] + g.d[0] - G[wi - 1].d[0]) * 160)).toFixed(1) + '" y="' + (pY(g.P[1] + (g.n[1] + g.d[1] - G[wi - 1].d[1]) * 160) + 4).toFixed(1) + '" text-anchor="middle">' + fm(ang) + '°</text>'; });
    var gp = gapEnd(Ly); if (gp != null && gp > 1 && gp < 400 && G.length >= 3) { var lg = G[G.length - 1], e = [lg.P[0] + lg.d[0] * lg.len, lg.P[1] + lg.d[1] * lg.len];
      s += '<line class="rmm-gap" x1="' + pX(e[0]).toFixed(1) + '" y1="' + pY(e[1]).toFixed(1) + '" x2="' + pX(G[0].P[0]).toFixed(1) + '" y2="' + pY(G[0].P[1]).toFixed(1) + '"/>' +
        '<text class="rmm-t" x="' + pX((e[0] + G[0].P[0]) / 2).toFixed(1) + '" y="' + (pY((e[1] + G[0].P[1]) / 2) - 6).toFixed(1) + '" text-anchor="middle">' + esc2(L_('neužsidaro ', 'gap ') + fm(gp)) + '</text>'; }
    Object.keys(DBRoomM._boxes || {}).forEach(function (wk) { var g = G[+wk]; if (!g) return; DBRoomM._boxes[wk].forEach(function (b) { if (!(b.gap > 0)) return;   // a cabinet off the wall: its gap
      var m = (b.x0 + b.x1) / 2, A = [g.P[0] + g.d[0] * m, g.P[1] + g.d[1] * m], B = [A[0] + g.n[0] * b.gap, A[1] + g.n[1] * b.gap];
      s += '<line class="rmm-gapl" x1="' + pX(A[0]).toFixed(1) + '" y1="' + pY(A[1]).toFixed(1) + '" x2="' + pX(B[0]).toFixed(1) + '" y2="' + pY(B[1]).toFixed(1) + '"/>' +
        '<text class="rmm-t" x="' + (pX(B[0]) + g.n[0] * 12 + g.d[0] * 6).toFixed(1) + '" y="' + (pY(B[1]) + g.n[1] * 12 + 4).toFixed(1) + '" text-anchor="middle">↕ ' + esc2(fm(b.gap)) + '</text>'; }); });
    obsOf(Ly).forEach(function (ob) { var g = G[ob.wall]; if (!g) return; var q = function (a, b) { return [g.P[0] + g.d[0] * a + g.n[0] * b, g.P[1] + g.d[1] * a + g.n[1] * b]; };
      s += '<polygon class="rmm-ob" points="' + [q(ob.x, 0), q(ob.x + ob.w, 0), q(ob.x + ob.w, ob.d), q(ob.x, ob.d)].map(function (p) { return pX(p[0]).toFixed(1) + ',' + pY(p[1]).toFixed(1); }).join(' ') + '"><title>' + esc2(obName(Ly, ob)) + '</title></polygon>'; });
    return s;
  }
  /* 3-D of the layout (faces3d): the obstacles as boxes standing out of their wall */
  function obst3d(Ly, G, box) {
    obsOf(Ly).forEach(function (ob) { var g = G[ob.wall]; if (!g) return; var z0 = obZ(Ly, ob), h = obH(Ly, ob);
      var tr = function (p) { return [g.P[0] + g.d[0] * p[0] + g.n[0] * p[1], g.P[1] + g.d[1] * p[0] + g.n[1] * p[1], p[2]]; };
      box(tr, ob.x, ob.x + ob.w, 0, +ob.d || 1, z0, z0 + h, ob.type === 'rad' ? '#e9e9e6' : ob.type === 'pipe' ? '#c9ccc8' : '#ece8de', {}); });
  }
  /* the wall sheet (drawings.js sheetWall): the measured outline, its sizes and the obstacles */
  function sheetWall(Ly, wi, P, s, D) {
    var out = '', m = M(Ly, wi), obs = obsOf(Ly).filter(function (o) { return o.wall === wi; }); if (!has(Ly, wi) && !obs.length) return '';
    if (has(Ly, wi)) {
      var pts = outline(Ly, wi).map(function (p) { return P(p[0], p[1]); });
      out += '<polygon points="' + pts.map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ') + '" fill="none" stroke="#b4532a" stroke-width="0.35" stroke-dasharray="2 1"/>';
      var top = m.lenT == null ? m.len : m.lenT, d0 = delta(m, m.hS), d1 = delta(m, m.hE), size = 2.1, col = { fill:'#b4532a', bold:true };
      var a = P(-d0[0], m.hS), b = P(m.len + d1[1], m.hE);
      out += D.txt((a[0] + b[0]) / 2 - 18, Math.min(a[1], b[1]) + 4, L_('Lubose ', 'At the ceiling ') + fm(top) + (Math.abs(m.hE - m.hS) > 0.4 ? ' · h ' + fm(m.hS) + ' / ' + fm(m.hE) : ' · h ' + fm(m.hS)), size, col);
      if (m.lenM != null) { var c = P(0, m.zM); out += D.txt(c[0] + 2, c[1] - 1, fm(m.lenM) + L_(' ties ', ' at ') + fm(m.zM), size, col); }
      if (Math.abs(m.pS) > 0.4 || Math.abs(m.pE) > 0.4) { var e = P(0, m.hS); out += D.txt(e[0] + 2, e[1] + 8, L_('Nuokrypis nuo vertikalės: ', 'Out of plumb: ') + fm(m.pS) + ' / ' + fm(m.pE) + ' mm', size, col); }
      if (Math.abs(m.fS) > 0.4 || Math.abs(m.fE) > 0.4) { var f = P(0, 0); out += D.txt(f[0] + 2, f[1] - 2, L_('Grindys: ', 'Floor: ') + fm(m.fS) + ' / ' + fm(m.fE) + ' mm', size, col); }
    }
    obs.forEach(function (ob) { var z0 = obZ(Ly, ob), h = obH(Ly, ob), p0 = P(ob.x, z0 + h), p1 = P(ob.x + ob.w, z0);
      out += '<rect x="' + p0[0].toFixed(2) + '" y="' + p0[1].toFixed(2) + '" width="' + (p1[0] - p0[0]).toFixed(2) + '" height="' + (p1[1] - p0[1]).toFixed(2) + '" fill="#8a5a2c" fill-opacity="0.12" stroke="#8a5a2c" stroke-width="0.3" stroke-dasharray="1.2 0.8"/>' +
        D.txt(p0[0] + 1, p0[1] + 3.5, obName(Ly, ob) + ' ' + fm(ob.w) + '×' + fm(Math.round(h)) + ', ' + L_('gylis ', 'depth ') + fm(ob.d), 1.9, { fill:'#6b4320', bold:true }); });
    return out;
  }
  /* ---------------------------------------------------------------- the panel: one wall's measurements and obstacles */
  function rowBtn(k, Ly) { return ' <button type="button" class="rmm-wb' + (has(Ly, k) || obsOf(Ly).some(function (o) { return o.wall === k; }) ? ' on' : '') + '" data-rmm="sketch" data-v="' + k + '">✏️ ' + L_('Eskizas', 'Sketch') + '</button>'; }
  function roomBlock(Ly, G) {
    var s = '', gp = gapEnd(Ly);
    if (G.length === 4) {
      var A = G[0].P, Cc = G[2].P, B = G[1].P, Dd = G[3].P;
      s += '<div class="rmm-diag"><div class="lbl">' + L_('Įstrižainės (patikrinimui matuojant)', 'Diagonals (to check on site)') + '</div>' +
        '<p class="note">A↔C: <b>' + fm(Math.hypot(Cc[0] - A[0], Cc[1] - A[1])) + '</b> · B↔D: <b>' + fm(Math.hypot(Dd[0] - B[0], Dd[1] - B[1])) + '</b> mm</p>' +
        '<div class="rmm-f"><label for="rmm-dg">' + L_('Išmatuota A↔C', 'Measured A↔C') + '</label><span><input id="rmm-dg" type="text" inputmode="decimal" placeholder="mm"></span>' +
        '<button type="button" class="btn" data-rmm="diag">' + L_('Taikyti kampus', 'Set the angles') + '</button></div>' +
        '<p class="note">' + L_('Iš 4 sienų ilgių ir įstrižainės apskaičiuojami kampai B, C, D (kambarys užsidaro).', 'The angles at B, C and D are worked out from the 4 wall lengths and the diagonal (the room closes).') + '</p></div>';
    }
    if (gp != null && gp > 1 && gp < 400 && G.length >= 3) s += '<p class="note bad">' + L_('Sienos neužsidaro: tarpas tarp paskutinės sienos galo ir A pradžios ' + fm(gp) + ' mm — patikslinkite ilgius ar kampus (jei kambarys atviras, nekreipkite dėmesio).', 'The walls do not close: ' + fm(gp) + ' mm between the end of the last wall and the start of A — check the lengths or the angles (ignore it if the room is open).') + '</p>';
    return s;
  }
  function inspector(proj, Ly, G, wi) {
    var w = Ly.walls[wi]; if (!w) return null; var m = w.m || {}, mm = M(Ly, wi), LET = 'ABCDEFGH', H = roomH(Ly);
    var f = function (key, lab, ph, unit, tip) { return '<label for="rmm-' + key + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + lab + '</label><span><input id="rmm-' + key + '" type="text" inputmode="decimal" data-rmm="f" data-k="' + key + '" data-w="' + wi + '" value="' + (m[key] == null ? '' : esc(String(m[key]).replace('.', ','))) + '" placeholder="' + esc(ph) + '"> ' + (unit || 'mm') + '</span>'; };
    var obs = obsOf(Ly).filter(function (o) { return o.wall === wi; });
    var obRow = function (ob) { var o2 = function (k, lab, v) { return '<label>' + lab + '<input type="text" inputmode="decimal" data-rmm="o" data-id="' + esc(ob.id) + '" data-k="' + k + '" value="' + (v == null || v === '' ? '' : fm(v)) + '"' + (k === 'h' ? ' placeholder="' + L_('iki lubų', 'to ceiling') + '"' : k === 'z' && (OB[ob.type] || {}).top ? ' placeholder="' + L_('po lubomis', 'under ceiling') + '"' : '') + '></label>'; };
      return '<div class="rmm-ob-r"><div class="rmm-ob-h"><select data-rmm="o" data-id="' + esc(ob.id) + '" data-k="type">' + Object.keys(OB).map(function (t) { return '<option value="' + t + '"' + (t === ob.type ? ' selected' : '') + '>' + esc(L_(OB[t].lt, OB[t].en)) + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn ghost" data-rmm="odel" data-id="' + esc(ob.id) + '" aria-label="' + esc(L_('Ištrinti', 'Delete')) + '">✕</button></div>' +
        '<div class="rmm-ob-g">' + o2('x', L_('Nuo sienos pradžios', 'From wall start'), ob.x) + o2('w', L_('Plotis', 'Width'), ob.w) + o2('z', L_('Apačia nuo grindų', 'Bottom from floor'), ob.z) + o2('h', L_('Aukštis', 'Height'), ob.h) + o2('d', L_('Gylis nuo sienos', 'Depth from wall'), ob.d) + '</div></div>'; };
    return '<aside class="rm-ins rmm-ins"><div class="rm-ih"><b>📐 ' + L_('Siena ', 'Wall ') + LET[wi] + ' · ' + L_('kaip išmatuota', 'as measured') + '</b><button type="button" class="btn ghost" data-rmm="wclose" aria-label="' + esc(L_('Uždaryti', 'Close')) + '">✕</button></div>' +
      '<p class="note">' + L_('Įveskite tik tai, ką išmatavote — tušti laukai laikomi tiesiais ir statmenais. Spintelės statomos pagal ilgį ties grindimis; iš čia braižoma tikra sienos forma ir tikrinama, ar viskas telpa.', 'Enter only what you measured — empty fields count as straight and square. Cabinets are placed along the length at the floor; the real shape of the wall is drawn from here and checked against what stands there.') + '</p>' +
      '<div class="lbl">' + L_('Ilgis', 'Length') + '</div><div class="rmm-f">' +
        '<label>' + L_('Ties grindimis', 'At the floor') + '</label><span><b>' + fm(mm.len) + '</b> mm</span>' +
        f('lenM', L_('Per vidurį', 'In the middle'), fm(mm.len)) + f('zM', L_('… aukštyje', '… at height'), '1200') + f('lenT', L_('Ties lubomis', 'At the ceiling'), fm(mm.len)) +
        '<label for="rmm-side">' + L_('Skirtumas kampe', 'Difference at') + '</label><select id="rmm-side" data-rmm="f" data-k="side" data-w="' + wi + '">' +
          [['LR', L_('abiejuose po lygiai', 'both corners, half each')], ['L', L_('pradžioje (kairėje)', 'the start (left)')], ['R', L_('gale (dešinėje)', 'the end (right)')]].map(function (o) { return '<option value="' + o[0] + '"' + (mm.side === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="lbl">' + L_('Lubos ir grindys', 'Ceiling and floor') + '</div><div class="rmm-f">' +
        f('hS', L_('Lubų aukštis pradžioje', 'Ceiling at the start'), fm(H)) + f('hE', L_('Lubų aukštis gale', 'Ceiling at the end'), fm(mm.hS)) +
        f('fS', L_('Grindys pradžioje', 'Floor at the start'), '0', 'mm', L_('+ aukščiau, − žemiau už atskaitą', '+ higher, − lower than the reference')) + f('fE', L_('Grindys gale', 'Floor at the end'), fm(mm.fS), 'mm') + '</div>' +
      '<div class="lbl">' + L_('Vertikalumas', 'Plumb') + '</div><div class="rmm-f">' +
        f('pS', L_('Pradžioje', 'At the start'), '0', 'mm', L_('Kiek sienos viršus (ties lubomis) yra toliau į patalpą (+) ar į sieną (−) nei apačia', 'How far the top of the wall (at the ceiling) stands into the room (+) or back (−) from its foot')) + f('pE', L_('Gale', 'At the end'), fm(mm.pS), 'mm') + '</div>' +
      (wi > 0 ? '<div class="lbl">' + L_('Kampas', 'Corner') + '</div><div class="rmm-f">' + f('ang', L_('Vidinis kampas su siena ', 'Inside angle with wall ') + LET[wi - 1], '90', '°') + '</div>' : '') +
      '<div class="lbl">' + L_('Kliūtys prie šios sienos', 'Obstacles at this wall') + '</div>' + (obs.length ? obs.map(obRow).join('') : '<p class="note">' + L_('Nėra. Sija, boksas, vamzdis, kolona, radiatorius…', 'None. A beam, boxing, a pipe, a column, a radiator…') + '</p>') +
      '<div class="rmm-add">' + Object.keys(OB).map(function (t) { return '<button type="button" class="btn" data-rmm="oadd" data-v="' + t + '" data-w="' + wi + '">＋ ' + esc(L_(OB[t].lt, OB[t].en)) + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn ghost" data-rmm="wreset" data-w="' + wi + '">' + L_('Išvalyti šios sienos matavimus', 'Clear this wall\'s measurements') + '</button></aside>';
  }
  /* the panel's inputs → the layout, through the room editor's own change path (undo, save, redraw) */
  function st() { var R = window.DBRoom, s = R && R._state && R._state(); return s && s.C ? s.C : null; }
  function apply(fn) { var C = st(); if (!C) return; C.o.onLayout(function (p) { fn(p.layout); }, {}); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-rmm]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return; var a = b.getAttribute('data-rmm'), R = window.DBRoom, C = st(); if (!R || !C) return;
    if (a === 'wsel') { R.view.wsel = +b.getAttribute('data-v'); if (C.o.sel != null) C.o.onSelect(null); else R.attach(C.el, C.o); return; }
    if (a === 'wclose') { R.view.wsel = null; R.attach(C.el, C.o); return; }
    if (a === 'oadd') { var t = b.getAttribute('data-v'), wi = +b.getAttribute('data-w'), d = OB[t], len = +(C.o.proj.layout.walls[wi] || {}).len || 1000;
      apply(function (Ly) { Ly.obst = obsOf(Ly).concat([{ id:'b' + Math.random().toString(36).slice(2, 9), type:t, wall:wi, x:0, w:d.w || len, z:d.top ? '' : (d.z || 0), h:d.h || '', d:d.d }]); }); return; }
    if (a === 'odel') { var id = b.getAttribute('data-id'); apply(function (Ly) { Ly.obst = obsOf(Ly).filter(function (o) { return o.id !== id; }); }); return; }
    if (a === 'wreset') { var w2 = +b.getAttribute('data-w'); apply(function (Ly) { if (Ly.walls[w2]) delete Ly.walls[w2].m; }); return; }
    if (a === 'diag') { var inp = document.getElementById('rmm-dg'), q = n(inp && inp.value), r = q && anglesFromDiag(C.o.proj.layout, q);
      if (!r) { if (C.o.toast) C.o.toast(L_('Su šiais ilgiais tokia įstrižainė neįmanoma', 'That diagonal is not possible with these lengths'), true); return; }
      apply(function (Ly) { [['1', r.B], ['2', r.C], ['3', r.D]].forEach(function (x) { var w3 = Ly.walls[+x[0]]; w3.m = w3.m || {}; w3.m.ang = x[1]; }); });
      if (C.o.toast) C.o.toast(L_('Kampai: B ' + fm(r.B) + '°, C ' + fm(r.C) + '°, D ' + fm(r.D) + '°', 'Angles: B ' + fm(r.B) + '°, C ' + fm(r.C) + '°, D ' + fm(r.D) + '°')); return; }
  }, true);
  document.addEventListener('change', function (e) {
    var el = e.target, a = el.getAttribute && el.getAttribute('data-rmm'); if (!a || !st()) return; e.stopPropagation();
    if (a === 'f') { var wi = +el.getAttribute('data-w'), k = el.getAttribute('data-k'), v = el.value;
      if (k === 'side') { apply(function (Ly) { var w = Ly.walls[wi]; w.m = w.m || {}; w.m.side = v; }); return; }
      var x = String(v).trim() === '' ? null : n(v), lim = { ang:[1, 359], lenM:[100, 30000], lenT:[100, 30000], zM:[50, 6000], hS:[1000, 8000], hE:[1000, 8000], fS:[-300, 300], fE:[-300, 300], pS:[-300, 300], pE:[-300, 300] }[k];
      if (!lim || (x != null && (x < lim[0] || x > lim[1]))) { var C = st(); if (C && C.o.toast) C.o.toast(L_('Netinkama reikšmė', 'Not a valid value'), true); el.value = ''; return; }
      apply(function (Ly) { var w = Ly.walls[wi]; w.m = w.m || {}; if (x == null) delete w.m[k]; else w.m[k] = x; if (!Object.keys(w.m).length) delete w.m; }); return; }
    if (a === 'o') { var id = el.getAttribute('data-id'), k2 = el.getAttribute('data-k'), v2 = el.value;
      apply(function (Ly) { var ob = obsOf(Ly).filter(function (o) { return o.id === id; })[0]; if (!ob) return;
        if (k2 === 'type') { if (OB[v2]) ob.type = v2; return; }
        var x2 = String(v2).trim() === '' ? '' : n(v2); if (x2 === null) return; if ((k2 === 'w' || k2 === 'd') && x2 !== '' && x2 <= 0) return; ob[k2] = x2; }); }
  }, true);
  return { polyOf:polyOf, cutH:cutH, cutV:cutV, polyBox:polyBox, apply:apply, st:st, fm:fm, L_:L_, M:M, has:has, delta:delta, range:range, ceilAt:ceilAt, floorAt:floorAt, leanAt:leanAt, outline:outline, geo:geo, gapEnd:gapEnd, anglesFromDiag:anglesFromDiag, norm:norm,
           problems:problems, frontWall:frontWall, frontObst:frontObst, planMarks:planMarks, obst3d:obst3d, sheetWall:sheetWall, rowBtn:rowBtn, roomBlock:roomBlock, inspector:inspector, obsOf:obsOf, OB:OB };
})();
