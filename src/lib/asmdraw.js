/* asmdraw.js — "Paprasti" assembly drawings: one A4 landscape sheet per cabinet, for the person who puts it together.
   What is on a sheet is what is needed at the bench, in the order of the work, and nothing else:
     the whole cabinet pulled apart with everything that belongs in it — carcass, shelves, drawers, runners, hinges, fronts —
                  part numbers, where every screw goes, which edges are banded
     2 Lentynos / Stalčiai   clear heights between the shelves; one drawer pulled apart
     3 Fasadai    which front goes where, its gaps to the carcass, the hinge side
     parts by step under the same names as on the labels, and the fittings to take, by step
   Left out on purpose (they are in the full set and the parts list): materials, edge codes, side view, plinth and worktop on
   every cabinet, scale, projection sign. What is fitted on site — worktop, plinths, loose panels — is on the first sheet.
   Uses drawings.js (window.DBDraw) for the solids and their hidden-surface order. Never changes parts or programs. */
(function (root) {
"use strict";
var DR = root.DBDraw || (typeof require === 'function' ? require('./drawings.js') : null);
var W = 297, H = 210, MG = 8, FONT = 'Arial, Helvetica, sans-serif';
var C = { ink:'#1b201d', soft:'#5d6662', hair:'#c9cfcb', band:'#1f9d55', fix:'#d9691a', gap:'#c62828', front:'#ecdcc0', back:'#e6dcc6', metal:'#cdd3d6', top:'#d9cdb8', cab:'#f2c200' };
var TX = {
  lt:{ whole:'Visa spintelė', withF:'Su fasadais', noF:'Be fasadų', carc:'Korpusas', shelf:'Lentynos', drawer:'Stalčiai', fronts:'Fasadai', parts:'Detalės', fit:'Furnitūra', name:'Detalė', size:'Matmenys, mm', whd:'plotis × aukštis × gylis, mm', band:'laminuota briauna', screw:'konfirmatas', cam:'ekscentrikas', dowel:'kaištis', diag:'Įstrižainės lygios:', gaps:'Raudona: tarpas iki korpuso krašto; + išsikiša už krašto', hinge:'lankstas', noBox:'nėra dėžės detalių — patikrinti', over:'Bendras vaizdas', wall:'siena', site:'Montuojama vietoje', cabs:'Spintelės', cabName:'Spintelė', where:'Vieta', legH:'Kojelės', wt:'Stalviršis', pcs:'vnt.', each:'po', noFit:'Furnitūros nėra', cont:'tęsinys',
       fromF:'Iš priekio', fromS:'Iš šono', fromT:'Iš viršaus', onFloor:'nuo grindų', fromL:'nuo kairio krašto', hangs:'Apačia', hits:'kertasi su', cut:'išpjova:', free:'nesikerta', noPts:'Rozetės ir vamzdžiai prie šios spintelės Builder programoje nepažymėti', runs:'cargo stalčius', dbox:'stalčius', wt1:'stalviršis', plinth:'cokolis', leg:'kojelė',
       pt:{ socket:['R', 'Rozetė'], socket2:['RR', 'Dviguba rozetė'], cold:['ŠV', 'Šaltas vanduo'], hot:['KV', 'Karštas vanduo'], drain:['KAN', 'Kanalizacija'], window:['L', 'Langas'], door:['D', 'Durys'] },
       pbWt:'Stalviršis kertasi su', pb:{ hit:'Kertasi su', out:'Išeina už sienos galo', ceil:'Netelpa po lubomis', floor:'Žemiau grindų', opblock:'Užstoja langą arba duris', opswing:'Trukdo atidaryti kambario duris' } },
  en:{ whole:'The whole cabinet', withF:'With fronts', noF:'Without fronts', carc:'Carcass', shelf:'Shelves', drawer:'Drawers', fronts:'Fronts', parts:'Parts', fit:'Fittings', name:'Part', size:'Size, mm', whd:'width × height × depth, mm', band:'banded edge', screw:'confirmat', cam:'cam lock', dowel:'dowel', diag:'Diagonals equal:', gaps:'Red: gap to the carcass edge; + stands out past it', hinge:'hinge', noBox:'no drawer box parts — check', over:'Overview', wall:'wall', site:'Fitted on site', cabs:'Cabinets', cabName:'Cabinet', where:'Where', legH:'Legs', wt:'Worktop', pcs:'pcs', each:'each', noFit:'No fittings', cont:'continued',
       fromF:'From the front', fromS:'From the side', fromT:'From above', onFloor:'above the floor', fromL:'from the left edge', hangs:'Bottom', hits:'clashes with', cut:'cut-out:', free:'no clash', noPts:'No sockets or pipes are marked at this cabinet in Builder', runs:'pull-out', dbox:'drawer', wt1:'worktop', plinth:'plinth', leg:'leg',
       pt:{ socket:['S', 'Socket'], socket2:['SS', 'Double socket'], cold:['CW', 'Cold water'], hot:['HW', 'Hot water'], drain:['DR', 'Drain'], window:['W', 'Window'], door:['D', 'Door'] },
       pbWt:'The worktop clashes with', pb:{ hit:'Clashes with', out:'Past the end of the wall', ceil:'Does not fit under the ceiling', floor:'Below the floor', opblock:'Stands in front of a window or door', opswing:'In the way of the room door' } }
};
var L = TX.lt, lang = 'lt';

/* ---------------------------------------------------------------- small helpers (sheet units = mm on A4) */
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function f2(v) { return String(Math.round(v * 100) / 100); }
function nm(v) { v = Math.round(v * 10) / 10; return String(v).replace('.', ','); }
function tw(s, z, b) { return String(s).length * z * (b ? 0.6 : 0.55); }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function T(x, y, s, z, o) { o = o || {}; return '<text x="' + f2(x) + '" y="' + f2(y) + '" font-size="' + f2(z) + '" fill="' + (o.fill || C.ink) + '"' + (o.a ? ' text-anchor="' + o.a + '"' : '') + (o.b ? ' font-weight="700"' : '') + (o.rot ? ' transform="rotate(' + f2(o.rot) + ' ' + f2(x) + ' ' + f2(y) + ')"' : '') + (o.halo ? ' stroke="#fff" stroke-width="0.9" paint-order="stroke" stroke-linejoin="round"' : '') + '>' + esc(s) + '</text>'; }
function LN(a, b, w, col, dash) { return '<line x1="' + f2(a[0]) + '" y1="' + f2(a[1]) + '" x2="' + f2(b[0]) + '" y2="' + f2(b[1]) + '" stroke="' + (col || C.ink) + '" stroke-width="' + f2(w) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linecap="round"/>'; }
function RC(x, y, w, h, o) { o = o || {}; return '<rect x="' + f2(x) + '" y="' + f2(y) + '" width="' + f2(Math.max(0, w)) + '" height="' + f2(Math.max(0, h)) + '" fill="' + (o.fill || 'none') + '" stroke="' + (o.st || 'none') + '" stroke-width="' + f2(o.w || 0.2) + '"' + (o.dash ? ' stroke-dasharray="' + o.dash + '"' : '') + (o.r ? ' rx="' + o.r + '"' : '') + '/>'; }
function PG(pts, fill, st, w) { return '<polygon points="' + pts.map(function (p) { return f2(p[0]) + ',' + f2(p[1]); }).join(' ') + '" fill="' + fill + '" stroke="' + (st || C.ink) + '" stroke-width="' + f2(w || 0.2) + '" stroke-linejoin="round"/>'; }
function ball(c, n, r) { r = r || 3.1; n = String(n); return '<circle cx="' + f2(c[0]) + '" cy="' + f2(c[1]) + '" r="' + f2(r) + '" fill="#fff" stroke="' + C.ink + '" stroke-width="0.35"/>' + T(c[0], c[1] + r * 0.42, n, r * (n.length > 1 ? 1.05 : 1.2), { a:'middle', b:true }); }
function step(x, y, n, title) { return RC(x, y - 4.6, 6, 6, { fill:C.ink, r:1 }) + T(x + 3, y - 0.1, String(n), 4.4, { a:'middle', b:true, fill:'#fff' }) + T(x + 8, y, title, 4.4, { b:true }); }
function fitText(s, w, z, b) { s = String(s || ''); while (s.length > 2 && tw(s, z, b) > w) s = s.slice(0, -2) + '…'; return s; }
/* a dimension between sheet points a and b, off the part along nr; small ends, the figure on a white halo */
function DM(a, b, nr, off, s, o) {
  o = o || {}; var z = o.z || 3, col = o.col || C.ink, A = [a[0] + nr[0] * off, a[1] + nr[1] * off], B = [b[0] + nr[0] * off, b[1] + nr[1] * off], len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len < 0.2) return '';
  var out = off ? LN([a[0] + nr[0] * 0.8, a[1] + nr[1] * 0.8], [A[0] + nr[0], A[1] + nr[1]], 0.12, C.soft) + LN([b[0] + nr[0] * 0.8, b[1] + nr[1] * 0.8], [B[0] + nr[0], B[1] + nr[1]], 0.12, C.soft) : '';
  out += LN(A, B, 0.2, col); [A, B].forEach(function (p) { out += LN([p[0] - 0.8, p[1] + 0.8], [p[0] + 0.8, p[1] - 0.8], 0.35, col); });
  var m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], vert = Math.abs(B[1] - A[1]) > Math.abs(B[0] - A[0]), w = tw(s, z);
  if (vert) return out + (w + 1 < len ? T(m[0] - 0.9, m[1], s, z, { a:'middle', rot:-90, halo:true, fill:col, b:o.b }) : T(m[0] + (nr[0] < 0 ? -1.4 : 1.4), m[1] + z * 0.35, s, z, { a:nr[0] < 0 ? 'end' : 'start', halo:true, fill:col, b:o.b }));
  return out + T(m[0], m[1] - 0.9 - (w + 1 < len ? 0 : (o.lift || 0)), s, z, { a:'middle', halo:true, fill:col, b:o.b });
}
function bounds(bx) { var b = [[1e9, -1e9], [1e9, -1e9], [1e9, -1e9]]; bx.forEach(function (x) { for (var k = 0; k < 3; k++) { b[k][0] = Math.min(b[k][0], x.e[k][0]); b[k][1] = Math.max(b[k][1], x.e[k][1]); } }); return b; }
function picBox(order) { var b = [1e9, -1e9, 1e9, -1e9]; order.forEach(function (x) { if (!isFinite(x.bb[0])) return; b[0] = Math.min(b[0], x.bb[0]); b[1] = Math.max(b[1], x.bb[1]); b[2] = Math.min(b[2], x.bb[2]); b[3] = Math.max(b[3], x.bb[3]); }); return b; }
function place(pb, x, y, w, h, maxS, atTop) { var s = Math.min(w / Math.max(1, pb[1] - pb[0]), h / Math.max(1, pb[3] - pb[2]), maxS || 1), ox = x + w / 2 - (pb[0] + pb[1]) / 2 * s, oy = atTop ? y + pb[3] * s : y + h / 2 + (pb[2] + pb[3]) / 2 * s; return { s:s, m:function (q) { return [ox + q[0] * s, oy - q[1] * s]; } }; }
function isFr(p) { return p.role === 'FASADAS' || p.role === 'DURYS'; }

/* ---------------------------------------------------------------- solids */
var ISO = [0.5, 0.8, -0.46];   // from the front, left and above
function fillOf(b) { if (b.led) return '#ffd84d'; if (b.fit) return C.metal; if (b.leg) return C.metal; if (b.front) return C.front; if (b.p && (b.p.role === 'PLAUSAS' || b.p.T < 6)) return C.back; return '#ffffff'; }
function shade(hex, k) { return '#' + [1, 3, 5].map(function (i) { var v = Math.round(parseInt(hex.slice(i, i + 2), 16) * k); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
function bandNormals(p) {   // outward directions of the part's banded edges
  var q = p.place, eb = p.eb || {}, neg = function (v) { return [-v[0], -v[1], -v[2]]; }, out = [];
  if (eb.x0) out.push(neg(q.u)); if (eb.x1) out.push(q.u); if (eb.y0) out.push(neg(q.v)); if (eb.y1) out.push(q.v); return out; }
function draw(order, m, o) {
  o = o || {}; var out = o.under || '', lw = o.lw || 0.22;
  order.forEach(function (b, i) {
    if (o.before && o.before[i]) out += o.before[i];
    if (b.p) out += '<g data-p="' + esc(b.p.name) + '">';   // the panel's name: ShopFlow's assembly station highlights it
    var bands = o.bands && b.p && !b.front && !b.p.drawerOf ? bandNormals(b.p) : [];
    b.faces.forEach(function (f) {
      var base = fillOf(b), k = b.polys ? 0.82 + 0.18 * Math.max(0, f.n[2] * 0.7 - f.n[0] * 0.4 - f.n[1] * 0.3) : f.n[2] > 0.5 ? 1 : Math.abs(f.n[0]) > 0.5 ? 0.9 : 0.96;
      var on = bands.some(function (n) { return dot(n, f.n) > 0.9; });
      out += PG(f.pts.map(m), on ? C.band : shade(base, o.flat ? 1 : k), C.ink, b.thin ? lw * 0.45 : lw); });
    if (b.p) out += '</g>';
    if (o.after && o.after[i]) out += o.after[i];
  });
  return out;
}
function inPoly(p, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], d = poly[j]; if ((a[1] > p[1]) !== (d[1] > p[1]) && p[0] < (d[0] - a[0]) * (p[1] - a[1]) / (d[1] - a[1]) + a[0]) c = !c; } return c; }
/* the point of a part where its number points: seen, and as far as it can be from what covers it */
function spot(b, order) {
  var near = order.slice(order.indexOf(b) + 1), best = null, N = 9;
  b.faces.slice().sort(function (p, q) { return q.area - p.area; }).slice(0, 2).forEach(function (f, fi) {
    if (f.pts.length !== 4) return; var P = f.pts, vis = [], at = function (i, j) { var u = (i + 0.5) / N, v = (j + 0.5) / N; return [0, 1].map(function (k) { return (1 - u) * (1 - v) * P[0][k] + u * (1 - v) * P[1][k] + u * v * P[2][k] + (1 - u) * v * P[3][k]; }); };
    for (var i = 0; i < N; i++) { vis[i] = []; for (var j = 0; j < N; j++) { var pt = at(i, j); vis[i][j] = !near.some(function (x) { return x.faces.some(function (g) { return inPoly(pt, g.pts); }); }); } }
    for (i = 0; i < N; i++) for (j = 0; j < N; j++) { if (!vis[i][j]) continue; var sc = 0; for (var a = -2; a <= 2; a++) for (var d = -2; d <= 2; d++) if (vis[i + a] && vis[i + a][j + d]) sc++;
      sc = sc - fi * 14 - Math.hypot(i - 4, j - 4) * 0.8; if (!best || sc > best.sc) best = { sc:sc, p:at(i, j) }; }
  });
  return best && best.p;
}
/* numbers in two columns beside the picture, in the order of their height, so the leaders do not cross */
function columns(items, xL, xR, y0, y1, r) {
  var mid = (xL + xR) / 2, gap = 2 * r + 1.6, out = '', cap = Math.max(1, Math.floor((y1 - y0) / gap) + 1), A = items.filter(function (i) { return i.a[0] < mid; }), B = items.filter(function (i) { return i.a[0] >= mid; });
  var shift = function (P, Q) { while (P.length > cap && Q.length < cap) { P.sort(function (a, b) { return Math.abs(a.a[0] - mid) - Math.abs(b.a[0] - mid); }); Q.push(P.shift()); } }; shift(A, B); shift(B, A);
  [[A, xL], [B, xR]].forEach(function (sd) { var l = sd[0].sort(function (p, q) { return p.a[1] - q.a[1]; }), ys = l.map(function (i) { return Math.max(y0, Math.min(y1, i.a[1])); }), n = l.length;
    for (var i = 1; i < n; i++) ys[i] = Math.max(ys[i], ys[i - 1] + gap); if (n && ys[n - 1] > y1) { ys[n - 1] = y1; for (i = n - 2; i >= 0; i--) ys[i] = Math.min(ys[i], ys[i + 1] - gap); }
    l.forEach(function (it, k) { var p = [sd[1], ys[k]]; out += LN(it.a, p, 0.7, '#ffffff') + LN(it.a, p, 0.22, C.ink) + '<circle cx="' + f2(it.a[0]) + '" cy="' + f2(it.a[1]) + '" r="0.7" fill="' + C.ink + '"/>' + ball(p, it.n, r); }); });
  return out;
}
function move(b, d) { b.disp = d; b.e = b.e.map(function (q, k) { return [q[0] + d[k], q[1] + d[k]]; }); }

/* ---------------------------------------------------------------- what the cabinet consists of, by step */
function kindOf(item) { var s = String(item || '');
  if (/Plokštel/i.test(s)) return 'plate'; if (/LANKST|TIP-ON/i.test(s)) return 'hinge'; if (/CARGO/i.test(s)) return 'cargo'; if (/galerij/i.test(s)) return 'rail'; if (/TANDEMBOX|MERIVOBOX/i.test(s)) return 'tbx'; if (/TANDEM/i.test(s)) return 'tandem'; if (/bėgel|KULKIN|GUOLIN|PASLĖPT|stalči/i.test(s)) return 'runner';
  if (/pėdut/i.test(s)) return 'feet'; if (/kojel/i.test(s)) return 'leg'; if (/laikikl/i.test(s)) return 'pin'; if (/konfirmat/i.test(s)) return 'conf'; if (/kaišč/i.test(s)) return 'dowel'; if (/varžt/i.test(s)) return 'bolt'; if (/ekscentrik/i.test(s)) return 'cam'; if (/LED/.test(s)) return 'led'; if (/vinut|kabės/i.test(s)) return 'nail'; return ''; }
function content(c, r) {
  var ls = DR.cabLists(Object.assign({}, c, { extras:[] }), Object.assign({}, r, { worktop:null })), loose = function (p) { return p.role === 'LENTYNA' && !(p.edges || []).length; };
  var keyOf = function (p) { return p.drawerOf ? 'drawer' : isFr(p) ? 'fronts' : loose(p) ? 'shelf' : 'carc'; }, by = { carc:[], shelf:[], drawer:[], fronts:[] };
  ls.groups.forEach(function (g) { by[keyOf(g.p)].push(g); });
  var hw = ls.hwList.map(function (h) { var k = kindOf(h.item); return { item:h.item, qty:h.qty, unit:h.unit, k:k, st:/^(hinge|plate|cargo)$/.test(k) ? 'fronts' : k === 'pin' ? 'shelf' : /^(tbx|tandem|runner|rail)$/.test(k) ? 'drawer' : k ? 'carc' : '' }; });
  var steps = ['carc', 'shelf', 'drawer', 'fronts'].filter(function (k) { return by[k].length || (k === 'drawer' && hw.some(function (h) { return h.st === k; })); }), n = 0, posOf = {}, no = {};
  steps.forEach(function (k, i) { no[k] = i + 1; by[k].forEach(function (g) { g.no = ++n; g.label = DR.groupName(g.members.map(function (q) { return q.short || q.role; })); g.members.forEach(function (p) { posOf[p.name] = g.no; }); }); });
  return { by:by, steps:steps, no:no, posOf:posOf, hw:hw, n:n };
}

/* a pull-out (cargo) behind its front: frame, baskets and runner, as the 3-D view shows it (assembly.js) — a picture, not a size */
function cargoBoxes(m, r) {
  var x = m.x, z = m.z, w = m.w, h = m.h, d = r.dims || {}, dep = Math.max(200, Math.min(500, d.D - 60)), sd = Math.max(Math.min(25, w * 0.12), (d.t || 18) + 8), bx = x + sd, bw = Math.max(40, w - 2 * sd), z0 = Math.max(z + 20, (d.t || 18) + 12), z1 = z + h - 30, nb = Math.max(2, Math.min(6, Math.round((z1 - z0) / 260) + 1)), out = [];
  var add = function (o, s) { out.push({ e:[0, 1, 2].map(function (k) { return [o[k], o[k] + s[k]]; }), fit:'drawer', thin:true }); };
  add([bx, 4, z0], [bw, 6, z1 - z0]); add([bx, dep - 8, z0], [bw, 8, z1 - z0]);
  for (var q = 0; q < nb; q++) { var zb = z0 + (z1 - z0 - 70) * q / Math.max(1, nb - 1); add([bx, 12, zb], [bw, dep - 22, 3]); add([bx, 12, zb + 4], [3, dep - 22, 56]); add([bx + bw - 3, 12, zb + 4], [3, dep - 22, 56]); }
  return out;
}

/* ---------------------------------------------------------------- step 1: the carcass pulled apart */
function carcassPic(c, r, ct, x, y, w, h) {
  var all = DR.cabBoxes(r, { plinth:false }), loose = function (b) { return b.p && b.p.role === 'LENTYNA' && !(b.p.edges || []).length; };
  var parts = all.filter(function (b) { return b.p && !b.front && !b.p.drawerOf && !loose(b); }), inside = all.filter(function (b) { return b.p && !b.front && (b.p.drawerOf || loose(b)); }), fr = all.filter(function (b) { return b.front; }), bx = all.filter(function (b) { return b.leg; }).concat(parts); if (!parts.length) return '';
  var fits = DR.fittingBoxes(r, c, DR.cabBoxes(r, { fronts:false, legs:false, plinth:false })).filter(function (b) { return !b.cup; });
  var bb = bounds(parts), ext = bb.map(function (q) { return q[1] - q[0]; }), E = [Math.max(110, Math.min(260, 0.3 * ext[0])), Math.max(110, Math.min(220, 0.3 * ext[1])), Math.max(90, Math.min(200, 0.2 * ext[2]))];
  bx.forEach(function (b) { b.o = b.e.map(function (q) { return q.slice(); }); if (b.leg) return; var d = b.e.map(function (q) { return q[1] - q[0]; }), k = d.indexOf(Math.min.apply(null, d)), v = [0, 0, 0];
    if (Math.abs(b.e[k][0] - bb[k][0]) < 1) v[k] = -E[k]; else if (Math.abs(b.e[k][1] - bb[k][1]) < 1) v[k] = E[k]; else if (k === 1 && b.e[1][0] > (bb[1][0] + bb[1][1]) / 2) v[1] = E[1];   // an upright rail set in from the back edge goes back with the back
    move(b, v); });
  bx.forEach(function (b) { if (b.leg) { var u = parts.filter(function (q) { return q.disp[2] < 0; })[0]; move(b, u ? [0, 0, u.disp[2] - 25] : [0, 0, 0]); } });
  /* what goes in: shelves and drawers drawn half out, with their supports and runners; the fronts before them, see-through */
  var dispOf = {}, out1 = -Math.min(330, 0.55 * ext[1]), hasD = fr.some(function (b) { return b.drawer; }), out2 = out1 - (hasD ? 130 : 200); parts.forEach(function (b) { dispOf[b.p.name] = b.disp; });
  inside.forEach(function (b) { move(b, [0, b.p.drawerOf ? out1 : -0.3 * ext[1], 0]); });
  ((r.visual || {}).doors || []).forEach(function (d) { if (d.cargo) fits = fits.concat(cargoBoxes(d, r)); });
  ((r.visual || {}).leds || []).forEach(function (l) { var on = parts.filter(function (b) { return b.o.every(function (g, k) { return l.e[k][0] < g[1] + 1 && l.e[k][1] > g[0] - 1; }); })[0]; fits.push({ e:l.e.map(function (g) { return g.slice(); }), led:true, att:on && on.p.name }); });
  fits.forEach(function (b) { move(b, b.fit === 'drawer' ? [0, out1, 0] : dispOf[b.att] || dispOf[b.side] || [0, 0, 0]); });
  fr.forEach(function (b) { move(b, [0, out2, 0]); }); bx = bx.concat(inside, fits);
  var V = DR.viewIso(ISO), order = DR.solve(bx, V), forder = DR.solve(fr, V), aft = [], bef = [], top = '', kinds = {}, tails = [];
  /* every bore in a part's end: from where it sits, through the part it meets, to the screw outside */
  parts.forEach(function (B) { var p = B.p, q = p.place; (p.edges || []).forEach(function (e) {
    var a, b2, out; if (e.edge === 'x0') { a = 0; b2 = e.pos; out = q.u.map(function (v) { return -v; }); } else if (e.edge === 'x1') { a = p.L; b2 = e.pos; out = q.u; } else if (e.edge === 'y0') { a = e.pos; b2 = 0; out = q.v.map(function (v) { return -v; }); } else { a = e.pos; b2 = p.W; out = q.v; }
    var pt = [0, 1, 2].map(function (i) { return q.o[i] + a * q.u[i] + b2 * q.v[i] - p.T / 2 * q.n[i]; }), pin = pt.map(function (v, i) { return v + out[i] * 1.2; });
    var Q = parts.filter(function (z) { return z !== B && z.o.every(function (g, k) { return pin[k] > g[0] + 0.01 && pin[k] < g[1] - 0.01; }); })[0]; if (!Q) return;
    var kind = e.d === 5 ? 'conf' : Math.abs(e.depth - 27) < 0.5 ? 'dowel' : 'cam'; kinds[kind] = 1;
    var A = pt.map(function (v, i) { return v + B.disp[i]; }), F = pt.map(function (v, i) { return v + Q.disp[i]; }), k0 = Math.max(order.indexOf(B), order.indexOf(Q)), iQ = order.indexOf(Q);
    var seg = function (p0, p1) { return { a:p0, b:p1 }; }; if (Math.hypot(A[0] - F[0], A[1] - F[1], A[2] - F[2]) > 2) tails.push({ i:k0, on:'aft', s:seg(A, F), kind:kind });
    if (kind === 'conf') { var th = Q.o.map(function (g) { return g[1] - g[0]; }), t = Math.abs(dot(out, th)), X0 = F.map(function (v, i) { return v + out[i] * t; }), X1 = F.map(function (v, i) { return v + out[i] * (t + 26); }), X2 = F.map(function (v, i) { return v + out[i] * (t + 78); });
      tails.push({ i:iQ, on:dot(out, V.d) < 0 ? 'top' : 'bef', s:seg(X0, X1), kind:'lead' }); tails.push({ i:iQ, on:dot(out, V.d) < 0 ? 'top' : 'bef', s:seg(X1, X2), kind:'screw' }); } }); });
  var pb = picBox(order.concat(forder)); tails.forEach(function (t) { [t.s.a, t.s.b].forEach(function (p) { var q = V.pr(p); pb[0] = Math.min(pb[0], q[0]); pb[1] = Math.max(pb[1], q[0]); pb[2] = Math.min(pb[2], q[1]); pb[3] = Math.max(pb[3], q[1]); }); });
  var fp = place(pb, x + 11, y + 2, w - 22, h - 4, 0.19), m = fp.m;
  tails.forEach(function (t) { var a = m(V.pr(t.s.a)), b = m(V.pr(t.s.b)), s;
    if (t.kind === 'screw') { var l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; s = LN(a, b, 0.75, C.fix) + LN([b[0] + n[0] * 1.1, b[1] + n[1] * 1.1], [b[0] - n[0] * 1.1, b[1] - n[1] * 1.1], 0.9, C.fix); }
    else s = LN(a, b, 0.22, C.fix, '1.1 0.9') + (t.kind === 'lead' ? '' : t.kind === 'conf' ? '' : '<circle cx="' + f2(a[0]) + '" cy="' + f2(a[1]) + '" r="0.8" fill="' + (t.kind === 'cam' ? C.fix : '#fff') + '" stroke="' + C.fix + '" stroke-width="0.3"/>');
    if (t.on === 'top') top += s; else if (t.on === 'bef') bef[t.i] = (bef[t.i] || '') + s; else aft[t.i] = (aft[t.i] || '') + s; });
  var svg = draw(order, m, { bands:true, before:bef, after:aft }) + top + '<g opacity="0.45">' + draw(forder, m, { lw:0.3 }) + '</g>' + forder.map(function (b) { return b.faces.map(function (f) { return PG(f.pts.map(m), 'none', C.ink, 0.25); }).join(''); }).join(''), seen = {}, items = [];
  order.slice().reverse().concat(forder).forEach(function (b) { if (!b.p || !ct.posOf[b.p.name] || seen[ct.posOf[b.p.name]]) return; var s = spot(b, b.front ? forder : order); if (s) { seen[ct.posOf[b.p.name]] = 1; items.push({ a:m(s), n:ct.posOf[b.p.name] }); } });
  var a0 = m([pb[0], pb[3]]), a1 = m([pb[1], pb[2]]);
  svg += columns(items, Math.max(x + 4, a0[0] - 6), Math.min(x + w - 4, a1[0] + 6), y + 5, y + h - 5, 3.3);
  /* legend: only what is in this picture */
  var lx = x + 3 + tw(L.whole, 4.4, true) * 0.9, ly = y - 1.6;
  if (parts.some(function (b) { return bandNormals(b.p).length; })) { svg += RC(lx, ly - 2, 6, 1.5, { fill:C.band, st:C.ink, w:0.15 }) + T(lx + 7.5, ly, L.band, 2.7, { fill:C.soft }); lx += 12 + tw(L.band, 2.7) * 0.9; }
  [['conf', L.screw], ['cam', L.cam], ['dowel', L.dowel]].forEach(function (k) { if (!kinds[k[0]]) return; svg += (k[0] === 'conf' ? LN([lx, ly - 1], [lx + 5, ly - 1], 0.75, C.fix) + LN([lx, ly - 2.1], [lx, ly + 0.1], 0.9, C.fix) : '<circle cx="' + f2(lx + 3) + '" cy="' + f2(ly - 1) + '" r="0.9" fill="' + (k[0] === 'cam' ? C.fix : '#fff') + '" stroke="' + C.fix + '" stroke-width="0.3"/>') + T(lx + 6.5, ly, k[1], 2.7, { fill:C.soft }); lx += 11 + tw(k[1], 2.7) * 0.9; });
  return svg;
}

/* ---------------------------------------------------------------- step: shelves (front view, fronts off) */
function shelfPic(c, r, ct, x, y, w, h) {
  var bx = DR.cabBoxes(r, { fronts:false, plinth:false }).filter(function (b) { return !(b.p && b.p.drawerOf); }), V = DR.viewOrtho('front'), order = DR.solve(bx, V), pb = picBox(order), fp = place(pb, x + 1, y + 8, w - 16, h - 16, 0.12, true), m = fp.m, svg = draw(order, m, { flat:true });
  var P = function (a, z) { return m([a, z]); }, ps = bx.filter(function (b) { return b.p; }), sz = function (b) { return b.e.map(function (q) { return q[1] - q[0]; }); };
  var ver = ps.filter(function (b) { var d = sz(b); return d[0] < Math.min(d[1], d[2]) && d[2] > 100; });
  var hor = ps.filter(function (b) { var d = sz(b); return d[2] < Math.min(d[0], d[1]); });
  /* the spaces: left and right by the uprights that stand beside that shelf, not over the whole height */
  var top = bounds(ps)[2][1], done = {}, tops = {}; svg += outerFront(P, bounds(ps), Math.max(0, -pb[2] > 30 ? -pb[2] : 0));
  hor.filter(function (b) { return ct.posOf[b.p.name] && b.p.role === 'LENTYNA'; }).forEach(function (b) {
    var xm = (b.e[0][0] + b.e[0][1]) / 2, me = b.e[2], over = hor.filter(function (q) { return q !== b && q.e[0][0] < xm && q.e[0][1] > xm; }), dn = over.filter(function (q) { return q.e[2][1] <= me[0] + 0.5; }).sort(function (p, q) { return q.e[2][1] - p.e[2][1]; })[0], up = over.filter(function (q) { return q.e[2][0] >= me[1] - 0.5; }).sort(function (p, q) { return p.e[2][0] - q.e[2][0]; })[0];
    var xd = b.e[0][0] + (b.e[0][1] - b.e[0][0]) * 0.3; [[dn && dn.e[2][1], me[0]], [me[1], up && up.e[2][0]]].forEach(function (g) { if (g[0] == null || g[1] == null || g[1] - g[0] < 30) return; var k = Math.round(xd) + '|' + Math.round(g[0]) + '|' + Math.round(g[1]); if (done[k]) return; done[k] = 1; svg += DM(P(xd, g[0]), P(xd, g[1]), [1, 0], 0, nm(Math.round(g[1] - g[0])), { z:3 }); });
    svg += ball(P(b.e[0][0] + (b.e[0][1] - b.e[0][0]) * 0.72, (me[0] + me[1]) / 2), ct.posOf[b.p.name], 2.7);
    var l = ver.filter(function (q) { return q.e[0][1] <= b.e[0][0] + 6 && q.e[2][0] < me[0] && q.e[2][1] > me[1]; }).map(function (q) { return q.e[0][1]; }).sort(function (p, q) { return q - p; })[0], rr = ver.filter(function (q) { return q.e[0][0] >= b.e[0][1] - 6 && q.e[2][0] < me[0] && q.e[2][1] > me[1]; }).map(function (q) { return q.e[0][0]; }).sort(function (p, q) { return p - q; })[0];
    if (l != null && rr != null) tops[l + '|' + rr] = [l, rr]; });
  var tk = Object.keys(tops).map(function (k) { return tops[k]; }); if (tk.length > 1) tk.forEach(function (q) { svg += DM(P(q[0], top), P(q[1], top), [0, -1], 3, nm(q[1] - q[0]), { z:3 }); });   // one bay: its width is not worth a figure
  return svg;
}

/* ---------------------------------------------------------------- step: one drawer pulled apart */
function drawerPic(c, r, ct, x, y, w, h) {
  var ds = (r.panels || []).filter(function (p) { return p.role === 'FASADAS' && p.place; }).map(function (p) { return { f:p, own:(r.panels || []).filter(function (q) { return q.drawerOf === p.name && q.place; }) }; }), d = ds.slice().sort(function (a, b) { return b.own.length - a.own.length; })[0]; if (!d) return '';
  var carc = DR.cabBoxes(r, { fronts:false, legs:false, plinth:false }), fits = DR.fittingBoxes(r, c, carc).filter(function (b) { return b.fit === 'drawer' && b.att === d.f.name; });
  var bx = DR.cabBoxes(r, { legs:false, plinth:false }).filter(function (b) { return b.p && (b.p.name === d.f.name || b.p.drawerOf === d.f.name); }).concat(fits), body = bx.filter(function (b) { return !b.front; }), bb = bounds(body.length ? body : bx), cx = (bb[0][0] + bb[0][1]) / 2, D = bb[1][1] - bb[1][0];
  bx.forEach(function (b) { var v = [0, 0, 0]; if (b.front) v[1] = -Math.max(120, D * 0.35); else if (b.p && b.p.role === 'STALC_GALAS') v = [0, D * 0.3, 40]; else if (b.p && b.p.role === 'STALC_PRIEKIS') v[1] = -60; else if (b.p && b.p.role === 'STALC_DUGNAS') v[2] = -70;
    else v[0] = (b.e[0][0] + b.e[0][1]) / 2 < cx ? -70 : 70; move(b, v); });
  var V = DR.viewIso(ISO), order = DR.solve(bx, V), pb = picBox(order), nL = ds.filter(function (q) { return !q.own.length; }), fp = place(pb, x + 8, y + 8, w - 16, h - 10 - (nL.length ? 7 : 0), 0.2, true), m = fp.m, svg = draw(order, m, { lw:0.2 }), items = [];
  order.forEach(function (b) { if (!b.p || !ct.posOf[b.p.name]) return; var s = spot(b, order); if (s) items.push({ a:m(s), n:ct.posOf[b.p.name] }); });
  var a0 = m([pb[0], pb[3]]), a1 = m([pb[1], pb[2]]); svg += columns(items, Math.max(x + 3.5, a0[0] - 4), Math.min(x + w - 3.5, a1[0] + 4), a0[1] + 3, a1[1] - 3, 2.9);
  if (ds.some(function (q) { return q.own.length; })) nL.forEach(function (q, i) { if (i) return; var yN = Math.min(y + h - 5.4, a1[1] + 9); svg += T(x + w / 2, yN, nL.map(function (z) { return z.f.short; }).join(', ') + ':', 2.8, { a:'middle', b:true, fill:C.gap }) + T(x + w / 2, yN + 3.6, L.noBox, 2.8, { a:'middle', fill:C.gap }); });
  return svg;
}

/* ---------------------------------------------------------------- step: fronts, their gaps and hinges */
function frontPic(c, r, ct, x, y, w, h) {
  var all = DR.cabBoxes(r, { plinth:false }), fr = all.filter(function (b) { return b.front; }), ca = all.filter(function (b) { return b.p && !b.front && !b.p.drawerOf; }); if (!fr.length) return '';
  var cb = ca.length ? bounds(ca) : bounds(fr), fb = bounds(fr), pb = [Math.min(cb[0][0], fb[0][0]), Math.max(cb[0][1], fb[0][1]), Math.min(cb[2][0], fb[2][0]), Math.max(cb[2][1], fb[2][1])];
  var fp = place(pb, x + 5, y + 9, w - 15, h - 24, 0.12, true), m = fp.m, P = function (a, z) { return m([a, z]); }, svg = '', r1 = function (v) { return Math.round(v * 10) / 10; };
  var box = function (e, o) { var a = P(e[0][0], e[2][1]), b = P(e[0][1], e[2][0]); return RC(a[0], a[1], b[0] - a[0], b[1] - a[1], o); };
  if (ca.length) svg += box(cb, { fill:'#ffffff', st:C.soft, w:0.25, dash:'1.4 1' });
  fr.forEach(function (b) { svg += '<g data-p="' + esc(b.p.name) + '">' + box(b.e, { fill:C.front, st:C.ink, w:0.35 }) + '</g>'; });
  var g1 = function (v) { return (v < 0 ? '+' : '') + nm(Math.abs(v)); };
  fr.forEach(function (b) { var a = P(b.e[0][0], b.e[2][1]), d = P(b.e[0][1], b.e[2][0]), cx = (a[0] + d[0]) / 2, cy = (a[1] + d[1]) / 2, sz = nm(b.e[0][1] - b.e[0][0]) + ' × ' + nm(b.e[2][1] - b.e[2][0]), hh = d[1] - a[1], ww = d[0] - a[0], two = hh > 14, z = Math.min(3, ww / tw(sz, 1) * 0.92);
    if (two) svg += ball([cx, cy - 2.4], ct.posOf[b.p.name], 3.1) + T(cx, cy + 5, sz, z, { a:'middle' }); else { var rr = Math.min(3, hh * 0.36), z2 = Math.min(3, (ww - 2 * rr - 4) / tw(sz, 1)); svg += ball([a[0] + rr + 1.5, cy], ct.posOf[b.p.name], rr) + (z2 > 1.9 ? T(a[0] + 2 * rr + 3, cy + z2 * 0.36, sz, z2) : ''); } });
  /* hinges: a mark on the edge they are on */
  var hs = 0; ((r.visual || {}).doors || []).forEach(function (d) { if (d.hinged === false || !d.ys || d.cargo) return; d.ys.forEach(function (yy) { hs++; var q = P(d.hingeLeft ? d.x : d.x + d.w, d.z + yy); svg += RC(q[0] + (d.hingeLeft ? 0.6 : -2.8), q[1] - 2, 2.2, 4, { fill:C.ink, r:0.4 }); }); });
  /* gaps: to the carcass at the outer fronts, between neighbours */
  var red = function (p, s, a) { return T(p[0], p[1], s, 3.1, { a:a, b:true, fill:C.gap, halo:true }); }, tick = function (a, b) { return LN(a, b, 0.25, C.gap); }, big = [];
  if (ca.length) {
    var gl = r1(fb[0][0] - cb[0][0]), gr = r1(cb[0][1] - fb[0][1]), gb = r1(fb[2][0] - cb[2][0]), gt = r1(cb[2][1] - fb[2][1]), yT = P(0, pb[3])[1], xR = P(pb[1], 0)[0], q;
    q = P(fb[0][0] - gl / 2, 0)[0]; svg += tick([q, yT - 0.6], [q, yT - 2.6]) + red([q, yT - 3.4], g1(gl), 'middle'); q = P(fb[0][1] + gr / 2, 0)[0]; svg += tick([q, yT - 0.6], [q, yT - 2.6]) + red([q, yT - 3.4], g1(gr), 'middle');
    [[gt, fb[2][1] + gt / 2, [fb[2][1], cb[2][1]]], [gb, fb[2][0] - gb / 2, [cb[2][0], fb[2][0]]]].forEach(function (g) { if (Math.abs(g[0]) > 60) { big.push(g); return; } var yy = P(0, g[1])[1]; svg += tick([xR + 0.6, yy], [xR + 2.6, yy]) + red([xR + 3.2, yy + 1.1], g1(g[0]), 'start'); });
    big.forEach(function (g) { svg += DM(P((cb[0][0] + cb[0][1]) / 2, g[2][0]), P((cb[0][0] + cb[0][1]) / 2, g[2][1]), [1, 0], 0, nm(Math.abs(g[0])), { z:3.2 }); });
    var sv = {}, sh = {}; fr.forEach(function (a) { fr.forEach(function (b) { if (a === b) return; var ox = Math.min(a.e[0][1], b.e[0][1]) - Math.max(a.e[0][0], b.e[0][0]), oz = Math.min(a.e[2][1], b.e[2][1]) - Math.max(a.e[2][0], b.e[2][0]);
      var v = r1(b.e[2][0] - a.e[2][1]), u = r1(b.e[0][0] - a.e[0][1]);
      if (ox > 20 && v >= 0 && v < 40) sv[Math.round(a.e[2][1])] = [v, a.e[2][1] + v / 2]; if (oz > 20 && u >= 0 && u < 40) sh[Math.round(a.e[0][1])] = [u, a.e[0][1] + u / 2]; }); });
    Object.keys(sv).forEach(function (k) { var yy = P(0, sv[k][1])[1]; svg += tick([xR + 0.6, yy], [xR + 2.6, yy]) + red([xR + 3.2, yy + 1.1], nm(sv[k][0]), 'start'); });
    Object.keys(sh).forEach(function (k) { var xx = P(sh[k][1], 0)[0]; svg += tick([xx, yT - 0.6], [xx, yT - 2.6]) + red([xx, yT - 3.4], nm(sh[k][0]), 'middle'); });
  }
  var yb = P(0, pb[2])[1] + 6, xc = x + w / 2, words = L.gaps.split('; '); if (!/>\+[\d]/.test(svg)) words.length = 1;   // the + is explained only where there is one
  svg += T(xc, yb, words[0], 2.6, { a:'middle', fill:C.gap }) + (words[1] ? T(xc, yb + 3.3, words[1], 2.6, { a:'middle', fill:C.gap }) : '');
  if (!words[1]) yb -= 3.3; if (hs) { var hw = tw(L.hinge, 2.6) + 4; svg += RC(xc - hw / 2, yb + 4.5, 1.6, 2.9, { fill:C.ink, r:0.3 }) + T(xc - hw / 2 + 3, yb + 7, L.hinge, 2.6, { fill:C.soft }); }
  return svg;
}

/* ---------------------------------------------------------------- the cabinet's code: the wall's letter + the cabinet's number, the same number its part labels start with (A3 → 3-KAIRE) */
function codeOf(proj, RM, i) { var me = RM && proj.layout && RM.placed(proj).filter(function (o) { return o.i === i; })[0]; return (me ? 'ABCDEFGH'.charAt(me.it.wall) : '') + (i + 1); }
function pillW(s, h) { return Math.max(h * 1.65, tw(s, h * 0.74, true) + h * 0.8); }
function pill(c, s, h, at) { var w = pillW(s, h); return (at ? LN(at, [c[0] - w / 2 + h * 0.45, c[1] + h * 0.4], 0.8, '#ffffff') + LN(at, [c[0] - w / 2 + h * 0.45, c[1] + h * 0.4], 0.2) + '<circle cx="' + f2(at[0]) + '" cy="' + f2(at[1]) + '" r="0.45" fill="' + C.ink + '"/>' : '') + RC(c[0] - w / 2, c[1] - h / 2, w, h, { fill:'#fff', st:C.ink, w:0.25, r:h / 2 }) + T(c[0], c[1] + h * 0.265, s, h * 0.74, { a:'middle' }); }
/* where in the cabinet the code stands: the place where it covers the fewest lines; the lower half when there is a choice */
function pillAt(q, bx, s, w, h) {
  var W2 = w / 2 / s, H2 = h / 2 / s, x0 = q.x + W2 + 1.6 / s, x1 = q.x + q.w - W2 - 1.6 / s, best = null, a, b, m = 0.5 / s, lead = 3 / s;
  if (x1 < x0) x0 = x1 = q.x + q.w / 2;
  for (a = 0; a <= 8; a++) for (b = 0; b <= 24; b++) { var x = x0 + (x1 - x0) * a / 8, z = q.z + H2 + lead + 2 / s + (q.h - 2 * H2 - lead - 4 / s) * b / 24, n = 0, L0 = x - W2 - m, L1 = x + W2 + m, Z0 = z - H2 - m, Z1 = z + H2 + m;
    bx.forEach(function (v) { if (v.cab !== q.i) return; var e = v.e, X = e[0], Z = e[2]; if (X[1] < L0 || X[0] > L1 || Z[1] < Z0 || Z[0] > Z1) return; X.forEach(function (t) { if (t > L0 && t < L1) n++; }); Z.forEach(function (t) { if (t > Z0 && t < Z1) n++; }); });
    bx.forEach(function (v) { if (v.cab === q.i && v.e[0][0] < x && v.e[0][1] > L0) v.e[2].forEach(function (t) { if (t <= Z0 && t > Z0 - lead) n += 0.3; }); });   // the leader's dot stays off the shelves too
    var c = n * 10 + Math.abs(a / 8 - 0.4) * 2 + Math.abs(b / 24 - 0.4) * 3; if (!best || c < best[0]) best = [c, x, z]; }
  return [best[1], best[2]];
}

/* ---------------------------------------------------------------- where the cabinet stands: the wall in small */
function wallItems(proj, infos, RM, wi) { var Lo = proj.layout; return RM.placed(proj).filter(function (o) { return o.it.wall === wi; }).map(function (o) { return { i:o.i, c:o.c, r:infos[o.i] && infos[o.i].r, x:o.it.x, z:RM.z0Of(o.c, o.it, Lo), w:RM.cabW(o.c), h:RM.cabH(o.c), d:RM.cabD(o.c) }; }); }
function locator(proj, infos, RM, i, x, y, w, h) {
  if (!RM || !proj.layout) return ''; var me = RM.placed(proj).filter(function (o) { return o.i === i; })[0]; if (!me) return '';
  var its = wallItems(proj, infos, RM, me.it.wall).filter(function (q) { return q.c.kind !== 'panel'; }), x0 = Math.min.apply(null, its.map(function (q) { return q.x; })), x1 = Math.max.apply(null, its.map(function (q) { return q.x + q.w; })), z1 = Math.max.apply(null, its.map(function (q) { return q.z + q.h; })), s = Math.min(w / Math.max(1, x1 - x0), h / z1), ox = x + w - (x1 - x0) * s, oy = y + h;
  return its.sort(function (a) { return a.i === i ? 1 : -1; }).map(function (q) { return RC(ox + (q.x - x0) * s, oy - (q.z + q.h) * s, q.w * s, q.h * s, { fill:q.i === i ? C.ink : '#fff', st:C.soft, w:0.2 }); }).join('') + LN([ox - 1, oy], [ox + (x1 - x0) * s + 1, oy], 0.3, C.soft);
}
function open() { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="420mm" height="297mm" font-family="' + FONT + '"><rect width="' + W + '" height="' + H + '" fill="#fff"/>'; }   // the size drawings.js pdf() looks for; the sheet itself is laid out in A4 mm
function foot(meta) { return T(MG, H - 4.2, meta.project, 2.8, { b:true }) + T(MG + tw(meta.project, 2.8, true) + 4, H - 4.2, meta.date, 2.8, { fill:C.soft }) + T(W - MG, H - 4.2, meta.no + ' / ' + meta.of, 3.2, { a:'end', b:true }); }

/* ---------------------------------------------------------------- lists */
function partList(ct, x, y, w, h) {
  var n = ct.n + ct.steps.filter(function (k) { return ct.by[k].length; }).length, rh = Math.min(5.6, h / n), z = Math.min(3.7, rh * 0.68), svg = '', yy = y, xs = x + w;
  ct.steps.forEach(function (k) { if (!ct.by[k].length) return;
    svg += RC(x, yy, w, rh, { fill:'#e9ecea' }) + RC(x + 1.3, yy + rh * 0.14, rh * 0.72, rh * 0.72, { fill:C.ink, r:0.6 }) + T(x + 1.3 + rh * 0.36, yy + rh * 0.7, String(ct.no[k]), z * 0.9, { a:'middle', b:true, fill:'#fff' }) + T(x + 8, yy + rh * 0.7, L[k], z * 0.92, { b:true }); yy += rh;
    ct.by[k].forEach(function (g) { var p = g.p, b = rh * 0.52;
      svg += '<g data-ps="' + esc(g.members.map(function (q) { return q.name; }).join('|')) + '"><rect class="ps-bg" x="' + f2(x) + '" y="' + f2(yy) + '" width="' + f2(w) + '" height="' + f2(rh) + '" fill="none"/>' + RC(x + 1.6, yy + (rh - b) / 2, b, b, { st:C.soft, w:0.25 }) + T(x + 11.4, yy + rh * 0.7, String(g.no), z, { a:'end', b:true }) + T(x + 14, yy + rh * 0.7, fitText(g.label, w - 60, z, true), z, { b:true }) + T(xs - 37, yy + rh * 0.7, g.members.length + ' ' + L.pcs, z * 0.92, { a:'end', b:g.members.length > 1, fill:g.members.length > 1 ? C.ink : C.soft }) + T(xs - 1, yy + rh * 0.7, nm(p.L) + ' × ' + nm(p.W) + ' × ' + nm(p.T), z * 0.92, { a:'end' }) + '</g>' + LN([x, yy + rh], [x + w, yy + rh], 0.1, C.hair); yy += rh; }); });
  return svg;
}
function wide(s, z) { var w = 0; String(s).split('').forEach(function (ch) { w += /[A-ZĄ-Ž0-9]/.test(ch) && ch === ch.toUpperCase() && !/\d/.test(ch) ? 0.7 : /[\s,.\/il]/.test(ch) ? 0.3 : 0.55; }); return w * z; }   // text in capitals is wider
function hwName(s) { return DR.hwText(s, lang).replace(/^BLUM TANDEMBOX plieninis galas M, LW=(\d+)/i, 'TANDEMBOX galas M, LW=$1').replace(/^BLUM /, ''); }
function fitList(ct, x, y, w, h) {
  if (!ct.hw.length) return T(x, y + 5, L.noFit, 3, { fill:C.soft });
  var order = ['carc', 'shelf', 'drawer', 'fronts', ''], hw = ct.hw.slice().sort(function (a, b) { return order.indexOf(a.st) - order.indexOf(b.st); }), per = hw.length <= 4 ? 4 : Math.ceil(hw.length / 2), rows = Math.ceil(hw.length / per), cw = w / per, ch = h / rows, svg = '';
  hw.forEach(function (q, i) { var cx = x + (i % per) * cw, cy = y + Math.floor(i / per) * ch, ic = q.k && q.k !== 'cargo' ? Math.min(ch - 3, 11) : 0, tx = cx + ic + (ic ? 3.5 : 2.5), W0 = cw - ic - 4.5, z = 2.6, ws = hwName(q.item).split(' '), ls = [''];
    ws.forEach(function (v) { var l = ls.length - 1, t = (ls[l] + ' ' + v).trim(); if (!ls[l] || wide(t, z) <= W0) ls[l] = t; else ls.push(v); }); if (ls.length > 3) ls = [ls[0], ls[1], fitText(ls.slice(2).join(' '), W0, z)]; var up = ls.length > 2 ? 1.7 : 0;
    svg += RC(cx, cy, cw - 1.4, ch - 1.4, { st:C.hair, w:0.2, r:1 }) + (ic ? DR.iconSvg(q.k === 'rail' ? 'runner' : q.k, cx + 1.5 + ic / 2, cy + (ch - 1.4) / 2, ic) : '');
    svg += T(tx, cy + (ch - 1.4) / 2 - 0.6 - up, String(q.qty).replace('.', ',') + ' ' + DR.unitText(q.unit, lang), cw < 36 ? 3.4 : 3.9, { b:true }); ls.forEach(function (l, k) { svg += T(tx, cy + (ch - 1.4) / 2 + 2.7 - up + k * 2.8, l, z); });
    if (ct.no[q.st]) svg += RC(cx + cw - 6.2, cy + 0.9, 3.9, 3.9, { fill:C.ink, r:0.6 }) + T(cx + cw - 4.25, cy + 3.9, String(ct.no[q.st]), 3, { a:'middle', b:true, fill:'#fff' }); });
  return svg;
}

/* ---------------------------------------------------------------- the cabinet at its wall: outer sizes, and what is on the wall behind it */
var PTC = { cold:'#2f6fc4', hot:'#c9442e', drain:'#6d746f' };
/* sockets, pipes, sills and door casings behind the cabinet, in the cabinet's own axes (y 0 = the carcass front, y D = the wall), each with what it runs into */
function wallThings(proj, RM, c, r, i) {
  if (!RM || !proj.layout) return []; var me = RM.placed(proj).filter(function (o) { return o.i === i; })[0]; if (!me) return [];
  var Lo = proj.layout, W0 = RM.cabW(c), H0 = RM.cabH(c), D0 = RM.cabD(c), z0 = RM.z0Of(c, me.it, Lo), out = [], wt = Lo.worktop && r.worktop, zTop = wt ? wt.z1 : H0;
  var add = function (type, boxes, mid, id) { if (!boxes.length) return; var e = boxes.map(function (q) { return [[q[0] - me.it.x, q[1] - me.it.x], [D0 + q[2], D0 + Math.min(0, q[3])], [q[4] - z0, q[5] - z0]]; }), b = bounds(e.map(function (v) { return { e:v }; }));
    if (b[0][1] <= 0.5 || b[0][0] >= W0 - 0.5 || b[2][1] <= -z0 || b[2][0] >= zTop - 0.5 || (RM.level(c) === 'wall' && b[2][1] <= 0.5)) return; out.push({ id:id, t:type, es:e, b:b, z:mid && mid[1], x:mid && mid[0] - me.it.x, hit:[], cut:[] }); };
  (RM.ptsOf ? RM.ptsOf(Lo) : []).forEach(function (pt) { if (pt.wall === me.it.wall) add(pt.type, RM.ptParts(pt).map(function (q) { return q.e; }), [pt.x, pt.z], pt.id); });
  (RM.opsOf ? RM.opsOf(Lo) : []).forEach(function (op) { if (op.wall === me.it.wall) add(RM.isDoor(op) ? 'door' : 'window', RM.opParts(op, 150, Lo).filter(function (q) { return q.e[2] < -0.5; }).map(function (q) { return q.e; })); });
  if (!out.length) return out;
  var bx = DR.cabBoxes(r, {}), mine = bx.concat(DR.fittingBoxes(r, c, DR.cabBoxes(r, { fronts:false, legs:false, plinth:false })).filter(function (v) { return v.fit === 'drawer' || v.fit === 'runner'; })); ((r.visual || {}).doors || []).forEach(function (d) { if (d.cargo) cargoBoxes(d, r).forEach(function (v) { v.cargo = true; mine.push(v); }); });
  if (wt) mine.push({ e:[[wt.x0, wt.x1], [wt.y0, wt.y1], [wt.z0, wt.z1]], wt:true });
  out.forEach(function (o) { mine.forEach(function (v) { if (!o.es.some(function (e) { return [0, 1, 2].every(function (k) { return Math.min(e[k][1], v.e[k][1]) - Math.max(e[k][0], v.e[k][0]) > 0.5; }); })) return;
    var back = v.p && (v.p.role === 'PLAUSAS' || v.p.role === 'NUGARA'), n = v.p ? v.p.short || v.p.role : v.cargo ? L.runs : v.wt ? L.wt1 : v.plinth ? L.plinth : v.leg ? L.leg : L.dbox, l = back ? o.cut : o.hit; if (l.indexOf(n) < 0) l.push(n); }); });
  return out;
}
function hatch(x, y, w, h) { var s = RC(x, y, w, h, { fill:'#eceeec' }), k, st = 1.5; for (k = st; k < w + h; k += st) { var a = [x + Math.min(k, w), y + Math.max(0, k - w)], b = [x + Math.max(0, k - h), y + Math.min(k, h)]; s += LN(a, b, 0.1, '#8d9691'); } return s; }
/* codes beside the wall; those at the same place share a line */
function wallCodes(l, at, a, up) { var g = []; l.map(function (o) { return { p:at(o), s:L.pt[o.t][0], bad:o.hit.length > 0 }; }).sort(function (p, q) { return p.p[up ? 0 : 1] - q.p[up ? 0 : 1]; }).forEach(function (o) { var e = g[g.length - 1], k = up ? 0 : 1, need = up ? (e ? tw(e.s.join(' '), 2.3, true) / 2 + 3 : 0) : 2.6; if (e && o.p[k] - e.p[k] < need) { if (e.s.indexOf(o.s) < 0) e.s.push(o.s); e.bad = e.bad || o.bad; } else g.push({ p:o.p, s:[o.s], bad:o.bad }); });
  return g.map(function (e) { return T(e.p[0], e.p[1], e.s.join(' '), 2.3, { a:a, b:true, fill:e.bad ? C.gap : C.ink }); }).join(''); }
function thingBox(o, f) { return o.es.map(function (e) { var q = f(e), bad = o.hit.length > 0; return RC(q[0], q[1], Math.max(0.5, q[2]), Math.max(0.5, q[3]), { fill:bad ? C.gap : PTC[o.t] || '#ffffff', st:bad ? C.gap : C.ink, w:0.18 }); }).join(''); }
/* the lines under the views: where each thing is and whether it is in the way */
function wallLines(proj, RM, c, i, things) {
  var me = RM && proj.layout && RM.placed(proj).filter(function (o) { return o.i === i; })[0], out = []; if (!me) return out;
  var by = {}, Lo = proj.layout, at = function (k) { return RM.placed(proj).filter(function (o) { return o.i === k; })[0]; };   // Builder's own room checks, one line per kind
  if (RM.problems) RM.problems(proj).list.forEach(function (q) { if (q.a !== i && q.b !== i || !L.pb[q.kind]) return; var t = L.pb[q.kind], k = q.a === i ? q.b : q.a, o = q.kind === 'hit' && at(k), z = o && RM.z0Of(o.c, o.it, Lo), top = RM.z0Of(c, me.it, Lo) + RM.cabH(c);
    if (o && Lo.worktop && RM.wtOf(c) && z >= top - 0.5) t = L.pbWt; if (!by[t]) { by[t] = []; } if (o) by[t].push(codeOf(proj, RM, k)); });
  Object.keys(by).forEach(function (t) { out.push({ s:t + (by[t].length ? ' ' + by[t].join(', ') : ''), bad:true }); });
  things.slice().sort(function (a, b) { return b.hit.length - a.hit.length; }).forEach(function (o) { out.push({ s:L.pt[o.t][0] + ' – ' + L.pt[o.t][1].toLowerCase() + (o.z != null ? ': ' + nm(o.z) + ' ' + L.onFloor + ', ' + nm(o.x) + ' ' + L.fromL : ''), e:o.hit.length ? L.hits + ' ' + o.hit.join(', ') : o.cut.length ? L.cut + ' ' + o.cut.join(', ') : L.free, bad:o.hit.length > 0, cut:!o.hit.length && o.cut.length > 0 }); });
  if (RM.level(c) === 'wall') out.push({ s:L.hangs + ' ' + nm(RM.z0Of(c, me.it, proj.layout)) + ' ' + L.onFloor });
  if (!things.length) out.push({ s:L.noPts, soft:true });
  return out;
}
function wallText(ln, x, y, w) { var svg = '';
  ln.forEach(function (q, k) { var yy = y + 3.4 + k * 3.7, z = 2.7; svg += T(x, yy, q.s, z, { fill:q.soft ? C.soft : q.bad && !q.e ? C.gap : C.ink, b:q.bad && !q.e }) + (q.e ? T(x + wide(q.s, z) * 0.93 + 3, yy, fitText(q.e, w - wide(q.s, z) * 0.93 - 4, z, true), z, { fill:q.bad ? C.gap : q.cut ? C.fix : C.soft, b:q.bad || q.cut }) : ''); });
  return svg; }
/* outer sizes round a front picture: the width under it, the carcass height beside it and the height with the legs */
function outerFront(P, cb, legs) { var s = DM(P(cb[0][0], -legs), P(cb[0][1], -legs), [0, 1], 4.5, nm(cb[0][1] - cb[0][0]), { z:3.2, b:true }) + DM(P(cb[0][1], cb[2][0]), P(cb[0][1], cb[2][1]), [1, 0], 4.5, nm(cb[2][1] - cb[2][0]), { z:3.2, b:true });
  return s + (legs ? DM(P(cb[0][1], -legs), P(cb[0][1], cb[2][1]), [1, 0], 9.5, nm(cb[2][1] + legs), { z:3 }) : ''); }
function wallViews(proj, RM, c, r, i, th, x, y, w, h) {
  var ca = DR.cabBoxes(r, { fronts:false, legs:false, plinth:false }).filter(function (b) { return b.p && !b.p.drawerOf; }); if (!ca.length) return '';
  var cb = bounds(ca), all = bounds(DR.cabBoxes(r, { plinth:false })), D0 = (r.dims && r.dims.D) || cb[1][1], legs = Math.max(0, -all[2][0] > 30 && (r.legs || []).length ? -all[2][0] : 0), y0 = Math.min(0, all[1][0]), placed = !!(RM && proj.layout && RM.placed(proj).some(function (o) { return o.i === i; })), svg = '';
  var cw = cb[0][1] - cb[0][0], ch = cb[2][1] + legs, dep = D0 - y0, s = Math.min((w - (legs ? 22 : 17)) / dep, (w - 5) / cw, (h - 37) / (ch + dep), 0.1), yb = y + 7 + ch * s, cx = x;
  /* from the left side: the near side is left out, the wall on the left */
  var tk = +c.thick || 18, sb = DR.cabBoxes(r, { plinth:true }).concat(DR.fittingBoxes(r, c, DR.cabBoxes(r, { fronts:false, legs:false, plinth:false })).filter(function (v) { return v.fit === 'drawer'; })); ((r.visual || {}).doors || []).forEach(function (d) { if (d.cargo) sb = sb.concat(cargoBoxes(d, r)); });
  sb = sb.filter(function (b) { return !(b.p && !b.front && !b.p.drawerOf && b.e[0][1] <= cb[0][0] + tk + 1 && b.e[1][1] - b.e[1][0] > 60 && b.e[2][1] - b.e[2][0] > 60); });
  var xW = cx + 9, Ps = function (yy, z) { return [xW + (D0 - yy) * s, yb - (z + legs) * s]; };
  svg += T(cx, y + 2, L.fromS, 3.4, { b:true }); if (placed) svg += hatch(xW - 2.4, yb - ch * s - 2, 2.4, ch * s + 2 + (legs ? 0 : 2));
  svg += draw(DR.solve(sb, DR.viewOrtho('left')), function (q) { return Ps(-q[0], q[1]); }, { flat:true, lw:0.18 });
  if (placed) svg += LN([xW, yb - ch * s - 2], [xW, yb + (legs ? 0 : 2)], 0.45); if (legs) svg += LN([xW - 2.4, yb], [xW + dep * s + 2, yb], 0.45);
  svg += th.map(function (o) { return thingBox(o, function (e) { var a = Ps(e[1][1], e[2][1]); return [a[0], a[1], (e[1][1] - e[1][0]) * s, (e[2][1] - e[2][0]) * s]; }); }).join('') + wallCodes(th, function (o) { return [xW - 3, Ps(0, (o.b[2][0] + o.b[2][1]) / 2)[1] + 0.8]; }, 'end');
  svg += DM(Ps(D0, -legs), Ps(0, -legs), [0, 1], 4.5, nm(D0), { z:3.2, b:true }) + (y0 < -1 ? DM(Ps(D0, -legs), Ps(y0, -legs), [0, 1], 9, nm(dep), { z:3 }) : '');
  svg += DM(Ps(y0, cb[2][0]), Ps(y0, cb[2][1]), [1, 0], 4.5, nm(cb[2][1] - cb[2][0]), { z:3.2, b:true }) + (legs ? DM(Ps(y0, -legs), Ps(y0, cb[2][1]), [1, 0], 9.5, nm(ch), { z:3 }) : '');
  y = yb + 16; cx = x + 2.5;
  /* from above: the top and the rails off, the wall at the top */
  var tb = sb.concat(DR.cabBoxes(r, { fronts:false, legs:false, plinth:false }).filter(function (b) { return b.p && sb.every(function (q) { return q.p !== b.p; }); })).filter(function (b) { return !b.leg && !b.plinth && !(b.p && !b.front && !b.p.drawerOf && b.e[2][1] - b.e[2][0] < 130 && b.e[2][0] > cb[2][1] - 140); });
  var yW = y + 5 + 4, Pt = function (a, yy) { return [cx + (a - cb[0][0]) * s, yW + (D0 - yy) * s]; };
  svg += DM(Pt(cb[0][0], y0), Pt(cb[0][1], y0), [0, 1], 4.5, nm(cw), { z:3.2, b:true }) + T(x, y + 2, L.fromT, 3.4, { b:true }); if (placed) svg += hatch(cx - 2, yW - 2.4, cw * s + 4, 2.4);
  svg += draw(DR.solve(tb, DR.viewOrtho('top')), function (q) { return Pt(q[0], q[1]); }, { flat:true, lw:0.18 }); if (placed) svg += LN([cx - 2, yW], [cx + cw * s + 2, yW], 0.45);
  svg += th.map(function (o) { return thingBox(o, function (e) { var a = Pt(Math.max(e[0][0], -2 / s), e[1][1]), b = Math.min(e[0][1], cw + 2 / s) - Math.max(e[0][0], -2 / s); return [a[0], a[1], b * s, (e[1][1] - e[1][0]) * s]; }); }).join('') + wallCodes(th, function (o) { return [Pt(Math.max(0, Math.min(cw, (o.b[0][0] + o.b[0][1]) / 2)), 0)[0], yW - 3]; }, 'middle', true);
  return svg;
}

/* ---------------------------------------------------------------- the cabinet's sheet */
function sheetCab(proj, infos, RM, i, meta) {
  var c = proj.cabinets[i], r = infos[i].r, ct = content(c, r), d = r.dims || {}, svg = open(), nr = codeOf(proj, RM, i), hx = MG + pillW(nr, 7) + 3.5;
  /* head: the code, the name, the size, where it stands */
  svg += pill([MG + pillW(nr, 7) / 2 + 0.2, MG + 4.6], nr, 7);
  svg += T(hx, MG + 6.6, fitText(c.name || '', 150, 6, true), 6, { b:true }) + T(hx, MG + 15, nm(d.W) + ' × ' + nm(d.H) + ' × ' + nm(d.D), 6) + T(hx + tw(nm(d.W) + ' × ' + nm(d.H) + ' × ' + nm(d.D), 6) * 0.86 + 4, MG + 15, L.whd, 3, { fill:C.soft });
  svg += locator(proj, infos, RM, i, W - MG - 80, MG, 80, 17) + LN([MG, 28.5], [W - MG, 28.5], 0.3, C.ink);
  var LW = 136, RX = MG + LW + 5, RW = W - MG - RX, yT = 35, fitH = ct.hw.length > 4 ? 31 : 17, fY = H - 9 - fitH, ny = ct.n + ct.steps.length, listH = Math.min(ny * 5.2, 78), top = ct.steps.filter(function (k) { return k !== 'carc'; }), lY = H - 9 - listH, things = wallThings(proj, RM, c, r, i), ln = wallLines(proj, RM, c, i, things).slice(0, 5), vH = lY - yT - 6 - ln.length * 3.7;
  if (ct.by.carc.length) { svg += T(MG, yT, L.whole, 4.4, { b:true }) + carcassPic(c, r, ct, MG, yT + 1, LW, fY - yT - 10);
    var ca = DR.cabBoxes(r, { fronts:false, legs:false, plinth:false }).filter(function (b) { return b.p && !b.p.drawerOf; }), cb = bounds(ca), dg = Math.round(Math.hypot(cb[0][1] - cb[0][0], cb[2][1] - cb[2][0])), full = ca.filter(function (b) { return b.p.role === 'KAIRE' || b.p.role === 'DESINE'; }).length === 2;
    if (full) svg += RC(MG, fY - 11.2, 6.4, 6.4, { st:C.ink, w:0.3 }) + LN([MG, fY - 11.2], [MG + 6.4, fY - 4.8], 0.25) + LN([MG + 6.4, fY - 11.2], [MG, fY - 4.8], 0.25) + T(MG + 8.5, fY - 6.8, L.diag, 3.1) + T(MG + 9.5 + tw(L.diag, 3.1), fY - 6.8, dg + ' = ' + dg, 3.6, { b:true }); }
  top = top.concat('wall'); var n = top.length, wOf = function (k) { return k === 'drawer' ? 1.25 : 1; }, tot = top.reduce(function (a, k) { return a + wOf(k); }, 0), sx = RX;
  top.forEach(function (k, q) { var sw = RW * wOf(k) / tot, f = { shelf:shelfPic, drawer:drawerPic, fronts:frontPic }[k]; svg += k === 'wall' ? wallViews(proj, RM, c, r, i, things, sx, yT - 3, sw, vH + 3) : step(sx, yT, ct.no[k], L[k]) + f(c, r, ct, sx, yT + 2, sw - (q < n - 1 ? 3 : 0), vH); if (q) svg += LN([sx - 2, yT - 4], [sx - 2, yT + vH], 0.15, C.hair); sx += sw; });
  svg += wallText(ln, RX, yT + vH + 1.5, RW);
  svg += LN([RX - 3, yT - 4], [RX - 3, H - 9], 0.15, C.hair) + partList(ct, RX, lY, RW, listH) + fitList(ct, MG, fY, LW, fitH) + foot(meta);
  return svg + '</svg>';
}

/* ---------------------------------------------------------------- the first sheet(s): a wall as it stands, and what is fitted on site */
function siteParts(proj, infos, wts, wi, its) {
  var ids = {}, out = [], A = 0, LT = function () { return 'P' + (++A); }; its.forEach(function (q) { ids[q.c.id] = q; });
  (wts || []).filter(function (w) { return ids[w.ids && w.ids[0]]; }).forEach(function (w) { var on = w.ids.map(function (k) { return ids[k]; }).filter(Boolean); out.push({ k:LT(), wt:on, name:w.cab + '-' + String(w.name || '').replace(/_/g, '-'), n:1, L:w.L, W:w.W, T:w.T }); });
  var by = {}; its.forEach(function (q) { (q.c.extras || []).forEach(function (e) { if (!e || !(+e.L > 0) || !(+e.W > 0) || (e.qty != null && e.qty !== '' && !(+e.qty > 0))) return; var k = [e.kind || '', e.name, e.L, e.W, e.T].join('|'), g = by[k]; if (!g) { g = by[k] = { k:LT(), name:e.name || '—', n:0, L:+e.L, W:+e.W, T:+e.T || +q.c.thick || 18, cabs:[], pl:e.kind === 'plinth' ? [] : null }; out.push(g); } g.n += Math.max(1, Math.round(+e.qty || 1)); g.cabs.push(codeOf(proj, root.DBRoom, q.i)); if (g.pl) g.pl.push(q); }); });
  its.filter(function (q) { return q.c.kind === 'panel'; }).forEach(function (q) { var p = q.r && (q.r.panels || [])[0]; if (p) out.push({ k:codeOf(proj, root.DBRoom, q.i), name:p.short || q.c.name, note:q.c.name, n:1, L:p.L, W:p.W, T:p.T, panel:true }); });
  return out;
}
function sheetWall(proj, infos, RM, wi, wts, meta, mode) {   // mode: 'both' side by side, or one of them ('fronts' / 'inner') on a long wall
  var Lo = proj.layout, g = RM.geo(Lo)[wi], its = wallItems(proj, infos, RM, wi), site = siteParts(proj, infos, wts, wi, its), all = site, svg = open(), tit = L.over + (RM.geo(Lo).length > 1 ? ' — ' + L.wall + ' ' + 'ABCDEFGH'.charAt(wi) : '');
  svg += T(MG, MG + 7, meta.project, 7.5, { b:true }) + T(MG, MG + 14, tit, 4.4) + LN([MG, 26], [W - MG, 26], 0.3);
  if (mode === 'inner') site = [];
  var wt = {}; its.forEach(function (q) { var w = Lo.worktop && q.r && q.r.worktop; if (w) wt[q.i] = w; });
  var top = Math.max.apply(null, its.map(function (q) { return q.z + q.h + (wt[q.i] ? wt[q.i].T : 0); })), rows = Math.ceil(site.length / 2), tH = site.length ? 7 + rows * 5.4 : 0, x0 = MG + 6, side = mode !== 'fronts' && its.some(function (q) { return q.c.kind !== 'panel'; }), aw = mode === 'both' ? (W - 2 * MG - 82) / 2 : W - 2 * MG - (side ? 84 : 40), y0 = 46, ah = H - 12 - tH - 16 - y0 - 6, s = Math.min(aw / g.len, ah / top, side ? 0.052 : 1), secD = Math.max.apply(null, its.map(function (q) { return Math.max(q.c.kind === 'panel' ? 0 : q.d + 20, wt[q.i] ? q.d - wt[q.i].y0 : 0); })), secX = W - MG - 4 - secD * s, ox = mode === 'both' ? x0 + 4 : x0 + (aw - g.len * s) / 2, oy = y0 + top * s, P = function (a, z) { return [ox + a * s, oy - z * s]; }, m = function (q) { return P(q[0], q[1]); };
  var elev = function (inner) {
    svg += T(ox, 34, inner ? L.noF : L.withF, 3.8, { b:true });
  var bx = []; its.forEach(function (q) { var b = q.r && (q.r.panels || []).length ? DR.cabBoxes(q.r, { plinth:false, fronts:!inner }) : []; if (inner && b.length && q.c.kind !== 'panel') { b = b.concat(DR.fittingBoxes(q.r, q.c, b.slice()).filter(function (v) { return v.fit === 'drawer' || v.fit === 'runner'; })); ((q.r.visual || {}).doors || []).forEach(function (d) { if (d.cargo) b = b.concat(cargoBoxes(d, q.r)); }); } if (!b.length) b = [{ e:[[0, q.w], [0, q.d], [0, q.h]], front:!inner }]; b.forEach(function (v) { v.e0 = v.e0 || v.e.map(function (h) { return h.slice(); }); v.e = [[v.e[0][0] + q.x, v.e[0][1] + q.x], [v.e[1][0] - q.d, v.e[1][1] - q.d], [v.e[2][0] + q.z, v.e[2][1] + q.z]]; v.panel = q.c.kind === 'panel'; v.cab = q.i; bx.push(v); }); });
  svg += RC(P(0, top)[0], P(0, top)[1], g.len * s, top * s, { fill:'#f6f7f6' }) + LN(P(0, 0), P(g.len, 0), 0.5);
  (RM.opsOf ? RM.opsOf(Lo) : []).forEach(function (op) { if (op.wall !== wi) return; var z = RM.isDoor(op) ? 0 : op.z, a = P(op.x, Math.min(top, z + op.h)), b = P(op.x + op.w, z); svg += RC(a[0], a[1], b[0] - a[0], b[1] - a[1], { fill:'#fff', st:C.soft, w:0.25, dash:'1.4 1' }); });
  svg += draw(DR.solve(bx, DR.viewOrtho('front')), m, { flat:true, lw:0.25 });
  var tag = function (p, k) { var w = tw(k, 2.9) + 1.8; return RC(p[0] - w / 2, p[1] - 1.9, w, 3.8, { fill:'#fff', st:C.ink, w:0.25, r:0.5 }) + T(p[0], p[1] + 1.05, k, 2.9, { a:'middle' }); }, tags = '';
  var joinX = function (l) { var o = []; l.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (q) { var e = o[o.length - 1]; if (e && q[0] <= e[1] + 1 && Math.abs(q[2] - e[2]) < 1 && Math.abs(q[3] - e[3]) < 1) e[1] = Math.max(e[1], q[1]); else o.push(q.slice()); }); return o; };
  all.forEach(function (e) { var l = [];
    if (e.wt) l = joinX(e.wt.filter(function (q) { return wt[q.i]; }).map(function (q) { var w = wt[q.i]; return [q.x + w.x0, q.x + w.x1, q.z + w.z0, q.z + w.z1]; }));
    if (e.pl && !inner) l = e.pl.filter(function (q) { return q.r && q.r.visual && q.r.visual.plinth; }).map(function (q) { var p = q.r.visual.plinth; return [q.x + p.x0, q.x + p.x1, q.z + p.z0, q.z + p.z1]; });
    l.forEach(function (q) { var a = P(q[0], q[3]), b = P(q[1], q[2]); svg += RC(a[0], a[1], b[0] - a[0], b[1] - a[1], { fill:e.wt ? C.top : C.front, st:C.ink, w:0.3 }); tags += tag(e.wt ? [b[0] - 9, (a[1] + b[1]) / 2 - 4.5] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e.k); }); });
  its.forEach(function (q) { var p = P(q.x + q.w / 2, q.z + q.h / 2); if (q.c.kind === 'panel') { p = P(q.x + q.w / 2, q.z + q.h * (its.filter(function (z) { return z.c.kind === 'panel' && z.i < q.i && Math.abs(z.x - q.x) * s < 7; }).length ? 0.3 : 0.65)); tags += tag(p, codeOf(proj, RM, q.i)); return; }
    var k = codeOf(proj, RM, q.i), at = pillAt(q, bx.concat(q.pts.map(function (pt) { return { cab:q.i, e:[[pt.x - 1.5 / s, pt.x + 1.5 / s], [0, 1], [pt.z - 3.4 / s, pt.z + 1.2 / s]] }; })), s, pillW(k, 4.2), 4.2), pc = P(at[0], at[1]), a = P(q.x, q.z + q.h);
    svg += RC(a[0], a[1], q.w * s, q.h * s, { st:C.cab, w:0.7 }); tags += pill(pc, k, 4.2, [pc[0] - pillW(k, 4.2) / 2 + 0.4, pc[1] + 4.6]); });
  /* sockets and pipes of this wall, seen through what stands before them */
  (RM.ptsOf ? RM.ptsOf(Lo) : []).forEach(function (pt) { if (pt.wall !== wi) return; var p = P(pt.x, pt.z), bad = badPt[pt.id], k = L.pt[pt.type][0]; if (pt.type === 'socket' || pt.type === 'socket2') { var pw = Math.max(1.6, RM.PT_DEF[pt.type].w * s); svg += RC(p[0] - pw / 2, p[1] - 0.9, pw, 1.8, { fill:'#fff', st:bad ? C.gap : C.ink, w:0.3 }); } else svg += '<circle cx="' + f2(p[0]) + '" cy="' + f2(p[1]) + '" r="1" fill="' + (bad ? C.gap : PTC[pt.type]) + '" stroke="#fff" stroke-width="0.2"/>'; tags += T(p[0], p[1] + 3.1, k, 2.1, { a:'middle', b:true, fill:bad ? C.gap : C.ink, halo:true }); });
  svg += tags;
  };
  /* the wall from its side: how deep each row stands, the worktop over it */
  var section = function () { var X = function (d) { return secX + d * s; }, Y = function (z) { return oy - z * s; }, seen = {}, dims = { up:0, low:0, wt:0 }, l = its.filter(function (q) { return q.c.kind !== 'panel'; }).sort(function (a, b) { return b.d - a.d; });
    svg += T(secX - 3, 34, L.fromS, 3.8, { b:true }) + hatch(secX - 2.6, Y(top) - 3, 2.6, top * s + 3);
    l.forEach(function (q) { var f = q.r && q.r.panels ? DR.cabBoxes(q.r, { plinth:false }).filter(function (b) { return b.front; }) : [], ft = f.length ? -bounds(f)[1][0] : 0, k = [q.d, q.z, q.h, ft].join('|'), hung = q.z > 700; dims[hung ? 'up' : 'low'] = Math.max(dims[hung ? 'up' : 'low'], q.d + Math.max(0, ft)); if (seen[k]) return; seen[k] = 1;
      svg += RC(X(0), Y(q.z + q.h), q.d * s, q.h * s, { fill:'#fff', st:C.ink, w:0.25 }); if (ft > 0) { var fb = bounds(f); svg += RC(X(q.d), Y(q.z + fb[2][1]), ft * s, (fb[2][1] - fb[2][0]) * s, { fill:C.front, st:C.ink, w:0.25 }); }
      var pl = q.r && q.r.visual && q.r.visual.plinth; if (pl) svg += RC(X(q.d - pl.y0 - pl.t), Y(q.z + pl.z1), pl.t * s, (pl.z1 - pl.z0) * s, { fill:C.front, st:C.ink, w:0.2 }); });
    l.forEach(function (q) { var w = wt[q.i]; if (!w || dims.wt) return; dims.wt = q.d - w.y0; svg += RC(X(0), Y(q.z + w.z1), dims.wt * s, w.T * s, { fill:C.top, st:C.ink, w:0.3 }); });
    (RM.ptsOf ? RM.ptsOf(Lo) : []).forEach(function (pt) { if (pt.wall !== wi) return; RM.ptParts(pt).forEach(function (v) { var e = v.e; svg += RC(X(-e[3]), Y(e[5]), Math.max(0.5, (e[3] - e[2]) * s), Math.max(0.5, (e[5] - e[4]) * s), { fill:badPt[pt.id] ? C.gap : PTC[pt.type] || '#fff', st:badPt[pt.id] ? C.gap : C.ink, w:0.15 }); }); });
    svg += LN([X(0), Y(top) - 3], [X(0), oy], 0.45) + LN([secX - 2.6, oy], [X(secD) + 2, oy], 0.5);
    if (dims.up) svg += DM([X(0), Y(top)], [X(dims.up), Y(top)], [0, -1], 4, nm(dims.up), { z:3.1 });
    if (dims.low) svg += DM([X(0), oy], [X(dims.low), oy], [0, 1], 6, nm(dims.low), { z:3.1 }); if (dims.wt) svg += DM([X(0), oy], [X(dims.wt), oy], [0, 1], 12, nm(dims.wt), { z:3.1 }); };
  var badPt = {}; its.forEach(function (q) { if (q.r && q.c.kind !== 'panel') wallThings(proj, RM, q.c, q.r, q.i).forEach(function (o) { if (o.id && o.hit.length) badPt[o.id] = 1; }); }); if (RM.problems) Object.keys(RM.problems(proj).badPt || {}).forEach(function (k) { badPt[k] = 1; });
  its.forEach(function (q) { q.pts = (RM.ptsOf ? RM.ptsOf(Lo) : []).filter(function (pt) { return pt.wall === wi && pt.x > q.x && pt.x < q.x + q.w && pt.z > q.z && pt.z < q.z + q.h; }); });
  elev(mode === 'inner'); if (mode === 'both') { var oxA = ox; ox = secX - 14 - g.len * s; elev(true); ox = oxA; } if (side) section();
  /* widths of the standing cabinets below, of the hung ones above; heights on the right */
  var uniq = function (l) { return l.sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return !i || v - a[i - 1] > 0.6; }); }, chain = function (up) { return uniq([0, g.len].concat.apply([0, g.len], its.filter(function (q) { return q.c.kind !== 'panel' && (q.z > 700) === up; }).map(function (q) { return [q.x, q.x + q.w]; }))); };
  var low = chain(false), hi = chain(true), i; if (low.length > 2) for (i = 1; i < low.length; i++) svg += DM(P(low[i - 1], 0), P(low[i], 0), [0, 1], 6, nm(low[i] - low[i - 1]), { z:3.1, lift:-4.6 }); if (hi.length > 2) for (i = 1; i < hi.length; i++) svg += DM(P(hi[i - 1], top), P(hi[i], top), [0, -1], 4, nm(hi[i] - hi[i - 1]), { z:3.1 });
  svg += DM(P(0, 0), P(g.len, 0), [0, 1], 12, nm(g.len), { z:3.4, b:true });
  /* heights from the floor: what is levelled and marked on the wall */
  var lv = []; its.forEach(function (q) { if (q.c.kind === 'panel') return; if (q.z > 700) lv.push(q.z, q.z + q.h); else lv.push(q.z, wt[q.i] ? q.z + wt[q.i].z1 : q.z + q.h); }); lv = uniq(lv.filter(function (v) { return v > 1; })); var lastY = 1e9;
  lv.forEach(function (z) { var p = P(g.len, z), yy = Math.min(p[1], lastY - 3.8); lastY = yy; svg += LN([p[0] + 1.5, p[1]], [p[0] + 7, p[1]], 0.2) + '<polygon points="' + f2(p[0] + 4) + ',' + f2(p[1]) + ' ' + f2(p[0] + 2.8) + ',' + f2(p[1] - 1.8) + ' ' + f2(p[0] + 5.2) + ',' + f2(p[1] - 1.8) + '" fill="' + C.ink + '"/>' + T(p[0] + 8, yy + 1.1, nm(z), 3.6, { b:true }); });
  /* fitted on site */
  if (site.length) { var tY = H - 10 - tH, cw = (W - 2 * MG - 6) / 2; svg += T(MG, tY + 3.6, L.site, 4.4, { b:true });
    site.forEach(function (e, k) { var tx = MG + Math.floor(k / rows) * (cw + 6), yy = tY + 7 + (k % rows) * 5.4, z = 3.5; svg += T(tx + 4, yy + 3.8, e.k, z, { a:'middle', b:true }) + T(tx + 10, yy + 3.8, fitText(e.name + (e.note ? ' (' + e.note + ')' : ''), 58, z, true), z, { b:true }) + (e.cabs ? T(tx + 10 + tw(e.name, z, true) + 3, yy + 3.8, L.cabName.toLowerCase() + ' ' + e.cabs.join(', '), 2.9, { fill:C.soft }) : '') + T(tx + cw - 42, yy + 3.8, e.n + ' ' + L.pcs, z, { a:'end' }) + T(tx + cw - 1, yy + 3.8, nm(e.L) + ' × ' + nm(e.W) + ' × ' + nm(e.T), z, { a:'end' }) + LN([tx, yy + 5.4], [tx + cw, yy + 5.4], 0.1, C.hair); }); }
  return svg + foot(meta) + '</svg>';
}

/* the set: [{ id, cab, title, svg }] like DBDraw.sheets — DBDraw.pdf prints it */
function sheets(proj, infos, o) {
  o = o || {}; lang = o.lang === 'en' ? 'en' : 'lt'; L = TX[lang]; var RM = o.RM || root.DBRoom, list = [], meta = { project:o.project || proj.name || '', date:o.date || '' };
  if (o.only == null && RM && proj.layout) RM.geo(proj.layout).forEach(function (g, wi) { if (RM.placed(proj).some(function (q) { return q.it.wall === wi; })) list.push({ id:'wall' + wi, title:L.over + ' ' + 'ABCDEFGH'.charAt(wi), make:function (m) { return sheetWall(proj, infos, RM, wi, o.worktops, m, g.len <= 3600 ? 'both' : 'fronts'); } }); if (g.len > 3600 && RM.placed(proj).some(function (q) { return q.it.wall === wi; })) list.push({ id:'wall' + wi + 'i', title:L.over + ' ' + 'ABCDEFGH'.charAt(wi) + ' — ' + L.noF.toLowerCase(), make:function (m) { return sheetWall(proj, infos, RM, wi, o.worktops, m, 'inner'); } }); });
  proj.cabinets.forEach(function (c, i) { if (o.only != null && +o.only !== i) return; var r = infos[i] && infos[i].r; if (!r || !(r.panels || []).length || c.kind === 'panel') return; list.push({ id:'c' + i, cab:i, title:L.cabName + ' ' + codeOf(proj, RM, i) + (c.name ? ' „' + c.name + '“' : ''), make:function (m) { return sheetCab(proj, infos, RM, i, m); } }); });
  return list.map(function (sh, k) { var svg, er; try { svg = sh.make(Object.assign({}, meta, { no:k + 1, of:list.length })); } catch (e) { er = String(e && e.stack || e); svg = open() + T(20, 30, 'Error: ' + (e && e.message), 5) + '</svg>'; } return { id:sh.id, cab:sh.cab, cont:false, title:sh.title, svg:svg, error:er }; });
}
var api = { sheets:sheets };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DBAsm = api;
})(typeof window !== 'undefined' ? window : this);
