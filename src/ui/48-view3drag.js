/* 48-view3drag.js — extra boards with joints (c.extras kind 'board') are moved and resized in the 3D view.
   · Press on the board and drag: after a few pixels the move locks to the model axis (sideways, in depth or up / down) that runs
     most like the pointer, and the board slides along it — no wandering across the view.
   · Press near one of its edges (the outer 20 %, at most 45 mm) and drag: that edge moves along its axis — the board grows or shrinks.
   · Either way the moving faces snap to the nearest face of another part (a cabinet part or another extra board) that lies
     beside it, within about 14 pixels; the part it snaps to is lit orange. Sliding, it stops against the first part in its way instead of going through. Shift held: no snapping, no stopping.
   On release the board's X / Y / Z and length / width are written and the cabinet is built again (the joints follow). A plain click
   still selects the part. */
var NV3D_PX = 14, NV3D_EDGE = 45;
function nv3dExt(p) {   // a placed part's box in the engine's frame (the 3D root's local frame)
  var pl = p.place, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  [0, p.L].forEach(function (a) { [0, p.W].forEach(function (b) { [0, -p.T].forEach(function (e) { for (var i = 0; i < 3; i++) { var q = pl.o[i] + pl.u[i] * a + pl.v[i] * b + pl.n[i] * e; mn[i] = Math.min(mn[i], q); mx[i] = Math.max(mx[i], q); } }); }); });
  return [[mn[0], mx[0]], [mn[1], mx[1]], [mn[2], mx[2]]];
}
function nv3dInv() { return new NV3.T.Matrix4().copy(NV3.root.matrixWorld).invert(); }
function nv3dRay(e) {   // the pointer's ray in the root's frame
  var T = NV3.T, cv = NV3.R.domElement, rc = cv.getBoundingClientRect(), inv = nv3dInv();
  NV3.ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height * 2 - 1)), NV3.cam);
  return { o: NV3.ray.ray.origin.clone().applyMatrix4(inv), d: NV3.ray.ray.direction.clone().transformDirection(inv) };
}
function nv3dScr(pt) {   // a root-frame point on the screen, in pixels
  var T = NV3.T, v = new T.Vector3(pt[0], pt[1], pt[2]).applyMatrix4(NV3.root.matrixWorld).project(NV3.cam), rc = NV3.R.domElement.getBoundingClientRect();
  return [(v.x + 1) / 2 * rc.width, (1 - v.y) / 2 * rc.height];
}
function nv3dAlong(e, P0, ax) {   // where the pointer's ray passes closest to the line P0 + t·axis: t
  var r = nv3dRay(e), u = r.d, v = [0, 0, 0]; v[ax] = 1;
  var w0 = [r.o.x - P0[0], r.o.y - P0[1], r.o.z - P0[2]], a = u.dot(u), b = u.x * v[0] + u.y * v[1] + u.z * v[2], c = 1, d1 = u.x * w0[0] + u.y * w0[1] + u.z * w0[2], e1 = w0[ax];
  var den = a * c - b * b; if (Math.abs(den) < 1e-9) return null;
  return (a * e1 - b * d1) / den;
}
function nv3dBoxMesh(ext, color, opacity) {   // a lit box over a root-frame extent (the moved board, the part it snaps to)
  var T = NV3.T, sz = ext.map(function (q) { return Math.max(0.5, q[1] - q[0]); }), g = new T.BoxGeometry(sz[0], sz[1], sz[2]);
  var m = new T.Mesh(g, new T.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, depthTest: false }));
  m.add(new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: color, depthTest: false })));
  m.position.set((ext[0][0] + ext[0][1]) / 2, (ext[1][0] + ext[1][1]) / 2, (ext[2][0] + ext[2][1]) / 2); m.renderOrder = 8; m.children[0].renderOrder = 9;
  return m;
}
function nv3dClear(D) { ['ghost', 'lit'].forEach(function (k) { (D[k] || []).forEach(function (m) { if (m.parent) m.parent.remove(m); m.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }); D[k] = []; }); }
function nv3dGrab(e) {   // what the pointer is on: a board with joints, and whether near one of its edges
  var h = nv3Hit(e), part = h && h.object.userData.part; if (!part || part.kind !== 'panel' || !/PAPILD_/.test(part.name || '')) return null;
  var c = cur(), inf = S._info && S._info[S.sel], r = inf && inf.r; if (!c || !r) return null;
  var p = r.panels.filter(function (q) { return q.name === part.name; })[0]; if (!p || p.xi == null || !c.extras[p.xi]) return null;
  var hit = h.point.clone().applyMatrix4(nv3dInv()), ext = nv3dExt(p), hp = [hit.x, hit.y, hit.z];
  var th = 0; [1, 2].forEach(function (i) { if (ext[i][1] - ext[i][0] < ext[th][1] - ext[th][0]) th = i; });   // its thickness axis
  var edge = null;
  [0, 1, 2].forEach(function (a) { if (a === th) return; var sz = ext[a][1] - ext[a][0], z = Math.min(NV3D_EDGE, sz * 0.2);
    [0, 1].forEach(function (s) { var dd = Math.abs(hp[a] - ext[a][s]); if (dd <= z && (!edge || dd < edge.dd)) edge = { a: a, s: s, dd: dd }; }); });
  return { p: p, xi: p.xi, ext: ext, hp: hp, th: th, edge: edge, h: h };
}
function nv3dStart(e) {
  if (e.button !== 0 || NV3.joints || NV3.edges) return;
  var G = nv3dGrab(e); if (!G) return;
  var inf = S._info[S.sel], r = inf.r;
  var top = G.h.object; while (top.parent && top.parent !== NV3.root) top = top.parent;
  var others = r.panels.filter(function (q) { return q.place && q !== G.p && q.frontOf == null && !q.drawerOf && !/^(FASADAS|DURYS)$/.test(q.role); }).map(function (q) { return { name: q.name, ext: nv3dExt(q) }; });
  NV3.xdrag = { xi: G.xi, p: G.p, top: top, ext0: G.ext, hp: G.hp, th: G.th, edge: G.edge, others: others, sx: e.clientX, sy: e.clientY, ax: G.edge ? G.edge.a : null, moved: false, ext: G.ext, ghost: [], lit: [] };
  NV3.ctl.enabled = false; try { NV3.R.domElement.setPointerCapture(e.pointerId); } catch (x) {}
  NV3.fly = null; NV3.down = [e.clientX, e.clientY];   // the view's own handler is skipped: a plain click must still select (mark) the board
  e.stopImmediatePropagation();
}
function nv3dPickAxis(D, e) {   // the model axis whose picture on the screen runs most like the pointer's way
  var m = [e.clientX - D.sx, e.clientY - D.sy], c0 = D.hp, s0 = nv3dScr(c0), best = null;
  [0, 1, 2].forEach(function (a) { if (a === D.th && !D.free3) return;
    var c1 = c0.slice(); c1[a] += 100; var s1 = nv3dScr(c1), sv = [s1[0] - s0[0], s1[1] - s0[1]], L = Math.hypot(sv[0], sv[1]); if (L < 8) return;   // looking along it
    var k = Math.abs(sv[0] * m[0] + sv[1] * m[1]) / L / Math.max(1, Math.hypot(m[0], m[1])); if (!best || k > best.k) best = { a: a, k: k }; });
  return best ? best.a : null;
}
function nv3dSnap(D, a, faces, free) {   // the faces (values on axis a) that move: the nearest face of a part beside the board within the tolerance
  if (free) return null;
  var c0 = D.hp.slice(), s0 = nv3dScr(c0); c0[a] += 100; var s1 = nv3dScr(c0), pxPer = Math.max(0.2, Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) / 100), tol = Math.max(3, Math.min(150, NV3D_PX / pxPer));
  var ext = D.ext, best = null;
  D.others.forEach(function (q) {
    /* only parts beside the board: they overlap it (40 mm leeway) across the other two axes */
    var near = [0, 1, 2].every(function (i) { return i === a || (Math.min(ext[i][1], q.ext[i][1]) - Math.max(ext[i][0], q.ext[i][0]) > -40); }); if (!near) return;
    [q.ext[a][0], q.ext[a][1]].forEach(function (f) { faces.forEach(function (b) { var s = f - b; if (Math.abs(s) <= tol && (!best || Math.abs(s) < Math.abs(best.s))) best = { s: s, q: q }; }); });
  });
  return best;
}
function nv3dStop(D, a, ext, lo, hi) {   // sliding along axis a the board stops against the first part in its way (one it did not already cut into)
  var e0 = D.ext0, hit = null, ov = function (q, x, i) { return Math.min(x[i][1], q.ext[i][1]) - Math.max(x[i][0], q.ext[i][0]) > 0.5; };
  D.others.forEach(function (q) {
    if ([0, 1, 2].every(function (i) { return ov(q, e0, i); })) return;                 // already through it at the start
    if (![0, 1, 2].every(function (i) { return i === a || ov(q, ext, i); })) return;     // not in its way
    if (lo && ext[a][0] < q.ext[a][1] - 0.01 && e0[a][0] >= q.ext[a][1] - 0.5 && (!hit || q.ext[a][1] > hit.f)) hit = { q: q, f: q.ext[a][1], s: 0 };
    if (hi && ext[a][1] > q.ext[a][0] + 0.01 && e0[a][1] <= q.ext[a][0] + 0.5 && (!hit || q.ext[a][0] < hit.f)) hit = { q: q, f: q.ext[a][0], s: 1 };
  });
  return hit;
}
/* where the board may stand on axis a: where it is asked to, when that cuts into no part (parts it was already through at the start
   do not count); else touching one of the parts in its way — the touching place nearest to where it was asked */
function nv3dFree(D, a, ext) {
  var e0 = D.ext0, ov = function (q, x, i) { return Math.min(x[i][1], q.ext[i][1]) - Math.max(x[i][0], q.ext[i][0]) > 0.5; };
  var parts = D.others.filter(function (q) { return ![0, 1, 2].every(function (i) { return ov(q, e0, i); }) && [0, 1, 2].every(function (i) { return i === a || ov(q, ext, i); }); });
  var clear = function (sh) { var x = ext.map(function (r) { return r.slice(); }); x[a][0] += sh; x[a][1] += sh; return !parts.some(function (q) { return ov(q, x, a); }); };
  if (clear(0)) return null;
  var best = null;
  parts.forEach(function (q) { [q.ext[a][0] - ext[a][1], q.ext[a][1] - ext[a][0]].forEach(function (sh) { if (clear(sh) && (!best || Math.abs(sh) < Math.abs(best.sh))) best = { sh: sh, q: q }; }); });
  return best || { sh: 0 };
}
function nv3dTip(e, txt) {
  var tip = document.getElementById('nv3d-tip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'nv3d-tip'; document.body.appendChild(tip); }
  if (!txt) { tip.hidden = true; return; }
  tip.hidden = false; tip.textContent = txt; tip.style.left = (e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
}
var NV3D_AX = ['X', 'Y', 'Z'];
function nv3dMove(e) {
  var D = NV3.xdrag; if (!D) return;
  if (!D.moved && Math.hypot(e.clientX - D.sx, e.clientY - D.sy) < 6) return;
  if (D.ax == null) { D.ax = nv3dPickAxis(D, e); if (D.ax == null) return; }
  var a = D.ax, t = nv3dAlong(e, D.hp, a); if (t == null) return;
  if (D.tStart == null) { D.tStart = nv3dAlong({ clientX: D.sx, clientY: D.sy }, D.hp, a); if (D.tStart == null) D.tStart = t; }
  var dv = t - D.tStart;
  D.moved = true;
  var ext = D.ext0.map(function (q) { return q.slice(); }), sn;
  if (D.edge) {   // one edge moves: the board grows or shrinks (at least 20 mm)
    var s = D.edge.s; ext[a][s] += dv; D.ext = ext;
    sn = nv3dSnap(D, a, [ext[a][s]], e.shiftKey); if (sn) ext[a][s] += sn.s;
    var st2 = e.shiftKey ? null : nv3dStop(D, a, ext, s === 0, s === 1); if (st2) { ext[a][s] = st2.f; sn = { s: 0, q: st2.q }; }
    if (ext[a][1] - ext[a][0] < 20) { if (s) ext[a][1] = ext[a][0] + 20; else ext[a][0] = ext[a][1] - 20; }
  } else {
    ext[a][0] += dv; ext[a][1] += dv; D.ext = ext;
    sn = nv3dSnap(D, a, [ext[a][0], ext[a][1]], e.shiftKey); if (sn) { ext[a][0] += sn.s; ext[a][1] += sn.s; }
    var st = e.shiftKey ? null : nv3dFree(D, a, ext);   // it never sits inside a part: the free place nearest the pointer — against the part, or past it once the pointer is past it
    if (st) { ext[a][0] += st.sh; ext[a][1] += st.sh; if (st.q) sn = { s: 0, q: st.q }; }
  }
  [0, 1].forEach(function (k) { ext[a][k] = Math.round(ext[a][k] * 2) / 2; });
  D.ext = ext;
  /* the picture: the board as a ghost where it goes, the part it snaps to lit */
  nv3dClear(D); D.top.visible = false;
  var gm = nv3dBoxMesh(ext, 0x1c4fd8, 0.28); NV3.root.add(gm); D.ghost.push(gm);
  if (sn) { var lm = nv3dBoxMesh(sn.q.ext.map(function (q) { return [q[0] - 1, q[1] + 1]; }), 0xe8890c, 0.22); NV3.root.add(lm); D.lit.push(lm); }
  var x = cur().extras[D.xi], f = function (v) { return fmt(Math.round(v * 10) / 10); }, d0 = ext[a][0] - D.ext0[a][0], sz = ext[a][1] - ext[a][0];
  var lbl = D.edge ? (L('Dydis ', 'Size ') + NV3D_AX[a] + ' ' + f(sz) + ' mm') : (NV3D_AX[a] + ' ' + f((num(x[NV3D_AX[a].toLowerCase()]) || 0) + d0));
  nv3dTip(e, lbl + (sn ? '  ⟶ ' + L('prie ', 'to ') + String(sn.q.name).split('_').slice(-1)[0] : '') + (e.shiftKey ? '' : '   ·  Shift — ' + L('laisvai', 'free')));
  e.stopImmediatePropagation();
}
function nv3dEnd(e) {
  var D = NV3.xdrag; if (!D) return; NV3.xdrag = null; NV3.ctl.enabled = true; nv3dTip(e, null); nv3dClear(D); D.top.visible = true;
  if (!D.moved) return;   // a click: the part is selected as before
  NV3.down = null; e.stopImmediatePropagation();
  try { localStorage.setItem('dbKurejas.xdragUsed', '1'); } catch (x0) {}   // it has been tried: the board's card says how in one line from now on (46-pick.js)
  var c = cur(), x = c && c.extras[D.xi]; if (!x) return;
  var e0 = D.ext0, e1 = D.ext, r1 = function (v) { return Math.round(v * 10) / 10; };
  var bs = D.p && D.p.xbase ? D.p.xbase : [num(x.x) || 0, num(x.y) || 0, num(x.z) || 0], dl = [0, 1, 2].map(function (i) { return e1[i][0] - e0[i][0]; });   // from where the first of its copies stands
  var anc = x.at === 'L' || x.at === 'R' || x.at === 'in' ? 0 : x.at === 'T' ? 2 : -1;
  if (anc >= 0 && Math.abs(dl[anc]) > 0.05) x.at = '';   // moved off its side / top: free from now on
  if (!x.at || anc !== 0) x.x = r1(bs[0] + dl[0]); x.y = r1(bs[1] + dl[1]); if (!x.at || anc !== 2) x.z = r1(bs[2] + dl[2]);
  if (D.edge) {   // length / width by how the board lies: flat L→X W→Y, as a side L→Z W→Y, as a back L→X W→Z
    var or = x.or === 'V' || x.or === 'F' ? x.or : 'H', mapLW = or === 'V' ? { L: 2, W: 1 } : or === 'F' ? { L: 0, W: 2 } : { L: 0, W: 1 }, a = D.edge.a, sz = r1(e1[a][1] - e1[a][0]);
    if (mapLW.L === a) x.L = sz; else if (mapLW.W === a) x.W = sz;
  }
  save(); render();
}
function nv3dHover(e) {   // a move / resize hand over a board that can be dragged
  if (NV3.xdrag || e.buttons || NV3.joints) return;
  var G = nv3dGrab(e); if (!G) return;
  e.stopImmediatePropagation();   // our cursor, not the part hover's
  if (!G.edge) { NV3.R.domElement.style.cursor = 'move'; return; }
  var s0 = nv3dScr(G.hp), c1 = G.hp.slice(); c1[G.edge.a] += 100; var s1 = nv3dScr(c1);
  NV3.R.domElement.style.cursor = Math.abs(s1[0] - s0[0]) >= Math.abs(s1[1] - s0[1]) ? 'ew-resize' : 'ns-resize';
}
NVAFTER.push(function () {
  if (!NV3 || !NV3.R || NV3.R.domElement._xdrag) return;
  var cv = NV3.R.domElement; cv._xdrag = true;
  cv.addEventListener('pointerdown', nv3dStart, true);
  cv.addEventListener('pointermove', function (e) { if (NV3.xdrag) nv3dMove(e); else nv3dHover(e); }, true);
  cv.addEventListener('pointerup', nv3dEnd, true);
});
