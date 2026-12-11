/* 48-view3drag.js — extra boards with joints (c.extras kind 'board') are dragged in the 3D view and snap to the other boards' faces.
   Press on such a board and drag: it moves in the plane across the view's main direction (front view: sideways and up / down;
   from above: sideways and in depth; from the side: in depth and up / down), and each of its faces snaps to a face of another part
   within NV3D_SNAP mm, so it lands against a side, on a shelf's level, flush with the front. Shift held: no snapping. On release the
   board's X / Y / Z are written and the cabinet is built again (the joints follow). A plain click still selects the part. */
var NV3D_SNAP = 25;
function nv3dExt(p) {   // a placed part's box in the engine's frame (the 3D root's local frame)
  var pl = p.place, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  [0, p.L].forEach(function (a) { [0, p.W].forEach(function (b) { [0, -p.T].forEach(function (e) { for (var i = 0; i < 3; i++) { var q = pl.o[i] + pl.u[i] * a + pl.v[i] * b + pl.n[i] * e; mn[i] = Math.min(mn[i], q); mx[i] = Math.max(mx[i], q); } }); }); });
  return [[mn[0], mx[0]], [mn[1], mx[1]], [mn[2], mx[2]]];
}
function nv3dRayLocal(e) {   // the pointer's ray in the root's frame
  var T = NV3.T, cv = NV3.R.domElement, rc = cv.getBoundingClientRect();
  NV3.ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height * 2 - 1)), NV3.cam);
  var inv = new T.Matrix4().copy(NV3.root.matrixWorld).invert(), o = NV3.ray.ray.origin.clone().applyMatrix4(inv), d = NV3.ray.ray.direction.clone().transformDirection(inv);
  return { o: o, d: d };
}
function nv3dOnPlane(e, ax, c) { var r = nv3dRayLocal(e), dd = r.d.getComponent(ax); if (Math.abs(dd) < 1e-6) return null; var k = (c - r.o.getComponent(ax)) / dd; return k > 0 ? r.o.clone().add(r.d.clone().multiplyScalar(k)) : null; }
function nv3dStart(e) {
  if (e.button !== 0 || NV3.joints || NV3.edges) return;
  var h = nv3Hit(e), part = h && h.object.userData.part; if (!part || part.kind !== 'panel' || !/PAPILD_/.test(part.name || '')) return;
  var c = cur(), inf = S._info && S._info[S.sel], r = inf && inf.r; if (!c || !r) return;
  var p = r.panels.filter(function (q) { return q.name === part.name; })[0]; if (!p || p.xi == null || !c.extras[p.xi]) return;
  var T = NV3.T, inv = new T.Matrix4().copy(NV3.root.matrixWorld).invert(), hit = h.point.clone().applyMatrix4(inv);
  /* the drag plane: across the view's main direction */
  var cd = new T.Vector3(); NV3.cam.getWorldDirection(cd); cd.transformDirection(inv);
  var ax = 0; [1, 2].forEach(function (i) { if (Math.abs(cd.getComponent(i)) > Math.abs(cd.getComponent(ax))) ax = i; });
  var others = r.panels.filter(function (q) { return q.place && q !== p && q.frontOf == null && !q.drawerOf && !/^(FASADAS|DURYS)$/.test(q.role); }).map(nv3dExt);
  var top = h.object; while (top.parent && top.parent !== NV3.root) top = top.parent; if (top.parent !== NV3.root) return;   // the part's own node under the root (its position is in the root's frame)
  NV3.xdrag = { xi: p.xi, obj: top, pos0: top.position.clone(), ext0: nv3dExt(p), ax: ax, c: hit.getComponent(ax), from: hit, others: others, d: [0, 0, 0], moved: false };
  NV3.ctl.enabled = false; try { NV3.R.domElement.setPointerCapture(e.pointerId); } catch (x) {}
  e.stopImmediatePropagation();
}
function nv3dSnap(D, d, free) {   // move d (3 numbers) so that a face of the board meets a face of another part, per axis
  var hit = [false, false, false];
  if (free) return hit;
  for (var a = 0; a < 3; a++) {
    if (a === D.ax) continue;
    var lo = D.ext0[a][0] + d[a], hi = D.ext0[a][1] + d[a], best = null;
    D.others.forEach(function (q) { [q[a][0], q[a][1]].forEach(function (f) { [lo, hi].forEach(function (b) { var s = f - b; if (Math.abs(s) <= NV3D_SNAP && (best == null || Math.abs(s) < Math.abs(best))) best = s; }); }); });
    if (best != null) { d[a] += best; hit[a] = true; }
  }
  return hit;
}
function nv3dTip(e, txt) {
  var tip = document.getElementById('nv3d-tip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'nv3d-tip'; document.body.appendChild(tip); }
  if (!txt) { tip.hidden = true; return; }
  tip.hidden = false; tip.textContent = txt; tip.style.left = (e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 14) + 'px';
}
function nv3dMove(e) {
  var D = NV3.xdrag; if (!D) return;
  var pt = nv3dOnPlane(e, D.ax, D.c); if (!pt) return;
  var d = [pt.x - D.from.x, pt.y - D.from.y, pt.z - D.from.z]; d[D.ax] = 0;
  if (!D.moved && Math.hypot(d[0], d[1], d[2]) < 3) return;
  D.moved = true;
  var sn = nv3dSnap(D, d, e.shiftKey);
  d = d.map(function (v) { return Math.round(v * 2) / 2; }); D.d = d;
  D.obj.position.set(D.pos0.x + d[0], D.pos0.y + d[1], D.pos0.z + d[2]);
  var x = cur().extras[D.xi], f = function (v) { return fmt(Math.round(v * 10) / 10); };
  nv3dTip(e, 'X ' + f((num(x.x) || 0) + d[0]) + (sn[0] ? ' ⇥' : '') + ' · Y ' + f((num(x.y) || 0) + d[1]) + (sn[1] ? ' ⇥' : '') + ' · Z ' + f((num(x.z) || 0) + d[2]) + (sn[2] ? ' ⇥' : '') + (e.shiftKey ? '' : '   (Shift — be prilipimo)'));
  e.stopImmediatePropagation();
}
function nv3dEnd(e) {
  var D = NV3.xdrag; if (!D) return; NV3.xdrag = null; NV3.ctl.enabled = true; nv3dTip(e, null);
  if (!D.moved) return;   // a click: the part is selected as before
  NV3.down = null;
  var c = cur(), x = c && c.extras[D.xi]; if (!x) return;
  x.x = Math.round(((num(x.x) || 0) + D.d[0]) * 10) / 10; x.y = Math.round(((num(x.y) || 0) + D.d[1]) * 10) / 10; x.z = Math.round(((num(x.z) || 0) + D.d[2]) * 10) / 10;
  e.stopImmediatePropagation();
  save(); render();
}
function nv3dHover(e) {   // a hand over a board that can be dragged
  if (NV3.xdrag || e.buttons || NV3.joints) return;
  var h = nv3Hit(e), part = h && h.object.userData.part;
  if (part && part.kind === 'panel' && /PAPILD_/.test(part.name || '')) NV3.R.domElement.style.cursor = 'move';
}
NVAFTER.push(function () {
  if (!NV3 || !NV3.R || NV3.R.domElement._xdrag) return;
  var cv = NV3.R.domElement; cv._xdrag = true;
  cv.addEventListener('pointerdown', nv3dStart, true);
  cv.addEventListener('pointermove', function (e) { if (NV3.xdrag) nv3dMove(e); else nv3dHover(e); }, true);
  cv.addEventListener('pointerup', nv3dEnd, true);
});
