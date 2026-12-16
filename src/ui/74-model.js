/* =====================================================================
   74-model.js — Laisvas modelis: a 3-D construction drawn board by board in the 3-D view, as in a parametric CAD program
   (docs/MODEL.md; the engine: model_patches.py).

     c.box.model.items   the boards, in the order they were made (the step list). A board: { id:'P3', name, role, ax (its
                         thickness axis: 0 x, 1 y from the front, 2 z up), T, at:'lo'|'hi', a:{x0, x1, y0, y1, z0, z1}, mat,
                         adj, hide, ops:[shape steps], sl:{ k, za, zb } when tilted }. Every face is a formula: 450, W/2,
                         H-t, P2.x1, P3.z1+300. A tilted (lying) board: its top from za to zb along y (k 0) or x (k 1);
                         the boards under it carry a shape step { k:'clip', ref, f:'top'|'bottom' } cut along it.
     c.box.vars          the construction's own variables (W, H, D, t are always there)

   In the 3-D view (48-view3.js calls mdBar, mdPtr, mdDecor):
     Rinktis      click a board → it is selected; drag its round handles (its edges) or its orange arrows (the whole board
                  along its thickness). A dragged face that lands on another board's face is tied to it (P2.x0); one that
                  does not keeps its link and changes the distance (P3.z1 + 350).
     Gulsčia / Stati (šonas) / Stati (skersai)
                  move over the model: the board fills the place up to the nearest boards (or the construction's size) at
                  the pointer — a click puts it there, tied to those boards. Esc → Rinktis.
   Own state: NV.md = { cab, sel, tool:'sel'|'h'|'vx'|'vy', drag, plan }.
   ===================================================================== */
NV.md = { cab: null, sel: null, tool: 'sel', drag: null, plan: null };
var MD_AX = 'xyz', MD_TOOLS = { h: 2, vx: 0, vy: 1 };
var MD_ROLES = [['side', 'Šonas', 'Side'], ['bottom', 'Dugnas', 'Bottom'], ['top', 'Viršus', 'Top'], ['shelf', 'Lentyna', 'Shelf'], ['part', 'Pertvara', 'Partition'], ['back', 'Nugara', 'Back'], ['front', 'Priekis', 'Front panel'], ['other', 'Kita', 'Other']];
var MD_FACE_LT = { x0: ['kairė', 'left'], x1: ['dešinė', 'right'], y0: ['priekis', 'front'], y1: ['galas', 'back'], z0: ['apačia', 'bottom'], z1: ['viršus', 'top'] };

function mdOn(c) { return !!(c && c.kind === 'box' && c.box && c.box.model && Array.isArray(c.box.model.items)); }
function mdInf() { var i = S._info && S._info[S.sel]; return i && i.r && i.r.box && i.r.box.model ? i.r.box.model : null; }
function mdItems(c) { return (c && c.box && c.box.model && c.box.model.items) || []; }
function mdItem(c, id) { return mdItems(c).filter(function (it) { return it.id === id; })[0] || null; }
function mdFronts(c) { return (c && c.box && c.box.model && c.box.model.fronts) || []; }
function mdFront(c, id) { return mdFronts(c).filter(function (f) { return f.id === id; })[0] || null; }
function mdFrontInf(id) { var inf = mdInf(); return inf && inf.fronts ? inf.fronts.filter(function (f) { return f.id === id; })[0] || null : null; }
function mdNewFid(c) { var n = 0; mdFronts(c).forEach(function (f) { var m = /^F(\d+)$/.exec(f.id); if (m) n = Math.max(n, +m[1]); }); return 'F' + (n + 1); }
var MD_FTOOLS = { dr: 'doors', dw: 'drawers' };
function mdNewId(c) { var n = 0; mdItems(c).forEach(function (it) { var m = /^P(\d+)$/.exec(it.id); if (m) n = Math.max(n, +m[1]); }); return 'P' + (n + 1); }
function mdS3(c) { return [num(c.W) || 0, num(c.D) || 0, num(c.H) || 0]; }
function mdT(c) { return num(c.thick) || 18; }
function mdR1(v) { return Math.round(v * 10) / 10; }
function mdRoleLt(r) { var x = MD_ROLES.filter(function (q) { return q[0] === r; })[0] || MD_ROLES[7]; return L(x[1], x[2]); }
/* the boards as built (unrounded faces, for planning): id → { ext, T } — hidden and dropped boards left out */
function mdBoxes(c) {
  var inf = mdInf(), o = [];
  if (!inf) return o;
  mdItems(c).forEach(function (it) { var q = inf.items[it.id]; if (!q || it.hide || q.skip || it.sl) return; o.push({ id: it.id, ext: q.ext, T: q.T, ax: +it.ax }); });
  return o;
}
function mdExtOf(id) { var inf = mdInf(), q = inf && inf.items[id]; return q ? q.ext : null; }
/* a formula's own reference (a face or W / H / D) and its distance: 'P3.z1 + 350' → { ref:'P3.z1', off:350 } */
function mdRefOf(s) {
  var m = /^\s*([A-Za-z_]\w*\.(?:x0|x1|y0|y1|z0|z1)|W|H|D)\s*(?:([+\-])\s*(\d+(?:[.,]\d+)?))?\s*$/.exec(String(s == null ? '' : s));
  return m ? { ref: m[1], off: m[2] ? (m[2] === '-' ? -1 : 1) * num(m[3]) : 0 } : null;
}
function mdRefVal(c, ref) {
  if (ref === 'W' || ref === 'H' || ref === 'D') return num(c[ref]);
  var m = /^(\w+)\.([xyz])([01])$/.exec(ref), e = m && mdExtOf(m[1]); return e ? e[MD_AX.indexOf(m[2])][+m[3]] : null;
}
function mdExpr(ref, off) { off = mdR1(off); return off ? ref + (off > 0 ? ' + ' : ' - ') + fmt(Math.abs(off)) : ref; }

/* ----------------------------------------------------------------- the 3-D view: rays and snapping */
function mdLocalRay(e) {
  var T = NV3.T, cv = NV3.R.domElement, rc = cv.getBoundingClientRect();
  NV3.ray.setFromCamera(new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height * 2 - 1)), NV3.cam);
  NV3.root.updateMatrixWorld(true);
  var o = NV3.root.worldToLocal(NV3.ray.ray.origin.clone()), p = NV3.root.worldToLocal(NV3.ray.ray.origin.clone().add(NV3.ray.ray.direction));
  return { o: [o.x, o.y, o.z], d: [p.x - o.x, p.y - o.y, p.z - o.z] };
}
/* mm a few pixels cover where the model is */
function mdTol(px) {
  var st = document.getElementById('nv3-stage'), h = (st && st.clientHeight) || 600, d = NV3.cam.position.distanceTo(NV3.ctl.target);
  return Math.max(2, (px || 10) * 2 * d * Math.tan(NV3.cam.fov * Math.PI / 360) / h);
}
/* the ray through the construction's size: where it goes in (and out) */
function mdBoxRay(ry, S3) {
  var t0 = -1e9, t1 = 1e9, n0 = -1, n1 = -1;
  for (var a = 0; a < 3; a++) {
    if (Math.abs(ry.d[a]) < 1e-9) { if (ry.o[a] < 0 || ry.o[a] > S3[a]) return null; continue; }
    var ta = (0 - ry.o[a]) / ry.d[a], tb = (S3[a] - ry.o[a]) / ry.d[a], na = a, nb = a; if (ta > tb) { var x = ta; ta = tb; tb = x; }
    if (ta > t0) { t0 = ta; n0 = na; } if (tb < t1) { t1 = tb; n1 = nb; }
  }
  if (t0 > t1 || t1 < 0) return null;
  var at = function (tt) { return [0, 1, 2].map(function (a) { return ry.o[a] + ry.d[a] * tt; }); };
  return { inP: at(Math.max(0, t0)), outP: at(t1), inN: n0, outN: n1 };
}
/* the part under the pointer: { id (the model's board), P (cabinet mm), n (the face's normal axis and sign) } */
function mdHitBoard(e) {
  var h = nv3Hit(e); if (!h || !h.object.userData.key) return null;
  var inf = S._info[S.sel], p = inf && inf.r.panels.filter(function (q) { return q.key === h.object.userData.key; })[0]; if (!p) return null;
  if (!p.mid) {   // a door, a drawer front or a part of a drawer box: its front
    var fp = p.frontOf != null ? p : p.drawerOf ? inf.r.panels.filter(function (q) { return q.name === p.drawerOf; })[0] : null, mi = mdInf();
    var fr = fp && fp.frontOf != null && mi && mi.fronts ? mi.fronts.filter(function (f) { return !f.skip && !(mdFront(cur(), f.id) || {}).hide; })[fp.frontOf] : null;
    return fr ? { fid: fr.id, P: [0, 0, 0], na: -1, ns: 0 } : null;
  }
  var P = NV3.root.worldToLocal(h.point.clone()), Pa = [P.x, P.y, P.z], e = mdExtOf(p.mid), na = -1, ns = 0, best = 1e9;
  if (e) [0, 1, 2].forEach(function (a) { [0, 1].forEach(function (k) { var d = Math.abs(Pa[a] - e[a][k]); if (d < best) { best = d; na = a; ns = k ? 1 : -1; } }); });   // the face the point is on (a mirrored part's normals cannot be trusted)
  return { id: p.mid, P: Pa, na: na, ns: ns };
}
/* a new board of tool `tool` at the pointer: it fills the place up to the nearest boards, tied to them */
function mdPlan(c, e, tool, force) {
  var ax = MD_TOOLS[tool], S3 = mdS3(c), T = mdT(c), bx = mdBoxes(c), tol = mdTol(9), hb = mdHitBoard(e), P;
  if (hb && hb.id && (mdItem(c, hb.id) || {}).sl) hb = null;   // a sloped board: its box is not a face to stand on
  if (hb) P = hb.P;
  else { var ry = mdLocalRay(e), br = mdBoxRay(ry, S3); if (!br) return null; P = ax === 1 && br.outN === 1 ? br.outP : br.inP; }
  /* along the thickness: on the face the pointer is on, or round the pointer; then onto a face near it */
  var lo, given = null;
  if (force) lo = force.lo;
  else if (hb && hb.na === ax) {
    var e0 = mdExtOf(hb.id); if (hb.ns > 0) { lo = e0[ax][1]; given = { at: 'lo', expr: hb.id + '.' + MD_AX[ax] + '1' }; }
    else { lo = e0[ax][0] - T; given = { at: 'hi', expr: hb.id + '.' + MD_AX[ax] + '0' }; }
  } else {
    lo = P[ax] - T / 2;
    var best = null, cand = [{ v: 0, at: 'lo', expr: '0' }, { v: S3[ax] - T, at: 'hi', expr: ['W', 'D', 'H'][ax] }];
    bx.forEach(function (b) { [0, 1].forEach(function (k) { var f = b.id + '.' + MD_AX[ax] + k, v = b.ext[ax][k]; cand.push({ v: v, at: 'lo', expr: f }, { v: v - T, at: 'hi', expr: f }); }); });
    cand.forEach(function (q) { var d = Math.abs(q.v - lo); if (d <= tol * 1.4 && (!best || d < best.d)) best = { d: d, q: q }; });
    if (best) { lo = best.q.v; given = { at: best.q.at, expr: best.q.expr }; }
    else lo = Math.round(lo);
  }
  lo = Math.max(-T, Math.min(S3[ax], lo));
  var slab = [lo, lo + T], ip = [0, 1, 2].filter(function (a) { return a !== ax; });
  /* the other two axes: from the nearest board on each side, at the slab's middle and the pointer */
  var ext = [], a = {}, mids = [];
  ext[ax] = slab;
  ip.forEach(function (b, k) {
    var cAx = ip[1 - k], loB = { v: 0, expr: '' }, hiB = { v: S3[b], expr: '' };
    bx.forEach(function (q) {
      if (!(q.ext[ax][0] < slab[1] - 0.01 && q.ext[ax][1] > slab[0] + 0.01)) return;
      if (!(q.ext[cAx][0] <= P[cAx] + 0.5 && q.ext[cAx][1] >= P[cAx] - 0.5)) return;
      if (q.ext[b][1] <= P[b] + 0.5 && q.ext[b][1] >= loB.v - 1e-6) loB = { v: q.ext[b][1], expr: q.id + '.' + MD_AX[b] + '1' };
      if (q.ext[b][0] >= P[b] - 0.5 && q.ext[b][0] <= hiB.v + 1e-6) hiB = { v: q.ext[b][0], expr: q.id + '.' + MD_AX[b] + '0' };
    });
    ext[b] = [loB.v, hiB.v]; a[MD_AX[b] + '0'] = loB.expr; a[MD_AX[b] + '1'] = hiB.expr; mids.push(b);
  });
  if (hb && !force) {   // it would go through the board under the pointer (an edge pointed at): beside it instead
    var eh = mdExtOf(hb.id);
    if (eh && [0, 1, 2].every(function (q) { return Math.min(ext[q][1], eh[q][1]) - Math.max(ext[q][0], eh[q][0]) > 0.5; }))
      return mdPlan(c, e, tool, { lo: P[ax] > (eh[ax][0] + eh[ax][1]) / 2 ? eh[ax][1] : eh[ax][0] - T });
  }
  if (ext[ip[0]][1] - ext[ip[0]][0] < 20 || ext[ip[1]][1] - ext[ip[1]][0] < 20) return null;
  /* the thickness face as a formula: tied, at the construction's end, or so far from the board under it */
  if (!given) {
    var under = null;
    bx.forEach(function (q) {
      if (!(q.ext[ip[0]][0] < ext[ip[0]][1] - 0.5 && q.ext[ip[0]][1] > ext[ip[0]][0] + 0.5 && q.ext[ip[1]][0] < ext[ip[1]][1] - 0.5 && q.ext[ip[1]][1] > ext[ip[1]][0] + 0.5)) return;
      if (q.ext[ax][1] <= lo + 0.01 && (!under || q.ext[ax][1] > under.v)) under = { v: q.ext[ax][1], expr: q.id + '.' + MD_AX[ax] + '1' };
    });
    given = { at: 'lo', expr: under ? mdExpr(under.expr, lo - under.v) : fmt(mdR1(lo)) };
  }
  a[MD_AX[ax] + (given.at === 'hi' ? '1' : '0')] = given.expr;
  var role = ax === 2 ? (slab[0] < 0.5 ? 'bottom' : slab[1] > S3[2] - 0.5 ? 'top' : 'shelf') : ax === 0 ? (slab[0] < 0.5 || slab[1] > S3[0] - 0.5 ? 'side' : 'part') : (slab[1] > S3[1] - 0.5 ? 'back' : slab[0] < 0.5 ? 'front' : 'part');
  return { ax: ax, at: given.at, a: a, ext: ext, role: role, P: P };
}

/* the opening under the pointer: between the nearest boards left and right, below and above, at the front */
function mdOpening(c, e) {
  var S3 = mdS3(c), bx = mdBoxes(c), hb = mdHitBoard(e), P;
  if (hb && hb.id && (mdItem(c, hb.id) || {}).sl) hb = null;
  if (hb && !hb.fid) P = hb.P; else { var br = mdBoxRay(mdLocalRay(e), S3); if (!br) return null; P = br.inP; }
  var yF = null; bx.forEach(function (q) { if (q.ext[0][0] <= P[0] + 0.5 && q.ext[0][1] >= P[0] - 0.5 || q.ext[2][0] <= P[2] + 0.5 && q.ext[2][1] >= P[2] - 0.5) { if (yF == null || q.ext[1][0] < yF) yF = q.ext[1][0]; } });
  if (yF == null) yF = 0;
  var yP = yF + 2, side = function (b, cAx) {   // the nearest board faces along axis b round P, of the boards at the front that reach P on axis cAx
    var lo = { v: 0, expr: '', id: null }, hi = { v: S3[b], expr: '', id: null };
    bx.forEach(function (q) {
      if (!(q.ext[1][0] <= yP && q.ext[1][1] >= yP)) return;
      if (!(q.ext[cAx][0] <= P[cAx] + 0.5 && q.ext[cAx][1] >= P[cAx] - 0.5)) return;
      if (q.ext[b][1] <= P[b] + 0.5 && q.ext[b][1] >= lo.v - 1e-6) lo = { v: q.ext[b][1], expr: q.id + '.' + MD_AX[b] + '1', id: q.id };
      if (q.ext[b][0] >= P[b] - 0.5 && q.ext[b][0] <= hi.v + 1e-6) hi = { v: q.ext[b][0], expr: q.id + '.' + MD_AX[b] + '0', id: q.id };
    });
    return [lo, hi];
  };
  var X2 = side(0, 2), Z2 = side(2, 0);
  if (X2[1].v - X2[0].v < 60 || Z2[1].v - Z2[0].v < 60) return null;
  var yExpr = X2[0].id ? X2[0].id + '.y0' : X2[1].id ? X2[1].id + '.y0' : '';
  return { rect: { x0: X2[0].v, x1: X2[1].v, z0: Z2[0].v, z1: Z2[1].v }, y: yF, a: { x0: X2[0].expr, x1: X2[1].expr, z0: Z2[0].expr, z1: Z2[1].expr, y: yExpr },
    taken: mdFronts(c).filter(function (f) { var fi = mdFrontInf(f.id); return fi && !f.hide && Math.abs(fi.rect.x0 - X2[0].v) < 1 && Math.abs(fi.rect.x1 - X2[1].v) < 1 && Math.abs(fi.rect.z0 - Z2[0].v) < 1 && Math.abs(fi.rect.z1 - Z2[1].v) < 1; })[0] || null };
}
function mdOpExt(op) { return [[op.rect.x0, op.rect.x1], [op.y - 18, op.y], [op.rect.z0, op.rect.z1]]; }

/* ----------------------------------------------------------------- the 3-D view: what is drawn for the model */
function mdDecor(r, root) {
  var c = cur(); NV3.mdh = []; NV3.mdg = null; NV3.mdPrev = null;
  if (!mdOn(c) || NV3.joints || NV3.edges || NV3.focus) return;
  var T = NV3.T, S3 = mdS3(c), g = NV3.mdg = new T.Group(); root.add(g);
  /* the construction's size: a dashed box */
  var env = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(S3[0], S3[1], S3[2])), new T.LineDashedMaterial({ color: 0x8c958f, dashSize: 24, gapSize: 16 }));
  env.position.set(S3[0] / 2, S3[1] / 2, S3[2] / 2); env.computeLineDistances(); g.add(env);
  var st = document.getElementById('nv3-stage'), em = document.getElementById('md-empty');
  if (!mdItems(c).length && st) { if (!em) { em = document.createElement('div'); em.id = 'md-empty'; em.className = 'md-empty'; st.appendChild(em); }
    em.innerHTML = '<b>' + L('Tuščias modelis', 'An empty model') + '</b>' + L('Įrankis „Šonas“ jau rankoje: veskite pelę per punktyrinę dėžę ir spustelėkite. Tada „Gulsčia“ — dugnas, lentynos, viršus.', 'The Side tool is in hand: move over the dashed box and click. Then Lying — the bottom, shelves, the top.'); }
  else if (em) em.remove();
  var fsel = NV.md.sel && mdFront(c, NV.md.sel), fi = fsel && mdFrontInf(fsel.id);
  if (fi && !fsel.hide) { mdPreview(mdOpExt(fi), 0x1f6feb); NV3.mdPrev = null; return; }   // the selected opening stays drawn
  var sel = NV.md.sel && mdItem(c, NV.md.sel), ext = sel && mdExtOf(sel.id);
  if (!sel || !ext || sel.hide) return;
  var size = [0, 1, 2].map(function (a) { return Math.max(0.5, ext[a][1] - ext[a][0]); }), cen = [0, 1, 2].map(function (a) { return (ext[a][0] + ext[a][1]) / 2; });
  var bx = new T.Mesh(new T.BoxGeometry(size[0] + 2, size[1] + 2, size[2] + 2), new T.MeshBasicMaterial({ color: 0x1f6feb, transparent: true, opacity: 0.16, depthWrite: false }));
  bx.position.set(cen[0], cen[1], cen[2]); bx.renderOrder = 5; g.add(bx);
  var ed = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(size[0] + 2, size[1] + 2, size[2] + 2)), new T.LineBasicMaterial({ color: 0x1f6feb, depthTest: false }));
  ed.position.copy(bx.position); ed.renderOrder = 6; g.add(ed);
  /* handles: a ball on each edge face, an arrow each way along the thickness */
  var rad = Math.max(9, Math.max(S3[0], S3[1], S3[2]) * 0.011), ax = +sel.ax;
  [0, 1, 2].forEach(function (a) { [0, 1].forEach(function (k) {
    if (sel.sl && a === 2) return;   // a sloped board: its heights are its two formulas, no handle for them
    var pos = cen.slice(), m; pos[a] = ext[a][k] + (k ? 1 : -1) * (a === ax ? rad * 2.6 : rad * 0.2);
    if (a === ax) {
      m = new T.Mesh(new T.ConeGeometry(rad * 0.9, rad * 2.6, 18), new T.MeshBasicMaterial({ color: 0xe0861a, depthTest: false }));
      var dir = new T.Vector3(0, 0, 0); dir.setComponent(a, k ? 1 : -1); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    } else m = new T.Mesh(new T.SphereGeometry(rad, 18, 12), new T.MeshBasicMaterial({ color: 0x1f6feb, depthTest: false }));
    m.position.set(pos[0], pos[1], pos[2]); m.renderOrder = 8; m.userData.mdh = { a: a, k: k, move: a === ax }; g.add(m); NV3.mdh.push(m);
  }); });
}
function mdPreview(ext, color) {
  var T = NV3.T, g = NV3.mdg; if (!g) return;
  if (NV3.mdPrev) { g.remove(NV3.mdPrev); NV3.mdPrev.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); NV3.mdPrev = null; }
  if (!ext) return;
  var size = [0, 1, 2].map(function (a) { return Math.max(0.5, ext[a][1] - ext[a][0]); }), pg = new T.Group();
  var m = new T.Mesh(new T.BoxGeometry(size[0], size[1], size[2]), new T.MeshBasicMaterial({ color: color || 0x2f9e5b, transparent: true, opacity: 0.38, depthWrite: false }));
  var l = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: color || 0x2f9e5b, depthTest: false }));
  pg.add(m); pg.add(l); pg.position.set((ext[0][0] + ext[0][1]) / 2, (ext[1][0] + ext[1][1]) / 2, (ext[2][0] + ext[2][1]) / 2); m.renderOrder = 7; l.renderOrder = 7;
  g.add(pg); NV3.mdPrev = pg;
}
function mdTip(e, txt) {
  var st = document.getElementById('nv3-stage'); if (!st) return;
  var el = document.getElementById('md-tip');
  if (!txt) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('div'); el.id = 'md-tip'; el.className = 'md-tip'; st.appendChild(el); }
  var rc = st.getBoundingClientRect(); el.hidden = false; el.textContent = txt;
  el.style.left = Math.min(rc.width - 10, e.clientX - rc.left + 16) + 'px'; el.style.top = Math.max(4, e.clientY - rc.top - 34) + 'px';
}
function mdSizeTxt(ext, ax) { var ip = [0, 1, 2].filter(function (a) { return a !== ax; }); return fmt(mdR1(ext[ip[0]][1] - ext[ip[0]][0])) + ' × ' + fmt(mdR1(ext[ip[1]][1] - ext[ip[1]][0])) + ' · ' + MD_AX[ax] + ' ' + fmt(mdR1(ext[ax][0])); }

/* ----------------------------------------------------------------- the 3-D view: the pointer */
function mdPtr(type, e) {
  var c = cur(); if (!mdOn(c) || NV3.joints || NV3.edges || NV3.focus || !NV3.mdg) return false;
  var cv = NV3.R.domElement, md = NV.md;
  if (type === 'down') {
    if (e.button !== 0 || md.tool !== 'sel' || !NV3.mdh.length) return false;
    var ry = mdLocalRay(e), hits = NV3.ray.intersectObjects(NV3.mdh, false); if (!hits.length) return false;
    var hd = hits[0].object.userData.mdh, sel = mdItem(c, md.sel), ext = mdExtOf(md.sel); if (!sel || !ext) return false;
    md.drag = { a: hd.a, k: hd.k, move: hd.move, ext0: ext.map(function (q) { return q.slice(); }), s0: mdAlong(ry, hd.a, ext, hd.k), moved: false, ext: null };
    NV3.ctl.enabled = false; try { cv.setPointerCapture(e.pointerId); } catch (x) {} return true;
  }
  if (type === 'move') {
    if (md.drag) { mdDragMove(c, e); return true; }
    if (e.buttons) return false;
    if (MD_FTOOLS[md.tool]) {
      var op = mdOpening(c, e); md.plan = op; mdPreview(op && !op.taken ? mdOpExt(op) : null, 0xd9730d);
      mdTip(e, !op ? L('Čia angos nėra', 'No opening here') : op.taken ? L('Anga jau užimta: ', 'The opening is taken: ') + op.taken.id : (md.tool === 'dr' ? L('Durys', 'Doors') : L('Stalčiai', 'Drawers')) + ' · ' + fmt(mdR1(op.rect.x1 - op.rect.x0)) + ' × ' + fmt(mdR1(op.rect.z1 - op.rect.z0)));
      cv.style.cursor = op && !op.taken ? 'crosshair' : 'not-allowed'; return true;
    }
    if (md.tool !== 'sel') {
      var pl = mdPlan(c, e, md.tool); md.plan = pl; mdPreview(pl ? pl.ext : null);
      mdTip(e, pl ? mdRoleLt(pl.role) + ' · ' + mdSizeTxt(pl.ext, pl.ax) : L('Čia plokštė netelpa', 'No board fits here'));
      cv.style.cursor = pl ? 'crosshair' : 'not-allowed'; return true;
    }
    mdLocalRay(e);
    if (NV3.mdh.length && NV3.ray.intersectObjects(NV3.mdh, false).length) { cv.style.cursor = 'grab'; mdTip(e, null); return true; }
    var hb = mdHitBoard(e); cv.style.cursor = hb ? 'pointer' : 'grab'; mdTip(e, hb ? (hb.fid ? hb.fid + ' · ' + ((mdFront(c, hb.fid) || {}).kind === 'drawers' ? L('stalčiai', 'drawers') : L('durys', 'doors')) : hb.id + ' · ' + mdRoleLt((mdItem(c, hb.id) || {}).role)) : null); return true;
  }
  if (type === 'up') {
    if (md.drag) { var dg = md.drag; md.drag = null; NV3.ctl.enabled = true; mdTip(e, null); if (dg.moved && dg.ext) mdDragDrop(c, dg); else mdPreview(null); return true; }
    var d = NV3.down; if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 4) return false;
    NV3.down = null;
    if (MD_FTOOLS[md.tool]) { var o2 = mdOpening(c, e); if (o2 && !o2.taken) mdAddFront(c, o2, MD_FTOOLS[md.tool]); else toast(o2 ? L('Šioje angoje jau yra ', 'This opening has ') + o2.taken.id : L('Čia angos nėra — veskite per tarpą tarp plokščių', 'No opening here — move over a gap between boards'), true); return true; }
    if (md.tool !== 'sel') { var p2 = mdPlan(c, e, md.tool); if (p2) mdAdd(c, p2); else toast(L('Čia plokštė netelpa — rinkitės kitą vietą', 'No board fits here — pick another place'), true); return true; }
    var hb2 = mdHitBoard(e); md.sel = hb2 ? hb2.fid || hb2.id : null; NV.topic = 'bx-model'; mdTip(e, null); render(); return true;
  }
  if (type === 'leave') { mdPreview(null); mdTip(e, null); return false; }
  return false;
}
/* where along cabinet axis a the pointer's ray passes nearest to the handle's line */
function mdAlong(ry, a, ext, k) {
  var cen = [0, 1, 2].map(function (q) { return (ext[q][0] + ext[q][1]) / 2; }); cen[a] = ext[a][k];
  var d = [0, 0, 0]; d[a] = 1;
  var w = [cen[0] - ry.o[0], cen[1] - ry.o[1], cen[2] - ry.o[2]], dot = function (p, q) { return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; };
  var A = 1, B = dot(d, ry.d), C = dot(ry.d, ry.d), Dd = dot(d, w), Ee = dot(ry.d, w), den = A * C - B * B;
  return Math.abs(den) < 1e-9 ? cen[a] : cen[a] + (B * Ee - C * Dd) / den;
}
/* the faces a dragged face can land on: the other boards' faces along that axis, the construction's ends */
function mdSnapCands(c, a, skip) {
  var S3 = mdS3(c), o = [{ v: 0, expr: '0' }, { v: S3[a], expr: ['W', 'D', 'H'][a] }];
  mdBoxes(c).forEach(function (b) { if (b.id === skip) return; [0, 1].forEach(function (k) { o.push({ v: b.ext[a][k], expr: b.id + '.' + MD_AX[a] + k }); }); });
  return o;
}
function mdDragMove(c, e) {
  var md = NV.md, dg = md.drag, ry = mdLocalRay(e), s = mdAlong(ry, dg.a, dg.ext0, dg.k), dl = s - dg.s0, a = dg.a, tol = mdTol(10), ext = dg.ext0.map(function (q) { return q.slice(); });
  var cands = mdSnapCands(c, a, md.sel), snap = null;
  if (dg.move) {   // the whole board along its thickness: either face may land
    var T = ext[a][1] - ext[a][0], lo = ext[a][0] + dl;
    cands.forEach(function (q) { [[q.v, 'lo'], [q.v - T, 'hi']].forEach(function (z) { var d = Math.abs(z[0] - lo); if (d <= tol && (!snap || d < snap.d)) snap = { d: d, v: z[0], q: q, at: z[1] }; }); });
    if (snap) lo = snap.v; else lo = Math.round(lo);
    ext[a] = [lo, lo + T];
  } else {
    var v = ext[a][dg.k] + dl;
    cands.forEach(function (q) { var d = Math.abs(q.v - v); if (d <= tol && (!snap || d < snap.d)) snap = { d: d, v: q.v, q: q }; });
    v = snap ? snap.v : Math.round(v);
    var other = ext[a][1 - dg.k]; if (dg.k ? v < other + 20 : v > other - 20) v = dg.k ? other + 20 : other - 20;
    ext[a][dg.k] = v;
  }
  dg.ext = ext; dg.snap = snap; dg.moved = dg.moved || Math.abs(dl) > 0.5;
  mdPreview(ext, 0x1f6feb);
  var it = mdItem(c, md.sel);
  mdTip(e, (snap && snap.q.expr.indexOf('.') > 0 ? '⟂ ' + snap.q.expr + ' · ' : '') + (dg.move ? MD_AX[a] + ' ' + fmt(mdR1(ext[a][0])) : mdSizeTxt(ext, +it.ax)));
}
/* a dragged face written back: tied to the face it landed on, or its link kept and the distance changed */
function mdFaceExpr(c, it, f, v, snap) {
  if (snap && snap.q) return snap.q.expr;
  var old = it.a && it.a[f], rf = mdRefOf(old);
  if (rf) { var rv = mdRefVal(c, rf.ref); if (rv != null) return mdExpr(rf.ref, v - rv); }
  return fmt(mdR1(v));
}
function mdDragDrop(c, dg) {
  var it = mdItem(c, NV.md.sel); if (!it) return;
  var a = dg.a, A = MD_AX[a]; it.a = it.a || {};
  if (dg.move) {
    var at = dg.snap ? dg.snap.at : (it.at === 'hi' ? 'hi' : 'lo'), f = A + (at === 'hi' ? '1' : '0'), v = at === 'hi' ? dg.ext[a][1] : dg.ext[a][0];
    it.at = at; it.a[f] = mdFaceExpr(c, it, f, v, dg.snap); delete it.a[A + (at === 'hi' ? '0' : '1')];
  } else { var f2 = A + dg.k; it.a[f2] = mdFaceExpr(c, it, f2, dg.ext[a][dg.k], dg.snap); }
  save(); render();
}

/* ----------------------------------------------------------------- changes */
function mdAdd(c, pl) {
  var it = { id: mdNewId(c), name: '', role: pl.role, ax: pl.ax, T: '', at: pl.at, a: pl.a, mat: pl.role === 'front' ? 'fac' : 'carc', ops: [] };
  c.box.model.items.push(it); NV.md.sel = it.id; NV.topic = 'bx-model'; save(); render();
  toast(it.id + ' · ' + mdRoleLt(it.role) + ' — ' + L('pridėta (Esc — baigti)', 'added (Esc — done)'));
}
function mdAddFront(c, op, kind) {
  c.box.model.fronts = mdFronts(c).slice();
  var f = { id: mdNewFid(c), kind: kind, a: op.a, nf: kind === 'drawers' ? 3 : '', hw: 'BLUM TANDEMBOX', inset: false, hingeSide: 'auto' };
  c.box.model.fronts.push(f); NV.md.sel = f.id; NV.topic = 'bx-model'; save(); render();
  toast(f.id + ' · ' + (kind === 'drawers' ? L('stalčiai', 'drawers') : L('durys', 'doors')) + ' — ' + L('pridėta (Esc — baigti)', 'added (Esc — done)'));
}
/* a board removed: what was tied to it keeps the number it had */
function mdFreeze(c, id) {
  var e = mdExtOf(id), inf = mdInf(), q = inf && inf.items[id]; if (!e) return;
  var vals = {}; MD_AX.split('').forEach(function (A, a) { vals[A + '0'] = e[a][0]; vals[A + '1'] = e[a][1]; }); vals.w = e[0][1] - e[0][0]; vals.d = e[1][1] - e[1][0]; vals.h = e[2][1] - e[2][0]; vals.t = q ? q.T : mdT(c);
  var re = new RegExp('\\b' + id + '\\.(x0|x1|y0|y1|z0|z1|w|d|h|t)\\b', 'g'), fix = function (s) { return typeof s === 'string' ? s.replace(re, function (m0, f) { return fmt(mdR1(vals[f])); }) : s; };
  mdItems(c).forEach(function (it) {
    if (it.id === id) return; Object.keys(it.a || {}).forEach(function (k) { it.a[k] = fix(it.a[k]); }); it.T = fix(it.T);
    (it.ops || []).forEach(function (o) { ['a', 'b', 'x', 'y', 'w', 'h'].forEach(function (k) { if (o[k] != null) o[k] = fix(o[k]); }); });
    if (it.sl) { it.sl.za = fix(it.sl.za); it.sl.zb = fix(it.sl.zb); }
    if (it.ops) it.ops = it.ops.filter(function (o) { return !(o.k === 'clip' && o.ref === id); });   // cut along a board that is gone: no more
  });
  (c.box.vars || []).forEach(function (v) { v[1] = fix(v[1]); });
  mdFronts(c).forEach(function (f) { Object.keys(f.a || {}).forEach(function (k) { f.a[k] = fix(f.a[k]); }); });
}
/* the usual carcass in one go: two sides, a bottom and a top between them, a nailed 3 mm back over everything */
function mdFrame(c) {
  var its = [
    { id: 'P1', name: '', role: 'side', ax: 0, T: '', at: 'lo', a: { x0: '0', y1: 'P5.y0' } },
    { id: 'P2', name: '', role: 'side', ax: 0, T: '', at: 'hi', a: { x1: 'W', y1: 'P5.y0' } },
    { id: 'P3', name: '', role: 'bottom', ax: 2, T: '', at: 'lo', a: { x0: 'P1.x1', x1: 'P2.x0', z0: '0', y1: 'P5.y0' } },
    { id: 'P4', name: '', role: 'top', ax: 2, T: '', at: 'hi', a: { x0: 'P1.x1', x1: 'P2.x0', z1: 'H', y1: 'P5.y0' } },
    { id: 'P5', name: '', role: 'back', ax: 1, T: '3', at: 'hi', mat: 'back', a: { y1: 'D' } }
  ];
  its.forEach(function (it) { it.mat = it.mat || 'carc'; it.ops = []; });
  c.box.model.items = its;
}

/* ----------------------------------------------------------------- commands */
NVA.mdTool = function (el, v) { NV.md.tool = MD_TOOLS[v] != null || MD_FTOOLS[v] ? v : 'sel'; NV.md.plan = null; if (NV3.mdg) mdPreview(null); };
NVA.mdSel = function (el, v) { NV.md.sel = v || null; NV.md.tool = 'sel'; NV.topic = 'bx-model'; };
NVA.mdStart = function () {
  var c = cur(); if (!c || c.kind !== 'box') return false;
  c.box.model = c.box.model && Array.isArray(c.box.model.items) ? c.box.model : { items: [] };
  if (c.box.space) { c.box.spaceOff = c.box.space; delete c.box.space; }
  c.box.vars = c.box.vars || []; NV.md.sel = null; NV.md.tool = 'vx'; NV.topic = 'bx-model'; save();
  toast(L('Laisvas modelis: pasirinkite įrankį ir spustelėkite modelyje', 'Free model: pick a tool and click in the model'));
};
NVA.mdOff = function () { var c = cur(); if (!mdOn(c)) return false; c.box.modelOff = c.box.model; delete c.box.model; if (c.box.spaceOff) { c.box.space = c.box.spaceOff; delete c.box.spaceOff; } NV.md.sel = null; NV.md.tool = 'sel'; NV.topic = 'bx-dims'; save(); };
NVA.mdFrame = function () { var c = cur(); if (!mdOn(c)) return false; if (mdItems(c).length) { toast(L('Modelyje jau yra plokščių', 'The model has boards already'), true); return false; } mdFrame(c); NV.md.tool = 'sel'; NV.md.sel = null; save(); };
NVA.mdDel = function (el, v) {
  var c = cur(), id = v || NV.md.sel, fr = mdFront(c, id);
  if (fr) { c.box.model.fronts = mdFronts(c).filter(function (q) { return q !== fr; }); if (NV.md.sel === id) NV.md.sel = null; save(); toast(id + L(' ištrinta (Ctrl+Z grąžina)', ' deleted (Ctrl+Z brings it back)')); return; }
  var it = mdItem(c, id); if (!it) return false;
  mdFreeze(c, id); c.box.model.items = mdItems(c).filter(function (q) { return q !== it; });
  if (c.sketch) delete c.sketch[id];
  if (NV.md.sel === id) NV.md.sel = null; save(); toast(id + L(' ištrinta — kas buvo pririšta prie jos, liko savo vietoje (Ctrl+Z grąžina)', ' deleted — what was tied to it stays where it was (Ctrl+Z brings it back)'));
};
NVA.mdHide = function (el, v) { var c = cur(), it = mdItem(c, v || NV.md.sel) || mdFront(c, v || NV.md.sel); if (!it) return false; it.hide = !it.hide; save(); };
NVA.mdFKind = function (el, v) { var f = mdFront(cur(), NV.md.sel); if (!f) return false; f.kind = v === 'drawers' ? 'drawers' : 'doors'; f.nf = f.kind === 'drawers' ? 3 : ''; delete f.rail; save(); };
NVA.mdFN = function (el, v) { var f = mdFront(cur(), NV.md.sel); if (!f) return false; f.nf = v ? +v : ''; save(); };
NVA.mdFSide = function (el, v) { var f = mdFront(cur(), NV.md.sel); if (!f) return false; f.hingeSide = v || 'auto'; save(); };
NVA.mdFInset = function () { var f = mdFront(cur(), NV.md.sel); if (!f) return false; f.inset = !f.inset; save(); };
NVA.mdCopy = function (el, v) {   // copies along the thickness, each so far from the one before (they follow it)
  var c = cur(), it = mdItem(c, NV.md.sel), e = it && mdExtOf(it.id); if (!it || !e) return false;
  var n = Math.max(1, Math.min(20, +v || 1)), gap = num((document.getElementById('md-gap') || {}).value) || 300, A = MD_AX[+it.ax], prev = it;
  for (var i = 0; i < n; i++) {
    var cp = JSON.parse(JSON.stringify(prev)); cp.id = mdNewId(c); cp.name = ''; cp.at = 'lo'; cp.a = Object.assign({}, cp.a); delete cp.a[A + '1'];
    cp.a[A + '0'] = prev.id + '.' + A + '1 + ' + fmt(gap); c.box.model.items.push(cp); prev = cp;
  }
  NV.md.sel = prev.id; save(); toast(L('Pridėta ', 'Added ') + n + L(' — kiekviena ' + fmt(gap) + ' mm nuo ankstesnės', ' — each ' + fmt(gap) + ' mm from the one before'));
};
NVA.mdRole = function (el, v) { var it = mdItem(cur(), NV.md.sel); if (!it) return false; it.role = v; if (v === 'front' && it.mat === 'carc') it.mat = 'fac'; if (v !== 'shelf') delete it.adj; save(); };
NVA.mdMat = function (el, v) { var it = mdItem(cur(), NV.md.sel); if (!it) return false; it.mat = v; save(); };
NVA.mdAt = function (el, v) {   // which face of the thickness is given: the other one's place is kept
  var c = cur(), it = mdItem(c, NV.md.sel), e = it && mdExtOf(it.id); if (!it || !e || it.at === v) return false;
  var A = MD_AX[+it.ax], a = +it.ax, f = A + (v === 'hi' ? '1' : '0'); it.at = v; it.a = it.a || {}; it.a[f] = fmt(mdR1(e[a][v === 'hi' ? 1 : 0])); delete it.a[A + (v === 'hi' ? '0' : '1')]; save();
};
NVA.mdAdj = function () { var it = mdItem(cur(), NV.md.sel); if (!it || +it.ax !== 2) return false; it.adj = !it.adj; if (it.adj) it.role = 'shelf'; save(); };
NVA.mdOpAdd = function (el, v) {
  var c = cur(), it = mdItem(c, NV.md.sel); if (!it) return false; it.ops = it.ops || [];
  var op = { id: 'o' + Date.now().toString(36).slice(-5), k: v };
  if (v === 'clip') { var sl = mdItems(c).filter(function (q) { return q.sl && q.id !== it.id; })[0]; if (!sl || +it.ax === 2) return false; op.ref = sl.id; op.f = 'top'; }
  else if (v === 'cut') { op.x = '100'; op.y = '100'; op.w = '200'; op.h = '100'; } else if (v === 'radius') { op.c = '11'; op.a = '50'; } else { op.c = '11'; op.a = '100'; op.b = '100'; }
  it.ops.push(op); save();
};
/* tilt a lying board: its top face from za (at the start of its span) to zb (at the end); the boards standing under it are cut
   along it — those at its ends reach up to its top and hold it between them, those under it stop at its bottom */
NVA.mdSlope = function (el, v) {
  var c = cur(), it = mdItem(c, NV.md.sel); if (!it || +it.ax !== 2) return false;
  if (v === '') { delete it.sl; mdItems(c).forEach(function (q) { if (q.ops) q.ops = q.ops.filter(function (o) { return !(o.k === 'clip' && o.ref === it.id); }); }); save(); return; }
  var k = v === '1' ? 1 : 0, s = 1 - k, e = mdExtOf(it.id), was = it.sl;
  if (was) { it.sl.k = k; save(); return; }
  var top = (it.a || {}).z1 || (e ? fmt(mdR1(e[2][1])) : 'H'); delete it.adj;
  it.sl = { k: k, za: top, zb: mdRefOf(top) ? mdExpr(mdRefOf(top).ref, mdRefOf(top).off - 300) : top + ' - 300' };
  var n = 0;
  if (e) mdBoxes(c).forEach(function (b) {
    if (b.id === it.id || b.ax === 2 || b.ext[2][1] < e[2][0] - 1) return;
    var q = mdItem(c, b.id), kOv = Math.min(e[k][1], b.ext[k][1]) - Math.max(e[k][0], b.ext[k][0]), sOv = Math.min(e[s][1], b.ext[s][1]) - Math.max(e[s][0], b.ext[s][0]), f = null;
    if (b.ax === k && sOv > 0.5 && (Math.abs(b.ext[k][1] - e[k][0]) < 0.6 || Math.abs(b.ext[k][0] - e[k][1]) < 0.6)) f = 'top';   // at its ends: they hold it
    else if (kOv > 0.5 && sOv > 0.5) f = 'bottom';   // under it: it rests on them
    else if (b.ax === s && kOv > 0.5 && (Math.abs(b.ext[s][0] - e[s][1]) < 0.6 || Math.abs(b.ext[s][1] - e[s][0]) < 0.6)) f = 'top';   // at its low or high end: level with its top
    if (!f || (q.ops || []).some(function (o) { return o.k === 'clip' && o.ref === it.id; })) return;
    q.ops = q.ops || []; q.ops.push({ id: 'o' + Date.now().toString(36).slice(-4) + (n++), k: 'clip', ref: it.id, f: f });
  });
  save(); if (n) toast(L('Nuožulni: ' + n + ' plokštės nukirptos pagal ją (Forma)', 'Sloped: ' + n + ' boards cut along it (Shape)'));
};
NVA.mdOpRef = function (el, v, i) { var it = mdItem(cur(), NV.md.sel); if (!it || !it.ops || !it.ops[i]) return false; it.ops[i].ref = v; save(); };
NVA.mdOpF = function (el, v, i) { var it = mdItem(cur(), NV.md.sel); if (!it || !it.ops || !it.ops[i]) return false; it.ops[i].f = v === 'bottom' ? 'bottom' : 'top'; save(); };
NVA.mdOpDel = function (el, v, i) { var it = mdItem(cur(), NV.md.sel); if (!it || !it.ops || !it.ops[i]) return false; it.ops.splice(i, 1); save(); };
NVA.mdOpCorner = function (el, v, i) { var it = mdItem(cur(), NV.md.sel); if (!it || !it.ops || !it.ops[i]) return false; it.ops[i].c = v; save(); };
NVA.mdVarAdd = function () {
  var c = cur(); if (!mdOn(c)) return false; c.box.vars = Array.isArray(c.box.vars) ? c.box.vars : [];
  var used = {}; c.box.vars.forEach(function (v) { used[v[0]] = 1; }); var nm = 'abcdefgkmnpqrsuv'.split('').filter(function (x) { return !used[x]; })[0] || 'v' + (c.box.vars.length + 1);
  c.box.vars.push([nm, '100']); save();
};
NVA.mdVarDel = function (el, v, i) { var c = cur(); if (!mdOn(c) || !c.box.vars || !c.box.vars[i]) return false; c.box.vars.splice(i, 1); save(); };
/* a formula: read the way the engine reads it, refused when it does not */
function mdCheck(c, s, self) {
  s = String(s == null ? '' : s).trim(); if (s === '') return { ok: true, v: '' };
  if (!E.modelExpr) return { ok: true, v: s };
  var V = E.spaceVars(c, mdT(c)).V, ids = {}; mdItems(c).forEach(function (it) { ids[it.id] = 1; });
  var r = E.modelExpr(s, Object.assign({ L: 0, B: 0 }, V), function (id, f) { if (!ids[id]) throw { msg: L('nėra plokštės „', 'no board „') + id + '“' }; if (id === self && f !== 't') throw { msg: L('plokštė negali remtis savimi', 'a board cannot refer to itself') }; return 0; });
  return r.err ? { ok: false, why: r.err } : { ok: true, v: s };
}
NVC.mdFF = function (el) {
  var c = cur(), f = mdFront(c, NV.md.sel); if (!f) return false;
  var k = el.getAttribute('data-k'), v = String(el.value || '').trim();
  if (k === 'hw') { f.hw = v; delete f.rail; save(); return; }
  if (k === 'rail') { var n = num(v); if (n > 0) f.rail = n; else delete f.rail; save(); return; }
  if (k === 'nf') { var m2 = Math.round(num(v)); f.nf = m2 > 0 ? Math.min(8, m2) : ''; save(); return; }
  var ck = mdCheck(c, v); if (!ck.ok) { toast(L('Neaiški formulė: ', 'Formula not understood: ') + v + ' — ' + ck.why, true); return true; }
  f.a = f.a || {}; if (v === '') delete f.a[k]; else f.a[k] = v; save();
};
NVC.mdF = function (el) {
  var c = cur(), it = mdItem(c, NV.md.sel); if (!it) return false;
  var k = el.getAttribute('data-k'), v = String(el.value || '').trim(), m;
  if (k === 'name') { it.name = v.slice(0, 40); save(); return; }
  var ck = mdCheck(c, v, it.id); if (!ck.ok) { toast(L('Neaiški formulė: ', 'Formula not understood: ') + v + ' — ' + ck.why, true); return true; }
  if (k === 'T') it.T = v;
  else if ((m = /^a\.([xyz][01])$/.exec(k))) { it.a = it.a || {}; if (v === '') delete it.a[m[1]]; else it.a[m[1]] = v; }
  else if ((m = /^sl\.(za|zb)$/.exec(k))) { if (!it.sl) return false; it.sl[m[1]] = v; }
  else if ((m = /^op\.(\d+)\.(\w+)$/.exec(k))) { var o = it.ops && it.ops[+m[1]]; if (!o) return false; o[m[2]] = v; }
  save();
};
NVC.mdVar = function (el) {
  var c = cur(), i = +el.getAttribute('data-i'), k = +el.getAttribute('data-k'); if (!mdOn(c) || !c.box.vars || !c.box.vars[i]) return false;
  var v = String(el.value || '').trim();
  if (k === 0) {
    if (!/^[A-Za-z_]\w*$/.test(v) || /^(W|H|D|t|L|B)$/.test(v) || /^P\d+$/.test(v)) { toast(L('Pavadinimas — raidės ir skaičiai, pradžioje raidė; ne W, H, D, t ir ne P1, P2…', 'A name — letters and digits, a letter first; not W, H, D, t, not P1, P2…'), true); return true; }
    var old = c.box.vars[i][0]; c.box.vars[i][0] = v;
    if (old && old !== v) { var re = new RegExp('\\b' + old + '\\b(?!\\.)', 'g'), fx = function (s) { return typeof s === 'string' ? s.replace(re, v) : s; };
      mdItems(c).forEach(function (it) { Object.keys(it.a || {}).forEach(function (q) { it.a[q] = fx(it.a[q]); }); it.T = fx(it.T); (it.ops || []).forEach(function (o) { ['a', 'b', 'x', 'y', 'w', 'h'].forEach(function (q) { if (o[q] != null) o[q] = fx(o[q]); }); }); });
      c.box.vars.forEach(function (q, j) { if (j !== i) q[1] = fx(q[1]); }); }
  } else { var ck = mdCheck(c, v); if (!ck.ok) { toast(L('Neaiški formulė: ', 'Formula not understood: ') + v, true); return true; } c.box.vars[i][1] = v; }
  save();
};
document.addEventListener('keydown', function (e) {
  var c = S.proj && !S.home && S.tab === 'cab' && cur(); if (!mdOn(c)) return;
  var a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
  if (e.key === 'Escape' && (NV.md.tool !== 'sel' || NV.md.sel)) { if (NV.md.tool !== 'sel') NV.md.tool = 'sel'; else NV.md.sel = null; NV.md.drag = null; render(); e.preventDefault(); }
  else if ((e.key === 'Delete' || e.key === 'Backspace') && NV.md.sel && NV.topic === 'bx-model') { NVA.mdDel(null, NV.md.sel); render(); e.preventDefault(); }
  else if (!e.ctrlKey && !e.metaKey && !e.altKey && NV.topic === 'bx-model') {
    var k = { '1': 'sel', '2': 'h', '3': 'vx', '4': 'vy', '5': 'dr', '6': 'dw' }[e.key]; if (k) { NVA.mdTool(null, k); render(); e.preventDefault(); }
  }
});

/* ----------------------------------------------------------------- the tools over the 3-D view */
function mdBar(c) {
  if (!mdOn(c) || NV3.joints || NV3.edges) return '';
  var b = function (v, ic, lt, en, key) { return '<button type="button" class="nv3-b md-tb' + (NV.md.tool === v ? ' on' : '') + '" data-nv="mdTool" data-v="' + v + '" aria-pressed="' + (NV.md.tool === v) + '" title="' + esc(L(lt, en)) + ' (' + key + ')">' + ic + ' ' + L(lt, en) + '</button>'; };
  var hint = MD_FTOOLS[NV.md.tool] ? L('Veskite per angą tarp plokščių — oranžinė anga bus uždaryta. Spustelėkite — įdėti. Esc — baigti.', 'Move over an opening between boards — the orange one gets the front. Click to put it in. Esc — done.') : NV.md.tool === 'sel' ? (NV.md.sel ? L('Tempkite mėlynus taškus — kraštus, oranžines rodykles — visą plokštę. Prilipus prie kitos plokštės, ji pririšama.', 'Drag the blue balls — the edges, the orange arrows — the whole board. Landing on another board ties it there.') : L('Spustelėkite plokštę — keiskite ją. Įrankiu pridėkite naują.', 'Click a board to change it. Pick a tool to add one.'))
    : L('Veskite per modelį — plokštė užpildo vietą iki artimiausių plokščių. Spustelėkite — įdėti. Esc — baigti.', 'Move over the model — the board fills the place up to the nearest boards. Click to put it there. Esc — done.');
  return '<div class="md-bar" role="toolbar" aria-label="' + esc(L('Modeliavimas', 'Modelling')) + '">' + b('sel', '↖', 'Rinktis', 'Select', '1') + '<span class="md-sep"></span>' +
    b('h', '▭', 'Gulsčia', 'Lying', '2') + b('vx', '▯', 'Šonas', 'Side', '3') + b('vy', '◫', 'Skersai', 'Across', '4') + '<span class="md-sep"></span>' +
    b('dr', '🚪', 'Durys', 'Doors', '5') + b('dw', '☰', 'Stalčiai', 'Drawers', '6') +
    '<span class="md-hint">' + hint + '</span></div>';
}

/* ----------------------------------------------------------------- the topic */
function mdFieldHtml(c, it, k, label, val, computed, bad, ph) {
  var id = 'md-' + it.id + '-' + k.replace(/\./g, '-');
  return '<label class="f md-f' + (bad ? ' nv-f-error' : '') + '" for="' + id + '"><span>' + label + '</span><input id="' + id + '" type="text" autocomplete="off" spellcheck="false" data-nv-change="mdF" data-k="' + esc(k) + '" value="' + esc(val == null ? '' : val) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' +
    (bad ? '<small class="nv-fmsg error">' + esc(bad) + '</small>' : computed != null ? '<small class="md-val">= ' + fmt(mdR1(computed)) + '</small>' : '') + '</label>';
}
function mdItemHtml(c, it) {
  var inf = mdInf(), q = inf && inf.items[it.id], ext = q ? q.ext : null, bad = (q && q.bad) || {}, ax = +it.ax, S3 = mdS3(c), h = '';
  var axLt = [L('Plotis (X)', 'Width (X)'), L('Gylis (Y, nuo priekio)', 'Depth (Y, from the front)'), L('Aukštis (Z)', 'Height (Z)')];
  h += '<div class="md-head"><button type="button" class="nv-btn sm ghost" data-nv="mdSel" data-v="">← ' + L('Visos plokštės', 'All boards') + '</button><b>' + esc(it.id) + '</b> <span>' + esc(mdRoleLt(it.role)) + '</span>' +
    (q && q.slope ? '<i>' + fmt(q.slope.len) + ' × ' + fmt(mdR1(ext[q.slope.k][1] - ext[q.slope.k][0])) + ' × ' + fmt(mdR1(q.T)) + ' mm · ' + fmt(q.slope.ang) + '°</i>' : ext ? '<i>' + mdSizeTxt(ext, ax).split(' · ')[0] + ' × ' + fmt(mdR1(q.T)) + ' mm</i>' : '') + '</div>';
  h += '<label class="f"><span>' + L('Pavadinimas', 'Name') + '</span><input type="text" id="md-' + it.id + '-name" data-nv-change="mdF" data-k="name" value="' + esc(it.name || '') + '" placeholder="' + esc(mdRoleLt(it.role)) + '" autocomplete="off"></label>';
  h += '<div class="f nvt-segf"><span>' + L('Kas tai', 'What it is') + '</span><div class="seg md-seg">' + MD_ROLES.map(function (r) { return '<button type="button" data-nv="mdRole" data-v="' + r[0] + '" class="' + (it.role === r[0] ? 'on' : '') + '">' + L(r[1], r[2]) + '</button>'; }).join('') + '</div></div>';
  h += '<div class="f nvt-segf"><span>' + L('Medžiaga', 'Material') + '</span><div class="seg">' + [['carc', 'Korpuso', 'Carcass'], ['fac', 'Fasado', 'Front'], ['back', 'Nugaros (plona)', 'Back (thin)']].map(function (r) { return '<button type="button" data-nv="mdMat" data-v="' + r[0] + '" class="' + ((it.mat || 'carc') === r[0] ? 'on' : '') + '">' + L(r[1], r[2]) + '</button>'; }).join('') + '</div></div>';
  if (ax === 2) h += '<div class="f nvt-segf"><span>' + L('Nuolydis', 'Slope') + '</span><div class="seg md-slope">' + [['', 'Gulsčia', 'Level'], ['0', 'Priekis–galas', 'Front–back'], ['1', 'Kairė–dešinė', 'Left–right']].map(function (r) { return '<button type="button" data-nv="mdSlope" data-v="' + r[0] + '" class="' + ((it.sl ? String(it.sl.k === 1 ? 1 : 0) : '') === r[0] ? 'on' : '') + '">' + L(r[1], r[2]) + '</button>'; }).join('') + '</div></div>';
  if (ax === 2 && !it.sl) h += '<label class="chk md-chk"><input type="checkbox" data-nv="mdAdj"' + (it.adj ? ' checked' : '') + '> ' + L('Reguliuojama — ant kaiščių (be jungčių, 1 mm siauresnė iš kiekvieno šono, atitraukta nuo priekio)', 'Adjustable — on pins (no joints, 1 mm narrower each side, set back from the front)') + '</label>';
  /* the faces */
  var rows = '';
  [0, 1, 2].forEach(function (a) {
    var A = MD_AX[a], v0 = ext ? ext[a][0] : null, v1 = ext ? ext[a][1] : null;
    if (a === ax && it.sl) {   // sloped: the height of its top at both ends of its span
      var sk = it.sl.k === 1 ? 1 : 0, sA = MD_AX[1 - sk], sl = (q && q.slope) || null;
      rows += '<div class="md-row md-thk"><b>' + L('Nuožulnus viršus', 'The sloped top') + (sl ? ' — ' + fmt(sl.ang) + '°, ' + L('ilgis', 'length') + ' ' + fmt(sl.len) + ' mm' : '') + '</b>' +
        mdFieldHtml(c, it, 'sl.za', L('Viršus ties', 'Top at') + ' ' + sA + '0 (' + L(MD_FACE_LT[sA + '0'][0], MD_FACE_LT[sA + '0'][1]) + ')', it.sl.za, sl ? sl.A[1] : null, bad.za, 'H') +
        mdFieldHtml(c, it, 'sl.zb', L('Viršus ties', 'Top at') + ' ' + sA + '1 (' + L(MD_FACE_LT[sA + '1'][0], MD_FACE_LT[sA + '1'][1]) + ')', it.sl.zb, sl ? sl.B[1] : null, bad.zb, 'H') +
        mdFieldHtml(c, it, 'T', L('Storis', 'Thickness'), it.T, q ? q.T : null, bad.T, 't = ' + fmt(mdT(c))) + '</div>';
    } else if (a === ax) {
      var hi = it.at === 'hi', f = A + (hi ? '1' : '0');
      rows += '<div class="md-row md-thk"><b>' + axLt[a] + ' — ' + L('storis', 'thickness') + '</b>' +
        '<div class="seg md-at"><button type="button" data-nv="mdAt" data-v="lo" class="' + (hi ? '' : 'on') + '">' + L(MD_FACE_LT[A + '0'][0], MD_FACE_LT[A + '0'][1]) + '</button><button type="button" data-nv="mdAt" data-v="hi" class="' + (hi ? 'on' : '') + '">' + L(MD_FACE_LT[A + '1'][0], MD_FACE_LT[A + '1'][1]) + '</button></div>' +
        mdFieldHtml(c, it, 'a.' + f, L('Kur', 'Where') + ' (' + f + ')', (it.a || {})[f], hi ? v1 : v0, bad[f], hi ? ['W', 'D', 'H'][a] : '0') +
        mdFieldHtml(c, it, 'T', L('Storis', 'Thickness'), it.T, q ? q.T : null, bad.T, 't = ' + fmt(mdT(c))) + '</div>';
    } else rows += '<div class="md-row"><b>' + axLt[a] + '</b>' +
      mdFieldHtml(c, it, 'a.' + A + '0', L('Nuo', 'From') + ' (' + A + '0, ' + L(MD_FACE_LT[A + '0'][0], MD_FACE_LT[A + '0'][1]) + ')', (it.a || {})[A + '0'], v0, bad[A + '0'], '0') +
      mdFieldHtml(c, it, 'a.' + A + '1', L('Iki', 'To') + ' (' + A + '1, ' + L(MD_FACE_LT[A + '1'][0], MD_FACE_LT[A + '1'][1]) + ')', (it.a || {})[A + '1'], v1, bad[A + '1'], ['W', 'D', 'H'][a]) + '</div>';
  });
  h += nvtGrp(L('Padėtis ir dydis', 'Place and size'), L('formulės', 'formulas'), nvtNote(L('Skaičius, formulė (W/2, H-t) arba kitos plokštės kraštas: <code>P2.x1</code>, <code>P3.z1 + 300</code>. x0 kairė, x1 dešinė, y0 priekis, y1 galas, z0 apačia, z1 viršus; <code>P3.h</code> — aukštis, <code>.w</code> plotis, <code>.d</code> gylis. Tuščia — gabarito kraštas.', 'A number, a formula (W/2, H-t) or another board\'s face: <code>P2.x1</code>, <code>P3.z1 + 300</code>. x0 left, x1 right, y0 front, y1 back, z0 bottom, z1 top; <code>P3.h</code> its height, <code>.w</code> width, <code>.d</code> depth. Empty — the construction\'s face.')) + rows);
  /* shapes */
  var ip = [0, 1, 2].filter(function (a) { return a !== ax; }), cn = function (k) { return L(MD_FACE_LT[MD_AX[ip[0]] + k[0]][0], MD_FACE_LT[MD_AX[ip[0]] + k[0]][1]) + '–' + L(MD_FACE_LT[MD_AX[ip[1]] + k[1]][0], MD_FACE_LT[MD_AX[ip[1]] + k[1]][1]); };
  var slopes = mdItems(c).filter(function (q2) { return q2.sl && q2.id !== it.id; });
  var okOps = (q && q.ops) || {}, opsH = (it.ops || []).map(function (o, i) {
    var t = { notch: L('Išpjova kampe', 'Corner notch'), slant: L('Nuožulnus kampas', 'Slanted corner'), radius: L('Apvalus kampas', 'Round corner'), cut: L('Išpjova viduje', 'Cutout'), clip: L('Pagal nuožulnią', 'Along a sloped board') }[o.k] || o.k, f = '';
    if (o.k === 'clip') f = '<div class="seg md-ref">' + slopes.map(function (q2) { return '<button type="button" data-nv="mdOpRef" data-v="' + esc(q2.id) + '" data-i="' + i + '" class="' + (o.ref === q2.id ? 'on' : '') + '">' + esc(q2.id) + '</button>'; }).join('') + '</div>' +
      '<div class="seg md-clipf">' + [['top', 'Iki jos viršaus — laiko ją', 'Up to its top — holds it'], ['bottom', 'Po ja — ji remiasi', 'Under it — it rests here']].map(function (r) { return '<button type="button" data-nv="mdOpF" data-v="' + r[0] + '" data-i="' + i + '" class="' + ((o.f === 'bottom' ? 'bottom' : 'top') === r[0] ? 'on' : '') + '">' + L(r[1], r[2]) + '</button>'; }).join('') + '</div>';
    else if (o.k === 'cut') f = mdFieldHtml(c, it, 'op.' + i + '.x', MD_AX[ip[0]] + ' ' + L('nuo krašto', 'from the edge'), o.x, null, null) + mdFieldHtml(c, it, 'op.' + i + '.y', MD_AX[ip[1]] + ' ' + L('nuo krašto', 'from the edge'), o.y, null, null) +
      mdFieldHtml(c, it, 'op.' + i + '.w', L('Ilgis', 'Length') + ' (' + MD_AX[ip[0]] + ')', o.w, null, null) + mdFieldHtml(c, it, 'op.' + i + '.h', L('Plotis', 'Width') + ' (' + MD_AX[ip[1]] + ')', o.h, null, null);
    else f = '<div class="seg md-corner">' + ['00', '10', '01', '11'].map(function (k) { return '<button type="button" data-nv="mdOpCorner" data-v="' + k + '" data-i="' + i + '" class="' + ((o.c || '00') === k ? 'on' : '') + '">' + cn(k) + '</button>'; }).join('') + '</div>' +
      mdFieldHtml(c, it, 'op.' + i + '.a', o.k === 'radius' ? L('Spindulys', 'Radius') : L('Išilgai', 'Along') + ' ' + MD_AX[ip[0]], o.a, null, null) + (o.k === 'radius' ? '' : mdFieldHtml(c, it, 'op.' + i + '.b', L('Išilgai', 'Along') + ' ' + MD_AX[ip[1]], o.b, null, null));
    return '<div class="md-op' + (okOps[o.id] ? '' : ' bad') + '"><div class="md-oph"><b>' + t + '</b>' + (okOps[o.id] ? '' : ' <span class="md-err">' + L('netaikoma — žr. įspėjimus', 'not applied — see the warnings') + '</span>') + '<button type="button" class="nv-btn sm ghost" data-nv="mdOpDel" data-i="' + i + '" aria-label="' + esc(L('Pašalinti', 'Remove')) + '">✕</button></div>' + f + '</div>';
  }).join('');
  h += nvtGrp(L('Forma', 'Shape'), L('frezuojama CNC', 'cut by the router'), opsH + '<div class="nvt-acts md-adds">' + [['notch', '⌐ ' + L('Išpjova kampe', 'Corner notch')], ['slant', '◸ ' + L('Nuožulnus kampas', 'Slanted corner')], ['radius', '◜ ' + L('Apvalus kampas', 'Round corner')], ['cut', '▢ ' + L('Išpjova viduje', 'Cutout')]].concat(slopes.length && ax !== 2 ? [['clip', '⟋ ' + L('Pagal nuožulnią', 'Along a sloped board')]] : []).map(function (b) { return '<button type="button" class="nv-btn sm" data-nv="mdOpAdd" data-v="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>' +
    nvtNote(L('Dydžiai — formulės; L — plokštės ilgis, B — plotis (pvz. <code>L/2</code>). Nupjautą kraštą laminuokite rankomis.', 'Sizes are formulas; L is the board\'s length, B its width (e.g. <code>L/2</code>). Band a cut edge by hand.')));
  h += nvtGrp(L('Veiksmai', 'Actions'), '', '<div class="nvt-acts md-acts"><label class="md-gap">' + L('Kopijos kas', 'Copies every') + ' <input id="md-gap" type="text" inputmode="decimal" value="300" autocomplete="off"> mm</label>' +
    '<button type="button" class="nv-btn sm" data-nv="mdCopy" data-v="1">⧉ ' + L('Kopija', 'Copy') + '</button><button type="button" class="nv-btn sm" data-nv="mdCopy" data-v="3">⧉ ×3</button>' +
    '<button type="button" class="nv-btn sm ghost" data-nv="mdHide">' + (it.hide ? L('Rodyti', 'Show') : L('Slėpti', 'Hide')) + '</button><button type="button" class="nv-btn sm danger" data-nv="mdDel">' + L('Ištrinti', 'Delete') + '</button></div>');
  return h;
}
function mdFrontHtml(c, f) {
  var fi = mdFrontInf(f.id), bad = (fi && fi.bad) || {}, dr = f.kind === 'drawers', h = '', rc = fi && fi.rect;
  h += '<div class="md-head"><button type="button" class="nv-btn sm ghost" data-nv="mdSel" data-v="">← ' + L('Visos plokštės', 'All boards') + '</button><b>' + esc(f.id) + '</b> <span>' + (dr ? L('Stalčiai', 'Drawers') : L('Durys', 'Doors')) + '</span>' +
    (rc ? '<i>' + L('anga ', 'opening ') + fmt(mdR1(rc.x1 - rc.x0)) + ' × ' + fmt(mdR1(rc.z1 - rc.z0)) + ' mm</i>' : '') + '</div>';
  var sg = function (act, opts, val) { return '<div class="seg">' + opts.map(function (q) { return '<button type="button" data-nv="' + act + '" data-v="' + q[0] + '" class="' + (String(val) === String(q[0]) ? 'on' : '') + '">' + q[1] + '</button>'; }).join('') + '</div>'; };
  h += '<div class="f nvt-segf"><span>' + L('Kas', 'What') + '</span>' + sg('mdFKind', [['doors', L('Durys', 'Doors')], ['drawers', L('Stalčiai', 'Drawers')]], f.kind || 'doors') + '</div>';
  if (!dr) {
    h += '<div class="f nvt-segf"><span>' + L('Kiek durų', 'How many doors') + '</span>' + sg('mdFN', [['', L('Pagal plotį', 'By width') + (fi && fi.n ? ' (' + fi.n + ')' : '')], ['1', '1'], ['2', '2']], f.nf || '') + '</div>';
    h += '<div class="f nvt-segf"><span>' + L('Lankstai', 'Hinges') + '</span>' + sg('mdFSide', [['auto', L('Automatiškai', 'Automatic')], ['left', L('Kairėje', 'Left')], ['right', L('Dešinėje', 'Right')]], f.hingeSide || 'auto') + '</div>';
  } else {
    var hws = Object.keys((E.R && E.R.runner) || {}), hv = f.hw || 'BLUM TANDEMBOX';
    h += '<div class="md-row"><label class="f"><span>' + L('Kiek stalčių', 'How many drawers') + '</span><input type="text" inputmode="numeric" id="md-' + f.id + '-nf" data-nv-change="mdFF" data-k="nf" value="' + esc(f.nf || 3) + '" autocomplete="off"></label>' +
      '<label class="f"><span>' + L('Bėgeliai', 'Runners') + '</span><select id="md-' + f.id + '-hw" data-nv-change="mdFF" data-k="hw">' + hws.map(function (k) { return '<option' + (k === hv ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></label>' +
      '<label class="f"><span>' + L('Bėgelio ilgis', 'Runner length') + '</span><input type="text" inputmode="numeric" id="md-' + f.id + '-rail" data-nv-change="mdFF" data-k="rail" value="' + esc(f.rail || '') + '" placeholder="' + esc(fi && fi.rail ? fi.rail + ' ' + L('(telpa)', '(fits)') : 'auto') + '" autocomplete="off"></label>' +
      '<p class="nv-hint">' + L('Gylis už angos: ', 'Depth behind the opening: ') + (fi ? fmt(fi.room) : '—') + ' mm</p></div>';
  }
  h += '<label class="chk md-chk"><input type="checkbox" data-nv="mdFInset"' + (f.inset ? ' checked' : '') + '> ' + L('Įleista į angą (kitaip — užleista ant kraštų: ant šono ir dugno / viršaus visa, ant pertvaros ir lentynos — pusė)', 'Inset into the opening (else overlay: full on a side, bottom, top, half on a partition or shelf)') + '</label>';
  var fld = function (k, label, ph, val) { var id = 'md-' + f.id + '-' + k; return '<label class="f md-f' + (bad[k] ? ' nv-f-error' : '') + '" for="' + id + '"><span>' + label + '</span><input id="' + id + '" type="text" autocomplete="off" spellcheck="false" data-nv-change="mdFF" data-k="' + k + '" value="' + esc((f.a || {})[k] || '') + '" placeholder="' + esc(ph) + '">' +
    (bad[k] ? '<small class="nv-fmsg error">' + esc(bad[k]) + '</small>' : val != null ? '<small class="md-val">= ' + fmt(mdR1(val)) + '</small>' : '') + '</label>'; };
  h += nvtGrp(L('Anga', 'Opening'), L('formulės', 'formulas'), nvtNote(L('Angos kraštai — plokščių kraštai (pvz. <code>P1.x1</code>): pakeitus plokštes, fasadai keičiasi kartu. Lankstai ir bėgeliai žymimi ant šoninių plokščių.', 'The opening\'s edges are boards\' faces (e.g. <code>P1.x1</code>): change the boards and the fronts follow. Hinges and runners are marked on the boards at the sides.')) +
    '<div class="md-row">' + fld('x0', L('Kairė (x0)', 'Left (x0)'), '0', rc && rc.x0) + fld('x1', L('Dešinė (x1)', 'Right (x1)'), 'W', rc && rc.x1) + fld('z0', L('Apačia (z0)', 'Bottom (z0)'), '0', rc && rc.z0) + fld('z1', L('Viršus (z1)', 'Top (z1)'), 'H', rc && rc.z1) +
    fld('y', L('Priekio plokštuma (y)', 'Front plane (y)'), '0', fi && fi.y) + '</div>');
  h += nvtGrp(L('Veiksmai', 'Actions'), '', '<div class="nvt-acts md-acts"><button type="button" class="nv-btn sm ghost" data-nv="mdHide">' + (f.hide ? L('Rodyti', 'Show') : L('Slėpti', 'Hide')) + '</button><button type="button" class="nv-btn sm danger" data-nv="mdDel">' + L('Ištrinti', 'Delete') + '</button></div>');
  return h;
}
function mdVarsHtml(c) {
  var V = E.spaceVars ? E.spaceVars(c, mdT(c)).V : {};
  var chips = ['W', 'H', 'D', 't'].map(function (k) { return '<span class="nsp-chip md-chip"><b>' + k + '</b> ' + fmt(mdR1(V[k] || 0)) + '</span>'; }).join('');
  var own = (c.box.vars || []).map(function (v, i) {
    return '<div class="md-var"><input type="text" class="md-vn" data-nv-change="mdVar" data-i="' + i + '" data-k="0" value="' + esc(v[0]) + '" aria-label="' + esc(L('Pavadinimas', 'Name')) + '" autocomplete="off"><span>=</span><input type="text" data-nv-change="mdVar" data-i="' + i + '" data-k="1" value="' + esc(v[1]) + '" aria-label="' + esc(L('Formulė', 'Formula')) + '" autocomplete="off">' +
      '<small>' + (V[v[0]] != null ? '= ' + fmt(mdR1(V[v[0]])) : '') + '</small><button type="button" class="nv-btn sm ghost" data-nv="mdVarDel" data-i="' + i + '" aria-label="' + esc(L('Pašalinti', 'Remove')) + '">✕</button></div>';
  }).join('');
  return nvtGrp(L('Kintamieji', 'Variables'), L('naudokite formulėse', 'use them in formulas'), '<div class="md-chips">' + chips + '</div>' + own + '<div class="nvt-acts"><button type="button" class="nv-btn sm ghost" data-nv="mdVarAdd">+ ' + L('Kintamasis', 'Variable') + '</button></div>');
}
function mdListHtml(c) {
  var inf = mdInf(), its = mdItems(c);
  if (!its.length) return nvtGrp(L('Plokštės', 'Boards'), '', nvtNote(L('Modelis tuščias. Pasirinkite įrankį virš modelio (Šonas, Gulsčia, Skersai) ir spustelėkite punktyrinėje dėžėje — arba pradėkite nuo karkaso.', 'The model is empty. Pick a tool over the model (Side, Lying, Across) and click in the dashed box — or start from a carcass.')) +
    '<div class="nvt-acts"><button type="button" class="nv-btn" data-nv="mdFrame">▣ ' + L('Karkasas: 2 šonai, dugnas, viršus, nugara', 'Carcass: 2 sides, bottom, top, back') + '</button></div>');
  return nvtGrp(L('Žingsniai', 'Steps'), nvtPl(its.length, 'plokštė', 'plokštės', 'plokščių', 'board', 'boards'), '<ol class="md-list">' + its.map(function (it) {
    var q = inf && inf.items[it.id], ext = q && q.ext, nb = q ? Object.keys(q.bad || {}).length : 0;
    return '<li class="' + (it.hide ? 'off' : '') + (NV.md.sel === it.id ? ' on' : '') + '"><button type="button" class="md-li" data-nv="mdSel" data-v="' + esc(it.id) + '"><b>' + esc(it.id) + '</b><span>' + esc(it.name || mdRoleLt(it.role)) + '</span><i>' + (q && q.slope ? fmt(q.slope.len) + ' × ' + fmt(mdR1(ext[q.slope.k][1] - ext[q.slope.k][0])) + ' · ' + fmt(q.slope.ang) + '°' : ext ? mdSizeTxt(ext, +it.ax).split(' · ')[0] : '') + '</i>' +
      ((it.ops || []).length ? '<em>' + L('forma ', 'shape ') + it.ops.length + '</em>' : '') + (nb ? '<em class="md-err">!</em>' : '') + '</button>' +
      '<button type="button" class="md-eye" data-nv="mdHide" data-v="' + esc(it.id) + '" title="' + esc(it.hide ? L('Rodyti', 'Show') : L('Slėpti', 'Hide')) + '" aria-label="' + esc(it.hide ? L('Rodyti', 'Show') : L('Slėpti', 'Hide')) + '">' + (it.hide ? '◌' : '●') + '</button></li>';
  }).join('') + '</ol>') + (mdFronts(c).length ? nvtGrp(L('Fasadai', 'Fronts'), String(mdFronts(c).length), '<ol class="md-list">' + mdFronts(c).map(function (f) {
    var fi = mdFrontInf(f.id), rc = fi && fi.rect, nb = fi ? Object.keys(fi.bad || {}).length + (fi.skip ? 1 : 0) : 0;
    return '<li class="' + (f.hide ? 'off' : '') + (NV.md.sel === f.id ? ' on' : '') + '"><button type="button" class="md-li" data-nv="mdSel" data-v="' + esc(f.id) + '"><b>' + esc(f.id) + '</b><span>' + (f.kind === 'drawers' ? L('Stalčiai', 'Drawers') + ' × ' + (fi && fi.n || f.nf || 3) : L('Durys', 'Doors') + (fi && fi.n === 2 ? ' × 2' : '')) + '</span><i>' + (rc ? fmt(mdR1(rc.x1 - rc.x0)) + ' × ' + fmt(mdR1(rc.z1 - rc.z0)) : '') + '</i>' + (nb ? '<em class="md-err">!</em>' : '') + '</button>' +
      '<button type="button" class="md-eye" data-nv="mdHide" data-v="' + esc(f.id) + '" aria-label="' + esc(f.hide ? L('Rodyti', 'Show') : L('Slėpti', 'Hide')) + '">' + (f.hide ? '◌' : '●') + '</button></li>'; }).join('') + '</ol>') : '');
}
function mdBody(c) {
  if (!mdOn(c)) return '';
  var sel = NV.md.sel && mdItem(c, NV.md.sel), fsel = NV.md.sel && mdFront(c, NV.md.sel), h = '';
  if (fsel) h += mdFrontHtml(c, fsel);
  else if (sel) h += mdItemHtml(c, sel);
  else {
    h += nvtNote(L('Įrankiu virš modelio dėkite plokštes: jos užpildo vietą iki artimiausių plokščių ir pririšamos prie jų. Spustelėkite plokštę — tempkite jos kraštus, rašykite formules. Pakeitus W, H, D ar kintamąjį, viskas persiskaičiuoja.',
      'Put boards in with a tool over the model: they fill the place up to the nearest boards and are tied to them. Click a board — drag its edges, write formulas. Change W, H, D or a variable and everything follows.'), 'nvt-lead');
    h += mdListHtml(c) + mdVarsHtml(c);
    h += nvtAdv('md-more', L('Daugiau', 'More'), '<div class="nvt-acts"><button type="button" class="nv-btn sm ghost" data-nv="mdOff">' + L('Išjungti laisvą modelį — grįžti prie plokščių pagal nustatymus', 'Turn the free model off — back to the boards by settings') + '</button></div>');
  }
  return '<div class="nvt md">' + h + '</div>';
}
nvTopic({ key: 'bx-model', order: 11, icon: nvtIcon('<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M12 12l8-4M12 12v8M12 12L4 8"/><circle cx="12" cy="12" r="1.6"/>'), label: function () { return L('Modelis', 'Model'); },
  applies: function (c) { return mdOn(c); }, body: function (c) { return mdBody(c); } });
NVTOPICS.forEach(function (tp) {   // the settings-made boards, the spaces, the inside and the fronts: not with a free model
  if (['bx-boards', 'bx-space', 'bx-inner', 'bx-fronts'].indexOf(tp.key) < 0) return;
  var a0 = tp.applies; tp.applies = function (c) { return (!a0 || a0(c)) && !mdOn(c); };
});
/* Dydis: the model's own way in, and no "Dėlioti modelyje" (the board editor of the settings-made boards) */
(function () {
  var tp = NVTOPICS.filter(function (x) { return x.key === 'bx-dims'; })[0]; if (!tp) return;
  var b0 = tp.body;
  tp.body = function (c, inf) {
    var h = b0(c, inf);
    if (mdOn(c)) return h.replace(/<div class="nvt-add"><button type="button" class="nv-btn" data-nv="nvtbox3d">[\s\S]*?<\/button><\/div>/, '')
      .replace(/<section class="nv-grp" id="nr-shape">[\s\S]*?<\/section>/, '');   // a rounded end is for the boards made by settings; a model's board takes a round corner
    return h + (nvtGrp(L('Laisvas modelis', 'Free model'), L('kaip CAD programoje', 'as in a CAD program'), nvtNote(L('Plokštes dėkite tiesiai 3D modelyje: jos pririšamos viena prie kitos, dydžiai — formulės, formos — išpjovos ir apvalinimai.', 'Put the boards in straight in the 3-D model: they are tied to each other, sizes are formulas, shapes are notches and round corners.')) +
      '<div class="nvt-acts"><button type="button" class="nv-btn" data-nv="mdStart">◇ ' + L('Modeliuoti laisvai', 'Model freely') + '</button></div>'));
  };
})();
var mdGo0 = nvGo;
nvGo = function (o) {   // a "fix" link for the settings-made boards lands on the model
  if (o && /^bx-(boards|space|inner|fronts)$/.test(o.topic || '') && S.proj) { var c = o.sel != null ? S.proj.cabinets[o.sel] : cur(); if (mdOn(c)) o = Object.assign({}, o, { topic: 'bx-model' }); }
  return mdGo0(o);
};
var mdTopic0 = NVA.topic;
NVA.topic = function (el, v) { if (v !== 'bx-model') { NV.md.tool = 'sel'; } return mdTopic0(el, v); };
NVAFTER.push(function () {   // another cabinet: nothing of the last one stays selected
  var c = cur(); if (!c || S.tab !== 'cab') return;
  if (NV.md.cab !== c.id) { NV.md.cab = c.id; NV.md.sel = null; NV.md.tool = mdOn(c) && !mdItems(c).length ? 'vx' : 'sel'; NV.md.drag = null; }   // an empty model: the side tool is in hand
  if (NV.md.sel && !mdItem(c, NV.md.sel) && !mdFront(c, NV.md.sel)) NV.md.sel = null;
});

/* ----------------------------------------------------------------- a new free model */
T.lt.pModel = 'Laisvas modelis'; T.en.pModel = 'Free model';
PRESETS.push({ k: 'pModel', type: 'PASTATOMOS', W: 800, H: 900, D: 500, box: true, secs: [], model: true });
var mdFromPreset = fromPreset;
fromPreset = function (pr) {
  var c = mdFromPreset(pr); if (!pr || !pr.model || c.kind !== 'box') return c;
  delete c.box.space; c.box.model = { items: [] }; c.box.vars = []; c.name = '';
  return c;
};
NVH_GROUPS.push({ lt: 'Laisvas modeliavimas', en: 'Free modelling', hint: ['plokštės dedamos tiesiai 3D — kaip CAD programoje', 'boards put straight in 3-D — as in a CAD program'], ids: PRESETS.map(function (p, i) { return p.model ? i : -1; }).filter(function (i) { return i >= 0; }), row: true });
NVH_DESC.pModel = ['Tuščia erdvė: plokštes dedate ir pririšate 3D modelyje, dydžiai — formulės.', 'An empty space: put boards in and tie them in the 3-D model; sizes are formulas.'];
